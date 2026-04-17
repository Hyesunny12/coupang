const express = require('express');
const router = express.Router();
const db = require('../db/database');

// GET /api/members — 전체 멤버 목록
router.get('/', (req, res) => {
  const members = db.prepare('SELECT * FROM members ORDER BY name').all();
  res.json({ success: true, data: members });
});

// POST /api/members — 멤버 추가 (중복 불가)
router.post('/', (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, error: '이름을 입력해주세요' });
  }
  const trimmed = name.trim();
  const existing = db.prepare('SELECT id FROM members WHERE name = ?').get(trimmed);
  if (existing) {
    return res.status(409).json({ success: false, error: '이미 등록된 이름이에요' });
  }
  const result = db.prepare('INSERT INTO members (name) VALUES (?)').run(trimmed);
  const member = db.prepare('SELECT * FROM members WHERE id = ?').get(result.lastInsertRowid);
  res.json({ success: true, data: member });
});

// PATCH /api/members/:id — 멤버 이름 수정
router.patch('/:id', (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, error: '이름을 입력해주세요' });
  }
  const trimmed = name.trim();
  const existing = db.prepare('SELECT id FROM members WHERE name = ? AND id != ?').get(trimmed, req.params.id);
  if (existing) {
    return res.status(409).json({ success: false, error: '이미 등록된 이름이에요' });
  }
  db.prepare('UPDATE members SET name = ? WHERE id = ?').run(trimmed, req.params.id);
  const member = db.prepare('SELECT * FROM members WHERE id = ?').get(req.params.id);
  res.json({ success: true, data: member });
});

// DELETE /api/members/:id — 멤버 삭제
router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM members WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
