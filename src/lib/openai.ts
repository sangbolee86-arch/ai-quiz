import OpenAI from 'openai';
import type { Question, QuizSettings } from '../types';

const client = new OpenAI({
  apiKey: import.meta.env.VITE_OPENAI_API_KEY,
  dangerouslyAllowBrowser: true,
});

const difficultyLabel = { easy: '쉬움', medium: '보통', hard: '어려움' };
const typeLabel = { multiple: '객관식 4지선다', short: '단답형', mixed: '혼합(객관식+단답형)' };

export async function generateQuestions(
  _inputType: 'topic' | 'text',
  content: string,
  settings: QuizSettings
): Promise<Omit<Question, 'id'>[]> {
  const prompt = `당신은 기업 교육용 퀴즈 문제를 생성하는 전문가입니다.

[입력 내용]
${content}

[요구사항]
- 문제 수: ${settings.questionCount}개
- 난이도: ${difficultyLabel[settings.difficulty]}
- 유형: ${typeLabel[settings.questionType]}
- 언어: 한국어

[출력 형식] 반드시 아래 JSON 형식으로만 출력하세요.
{
  "questions": [
    {
      "order": 1,
      "type": "multiple",
      "question": "문제 내용",
      "options": ["보기1", "보기2", "보기3", "보기4"],
      "answer": "정답 (options 중 하나와 정확히 일치)",
      "explanation": "해설 (2-3문장)"
    }
  ]
}

[주의사항]
- 정답이 항상 특정 위치에 오지 않도록 무작위 배치
- 오답 보기는 그럴듯하게 작성 (명백히 틀린 보기 지양)
- 해설은 왜 정답인지, 왜 다른 보기가 틀렸는지 포함
- short 타입의 경우 options는 빈 배열 []로 출력
- answer 값은 반드시 options 배열 안의 값과 정확히 동일하게 작성`;

  const response = await client.chat.completions.create({
    model: 'gpt-5.5',
    messages: [{ role: 'user', content: prompt }],
    max_completion_tokens: 4000,
    response_format: { type: 'json_object' },
  });

  const raw = response.choices[0]?.message?.content ?? '{}';

  let parsed: Omit<Question, 'id'>[];
  try {
    const obj = JSON.parse(raw);
    // {"questions": [...]} 형식 또는 직접 배열
    if (Array.isArray(obj)) {
      parsed = obj;
    } else if (Array.isArray(obj.questions)) {
      parsed = obj.questions;
    } else {
      // 첫 번째 배열 값을 찾아서 사용
      const firstArray = Object.values(obj).find(v => Array.isArray(v)) as Omit<Question, 'id'>[] | undefined;
      parsed = firstArray ?? [];
    }
  } catch {
    throw new Error('AI 응답 파싱 실패. 다시 시도해주세요.');
  }

  if (parsed.length === 0) {
    throw new Error('문제가 생성되지 않았습니다. 다시 시도해주세요.');
  }

  return parsed.map((q, i) => ({
    order: q.order ?? i + 1,
    type: q.type ?? 'multiple',
    question: q.question,
    options: Array.isArray(q.options) ? q.options : [],
    answer: q.answer,
    explanation: q.explanation ?? '',
  }));
}
