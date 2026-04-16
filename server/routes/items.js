const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { determineItemType } = require('../services/budget');
const { scrapeCoupang } = require('../services/scraper');

// GET /api/items/:roundId — 라운드의 모든 아이템
router.get('/:roundId', (req, res) => {
  try {
    const { roundId } = req.params;
    const items = db.prepare(`
      SELECT i.*, c.name as category_name
      FROM items i
      LEFT JOIN categories c ON i.category_id = c.id
      WHERE i.round_id = ?
      ORDER BY i.type ASC, i.created_at ASC
    `).all(roundId);

    res.json({ success: true, data: items });
  } catch (err) {
    console.error('아이템 조회 오류:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/items/:roundId — 아이템 추가 (자동 스크래핑 또는 수동 입력)
router.post('/:roundId', async (req, res) => {
  try {
    const { roundId } = req.params;
    const { coupang_url, name: manualName, price: manualPrice, image_url: manualImage, category_id, order_count = 1 } = req.body;
    const userName = req.headers['x-user-name'];

    if (!userName) {
      return res.status(400).json({ success: false, error: '사용자 이름이 필요합니다 (X-User-Name 헤더)' });
    }

    // 수동 입력(name+price)이 있으면 URL 없어도 OK
    if (!coupang_url && !manualName) {
      return res.status(400).json({ success: false, error: '상품 정보가 필요합니다' });
    }

    // 라운드 확인
    const round = db.prepare('SELECT * FROM rounds WHERE id = ?').get(roundId);
    if (!round) {
      return res.status(404).json({ success: false, error: '라운드를 찾을 수 없습니다' });
    }
    if (round.status !== 'open') {
      return res.status(400).json({ success: false, error: '마감된 라운드에는 아이템을 추가할 수 없습니다' });
    }

    let itemName, itemPrice, itemImage, itemQuantity;

    // 이름+가격이 직접 전달되면 바로 등록
    if (manualName && manualPrice) {
      itemName = manualName;
      itemPrice = Number(manualPrice);
      itemImage = manualImage || null;
      itemQuantity = null;
    } else {
      // 스크래핑 시도
      try {
        const scraped = await scrapeCoupang(coupang_url);
        itemName = scraped.name;
        itemPrice = scraped.price;
        itemImage = scraped.image_url;
        itemQuantity = scraped.quantity_info;
      } catch (scrapeErr) {
        return res.status(422).json({
          success: false,
          error: 'SCRAPE_FAILED',
          message: '상품 정보를 자동으로 가져올 수 없습니다. 직접 입력해주세요.',
        });
      }
    }

    // 타입 자동 결정
    const type = determineItemType(roundId, userName, itemPrice, order_count);

    const result = db.prepare(`
      INSERT INTO items (round_id, coupang_url, name, price, image_url, quantity_info, category_id, registered_by, type, order_count)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      roundId,
      coupang_url,
      itemName,
      itemPrice,
      itemImage,
      itemQuantity,
      category_id || null,
      userName,
      type,
      order_count
    );

    const item = db.prepare(`
      SELECT i.*, c.name as category_name
      FROM items i
      LEFT JOIN categories c ON i.category_id = c.id
      WHERE i.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json({ success: true, data: item });
  } catch (err) {
    console.error('아이템 추가 오류:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// PATCH /api/items/:id — 아이템 수정 (카테고리, 수량)
router.patch('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { category_id, order_count } = req.body;
    const userName = req.headers['x-user-name'];

    if (!userName) {
      return res.status(400).json({ success: false, error: '사용자 이름이 필요합니다 (X-User-Name 헤더)' });
    }

    const item = db.prepare('SELECT * FROM items WHERE id = ?').get(id);
    if (!item) {
      return res.status(404).json({ success: false, error: '아이템을 찾을 수 없습니다' });
    }

    // 소유자 확인 (관리자는 모든 아이템 수정 가능)
    if (item.registered_by !== userName && userName !== '관리자') {
      return res.status(403).json({ success: false, error: '본인이 등록한 아이템만 수정할 수 있습니다' });
    }

    const updates = [];
    const params = [];

    if (category_id !== undefined) {
      updates.push('category_id = ?');
      params.push(category_id);
    }
    if (order_count !== undefined) {
      updates.push('order_count = ?');
      params.push(order_count);
    }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, error: '수정할 항목이 없습니다' });
    }

    updates.push("updated_at = datetime('now', 'localtime')");
    params.push(id);

    db.prepare(`UPDATE items SET ${updates.join(', ')} WHERE id = ?`).run(...params);

    const updated = db.prepare(`
      SELECT i.*, c.name as category_name
      FROM items i
      LEFT JOIN categories c ON i.category_id = c.id
      WHERE i.id = ?
    `).get(id);

    res.json({ success: true, data: updated });
  } catch (err) {
    console.error('아이템 수정 오류:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/items/:id — 아이템 삭제
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const userName = req.headers['x-user-name'];

    if (!userName) {
      return res.status(400).json({ success: false, error: '사용자 이름이 필요합니다 (X-User-Name 헤더)' });
    }

    const item = db.prepare('SELECT * FROM items WHERE id = ?').get(id);
    if (!item) {
      return res.status(404).json({ success: false, error: '아이템을 찾을 수 없습니다' });
    }

    if (item.registered_by !== userName && userName !== '관리자') {
      return res.status(403).json({ success: false, error: '본인이 등록한 아이템만 삭제할 수 있습니다' });
    }

    db.prepare('DELETE FROM items WHERE id = ?').run(id);

    res.json({ success: true });
  } catch (err) {
    console.error('아이템 삭제 오류:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// PATCH /api/items/:id/promote — extra → confirmed 승격 (관리자 전용)
router.patch('/:id/promote', (req, res) => {
  try {
    const { id } = req.params;
    const userName = req.headers['x-user-name'];

    if (userName !== '관리자') {
      return res.status(403).json({ success: false, error: '관리자만 아이템을 승격할 수 있습니다' });
    }

    const item = db.prepare('SELECT * FROM items WHERE id = ?').get(id);
    if (!item) {
      return res.status(404).json({ success: false, error: '아이템을 찾을 수 없습니다' });
    }

    if (item.type !== 'extra') {
      return res.status(400).json({ success: false, error: 'extra 타입의 아이템만 승격할 수 있습니다' });
    }

    db.prepare("UPDATE items SET type = 'confirmed', updated_at = datetime('now', 'localtime') WHERE id = ?").run(id);

    const updated = db.prepare(`
      SELECT i.*, c.name as category_name
      FROM items i
      LEFT JOIN categories c ON i.category_id = c.id
      WHERE i.id = ?
    `).get(id);

    res.json({ success: true, data: updated });
  } catch (err) {
    console.error('아이템 승격 오류:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
