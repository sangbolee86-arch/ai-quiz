import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { getQuestions } from '../lib/firestore';
import FloatingHomeButton from '../components/FloatingHomeButton';
import type { Question } from '../types';

export default function Results() {
  const { setId } = useParams<{ setId: string }>();
  const navigate = useNavigate();
  const { quizResult, currentSet, resetQuiz, nickname } = useStore();
  const [questions, setQuestions] = useState<Question[]>([]);

  useEffect(() => {
    if (setId) getQuestions(setId).then(setQuestions);
  }, [setId]);

  if (!quizResult || !currentSet) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-400 mb-4">결과 정보가 없습니다.</p>
          <button onClick={() => navigate('/')} className="text-indigo-600 underline">홈으로</button>
        </div>
      </div>
    );
  }

  const pct = Math.round((quizResult.score / quizResult.totalQuestions) * 100);
  const totalSec = Math.round(quizResult.totalTimeMs / 1000);
  const emoji = pct >= 80 ? '🏆' : pct >= 60 ? '🎉' : pct >= 40 ? '💪' : '📚';
  const message = pct >= 80 ? '훌륭합니다!' : pct >= 60 ? '잘 했어요!' : pct >= 40 ? '더 열심히 해봐요!' : '다시 도전해보세요!';

  const formatTime = (ms: number) => {
    const s = Math.round(ms / 1000);
    return s >= 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s}초`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-50 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Score card */}
        <div className="bg-white rounded-2xl shadow-lg p-8 text-center mb-6">
          <div className="text-6xl mb-3">{emoji}</div>
          <p className="text-gray-500 mb-1">{nickname}님의 결과</p>
          <h1 className="text-5xl font-bold text-gray-900 mb-1">
            {quizResult.score}<span className="text-2xl text-gray-400">/{quizResult.totalQuestions}</span>
          </h1>
          <p className="text-2xl font-semibold text-indigo-600 mb-2">{pct}점</p>
          <p className="text-gray-500 text-lg mb-4">{message}</p>
          <div className="flex justify-center gap-6 text-sm text-gray-400">
            <span>⏱ 총 시간: {totalSec}초</span>
            <span>🏅 순위: {quizResult.rank}위</span>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-3 mb-6">
          <button
            onClick={() => navigate(`/leaderboard/${setId}`)}
            className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-xl"
          >
            🏆 리더보드 보기
          </button>
          <button
            onClick={() => { resetQuiz(); navigate(`/quiz/${setId}/enter`); }}
            className="flex-1 border border-indigo-300 text-indigo-600 font-semibold py-3 rounded-xl hover:bg-indigo-50"
          >
            🔄 재도전
          </button>
        </div>

        {/* Question review */}
        <h2 className="text-lg font-bold text-gray-800 mb-4">문제별 결과</h2>
        <div className="space-y-4">
          {quizResult.results.map((r, i) => {
            const q = questions.find(qq => qq.id === r.questionId);
            const correct = r.isCorrect;
            const answer = r.correctAnswer || q?.answer || '';
            const explanation = r.explanation || q?.explanation || '';
            return (
              <div key={i} className={`bg-white rounded-xl border-2 p-5 ${correct ? 'border-green-200' : 'border-red-200'}`}>
                <div className="flex items-start gap-3 mb-3">
                  <span className={`text-lg font-bold ${correct ? 'text-green-500' : 'text-red-500'}`}>
                    {correct ? '✓' : '✗'}
                  </span>
                  <div className="flex-1">
                    <p className="text-xs text-gray-400 mb-1">Q{i + 1}</p>
                    <p className="font-medium text-gray-800">{q?.question}</p>
                  </div>
                </div>
                <div className="ml-8 space-y-1 text-sm">
                  {!correct && (
                    <p className="text-red-500">내 답: {r.selectedAnswer || '(시간 초과)'}</p>
                  )}
                  <p className="text-green-600 font-medium">정답: {answer}</p>
                  {explanation && (
                    <p className="text-gray-500 bg-gray-50 rounded-lg p-3 mt-2">{explanation}</p>
                  )}
                </div>
                <div className="ml-8 mt-2 text-xs text-gray-300">
                  {formatTime(r.questionId ? (useStore.getState().answers.find(a => a.questionId === r.questionId)?.timeSpentMs ?? 0) : 0)}
                </div>
              </div>
            );
          })}
        </div>

      </div>
      <FloatingHomeButton />
    </div>
  );
}
