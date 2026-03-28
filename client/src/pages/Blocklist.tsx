import { useState, useEffect } from 'react';
import api from '../lib/api';
import { Plus, Trash2, X, Shield, ToggleLeft, ToggleRight } from 'lucide-react';

interface BlockedSite {
  id: string;
  url: string;
  is_active: number;
  created_at: string;
}

export default function BlocklistPage() {
  const [sites, setSites] = useState<BlockedSite[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [url, setUrl] = useState('');

  useEffect(() => {
    api.get('/blocklist').then(res => {
      setSites(res.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const addSite = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await api.post('/blocklist', { url });
    setSites([res.data, ...sites]);
    setShowAdd(false);
    setUrl('');
  };

  const toggleSite = async (id: string) => {
    await api.put(`/blocklist/${id}/toggle`);
    setSites(sites.map(s => s.id === id ? { ...s, is_active: s.is_active ? 0 : 1 } : s));
  };

  const deleteSite = async (id: string) => {
    await api.delete(`/blocklist/${id}`);
    setSites(sites.filter(s => s.id !== id));
  };

  const presets = [
    'facebook.com', 'twitter.com', 'instagram.com', 'tiktok.com',
    'youtube.com', 'reddit.com', 'netflix.com', 'twitch.tv'
  ];

  const addPreset = async (presetUrl: string) => {
    if (sites.some(s => s.url === presetUrl)) return;
    const res = await api.post('/blocklist', { url: presetUrl });
    setSites([res.data, ...sites]);
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" /></div>;
  }

  const activeSites = sites.filter(s => s.is_active);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Focus Guard</h2>
          <p className="text-sm text-slate-500 mt-0.5">Block distracting websites during study sessions</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
          <Plus className="w-4 h-4" /> Add Site
        </button>
      </div>

      <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl p-5 text-white">
        <div className="flex items-center gap-3">
          <Shield className="w-8 h-8 opacity-80" />
          <div>
            <h3 className="font-semibold">Distraction Shield Active</h3>
            <p className="text-sm opacity-80">{activeSites.length} sites currently blocked</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="font-semibold text-slate-800 mb-3">Quick Add - Common Distractions</h3>
        <div className="flex flex-wrap gap-2">
          {presets.map(p => {
            const isAdded = sites.some(s => s.url === p);
            return (
              <button
                key={p}
                onClick={() => addPreset(p)}
                disabled={isAdded}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                  isAdded ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed' :
                  'border-slate-200 text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-600'
                }`}
              >{p} {isAdded ? '(added)' : '+'}</button>
            );
          })}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200">
        <div className="px-5 py-3 border-b border-slate-200">
          <h3 className="font-semibold text-slate-800">Blocked Sites ({sites.length})</h3>
        </div>
        {sites.length === 0 ? (
          <div className="p-8 text-center">
            <Shield className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="text-sm text-slate-400">No sites blocked yet. Add sites to stay focused.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {sites.map(s => (
              <div key={s.id} className="flex items-center justify-between px-5 py-3">
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${s.is_active ? 'bg-green-500' : 'bg-slate-300'}`} />
                  <span className={`text-sm ${s.is_active ? 'text-slate-700 font-medium' : 'text-slate-400'}`}>{s.url}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => toggleSite(s.id)} className="text-slate-400 hover:text-indigo-600 transition-colors">
                    {s.is_active ? <ToggleRight className="w-6 h-6 text-green-500" /> : <ToggleLeft className="w-6 h-6" />}
                  </button>
                  <button onClick={() => deleteSite(s.id)} className="text-slate-300 hover:text-red-500 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-slate-800">Block Website</h3>
              <button onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={addSite} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Website URL</label>
                <input value={url} onChange={e => setUrl(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" placeholder="example.com" required />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowAdd(false)} className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</button>
                <button type="submit" className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700">Block Site</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
