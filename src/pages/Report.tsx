import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useInterview } from "@/store/interview";
import { exportReportPdf } from "@/lib/pdfExport";
import { buildShareLink } from "@/lib/share";
import ReportView from "./ReportView";

export default function Report() {
  const s = useInterview();
  const navigate = useNavigate();
  const [copied, setCopied] = useState<"text" | "link" | null>(null);

  useEffect(() => {
    if (!s.report) navigate("/");
  }, [s.report, navigate]);

  if (!s.report) return null;
  const r = s.report;

  const copyText = async () => {
    const text =
      `Interview Report — ${s.jobRole}\nOverall: ${r.overallScore}/100\n` +
      `Communication: ${r.communicationScore} | Relevance: ${r.relevanceScore} | Depth: ${r.depthScore} | Confidence: ${r.confidenceScore}\n\n` +
      `Strengths:\n${r.strengths.map((x) => `• ${x}`).join("\n")}\n\n` +
      `Improvements:\n${r.improvements.map((x) => `• ${x}`).join("\n")}\n\n` +
      r.questionFeedback.map((q, i) => `Q${i + 1}: ${q.question}\nA: ${q.answer}\nFeedback: ${q.feedback}\n`).join("\n");
    await navigator.clipboard.writeText(text);
    setCopied("text"); setTimeout(() => setCopied(null), 2000);
  };

  const copyLink = async () => {
    const url = buildShareLink({ jobRole: s.jobRole, userName: s.userName, report: r });
    await navigator.clipboard.writeText(url);
    setCopied("link"); setTimeout(() => setCopied(null), 2000);
  };

  return (
    <ReportView
      report={r}
      jobRole={s.jobRole}
      userName={s.userName}
      perQuestionFeedback={s.perQuestionFeedback}
      onDrillWeakArea={(area) => { s.set({ interviewType: area as any }); navigate("/interview"); }}
      actions={
        <>
          <button onClick={() => { s.reset(); navigate("/interview"); }} className="btn-primary">
            Retake Interview
          </button>
          <button onClick={() => exportReportPdf({ report: r, jobRole: s.jobRole, userName: s.userName })}
            className="px-6 py-3 rounded-xl glass hover:border-white/20">
            Download PDF
          </button>
          <button
            onClick={() => {
              const text = `🎯 I just practiced an interview for ${s.jobRole}!\n\nMy scores:\n✅ Overall: ${r.overallScore}/100\n💬 Communication: ${r.communicationScore}/100\n📚 Depth: ${r.depthScore}/100\n🎓 Readiness: ${r.readinessScore ?? r.overallScore}%\n\nPracticed with AI Interview Coach`;
              window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
            }}
            className="px-6 py-3 rounded-xl glass hover:border-white/20 text-sm flex items-center gap-2"
          >
            📱 Share on WhatsApp
          </button>
          <button onClick={copyLink} className="px-6 py-3 rounded-xl glass hover:border-white/20">
            {copied === "link" ? "✓ Link copied!" : "Share link"}
          </button>
          <button onClick={copyText} className="px-6 py-3 rounded-xl glass hover:border-white/20">
            {copied === "text" ? "✓ Copied!" : "Copy text"}
          </button>
          <button onClick={() => navigate("/history")} className="px-6 py-3 rounded-xl glass hover:border-white/20">
            History
          </button>
          <button onClick={() => navigate("/")} className="px-6 py-3 rounded-xl glass hover:border-white/20">
            Home
          </button>
        </>
      }
    />
  );
}
