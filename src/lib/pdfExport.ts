import jsPDF from "jspdf";
import type { Report } from "@/store/interview";

export function exportReportPdf(opts: {
  report: Report;
  jobRole: string;
  userName?: string;
}) {
  const { report: r, jobRole, userName } = opts;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const M = 48;
  let y = 64;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("Interview Report", M, y);
  y += 28;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);
  doc.setTextColor(110);
  doc.text(`${jobRole}${userName ? `  ·  ${userName}` : ""}`, M, y);
  doc.text(new Date().toLocaleString(), W - M, y, { align: "right" });
  y += 24;

  doc.setDrawColor(220);
  doc.line(M, y, W - M, y);
  y += 28;

  doc.setTextColor(20);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(48);
  doc.text(String(r.overallScore), M, y + 20);
  doc.setFontSize(12);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(110);
  doc.text("/ 100  overall", M + 90, y + 20);
  y += 48;

  const scores: [string, number][] = [
    ["Communication", r.communicationScore],
    ["Relevance", r.relevanceScore],
    ["Depth", r.depthScore],
    ["Confidence", r.confidenceScore],
  ];
  doc.setTextColor(20);
  scores.forEach(([k, v], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = M + col * (W / 2 - M);
    const yy = y + row * 36;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text(String(v), x, yy);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(110);
    doc.text(`/ 100  ${k}`, x + 30, yy);
    doc.setTextColor(20);
  });
  y += 90;

  const section = (title: string, items: string[]) => {
    ensureSpace(40 + items.length * 18);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(20);
    doc.text(title, M, y);
    y += 18;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    items.forEach((s) => {
      const lines = doc.splitTextToSize(`• ${s}`, W - M * 2);
      ensureSpace(lines.length * 14 + 4);
      doc.text(lines, M, y);
      y += lines.length * 14 + 4;
    });
    y += 12;
  };

  section("Strengths", r.strengths);
  section("Areas to improve", r.improvements);

  ensureSpace(40);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("Question-by-question feedback", M, y);
  y += 20;

  r.questionFeedback.forEach((q, i) => {
    const qLines = doc.splitTextToSize(`Q${i + 1}. ${q.question}`, W - M * 2);
    const aLines = doc.splitTextToSize(`Answer: ${q.answer || "—"}`, W - M * 2);
    const fLines = doc.splitTextToSize(`Feedback: ${q.feedback}`, W - M * 2);
    ensureSpace((qLines.length + aLines.length + fLines.length) * 14 + 24);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(20);
    doc.text(qLines, M, y); y += qLines.length * 14 + 4;

    doc.setFont("helvetica", "italic");
    doc.setTextColor(90);
    doc.text(aLines, M, y); y += aLines.length * 14 + 4;

    doc.setFont("helvetica", "normal");
    doc.setTextColor(20);
    doc.text(fLines, M, y); y += fLines.length * 14 + 16;
  });

  doc.save(`interview-report-${Date.now()}.pdf`);

  function ensureSpace(needed: number) {
    const H = doc.internal.pageSize.getHeight();
    if (y + needed > H - M) {
      doc.addPage();
      y = M;
    }
  }
}
