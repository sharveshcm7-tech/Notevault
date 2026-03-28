const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { db } = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, (req, res) => {
  try {
    const progress = db.prepare('SELECT * FROM progress WHERE user_id = ? ORDER BY date DESC').all(req.user.id);
    res.json(progress);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', authenticateToken, (req, res) => {
  try {
    const { subject, topic, score, max_score, study_hours, completed, notes } = req.body;
    const id = uuidv4();

    db.prepare(
      'INSERT INTO progress (id, user_id, subject, topic, score, max_score, study_hours, completed, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(id, req.user.id, subject, topic, score || 0, max_score || 100, study_hours || 0, completed ? 1 : 0, notes || '');

    const subjectRecord = db.prepare('SELECT * FROM subjects WHERE user_id = ? AND name = ?').get(req.user.id, subject);
    if (subjectRecord) {
      const avgScore = db.prepare('SELECT AVG(score * 100.0 / max_score) as avg FROM progress WHERE user_id = ? AND subject = ?').get(req.user.id, subject);
      const totalHours = db.prepare('SELECT SUM(study_hours) as total FROM progress WHERE user_id = ? AND subject = ?').get(req.user.id, subject);
      db.prepare('UPDATE subjects SET proficiency = ?, total_hours = ? WHERE id = ?').run(avgScore.avg || 0, totalHours.total || 0, subjectRecord.id);
    }

    const entry = db.prepare('SELECT * FROM progress WHERE id = ?').get(id);
    res.status(201).json(entry);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/summary', authenticateToken, (req, res) => {
  try {
    const subjects = db.prepare('SELECT * FROM subjects WHERE user_id = ? ORDER BY name').all(req.user.id);

    const totalHours = db.prepare('SELECT SUM(study_hours) as total FROM progress WHERE user_id = ?').get(req.user.id);
    const avgScore = db.prepare('SELECT AVG(score * 100.0 / max_score) as avg FROM progress WHERE user_id = ?').get(req.user.id);
    const topicsCompleted = db.prepare('SELECT COUNT(*) as count FROM progress WHERE user_id = ? AND completed = 1').get(req.user.id);
    const totalTopics = db.prepare('SELECT COUNT(*) as count FROM progress WHERE user_id = ?').get(req.user.id);

    const weeklyProgress = db.prepare(`
      SELECT date, SUM(study_hours) as hours, AVG(score * 100.0 / max_score) as avg_score
      FROM progress WHERE user_id = ? AND date >= date('now', '-7 days')
      GROUP BY date ORDER BY date
    `).all(req.user.id);

    const weakTopics = db.prepare(`
      SELECT subject, topic, (score * 100.0 / max_score) as percentage
      FROM progress WHERE user_id = ? AND (score * 100.0 / max_score) < 50
      ORDER BY percentage ASC LIMIT 5
    `).all(req.user.id);

    const strongTopics = db.prepare(`
      SELECT subject, topic, (score * 100.0 / max_score) as percentage
      FROM progress WHERE user_id = ? AND (score * 100.0 / max_score) >= 70
      ORDER BY percentage DESC LIMIT 5
    `).all(req.user.id);

    res.json({
      subjects,
      total_hours: totalHours.total || 0,
      average_score: avgScore.avg || 0,
      topics_completed: topicsCompleted.count || 0,
      total_topics: totalTopics.count || 0,
      weekly_progress: weeklyProgress,
      weak_topics: weakTopics,
      strong_topics: strongTopics
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/readiness', authenticateToken, (req, res) => {
  try {
    const subjects = db.prepare('SELECT * FROM subjects WHERE user_id = ?').all(req.user.id);
    const totalProgress = db.prepare('SELECT COUNT(*) as total, SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) as completed FROM progress WHERE user_id = ?').get(req.user.id);
    const avgScore = db.prepare('SELECT AVG(score * 100.0 / max_score) as avg FROM progress WHERE user_id = ?').get(req.user.id);
    const recentScores = db.prepare(`
      SELECT AVG(score * 100.0 / max_score) as avg FROM progress
      WHERE user_id = ? AND date >= date('now', '-7 days')
    `).get(req.user.id);
    const totalHours = db.prepare('SELECT SUM(study_hours) as total FROM progress WHERE user_id = ?').get(req.user.id);
    const streakData = db.prepare(`
      SELECT COUNT(*) as streak_days FROM study_streaks
      WHERE user_id = ? AND date >= date('now', '-30 days')
    `).get(req.user.id);

    const completionRate = totalProgress.total > 0 ? (totalProgress.completed / totalProgress.total) * 100 : 0;
    const avgScoreVal = avgScore.avg || 0;
    const recentTrend = recentScores.avg || 0;
    const consistency = streakData.streak_days || 0;
    const hoursInvested = totalHours.total || 0;

    const readinessScore = Math.min(100, Math.round(
      (completionRate * 0.25) +
      (avgScoreVal * 0.30) +
      (recentTrend * 0.20) +
      (Math.min(consistency, 30) / 30 * 100 * 0.15) +
      (Math.min(hoursInvested, 100) / 100 * 100 * 0.10)
    ));

    const subjectReadiness = subjects.map(s => ({
      subject: s.name,
      proficiency: s.proficiency || 0,
      hours: s.total_hours || 0,
      color: s.color
    }));

    res.json({
      readiness_score: readinessScore,
      completion_rate: Math.round(completionRate),
      average_score: Math.round(avgScoreVal),
      recent_trend: Math.round(recentTrend),
      consistency_days: consistency,
      total_hours: Math.round(hoursInvested * 10) / 10,
      subject_readiness: subjectReadiness,
      recommendations: generateRecommendations(subjectReadiness, readinessScore, completionRate)
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

function generateRecommendations(subjectReadiness, readinessScore, completionRate) {
  const recommendations = [];

  const weakSubjects = subjectReadiness.filter(s => s.proficiency < 40);
  weakSubjects.forEach(s => {
    recommendations.push({
      type: 'weak_topic',
      subject: s.subject,
      message: `Focus more on ${s.subject} - your proficiency is at ${Math.round(s.proficiency)}%. Consider reviewing fundamentals and practicing more problems.`,
      priority: 'high'
    });
  });

  if (completionRate < 50) {
    recommendations.push({
      type: 'completion',
      message: 'Your topic completion rate is below 50%. Try to complete more topics before moving on to new ones.',
      priority: 'medium'
    });
  }

  if (readinessScore < 30) {
    recommendations.push({
      type: 'general',
      message: 'Your readiness score needs improvement. Increase daily study hours and focus on weak areas.',
      priority: 'high'
    });
  } else if (readinessScore < 60) {
    recommendations.push({
      type: 'general',
      message: 'You are making progress. Keep consistent study habits and review weak topics regularly.',
      priority: 'medium'
    });
  } else {
    recommendations.push({
      type: 'general',
      message: 'Great progress! Focus on maintaining consistency and strengthening any remaining weak areas.',
      priority: 'low'
    });
  }

  const lowHourSubjects = subjectReadiness.filter(s => s.hours < 5);
  lowHourSubjects.forEach(s => {
    recommendations.push({
      type: 'study_time',
      subject: s.subject,
      message: `Allocate more study time to ${s.subject} - only ${Math.round(s.hours * 10) / 10} hours logged so far.`,
      priority: 'medium'
    });
  });

  return recommendations;
}

router.delete('/:id', authenticateToken, (req, res) => {
  try {
    db.prepare('DELETE FROM progress WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
