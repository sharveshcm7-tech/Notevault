import { useState, useEffect } from 'react';
import api from '../lib/api';
import { Plus, Trash2, X, Brain, Wand2, Play, ChevronLeft, CheckCircle2, XCircle } from 'lucide-react';

interface Quiz {
  id: string;
  title: string;
  subject: string;
  total_questions: number;
  attempts: number;
  best_score: number;
  created_at: string;
}

interface Question {
  question: string;
  options: string[];
  correct: number;
  explanation: string;
}

interface QuizResult {
  score: number;
  total: number;
  correct: number;
  results: Array<{ question: number; selected: number; correct: number; isCorrect: boolean }>;
}

export default function QuizzesPage() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [subjects, setSubjects] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'list' | 'take' | 'result' | 'create'>('list');
  const [showGenerate, setShowGenerate] = useState(false);
  const [currentQuiz, setCurrentQuiz] = useState<{ id: string; title: string; questions: Question[] } | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [genForm, setGenForm] = useState({ subject: '', topic: '', num_questions: 5 });
  const [createForm, setCreateForm] = useState({ title: '', subject: '', questions: [{ question: '', options: ['', '', '', ''], correct: 0, explanation: '' }] });

  useEffect(() => {
    Promise.all([api.get('/quizzes'), api.get('/subjects')]).then(([qRes, sRes]) => {
      setQuizzes(qRes.data);
      setSubjects(sRes.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const takeQuiz = async (quiz: Quiz) => {
    const res = await api.get(`/quizzes/${quiz.id}`);
    setCurrentQuiz(res.data);
    setAnswers(new Array(res.data.questions.length).fill(-1));
    setCurrentQ(0);
    setResult(null);
    setMode('take');
  };

  const submitQuiz = async () => {
    if (!currentQuiz) return;
    const res = await api.post(`/quizzes/${currentQuiz.id}/attempt`, { answers, time_taken: 0 });
    setResult(res.data);
    setMode('result');
    const updated = await api.get('/quizzes');
    setQuizzes(updated.data);
  };

  const generateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await api.post('/quizzes/generate', genForm);
    setCurrentQuiz(res.data);
    setAnswers(new Array(res.data.questions.length).fill(-1));
    setCurrentQ(0);
    setShowGenerate(false);
    setMode('take');
    const updated = await api.get('/quizzes');
    setQuizzes(updated.data);
  };

  const createQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/quizzes', createForm);
    const updated = await api.get('/quizzes');
    setQuizzes(updated.data);
    setMode('list');
    setCreateForm({ title: '', subject: '', questions: [{ question: '', options: ['', '', '', ''], correct: 0, explanation: '' }] });
  };

  const addQuestion = () => {
    setCreateForm({
      ...createForm,
      questions: [...createForm.questions, { question: '', options: ['', '', '', ''], correct: 0, explanation: '' }]
    });
  };

  const updateQuestion = (idx: number, field: string, value: string | number) => {
    const questions = [...createForm.questions];
    (questions[idx] as Record<string, unknown>)[field] = value;
    setCreateForm({ ...createForm, questions });
  };

  const updateOption = (qIdx: number, oIdx: number, value: string) => {
    const questions = [...createForm.questions];
    questions[qIdx].options[oIdx] = value;
    setCreateForm({ ...createForm, questions });
  };

  const deleteQuiz = async (id: string) => {
    await api.delete(`/quizzes/${id}`);
    setQuizzes(quizzes.filter(q => q.id !== id));
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" /></div>;
  }

  if (mode === 'take' && currentQuiz) {
    const q = currentQuiz.questions[currentQ];
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <button onClick={() => setMode('list')} className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700">
            <ChevronLeft className="w-4 h-4" /> Back
          </button>
          <span className="text-sm text-slate-500">Question {currentQ + 1} of {currentQuiz.questions.length}</span>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="text-lg font-semibold text-slate-800 mb-5">{q.question}</h3>
          <div className="space-y-2">
            {q.options.map((opt, i) => (
              <button
                key={i}
                onClick={() => { const a = [...answers]; a[currentQ] = i; setAnswers(a); }}
                className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors ${
                  answers[currentQ] === i ? 'border-indigo-300 bg-indigo-50 text-indigo-700' : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <span className="font-medium mr-2">{String.fromCharCode(65 + i)}.</span>
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between">
          <button
            onClick={() => setCurrentQ(Math.max(0, currentQ - 1))}
            disabled={currentQ === 0}
            className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >Previous</button>

          <div className="flex gap-1">
            {currentQuiz.questions.map((_, i) => (
              <button key={i} onClick={() => setCurrentQ(i)} className={`w-8 h-8 rounded-lg text-xs font-medium ${
                i === currentQ ? 'bg-indigo-600 text-white' : answers[i] >= 0 ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500'
              }`}>{i + 1}</button>
            ))}
          </div>

          {currentQ < currentQuiz.questions.length - 1 ? (
            <button onClick={() => setCurrentQ(currentQ + 1)} className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700">Next</button>
          ) : (
            <button onClick={submitQuiz} className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700">Submit</button>
          )}
        </div>
      </div>
    );
  }

  if (mode === 'result' && result && currentQuiz) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 text-center">
          <div className={`w-20 h-20 rounded-full mx-auto mb-4 flex items-center justify-center ${result.score >= 70 ? 'bg-green-100' : result.score >= 40 ? 'bg-amber-100' : 'bg-red-100'}`}>
            <span className={`text-2xl font-bold ${result.score >= 70 ? 'text-green-700' : result.score >= 40 ? 'text-amber-700' : 'text-red-700'}`}>{Math.round(result.score)}%</span>
          </div>
          <h3 className="text-lg font-bold text-slate-800">Quiz Complete</h3>
          <p className="text-sm text-slate-500 mt-1">{result.correct} out of {result.total} correct</p>
        </div>

        <div className="space-y-3">
          {currentQuiz.questions.map((q, i) => {
            const r = result.results[i];
            return (
              <div key={i} className={`bg-white rounded-xl border p-4 ${r?.isCorrect ? 'border-green-200' : 'border-red-200'}`}>
                <div className="flex items-start gap-2">
                  {r?.isCorrect ? <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" /> : <XCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />}
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-700">{q.question}</p>
                    {!r?.isCorrect && (
                      <p className="text-xs text-green-600 mt-1">Correct answer: {q.options[q.correct]}</p>
                    )}
                    {q.explanation && <p className="text-xs text-slate-400 mt-1">{q.explanation}</p>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <button onClick={() => setMode('list')} className="w-full px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700">Back to Quizzes</button>
      </div>
    );
  }

  if (mode === 'create') {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <button onClick={() => setMode('list')} className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700">
            <ChevronLeft className="w-4 h-4" /> Back
          </button>
          <h2 className="text-xl font-bold text-slate-800">Create Quiz</h2>
          <div />
        </div>
        <form onSubmit={createQuiz} className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
                <input value={createForm.title} onChange={e => setCreateForm({...createForm, title: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Subject</label>
                <select value={createForm.subject} onChange={e => setCreateForm({...createForm, subject: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" required>
                  <option value="">Select</option>
                  {subjects.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
                </select>
              </div>
            </div>
          </div>

          {createForm.questions.map((q, qi) => (
            <div key={qi} className="bg-white rounded-xl border border-slate-200 p-5">
              <p className="text-sm font-semibold text-slate-500 mb-3">Question {qi + 1}</p>
              <input value={q.question} onChange={e => updateQuestion(qi, 'question', e.target.value)} placeholder="Enter question" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm mb-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" required />
              <div className="space-y-2">
                {q.options.map((opt, oi) => (
                  <div key={oi} className="flex items-center gap-2">
                    <input type="radio" name={`correct-${qi}`} checked={q.correct === oi} onChange={() => updateQuestion(qi, 'correct', oi)} className="text-indigo-600" />
                    <input value={opt} onChange={e => updateOption(qi, oi, e.target.value)} placeholder={`Option ${String.fromCharCode(65 + oi)}`} className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" required />
                  </div>
                ))}
              </div>
              <input value={q.explanation} onChange={e => updateQuestion(qi, 'explanation', e.target.value)} placeholder="Explanation (optional)" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm mt-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" />
            </div>
          ))}

          <button type="button" onClick={addQuestion} className="w-full px-4 py-2 border-2 border-dashed border-slate-300 rounded-xl text-sm font-medium text-slate-500 hover:border-indigo-300 hover:text-indigo-600 transition-colors">
            Add Another Question
          </button>

          <div className="flex gap-3">
            <button type="button" onClick={() => setMode('list')} className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</button>
            <button type="submit" className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700">Create Quiz</button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Quizzes</h2>
          <p className="text-sm text-slate-500 mt-0.5">Test your knowledge with quizzes</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowGenerate(true)} className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 transition-colors">
            <Wand2 className="w-4 h-4" /> Auto Generate
          </button>
          <button onClick={() => setMode('create')} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
            <Plus className="w-4 h-4" /> Create Quiz
          </button>
        </div>
      </div>

      {quizzes.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Brain className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-700">No quizzes yet</h3>
          <p className="text-sm text-slate-400 mt-1">Create a quiz manually or auto-generate one from your syllabus</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {quizzes.map(q => (
            <div key={q.id} className="bg-white rounded-xl border border-slate-200 p-5 hover:shadow-sm transition-shadow">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-800">{q.title}</h3>
                  <p className="text-xs text-slate-400 mt-0.5">{q.subject} | {q.total_questions} questions</p>
                  <div className="flex items-center gap-3 mt-2">
                    <span className="text-xs text-slate-500">Attempts: {q.attempts}</span>
                    {q.best_score > 0 && <span className="text-xs text-green-600 font-medium">Best: {Math.round(q.best_score)}%</span>}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => takeQuiz(q)} className="p-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors">
                    <Play className="w-4 h-4" />
                  </button>
                  <button onClick={() => deleteQuiz(q.id)} className="text-slate-300 hover:text-red-500">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showGenerate && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-slate-800">Auto Generate Quiz</h3>
              <button onClick={() => setShowGenerate(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={generateQuiz} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Subject</label>
                <select value={genForm.subject} onChange={e => setGenForm({...genForm, subject: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" required>
                  <option value="">Select subject</option>
                  {subjects.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Topic (optional)</label>
                <input value={genForm.topic} onChange={e => setGenForm({...genForm, topic: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" placeholder="e.g., Algebra, Photosynthesis" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Number of questions</label>
                <input type="number" min={1} max={20} value={genForm.num_questions} onChange={e => setGenForm({...genForm, num_questions: parseInt(e.target.value)})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowGenerate(false)} className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</button>
                <button type="submit" className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700">Generate Quiz</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
