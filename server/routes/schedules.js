const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { db } = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, (req, res) => {
  try {
    const schedules = db.prepare('SELECT * FROM schedules WHERE user_id = ? ORDER BY start_time ASC').all(req.user.id);
    res.json(schedules);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', authenticateToken, (req, res) => {
  try {
    const { title, subject, description, start_time, end_time, priority, recurring, color } = req.body;
    const id = uuidv4();

    db.prepare(
      'INSERT INTO schedules (id, user_id, title, subject, description, start_time, end_time, priority, recurring, color) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(id, req.user.id, title, subject, description || '', start_time, end_time, priority || 'medium', recurring || 'none', color || '#6366f1');

    const schedule = db.prepare('SELECT * FROM schedules WHERE id = ?').get(id);
    res.status(201).json(schedule);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', authenticateToken, (req, res) => {
  try {
    const { title, subject, description, start_time, end_time, priority, status, recurring, color } = req.body;

    db.prepare(
      'UPDATE schedules SET title=?, subject=?, description=?, start_time=?, end_time=?, priority=?, status=?, recurring=?, color=? WHERE id=? AND user_id=?'
    ).run(title, subject, description, start_time, end_time, priority, status, recurring, color, req.params.id, req.user.id);

    const schedule = db.prepare('SELECT * FROM schedules WHERE id = ?').get(req.params.id);
    res.json(schedule);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', authenticateToken, (req, res) => {
  try {
    db.prepare('DELETE FROM schedules WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/generate', authenticateToken, (req, res) => {
  try {
    const { subjects, hours_per_day, start_date, end_date, preferences } = req.body;
    const generatedSchedules = [];
    const startDate = new Date(start_date);
    const endDate = new Date(end_date);
    const totalDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;

    const subjectList = subjects || [];
    if (subjectList.length === 0) {
      return res.status(400).json({ error: 'At least one subject is required' });
    }

    const hoursPerDay = hours_per_day || 6;
    const slotsPerDay = Math.floor(hoursPerDay / subjectList.length);
    const slotDuration = Math.max(1, Math.floor(hoursPerDay / subjectList.length));

    const userProgress = db.prepare(
      'SELECT subject, AVG(score/max_score) as avg_score FROM progress WHERE user_id = ? GROUP BY subject'
    ).all(req.user.id);

    const progressMap = {};
    userProgress.forEach(p => { progressMap[p.subject] = p.avg_score || 0.5; });

    const priorityColors = { high: '#ef4444', medium: '#f59e0b', low: '#22c55e' };

    for (let day = 0; day < totalDays; day++) {
      const currentDate = new Date(startDate);
      currentDate.setDate(currentDate.getDate() + day);
      const dateStr = currentDate.toISOString().split('T')[0];

      let startHour = 8;
      const shuffled = [...subjectList].sort(() => Math.random() - 0.5);

      shuffled.forEach((subject, idx) => {
        const score = progressMap[subject] || 0.5;
        const priority = score < 0.4 ? 'high' : score < 0.7 ? 'medium' : 'low';
        const extraTime = score < 0.4 ? 1 : 0;
        const duration = slotDuration + extraTime;

        const id = uuidv4();
        const startTime = `${dateStr}T${String(startHour).padStart(2, '0')}:00:00`;
        startHour += duration;
        if (startHour > 22) startHour = 22;
        const endTime = `${dateStr}T${String(startHour).padStart(2, '0')}:00:00`;

        db.prepare(
          'INSERT INTO schedules (id, user_id, title, subject, description, start_time, end_time, priority, color) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        ).run(id, req.user.id, `Study ${subject}`, subject, `AI-generated study session for ${subject}`, startTime, endTime, priority, priorityColors[priority] || '#6366f1');

        generatedSchedules.push({ id, title: `Study ${subject}`, subject, start_time: startTime, end_time: endTime, priority });

        if (startHour < 22) startHour += 0;
      });
    }

    res.json({ schedules: generatedSchedules, total: generatedSchedules.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
