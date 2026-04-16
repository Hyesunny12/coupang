const express = require('express');
const router = express.Router();
const db = require('../db/database');

// GET /api/categories
router.get('/', (req, res) => {
  try {
    const categories = db.prepare('SELECT * FROM categories ORDER BY sort_order ASC').all();
    res.json({ success: true, data: categories });
  } catch (err) {
    console.error('카테고리 조회 오류:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/categories
router.post('/', (req, res) => {
  try {
    const { name, sort_order = 0 } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, error: '카테고리 이름이 필요합니다' });
    }

    const existing = db.prepare('SELECT * FROM categories WHERE name = ?').get(name);
    if (existing) {
      return res.status(409).json({ success: false, error: '이미 존재하는 카테고리입니다' });
    }

    const result = db.prepare('INSERT INTO categories (name, sort_order) VALUES (?, ?)').run(name, sort_order);
    const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(result.lastInsertRowid);

    res.status(201).json({ success: true, data: category });
  } catch (err) {
    console.error('카테고리 추가 오류:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// PATCH /api/categories/:id
router.patch('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, error: '카테고리 이름이 필요합니다' });
    }

    const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
    if (!category) {
      return res.status(404).json({ success: false, error: '카테고리를 찾을 수 없습니다' });
    }

    db.prepare('UPDATE categories SET name = ? WHERE id = ?').run(name, id);
    const updated = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);

    res.json({ success: true, data: updated });
  } catch (err) {
    console.error('카테고리 수정 오류:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/categories/:id
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;

    const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
    if (!category) {
      return res.status(404).json({ success: false, error: '카테고리를 찾을 수 없습니다' });
    }

    // '기타' 카테고리로 아이템 이동
    const etcCategory = db.prepare("SELECT * FROM categories WHERE name = '기타'").get();
    if (etcCategory && etcCategory.id !== parseInt(id)) {
      db.prepare('UPDATE items SET category_id = ? WHERE category_id = ?').run(etcCategory.id, id);
      db.prepare('UPDATE default_items SET category_id = ? WHERE category_id = ?').run(etcCategory.id, id);
    } else {
      // '기타' 자체를 삭제하는 경우 category_id를 NULL로
      db.prepare('UPDATE items SET category_id = NULL WHERE category_id = ?').run(id);
      db.prepare('UPDATE default_items SET category_id = NULL WHERE category_id = ?').run(id);
    }

    db.prepare('DELETE FROM categories WHERE id = ?').run(id);

    res.json({ success: true });
  } catch (err) {
    console.error('카테고리 삭제 오류:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
