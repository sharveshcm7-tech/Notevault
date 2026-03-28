import { useState, useEffect } from 'react';
import api from '../lib/api';
import { Plus, Trash2, Wand2, X, Calendar } from 'lucide-react';

interface Schedule {
  id: string;
  title: string;
  subject: string;
  description: string;
  start_time: string;
  end_time: string;
  priority: string;
  status: string;
  color: string;
}

interface Subject {
  id: string;
  name: string;
  color: string;
}

export default function SchedulePage() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [showGenerate, setShowGenerate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ title: '', subject: '', description: '', start_time: '', end_time: '', priority: 'medium', color: '#6366f1' });
  const [genForm, setGenForm] = useState({ subjects: [] as string[], hours_per_day: 6, start_date: '', end_date: '' });

  useEffect(() => {
    Promise.all([
      api.get('/schedules'),
      api.get('/subjects')
    ]).then(([schedRes, subRes]) => {
      setSchedules(schedRes.data);
      setSubjects(subRes.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const addSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/schedules', form);
      setSchedules([...schedules, res.data]);
      setShowAdd(false);
      setForm({ title: '', subject: '', description: '', start_time: '', end_time: '', priority: 'medium', color: '#6366f1' });
    } catch { /* ignore */ }
  };

  const deleteSchedule = async (id: string) => {
    await api.delete(`/schedules/${id}`);
    setSchedules(schedules.filter(s => s.id !== id));
  };

  const generateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/schedules/generate', genForm);
      const updated = await api.get('/schedules');
      setSchedules(updated.data);
      setShowGenerate(false);
      alert(`Generated ${res.data.total} study sessions!`);
    } catch { /* ignore */ }
  };

  const toggleSubject = (name: string) => {
    setGenForm(prev => ({
      ...prev,
      subjects: prev.subjects.includes(name)
        ? prev.subjects.filter(s => s !== name)
        : [...prev.subjects, name]
    }));
  };

  const groupByDate = (items: Schedule[]) => {
    const groups: Record<string, Schedule[]> = {};
    items.forEach(s => {
      const date = new Date(s.start_time).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
      if (!groups[date]) groups[date] = [];
      groups[date].push(s);
    });
    return groups;
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" /></div>;
  }

  const grouped = groupByDate(schedules);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Study Schedule</h2>
          <p className="text-sm text-slate-500 mt-0.5">Plan and organize your study sessions</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowGenerate(true)} className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 transition-colors">
            <Wand2 className="w-4 h-4" /> AI Generate
          </button>
          <button onClick={() => setShowAdd(true)} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
            <Plus className="w-4 h-4" /> Add Session
          </button>
        </div>
      </div>

      {Object.keys(grouped).length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-700">No study sessions yet</h3>
          <p className="text-sm text-slate-400 mt-1">Create a session manually or let AI generate a study plan for you</p>
        </div>
      ) : (
        Object.entries(grouped).map(([date, items]) => (
          <div key={date}>
            <h3 className="text-sm font-semibold text-slate-500 mb-3">{date}</h3>
            <div className="space-y-2">
              {items.map(s => (
                <div key={s.id} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4 hover:shadow-sm transition-shadow">
                  <div className="w-1.5 h-12 rounded-full flex-shrink-0" style={{ backgroundColor: s.color }} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-800">{s.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {s.subject} | {new Date(s.start_time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} - {new Date(s.end_time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                    {s.description && <p className="text-xs text-slate-400 mt-1">{s.description}</p>}
                  </div>
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                    s.priority === 'high' ? 'bg-red-100 text-red-700' :
                    s.priority === 'medium' ? 'bg-amber-100 text-amber-700' :
                    'bg-green-100 text-green-700'
                  }`}>{s.priority}</span>
                  <button onClick={() => deleteSchedule(s.id)} className="text-slate-300 hover:text-red-500 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))
      )}

      {showAdd && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-slate-800">Add Study Session</h3>
              <button onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={addSchedule} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
                <input value={form.title} onChange={e => setForm({...form, title: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Subject</label>
                  <select value={form.subject} onChange={e => setForm({...form, subject: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none">
                    <option value="">Select subject</option>
                    {subjects.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Priority</label>
                  <select value={form.priority} onChange={e => setForm({...form, priority: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none">
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Start time</label>
                  <input type="datetime-local" value={form.start_time} onChange={e => setForm({...form, start_time: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">End time</label>
                  <input type="datetime-local" value={form.end_time} onChange={e => setForm({...form, end_time: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" required />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" rows={2} />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAdd(false)} className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</button>
                <button type="submit" className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700">Add Session</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showGenerate && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-slate-800">AI Schedule Generator</h3>
              <button onClick={() => setShowGenerate(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={generateSchedule} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Select Subjects</label>
                <div className="flex flex-wrap gap-2">
                  {subjects.map(s => (
                    <button
                      key={s.id} type="button"
                      onClick={() => toggleSubject(s.name)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                        genForm.subjects.includes(s.name)
                          ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                          : 'border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >{s.name}</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Study hours per day</label>
                <input type="number" min={1} max={16} value={genForm.hours_per_day} onChange={e => setGenForm({...genForm, hours_per_day: parseInt(e.target.value)})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Start date</label>
                  <input type="date" value={genForm.start_date} onChange={e => setGenForm({...genForm, start_date: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">End date</label>
                  <input type="date" value={genForm.end_date} onChange={e => setGenForm({...genForm, end_date: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" required />
                </div>
              </div>
              <p className="text-xs text-slate-400">The AI will adjust study time based on your performance — weaker subjects get more focus.</p>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowGenerate(false)} className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</button>
                <button type="submit" className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700">Generate Schedule</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
