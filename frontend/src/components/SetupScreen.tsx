import { useState } from "react";
import type { Difficulty, TestType } from "../types";

interface Props {
  onGenerate: (input: {
    topic: string;
    difficulty: Difficulty;
    testType: TestType;
    numMcq: number;
    numTrueFalse: number;
    numShortAnswer: number;
  }) => void;
  loading: boolean;
  error: string | null;
}

export default function SetupScreen({ onGenerate, loading, error }: Props) {
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty>("Medium");
  const [testType, setTestType] = useState<TestType>("practice");
  const [numMcq, setNumMcq] = useState(4);
  const [numTrueFalse, setNumTrueFalse] = useState(3);
  const [numShortAnswer, setNumShortAnswer] = useState(2);

  const totalQuestions = numMcq + numTrueFalse + numShortAnswer;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!topic.trim() || totalQuestions === 0) return;
    onGenerate({ topic: topic.trim(), difficulty, testType, numMcq, numTrueFalse, numShortAnswer });
  }

  return (
    <div className="max-w-2xl mx-auto mt-6 bg-ink-900 rounded-2xl shadow-matte border border-ink-700 p-8">
      <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-brand-400 mb-3">
        <span className="h-1.5 w-1.5 rounded-full bg-brand-400" />
        New quiz
      </div>
      <h1 className="text-2xl font-display font-bold text-ink-100">AI Quiz & Test Generator</h1>
      <p className="text-ink-400 mt-1 mb-7 text-sm">Pick a topic, and let AI build a custom quiz for you.</p>

      <form onSubmit={handleSubmit} className="space-y-7">
        <div>
          <label className="block text-sm font-medium text-ink-200 mb-1.5">Topic or subject</label>
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. Newton's Laws of Motion, React Hooks, World War II"
            className="w-full rounded-lg border border-ink-700 bg-ink-850 text-ink-100 placeholder:text-ink-500 px-3.5 py-2.5 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/25"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-ink-200 mb-2">Difficulty</label>
          <div className="flex gap-2">
            {(["Easy", "Medium", "Hard"] as Difficulty[]).map((d) => (
              <button
                type="button"
                key={d}
                onClick={() => setDifficulty(d)}
                className={`px-4 py-2 rounded-lg border text-sm font-medium transition-all duration-150 ${
                  difficulty === d
                    ? "bg-brand-500 text-ink-950 border-brand-500 shadow-[0_0_0_3px_rgba(211,171,90,0.15)]"
                    : "bg-ink-850 text-ink-300 border-ink-700 hover:border-ink-500 hover:text-ink-100"
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-ink-200 mb-2">Test mode</label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setTestType("practice")}
              className={`text-left p-3.5 rounded-lg border transition-all duration-150 ${
                testType === "practice"
                  ? "border-brand-500 ring-1 ring-brand-500 bg-brand-500/[0.07]"
                  : "border-ink-700 bg-ink-850 hover:border-ink-500"
              }`}
            >
              <div className="font-semibold text-ink-100 text-sm">Practice Mode</div>
              <div className="text-xs text-ink-400 mt-1">Instant feedback + explanations after each question</div>
            </button>
            <button
              type="button"
              onClick={() => setTestType("exam")}
              className={`text-left p-3.5 rounded-lg border transition-all duration-150 ${
                testType === "exam"
                  ? "border-brand-500 ring-1 ring-brand-500 bg-brand-500/[0.07]"
                  : "border-ink-700 bg-ink-850 hover:border-ink-500"
              }`}
            >
              <div className="font-semibold text-ink-100 text-sm">Exam Simulation</div>
              <div className="text-xs text-ink-400 mt-1">Timed, no feedback until submit, auto-lock at 0:00</div>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <NumberField label="Multiple Choice" value={numMcq} onChange={setNumMcq} />
          <NumberField label="True / False" value={numTrueFalse} onChange={setNumTrueFalse} />
          <NumberField label="Short Answer" value={numShortAnswer} onChange={setNumShortAnswer} />
        </div>

        {error && (
          <div className="text-sm text-red-400 bg-red-500/10 border border-red-500/25 rounded-lg px-3.5 py-2.5">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading || !topic.trim() || totalQuestions === 0}
          className="w-full bg-brand-500 hover:bg-brand-400 disabled:bg-ink-700 disabled:text-ink-500 disabled:cursor-not-allowed text-ink-950 font-semibold py-2.5 rounded-lg transition-all duration-150 active:scale-[0.99]"
        >
          {loading ? (
            <span className="inline-flex items-center gap-2">
              <span className="h-3.5 w-3.5 rounded-full border-2 border-ink-950/30 border-t-ink-950 animate-spin" />
              Generating quiz with AI…
            </span>
          ) : (
            `Generate ${totalQuestions}-Question Quiz`
          )}
        </button>
      </form>
    </div>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  return (
    <div>
      <label className="block text-xs font-medium text-ink-400 mb-1.5">{label}</label>
      <input
        type="number"
        min={0}
        max={15}
        value={value}
        onChange={(e) => onChange(Math.max(0, Math.min(15, Number(e.target.value))))}
        className="w-full rounded-lg border border-ink-700 bg-ink-850 text-ink-100 px-3 py-2 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/25"
      />
    </div>
  );
}
