import { useState, useEffect } from 'react';
import api from '../lib/api';
import { Plus, X, TrendingUp, Award, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';

interface ProgressEntry {
  id: string;
  subject: string;
  topic: string;
  score: number;
  max_score: number;
  study_hours: number;
  completed: number;
  date: string;
}

interface Summary {
  subjects: Array<{ id: string; name: string; color: string; proficiency: number; total_hours: number }>;
  total_hours: number;
  average_score: number;
  topics_completed: number;
  total_topics: number;
  weekly_progress: Array<{ date: string; hours: number; avg_score: number }>;
  weak_topics: Array<{ subject: string; topic: string; percentage: number }>;
  strong_topics: Array<{ subject: string; topic: string; percentage: number }>;
}

interface Readiness {
  readiness_score: number;
  completion_rate: number;
  average_score: number;
  recent_trend: number;
  consistency_days: number;
  total_hours: number;
  subject_readiness: Array<{ subject: string; proficiency: number; hours: number; color: string }>;
  recommendations: Array<{ type: string; subject?: string; message: string; priority: string }>;
}

export default function ProgressPage() {
  const [progress, setProgress] = useState<ProgressEntry[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [readiness, setReadiness] = useState<Readiness | null>(null);
  const [subjects, setSubjects] = useState<Array<{ id: string; name: string }>>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'overview' | 'entries' | 'readiness'>('overview');
  const [form, setForm] = useState({ subject: '', topic: '', score: '', max_score: '100', study_hours: '', completed: false, notes: '' });

  useEffect(() => {
    Promise.all([
      api.get('/progress'),
      api.get('/progress/summary'),
      api.get('/progress/readiness'),
      api.get('/subjects')
    ]).then(([progRes, sumRes, readRes, subRes]) => {
      setProgress(progRes.data);
      setSummary(sumRes.data);
      setReadiness(readRes.data);
      setSubjects(subRes.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const addProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/progress', {
        ...form,
        score: parseFloat(form.score),
        max_score: parseFloat(form.max_score),
        study_hours: parseFloat(form.study_hours)
      });
      setProgress([res.data, ...progress]);
      setShowAdd(false);
      setForm({ subject: '', topic: '', score: '', max_score: '100', study_hours: '', completed: false, notes: '' });
      const [sumRes, readRes] = await Promise.all([api.get('/progress/summary'), api.get('/progress/readiness')]);
      setSummary(sumRes.data);
      setReadiness(readRes.data);
    } catch { /* ignore */ }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" /></div>;
  }

  const radarData = summary?.subjects.map(s => ({ subject: s.name, proficiency: Math.round(s.proficiency), hours: s.total_hours })) || [];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Progress Tracker</h2>
          <p className="text-sm text-slate-500 mt-0.5">Track your preparation and readiness</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
          <Plus className="w-4 h-4" /> Log Progress
        </button>
      </div>

      <div className="flex bg-slate-100 rounded-lg p-1 w-fit">
        <button onClick={() => setTab('overview')} className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${tab === 'overview' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}>Overview</button>
        <button onClick={() => setTab('entries')} className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${tab === 'entries' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}>All Entries</button>
        <button onClick={() => setTab('readiness')} className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${tab === 'readiness' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}>Readiness Score</button>
      </div>

      {tab === 'overview' && summary && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-2xl font-bold text-slate-800">{summary.total_hours.toFixed(1)}</p>
              <p className="text-xs text-slate-500">Total Study Hours</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-2xl font-bold text-slate-800">{Math.round(summary.average_score)}%</p>
              <p className="text-xs text-slate-500">Average Score</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-2xl font-bold text-slate-800">{summary.topics_completed}</p>
              <p className="text-xs text-slate-500">Topics Completed</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-2xl font-bold text-slate-800">{summary.total_topics}</p>
              <p className="text-xs text-slate-500">Total Topics</p>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <h3 className="font-semibold text-slate-800 mb-4">Subject Proficiency</h3>
              {radarData.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="#e2e8f0" />
                    <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                    <Radar name="Proficiency" dataKey="proficiency" stroke="#6366f1" fill="#6366f1" fillOpacity={0.2} />
                  </RadarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-56 flex items-center justify-center text-slate-400 text-sm">No data yet</div>
              )}
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <h3 className="font-semibold text-slate-800 mb-4">Subject Progress</h3>
              <div className="space-y-3">
                {summary.subjects.map(s => (
                  <div key={s.id}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-slate-600">{s.name}</span>
                      <span className="text-xs text-slate-500">{Math.round(s.proficiency)}% | {s.total_hours.toFixed(1)}h</span>
                    </div>
                    <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(100, s.proficiency)}%`, backgroundColor: s.color }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <h3 className="font-semibold text-red-600 mb-3 flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> Weak Topics</h3>
              {summary.weak_topics.length > 0 ? (
                <div className="space-y-2">
                  {summary.weak_topics.map((t, i) => (
                    <div key={i} className="flex items-center justify-between p-2.5 rounded-lg bg-red-50">
                      <div>
                        <p className="text-sm font-medium text-slate-700">{t.topic}</p>
                        <p className="text-xs text-slate-400">{t.subject}</p>
                      </div>
                      <span className="text-sm font-semibold text-red-600">{Math.round(t.percentage)}%</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400 py-4 text-center">No weak topics identified</p>
              )}
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <h3 className="font-semibold text-green-600 mb-3 flex items-center gap-2"><Award className="w-4 h-4" /> Strong Topics</h3>
              {summary.strong_topics.length > 0 ? (
                <div className="space-y-2">
                  {summary.strong_topics.map((t, i) => (
                    <div key={i} className="flex items-center justify-between p-2.5 rounded-lg bg-green-50">
                      <div>
                        <p className="text-sm font-medium text-slate-700">{t.topic}</p>
                        <p className="text-xs text-slate-400">{t.subject}</p>
                      </div>
                      <span className="text-sm font-semibold text-green-600">{Math.round(t.percentage)}%</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400 py-4 text-center">No strong topics yet</p>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'entries' && (
        <div className="bg-white rounded-xl border border-slate-200">
          {progress.length === 0 ? (
            <div className="p-12 text-center">
              <TrendingUp className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-slate-700">No progress entries yet</h3>
              <p className="text-sm text-slate-400 mt-1">Log your first study session to start tracking</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {progress.map(p => (
                <div key={p.id} className="p-4 flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-sm font-bold ${
                    (p.score / p.max_score * 100) >= 70 ? 'bg-green-100 text-green-700' :
                    (p.score / p.max_score * 100) >= 40 ? 'bg-amber-100 text-amber-700' :
                    'bg-red-100 text-red-700'
                  }`}>
                    {Math.round(p.score / p.max_score * 100)}%
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-700">{p.topic}</p>
                    <p className="text-xs text-slate-400">{p.subject} | {p.study_hours}h | {new Date(p.date).toLocaleDateString()}</p>
                  </div>
                  {p.completed ? <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700 font-medium">Completed</span> : null}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'readiness' && readiness && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="flex items-center gap-6">
              <div className="relative w-32 h-32">
                <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                  <circle cx="50" cy="50" r="42" fill="none" stroke="#e2e8f0" strokeWidth="8" />
                  <circle cx="50" cy="50" r="42" fill="none" stroke={readiness.readiness_score >= 70 ? '#22c55e' : readiness.readiness_score >= 40 ? '#f59e0b' : '#ef4444'} strokeWidth="8" strokeDasharray={`${readiness.readiness_score * 2.64} 264`} strokeLinecap="round" />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-slate-800">{readiness.readiness_score}</p>
                    <p className="text-xs text-slate-400">Score</p>
                  </div>
                </div>
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold text-slate-800">Readiness Score</h3>
                <p className="text-sm text-slate-500 mt-1">
                  {readiness.readiness_score >= 70 ? 'You are well-prepared! Keep maintaining your study habits.' :
                   readiness.readiness_score >= 40 ? 'Good progress, but there is room for improvement. Focus on weak areas.' :
                   'You need more preparation. Increase your study hours and focus on fundamentals.'}
                </p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                  <div><p className="text-lg font-bold text-slate-800">{readiness.completion_rate}%</p><p className="text-xs text-slate-400">Completion</p></div>
                  <div><p className="text-lg font-bold text-slate-800">{readiness.average_score}%</p><p className="text-xs text-slate-400">Avg Score</p></div>
                  <div><p className="text-lg font-bold text-slate-800">{readiness.consistency_days}</p><p className="text-xs text-slate-400">Active Days</p></div>
                  <div><p className="text-lg font-bold text-slate-800">{readiness.total_hours}h</p><p className="text-xs text-slate-400">Total Hours</p></div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="font-semibold text-slate-800 mb-4">Subject Readiness</h3>
            {readiness.subject_readiness.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={readiness.subject_readiness.map(s => ({ name: s.subject, proficiency: Math.round(s.proficiency), hours: s.hours }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#94a3b8" domain={[0, 100]} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                  <Bar dataKey="proficiency" fill="#6366f1" radius={[4, 4, 0, 0]} name="Proficiency %" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-56 flex items-center justify-center text-slate-400 text-sm">No data available</div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="font-semibold text-slate-800 mb-4">AI Recommendations</h3>
            <div className="space-y-3">
              {readiness.recommendations.map((r, i) => (
                <div key={i} className={`p-3 rounded-lg border-l-4 ${
                  r.priority === 'high' ? 'bg-red-50 border-red-400' :
                  r.priority === 'medium' ? 'bg-amber-50 border-amber-400' :
                  'bg-green-50 border-green-400'
                }`}>
                  <p className="text-sm text-slate-700">{r.message}</p>
                  <p className="text-xs text-slate-400 mt-1">{r.type === 'weak_topic' ? `Subject: ${r.subject}` : r.type}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {showAdd && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-slate-800">Log Progress</h3>
              <button onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={addProgress} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Subject</label>
                  <select value={form.subject} onChange={e => setForm({...form, subject: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" required>
                    <option value="">Select</option>
                    {subjects.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Topic</label>
                  <input value={form.topic} onChange={e => setForm({...form, topic: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" required />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Score</label>
                  <input type="number" value={form.score} onChange={e => setForm({...form, score: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Max Score</label>
                  <input type="number" value={form.max_score} onChange={e => setForm({...form, max_score: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Study Hours</label>
                  <input type="number" step="0.5" value={form.study_hours} onChange={e => setForm({...form, study_hours: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" required />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Notes</label>
                <textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" rows={2} />
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input type="checkbox" checked={form.completed} onChange={e => setForm({...form, completed: e.target.checked})} className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
                Topic completed
              </label>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAdd(false)} className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</button>
                <button type="submit" className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700">Log Progress</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
