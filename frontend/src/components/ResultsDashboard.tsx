import type { AttemptResult } from "../types";

interface Props {
  result: AttemptResult;
  onRestart: () => void;
}

export default function ResultsDashboard({ result, onRestart }: Props) {
  return (
    <div className="max-w-4xl mx-auto mt-6 space-y-6 pb-16">
      {/* Score summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <ScoreCard label="Score" value={`${result.marksObtained}/${result.totalMarks}`} />
        <ScoreCard label="Accuracy" value={`${result.accuracyPercent}%`} accent />
        <ScoreCard label="Questions" value={`${result.answers.length}`} />
        <ScoreCard
          label="Avg. time / Q"
          value={`${Math.round(
            result.answers.reduce((s, a) => s + a.timeTakenSeconds, 0) / (result.answers.length || 1)
          )}s`}
        />
      </div>

      {/* AI Progress Summary */}
      <div className="bg-ink-900 rounded-2xl shadow-matte border border-ink-700 p-6">
        <h3 className="text-lg font-bold text-ink-100 mb-2">AI Progress Summary</h3>
        <p className="text-ink-400 mb-5 text-sm leading-relaxed">{result.aiSummary.narrative}</p>
        <div className="grid md:grid-cols-3 gap-4">
          <SummaryList title="Strengths" items={result.aiSummary.strengths} color="emerald" />
          <SummaryList title="Areas to Improve" items={result.aiSummary.weaknesses} color="amber" />
          <SummaryList title="Recommendations" items={result.aiSummary.recommendations} color="brand" />
        </div>
      </div>

      {/* Topic-wise performance */}
      <div className="bg-ink-900 rounded-2xl shadow-matte border border-ink-700 p-6">
        <h3 className="text-lg font-bold text-ink-100 mb-4">Topic-wise Performance</h3>
        <div className="space-y-4">
          {result.topicBreakdown.map((t) => (
            <div key={t.subTopic}>
              <div className="flex justify-between text-sm mb-1.5">
                <span className="font-medium text-ink-200">{t.subTopic}</span>
                <span className="text-ink-500">
                  {t.marksObtained}/{t.marksPossible} · {t.accuracyPercent}%
                </span>
              </div>
              <div className="w-full h-2 bg-ink-800 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ease-out ${barColor(t.accuracyPercent)}`}
                  style={{ width: `${t.accuracyPercent}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Per-question breakdown */}
      <div className="bg-ink-900 rounded-2xl shadow-matte border border-ink-700 p-6">
        <h3 className="text-lg font-bold text-ink-100 mb-4">Question Review</h3>
        <div className="space-y-4">
          {result.answers.map((a, i) => (
            <div key={a.questionId} className="border border-ink-700 bg-ink-850 rounded-xl p-4 transition-colors hover:border-ink-600">
              <div className="flex justify-between items-start gap-4 mb-2">
                <span className="text-xs font-semibold text-ink-500">Q{i + 1} · {a.subTopic}</span>
                <span
                  className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${
                    a.scorePercent >= 100
                      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/25"
                      : a.scorePercent > 0
                      ? "bg-amber-500/10 text-amber-400 border-amber-500/25"
                      : "bg-red-500/10 text-red-400 border-red-500/25"
                  }`}
                >
                  {a.scorePercent}% · {a.marksAwarded}/{a.marksPossible} marks
                </span>
              </div>
              <div className="text-sm text-ink-300 mb-1">
                <span className="font-medium text-ink-100">Your answer: </span>
                {a.userAnswer || <em className="text-ink-500">No answer</em>}
              </div>
              {a.correctAnswer && (
                <div className="text-sm text-ink-300 mb-1">
                  <span className="font-medium text-ink-100">Correct answer: </span>
                  {a.correctAnswer}
                </div>
              )}
              <div className="text-sm text-ink-500">{a.feedback}</div>
              <div className="text-xs text-ink-600 mt-1 font-mono">Time taken: {a.timeTakenSeconds}s</div>
            </div>
          ))}
        </div>
      </div>

      <button
        onClick={onRestart}
        className="w-full bg-brand-500 hover:bg-brand-400 text-ink-950 font-semibold py-2.5 rounded-lg transition-colors active:scale-[0.99]"
      >
        Generate Another Quiz
      </button>
    </div>
  );
}

function ScoreCard({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="bg-ink-900 rounded-2xl shadow-matte border border-ink-700 p-4 text-center transition-colors hover:border-ink-600">
      <div className={`text-2xl font-display font-bold ${accent ? "text-brand-400" : "text-ink-100"}`}>{value}</div>
      <div className="text-xs text-ink-500 mt-1">{label}</div>
    </div>
  );
}

function SummaryList({ title, items, color }: { title: string; items: string[]; color: "emerald" | "amber" | "brand" }) {
  const dot = { emerald: "bg-emerald-500", amber: "bg-amber-500", brand: "bg-brand-400" }[color];
  return (
    <div>
      <div className="text-sm font-semibold text-ink-200 mb-2">{title}</div>
      <ul className="space-y-1.5">
        {items.map((item, i) => (
          <li key={i} className="text-sm text-ink-400 flex gap-2">
            <span className={`mt-1.5 h-1.5 w-1.5 rounded-full shrink-0 ${dot}`} />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function barColor(pct: number) {
  if (pct >= 75) return "bg-emerald-500";
  if (pct >= 50) return "bg-amber-500";
  return "bg-red-500";
}
