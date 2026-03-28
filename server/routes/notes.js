const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { db } = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, (req, res) => {
  try {
    const { subject, search } = req.query;
    let query = 'SELECT * FROM notes WHERE user_id = ?';
    const params = [req.user.id];

    if (subject) { query += ' AND subject = ?'; params.push(subject); }
    if (search) { query += ' AND (title LIKE ? OR content LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }

    query += ' ORDER BY is_pinned DESC, updated_at DESC';
    const notes = db.prepare(query).all(...params);
    res.json(notes);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', authenticateToken, (req, res) => {
  try {
    const { title, content, subject, tags, is_pinned } = req.body;
    const id = uuidv4();

    db.prepare(
      'INSERT INTO notes (id, user_id, title, content, subject, tags, is_pinned) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(id, req.user.id, title, content || '', subject || '', JSON.stringify(tags || []), is_pinned ? 1 : 0);

    const note = db.prepare('SELECT * FROM notes WHERE id = ?').get(id);
    res.status(201).json(note);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', authenticateToken, (req, res) => {
  try {
    const { title, content, subject, tags, is_pinned } = req.body;

    db.prepare(
      'UPDATE notes SET title=?, content=?, subject=?, tags=?, is_pinned=?, updated_at=CURRENT_TIMESTAMP WHERE id=? AND user_id=?'
    ).run(title, content, subject, JSON.stringify(tags || []), is_pinned ? 1 : 0, req.params.id, req.user.id);

    const note = db.prepare('SELECT * FROM notes WHERE id = ?').get(req.params.id);
    res.json(note);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', authenticateToken, (req, res) => {
  try {
    db.prepare('DELETE FROM notes WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
