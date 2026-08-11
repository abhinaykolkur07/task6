import { useEffect, useMemo, useRef, useState } from "react";
import type { Quiz } from "../types";

interface Props {
  quiz: Quiz;
  onSubmit: (answers: { questionId: string; answer: string; timeTakenSeconds: number }[]) => void;
}

/**
 * The test controller. Manages:
 * - countdown timer (exam mode)
 * - current question index
 * - user responses (by questionId)
 * - flagged-for-review questions
 * - grid-based navigation
 * - submission
 *
 * Practice mode: shows instant "check answer" feedback (correctness comes from
 * the client-visible `explanation`; actual grading still happens server-side on submit,
 * this is just an immediate self-check UX so kids aren't blocked from learning).
 */
export default function QuizRunner({ quiz, onSubmit }: Props) {
  const isExam = quiz.testType === "exam";
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [checked, setChecked] = useState<Set<string>>(new Set()); // practice mode: "checked" questions
  const [timeLeft, setTimeLeft] = useState(quiz.durationSeconds);
  const [submitted, setSubmitted] = useState(false);

  // Track per-question time spent for analytics.
  const questionStartRef = useRef<number>(Date.now());
  const timeSpentRef = useRef<Record<string, number>>({});

  const question = quiz.questions[current];

  // Countdown timer for exam mode
  useEffect(() => {
    if (!isExam || submitted) return;
    if (timeLeft <= 0) {
      handleSubmit();
      return;
    }
    const t = setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, isExam, submitted]);

  // Record time spent whenever the current question changes
  useEffect(() => {
    questionStartRef.current = Date.now();
  }, [current]);

  function recordTimeForCurrent() {
    const elapsed = (Date.now() - questionStartRef.current) / 1000;
    timeSpentRef.current[question.id] = (timeSpentRef.current[question.id] || 0) + elapsed;
    questionStartRef.current = Date.now();
  }

  function goTo(index: number) {
    recordTimeForCurrent();
    setCurrent(index);
  }

  function setAnswer(value: string) {
    setAnswers((prev) => ({ ...prev, [question.id]: value }));
  }

  function toggleFlag() {
    setFlagged((prev) => {
      const next = new Set(prev);
      next.has(question.id) ? next.delete(question.id) : next.add(question.id);
      return next;
    });
  }

  function checkAnswer() {
    setChecked((prev) => new Set(prev).add(question.id));
  }

  function handleSubmit() {
    recordTimeForCurrent();
    setSubmitted(true);
    const payload = quiz.questions.map((q) => ({
      questionId: q.id,
      answer: answers[q.id] || "",
      timeTakenSeconds: Math.round(timeSpentRef.current[q.id] || 0),
    }));
    onSubmit(payload);
  }

  const answeredCount = Object.keys(answers).filter((k) => answers[k]?.trim()).length;
  const mmss = useMemo(() => {
    const m = Math.floor(timeLeft / 60);
    const s = timeLeft % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  }, [timeLeft]);

  return (
    <div className="max-w-4xl mx-auto mt-6 grid grid-cols-1 md:grid-cols-[1fr_220px] gap-6">
      {/* Main question panel */}
      <div className="bg-ink-900 rounded-2xl shadow-matte border border-ink-700 p-6">
        <div className="flex items-center justify-between mb-4">
          <span className="text-xs font-semibold uppercase tracking-wide text-brand-400 bg-brand-500/10 border border-brand-500/20 px-2 py-1 rounded">
            {question.subTopic}
          </span>
          {isExam && (
            <span
              className={`font-mono font-semibold tabular-nums px-2 py-1 rounded-md border ${
                timeLeft < 30
                  ? "text-red-400 border-red-500/30 bg-red-500/10 animate-pulse"
                  : "text-ink-200 border-ink-700 bg-ink-850"
              }`}
            >
              ⏱ {mmss}
            </span>
          )}
        </div>

        <div className="text-sm text-ink-500 mb-1">
          Question {current + 1} of {quiz.questions.length} · {question.marks} mark{question.marks !== 1 ? "s" : ""}
        </div>
        <h2 className="text-lg font-semibold text-ink-100 mb-4">{question.question}</h2>

        <AnswerInput
          question={question}
          value={answers[question.id] || ""}
          onChange={setAnswer}
          disabled={submitted}
        />

        {!isExam && (
          <div className="mt-4">
            {!checked.has(question.id) ? (
              <button
                onClick={checkAnswer}
                disabled={!answers[question.id]?.trim()}
                className="text-sm font-medium text-brand-400 hover:text-brand-300 disabled:text-ink-600 transition-colors"
              >
                Check answer & show explanation
              </button>
            ) : (
              <div className="text-sm bg-ink-850 border border-ink-700 rounded-lg p-3.5 text-ink-300">
                <span className="font-semibold text-ink-100">Explanation: </span>
                {question.explanation}
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-between mt-6 pt-4 border-t border-ink-800">
          <button
            onClick={toggleFlag}
            className={`text-sm px-3 py-1.5 rounded-lg border transition-colors ${
              flagged.has(question.id)
                ? "border-amber-500/40 bg-amber-500/10 text-amber-400"
                : "border-ink-700 text-ink-400 hover:border-ink-500 hover:text-ink-200"
            }`}
          >
            {flagged.has(question.id) ? "★ Flagged for review" : "☆ Flag for review"}
          </button>
          <div className="flex gap-2">
            <button
              onClick={() => goTo(Math.max(0, current - 1))}
              disabled={current === 0}
              className="px-4 py-1.5 rounded-lg border border-ink-700 text-ink-300 hover:border-ink-500 hover:text-ink-100 disabled:opacity-30 disabled:hover:border-ink-700 transition-colors"
            >
              Previous
            </button>
            {current < quiz.questions.length - 1 ? (
              <button
                onClick={() => goTo(current + 1)}
                className="px-4 py-1.5 rounded-lg bg-brand-500 text-ink-950 font-medium hover:bg-brand-400 transition-colors active:scale-[0.98]"
              >
                Next
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                className="px-4 py-1.5 rounded-lg bg-emerald-500 text-ink-950 font-medium hover:bg-emerald-400 transition-colors active:scale-[0.98]"
              >
                Submit Test
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Grid navigation sidebar */}
      <div className="bg-ink-900 rounded-2xl shadow-matte border border-ink-700 p-4 h-fit md:sticky md:top-6">
        <div className="text-sm font-semibold text-ink-200 mb-3">
          {answeredCount}/{quiz.questions.length} answered
        </div>
        <div className="grid grid-cols-5 gap-2 mb-4">
          {quiz.questions.map((q, i) => {
            const isAnswered = !!answers[q.id]?.trim();
            const isFlagged = flagged.has(q.id);
            return (
              <button
                key={q.id}
                onClick={() => goTo(i)}
                className={`h-9 w-9 rounded-lg text-xs font-semibold border relative transition-all duration-150 ${
                  i === current
                    ? "border-brand-500 ring-2 ring-brand-500/30 text-brand-300 bg-brand-500/10"
                    : isAnswered
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                    : "bg-ink-850 border-ink-700 text-ink-400 hover:border-ink-500"
                }`}
              >
                {i + 1}
                {isFlagged && <span className="absolute -top-1 -right-1 text-amber-400 text-[10px]">★</span>}
              </button>
            );
          })}
        </div>
        <button
          onClick={handleSubmit}
          className="w-full bg-emerald-500 hover:bg-emerald-400 text-ink-950 text-sm font-semibold py-2 rounded-lg transition-colors active:scale-[0.98]"
        >
          Submit Test
        </button>
      </div>
    </div>
  );
}

function AnswerInput({
  question,
  value,
  onChange,
  disabled,
}: {
  question: Quiz["questions"][number];
  value: string;
  onChange: (v: string) => void;
  disabled: boolean;
}) {
  if (question.type === "mcq" || question.type === "true_false") {
    return (
      <div className="space-y-2">
        {question.options?.map((opt) => (
          <label
            key={opt}
            className={`flex items-center gap-3 border rounded-lg px-3.5 py-2.5 cursor-pointer transition-all duration-150 ${
              value === opt
                ? "border-brand-500 bg-brand-500/[0.08] ring-1 ring-brand-500/40"
                : "border-ink-700 bg-ink-850 hover:border-ink-500"
            }`}
          >
            <input
              type="radio"
              name={question.id}
              checked={value === opt}
              onChange={() => onChange(opt)}
              disabled={disabled}
              className="accent-brand-500"
            />
            <span className="text-ink-200">{opt}</span>
          </label>
        ))}
      </div>
    );
  }

  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      rows={4}
      placeholder="Type your answer here…"
      className="w-full rounded-lg border border-ink-700 bg-ink-850 text-ink-100 placeholder:text-ink-500 px-3.5 py-2.5 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/25"
    />
  );
}
