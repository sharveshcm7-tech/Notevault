import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import {
  Clock, TrendingUp, Target, Timer, Flame, Layers, Brain,
  FolderOpen, Calendar, ArrowRight
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line
} from 'recharts';

interface DashboardData {
  upcoming_schedules: Array<{ id: string; title: string; subject: string; start_time: string; end_time: string; priority: string; color: string }>;
  recent_notes: Array<{ id: string; title: string; subject: string; updated_at: string }>;
  stats: {
    total_study_hours: number;
    average_score: number;
    topics_completed: number;
    total_topics: number;
    pomodoro_today: number;
    pomodoro_minutes_today: number;
    current_streak: number;
    flashcards_due: number;
    quiz_count: number;
    resource_count: number;
  };
  subjects: Array<{ id: string; name: string; color: string; proficiency: number; total_hours: number }>;
  streak_history: Array<{ date: string; minutes_studied: number; sessions_completed: number }>;
  weekly_progress: Array<{ date: string; hours: number; avg_score: number }>;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard').then(res => {
      setData(res.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (!data) return null;

  const statCards = [
    { label: 'Study Hours', value: data.stats.total_study_hours, icon: Clock, color: 'bg-blue-50 text-blue-600', link: '/progress' },
    { label: 'Avg Score', value: `${data.stats.average_score}%`, icon: TrendingUp, color: 'bg-green-50 text-green-600', link: '/progress' },
    { label: 'Topics Done', value: `${data.stats.topics_completed}/${data.stats.total_topics}`, icon: Target, color: 'bg-purple-50 text-purple-600', link: '/progress' },
    { label: 'Day Streak', value: data.stats.current_streak, icon: Flame, color: 'bg-orange-50 text-orange-600', link: '/streaks' },
    { label: 'Pomodoro Today', value: data.stats.pomodoro_today, icon: Timer, color: 'bg-rose-50 text-rose-600', link: '/pomodoro' },
    { label: 'Cards Due', value: data.stats.flashcards_due, icon: Layers, color: 'bg-teal-50 text-teal-600', link: '/flashcards' },
    { label: 'Quizzes', value: data.stats.quiz_count, icon: Brain, color: 'bg-indigo-50 text-indigo-600', link: '/quizzes' },
    { label: 'Resources', value: data.stats.resource_count, icon: FolderOpen, color: 'bg-amber-50 text-amber-600', link: '/resources' },
  ];

  const streakChartData = [...(data.streak_history || [])].reverse().map(s => ({
    date: new Date(s.date).toLocaleDateString('en-US', { weekday: 'short' }),
    minutes: s.minutes_studied
  }));

  const weeklyChartData = (data.weekly_progress || []).map(w => ({
    date: new Date(w.date).toLocaleDateString('en-US', { weekday: 'short' }),
    hours: w.hours,
    score: Math.round(w.avg_score)
  }));

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">
            Welcome back, {user?.full_name || user?.username}
          </h2>
          <p className="text-slate-500 text-sm mt-1">Here is your study overview for today</p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.label} to={card.link} className="bg-white rounded-xl border border-slate-200 p-4 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${card.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-800">{card.value}</p>
                  <p className="text-xs text-slate-500">{card.label}</p>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-800">Study Activity</h3>
            <span className="text-xs text-slate-400">Last 7 days</span>
          </div>
          {streakChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={streakChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <YAxis tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Bar dataKey="minutes" fill="#6366f1" radius={[4, 4, 0, 0]} name="Minutes" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-slate-400 text-sm">
              No study activity yet. Start a Pomodoro session to track your progress.
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-800">Weekly Progress</h3>
            <span className="text-xs text-slate-400">Score trend</span>
          </div>
          {weeklyChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={weeklyChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <YAxis tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Line type="monotone" dataKey="score" stroke="#6366f1" strokeWidth={2} dot={{ r: 4 }} name="Score %" />
                <Line type="monotone" dataKey="hours" stroke="#14b8a6" strokeWidth={2} dot={{ r: 4 }} name="Hours" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-slate-400 text-sm">
              No progress data yet. Log your study progress to see trends.
            </div>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-800">Upcoming Schedule</h3>
            <Link to="/schedule" className="text-indigo-600 text-xs font-medium hover:underline flex items-center gap-1">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          {data.upcoming_schedules.length > 0 ? (
            <div className="space-y-3">
              {data.upcoming_schedules.map(s => (
                <div key={s.id} className="flex items-center gap-3 p-2.5 rounded-lg bg-slate-50">
                  <div className="w-1 h-10 rounded-full" style={{ backgroundColor: s.color }} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-700 truncate">{s.title}</p>
                    <p className="text-xs text-slate-400">
                      {new Date(s.start_time).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                      {' '}at{' '}
                      {new Date(s.start_time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    s.priority === 'high' ? 'bg-red-100 text-red-700' :
                    s.priority === 'medium' ? 'bg-amber-100 text-amber-700' :
                    'bg-green-100 text-green-700'
                  }`}>{s.priority}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400 py-4 text-center">No upcoming sessions</p>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-800">Subject Proficiency</h3>
          </div>
          {data.subjects.length > 0 ? (
            <div className="space-y-3">
              {data.subjects.map(s => (
                <div key={s.id}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-slate-600">{s.name}</span>
                    <span className="text-xs font-medium text-slate-500">{Math.round(s.proficiency)}%</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, s.proficiency)}%`, backgroundColor: s.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400 py-4 text-center">No subjects added yet</p>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-800">Recent Notes</h3>
            <Link to="/notes" className="text-indigo-600 text-xs font-medium hover:underline flex items-center gap-1">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          {data.recent_notes.length > 0 ? (
            <div className="space-y-2">
              {data.recent_notes.map(n => (
                <Link key={n.id} to="/notes" className="block p-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors">
                  <p className="text-sm font-medium text-slate-700 truncate">{n.title}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {n.subject && `${n.subject} - `}
                    {new Date(n.updated_at).toLocaleDateString()}
                  </p>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400 py-4 text-center">No notes yet</p>
          )}
        </div>
      </div>

      <div className="grid md:grid-cols-4 gap-4">
        <Link to="/schedule" className="bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl p-5 text-white hover:shadow-lg transition-shadow">
          <Calendar className="w-6 h-6 mb-2 opacity-80" />
          <h3 className="font-semibold">Generate Schedule</h3>
          <p className="text-xs mt-1 opacity-80">AI-powered study plan</p>
        </Link>
        <Link to="/pomodoro" className="bg-gradient-to-br from-rose-500 to-rose-600 rounded-xl p-5 text-white hover:shadow-lg transition-shadow">
          <Timer className="w-6 h-6 mb-2 opacity-80" />
          <h3 className="font-semibold">Start Focus Session</h3>
          <p className="text-xs mt-1 opacity-80">Pomodoro timer ready</p>
        </Link>
        <Link to="/flashcards" className="bg-gradient-to-br from-teal-500 to-teal-600 rounded-xl p-5 text-white hover:shadow-lg transition-shadow">
          <Layers className="w-6 h-6 mb-2 opacity-80" />
          <h3 className="font-semibold">Review Flashcards</h3>
          <p className="text-xs mt-1 opacity-80">{data.stats.flashcards_due} cards due</p>
        </Link>
        <Link to="/quizzes" className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-5 text-white hover:shadow-lg transition-shadow">
          <Brain className="w-6 h-6 mb-2 opacity-80" />
          <h3 className="font-semibold">Take a Quiz</h3>
          <p className="text-xs mt-1 opacity-80">Test your knowledge</p>
        </Link>
      </div>
    </div>
  );
}
