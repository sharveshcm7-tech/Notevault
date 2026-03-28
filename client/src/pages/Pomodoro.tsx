import { useState, useEffect, useRef } from 'react';
import api from '../lib/api';
import { Play, Pause, RotateCcw, Coffee, Timer } from 'lucide-react';

export default function PomodoroPage() {
  const [duration, setDuration] = useState(25);
  const [breakDuration, setBreakDuration] = useState(5);
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [subject, setSubject] = useState('');
  const [subjects, setSubjects] = useState<Array<{ id: string; name: string }>>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [stats, setStats] = useState({ total_sessions: 0, total_minutes: 0, today_sessions: 0, today_minutes: 0 });
  const [sessions, setSessions] = useState<Array<{ id: string; subject: string; duration: number; completed: number; started_at: string }>>([]);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    Promise.all([
      api.get('/subjects'),
      api.get('/pomodoro/stats'),
      api.get('/pomodoro')
    ]).then(([subRes, statRes, sessRes]) => {
      setSubjects(subRes.data);
      setStats(statRes.data);
      setSessions(sessRes.data);
    });
  }, []);

  useEffect(() => {
    if (isRunning && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (!isBreak && sessionId) {
        api.put(`/pomodoro/${sessionId}/complete`).then(() => {
          api.get('/pomodoro/stats').then(res => setStats(res.data));
          api.get('/pomodoro').then(res => setSessions(res.data));
        });
      }
      if (!isBreak) {
        setIsBreak(true);
        setTimeLeft(breakDuration * 60);
        setIsRunning(true);
      } else {
        setIsBreak(false);
        setTimeLeft(duration * 60);
        setIsRunning(false);
        setSessionId(null);
      }
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isRunning, timeLeft, isBreak, sessionId, breakDuration, duration]);

  const startTimer = async () => {
    if (!isRunning && !isBreak) {
      const res = await api.post('/pomodoro', { subject, duration, break_duration: breakDuration });
      setSessionId(res.data.id);
    }
    setIsRunning(true);
  };

  const pauseTimer = () => {
    setIsRunning(false);
  };

  const resetTimer = () => {
    setIsRunning(false);
    setIsBreak(false);
    setTimeLeft(duration * 60);
    setSessionId(null);
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const progress = isBreak
    ? ((breakDuration * 60 - timeLeft) / (breakDuration * 60)) * 100
    : ((duration * 60 - timeLeft) / (duration * 60)) * 100;

  const circumference = 2 * Math.PI * 120;
  const dashOffset = circumference - (progress / 100) * circumference;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-800">Pomodoro Timer</h2>
        <p className="text-sm text-slate-500 mt-0.5">Focus sessions with break tracking</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className={`rounded-2xl p-8 text-center ${isBreak ? 'bg-gradient-to-br from-teal-50 to-teal-100 border border-teal-200' : 'bg-white border border-slate-200'}`}>
            <p className="text-sm font-medium mb-6 ${isBreak ? 'text-teal-600' : 'text-slate-500'}">
              {isBreak ? 'Break Time' : isRunning ? 'Focus Mode' : 'Ready to Focus'}
            </p>

            <div className="relative w-64 h-64 mx-auto mb-8">
              <svg viewBox="0 0 256 256" className="w-full h-full -rotate-90">
                <circle cx="128" cy="128" r="120" fill="none" stroke="#e2e8f0" strokeWidth="6" />
                <circle
                  cx="128" cy="128" r="120" fill="none"
                  stroke={isBreak ? '#14b8a6' : '#6366f1'}
                  strokeWidth="6"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="round"
                  className="transition-all duration-1000"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <div>
                  <p className="text-5xl font-bold text-slate-800 font-mono">
                    {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
                  </p>
                  {isBreak && <p className="text-sm text-teal-600 mt-2 flex items-center justify-center gap-1"><Coffee className="w-4 h-4" /> Take a break</p>}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3">
              {!isRunning ? (
                <button onClick={startTimer} className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 transition-colors">
                  <Play className="w-5 h-5" /> {sessionId ? 'Resume' : 'Start'}
                </button>
              ) : (
                <button onClick={pauseTimer} className="flex items-center gap-2 px-6 py-3 bg-amber-500 text-white rounded-xl text-sm font-medium hover:bg-amber-600 transition-colors">
                  <Pause className="w-5 h-5" /> Pause
                </button>
              )}
              <button onClick={resetTimer} className="flex items-center gap-2 px-6 py-3 border border-slate-300 text-slate-600 rounded-xl text-sm font-medium hover:bg-slate-50 transition-colors">
                <RotateCcw className="w-5 h-5" /> Reset
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 mt-4">
            <h3 className="font-semibold text-slate-800 mb-4">Settings</h3>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Focus (min)</label>
                <input type="number" min={1} max={60} value={duration} onChange={e => { setDuration(parseInt(e.target.value) || 25); if (!isRunning && !isBreak) setTimeLeft((parseInt(e.target.value) || 25) * 60); }} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" disabled={isRunning} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Break (min)</label>
                <input type="number" min={1} max={30} value={breakDuration} onChange={e => setBreakDuration(parseInt(e.target.value) || 5)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" disabled={isRunning} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Subject</label>
                <select value={subject} onChange={e => setSubject(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" disabled={isRunning}>
                  <option value="">General</option>
                  {subjects.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="font-semibold text-slate-800 mb-3">Statistics</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500">Today</span>
                <span className="text-sm font-semibold text-slate-800">{stats.today_sessions} sessions ({stats.today_minutes} min)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500">Total Sessions</span>
                <span className="text-sm font-semibold text-slate-800">{stats.total_sessions}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500">Total Focus Time</span>
                <span className="text-sm font-semibold text-slate-800">{Math.round(stats.total_minutes / 60 * 10) / 10}h</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="font-semibold text-slate-800 mb-3">Recent Sessions</h3>
            {sessions.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-4">No sessions yet</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {sessions.slice(0, 10).map(s => (
                  <div key={s.id} className="flex items-center gap-2 p-2 rounded-lg bg-slate-50">
                    <Timer className="w-4 h-4 text-slate-400" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-slate-600 truncate">{s.subject || 'General'} - {s.duration}min</p>
                      <p className="text-xs text-slate-400">{new Date(s.started_at).toLocaleString()}</p>
                    </div>
                    <span className={`text-xs px-1.5 py-0.5 rounded ${s.completed ? 'bg-green-100 text-green-600' : 'bg-slate-100 text-slate-500'}`}>
                      {s.completed ? 'Done' : 'Incomplete'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
