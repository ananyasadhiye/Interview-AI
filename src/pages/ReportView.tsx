import type { Report } from "@/store/interview";

export default function ReportView({
  report: r,
  jobRole,
  userName,
  perQuestionFeedback,
  onDrillWeakArea,
  actions,
}: {
  report: Report;
  jobRole: string;
  userName?: string;
  perQuestionFeedback?: string[];
  onDrillWeakArea?: (area: string) => void;
  actions?: React.ReactNode;
}) {
  const rings = [
    { score: r.overallScore, label: "Overall", color: "#4F8EF7" },
    { score: r.communicationScore, label: "Communication", color: "#8B5CF6" },
    { score: r.relevanceScore, label: "Relevance", color: "#10B981" },
    { score: r.depthScore, label: "Depth", color: "#F59E0B" },
    { score: r.confidenceScore, label: "Confidence", color: "#EF4444" },
  ];

  return (
    <main className="min-h-screen px-6 py-12 max-w-4xl mx-auto">
      <h1 className="text-4xl font-bold mb-2">Your Report</h1>
      <p className="text-muted-foreground mb-10">
        {jobRole}{userName ? ` · ${userName}` : ""}
      </p>

      {/* Readiness meter */}
      {r.readinessScore !== undefined && (
        <div className="glass rounded-2xl p-6 mb-8 text-center fade-up">
          <p className="text-sm text-muted-foreground mb-2">Interview Readiness</p>
          <p className="text-5xl font-extrabold text-gradient">{r.readinessScore}%</p>
          <p className="text-sm text-muted-foreground mt-1">ready for your first interview</p>
          <div className="h-2 rounded-full bg-white/10 overflow-hidden mt-4">
            <div
              className="h-full bg-gradient-to-r from-primary to-accent"
              style={{ width: `${r.readinessScore}%`, transition: "width 1.2s ease-out" }}
            />
          </div>
        </div>
      )}

      {/* Score rings */}
      <div className="flex gap-4 overflow-x-auto pb-2 mb-10">
        {rings.map((ring) => (
          <ScoreRing key={ring.label} score={ring.score} label={ring.label} color={ring.color} />
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-5 mb-10">
        <div className="glass rounded-2xl p-6">
          <h3 className="font-semibold mb-3 text-success">✓ Strengths</h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            {r.strengths.map((x, i) => <li key={i}>• {x}</li>)}
          </ul>
        </div>
        <div className="glass rounded-2xl p-6">
          <h3 className="font-semibold mb-3 text-warning">↗ Improve</h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            {r.improvements.map((x, i) => <li key={i}>• {x}</li>)}
          </ul>
        </div>
      </div>

      {/* Filler word summary */}
      {r.fillerWordSummary && (
        <div className="glass rounded-2xl p-6 mb-10">
          <h3 className="font-semibold mb-2">🗣️ Filler Word Analysis</h3>
          <p className="text-sm text-muted-foreground">{r.fillerWordSummary}</p>
        </div>
      )}

      <h2 className="text-2xl font-bold mb-4">Question-by-question</h2>
      <div className="space-y-4 mb-10">
        {r.questionFeedback.map((q, i) => (
          <div key={i} className="glass rounded-2xl p-6 fade-up">
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Q{i + 1}</p>
            <p className="font-medium mb-3">{q.question}</p>
            <p className="text-sm text-muted-foreground italic mb-3 border-l-2 border-primary/40 pl-3">
              {q.answer}
            </p>
            <p className="text-sm">{q.feedback}</p>
            {perQuestionFeedback?.[i] && (
              <div className="mt-3 text-sm rounded-xl bg-primary/10 border border-primary/20 p-3">
                💬 {perQuestionFeedback[i]}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Model answers */}
      {r.modelAnswers && r.modelAnswers.length > 0 && (
        <div className="mb-10">
          <h2 className="text-2xl font-bold mb-4">💡 Model Answers</h2>
          <div className="space-y-4">
            {r.modelAnswers.map((ma, i) => (
              <div key={i} className="glass rounded-2xl p-6">
                <p className="font-medium mb-2">Q: {ma.question}</p>
                <p className="text-sm text-muted-foreground">{ma.modelAnswer}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Weak area drill */}
      {r.weakestArea && onDrillWeakArea && (
        <button onClick={() => onDrillWeakArea(r.weakestArea as string)} className="btn-primary w-full mb-6">
          🔁 Drill your weak area: {r.weakestArea} →
        </button>
      )}

      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </main>
  );
}

function ScoreRing({ score, label, color }: { score: number; label: string; color: string }) {
  const r = 36, c = 2 * Math.PI * r;
  const offset = c - (score / 100) * c;
  return (
    <div className="flex flex-col items-center shrink-0 w-24">
      <div className="relative w-[88px] h-[88px]">
        <svg width="88" height="88" viewBox="0 0 88 88" className="-rotate-90">
          <circle cx="44" cy="44" r={r} stroke="rgba(255,255,255,0.1)" strokeWidth="8" fill="none" />
          <circle
            cx="44" cy="44" r={r}
            stroke={color} strokeWidth="8" fill="none" strokeLinecap="round"
            strokeDasharray={c} strokeDashoffset={offset}
            style={{ transition: "stroke-dashoffset 1.2s ease-out" }}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-lg font-bold">{score}</span>
      </div>
      <span className="text-xs text-muted-foreground mt-1 text-center">{label}</span>
    </div>
  );
}

