import { create } from 'zustand';
import type { QuizSet, Question, QuizResult } from '../types';

interface QuizState {
  // Participant
  nickname: string;
  department: string;
  currentSet: QuizSet | null;
  questions: Question[];
  currentQuestionIndex: number;
  answers: { questionId: string; selectedAnswer: string; timeSpentMs: number }[];
  quizResult: QuizResult | null;

  // Admin
  isAdmin: boolean;

  // Actions
  setNickname: (nickname: string, department: string) => void;
  setCurrentSet: (set: QuizSet) => void;
  setQuestions: (questions: Question[]) => void;
  recordAnswer: (questionId: string, selectedAnswer: string, timeSpentMs: number) => void;
  nextQuestion: () => void;
  setQuizResult: (result: QuizResult) => void;
  resetQuiz: () => void;
  setIsAdmin: (v: boolean) => void;
}

export const useStore = create<QuizState>((set) => ({
  nickname: '',
  department: '',
  currentSet: null,
  questions: [],
  currentQuestionIndex: 0,
  answers: [],
  quizResult: null,
  isAdmin: sessionStorage.getItem('isAdmin') === 'true',

  setNickname: (nickname, department) => set({ nickname, department }),
  setCurrentSet: (currentSet) => set({ currentSet }),
  setQuestions: (questions) => set({ questions, currentQuestionIndex: 0, answers: [] }),

  recordAnswer: (questionId, selectedAnswer, timeSpentMs) =>
    set(state => ({
      answers: [...state.answers, { questionId, selectedAnswer, timeSpentMs }],
    })),

  nextQuestion: () =>
    set(state => ({ currentQuestionIndex: state.currentQuestionIndex + 1 })),

  setQuizResult: (quizResult) => set({ quizResult }),

  resetQuiz: () => set({ currentQuestionIndex: 0, answers: [], quizResult: null }),

  setIsAdmin: (v) => {
    if (v) sessionStorage.setItem('isAdmin', 'true');
    else sessionStorage.removeItem('isAdmin');
    set({ isAdmin: v });
  },
}));
