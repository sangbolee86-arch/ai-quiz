import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import CreateQuiz from './pages/CreateQuiz';
import EditQuiz from './pages/EditQuiz';
import NicknameEntry from './pages/NicknameEntry';
import QuizPlay from './pages/QuizPlay';
import Results from './pages/Results';
import LeaderboardPage from './pages/LeaderboardPage';
import QuizList from './pages/QuizList';
import AdminRoute from './components/AdminRoute';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/quiz/list" element={<QuizList />} />
        <Route path="/quiz/:setId/enter" element={<NicknameEntry />} />
        <Route path="/quiz/:setId/play" element={<QuizPlay />} />
        <Route path="/quiz/:setId/result" element={<Results />} />
        <Route path="/leaderboard/:setId" element={<LeaderboardPage />} />

        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
        <Route path="/admin/create" element={<AdminRoute><CreateQuiz /></AdminRoute>} />
        <Route path="/admin/edit/:setId" element={<AdminRoute><EditQuiz /></AdminRoute>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
