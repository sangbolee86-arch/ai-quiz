import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { subscribeLeaderboard, getQuizSetById } from '../lib/firestore';
import { useStore } from '../store/useStore';
import FloatingHomeButton from '../components/FloatingHomeButton';
import type { LeaderboardEntry, QuizSet } from '../types';

export default function LeaderboardPage() {
  const { setId } = useParams<{ setId: string }>();
  const navigate = useNavigate();
  const nickname = useStore(s => s.nickname);
  const [rankings, setRankings] = useState<LeaderboardEntry[]>([]);
  const [quizSet, setQuizSet] = useState<QuizSet | null>(null);

  useEffect(() => {
    if (!setId) return;
    getQuizSetById(setId).then(setQuizSet);
    const unsub = subscribeLeaderboard(setId, setRankings);
    return unsub;
  }, [setId]);

  const medalEmoji = (rank: number) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return `${rank}`;
  };

  const formatTime = (ms: number) => {
    const s = Math.round(ms / 1000);
    return s >= 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s}초`;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b px-6 py-4">
        <div className="max-w-2xl mx-auto flex justify-between items-center">
          <div>
            <p className="text-xs text-indigo-600 font-medium">실시간 리더보드</p>
            <h1 className="text-xl font-bold text-gray-900">{quizSet?.title ?? '...'}</h1>
          </div>
          <button onClick={() => navigate(-1)} className="text-gray-400 hover:text-gray-600 text-sm">
            ← 뒤로
          </button>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4">
        {rankings.length === 0 ? (
          <div className="text-center py-20 text-gray-400">아직 응시자가 없습니다.</div>
        ) : (
          <div className="space-y-2">
            {rankings.map((entry, i) => {
              const isMe = entry.nickname === nickname;
              return (
                <div
                  key={i}
                  className={`bg-white rounded-xl border p-4 flex items-center gap-4 ${isMe ? 'border-indigo-400 bg-indigo-50' : ''}`}
                >
                  <div className="w-10 text-center">
                    <span className={`font-bold text-lg ${entry.rank <= 3 ? 'text-2xl' : 'text-gray-400'}`}>
                      {medalEmoji(entry.rank)}
                    </span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-gray-900">{entry.nickname}</span>
                      {isMe && <span className="text-xs bg-indigo-600 text-white px-1.5 py-0.5 rounded-full">나</span>}
                      {entry.department && (
                        <span className="text-xs text-gray-400">{entry.department}</span>
                      )}
                    </div>
                    <div className="flex gap-3 text-xs text-gray-400 mt-0.5">
                      <span>⏱ {formatTime(entry.totalTimeMs)}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xl font-bold text-indigo-600">{entry.score}</span>
                    <span className="text-gray-400 text-sm">/{quizSet?.settings.questionCount}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <FloatingHomeButton />
    </div>
  );
}
