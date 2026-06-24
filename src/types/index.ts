export interface QuizSettings {
  questionCount: 5 | 10 | 20;
  difficulty: 'easy' | 'medium' | 'hard';
  questionType: 'multiple' | 'short' | 'mixed';
  timerSeconds: number;
  retryLimit: number | null;
}

export interface Question {
  id: string;
  order: number;
  type: 'multiple' | 'short';
  question: string;
  options: string[];
  answer: string;
  explanation: string;
}

export interface QuizSet {
  id: string;
  title: string;
  description: string;
  status: 'draft' | 'active' | 'closed';
  settings: QuizSettings;
  accessCode: string;
  createdAt: Date;
  startDate?: Date | null;
  endDate?: Date | null;
}

export interface AnswerRecord {
  questionId: string;
  selectedAnswer: string;
  isCorrect: boolean;
  timeSpentMs: number;
}

export interface Submission {
  id?: string;
  nickname: string;
  department: string | null;
  score: number;
  totalQuestions: number;
  totalTimeMs: number;
  submittedAt: Date;
  answers: AnswerRecord[];
}

export interface LeaderboardEntry {
  rank: number;
  nickname: string;
  department: string | null;
  score: number;
  totalTimeMs: number;
  submittedAt: Date;
}

export interface QuizResult {
  submissionId: string;
  score: number;
  totalQuestions: number;
  totalTimeMs: number;
  rank: number;
  results: {
    questionId: string;
    isCorrect: boolean;
    correctAnswer: string;
    explanation: string;
    selectedAnswer: string;
  }[];
}
