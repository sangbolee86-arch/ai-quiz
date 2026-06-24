import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getActiveQuizSets, getQuestions } from '../lib/firestore';
import { useStore } from '../store/useStore';
import FloatingHomeButton from '../components/FloatingHomeButton';
import type { QuizSet } from '../types';

const diffLabel = { easy: '쉬움', medium: '보통', hard: '어려움' };
const typeLabel = { multiple: '객관식', short: '단답형', mixed: '혼합형' };

export default function QuizList() {
  const navigate = useNavigate();
  const { nickname, setCurrentSet, setQuestions } = useStore();
  const [sets, setSets] = useState<QuizSet[]>([]);
  const [loading, setLoading] = useState(true);
  const [startingId, setStartingId] = useState<string | null>(null);

  // 이름 없이 접근하면 홈으로
  useEffect(() => {
    if (!nickname) { navigate('/'); return; }
    getActiveQuizSets().then(data => { setSets(data); setLoading(false); });
  }, [nickname, navigate]);

  const shuffle = <T,>(arr: T[]): T[] => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  const handleSelect = async (set: QuizSet) => {
    setStartingId(set.id);
    try {
      const raw = await getQuestions(set.id);
      // 참여자마다 문제 순서 랜덤화, 보기(options)도 섞기
      const shuffled = shuffle(raw).map(q => ({
        ...q,
        options: q.options.length > 0 ? shuffle(q.options) : q.options,
      }));
      setCurrentSet(set);
      setQuestions(shuffled);
      navigate(`/quiz/${set.id}/play`);
    } catch {
      setStartingId(null);
      alert('퀴즈를 불러오는데 실패했습니다. 다시 시도해주세요.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b px-6 py-4">
        <div className="max-w-2xl mx-auto flex justify-between items-center">
          <div>
            <p className="text-xs text-indigo-600 font-medium mb-0.5">참여자: <span className="font-bold">{nickname}</span></p>
            <h1 className="text-xl font-bold text-gray-900">퀴즈 선택</h1>
          </div>
          <button onClick={() => navigate('/')} className="text-gray-400 hover:text-gray-600 text-sm">
            ← 이름 변경
          </button>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4">
        {loading && (
          <div className="text-center py-20 text-gray-400">퀴즈 목록 불러오는 중...</div>
        )}
        {!loading && sets.length === 0 && (
          <div className="text-center py-20">
            <div className="text-5xl mb-4">📭</div>
            <p className="text-gray-400">현재 공개된 퀴즈가 없습니다.</p>
          </div>
        )}
        <div className="space-y-3">
          {sets.map(set => (
            <button
              key={set.id}
              onClick={() => handleSelect(set)}
              disabled={!!startingId}
              className="w-full text-left bg-white rounded-xl border-2 border-gray-100 hover:border-indigo-400 hover:shadow-md p-5 transition-all disabled:opacity-60"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 text-lg mb-2">{set.title}</h3>
                  <div className="flex flex-wrap gap-2">
                    <span className="text-xs bg-indigo-50 text-indigo-600 px-2.5 py-1 rounded-full font-medium">
                      📝 {set.settings.questionCount}문제
                    </span>
                    <span className="text-xs bg-yellow-50 text-yellow-700 px-2.5 py-1 rounded-full font-medium">
                      ⏱ 문제당 {set.settings.timerSeconds}초
                    </span>
                    <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full font-medium">
                      {diffLabel[set.settings.difficulty]}
                    </span>
                    <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full font-medium">
                      {typeLabel[set.settings.questionType]}
                    </span>
                  </div>
                </div>
                <div className="ml-4 text-2xl">
                  {startingId === set.id ? (
                    <span className="text-base text-indigo-500 font-medium">준비 중...</span>
                  ) : '▶'}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
      <FloatingHomeButton />
    </div>
  );
}
