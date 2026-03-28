const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { db } = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, (req, res) => {
  try {
    const quizzes = db.prepare('SELECT * FROM quizzes WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
    quizzes.forEach(q => {
      const attempts = db.prepare('SELECT COUNT(*) as count, MAX(score) as best_score FROM quiz_attempts WHERE quiz_id = ? AND user_id = ?').get(q.id, req.user.id);
      q.attempts = attempts.count;
      q.best_score = attempts.best_score || 0;
    });
    res.json(quizzes);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', authenticateToken, (req, res) => {
  try {
    const { title, subject, questions } = req.body;
    const id = uuidv4();

    db.prepare(
      'INSERT INTO quizzes (id, user_id, title, subject, questions, total_questions) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(id, req.user.id, title, subject, JSON.stringify(questions), questions.length);

    const quiz = db.prepare('SELECT * FROM quizzes WHERE id = ?').get(id);
    res.status(201).json(quiz);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', authenticateToken, (req, res) => {
  try {
    const quiz = db.prepare('SELECT * FROM quizzes WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!quiz) return res.status(404).json({ error: 'Quiz not found' });
    quiz.questions = JSON.parse(quiz.questions);
    res.json(quiz);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/:id/attempt', authenticateToken, (req, res) => {
  try {
    const { answers, time_taken } = req.body;
    const quiz = db.prepare('SELECT * FROM quizzes WHERE id = ?').get(req.params.id);
    if (!quiz) return res.status(404).json({ error: 'Quiz not found' });

    const questions = JSON.parse(quiz.questions);
    let correct = 0;
    const results = answers.map((answer, i) => {
      const isCorrect = questions[i] && answer === questions[i].correct;
      if (isCorrect) correct++;
      return { question: i, selected: answer, correct: questions[i]?.correct, isCorrect };
    });

    const score = (correct / questions.length) * 100;
    const attemptId = uuidv4();

    db.prepare(
      'INSERT INTO quiz_attempts (id, user_id, quiz_id, answers, score, total, time_taken) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(attemptId, req.user.id, req.params.id, JSON.stringify(results), score, questions.length, time_taken || 0);

    res.json({ id: attemptId, score, total: questions.length, correct, results });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/generate', authenticateToken, (req, res) => {
  try {
    const { subject, topic, num_questions } = req.body;
    const count = num_questions || 5;

    const questionTemplates = [
      { type: 'definition', prefix: 'What is the definition of' },
      { type: 'concept', prefix: 'Which of the following best describes' },
      { type: 'application', prefix: 'In the context of' },
      { type: 'analysis', prefix: 'What is the primary purpose of' },
      { type: 'comparison', prefix: 'How does the concept of' },
    ];

    const topicAreas = topic ? [topic] : [
      'fundamental concepts', 'key principles', 'advanced topics',
      'practical applications', 'theoretical frameworks'
    ];

    const questions = [];
    for (let i = 0; i < count; i++) {
      const template = questionTemplates[i % questionTemplates.length];
      const area = topicAreas[i % topicAreas.length];

      questions.push({
        question: `${template.prefix} ${area} in ${subject}?`,
        options: [
          `The core principle that defines ${area}`,
          `A secondary concept related to ${area}`,
          `An application method for ${area}`,
          `A theoretical model of ${area}`
        ],
        correct: 0,
        explanation: `This relates to the fundamental understanding of ${area} in ${subject}.`
      });
    }

    const id = uuidv4();
    const title = `${subject} Quiz: ${topic || 'General'}`;

    db.prepare(
      'INSERT INTO quizzes (id, user_id, title, subject, questions, total_questions) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(id, req.user.id, title, subject, JSON.stringify(questions), questions.length);

    res.json({ id, title, subject, questions, total_questions: questions.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', authenticateToken, (req, res) => {
  try {
    db.prepare('DELETE FROM quiz_attempts WHERE quiz_id = ? AND user_id = ?').run(req.params.id, req.user.id);
    db.prepare('DELETE FROM quizzes WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
