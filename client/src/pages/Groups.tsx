import { useState, useEffect } from 'react';
import api from '../lib/api';
import { Plus, Trash2, X, Users, Copy, ChevronLeft, Calendar, UserPlus } from 'lucide-react';

interface Group {
  id: string;
  name: string;
  description: string;
  subject: string;
  invite_code: string;
  member_count: number;
  role: string;
  creator_name: string;
}

interface GroupDetail {
  id: string;
  name: string;
  description: string;
  subject: string;
  invite_code: string;
  members: Array<{ user_id: string; username: string; full_name: string; role: string }>;
  schedules: Array<{ id: string; title: string; description: string; start_time: string; end_time: string; created_by_name: string }>;
}

interface PeerComparison {
  your_stats: { total_hours: number; avg_score: number; topics_completed: number; total_study_minutes: number };
  rankings: { hours_rank: number; score_rank: number; topics_rank: number; total_users: number };
  percentiles: { hours: number; score: number; topics: number };
}

export default function GroupsPage() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<GroupDetail | null>(null);
  const [peerData, setPeerData] = useState<PeerComparison | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [showAddSchedule, setShowAddSchedule] = useState(false);
  const [tab, setTab] = useState<'groups' | 'peers'>('groups');
  const [createForm, setCreateForm] = useState({ name: '', description: '', subject: '', max_members: 10 });
  const [joinCode, setJoinCode] = useState('');
  const [scheduleForm, setScheduleForm] = useState({ title: '', description: '', start_time: '', end_time: '' });
  const [subjects, setSubjects] = useState<Array<{ id: string; name: string }>>([]);

  useEffect(() => {
    Promise.all([
      api.get('/groups'),
      api.get('/groups/peers/comparison'),
      api.get('/subjects')
    ]).then(([gRes, pRes, sRes]) => {
      setGroups(gRes.data);
      setPeerData(pRes.data);
      setSubjects(sRes.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const createGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/groups', createForm);
    const res = await api.get('/groups');
    setGroups(res.data);
    setShowCreate(false);
    setCreateForm({ name: '', description: '', subject: '', max_members: 10 });
  };

  const joinGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/groups/join', { invite_code: joinCode });
      const res = await api.get('/groups');
      setGroups(res.data);
      setShowJoin(false);
      setJoinCode('');
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string } } };
      alert(axiosErr.response?.data?.error || 'Failed to join group');
    }
  };

  const openGroup = async (group: Group) => {
    const res = await api.get(`/groups/${group.id}`);
    setSelectedGroup(res.data);
  };

  const deleteGroup = async (id: string) => {
    await api.delete(`/groups/${id}`);
    setGroups(groups.filter(g => g.id !== id));
    if (selectedGroup?.id === id) setSelectedGroup(null);
  };

  const addGroupSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroup) return;
    await api.post(`/groups/${selectedGroup.id}/schedules`, scheduleForm);
    const res = await api.get(`/groups/${selectedGroup.id}`);
    setSelectedGroup(res.data);
    setShowAddSchedule(false);
    setScheduleForm({ title: '', description: '', start_time: '', end_time: '' });
  };

  const copyInviteCode = (code: string) => {
    navigator.clipboard.writeText(code);
    alert('Invite code copied!');
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" /></div>;
  }

  if (selectedGroup) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <button onClick={() => setSelectedGroup(null)} className="text-slate-400 hover:text-slate-600">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <h2 className="text-xl font-bold text-slate-800">{selectedGroup.name}</h2>
            <p className="text-sm text-slate-500">{selectedGroup.description} {selectedGroup.subject && `| ${selectedGroup.subject}`}</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => copyInviteCode(selectedGroup.invite_code)} className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-600 rounded-lg text-xs font-medium hover:bg-slate-200">
              <Copy className="w-3.5 h-3.5" /> {selectedGroup.invite_code}
            </button>
            <button onClick={() => setShowAddSchedule(true)} className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-medium hover:bg-indigo-700">
              <Calendar className="w-3.5 h-3.5" /> Add Session
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="font-semibold text-slate-800 mb-3">Members ({selectedGroup.members.length})</h3>
            <div className="space-y-2">
              {selectedGroup.members.map(m => (
                <div key={m.user_id} className="flex items-center gap-3 p-2 rounded-lg bg-slate-50">
                  <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-xs font-bold text-indigo-700">
                    {(m.full_name || m.username).substring(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-700 truncate">{m.full_name || m.username}</p>
                    <p className="text-xs text-slate-400">@{m.username}</p>
                  </div>
                  {m.role === 'admin' && <span className="text-xs px-1.5 py-0.5 bg-indigo-100 text-indigo-600 rounded font-medium">Admin</span>}
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="font-semibold text-slate-800 mb-3">Group Study Sessions</h3>
            {selectedGroup.schedules.length === 0 ? (
              <div className="text-center py-8">
                <Calendar className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-400">No sessions scheduled yet</p>
              </div>
            ) : (
              <div className="space-y-2">
                {selectedGroup.schedules.map(s => (
                  <div key={s.id} className="flex items-center gap-4 p-3 rounded-lg bg-slate-50">
                    <div className="w-1.5 h-10 rounded-full bg-indigo-500" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-700">{s.title}</p>
                      <p className="text-xs text-slate-400">
                        {new Date(s.start_time).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                        {' '}at {new Date(s.start_time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                        {' '}- {new Date(s.end_time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    <span className="text-xs text-slate-400">by {s.created_by_name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {showAddSchedule && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-lg p-6">
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-lg font-semibold text-slate-800">Add Group Session</h3>
                <button onClick={() => setShowAddSchedule(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={addGroupSchedule} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
                  <input value={scheduleForm.title} onChange={e => setScheduleForm({...scheduleForm, title: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" required />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Start time</label>
                    <input type="datetime-local" value={scheduleForm.start_time} onChange={e => setScheduleForm({...scheduleForm, start_time: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">End time</label>
                    <input type="datetime-local" value={scheduleForm.end_time} onChange={e => setScheduleForm({...scheduleForm, end_time: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" required />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                  <textarea value={scheduleForm.description} onChange={e => setScheduleForm({...scheduleForm, description: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" rows={2} />
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setShowAddSchedule(false)} className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</button>
                  <button type="submit" className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700">Add Session</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Study Groups</h2>
          <p className="text-sm text-slate-500 mt-0.5">Collaborate with peers and track performance</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowJoin(true)} className="flex items-center gap-2 px-4 py-2 border border-slate-300 text-slate-600 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors">
            <UserPlus className="w-4 h-4" /> Join Group
          </button>
          <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
            <Plus className="w-4 h-4" /> Create Group
          </button>
        </div>
      </div>

      <div className="flex bg-slate-100 rounded-lg p-1 w-fit">
        <button onClick={() => setTab('groups')} className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${tab === 'groups' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}>My Groups</button>
        <button onClick={() => setTab('peers')} className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${tab === 'peers' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}>Peer Comparison</button>
      </div>

      {tab === 'groups' && (
        <>
          {groups.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
              <Users className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-slate-700">No study groups yet</h3>
              <p className="text-sm text-slate-400 mt-1">Create a group or join one with an invite code</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {groups.map(g => (
                <div key={g.id} onClick={() => openGroup(g)} className="bg-white rounded-xl border border-slate-200 p-5 cursor-pointer hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center mb-3">
                      <Users className="w-5 h-5 text-indigo-600" />
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={(e) => { e.stopPropagation(); copyInviteCode(g.invite_code); }} className="text-slate-300 hover:text-indigo-500" title="Copy invite code">
                        <Copy className="w-4 h-4" />
                      </button>
                      {g.role === 'admin' && (
                        <button onClick={(e) => { e.stopPropagation(); deleteGroup(g.id); }} className="text-slate-300 hover:text-red-500">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-800">{g.name}</h3>
                  {g.description && <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{g.description}</p>}
                  <div className="flex items-center gap-3 mt-3">
                    <span className="text-xs text-slate-500">{g.member_count} members</span>
                    {g.subject && <span className="text-xs text-slate-400">{g.subject}</span>}
                    <span className={`text-xs px-1.5 py-0.5 rounded ${g.role === 'admin' ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 text-slate-500'}`}>{g.role}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'peers' && peerData && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <h3 className="font-semibold text-slate-800 mb-4">Your Performance</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-slate-50 rounded-lg">
                <p className="text-2xl font-bold text-slate-800">{peerData.your_stats.total_hours.toFixed(1)}</p>
                <p className="text-xs text-slate-500">Study Hours</p>
              </div>
              <div className="text-center p-4 bg-slate-50 rounded-lg">
                <p className="text-2xl font-bold text-slate-800">{peerData.your_stats.avg_score}%</p>
                <p className="text-xs text-slate-500">Average Score</p>
              </div>
              <div className="text-center p-4 bg-slate-50 rounded-lg">
                <p className="text-2xl font-bold text-slate-800">{peerData.your_stats.topics_completed}</p>
                <p className="text-xs text-slate-500">Topics Completed</p>
              </div>
              <div className="text-center p-4 bg-slate-50 rounded-lg">
                <p className="text-2xl font-bold text-slate-800">{Math.round(peerData.your_stats.total_study_minutes / 60 * 10) / 10}h</p>
                <p className="text-xs text-slate-500">Focus Time</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <h3 className="font-semibold text-slate-800 mb-4">Anonymous Rankings</h3>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-slate-600">Study Hours</span>
                  <span className="text-sm text-slate-500">Rank #{peerData.rankings.hours_rank} of {peerData.rankings.total_users}</span>
                </div>
                <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${peerData.percentiles.hours}%` }} />
                </div>
                <p className="text-xs text-slate-400 mt-0.5">Top {100 - peerData.percentiles.hours}%</p>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-slate-600">Average Score</span>
                  <span className="text-sm text-slate-500">Rank #{peerData.rankings.score_rank} of {peerData.rankings.total_users}</span>
                </div>
                <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-green-500 rounded-full transition-all" style={{ width: `${peerData.percentiles.score}%` }} />
                </div>
                <p className="text-xs text-slate-400 mt-0.5">Top {100 - peerData.percentiles.score}%</p>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-slate-600">Topics Completed</span>
                  <span className="text-sm text-slate-500">Rank #{peerData.rankings.topics_rank} of {peerData.rankings.total_users}</span>
                </div>
                <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-purple-500 rounded-full transition-all" style={{ width: `${peerData.percentiles.topics}%` }} />
                </div>
                <p className="text-xs text-slate-400 mt-0.5">Top {100 - peerData.percentiles.topics}%</p>
              </div>
            </div>
            <p className="text-xs text-slate-400 mt-4 text-center">Rankings are anonymous - no personal data is shared</p>
          </div>
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-slate-800">Create Study Group</h3>
              <button onClick={() => setShowCreate(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={createGroup} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Group Name</label>
                <input value={createForm.name} onChange={e => setCreateForm({...createForm, name: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Subject</label>
                  <select value={createForm.subject} onChange={e => setCreateForm({...createForm, subject: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none">
                    <option value="">General</option>
                    {subjects.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Max Members</label>
                  <input type="number" min={2} max={50} value={createForm.max_members} onChange={e => setCreateForm({...createForm, max_members: parseInt(e.target.value)})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea value={createForm.description} onChange={e => setCreateForm({...createForm, description: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" rows={2} />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowCreate(false)} className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</button>
                <button type="submit" className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700">Create Group</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showJoin && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-slate-800">Join Study Group</h3>
              <button onClick={() => setShowJoin(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={joinGroup} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Invite Code</label>
                <input value={joinCode} onChange={e => setJoinCode(e.target.value.toUpperCase())} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none tracking-widest text-center font-mono text-lg" placeholder="ABCDEF" maxLength={6} required />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowJoin(false)} className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</button>
                <button type="submit" className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700">Join Group</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
