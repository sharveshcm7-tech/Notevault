import { useState, useEffect } from 'react';
import api from '../lib/api';
import { Flame, Calendar, Clock, Target } from 'lucide-react';

interface StreakDay {
  date: string;
  minutes_studied: number;
  sessions_completed: number;
}

interface StreakData {
  streaks: StreakDay[];
  current_streak: number;
  longest_streak: number;
  total_minutes: number;
  total_sessions: number;
}

export default function StreaksPage() {
  const [data, setData] = useState<StreakData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/streaks').then(res => {
      setData(res.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" /></div>;
  }

  if (!data) return null;

  const today = new Date();
  const calendarDays: Array<{ date: string; minutes: number; isToday: boolean }> = [];

  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const streakDay = data.streaks.find(s => s.date === dateStr);
    calendarDays.push({
      date: dateStr,
      minutes: streakDay?.minutes_studied || 0,
      isToday: i === 0
    });
  }

  const getIntensity = (minutes: number) => {
    if (minutes === 0) return 'bg-slate-100';
    if (minutes < 30) return 'bg-green-200';
    if (minutes < 60) return 'bg-green-400';
    if (minutes < 120) return 'bg-green-500';
    return 'bg-green-600';
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-800">Study Streaks</h2>
        <p className="text-sm text-slate-500 mt-0.5">Track your consistency and build study habits</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl border border-orange-200 p-5">
          <Flame className="w-6 h-6 text-orange-500 mb-2" />
          <p className="text-3xl font-bold text-slate-800">{data.current_streak}</p>
          <p className="text-sm text-slate-500">Current Streak</p>
        </div>
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl border border-purple-200 p-5">
          <Target className="w-6 h-6 text-purple-500 mb-2" />
          <p className="text-3xl font-bold text-slate-800">{data.longest_streak}</p>
          <p className="text-sm text-slate-500">Longest Streak</p>
        </div>
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl border border-blue-200 p-5">
          <Clock className="w-6 h-6 text-blue-500 mb-2" />
          <p className="text-3xl font-bold text-slate-800">{Math.round(data.total_minutes / 60 * 10) / 10}</p>
          <p className="text-sm text-slate-500">Total Hours</p>
        </div>
        <div className="bg-gradient-to-br from-teal-50 to-teal-100 rounded-xl border border-teal-200 p-5">
          <Calendar className="w-6 h-6 text-teal-500 mb-2" />
          <p className="text-3xl font-bold text-slate-800">{data.total_sessions}</p>
          <p className="text-sm text-slate-500">Total Sessions</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h3 className="font-semibold text-slate-800 mb-4">Activity Map - Last 30 Days</h3>
        <div className="grid grid-cols-10 gap-2">
          {calendarDays.map((day, i) => (
            <div key={i} className="group relative">
              <div className={`w-full aspect-square rounded-md ${getIntensity(day.minutes)} ${day.isToday ? 'ring-2 ring-indigo-400 ring-offset-1' : ''} transition-colors cursor-pointer`} />
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block z-10">
                <div className="bg-slate-800 text-white text-xs rounded-lg px-2 py-1 whitespace-nowrap">
                  {new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  : {day.minutes} min
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-end gap-2 mt-4">
          <span className="text-xs text-slate-400">Less</span>
          <div className="w-3 h-3 rounded-sm bg-slate-100" />
          <div className="w-3 h-3 rounded-sm bg-green-200" />
          <div className="w-3 h-3 rounded-sm bg-green-400" />
          <div className="w-3 h-3 rounded-sm bg-green-500" />
          <div className="w-3 h-3 rounded-sm bg-green-600" />
          <span className="text-xs text-slate-400">More</span>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h3 className="font-semibold text-slate-800 mb-4">Daily Breakdown</h3>
        {data.streaks.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-4">No study activity recorded yet. Start a Pomodoro session to begin tracking.</p>
        ) : (
          <div className="space-y-2">
            {[...data.streaks].reverse().map((s, i) => (
              <div key={i} className="flex items-center gap-4 p-3 rounded-lg bg-slate-50">
                <div className="text-sm font-medium text-slate-600 w-32">
                  {new Date(s.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                </div>
                <div className="flex-1">
                  <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div className="h-full bg-green-500 rounded-full" style={{ width: `${Math.min(100, (s.minutes_studied / 120) * 100)}%` }} />
                  </div>
                </div>
                <span className="text-sm text-slate-500 w-20 text-right">{s.minutes_studied} min</span>
                <span className="text-xs text-slate-400 w-16 text-right">{s.sessions_completed} sess.</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {data.current_streak > 0 && (
        <div className="bg-gradient-to-r from-orange-500 to-red-500 rounded-xl p-6 text-white text-center">
          <Flame className="w-10 h-10 mx-auto mb-2 opacity-80" />
          <h3 className="text-xl font-bold">{data.current_streak} Day Streak!</h3>
          <p className="text-sm opacity-80 mt-1">Keep up the great work! Consistency is key to mastery.</p>
        </div>
      )}
    </div>
  );
}
