import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getHistory, deleteFromHistory, type SavedInterview } from "@/store/interview";
import { exportReportPdf } from "@/lib/pdfExport";
import { buildShareLink } from "@/lib/share";

export default function History() {
  const [items, setItems] = useState<SavedInterview[]>([]);
  const navigate = useNavigate();

  useEffect(() => { setItems(getHistory()); }, []);

  const remove = (id: string) => {
    deleteFromHistory(id);
    setItems(getHistory());
  };

  return (
    <main className="min-h-screen px-6 py-12 max-w-4xl mx-auto">
      <button onClick={() => navigate("/")} className="text-sm text-muted-foreground hover:text-foreground mb-6">
        ← Home
      </button>
      <h1 className="text-4xl font-bold mb-2">Past interviews</h1>
      <p className="text-muted-foreground mb-8">Stored on this device only.</p>

      <TrendChart interviews={items} />



      {items.length === 0 ? (
        <div className="glass rounded-2xl p-10 text-center">
          <p className="text-muted-foreground mb-6">No interviews yet.</p>
          <Link to="/setup" className="btn-primary">Start your first one →</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((it) => (
            <div key={it.id} className="glass rounded-2xl p-5 flex flex-wrap gap-4 items-center justify-between">
              <div className="min-w-0">
                <p className="font-semibold truncate">{it.jobRole}</p>
                <p className="text-xs text-muted-foreground">
                  {new Date(it.date).toLocaleString()} · {it.interviewType} · {it.difficulty}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-2xl font-bold text-gradient tabular-nums">
                  {it.report.overallScore}
                  <span className="text-sm text-muted-foreground font-normal">/100</span>
                </div>
                <button
                  onClick={() => exportReportPdf({ report: it.report, jobRole: it.jobRole })}
                  className="px-3 py-2 rounded-lg glass hover:border-white/20 text-xs"
                >
                  PDF
                </button>
                <button
                  onClick={async () => {
                    const url = buildShareLink({ jobRole: it.jobRole, report: it.report });
                    await navigator.clipboard.writeText(url);
                  }}
                  className="px-3 py-2 rounded-lg glass hover:border-white/20 text-xs"
                >
                  Share
                </button>
                <button
                  onClick={() => remove(it.id)}
                  className="px-3 py-2 rounded-lg glass hover:border-destructive/40 text-xs text-destructive"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}

function TrendChart({ interviews }: { interviews: SavedInterview[] }) {
  if (interviews.length < 2) return null;
  const last10 = interviews.slice(0, 10).reverse();
  const scores = last10.map((i) => i.report.overallScore);
  const w = 300, h = 80;
  const points = scores
    .map((sc, i) => `${(i / (scores.length - 1)) * w},${h - (sc / 100) * h}`)
    .join(" ");
  return (
    <div className="glass rounded-2xl p-6 mb-8">
      <h3 className="font-semibold mb-3">📈 Score trend (last {last10.length} sessions)</h3>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-24">
        <polyline
          points={points}
          fill="none"
          stroke="var(--color-primary)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {scores.map((sc, i) => (
          <circle
            key={i}
            cx={(i / (scores.length - 1)) * w}
            cy={h - (sc / 100) * h}
            r="3"
            fill="var(--color-accent)"
          />
        ))}
      </svg>
      <div className="flex justify-between text-xs text-muted-foreground mt-1">
        <span>Oldest</span>
        <span>Latest</span>
      </div>
    </div>
  );
}

