import type { AttemptResult, Difficulty, Quiz, TestType } from "../types";
const BASE = `${import.meta.env.VITE_API_URL}/api`;

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export function generateQuiz(input: {
  topic: string;
  difficulty: Difficulty;
  testType: TestType;
  numMcq: number;
  numTrueFalse: number;
  numShortAnswer: number;
}): Promise<Quiz> {
  return request("/quiz/generate", { method: "POST", body: JSON.stringify(input) });
}

export function submitQuiz(input: {
  quizId: string;
  answers: { questionId: string; answer: string; timeTakenSeconds: number }[];
}): Promise<AttemptResult> {
  return request("/grade/submit", { method: "POST", body: JSON.stringify(input) });
}

export function getHistory(topic: string) {
  return request(`/analytics/history?topic=${encodeURIComponent(topic)}`);
}
