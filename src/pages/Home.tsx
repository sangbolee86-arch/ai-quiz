import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';

export default function Home() {
  const navigate = useNavigate();
  const setNickname = useStore(s => s.setNickname);
  const [nickname, setNicknameVal] = useState('');
  const [department, setDepartment] = useState('');
  const [error, setError] = useState('');

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    if (nickname.trim().length < 2) { setError('이름은 2자 이상 입력해주세요.'); return; }
    if (nickname.trim().length > 10) { setError('이름은 10자 이하로 입력해주세요.'); return; }
    if (!department.trim()) { setError('소속을 입력해주세요.'); return; }
    setNickname(nickname.trim(), department.trim());
    navigate('/quiz/list');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-10">
          <div className="text-6xl mb-4">🎯</div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">AI 퀴즈</h1>
          <p className="text-gray-500">이름과 소속을 입력하고 퀴즈를 시작하세요</p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-8">
          <form onSubmit={handleStart} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">이름 *</label>
              <input
                value={nickname}
                onChange={e => setNicknameVal(e.target.value)}
                placeholder="홍길동"
                maxLength={10}
                className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                autoFocus
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">소속 *</label>
              <input
                value={department}
                onChange={e => setDepartment(e.target.value)}
                placeholder="예: 개발팀, 마케팅팀"
                className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-xl transition-colors"
            >
              퀴즈 목록 보기 →
            </button>
          </form>
        </div>

        <div className="text-center mt-4">
          <button
            onClick={() => navigate('/admin/login')}
            className="text-gray-400 hover:text-gray-600 text-sm"
          >
            관리자 로그인
          </button>
        </div>
      </div>
    </div>
  );
}
