const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { db } = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, (req, res) => {
  try {
    const sessions = db.prepare('SELECT * FROM pomodoro_sessions WHERE user_id = ? ORDER BY started_at DESC LIMIT 50').all(req.user.id);
    res.json(sessions);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', authenticateToken, (req, res) => {
  try {
    const { subject, duration, break_duration } = req.body;
    const id = uuidv4();

    db.prepare(
      'INSERT INTO pomodoro_sessions (id, user_id, subject, duration, break_duration) VALUES (?, ?, ?, ?, ?)'
    ).run(id, req.user.id, subject || '', duration || 25, break_duration || 5);

    const session = db.prepare('SELECT * FROM pomodoro_sessions WHERE id = ?').get(id);
    res.status(201).json(session);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id/complete', authenticateToken, (req, res) => {
  try {
    db.prepare(
      'UPDATE pomodoro_sessions SET completed = 1, ended_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?'
    ).run(req.params.id, req.user.id);

    const session = db.prepare('SELECT * FROM pomodoro_sessions WHERE id = ?').get(req.params.id);

    if (session) {
      const today = new Date().toISOString().split('T')[0];
      const existing = db.prepare('SELECT * FROM study_streaks WHERE user_id = ? AND date = ?').get(req.user.id, today);

      if (existing) {
        db.prepare('UPDATE study_streaks SET minutes_studied = minutes_studied + ?, sessions_completed = sessions_completed + 1 WHERE id = ?')
          .run(session.duration, existing.id);
      } else {
        db.prepare('INSERT INTO study_streaks (id, user_id, date, minutes_studied, sessions_completed) VALUES (?, ?, ?, ?, 1)')
          .run(uuidv4(), req.user.id, today, session.duration);
      }
    }

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/stats', authenticateToken, (req, res) => {
  try {
    const totalSessions = db.prepare('SELECT COUNT(*) as count FROM pomodoro_sessions WHERE user_id = ? AND completed = 1').get(req.user.id);
    const totalMinutes = db.prepare('SELECT SUM(duration) as total FROM pomodoro_sessions WHERE user_id = ? AND completed = 1').get(req.user.id);
    const todaySessions = db.prepare(
      "SELECT COUNT(*) as count, SUM(duration) as minutes FROM pomodoro_sessions WHERE user_id = ? AND completed = 1 AND date(started_at) = date('now')"
    ).get(req.user.id);

    res.json({
      total_sessions: totalSessions.count || 0,
      total_minutes: totalMinutes.total || 0,
      today_sessions: todaySessions.count || 0,
      today_minutes: todaySessions.minutes || 0
    });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
