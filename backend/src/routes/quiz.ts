import { Router } from "express";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { groqJson, MODEL_GENERATE } from "../groq.js";
import { saveQuiz, getQuiz } from "../db.js";
import type { Quiz, ClientQuestion } from "../types.js";

export const quizRouter = Router();

// ---- Request validation ----
const generateSchema = z.object({
  topic: z.string().min(2).max(120),
  difficulty: z.enum(["Easy", "Medium", "Hard"]),
  testType: z.enum(["practice", "exam"]),
  numMcq: z.number().int().min(0).max(15).default(4),
  numTrueFalse: z.number().int().min(0).max(15).default(3),
  numShortAnswer: z.number().int().min(0).max(10).default(3),
});

// Groq models sometimes return a field as an array of strings (e.g. a bulleted
// explanation) instead of a single string. Rather than fail validation, we
// coerce arrays into a single string by joining them.
const flexibleString = z.preprocess((val) => {
  if (Array.isArray(val)) return val.map(String).join(" ");
  return val;
}, z.string());

const flexibleStringArray = z.preprocess((val) => {
  if (typeof val === "string") return [val];
  return val;
}, z.array(z.string()));

// ---- Schema the LLM's JSON output must match (validated at runtime) ----
const llmQuestionSchema = z.object({
  type: z.enum(["mcq", "true_false", "short_answer"]),
  subTopic: flexibleString,
  question: flexibleString,
  options: flexibleStringArray.optional(),
  correctAnswer: flexibleString.optional(),
  rubric: flexibleString.optional(),
  explanation: flexibleString,
  marks: z.number(),
});
const llmResponseSchema = z.object({
  questions: z.array(llmQuestionSchema),
});

function buildPrompt(input: z.infer<typeof generateSchema>) {
  const system = `You are an expert exam-setter and JSON API. You ALWAYS reply with a single valid JSON object
and nothing else (no markdown fences, no commentary). The JSON object must match exactly this shape:

{
  "questions": [
    {
      "type": "mcq" | "true_false" | "short_answer",
      "subTopic": string,          // a short sub-topic label within the main topic, for analytics
      "question": string,
      "options": string[],         // REQUIRED for "mcq" (exactly 4 options) and "true_false" (["True","False"]). Omit for short_answer.
      "correctAnswer": string,     // REQUIRED for "mcq" (must exactly equal one of options) and "true_false" ("True" or "False"). Omit for short_answer.
      "rubric": string,            // REQUIRED for "short_answer" only: 2-4 bullet points of what a correct answer must contain, used for grading.
      "explanation": string,       // shown to the learner if they get it wrong; teach the concept briefly.
      "marks": number              // integer marks this question is worth (mcq/true_false = 1, short_answer = 2)
    }
  ]
}`;

  const user = `Generate a quiz.
Topic: ${input.topic}
Difficulty: ${input.difficulty}
Number of multiple-choice questions: ${input.numMcq}
Number of true/false questions: ${input.numTrueFalse}
Number of short-answer questions: ${input.numShortAnswer}

Rules:
- Vary sub-topics across questions so performance analytics are meaningful.
- Difficulty "${input.difficulty}" should genuinely control conceptual depth, not just wording.
- Keep each question self-contained (no "see above").
- "question", "subTopic", "correctAnswer", "rubric", and "explanation" must each be a SINGLE plain string, never an array or list of strings.
- Return ONLY the JSON object described in the system prompt.`;

  return { system, user };
}

quizRouter.post("/generate", async (req, res) => {
  const parsed = generateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid request", details: parsed.error.flatten() });
  }
  const input = parsed.data;

  try {
    const { system, user } = buildPrompt(input);
    const raw = await groqJson({ model: MODEL_GENERATE, system, user, temperature: 0.5 });

    const llmValidation = llmResponseSchema.safeParse(raw);
    if (!llmValidation.success) {
      console.error("LLM schema validation failed:", llmValidation.error.flatten());
      return res.status(502).json({ error: "AI returned malformed quiz data. Please try again." });
    }

    const questions = llmValidation.data.questions.map((q) => ({ ...q, id: randomUUID() }));

    // Exam simulation gets a stricter timer; practice mode is untimed but we still store a soft duration.
    const perQuestionSeconds = input.difficulty === "Hard" ? 90 : input.difficulty === "Medium" ? 60 : 45;
    const durationSeconds = input.testType === "exam" ? questions.length * perQuestionSeconds : 0;

    const quiz: Quiz = {
      id: randomUUID(),
      topic: input.topic,
      difficulty: input.difficulty,
      testType: input.testType,
      durationSeconds,
      questions,
      createdAt: new Date().toISOString(),
    };

    saveQuiz({
      id: quiz.id,
      topic: quiz.topic,
      difficulty: quiz.difficulty,
      testType: quiz.testType,
      durationSeconds: quiz.durationSeconds,
      data: quiz,
      createdAt: quiz.createdAt,
    });

    // Never send correctAnswer/rubric to the client — grading happens server-side.
    const clientQuestions: ClientQuestion[] = quiz.questions.map(({ correctAnswer, rubric, ...rest }) => rest);

    res.json({ ...quiz, questions: clientQuestions });
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ error: err.message || "Failed to generate quiz" });
  }
});

quizRouter.get("/:id", (req, res) => {
  const quiz = getQuiz(req.params.id);
  if (!quiz) return res.status(404).json({ error: "Quiz not found" });
  const clientQuestions = quiz.data.questions.map(({ correctAnswer, rubric, ...rest }: any) => rest);
  res.json({ ...quiz.data, questions: clientQuestions });
});
