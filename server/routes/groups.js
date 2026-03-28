const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { db } = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

function generateInviteCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

router.get('/', authenticateToken, (req, res) => {
  try {
    const groups = db.prepare(`
      SELECT sg.*, gm.role, u.username as creator_name,
        (SELECT COUNT(*) FROM group_members WHERE group_id = sg.id) as member_count
      FROM study_groups sg
      JOIN group_members gm ON sg.id = gm.group_id AND gm.user_id = ?
      JOIN users u ON sg.created_by = u.id
      ORDER BY sg.created_at DESC
    `).all(req.user.id);
    res.json(groups);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', authenticateToken, (req, res) => {
  try {
    const { name, description, subject, max_members } = req.body;
    const id = uuidv4();
    const invite_code = generateInviteCode();

    db.prepare(
      'INSERT INTO study_groups (id, name, description, subject, created_by, invite_code, max_members) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(id, name, description || '', subject || '', req.user.id, invite_code, max_members || 10);

    db.prepare(
      'INSERT INTO group_members (id, group_id, user_id, role) VALUES (?, ?, ?, ?)'
    ).run(uuidv4(), id, req.user.id, 'admin');

    const group = db.prepare('SELECT * FROM study_groups WHERE id = ?').get(id);
    res.status(201).json(group);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/join', authenticateToken, (req, res) => {
  try {
    const { invite_code } = req.body;
    const group = db.prepare('SELECT * FROM study_groups WHERE invite_code = ?').get(invite_code);

    if (!group) return res.status(404).json({ error: 'Invalid invite code' });

    const existing = db.prepare('SELECT * FROM group_members WHERE group_id = ? AND user_id = ?').get(group.id, req.user.id);
    if (existing) return res.status(409).json({ error: 'Already a member of this group' });

    const memberCount = db.prepare('SELECT COUNT(*) as count FROM group_members WHERE group_id = ?').get(group.id);
    if (memberCount.count >= group.max_members) return res.status(400).json({ error: 'Group is full' });

    db.prepare('INSERT INTO group_members (id, group_id, user_id, role) VALUES (?, ?, ?, ?)').run(uuidv4(), group.id, req.user.id, 'member');

    res.json({ success: true, group });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', authenticateToken, (req, res) => {
  try {
    const group = db.prepare('SELECT * FROM study_groups WHERE id = ?').get(req.params.id);
    if (!group) return res.status(404).json({ error: 'Group not found' });

    const members = db.prepare(`
      SELECT gm.*, u.username, u.full_name
      FROM group_members gm JOIN users u ON gm.user_id = u.id
      WHERE gm.group_id = ?
    `).all(req.params.id);

    const schedules = db.prepare(`
      SELECT gs.*, u.username as created_by_name
      FROM group_schedules gs JOIN users u ON gs.created_by = u.id
      WHERE gs.group_id = ? ORDER BY gs.start_time ASC
    `).all(req.params.id);

    res.json({ ...group, members, schedules });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/:id/schedules', authenticateToken, (req, res) => {
  try {
    const { title, description, start_time, end_time } = req.body;
    const id = uuidv4();

    db.prepare(
      'INSERT INTO group_schedules (id, group_id, title, description, start_time, end_time, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(id, req.params.id, title, description || '', start_time, end_time, req.user.id);

    const schedule = db.prepare('SELECT * FROM group_schedules WHERE id = ?').get(id);
    res.status(201).json(schedule);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/peers/comparison', authenticateToken, (req, res) => {
  try {
    const myStats = db.prepare(`
      SELECT
        (SELECT SUM(study_hours) FROM progress WHERE user_id = ?) as total_hours,
        (SELECT AVG(score * 100.0 / max_score) FROM progress WHERE user_id = ?) as avg_score,
        (SELECT COUNT(*) FROM progress WHERE user_id = ? AND completed = 1) as topics_completed,
        (SELECT SUM(minutes_studied) FROM study_streaks WHERE user_id = ?) as total_minutes
    `).get(req.user.id, req.user.id, req.user.id, req.user.id);

    const allUsers = db.prepare(`
      SELECT u.id,
        (SELECT SUM(study_hours) FROM progress WHERE user_id = u.id) as total_hours,
        (SELECT AVG(score * 100.0 / max_score) FROM progress WHERE user_id = u.id) as avg_score,
        (SELECT COUNT(*) FROM progress WHERE user_id = u.id AND completed = 1) as topics_completed
      FROM users u
      WHERE u.id != ?
    `).all(req.user.id);

    const totalUsers = allUsers.length + 1;
    let hoursRank = 1, scoreRank = 1, topicsRank = 1;

    allUsers.forEach(u => {
      if ((u.total_hours || 0) > (myStats.total_hours || 0)) hoursRank++;
      if ((u.avg_score || 0) > (myStats.avg_score || 0)) scoreRank++;
      if ((u.topics_completed || 0) > (myStats.topics_completed || 0)) topicsRank++;
    });

    res.json({
      your_stats: {
        total_hours: myStats.total_hours || 0,
        avg_score: Math.round(myStats.avg_score || 0),
        topics_completed: myStats.topics_completed || 0,
        total_study_minutes: myStats.total_minutes || 0
      },
      rankings: {
        hours_rank: hoursRank,
        score_rank: scoreRank,
        topics_rank: topicsRank,
        total_users: totalUsers
      },
      percentiles: {
        hours: Math.round(((totalUsers - hoursRank) / totalUsers) * 100),
        score: Math.round(((totalUsers - scoreRank) / totalUsers) * 100),
        topics: Math.round(((totalUsers - topicsRank) / totalUsers) * 100)
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const group = db.prepare('SELECT * FROM study_groups WHERE id = ? AND created_by = ?').get(req.params.id, req.user.id);
    if (!group) return res.status(403).json({ error: 'Only the group creator can delete the group' });

    db.prepare('DELETE FROM group_schedules WHERE group_id = ?').run(req.params.id);
    db.prepare('DELETE FROM group_members WHERE group_id = ?').run(req.params.id);
    db.prepare('DELETE FROM study_groups WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
