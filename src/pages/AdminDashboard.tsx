import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAllQuizSets, toggleQuizStatus, getSetStats } from '../lib/firestore';
import { useStore } from '../store/useStore';
import FloatingHomeButton from '../components/FloatingHomeButton';
import type { QuizSet } from '../types';

interface SetStats { count: number; avg: number; completionRate: number; }

const statusLabel = { draft: '비공개', active: '공개', closed: '종료' };
const statusColor = {
  draft: 'bg-gray-100 text-gray-600',
  active: 'bg-green-100 text-green-700',
  closed: 'bg-red-100 text-red-600',
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const setIsAdmin = useStore(s => s.setIsAdmin);
  const [sets, setSets] = useState<QuizSet[]>([]);
  const [stats, setStats] = useState<Record<string, SetStats>>({});
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const data = await getAllQuizSets();
    setSets(data);
    const statsMap: Record<string, SetStats> = {};
    await Promise.all(data.map(async s => { statsMap[s.id] = await getSetStats(s.id); }));
    setStats(statsMap);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleToggle = async (set: QuizSet) => {
    const next = set.status === 'active' ? 'draft' : 'active';
    await toggleQuizStatus(set.id, next);
    await load();
  };

  const handleLogout = () => {
    setIsAdmin(false);
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold text-gray-900">🎯 관리자 대시보드</h1>
        <div className="flex gap-3">
          <button
            onClick={() => navigate('/admin/create')}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
          >
            + 퀴즈 생성
          </button>
          <button onClick={handleLogout} className="text-gray-400 hover:text-gray-600 text-sm px-3 py-2">
            로그아웃
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-6">
        {loading ? (
          <div className="text-center py-20 text-gray-400">로딩 중...</div>
        ) : sets.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-gray-400 mb-4">생성된 퀴즈가 없습니다.</p>
            <button
              onClick={() => navigate('/admin/create')}
              className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-medium"
            >
              첫 번째 퀴즈 만들기
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {sets.map(set => {
              const st = stats[set.id];
              return (
                <div key={set.id} className="bg-white rounded-xl shadow-sm border p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-1">
                        <h3 className="font-semibold text-gray-900 text-lg">{set.title}</h3>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColor[set.status]}`}>
                          {statusLabel[set.status]}
                        </span>
                      </div>
                      <p className="text-sm text-gray-400 mb-3">코드: <span className="font-mono font-bold text-indigo-600">{set.accessCode}</span></p>
                      <div className="flex gap-6 text-sm text-gray-500">
                        <span>응시 {st?.count ?? 0}명</span>
                        <span>평균 {st?.avg ?? 0}점</span>
                        <span>완료율 {st?.completionRate ?? 0}%</span>
                        <span>{set.settings.questionCount}문제 · {set.settings.timerSeconds}초/문제</span>
                      </div>
                    </div>
                    <div className="flex flex-col gap-2 ml-4">
                      <button
                        onClick={() => handleToggle(set)}
                        className={`text-sm px-4 py-1.5 rounded-lg border font-medium ${
                          set.status === 'active'
                            ? 'border-red-300 text-red-600 hover:bg-red-50'
                            : 'border-green-300 text-green-600 hover:bg-green-50'
                        }`}
                      >
                        {set.status === 'active' ? '비공개로' : '공개하기'}
                      </button>
                      <button
                        onClick={() => navigate(`/admin/edit/${set.id}`)}
                        className="text-sm px-4 py-1.5 rounded-lg border border-indigo-200 text-indigo-600 hover:bg-indigo-50 font-medium"
                      >
                        ✏️ 수정
                      </button>
                      <button
                        onClick={() => navigate(`/leaderboard/${set.id}`)}
                        className="text-sm px-4 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50"
                      >
                        리더보드
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
      <FloatingHomeButton />
    </div>
  );
}
