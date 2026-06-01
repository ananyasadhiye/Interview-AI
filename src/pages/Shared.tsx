import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { parseShareHash } from "@/lib/share";
import type { Report } from "@/store/interview";
import ReportView from "./ReportView";
import { exportReportPdf } from "@/lib/pdfExport";

export default function Shared() {
  const [data, setData] = useState<{ jobRole: string; userName?: string; report: Report } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const parsed = parseShareHash(window.location.hash);
    if (parsed && parsed.report) setData(parsed);
    else setFailed(true);
  }, []);

  if (failed) {
    return (
      <main className="min-h-screen grid place-items-center px-6">
        <div className="glass rounded-2xl p-8 text-center max-w-md">
          <h1 className="text-xl font-bold mb-2">Invalid share link</h1>
          <p className="text-sm text-muted-foreground mb-6">This link is missing or corrupted.</p>
          <Link to="/" className="btn-primary">Go home</Link>
        </div>
      </main>
    );
  }
  if (!data) return null;

  return (
    <ReportView
      report={data.report}
      jobRole={data.jobRole}
      userName={data.userName}
      actions={
        <>
          <button
            onClick={() => exportReportPdf({ report: data.report, jobRole: data.jobRole, userName: data.userName })}
            className="btn-primary"
          >
            Download PDF
          </button>
          <Link to="/" className="px-6 py-3 rounded-xl glass hover:border-white/20">
            Try it yourself →
          </Link>
        </>
      }
    />
  );
}
