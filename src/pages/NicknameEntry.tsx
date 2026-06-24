import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { getQuizSetById, getQuestions } from '../lib/firestore';
import type { QuizSet } from '../types';

export default function NicknameEntry() {
  const { setId } = useParams<{ setId: string }>();
  const navigate = useNavigate();
  const { setNickname, setCurrentSet, setQuestions } = useStore();

  const [nickname, setNicknameVal] = useState('');
  const [department, setDepartment] = useState('');
  const [quizSet, setQuizSet] = useState<QuizSet | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!setId) return;
    getQuizSetById(setId).then(s => setQuizSet(s));
  }, [setId]);

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nickname.trim().length < 2) { setError('닉네임은 2자 이상 입력해주세요.'); return; }
    if (nickname.trim().length > 10) { setError('닉네임은 10자 이하로 입력해주세요.'); return; }
    setLoading(true);
    try {
      const questions = await getQuestions(setId!);
      setNickname(nickname.trim(), department.trim());
      setCurrentSet(quizSet!);
      setQuestions(questions);
      navigate(`/quiz/${setId}/play`);
    } catch {
      setError('오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {quizSet && (
          <div className="bg-white rounded-2xl shadow-sm border p-5 mb-4 text-center">
            <p className="text-xs text-indigo-600 font-medium mb-1">참여할 퀴즈</p>
            <h2 className="text-xl font-bold text-gray-900">{quizSet.title}</h2>
            <div className="flex justify-center gap-4 mt-3 text-sm text-gray-400">
              <span>{quizSet.settings.questionCount}문제</span>
              <span>문제당 {quizSet.settings.timerSeconds}초</span>
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-lg p-8">
          <div className="text-center mb-6">
            <div className="text-4xl mb-2">👤</div>
            <h1 className="text-xl font-bold text-gray-900">닉네임 입력</h1>
            <p className="text-gray-400 text-sm mt-1">리더보드에 표시될 이름입니다</p>
          </div>
          <form onSubmit={handleStart} className="space-y-4">
            <div>
              <input
                value={nickname}
                onChange={e => setNicknameVal(e.target.value)}
                placeholder="닉네임 (2~10자)"
                maxLength={10}
                className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-center"
                autoFocus
              />
            </div>
            <div>
              <input
                value={department}
                onChange={e => setDepartment(e.target.value)}
                placeholder="부서/팀 (선택)"
                className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-400 text-center text-sm text-gray-600"
              />
            </div>
            {error && <p className="text-red-500 text-sm text-center">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white font-semibold py-3 rounded-xl transition-colors"
            >
              {loading ? '준비 중...' : '퀴즈 시작하기 →'}
            </button>
          </form>
        </div>

        <button onClick={() => navigate('/')} className="mt-4 w-full text-gray-400 hover:text-gray-600 text-sm text-center">
          ← 처음으로
        </button>
      </div>
    </div>
  );
}
