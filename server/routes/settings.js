const express = require('express');
const router = express.Router();
const db = require('../db/database');

// GET /api/settings
router.get('/', (req, res) => {
  try {
    const settings = db.prepare('SELECT * FROM settings WHERE id = 1').get();
    res.json({ success: true, data: settings });
  } catch (err) {
    console.error('설정 조회 오류:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// PATCH /api/settings
router.patch('/', (req, res) => {
  try {
    const { total_members, budget_per_member, slack_channel_id, slack_bot_token } = req.body;

    const updates = [];
    const params = [];

    if (total_members !== undefined) {
      updates.push('total_members = ?');
      params.push(total_members);
    }
    if (budget_per_member !== undefined) {
      updates.push('budget_per_member = ?');
      params.push(budget_per_member);
    }
    if (slack_channel_id !== undefined) {
      updates.push('slack_channel_id = ?');
      params.push(slack_channel_id);
    }
    if (slack_bot_token !== undefined) {
      updates.push('slack_bot_token = ?');
      params.push(slack_bot_token);
    }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, error: '수정할 항목이 없습니다' });
    }

    db.prepare(`UPDATE settings SET ${updates.join(', ')} WHERE id = 1`).run(...params);
    const settings = db.prepare('SELECT * FROM settings WHERE id = 1').get();

    res.json({ success: true, data: settings });
  } catch (err) {
    console.error('설정 수정 오류:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
