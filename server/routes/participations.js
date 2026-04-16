const express = require('express');
const router = express.Router();
const db = require('../db/database');

// GET /api/participations/:roundId
router.get('/:roundId', (req, res) => {
  try {
    const { roundId } = req.params;
    const participations = db.prepare(
      'SELECT * FROM participations WHERE round_id = ? ORDER BY user_name ASC'
    ).all(roundId);

    res.json({ success: true, data: participations });
  } catch (err) {
    console.error('참여 조회 오류:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/participations/:roundId
router.post('/:roundId', (req, res) => {
  try {
    const { roundId } = req.params;
    const { user_name, status } = req.body;

    if (!user_name) {
      return res.status(400).json({ success: false, error: '사용자 이름이 필요합니다' });
    }

    if (!['participate', 'pass'].includes(status)) {
      return res.status(400).json({ success: false, error: '유효하지 않은 상태입니다 (participate, pass)' });
    }

    // 라운드 확인
    const round = db.prepare('SELECT * FROM rounds WHERE id = ?').get(roundId);
    if (!round) {
      return res.status(404).json({ success: false, error: '라운드를 찾을 수 없습니다' });
    }
    if (round.status !== 'open') {
      return res.status(400).json({ success: false, error: '마감된 라운드에는 참여할 수 없습니다' });
    }

    // UPSERT
    const existing = db.prepare(
      'SELECT * FROM participations WHERE round_id = ? AND user_name = ?'
    ).get(roundId, user_name);

    if (existing) {
      db.prepare(
        "UPDATE participations SET status = ?, voted_at = datetime('now', 'localtime') WHERE id = ?"
      ).run(status, existing.id);
    } else {
      db.prepare(
        "INSERT INTO participations (round_id, user_name, status, voted_at) VALUES (?, ?, ?, datetime('now', 'localtime'))"
      ).run(roundId, user_name, status);
    }

    const participations = db.prepare(
      'SELECT * FROM participations WHERE round_id = ? ORDER BY user_name ASC'
    ).all(roundId);

    res.json({ success: true, data: participations });
  } catch (err) {
    console.error('참여 등록 오류:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
