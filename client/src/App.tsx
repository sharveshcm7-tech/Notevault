import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import Schedule from './pages/Schedule';
import Resources from './pages/Resources';
import Progress from './pages/Progress';
import Notes from './pages/Notes';
import Flashcards from './pages/Flashcards';
import Quizzes from './pages/Quizzes';
import Pomodoro from './pages/Pomodoro';
import Blocklist from './pages/Blocklist';
import Streaks from './pages/Streaks';
import Groups from './pages/Groups';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (user) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
          <Route path="/signup" element={<PublicRoute><Signup /></PublicRoute>} />
          <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="schedule" element={<Schedule />} />
            <Route path="resources" element={<Resources />} />
            <Route path="progress" element={<Progress />} />
            <Route path="notes" element={<Notes />} />
            <Route path="flashcards" element={<Flashcards />} />
            <Route path="quizzes" element={<Quizzes />} />
            <Route path="pomodoro" element={<Pomodoro />} />
            <Route path="blocklist" element={<Blocklist />} />
            <Route path="streaks" element={<Streaks />} />
            <Route path="groups" element={<Groups />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
