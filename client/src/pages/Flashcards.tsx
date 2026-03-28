import { useState, useEffect } from 'react';
import api from '../lib/api';
import { Plus, Trash2, X, Layers, RotateCcw, ChevronLeft, ThumbsUp, ThumbsDown, Minus } from 'lucide-react';

interface Deck {
  id: string;
  title: string;
  subject: string;
  description: string;
  card_count: number;
  due_count: number;
}

interface Card {
  id: string;
  front: string;
  back: string;
  difficulty: number;
  next_review: string;
  interval: number;
}

export default function FlashcardsPage() {
  const [decks, setDecks] = useState<Deck[]>([]);
  const [selectedDeck, setSelectedDeck] = useState<Deck | null>(null);
  const [cards, setCards] = useState<Card[]>([]);
  const [reviewCards, setReviewCards] = useState<Card[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [mode, setMode] = useState<'list' | 'cards' | 'review'>('list');
  const [showAddDeck, setShowAddDeck] = useState(false);
  const [showAddCard, setShowAddCard] = useState(false);
  const [loading, setLoading] = useState(true);
  const [subjects, setSubjects] = useState<Array<{ id: string; name: string }>>([]);
  const [deckForm, setDeckForm] = useState({ title: '', subject: '', description: '' });
  const [cardForm, setCardForm] = useState({ front: '', back: '' });

  useEffect(() => {
    Promise.all([api.get('/flashcards/decks'), api.get('/subjects')]).then(([deckRes, subRes]) => {
      setDecks(deckRes.data);
      setSubjects(subRes.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const addDeck = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await api.post('/flashcards/decks', deckForm);
    setDecks([...decks, { ...res.data, card_count: 0, due_count: 0 }]);
    setShowAddDeck(false);
    setDeckForm({ title: '', subject: '', description: '' });
  };

  const deleteDeck = async (id: string) => {
    await api.delete(`/flashcards/decks/${id}`);
    setDecks(decks.filter(d => d.id !== id));
    if (selectedDeck?.id === id) { setSelectedDeck(null); setMode('list'); }
  };

  const openDeck = async (deck: Deck) => {
    setSelectedDeck(deck);
    const res = await api.get(`/flashcards/decks/${deck.id}/cards`);
    setCards(res.data);
    setMode('cards');
  };

  const startReview = async () => {
    if (!selectedDeck) return;
    const res = await api.get(`/flashcards/decks/${selectedDeck.id}/review`);
    if (res.data.length === 0) {
      alert('No cards due for review right now!');
      return;
    }
    setReviewCards(res.data);
    setCurrentIndex(0);
    setFlipped(false);
    setMode('review');
  };

  const addCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDeck) return;
    const res = await api.post('/flashcards/cards', { ...cardForm, deck_id: selectedDeck.id });
    setCards([...cards, res.data]);
    setShowAddCard(false);
    setCardForm({ front: '', back: '' });
  };

  const reviewCard = async (quality: number) => {
    const card = reviewCards[currentIndex];
    await api.put(`/flashcards/cards/${card.id}/review`, { quality });

    if (currentIndex < reviewCards.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setFlipped(false);
    } else {
      alert('Review session complete!');
      setMode('cards');
      const res = await api.get('/flashcards/decks');
      setDecks(res.data);
    }
  };

  const deleteCard = async (id: string) => {
    await api.delete(`/flashcards/cards/${id}`);
    setCards(cards.filter(c => c.id !== id));
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" /></div>;
  }

  if (mode === 'review' && reviewCards.length > 0) {
    const card = reviewCards[currentIndex];
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <button onClick={() => setMode('cards')} className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700">
            <ChevronLeft className="w-4 h-4" /> Back to deck
          </button>
          <span className="text-sm text-slate-500">{currentIndex + 1} / {reviewCards.length}</span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden" style={{ minHeight: '320px' }}>
          <div onClick={() => setFlipped(!flipped)} className="cursor-pointer p-8 flex items-center justify-center" style={{ minHeight: '260px' }}>
            <div className="text-center">
              <p className="text-xs font-medium text-slate-400 mb-3">{flipped ? 'ANSWER' : 'QUESTION'}</p>
              <p className="text-xl text-slate-800 leading-relaxed">{flipped ? card.back : card.front}</p>
              {!flipped && <p className="text-xs text-slate-400 mt-4">Click to reveal answer</p>}
            </div>
          </div>

          {flipped && (
            <div className="border-t border-slate-200 p-4">
              <p className="text-xs text-slate-500 text-center mb-3">How well did you know this?</p>
              <div className="flex justify-center gap-3">
                <button onClick={() => reviewCard(1)} className="flex items-center gap-1.5 px-4 py-2 bg-red-100 text-red-700 rounded-lg text-sm font-medium hover:bg-red-200 transition-colors">
                  <ThumbsDown className="w-4 h-4" /> Again
                </button>
                <button onClick={() => reviewCard(3)} className="flex items-center gap-1.5 px-4 py-2 bg-amber-100 text-amber-700 rounded-lg text-sm font-medium hover:bg-amber-200 transition-colors">
                  <Minus className="w-4 h-4" /> Hard
                </button>
                <button onClick={() => reviewCard(4)} className="flex items-center gap-1.5 px-4 py-2 bg-green-100 text-green-700 rounded-lg text-sm font-medium hover:bg-green-200 transition-colors">
                  <ThumbsUp className="w-4 h-4" /> Good
                </button>
                <button onClick={() => reviewCard(5)} className="flex items-center gap-1.5 px-4 py-2 bg-blue-100 text-blue-700 rounded-lg text-sm font-medium hover:bg-blue-200 transition-colors">
                  <ThumbsUp className="w-4 h-4" /> Easy
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-center gap-1">
          {reviewCards.map((_, i) => (
            <div key={i} className={`w-2 h-2 rounded-full ${i === currentIndex ? 'bg-indigo-500' : i < currentIndex ? 'bg-green-400' : 'bg-slate-200'}`} />
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'cards' && selectedDeck) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => { setMode('list'); setSelectedDeck(null); }} className="text-slate-400 hover:text-slate-600">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-xl font-bold text-slate-800">{selectedDeck.title}</h2>
              <p className="text-sm text-slate-500">{cards.length} cards {selectedDeck.subject && `| ${selectedDeck.subject}`}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={startReview} className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition-colors">
              <RotateCcw className="w-4 h-4" /> Review Due
            </button>
            <button onClick={() => setShowAddCard(true)} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
              <Plus className="w-4 h-4" /> Add Card
            </button>
          </div>
        </div>

        {cards.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
            <Layers className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-slate-700">No flashcards yet</h3>
            <p className="text-sm text-slate-400 mt-1">Add your first flashcard to this deck</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-3">
            {cards.map(c => (
              <div key={c.id} className="bg-white rounded-xl border border-slate-200 p-4 hover:shadow-sm transition-shadow">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <p className="text-xs font-medium text-slate-400 mb-1">Q:</p>
                    <p className="text-sm text-slate-700">{c.front}</p>
                    <p className="text-xs font-medium text-slate-400 mb-1 mt-3">A:</p>
                    <p className="text-sm text-slate-500">{c.back}</p>
                  </div>
                  <button onClick={() => deleteCard(c.id)} className="text-slate-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                </div>
                <div className="flex items-center gap-2 mt-3">
                  <span className="text-xs text-slate-400">Next review: {new Date(c.next_review).toLocaleDateString()}</span>
                  <span className={`text-xs px-1.5 py-0.5 rounded ${c.difficulty ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                    {c.difficulty ? 'Hard' : 'Normal'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {showAddCard && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-lg p-6">
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-lg font-semibold text-slate-800">Add Flashcard</h3>
                <button onClick={() => setShowAddCard(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={addCard} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Front (Question)</label>
                  <textarea value={cardForm.front} onChange={e => setCardForm({...cardForm, front: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" rows={3} required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Back (Answer)</label>
                  <textarea value={cardForm.back} onChange={e => setCardForm({...cardForm, back: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" rows={3} required />
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setShowAddCard(false)} className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</button>
                  <button type="submit" className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700">Add Card</button>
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
          <h2 className="text-xl font-bold text-slate-800">Flashcards</h2>
          <p className="text-sm text-slate-500 mt-0.5">Spaced repetition learning system</p>
        </div>
        <button onClick={() => setShowAddDeck(true)} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
          <Plus className="w-4 h-4" /> New Deck
        </button>
      </div>

      {decks.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Layers className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-700">No flashcard decks yet</h3>
          <p className="text-sm text-slate-400 mt-1">Create your first deck to start learning</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {decks.map(d => (
            <div key={d.id} onClick={() => openDeck(d)} className="bg-white rounded-xl border border-slate-200 p-5 cursor-pointer hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div className="w-10 h-10 rounded-lg bg-teal-50 flex items-center justify-center mb-3">
                  <Layers className="w-5 h-5 text-teal-600" />
                </div>
                <button onClick={(e) => { e.stopPropagation(); deleteDeck(d.id); }} className="text-slate-300 hover:text-red-500">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <h3 className="text-sm font-semibold text-slate-800">{d.title}</h3>
              {d.subject && <p className="text-xs text-slate-400 mt-0.5">{d.subject}</p>}
              <div className="flex items-center gap-3 mt-3">
                <span className="text-xs text-slate-500">{d.card_count} cards</span>
                {d.due_count > 0 && <span className="text-xs px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full font-medium">{d.due_count} due</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {showAddDeck && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-slate-800">New Deck</h3>
              <button onClick={() => setShowAddDeck(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={addDeck} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
                <input value={deckForm.title} onChange={e => setDeckForm({...deckForm, title: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Subject</label>
                <select value={deckForm.subject} onChange={e => setDeckForm({...deckForm, subject: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none">
                  <option value="">Select subject</option>
                  {subjects.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea value={deckForm.description} onChange={e => setDeckForm({...deckForm, description: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" rows={2} />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowAddDeck(false)} className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</button>
                <button type="submit" className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700">Create Deck</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
