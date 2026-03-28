import { useState, useEffect } from 'react';
import api from '../lib/api';
import { Plus, Trash2, X, Search, Pin, FileText, Save } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface Note {
  id: string;
  title: string;
  content: string;
  subject: string;
  tags: string;
  is_pinned: number;
  updated_at: string;
}

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [subjects, setSubjects] = useState<Array<{ id: string; name: string }>>([]);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ title: '', content: '', subject: '', tags: '' });

  useEffect(() => {
    Promise.all([api.get('/notes'), api.get('/subjects')]).then(([notesRes, subRes]) => {
      setNotes(notesRes.data);
      setSubjects(subRes.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const addNote = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/notes', { ...form, tags: form.tags.split(',').map(t => t.trim()).filter(Boolean) });
      setNotes([res.data, ...notes]);
      setShowAdd(false);
      setForm({ title: '', content: '', subject: '', tags: '' });
    } catch { /* ignore */ }
  };

  const saveNote = async () => {
    if (!selectedNote) return;
    setSaving(true);
    try {
      const res = await api.put(`/notes/${selectedNote.id}`, {
        ...selectedNote,
        title: editTitle,
        content: editContent,
        tags: typeof selectedNote.tags === 'string' ? JSON.parse(selectedNote.tags || '[]') : selectedNote.tags
      });
      setNotes(notes.map(n => n.id === selectedNote.id ? res.data : n));
      setSelectedNote(res.data);
    } catch { /* ignore */ }
    setSaving(false);
  };

  const deleteNote = async (id: string) => {
    await api.delete(`/notes/${id}`);
    setNotes(notes.filter(n => n.id !== id));
    if (selectedNote?.id === id) setSelectedNote(null);
  };

  const togglePin = async (note: Note) => {
    try {
      const res = await api.put(`/notes/${note.id}`, {
        ...note,
        is_pinned: note.is_pinned ? 0 : 1,
        tags: typeof note.tags === 'string' ? JSON.parse(note.tags || '[]') : note.tags
      });
      setNotes(notes.map(n => n.id === note.id ? res.data : n));
    } catch { /* ignore */ }
  };

  const selectNote = (note: Note) => {
    setSelectedNote(note);
    setEditContent(note.content);
    setEditTitle(note.title);
    setPreview(false);
  };

  const filtered = notes.filter(n => {
    if (search && !n.title.toLowerCase().includes(search.toLowerCase()) && !n.content.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" /></div>;
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Notes Editor</h2>
          <p className="text-sm text-slate-500 mt-0.5">Create and manage your study notes with Markdown support</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
          <Plus className="w-4 h-4" /> New Note
        </button>
      </div>

      <div className="flex gap-6 h-[calc(100vh-220px)]">
        <div className="w-80 flex-shrink-0 flex flex-col">
          <div className="relative mb-3">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search notes..." className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" />
          </div>
          <div className="flex-1 overflow-y-auto space-y-1">
            {filtered.length === 0 ? (
              <div className="text-center py-8">
                <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-400">No notes yet</p>
              </div>
            ) : (
              filtered.map(n => (
                <div
                  key={n.id}
                  onClick={() => selectNote(n)}
                  className={`p-3 rounded-lg cursor-pointer transition-colors ${
                    selectedNote?.id === n.id ? 'bg-indigo-50 border border-indigo-200' : 'bg-white border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-slate-700 truncate flex-1">{n.title}</p>
                    <div className="flex items-center gap-1 ml-2">
                      {n.is_pinned ? <Pin className="w-3 h-3 text-indigo-500" /> : null}
                      <button onClick={(e) => { e.stopPropagation(); togglePin(n); }} className="text-slate-300 hover:text-indigo-500">
                        <Pin className="w-3 h-3" />
                      </button>
                      <button onClick={(e) => { e.stopPropagation(); deleteNote(n.id); }} className="text-slate-300 hover:text-red-500">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 truncate">{n.content.substring(0, 60) || 'Empty note'}</p>
                  <p className="text-xs text-slate-400 mt-1">{n.subject && `${n.subject} | `}{new Date(n.updated_at).toLocaleDateString()}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="flex-1 bg-white rounded-xl border border-slate-200 flex flex-col overflow-hidden">
          {selectedNote ? (
            <>
              <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200">
                <input
                  value={editTitle}
                  onChange={e => setEditTitle(e.target.value)}
                  className="text-lg font-semibold text-slate-800 flex-1 outline-none bg-transparent"
                  placeholder="Note title"
                />
                <div className="flex items-center gap-2">
                  <div className="flex bg-slate-100 rounded-lg p-0.5">
                    <button onClick={() => setPreview(false)} className={`px-3 py-1 rounded-md text-xs font-medium ${!preview ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500'}`}>Edit</button>
                    <button onClick={() => setPreview(true)} className={`px-3 py-1 rounded-md text-xs font-medium ${preview ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500'}`}>Preview</button>
                  </div>
                  <button onClick={saveNote} disabled={saving} className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-medium hover:bg-indigo-700 disabled:opacity-50">
                    <Save className="w-3 h-3" /> {saving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto">
                {preview ? (
                  <div className="p-5 prose prose-sm prose-slate max-w-none">
                    <ReactMarkdown>{editContent}</ReactMarkdown>
                  </div>
                ) : (
                  <textarea
                    value={editContent}
                    onChange={e => setEditContent(e.target.value)}
                    className="w-full h-full p-5 text-sm text-slate-700 outline-none resize-none font-mono leading-relaxed"
                    placeholder="Write your notes here... Markdown is supported.&#10;&#10;# Heading 1&#10;## Heading 2&#10;**Bold text**&#10;*Italic text*&#10;- List item&#10;```code block```"
                  />
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500 font-medium">Select a note to start editing</p>
                <p className="text-sm text-slate-400 mt-1">Or create a new note to get started</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-slate-800">New Note</h3>
              <button onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={addNote} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
                <input value={form.title} onChange={e => setForm({...form, title: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Subject</label>
                <select value={form.subject} onChange={e => setForm({...form, subject: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none">
                  <option value="">Select subject</option>
                  {subjects.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Initial content</label>
                <textarea value={form.content} onChange={e => setForm({...form, content: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none font-mono" rows={4} placeholder="Start writing... Markdown supported" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Tags (comma-separated)</label>
                <input value={form.tags} onChange={e => setForm({...form, tags: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" placeholder="exam, review, chapter-1" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAdd(false)} className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</button>
                <button type="submit" className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700">Create Note</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
