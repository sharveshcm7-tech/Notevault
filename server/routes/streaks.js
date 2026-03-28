const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { db } = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, (req, res) => {
  try {
    const streaks = db.prepare(
      "SELECT * FROM study_streaks WHERE user_id = ? AND date >= date('now', '-30 days') ORDER BY date DESC"
    ).all(req.user.id);

    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;
    const today = new Date();

    for (let i = 0; i < 365; i++) {
      const checkDate = new Date(today);
      checkDate.setDate(checkDate.getDate() - i);
      const dateStr = checkDate.toISOString().split('T')[0];
      const dayData = db.prepare('SELECT * FROM study_streaks WHERE user_id = ? AND date = ?').get(req.user.id, dateStr);

      if (dayData && dayData.minutes_studied > 0) {
        tempStreak++;
        if (i === 0 || currentStreak > 0) currentStreak = tempStreak;
      } else {
        if (i === 0) currentStreak = 0;
        longestStreak = Math.max(longestStreak, tempStreak);
        tempStreak = 0;
      }
    }
    longestStreak = Math.max(longestStreak, tempStreak);

    const totalMinutes = db.prepare('SELECT SUM(minutes_studied) as total FROM study_streaks WHERE user_id = ?').get(req.user.id);
    const totalSessions = db.prepare('SELECT SUM(sessions_completed) as total FROM study_streaks WHERE user_id = ?').get(req.user.id);

    res.json({
      streaks,
      current_streak: currentStreak,
      longest_streak: longestStreak,
      total_minutes: totalMinutes.total || 0,
      total_sessions: totalSessions.total || 0
    });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/log', authenticateToken, (req, res) => {
  try {
    const { minutes, date } = req.body;
    const logDate = date || new Date().toISOString().split('T')[0];

    const existing = db.prepare('SELECT * FROM study_streaks WHERE user_id = ? AND date = ?').get(req.user.id, logDate);

    if (existing) {
      db.prepare('UPDATE study_streaks SET minutes_studied = minutes_studied + ? WHERE id = ?').run(minutes || 0, existing.id);
    } else {
      db.prepare('INSERT INTO study_streaks (id, user_id, date, minutes_studied, sessions_completed) VALUES (?, ?, ?, ?, 0)')
        .run(uuidv4(), req.user.id, logDate, minutes || 0);
    }

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
