const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { db } = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/decks', authenticateToken, (req, res) => {
  try {
    const decks = db.prepare('SELECT * FROM flashcard_decks WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
    decks.forEach(deck => {
      const count = db.prepare('SELECT COUNT(*) as count FROM flashcards WHERE deck_id = ?').get(deck.id);
      const due = db.prepare("SELECT COUNT(*) as count FROM flashcards WHERE deck_id = ? AND next_review <= datetime('now')").get(deck.id);
      deck.card_count = count.count;
      deck.due_count = due.count;
    });
    res.json(decks);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/decks', authenticateToken, (req, res) => {
  try {
    const { title, subject, description } = req.body;
    const id = uuidv4();

    db.prepare(
      'INSERT INTO flashcard_decks (id, user_id, title, subject, description) VALUES (?, ?, ?, ?, ?)'
    ).run(id, req.user.id, title, subject || '', description || '');

    const deck = db.prepare('SELECT * FROM flashcard_decks WHERE id = ?').get(id);
    res.status(201).json(deck);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/decks/:id', authenticateToken, (req, res) => {
  try {
    db.prepare('DELETE FROM flashcards WHERE deck_id = ? AND user_id = ?').run(req.params.id, req.user.id);
    db.prepare('DELETE FROM flashcard_decks WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/decks/:deckId/cards', authenticateToken, (req, res) => {
  try {
    const cards = db.prepare('SELECT * FROM flashcards WHERE deck_id = ? AND user_id = ? ORDER BY created_at DESC').all(req.params.deckId, req.user.id);
    res.json(cards);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/decks/:deckId/review', authenticateToken, (req, res) => {
  try {
    const cards = db.prepare(
      "SELECT * FROM flashcards WHERE deck_id = ? AND user_id = ? AND next_review <= datetime('now') ORDER BY next_review ASC LIMIT 20"
    ).all(req.params.deckId, req.user.id);
    res.json(cards);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/cards', authenticateToken, (req, res) => {
  try {
    const { deck_id, front, back } = req.body;
    const id = uuidv4();

    db.prepare(
      'INSERT INTO flashcards (id, user_id, deck_id, front, back) VALUES (?, ?, ?, ?, ?)'
    ).run(id, req.user.id, deck_id, front, back);

    const card = db.prepare('SELECT * FROM flashcards WHERE id = ?').get(id);
    res.status(201).json(card);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/cards/:id/review', authenticateToken, (req, res) => {
  try {
    const { quality } = req.body;
    const card = db.prepare('SELECT * FROM flashcards WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);

    if (!card) return res.status(404).json({ error: 'Card not found' });

    let { ease_factor, interval, repetitions } = card;

    if (quality >= 3) {
      if (repetitions === 0) interval = 1;
      else if (repetitions === 1) interval = 6;
      else interval = Math.round(interval * ease_factor);
      repetitions++;
    } else {
      repetitions = 0;
      interval = 1;
    }

    ease_factor = Math.max(1.3, ease_factor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));

    const nextReview = new Date();
    nextReview.setDate(nextReview.getDate() + interval);

    db.prepare(
      'UPDATE flashcards SET ease_factor=?, interval=?, repetitions=?, next_review=?, difficulty=? WHERE id=?'
    ).run(ease_factor, interval, repetitions, nextReview.toISOString(), quality <= 2 ? 1 : 0, req.params.id);

    res.json({ success: true, next_review: nextReview.toISOString(), interval });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/cards/:id', authenticateToken, (req, res) => {
  try {
    db.prepare('DELETE FROM flashcards WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
