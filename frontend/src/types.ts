export type Difficulty = "Easy" | "Medium" | "Hard";
export type QuestionType = "mcq" | "true_false" | "short_answer";
export type TestType = "practice" | "exam";

// Client never receives correctAnswer/rubric — those stay server-side until grading.
export interface ClientQuestion {
  id: string;
  type: QuestionType;
  subTopic: string;
  question: string;
  options?: string[];
  explanation: string;
  marks: number;
}

export interface Quiz {
  id: string;
  topic: string;
  difficulty: Difficulty;
  testType: TestType;
  durationSeconds: number;
  questions: ClientQuestion[];
  createdAt: string;
}

export interface GradedAnswer {
  questionId: string;
  type: QuestionType;
  userAnswer: string;
  correctAnswer?: string;
  isCorrect?: boolean;
  scorePercent: number;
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
