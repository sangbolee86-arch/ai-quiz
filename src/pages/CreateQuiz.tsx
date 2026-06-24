import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { generateQuestions } from '../lib/openai';
import { createQuizSet } from '../lib/firestore';
import { extractTextFromPdf } from '../lib/pdf';
import type { QuizSettings, Question } from '../types';

const TIMER_OPTIONS = [15, 30, 60, 90];
const COUNT_OPTIONS = [5, 10, 20] as const;

export default function CreateQuiz() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('');
  const [inputType, setInputType] = useState<'topic' | 'text' | 'pdf'>('topic');
  const [content, setContent] = useState('');
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfStatus, setPdfStatus] = useState<'idle' | 'reading' | 'done' | 'error'>('idle');
  const [settings, setSettings] = useState<QuizSettings>({
    questionCount: 10,
    difficulty: 'medium',
    questionType: 'multiple',
    timerSeconds: 30,
    retryLimit: null,
  });

  const [stage, setStage] = useState<'form' | 'generating' | 'review'>('form');
  const [questions, setQuestions] = useState<Omit<Question, 'id'>[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handlePdfSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf') { setError('PDF 파일만 업로드 가능합니다.'); return; }
    if (file.size > 10 * 1024 * 1024) { setError('파일 크기는 10MB 이하여야 합니다.'); return; }

    setPdfFile(file);
    setPdfStatus('reading');
    setError('');
    try {
      const text = await extractTextFromPdf(file);
      if (!text || text.length < 50) throw new Error('PDF에서 텍스트를 추출할 수 없습니다. 스캔 문서는 지원되지 않습니다.');
      setContent(text);
      setPdfStatus('done');
    } catch (err: unknown) {
      setPdfStatus('error');
      setError(err instanceof Error ? err.message : 'PDF 읽기 실패');
      setPdfFile(null);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { setError('퀴즈 제목을 입력해주세요.'); return; }
    if (inputType === 'pdf' && pdfStatus !== 'done') { setError('PDF 파일을 먼저 업로드해주세요.'); return; }
    if ((inputType === 'topic' || inputType === 'text') && !content.trim()) {
      setError('내용을 입력해주세요.'); return;
    }
    setError('');
    setStage('generating');
    try {
      const qs = await generateQuestions(inputType === 'pdf' ? 'text' : inputType, content, settings);
      setQuestions(qs);
      setStage('review');
    } catch (err: unknown) {
      console.error('문제 생성 오류:', err);
      setError(`문제 생성 실패: ${err instanceof Error ? err.message : String(err)}`);
      setStage('form');
    }
  };

  const handleSave = async (status: 'draft' | 'active') => {
    setSaving(true);
    setError('');
    try {
      await createQuizSet({ title, description: content.slice(0, 200), status, settings }, questions);
      navigate('/admin');
    } catch (err: unknown) {
      console.error('저장 오류:', err);
      setError(`저장 실패: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setSaving(false);
    }
  };

  const updateQuestion = (i: number, field: keyof Omit<Question, 'id'>, value: string) => {
    setQuestions(prev => prev.map((q, idx) => idx === i ? { ...q, [field]: value } : q));
  };

  const removeQuestion = (i: number) => {
    setQuestions(prev => prev.filter((_, idx) => idx !== i));
  };

  // ── 생성 중 ──────────────────────────────────────────────
  if (stage === 'generating') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4 animate-spin">⚙️</div>
          <h2 className="text-xl font-semibold text-gray-700 mb-2">AI가 문제를 생성하고 있습니다</h2>
          <p className="text-gray-400">{settings.questionCount}개 문제 생성 중... (최대 30초)</p>
        </div>
      </div>
    );
  }

  // ── 문제 검토 ─────────────────────────────────────────────
  if (stage === 'review') {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white border-b px-6 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold text-gray-900">문제 검토 · {questions.length}개</h1>
          <div className="flex gap-3">
            <button onClick={() => setStage('form')} className="text-gray-500 border px-4 py-2 rounded-lg text-sm">← 다시 생성</button>
            <button onClick={() => handleSave('draft')} disabled={saving} className="border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm">비공개 저장</button>
            <button onClick={() => handleSave('active')} disabled={saving} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
              {saving ? '저장 중...' : '공개 저장'}
            </button>
          </div>
        </header>
        {error && <div className="max-w-3xl mx-auto px-6 pt-4 text-red-500 text-sm">{error}</div>}
        <div className="max-w-3xl mx-auto p-6 space-y-4">
          {questions.map((q, i) => (
            <div key={i} className="bg-white rounded-xl shadow-sm border p-5">
              <div className="flex justify-between items-start mb-3">
                <span className="text-sm font-medium text-indigo-600">Q{i + 1} · {q.type === 'multiple' ? '객관식' : '단답형'}</span>
                <button onClick={() => removeQuestion(i)} className="text-red-400 hover:text-red-600 text-sm">삭제</button>
              </div>
              <textarea
                value={q.question}
                onChange={e => updateQuestion(i, 'question', e.target.value)}
                className="w-full text-sm border rounded-lg p-2 mb-3 resize-none focus:outline-none focus:ring-1 focus:ring-indigo-400"
                rows={2}
              />
              {q.type === 'multiple' && (
                <div className="grid grid-cols-2 gap-2 mb-3">
                  {q.options.map((opt, oi) => (
                    <div key={oi} className={`flex items-center gap-2 p-2 rounded-lg text-sm ${opt === q.answer ? 'bg-green-50 border border-green-300' : 'bg-gray-50 border'}`}>
                      <span className="text-xs text-gray-400 w-4">{oi + 1}.</span>
                      <span>{opt}</span>
                      {opt === q.answer && <span className="ml-auto text-green-500 text-xs">✓정답</span>}
                    </div>
                  ))}
                </div>
              )}
              <div className="text-xs text-gray-500 bg-gray-50 rounded-lg p-3">
                <span className="font-medium">해설: </span>{q.explanation}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ── 폼 ───────────────────────────────────────────────────
  const INPUT_TABS = [
    { key: 'topic', label: '🎯 주제 입력' },
    { key: 'text',  label: '📝 텍스트' },
    { key: 'pdf',   label: '📄 PDF 업로드' },
  ] as const;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b px-6 py-4 flex justify-between items-center">
        <h1 className="text-lg font-bold text-gray-900">퀴즈 세트 생성</h1>
        <button onClick={() => navigate('/admin')} className="text-gray-400 hover:text-gray-600 text-sm">← 대시보드</button>
      </header>

      <form onSubmit={handleGenerate} className="max-w-2xl mx-auto p-6 space-y-6">
        {/* Title */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">세트 제목 *</label>
          <input
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="예: 2024 개인정보보호 교육"
            className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Input type tabs */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">입력 방식</label>
          <div className="flex gap-2">
            {INPUT_TABS.map(t => (
              <button
                key={t.key}
                type="button"
                onClick={() => { setInputType(t.key); setContent(''); setPdfFile(null); setPdfStatus('idle'); setError(''); }}
                className={`flex-1 py-2.5 rounded-xl border text-sm font-medium transition-colors ${inputType === t.key ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-gray-300 text-gray-600 hover:bg-gray-50'}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content area */}
        {inputType === 'topic' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">학습 주제 *</label>
            <textarea
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder="예: 개인정보보호법 주요 내용, 데이터 보안 기본 원칙"
              rows={3}
              className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>
        )}

        {inputType === 'text' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">학습 내용 텍스트 *</label>
            <textarea
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder="학습 자료 내용을 붙여넣으세요..."
              rows={10}
              className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>
        )}

        {inputType === 'pdf' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">PDF 파일 업로드 * (최대 10MB)</label>
            <div
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
                pdfStatus === 'done'
                  ? 'border-green-400 bg-green-50'
                  : pdfStatus === 'error'
                  ? 'border-red-300 bg-red-50'
                  : 'border-gray-300 hover:border-indigo-400 hover:bg-indigo-50'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                className="hidden"
                onChange={handlePdfSelect}
              />
              {pdfStatus === 'idle' && (
                <>
                  <div className="text-4xl mb-2">📄</div>
                  <p className="text-gray-500 font-medium">클릭하여 PDF 선택</p>
                  <p className="text-gray-400 text-sm mt-1">또는 파일을 여기로 드래그</p>
                </>
              )}
              {pdfStatus === 'reading' && (
                <>
                  <div className="text-4xl mb-2 animate-pulse">⏳</div>
                  <p className="text-gray-500 font-medium">PDF 텍스트 추출 중...</p>
                </>
              )}
              {pdfStatus === 'done' && (
                <>
                  <div className="text-4xl mb-2">✅</div>
                  <p className="text-green-600 font-medium">{pdfFile?.name}</p>
                  <p className="text-green-500 text-sm mt-1">텍스트 추출 완료 · {content.length.toLocaleString()}자</p>
                  <button
                    type="button"
                    onClick={e => { e.stopPropagation(); setPdfFile(null); setContent(''); setPdfStatus('idle'); }}
                    className="mt-2 text-xs text-gray-400 underline"
                  >
                    다른 파일 선택
                  </button>
                </>
              )}
              {pdfStatus === 'error' && (
                <>
                  <div className="text-4xl mb-2">❌</div>
                  <p className="text-red-500 font-medium">파일 읽기 실패</p>
                  <p className="text-red-400 text-sm">다시 클릭하여 재시도</p>
                </>
              )}
            </div>
          </div>
        )}

        {/* Settings */}
        <div className="bg-white rounded-xl border p-5 space-y-5">
          <h3 className="font-medium text-gray-800">퀴즈 설정</h3>

          <div className="grid grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-2">문제 수</label>
              <div className="flex gap-2">
                {COUNT_OPTIONS.map(n => (
                  <button key={n} type="button" onClick={() => setSettings(s => ({ ...s, questionCount: n }))}
                    className={`flex-1 py-1.5 rounded-lg text-sm font-medium border ${settings.questionCount === n ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-gray-300 text-gray-600'}`}>
                    {n}개
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-2">난이도</label>
              <div className="flex gap-2">
                {(['easy', 'medium', 'hard'] as const).map(d => (
                  <button key={d} type="button" onClick={() => setSettings(s => ({ ...s, difficulty: d }))}
                    className={`flex-1 py-1.5 rounded-lg text-sm font-medium border ${settings.difficulty === d ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-gray-300 text-gray-600'}`}>
                    {d === 'easy' ? '쉬움' : d === 'medium' ? '보통' : '어려움'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-2">문제 유형</label>
              <div className="flex gap-2">
                {(['multiple', 'short', 'mixed'] as const).map(t => (
                  <button key={t} type="button" onClick={() => setSettings(s => ({ ...s, questionType: t }))}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-medium border ${settings.questionType === t ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-gray-300 text-gray-600'}`}>
                    {t === 'multiple' ? '객관식' : t === 'short' ? '단답형' : '혼합'}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-2">타이머 (문제당)</label>
              <div className="flex gap-2">
                {TIMER_OPTIONS.map(sec => (
                  <button key={sec} type="button" onClick={() => setSettings(s => ({ ...s, timerSeconds: sec }))}
                    className={`flex-1 py-1.5 rounded-lg text-sm font-medium border ${settings.timerSeconds === sec ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-gray-300 text-gray-600'}`}>
                    {sec}초
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-2">재도전 허용</label>
            <div className="flex gap-2">
              {[null, 1, 3].map(n => (
                <button key={String(n)} type="button" onClick={() => setSettings(s => ({ ...s, retryLimit: n }))}
                  className={`flex-1 py-1.5 rounded-lg text-sm font-medium border ${settings.retryLimit === n ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-gray-300 text-gray-600'}`}>
                  {n === null ? '무제한' : `${n}회`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {error && <p className="text-red-500 text-sm">{error}</p>}

        <button type="submit"
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-4 rounded-xl transition-colors text-lg">
          🤖 AI 문제 생성하기
        </button>
      </form>
    </div>
  );
}
