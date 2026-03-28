import { useState, useEffect } from 'react';
import api from '../lib/api';
import { Plus, Trash2, X, Search, ExternalLink, Globe, FolderOpen, Filter } from 'lucide-react';

interface Resource {
  id: string;
  title: string;
  description: string;
  type: string;
  url: string;
  subject: string;
  tags: string;
  is_public: number;
  downloads: number;
  author: string;
  created_at: string;
}

export default function ResourcesPage() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [communityResources, setCommunityResources] = useState<Resource[]>([]);
  const [subjects, setSubjects] = useState<Array<{ id: string; name: string }>>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'my' | 'community'>('my');
  const [search, setSearch] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [form, setForm] = useState({ title: '', description: '', type: 'article', url: '', subject: '', tags: '', is_public: false });

  useEffect(() => {
    Promise.all([
      api.get('/resources'),
      api.get('/resources/community'),
      api.get('/subjects')
    ]).then(([resR, comR, subR]) => {
      setResources(resR.data);
      setCommunityResources(comR.data);
      setSubjects(subR.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const addResource = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/resources', {
        ...form,
        tags: form.tags.split(',').map(t => t.trim()).filter(Boolean)
      });
      setResources([res.data, ...resources]);
      setShowAdd(false);
      setForm({ title: '', description: '', type: 'article', url: '', subject: '', tags: '', is_public: false });
    } catch { /* ignore */ }
  };

  const deleteResource = async (id: string) => {
    await api.delete(`/resources/${id}`);
    setResources(resources.filter(r => r.id !== id));
  };

  const displayResources = tab === 'my' ? resources : communityResources;
  const filtered = displayResources.filter(r => {
    if (search && !r.title.toLowerCase().includes(search.toLowerCase()) && !r.description.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterSubject && r.subject !== filterSubject) return false;
    return true;
  });

  const typeColors: Record<string, string> = {
    article: 'bg-blue-100 text-blue-700',
    video: 'bg-red-100 text-red-700',
    book: 'bg-green-100 text-green-700',
    course: 'bg-purple-100 text-purple-700',
    pdf: 'bg-amber-100 text-amber-700',
    other: 'bg-slate-100 text-slate-700'
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" /></div>;
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Resource Hub</h2>
          <p className="text-sm text-slate-500 mt-0.5">Centralized learning materials and community resources</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
          <Plus className="w-4 h-4" /> Add Resource
        </button>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex bg-slate-100 rounded-lg p-1">
          <button onClick={() => setTab('my')} className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${tab === 'my' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}>My Resources</button>
          <button onClick={() => setTab('community')} className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${tab === 'community' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}>Community</button>
        </div>
        <div className="flex-1 relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search resources..." className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" />
        </div>
        <div className="relative">
          <Filter className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <select value={filterSubject} onChange={e => setFilterSubject(e.target.value)} className="pl-10 pr-8 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none appearance-none bg-white">
            <option value="">All subjects</option>
            {subjects.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <FolderOpen className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-700">No resources found</h3>
          <p className="text-sm text-slate-400 mt-1">{tab === 'my' ? 'Add your first learning resource' : 'No community resources available yet'}</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filtered.map(r => (
            <div key={r.id} className="bg-white rounded-xl border border-slate-200 p-5 hover:shadow-sm transition-shadow">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${typeColors[r.type] || typeColors.other}`}>{r.type}</span>
                    {r.is_public ? <Globe className="w-3.5 h-3.5 text-green-500" /> : null}
                  </div>
                  <h3 className="text-sm font-semibold text-slate-800 truncate">{r.title}</h3>
                  {r.description && <p className="text-xs text-slate-500 mt-1 line-clamp-2">{r.description}</p>}
                  <div className="flex items-center gap-3 mt-2">
                    {r.subject && <span className="text-xs text-slate-400">{r.subject}</span>}
                    {tab === 'community' && <span className="text-xs text-slate-400">by {r.author}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {r.url && (
                    <a href={r.url} target="_blank" rel="noopener noreferrer" className="text-slate-300 hover:text-indigo-500 transition-colors">
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                  {tab === 'my' && (
                    <button onClick={() => deleteResource(r.id)} className="text-slate-300 hover:text-red-500 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showAdd && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-slate-800">Add Resource</h3>
              <button onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={addResource} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
                <input value={form.title} onChange={e => setForm({...form, title: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
                  <select value={form.type} onChange={e => setForm({...form, type: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none">
                    <option value="article">Article</option>
                    <option value="video">Video</option>
                    <option value="book">Book</option>
                    <option value="course">Course</option>
                    <option value="pdf">PDF</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Subject</label>
                  <select value={form.subject} onChange={e => setForm({...form, subject: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none">
                    <option value="">Select subject</option>
                    {subjects.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">URL</label>
                <input value={form.url} onChange={e => setForm({...form, url: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" placeholder="https://..." />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" rows={2} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Tags (comma-separated)</label>
                <input value={form.tags} onChange={e => setForm({...form, tags: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" placeholder="react, javascript, tutorial" />
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input type="checkbox" checked={form.is_public} onChange={e => setForm({...form, is_public: e.target.checked})} className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
                Share with community
              </label>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAdd(false)} className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</button>
                <button type="submit" className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700">Add Resource</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
