const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { scrapeCoupang } = require('../services/scraper');

// GET /api/defaults
router.get('/', (req, res) => {
  try {
    const items = db.prepare(`
      SELECT d.*, c.name as category_name
      FROM default_items d
      LEFT JOIN categories c ON d.category_id = c.id
      ORDER BY d.id ASC
    `).all();

    res.json({ success: true, data: items });
  } catch (err) {
    console.error('기본 간식 조회 오류:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/defaults
router.post('/', async (req, res) => {
  try {
    const { coupang_url, name: manualName, price: manualPrice, image_url: manualImage, category_id, order_count = 1 } = req.body;

    if (!coupang_url) {
      return res.status(400).json({ success: false, error: '쿠팡 URL이 필요합니다' });
    }

    let itemName, itemPrice, itemImage, itemQuantity;

    if (manualName && manualPrice) {
      itemName = manualName;
      itemPrice = Number(manualPrice);
      itemImage = manualImage || null;
      itemQuantity = null;
    } else {
      try {
        const scraped = await scrapeCoupang(coupang_url);
        itemName = scraped.name;
        itemPrice = scraped.price;
        itemImage = scraped.image_url;
        itemQuantity = scraped.quantity_info;
      } catch {
        return res.status(422).json({
          success: false,
          error: 'SCRAPE_FAILED',
          message: '상품 정보를 자동으로 가져올 수 없습니다. 직접 입력해주세요.',
        });
      }
    }

    const result = db.prepare(`
      INSERT INTO default_items (coupang_url, name, price, image_url, quantity_info, category_id, order_count)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      coupang_url,
      itemName,
      itemPrice,
      itemImage,
      itemQuantity,
      category_id || null,
      order_count
    );

    const item = db.prepare(`
      SELECT d.*, c.name as category_name
      FROM default_items d
      LEFT JOIN categories c ON d.category_id = c.id
      WHERE d.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json({ success: true, data: item });
  } catch (err) {
    console.error('기본 간식 추가 오류:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// PATCH /api/defaults/:id — 고정 간식 수정 (카테고리 등)
router.patch('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { category_id } = req.body;

    const item = db.prepare('SELECT * FROM default_items WHERE id = ?').get(id);
    if (!item) {
      return res.status(404).json({ success: false, error: '고정 간식을 찾을 수 없습니다' });
    }

    if (category_id !== undefined) {
      db.prepare('UPDATE default_items SET category_id = ? WHERE id = ?').run(category_id || null, id);
    }

    const updated = db.prepare(`
      SELECT d.*, c.name as category_name
      FROM default_items d
      LEFT JOIN categories c ON d.category_id = c.id
      WHERE d.id = ?
    `).get(id);

    res.json({ success: true, data: updated });
  } catch (err) {
    console.error('고정 간식 수정 오류:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/defaults/:id
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;

    const item = db.prepare('SELECT * FROM default_items WHERE id = ?').get(id);
    if (!item) {
      return res.status(404).json({ success: false, error: '기본 간식을 찾을 수 없습니다' });
    }

    db.prepare('DELETE FROM default_items WHERE id = ?').run(id);

    res.json({ success: true });
  } catch (err) {
    console.error('기본 간식 삭제 오류:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
