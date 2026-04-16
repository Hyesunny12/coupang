const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { calculateBudget } = require('../services/budget');
const { getNextBusinessDay } = require('../utils/holidays');

// GET /api/rounds/current — 이번 달 라운드 (상태 무관)
router.get('/current', (req, res) => {
  try {
    const now = new Date();
    const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const round = db.prepare(
      "SELECT * FROM rounds WHERE month = ? LIMIT 1"
    ).get(month);

    if (!round) {
      return res.json({ success: true, data: null });
    }

    const budget = calculateBudget(round.id);
    const items = db.prepare(`
      SELECT i.*, c.name as category_name
      FROM items i
      LEFT JOIN categories c ON i.category_id = c.id
      WHERE i.round_id = ?
      ORDER BY i.type ASC, i.created_at ASC
    `).all(round.id);
    const participations = db.prepare(
      'SELECT * FROM participations WHERE round_id = ?'
    ).all(round.id);

    res.json({
      success: true,
      data: { ...round, budget, items, participations },
    });
  } catch (err) {
    console.error('라운드 조회 오류:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/rounds — 새 라운드 생성
router.post('/', (req, res) => {
  try {
    const settings = db.prepare('SELECT * FROM settings WHERE id = 1').get();
    const now = new Date();
    const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    // 이미 해당 월 라운드가 있는지 확인
    const existing = db.prepare('SELECT * FROM rounds WHERE month = ?').get(month);
    if (existing) {
      return res.status(409).json({ success: false, error: '이번 달 라운드가 이미 존재합니다' });
    }

    // 마감일: 다음 영업일 17:00
    const nextBiz = getNextBusinessDay(now);
    const deadline = `${nextBiz.getFullYear()}-${String(nextBiz.getMonth() + 1).padStart(2, '0')}-${String(nextBiz.getDate()).padStart(2, '0')} 17:00:00`;

    const totalBudget = settings.total_members * settings.budget_per_member;

    const result = db.prepare(
      'INSERT INTO rounds (month, deadline, total_budget) VALUES (?, ?, ?)'
    ).run(month, deadline, totalBudget);

    const round = db.prepare('SELECT * FROM rounds WHERE id = ?').get(result.lastInsertRowid);

    // 기본 간식 항목 자동 추가
    const defaultItems = db.prepare('SELECT * FROM default_items').all();
    const insertItem = db.prepare(`
      INSERT INTO items (round_id, coupang_url, name, price, image_url, quantity_info, category_id, registered_by, type, order_count)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'default', ?)
    `);

    const addDefaults = db.transaction(() => {
      for (const item of defaultItems) {
        insertItem.run(
          round.id,
          item.coupang_url,
          item.name,
          item.price,
          item.image_url,
          item.quantity_info,
          item.category_id,
          '시스템',
          item.order_count
        );
      }
    });
    addDefaults();

    const budget = calculateBudget(round.id);

    res.status(201).json({ success: true, data: { ...round, budget } });
  } catch (err) {
    console.error('라운드 생성 오류:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/rounds/:id/sync-defaults — 고정 간식을 현재 라운드에 동기화
router.post('/:id/sync-defaults', (req, res) => {
  try {
    const { id } = req.params;
    const round = db.prepare('SELECT * FROM rounds WHERE id = ?').get(id);
    if (!round) {
      return res.status(404).json({ success: false, error: '라운드를 찾을 수 없습니다' });
    }

    // 기존 default 타입 아이템 전부 삭제
    db.prepare("DELETE FROM items WHERE round_id = ? AND type = 'default'").run(id);

    // 현재 고정 간식 목록을 라운드에 추가
    const defaultItems = db.prepare('SELECT * FROM default_items').all();
    const insertItem = db.prepare(`
      INSERT INTO items (round_id, coupang_url, name, price, image_url, quantity_info, category_id, registered_by, type, order_count)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'default', ?)
    `);

    const sync = db.transaction(() => {
      for (const item of defaultItems) {
        insertItem.run(
          id,
          item.coupang_url || '',
          item.name,
          item.price,
          item.image_url,
          item.quantity_info,
          item.category_id,
          '시스템',
          item.order_count
        );
      }
    });
    sync();

    res.json({ success: true, synced: defaultItems.length });
  } catch (err) {
    console.error('동기화 오류:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// PATCH /api/rounds/:id/status — 상태 변경
router.patch('/:id/status', (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['closed', 'ordered'].includes(status)) {
      return res.status(400).json({ success: false, error: '유효하지 않은 상태입니다 (closed, ordered)' });
    }

    const round = db.prepare('SELECT * FROM rounds WHERE id = ?').get(id);
    if (!round) {
      return res.status(404).json({ success: false, error: '라운드를 찾을 수 없습니다' });
    }

    // 상태 전이 검증
    if (status === 'closed' && round.status !== 'open') {
      return res.status(400).json({ success: false, error: 'open 상태의 라운드만 마감할 수 있습니다' });
    }
    if (status === 'ordered' && round.status !== 'closed') {
      return res.status(400).json({ success: false, error: 'closed 상태의 라운드만 주문 완료할 수 있습니다' });
    }

    db.prepare('UPDATE rounds SET status = ? WHERE id = ?').run(status, id);
    const updated = db.prepare('SELECT * FROM rounds WHERE id = ?').get(id);

    res.json({ success: true, data: updated });
  } catch (err) {
    console.error('상태 변경 오류:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
