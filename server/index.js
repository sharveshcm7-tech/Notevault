const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const { initializeDatabase } = require('./database');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

initializeDatabase();

const authRoutes = require('./routes/auth');
const scheduleRoutes = require('./routes/schedules');
const resourceRoutes = require('./routes/resources');
const progressRoutes = require('./routes/progress');
const noteRoutes = require('./routes/notes');
const flashcardRoutes = require('./routes/flashcards');
const quizRoutes = require('./routes/quizzes');
const pomodoroRoutes = require('./routes/pomodoro');
const streakRoutes = require('./routes/streaks');
const blocklistRoutes = require('./routes/blocklist');
const groupRoutes = require('./routes/groups');
const subjectRoutes = require('./routes/subjects');
const dashboardRoutes = require('./routes/dashboard');

app.use('/api/auth', authRoutes);
app.use('/api/schedules', scheduleRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/flashcards', flashcardRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/pomodoro', pomodoroRoutes);
app.use('/api/streaks', streakRoutes);
app.use('/api/blocklist', blocklistRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`NoteVault server running on port ${PORT}`);
});
