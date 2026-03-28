const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { db } = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, (req, res) => {
  try {
    const { subject, type, search } = req.query;
    let query = 'SELECT r.*, u.username as author FROM resources r JOIN users u ON r.user_id = u.id WHERE (r.user_id = ? OR r.is_public = 1)';
    const params = [req.user.id];

    if (subject) { query += ' AND r.subject = ?'; params.push(subject); }
    if (type) { query += ' AND r.type = ?'; params.push(type); }
    if (search) { query += ' AND (r.title LIKE ? OR r.description LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }

    query += ' ORDER BY r.created_at DESC';
    const resources = db.prepare(query).all(...params);
    res.json(resources);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', authenticateToken, (req, res) => {
  try {
    const { title, description, type, url, subject, tags, is_public } = req.body;
    const id = uuidv4();

    db.prepare(
      'INSERT INTO resources (id, user_id, title, description, type, url, subject, tags, is_public) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(id, req.user.id, title, description || '', type, url || '', subject || '', JSON.stringify(tags || []), is_public ? 1 : 0);

    const resource = db.prepare('SELECT r.*, u.username as author FROM resources r JOIN users u ON r.user_id = u.id WHERE r.id = ?').get(id);
    res.status(201).json(resource);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', authenticateToken, (req, res) => {
  try {
    const { title, description, type, url, subject, tags, is_public } = req.body;
    db.prepare(
      'UPDATE resources SET title=?, description=?, type=?, url=?, subject=?, tags=?, is_public=? WHERE id=? AND user_id=?'
    ).run(title, description, type, url, subject, JSON.stringify(tags || []), is_public ? 1 : 0, req.params.id, req.user.id);

    const resource = db.prepare('SELECT * FROM resources WHERE id = ?').get(req.params.id);
    res.json(resource);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', authenticateToken, (req, res) => {
  try {
    db.prepare('DELETE FROM resources WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/community', authenticateToken, (req, res) => {
  try {
    const resources = db.prepare(
      'SELECT r.*, u.username as author FROM resources r JOIN users u ON r.user_id = u.id WHERE r.is_public = 1 ORDER BY r.downloads DESC, r.rating DESC'
    ).all();
    res.json(resources);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
