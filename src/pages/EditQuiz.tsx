import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getQuizSetById, getQuestions, updateQuizSet, updateQuestion } from '../lib/firestore';
import FloatingHomeButton from '../components/FloatingHomeButton';
import type { QuizSet, Question } from '../types';

type EditableQuestion = Question & { _dirty?: boolean };

export default function EditQuiz() {
  const { setId } = useParams<{ setId: string }>();
  const navigate = useNavigate();

  const [set, setSet] = useState<QuizSet | null>(null);
  const [questions, setQuestions] = useState<EditableQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [activeTab, setActiveTab] = useState<'info' | 'questions'>('info');

  // Quiz info state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [questionCount, setQuestionCount] = useState<5 | 10 | 20>(10);
  const [timerSeconds, setTimerSeconds] = useState(30);
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');

  useEffect(() => {
    if (!setId) return;
    (async () => {
      const s = await getQuizSetById(setId);
      const qs = await getQuestions(setId);
      if (s) {
        setSet(s);
        setTitle(s.title);
        setDescription(s.description);
        setQuestionCount(s.settings.questionCount);
        setTimerSeconds(s.settings.timerSeconds);
        setDifficulty(s.settings.difficulty);
      }
      setQuestions(qs);
      setLoading(false);
    })();
  }, [setId]);

  const showSaved = (msg = '저장되었습니다!') => {
    setSavedMsg(msg);
    setTimeout(() => setSavedMsg(''), 2500);
  };

  const handleSaveInfo = async () => {
    if (!setId || !set) return;
    if (!title.trim()) return alert('제목을 입력해주세요.');
    setSaving(true);
    await updateQuizSet(setId, {
      title: title.trim(),
      description: description.trim(),
      settings: {
        ...set.settings,
        questionCount,
        timerSeconds,
        difficulty,
      },
    });
    setSaving(false);
    showSaved('퀴즈 정보가 저장되었습니다!');
  };

  const handleQuestionChange = (idx: number, field: keyof Question, value: string | string[]) => {
    setQuestions(prev => prev.map((q, i) =>
      i === idx ? { ...q, [field]: value, _dirty: true } : q
    ));
  };

  const handleOptionChange = (qIdx: number, optIdx: number, value: string) => {
    setQuestions(prev => prev.map((q, i) => {
      if (i !== qIdx) return q;
      const newOptions = [...q.options];
      newOptions[optIdx] = value;
      return { ...q, options: newOptions, _dirty: true };
    }));
  };

  const handleSaveAllQuestions = async () => {
    if (!setId) return;
    const dirty = questions.filter(q => q._dirty);
    if (dirty.length === 0) return showSaved('변경된 문제가 없습니다.');
    setSaving(true);
    await Promise.all(dirty.map(q => updateQuestion(setId, q.id, {
      question: q.question,
      options: q.options,
      answer: q.answer,
      explanation: q.explanation,
    })));
    setQuestions(prev => prev.map(q => ({ ...q, _dirty: false })));
    setSaving(false);
    showSaved(`${dirty.length}개 문제가 저장되었습니다!`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-400">로딩 중...</p>
      </div>
    );
  }

  if (!set) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-red-400">퀴즈를 찾을 수 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/admin')} className="text-gray-400 hover:text-gray-600 text-sm">
            ← 대시보드
          </button>
          <h1 className="text-lg font-bold text-gray-900">퀴즈 수정</h1>
        </div>
        {savedMsg && (
          <span className="text-sm text-green-600 font-medium bg-green-50 px-3 py-1 rounded-full">
            ✓ {savedMsg}
          </span>
        )}
      </header>

      {/* Tabs */}
      <div className="max-w-3xl mx-auto px-6 pt-6">
        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl mb-6">
          {(['info', 'questions'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === tab
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab === 'info' ? '📋 기본 정보' : `📝 문제 수정 (${questions.length}개)`}
            </button>
          ))}
        </div>

        {/* Info Tab */}
        {activeTab === 'info' && (
          <div className="bg-white rounded-xl shadow-sm border p-6 space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">퀴즈 제목 <span className="text-red-500">*</span></label>
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                placeholder="퀴즈 제목을 입력하세요"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">설명</label>
              <textarea
                value={description}
                onChange={e => setDescription(e.target.value)}
                rows={3}
                className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 resize-none"
                placeholder="퀴즈에 대한 설명을 입력하세요"
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">문제 수</label>
                <select
                  value={questionCount}
                  onChange={e => setQuestionCount(Number(e.target.value) as 5 | 10 | 20)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                >
                  <option value={5}>5문제</option>
                  <option value={10}>10문제</option>
                  <option value={20}>20문제</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">제한 시간 (초)</label>
                <input
                  type="number"
                  value={timerSeconds}
                  onChange={e => setTimerSeconds(Math.max(5, Math.min(120, Number(e.target.value))))}
                  min={5}
                  max={120}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">난이도</label>
                <select
                  value={difficulty}
                  onChange={e => setDifficulty(e.target.value as 'easy' | 'medium' | 'hard')}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                >
                  <option value="easy">쉬움</option>
                  <option value="medium">보통</option>
                  <option value="hard">어려움</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={handleSaveInfo}
                disabled={saving}
                className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-6 py-2.5 rounded-lg text-sm font-medium"
              >
                {saving ? '저장 중...' : '저장하기'}
              </button>
            </div>
          </div>
        )}

        {/* Questions Tab */}
        {activeTab === 'questions' && (
          <div className="space-y-4 pb-24">
            {questions.length === 0 && (
              <div className="text-center py-16 text-gray-400">문제가 없습니다.</div>
            )}

            {questions.map((q, qIdx) => (
              <div
                key={q.id}
                className={`bg-white rounded-xl shadow-sm border p-5 space-y-4 ${q._dirty ? 'border-indigo-300 ring-1 ring-indigo-200' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-indigo-600">문제 {qIdx + 1}</span>
                  {q._dirty && <span className="text-xs text-orange-500 font-medium">● 수정됨 (미저장)</span>}
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">문제</label>
                  <textarea
                    value={q.question}
                    onChange={e => handleQuestionChange(qIdx, 'question', e.target.value)}
                    rows={2}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 resize-none"
                  />
                </div>

                {q.options && q.options.length > 0 && (
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-2">보기 (정답: {q.answer})</label>
                    <div className="space-y-2">
                      {q.options.map((opt, optIdx) => (
                        <div key={optIdx} className="flex items-center gap-2">
                          <span className={`w-6 h-6 flex-shrink-0 flex items-center justify-center rounded-full text-xs font-bold ${
                            opt === q.answer ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                          }`}>
                            {optIdx + 1}
                          </span>
                          <input
                            type="text"
                            value={opt}
                            onChange={e => handleOptionChange(qIdx, optIdx, e.target.value)}
                            className="flex-1 border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                          />
                          <button
                            onClick={() => handleQuestionChange(qIdx, 'answer', opt)}
                            title="정답으로 설정"
                            className={`text-xs px-2 py-1 rounded border ${
                              opt === q.answer
                                ? 'bg-green-100 text-green-700 border-green-300'
                                : 'text-gray-400 border-gray-200 hover:border-green-300 hover:text-green-600'
                            }`}
                          >
                            정답
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">해설</label>
                  <textarea
                    value={q.explanation}
                    onChange={e => handleQuestionChange(qIdx, 'explanation', e.target.value)}
                    rows={2}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 resize-none"
                  />
                </div>
              </div>
            ))}

            {/* Sticky Save Button */}
            {questions.some(q => q._dirty) && (
              <div className="fixed bottom-20 left-0 right-0 flex justify-center z-40">
                <button
                  onClick={handleSaveAllQuestions}
                  disabled={saving}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-8 py-3 rounded-full shadow-lg text-sm font-semibold"
                >
                  {saving ? '저장 중...' : `변경된 ${questions.filter(q => q._dirty).length}개 문제 저장`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <FloatingHomeButton />
    </div>
  );
}
