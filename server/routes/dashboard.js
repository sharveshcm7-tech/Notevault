const express = require('express');
const { db } = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, (req, res) => {
  try {
    const userId = req.user.id;

    const upcomingSchedules = db.prepare(
      "SELECT * FROM schedules WHERE user_id = ? AND start_time >= datetime('now') ORDER BY start_time ASC LIMIT 5"
    ).all(userId);

    const recentNotes = db.prepare(
      'SELECT id, title, subject, updated_at FROM notes WHERE user_id = ? ORDER BY updated_at DESC LIMIT 5'
    ).all(userId);

    const totalStudyHours = db.prepare(
      'SELECT SUM(study_hours) as total FROM progress WHERE user_id = ?'
    ).get(userId);

    const avgScore = db.prepare(
      'SELECT AVG(score * 100.0 / max_score) as avg FROM progress WHERE user_id = ?'
    ).get(userId);

    const topicsCompleted = db.prepare(
      'SELECT COUNT(*) as count FROM progress WHERE user_id = ? AND completed = 1'
    ).get(userId);

    const totalTopics = db.prepare(
      'SELECT COUNT(*) as count FROM progress WHERE user_id = ?'
    ).get(userId);

    const pomodoroToday = db.prepare(
      "SELECT COUNT(*) as count, SUM(duration) as minutes FROM pomodoro_sessions WHERE user_id = ? AND completed = 1 AND date(started_at) = date('now')"
    ).get(userId);

    const streakData = db.prepare(
      "SELECT * FROM study_streaks WHERE user_id = ? ORDER BY date DESC LIMIT 7"
    ).all(userId);

    let currentStreak = 0;
    const today = new Date();
    for (let i = 0; i < 365; i++) {
      const checkDate = new Date(today);
      checkDate.setDate(checkDate.getDate() - i);
      const dateStr = checkDate.toISOString().split('T')[0];
      const dayData = db.prepare('SELECT * FROM study_streaks WHERE user_id = ? AND date = ?').get(userId, dateStr);
      if (dayData && dayData.minutes_studied > 0) {
        currentStreak++;
      } else if (i > 0) {
        break;
      }
    }

    const subjects = db.prepare('SELECT * FROM subjects WHERE user_id = ? ORDER BY name').all(userId);

    const flashcardsDue = db.prepare(
      "SELECT COUNT(*) as count FROM flashcards WHERE user_id = ? AND next_review <= datetime('now')"
    ).get(userId);

    const quizCount = db.prepare(
      'SELECT COUNT(*) as count FROM quizzes WHERE user_id = ?'
    ).get(userId);

    const resourceCount = db.prepare(
      'SELECT COUNT(*) as count FROM resources WHERE user_id = ?'
    ).get(userId);

    const weeklyProgress = db.prepare(`
      SELECT date, SUM(study_hours) as hours, AVG(score * 100.0 / max_score) as avg_score
      FROM progress WHERE user_id = ? AND date >= date('now', '-7 days')
      GROUP BY date ORDER BY date
    `).all(userId);

    res.json({
      upcoming_schedules: upcomingSchedules,
      recent_notes: recentNotes,
      stats: {
        total_study_hours: Math.round((totalStudyHours.total || 0) * 10) / 10,
        average_score: Math.round(avgScore.avg || 0),
        topics_completed: topicsCompleted.count || 0,
        total_topics: totalTopics.count || 0,
        pomodoro_today: pomodoroToday.count || 0,
        pomodoro_minutes_today: pomodoroToday.minutes || 0,
        current_streak: currentStreak,
        flashcards_due: flashcardsDue.count || 0,
        quiz_count: quizCount.count || 0,
        resource_count: resourceCount.count || 0
      },
      subjects,
      streak_history: streakData,
      weekly_progress: weeklyProgress
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
