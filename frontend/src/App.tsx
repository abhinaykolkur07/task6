import { useState } from "react";
import SetupScreen from "./components/SetupScreen";
import QuizRunner from "./components/QuizRunner";
import ResultsDashboard from "./components/ResultsDashboard";
import { generateQuiz, submitQuiz } from "./lib/api";
import type { AttemptResult, Difficulty, Quiz, TestType } from "./types";

type Screen = "setup" | "quiz" | "results";

export default function App() {
  const [screen, setScreen] = useState<Screen>("setup");
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [result, setResult] = useState<AttemptResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate(input: {
    topic: string;
    difficulty: Difficulty;
    testType: TestType;
    numMcq: number;
    numTrueFalse: number;
    numShortAnswer: number;
  }) {
    setLoading(true);
    setError(null);
    try {
      const generated = await generateQuiz(input);
      setQuiz(generated);
      setScreen("quiz");
    } catch (err: any) {
      setError(err.message || "Something went wrong generating the quiz.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(answers: { questionId: string; answer: string; timeTakenSeconds: number }[]) {
    if (!quiz) return;
    setLoading(true);
    try {
      const graded = await submitQuiz({ quizId: quiz.id, answers });
      setResult(graded);
      setScreen("results");
    } catch (err: any) {
      setError(err.message || "Something went wrong grading the quiz.");
      setScreen("setup");
    } finally {
      setLoading(false);
    }
  }

  function handleRestart() {
    setQuiz(null);
    setResult(null);
    setScreen("setup");
  }

  return (
    <div className="min-h-screen px-4 py-8">
      <header className="max-w-4xl mx-auto mb-8 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="h-8 w-8 rounded-lg bg-ink-800 border border-ink-700 flex items-center justify-center text-brand-400 font-display font-bold text-sm shadow-matte">
            AI
          </span>
          <span className="font-display font-semibold text-ink-100 tracking-tight">Quiz Studio</span>
        </div>
        <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-ink-400">
          <span className={`h-1.5 w-1.5 rounded-full ${screen === "setup" ? "bg-brand-400" : "bg-ink-700"}`} />
          Setup
          <span className="mx-1 text-ink-700">/</span>
          <span className={`h-1.5 w-1.5 rounded-full ${screen === "quiz" ? "bg-brand-400" : "bg-ink-700"}`} />
          Quiz
          <span className="mx-1 text-ink-700">/</span>
          <span className={`h-1.5 w-1.5 rounded-full ${screen === "results" ? "bg-brand-400" : "bg-ink-700"}`} />
          Results
        </div>
      </header>

      {screen === "setup" && <SetupScreen onGenerate={handleGenerate} loading={loading} error={error} />}
      {screen === "quiz" && quiz && <QuizRunner quiz={quiz} onSubmit={handleSubmit} />}
      {screen === "results" && result && <ResultsDashboard result={result} onRestart={handleRestart} />}
      {screen === "quiz" && loading && (
        <div className="max-w-4xl mx-auto mt-4 text-center text-ink-400 text-sm flex items-center justify-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-brand-400 animate-pulse" />
          Grading your answers with AI…
        </div>
      )}
    </div>
  );
}
