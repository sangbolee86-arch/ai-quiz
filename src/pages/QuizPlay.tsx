import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { submitQuiz } from '../lib/firestore';
import Timer from '../components/Timer';
import FloatingHomeButton from '../components/FloatingHomeButton';

export default function QuizPlay() {
  const navigate = useNavigate();
  const {
    questions, currentQuestionIndex, answers,
    recordAnswer, nextQuestion, setQuizResult,
    nickname, department, currentSet,
  } = useStore();

  const [selected, setSelected] = useState<string | null>(null);
  const [timerKey, setTimerKey] = useState(0);
  const [showTimeout, setShowTimeout] = useState(false);
  const [shortAnswer, setShortAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const startTimeRef = useRef(Date.now());

  // 이름 없이 직접 접근 시 홈으로
  useEffect(() => {
    if (!nickname) navigate('/');
  }, [nickname, navigate]);

  const question = questions[currentQuestionIndex];
  const isLast = currentQuestionIndex === questions.length - 1;

  useEffect(() => {
    if (!question) return;
    setSelected(null);
    setShortAnswer('');
    setTimerKey(k => k + 1);
    startTimeRef.current = Date.now();
  }, [currentQuestionIndex, question]);

  const advance = useCallback(async (answer: string, expired = false) => {
    if (!question || !currentSet) return;
    const timeSpentMs = expired
      ? currentSet.settings.timerSeconds * 1000
      : Date.now() - startTimeRef.current;

    recordAnswer(question.id, answer, timeSpentMs);

    if (isLast) {
      setSubmitting(true);
      const allAnswers = [...answers, { questionId: question.id, selectedAnswer: answer, timeSpentMs }];
      const score = allAnswers.filter(a => {
        const q = questions.find(qq => qq.id === a.questionId);
        return q && a.selectedAnswer.trim().toLowerCase() === q.answer.trim().toLowerCase();
      }).length;

      const totalTimeMs = allAnswers.reduce((s, a) => s + a.timeSpentMs, 0);

      try {
        const result = await submitQuiz(currentSet.id, {
          nickname, department: department || null,
          score, totalQuestions: questions.length, totalTimeMs,
          submittedAt: new Date(),
          answers: allAnswers.map(a => {
            const q = questions.find(qq => qq.id === a.questionId)!;
            return { ...a, isCorrect: a.selectedAnswer.trim().toLowerCase() === q.answer.trim().toLowerCase() };
          }),
        });

        const enriched = {
          ...result,
          results: allAnswers.map(a => {
            const q = questions.find(qq => qq.id === a.questionId)!;
            return {
              questionId: a.questionId,
              isCorrect: a.selectedAnswer.trim().toLowerCase() === q.answer.trim().toLowerCase(),
              correctAnswer: q.answer,
              explanation: q.explanation,
              selectedAnswer: a.selectedAnswer,
            };
          }),
        };
        setQuizResult(enriched);
        navigate(`/quiz/${currentSet.id}/result`);
      } catch {
        navigate('/');
      }
      return;
    }

    nextQuestion();
  }, [question, currentSet, isLast, answers, questions, nickname, department, recordAnswer, nextQuestion, setQuizResult, navigate]);

  const handleExpire = useCallback(() => {
    if (selected !== null) return;
    setShowTimeout(true);
    setTimeout(() => {
      setShowTimeout(false);
      advance('', true);
    }, 500);
  }, [selected, advance]);

  const handleSelect = (opt: string) => {
    if (selected !== null) return;
    setSelected(opt);
    setTimeout(() => advance(opt), 300);
  };

  const handleShortSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shortAnswer.trim()) return;
    advance(shortAnswer.trim());
  };

  if (!question || !currentSet) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-400">퀴즈 정보를 불러오는 중...</p>
      </div>
    );
  }

  if (submitting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-indigo-50">
        <div className="text-center">
          <div className="text-5xl mb-4">📊</div>
          <p className="text-xl font-semibold text-gray-700">결과를 집계하는 중...</p>
        </div>
      </div>
    );
  }

  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <div className="bg-white border-b px-4 py-3">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex-1">
            <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
              <span>{currentQuestionIndex + 1} / {questions.length}문제</span>
              <span>{currentSet.title}</span>
            </div>
            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-2 bg-indigo-500 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
          <div className="ml-4">
            <Timer
              key={timerKey}
              totalSeconds={currentSet.settings.timerSeconds}
              onExpire={handleExpire}
              running={!selected && !showTimeout}
            />
          </div>
        </div>
      </div>

      {/* Question */}
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-2xl">
          {showTimeout && (
            <div className="fixed inset-0 flex items-center justify-center z-50 bg-black/30">
              <div className="bg-red-500 text-white px-8 py-4 rounded-2xl text-2xl font-bold shadow-xl">
                ⏰ 시간 초과!
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl shadow-sm border p-6 mb-4">
            <span className="text-xs text-indigo-600 font-medium bg-indigo-50 px-2 py-0.5 rounded-full">
              {question.type === 'multiple' ? '객관식' : '단답형'} · Q{currentQuestionIndex + 1}
            </span>
            <p className="text-xl font-semibold text-gray-900 mt-3 leading-relaxed">
              {question.question}
            </p>
          </div>

          {question.type === 'multiple' ? (
            <div className="space-y-3">
              {question.options.map((opt, i) => {
                let cls = 'bg-white border border-gray-200 text-gray-700 hover:border-indigo-400 hover:bg-indigo-50';
                if (selected) {
                  if (opt === selected) cls = 'bg-indigo-600 border-indigo-600 text-white';
                  else cls = 'bg-gray-100 border-gray-200 text-gray-400';
                }
                return (
                  <button
                    key={i}
                    onClick={() => handleSelect(opt)}
                    disabled={!!selected}
                    className={`w-full text-left px-5 py-4 rounded-xl border-2 font-medium transition-all ${cls}`}
                  >
                    <span className="text-sm opacity-60 mr-3">{i + 1}.</span>{opt}
                  </button>
                );
              })}
            </div>
          ) : (
            <form onSubmit={handleShortSubmit} className="space-y-3">
              <input
                value={shortAnswer}
                onChange={e => setShortAnswer(e.target.value)}
                placeholder="정답을 입력하세요"
                className="w-full border-2 border-gray-200 rounded-xl px-5 py-4 text-lg focus:outline-none focus:border-indigo-500"
                autoFocus
              />
              <button
                type="submit"
                disabled={!shortAnswer.trim()}
                className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white font-semibold py-4 rounded-xl"
              >
                제출 →
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="text-center pb-4 text-sm text-gray-400">
        {nickname} · {currentSet.title}
      </div>
      <FloatingHomeButton />
    </div>
  );
}
