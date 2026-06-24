import {
  collection, doc, addDoc, setDoc, getDoc, getDocs,
  query, where, orderBy, onSnapshot,
  serverTimestamp, Timestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import type { QuizSet, Question, Submission, LeaderboardEntry, QuizResult } from '../types';

// ─── Quiz Sets ─────────────────────────────────────────────────────────────

function randomCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export async function createQuizSet(
  data: Omit<QuizSet, 'id' | 'accessCode' | 'createdAt'>,
  questions: Omit<Question, 'id'>[]
): Promise<string> {
  const accessCode = randomCode();
  const setRef = await addDoc(collection(db, 'quizSets'), {
    ...data,
    accessCode,
    createdAt: serverTimestamp(),
  });

  const batch = questions.map((q, i) =>
    setDoc(doc(db, 'quizSets', setRef.id, 'questions', `q${i + 1}`), {
      ...q,
      createdAt: serverTimestamp(),
    })
  );
  await Promise.all(batch);

  return setRef.id;
}

export async function getActiveQuizSets(): Promise<QuizSet[]> {
  const q = query(collection(db, 'quizSets'), where('status', '==', 'active'));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as unknown as QuizSet));
}

export async function getAllQuizSets(): Promise<QuizSet[]> {
  const snap = await getDocs(collection(db, 'quizSets'));
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as unknown as QuizSet));
}

export async function getQuizSetByCode(code: string): Promise<QuizSet | null> {
  const q = query(collection(db, 'quizSets'), where('accessCode', '==', code.toUpperCase()));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { id: d.id, ...d.data() } as unknown as QuizSet;
}

export async function getQuizSetById(setId: string): Promise<QuizSet | null> {
  const snap = await getDoc(doc(db, 'quizSets', setId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as unknown as QuizSet;
}

export async function toggleQuizStatus(setId: string, status: 'active' | 'draft' | 'closed') {
  await setDoc(doc(db, 'quizSets', setId), { status }, { merge: true });
}

export async function updateQuizSet(
  setId: string,
  data: Partial<Pick<QuizSet, 'title' | 'description' | 'settings'>>
) {
  await setDoc(doc(db, 'quizSets', setId), data, { merge: true });
}

export async function updateQuestion(setId: string, questionId: string, data: Partial<Question>) {
  await setDoc(doc(db, 'quizSets', setId, 'questions', questionId), data, { merge: true });
}

export async function deleteQuizSet(setId: string) {
  // Delete all questions first
  const qSnap = await getDocs(collection(db, 'quizSets', setId, 'questions'));
  await Promise.all(qSnap.docs.map(d => setDoc(d.ref, { _deleted: true })));
  // Mark set as closed
  await setDoc(doc(db, 'quizSets', setId), { status: 'closed', _deleted: true }, { merge: true });
}

// ─── Questions ─────────────────────────────────────────────────────────────

export async function getQuestions(setId: string): Promise<Question[]> {
  const snap = await getDocs(
    query(collection(db, 'quizSets', setId, 'questions'), orderBy('order'))
  );
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as unknown as Question));
}

// ─── Submissions ───────────────────────────────────────────────────────────

export async function submitQuiz(
  setId: string,
  submission: Omit<Submission, 'id'>
): Promise<QuizResult> {
  const ref = await addDoc(collection(db, 'quizSets', setId, 'submissions'), {
    ...submission,
    submittedAt: serverTimestamp(),
  });

  // Update leaderboard
  const allSubs = await getDocs(collection(db, 'quizSets', setId, 'submissions'));
  const entries: LeaderboardEntry[] = allSubs.docs
    .map(d => {
      const s = d.data() as Submission & { submittedAt: Timestamp };
      return {
        rank: 0,
        nickname: s.nickname,
        department: s.department,
        score: s.score,
        totalTimeMs: s.totalTimeMs,
        submittedAt: s.submittedAt?.toDate?.() ?? new Date(),
      };
    })
    .sort((a, b) => b.score - a.score || a.totalTimeMs - b.totalTimeMs)
    .slice(0, 50)
    .map((e, i) => ({ ...e, rank: i + 1 }));

  await setDoc(doc(db, 'leaderboards', setId), {
    rankings: entries,
    updatedAt: serverTimestamp(),
  });

  const myRank = entries.findIndex(e => e.nickname === submission.nickname) + 1;

  return {
    submissionId: ref.id,
    score: submission.score,
    totalQuestions: submission.totalQuestions,
    totalTimeMs: submission.totalTimeMs,
    rank: myRank || entries.length + 1,
    results: submission.answers.map(a => {
      return {
        questionId: a.questionId,
        isCorrect: a.isCorrect,
        correctAnswer: '',
        explanation: '',
        selectedAnswer: a.selectedAnswer,
      };
    }),
  };
}

// ─── Leaderboard ───────────────────────────────────────────────────────────

export function subscribeLeaderboard(
  setId: string,
  callback: (entries: LeaderboardEntry[]) => void
) {
  return onSnapshot(doc(db, 'leaderboards', setId), snap => {
    const data = snap.data();
    callback(data?.rankings ?? []);
  });
}

export async function getLeaderboard(setId: string): Promise<LeaderboardEntry[]> {
  const snap = await getDoc(doc(db, 'leaderboards', setId));
  return snap.data()?.rankings ?? [];
}

// ─── Admin Stats ───────────────────────────────────────────────────────────

export async function getSetStats(setId: string) {
  const snap = await getDocs(collection(db, 'quizSets', setId, 'submissions'));
  const subs = snap.docs.map(d => d.data() as Submission);
  const count = subs.length;
  const avg = count ? subs.reduce((s, x) => s + x.score, 0) / count : 0;
  const total = subs.reduce((s, x) => s + x.totalQuestions, 0) / (count || 1);
  const completed = subs.filter(s => s.answers.length === s.totalQuestions).length;
  return { count, avg: Math.round(avg * 10) / 10, completionRate: count ? Math.round(completed / count * 100) : 0, total: Math.round(total) };
}
