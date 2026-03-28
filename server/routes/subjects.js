const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { db } = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, (req, res) => {
  try {
    const subjects = db.prepare('SELECT * FROM subjects WHERE user_id = ? ORDER BY name').all(req.user.id);
    res.json(subjects);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', authenticateToken, (req, res) => {
  try {
    const { name, color, target_hours } = req.body;
    const id = uuidv4();

    db.prepare('INSERT INTO subjects (id, user_id, name, color, target_hours) VALUES (?, ?, ?, ?, ?)')
      .run(id, req.user.id, name, color || '#6366f1', target_hours || 0);

    const subject = db.prepare('SELECT * FROM subjects WHERE id = ?').get(id);
    res.status(201).json(subject);
  } catch (err) {
    if (err.message && err.message.includes('UNIQUE')) {
      return res.status(409).json({ error: 'Subject already exists' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', authenticateToken, (req, res) => {
  try {
    const { name, color, target_hours } = req.body;
    db.prepare('UPDATE subjects SET name=?, color=?, target_hours=? WHERE id=? AND user_id=?')
      .run(name, color, target_hours, req.params.id, req.user.id);

    const subject = db.prepare('SELECT * FROM subjects WHERE id = ?').get(req.params.id);
    res.json(subject);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', authenticateToken, (req, res) => {
  try {
    db.prepare('DELETE FROM subjects WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
