const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { db } = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, (req, res) => {
  try {
    const sites = db.prepare('SELECT * FROM blocked_sites WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
    res.json(sites);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', authenticateToken, (req, res) => {
  try {
    const { url } = req.body;
    const id = uuidv4();

    db.prepare('INSERT INTO blocked_sites (id, user_id, url) VALUES (?, ?, ?)').run(id, req.user.id, url);
    const site = db.prepare('SELECT * FROM blocked_sites WHERE id = ?').get(id);
    res.status(201).json(site);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id/toggle', authenticateToken, (req, res) => {
  try {
    const site = db.prepare('SELECT * FROM blocked_sites WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!site) return res.status(404).json({ error: 'Not found' });

    db.prepare('UPDATE blocked_sites SET is_active = ? WHERE id = ?').run(site.is_active ? 0 : 1, req.params.id);
    res.json({ success: true, is_active: !site.is_active });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', authenticateToken, (req, res) => {
  try {
    db.prepare('DELETE FROM blocked_sites WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
