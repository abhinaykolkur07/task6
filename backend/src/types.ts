// Shared types used across the backend (mirrored in frontend/src/types.ts)

export type Difficulty = "Easy" | "Medium" | "Hard";
export type QuestionType = "mcq" | "true_false" | "short_answer";
export type TestType = "practice" | "exam";

export interface Question {
  id: string;
  type: QuestionType;
  subTopic: string;
  question: string;
  options?: string[];       // present for mcq (4 options) and true_false (["True","False"])
  correctAnswer?: string;   // present for mcq / true_false only — NEVER sent to client for exam mode
  rubric?: string;          // present for short_answer — grading guidance, not sent to client
  explanation: string;      // shown on incorrect answer in practice mode
  marks: number;
}

// What the client actually receives (answer key stripped out for exam mode)
export type ClientQuestion = Omit<Question, "correctAnswer" | "rubric">;

export interface Quiz {
  id: string;
  topic: string;
  difficulty: Difficulty;
  testType: TestType;
  durationSeconds: number; // used for exam mode countdown
  questions: Question[];
  createdAt: string;
}

export interface AnswerSubmission {
  questionId: string;
  answer: string;
  timeTakenSeconds: number;
}

export interface GradedAnswer {
  questionId: string;
  type: QuestionType;
  userAnswer: string;
  correctAnswer?: string;
  isCorrect?: boolean;      // for mcq / true_false
  scorePercent: number;     // 0-100, for short_answer this is AI-assigned partial credit
  marksAwarded: number;
  marksPossible: number;
  feedback: string;
  timeTakenSeconds: number;
  subTopic: string;
}

export interface AttemptResult {
  attemptId: string;
  quizId: string;
  topic: string;
  totalMarks: number;
  marksObtained: number;
  accuracyPercent: number;
  answers: GradedAnswer[];
  topicBreakdown: { subTopic: string; accuracyPercent: number; marksObtained: number; marksPossible: number }[];
  aiSummary: {
    strengths: string[];
    weaknesses: string[];
    recommendations: string[];
    narrative: string;
  };
}
