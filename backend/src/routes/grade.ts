import { Router } from "express";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { groqJson, MODEL_GRADE } from "../groq.js";
import { getQuiz, saveAttempt } from "../db.js";
import type { GradedAnswer, AttemptResult, Question } from "../types.js";

export const gradeRouter = Router();

const submitSchema = z.object({
  quizId: z.string(),
  answers: z.array(
    z.object({
      questionId: z.string(),
      answer: z.string(),
      timeTakenSeconds: z.number().nonnegative(),
    })
  ),
});

// ---- Deterministic grading for objective question types ----
function gradeObjective(q: Question, userAnswer: string): GradedAnswer {
  const isCorrect = normalize(userAnswer) === normalize(q.correctAnswer || "");
  const marksAwarded = isCorrect ? q.marks : 0;
  return {
    questionId: q.id,
    type: q.type,
    userAnswer,
    correctAnswer: q.correctAnswer,
    isCorrect,
    scorePercent: isCorrect ? 100 : 0,
    marksAwarded,
    marksPossible: q.marks,
    feedback: isCorrect ? "Correct." : q.explanation,
    timeTakenSeconds: 0, // filled in by caller
    subTopic: q.subTopic,
  };
}

function normalize(s: string) {
  return s.trim().toLowerCase();
}

// ---- Semantic AI grading for short-answer questions ----
const semanticGradeSchema = z.object({
  scorePercent: z.number().min(0).max(100),
  feedback: z.string(),
});

async function gradeShortAnswer(q: Question, userAnswer: string): Promise<GradedAnswer> {
  const system = `You are a strict but fair grader. You ALWAYS reply with a single valid JSON object only:
{ "scorePercent": number (0-100), "feedback": string (1-3 sentences, specific to the student's answer) }
Give partial credit for partially correct or partially complete answers based on the rubric.`;

  const user = `Question: ${q.question}
Grading rubric (what a full-credit answer must contain): ${q.rubric || "Use general subject-matter judgment."}
Student's answer: """${userAnswer || "(no answer given)"}"""

Grade the student's answer against the rubric and return the JSON object only.`;

  try {
    const raw = await groqJson({ model: MODEL_GRADE, system, user, temperature: 0.2 });
    const parsed = semanticGradeSchema.parse(raw);
    const marksAwarded = Math.round((parsed.scorePercent / 100) * q.marks * 100) / 100;
    return {
      questionId: q.id,
      type: q.type,
      userAnswer,
      scorePercent: parsed.scorePercent,
      marksAwarded,
      marksPossible: q.marks,
      feedback: parsed.feedback,
      timeTakenSeconds: 0,
      subTopic: q.subTopic,
    };
  } catch (err) {
    console.error("Semantic grading failed, falling back to 0 credit:", err);
    return {
      questionId: q.id,
      type: q.type,
      userAnswer,
      scorePercent: 0,
      marksAwarded: 0,
      marksPossible: q.marks,
      feedback: "AI grading temporarily unavailable for this question.",
      timeTakenSeconds: 0,
      subTopic: q.subTopic,
    };
  }
}

// ---- AI progress summary across the whole attempt ----
const summarySchema = z.object({
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  recommendations: z.array(z.string()),
  narrative: z.string(),
});

async function generateSummary(topic: string, answers: GradedAnswer[]) {
  const system = `You are an encouraging but honest learning coach. Reply with a single valid JSON object only:
{ "strengths": string[], "weaknesses": string[], "recommendations": string[], "narrative": string (2-3 sentences) }`;

  const perQuestion = answers
    .map((a) => `- [${a.subTopic}] ${a.type}: ${a.scorePercent}% (${a.marksAwarded}/${a.marksPossible} marks)`)
    .join("\n");

  const user = `Topic: ${topic}
Per-question results:
${perQuestion}

Based on this performance, identify 2-4 strengths, 2-4 weaknesses, and 2-4 concrete study recommendations,
plus a short encouraging narrative summary. Return the JSON object only.`;

  try {
    const raw = await groqJson({ model: MODEL_GRADE, system, user, temperature: 0.5 });
    return summarySchema.parse(raw);
  } catch (err) {
    console.error("AI summary failed, using fallback:", err);
    return {
      strengths: ["Completed the quiz"],
      weaknesses: ["Summary unavailable right now"],
      recommendations: ["Review the explanations for questions you missed"],
      narrative: "Great effort completing this quiz! Review your answers below for detailed feedback.",
    };
  }
}

gradeRouter.post("/submit", async (req, res) => {
  const parsed = submitSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid request", details: parsed.error.flatten() });
  const { quizId, answers } = parsed.data;

  const quizRow = getQuiz(quizId);
  if (!quizRow) return res.status(404).json({ error: "Quiz not found" });
  const questions: Question[] = quizRow.data.questions;

  const answerMap = new Map(answers.map((a) => [a.questionId, a]));

  const graded: GradedAnswer[] = [];
  for (const q of questions) {
    const submitted = answerMap.get(q.id);
    const userAnswer = submitted?.answer ?? "";
    const timeTaken = submitted?.timeTakenSeconds ?? 0;

    let result: GradedAnswer;
    if (q.type === "short_answer") {
      result = await gradeShortAnswer(q, userAnswer);
    } else {
      result = gradeObjective(q, userAnswer);
    }
    result.timeTakenSeconds = timeTaken;
    graded.push(result);
  }

  const totalMarks = graded.reduce((sum, g) => sum + g.marksPossible, 0);
  const marksObtained = Math.round(graded.reduce((sum, g) => sum + g.marksAwarded, 0) * 100) / 100;
  const accuracyPercent = totalMarks > 0 ? Math.round((marksObtained / totalMarks) * 10000) / 100 : 0;

  // Topic-wise breakdown
  const bySubTopic = new Map<string, { marksObtained: number; marksPossible: number }>();
  for (const g of graded) {
    const cur = bySubTopic.get(g.subTopic) || { marksObtained: 0, marksPossible: 0 };
    cur.marksObtained += g.marksAwarded;
    cur.marksPossible += g.marksPossible;
    bySubTopic.set(g.subTopic, cur);
  }
  const topicBreakdown = Array.from(bySubTopic.entries()).map(([subTopic, v]) => ({
    subTopic,
    marksObtained: Math.round(v.marksObtained * 100) / 100,
    marksPossible: v.marksPossible,
    accuracyPercent: v.marksPossible > 0 ? Math.round((v.marksObtained / v.marksPossible) * 10000) / 100 : 0,
  }));

  const aiSummary = await generateSummary(quizRow.data.topic, graded);

  const result: AttemptResult = {
    attemptId: randomUUID(),
    quizId,
    topic: quizRow.data.topic,
    totalMarks,
    marksObtained,
    accuracyPercent,
    answers: graded,
    topicBreakdown,
    aiSummary,
  };

  saveAttempt({ id: result.attemptId, quizId, result, createdAt: new Date().toISOString() });

  res.json(result);
});
