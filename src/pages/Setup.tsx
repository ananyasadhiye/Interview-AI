import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useInterview, type Difficulty, type InterviewType } from "@/store/interview";
import { extractPdfText } from "@/lib/pdf";
import { getTheme, toggleTheme } from "@/lib/theme";

export default function Setup() {
  const s = useInterview();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [theme, setThemeState] = useState(getTheme());
  const currentYear = new Date().getFullYear();
  const isFresher = !!s.graduationYear && Number(s.graduationYear) >= currentYear;

  const speechSupported =
    typeof window !== "undefined" &&
    ("webkitSpeechRecognition" in window || "SpeechRecognition" in window);

  async function handleFile(file: File) {
    setPdfError(null);
    setParsing(true);
    try {
      const text = await extractPdfText(file);
      if (!text || text.length < 30) throw new Error("Empty PDF");
      s.set({ resumeText: text, resumeName: file.name });
    } catch (e) {
      console.error(e);
      setPdfError("Could not read PDF. Try a different file.");
    } finally {
      setParsing(false);
    }
  }

  const hasEnvKey = !!import.meta.env.VITE_GROQ_API_KEY;
  const canStart = !!s.resumeText && !!s.jobRole.trim() && !!s.apiKey.trim();

  return (
    <main className="min-h-screen px-6 py-12 max-w-3xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <button onClick={() => navigate("/")} className="text-sm text-muted-foreground hover:text-foreground">
          ← Back
        </button>
        <button
          onClick={() => { toggleTheme(); setThemeState(getTheme()); }}
          className="text-sm glass px-3 py-2 rounded-xl hover:border-white/20"
          title="Toggle theme"
        >
          {theme === "dark" ? "☀️" : "🌙"}
        </button>
      </div>


      <h1 className="text-4xl font-bold mb-2">Set up your interview</h1>
      <p className="text-muted-foreground mb-4">Takes about 30 seconds.</p>

      {/* Demo banner — prominent, at the top */}
      <button
        onClick={() => {
          s.set({
            resumeText: `Priya Sharma\nB.E Computer Science, 2025 — VIT Vellore\nSkills: React, Node.js, Python, MySQL\nProjects:\n- SmartAttend: Face recognition based attendance system using Python and OpenCV. Achieved 94% accuracy.\n- ShopEase: Full stack e-commerce app built with React and Node.js with Razorpay integration.\nInternship: 1-month web dev intern at local startup (June 2024)\nActivities: Coding club lead, participated in 3 hackathons`,
            resumeName: "demo_resume.pdf",
            jobRole: "Junior Frontend Developer",
            interviewType: "hr",
            difficulty: "fresher",
            college: "VIT Vellore",
            branch: "B.E Computer Science",
            graduationYear: "2025",
            interviewMode: "practice",
          });
          navigate("/interview");
        }}
        className="w-full mb-8 py-4 rounded-2xl border-2 border-dashed border-primary/40 hover:border-primary bg-primary/5 hover:bg-primary/10 transition text-sm font-medium flex items-center justify-center gap-2"
      >
        <span className="text-lg">🚀</span>
        <span>Try Demo — no resume needed</span>
        <span className="text-xs text-muted-foreground ml-1">(uses a sample fresher profile)</span>
      </button>

      {!speechSupported && (
        <div className="glass rounded-xl p-4 mb-6 border-yellow-500/30 text-warning text-sm">
          ⚠️ Your browser doesn't support voice input. Use Chrome or Edge for the best experience.
        </div>
      )}

      <div className="space-y-6">
        <Field label="Your name (optional)">
          <input
            value={s.userName}
            onChange={(e) => s.set({ userName: e.target.value })}
            placeholder="Jane Doe"
            className="w-full bg-muted rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary"
          />
        </Field>

        <Field label="College name">
          <input
            value={s.college}
            onChange={(e) => s.set({ college: e.target.value })}
            placeholder="e.g. Srinivasa Institute of Technology"
            className="w-full bg-muted rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary"
          />
        </Field>

        <Field label="Branch/Degree">
          <input
            value={s.branch}
            onChange={(e) => s.set({ branch: e.target.value })}
            placeholder="e.g. B.E Computer Science"
            className="w-full bg-muted rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary"
          />
        </Field>

        <Field label="Graduation year">
          <input
            value={s.graduationYear}
            onChange={(e) => s.set({ graduationYear: e.target.value })}
            placeholder="e.g. 2025"
            className="w-full bg-muted rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary"
          />
          {isFresher && (
            <span className="inline-block mt-2 text-xs px-3 py-1 rounded-full bg-success/20 text-success border border-success/30">
              Fresher Profile Detected ✓
            </span>
          )}
        </Field>


        {!hasEnvKey && (
          <Field label="Groq API Key" hint="Free at console.groq.com — stored only in your browser.">
            <input
              type="password"
              value={s.apiKey}
              onChange={(e) => s.set({ apiKey: e.target.value })}
              placeholder="gsk_..."
              className="w-full bg-muted rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary"
            />
          </Field>
        )}
        {hasEnvKey && (
          <div className="glass rounded-xl px-4 py-3 text-sm text-muted-foreground flex items-center gap-2">
            <span className="text-success">✓</span> Groq API key loaded from environment
          </div>
        )}

        <Field label="Resume (PDF)">
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              const f = e.dataTransfer.files?.[0];
              if (f) handleFile(f);
            }}
            onClick={() => fileRef.current?.click()}
            className={`glass rounded-xl p-8 text-center cursor-pointer transition ${
              dragOver ? "border-primary scale-[1.01]" : "hover:border-white/20"
            }`}
          >
            <input
              ref={fileRef}
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />
            {parsing ? (
              <p className="text-muted-foreground">Parsing PDF…</p>
            ) : s.resumeText ? (
              <div>
                <p className="font-medium mb-2">✓ {s.resumeName}</p>
                <p className="text-xs text-muted-foreground italic line-clamp-3">
                  {s.resumeText.slice(0, 200)}…
                </p>
                <p className="text-xs text-primary mt-3">Click to replace</p>
              </div>
            ) : (
              <div>
                <p className="font-medium mb-1">Drop your PDF here or click to upload</p>
                <p className="text-xs text-muted-foreground">We extract text locally — nothing uploaded.</p>
              </div>
            )}
          </div>
          {pdfError && <p className="text-destructive text-sm mt-2">{pdfError}</p>}
        </Field>

        <Field label="Target role">
          <input
            value={s.jobRole}
            onChange={(e) => s.set({ jobRole: e.target.value })}
            placeholder="e.g. Frontend Developer at Google"
            className="w-full bg-muted rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary"
          />
        </Field>

        <Field label="Interview type">
          <SegGroup
            value={s.interviewType}
            onChange={(v) => s.set({ interviewType: v as InterviewType })}
            options={[
              { v: "hr", l: "HR Round" },
              { v: "technical", l: "Technical" },
              { v: "behavioural", l: "Behavioural" },
            ]}
          />
        </Field>

        <Field label="Difficulty">
          <SegGroup
            value={s.difficulty}
            onChange={(v) => s.set({ difficulty: v as Difficulty })}
            options={[
              { v: "fresher", l: "Fresher" },
              { v: "mid", l: "Mid-level" },
              { v: "senior", l: "Senior" },
            ]}
          />
        </Field>

        <Field label="Number of questions">
          <SegGroup
            value={String(s.numQuestions)}
            onChange={(v) => s.set({ numQuestions: Number(v) as 5 | 7 | 10 })}
            options={[
              { v: "5", l: "5" },
              { v: "7", l: "7" },
              { v: "10", l: "10" },
            ]}
          />
        </Field>

        <Field label="Webcam (optional)" hint="Adds a non-verbal confidence signal. Stays on your device.">
          <label className="flex items-center gap-3 glass rounded-xl px-4 py-3 cursor-pointer">
            <input
              type="checkbox"
              checked={s.enableWebcam}
              onChange={(e) => s.set({ enableWebcam: e.target.checked })}
              className="w-4 h-4 accent-[color:var(--color-primary)]"
            />
            <span className="text-sm">Enable webcam during interview</span>
          </label>
        </Field>

        <Field label="Interview Mode">
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => s.set({ interviewMode: "practice" })}
              className={`text-left p-4 rounded-2xl border transition ${
                s.interviewMode === "practice"
                  ? "border-primary bg-primary/10"
                  : "glass hover:border-white/20"
              }`}
            >
              <div className="text-lg font-semibold mb-1">🎯 Practice Mode</div>
              <ul className="text-xs text-muted-foreground space-y-0.5">
                <li>• Encouraging feedback tone</li>
                <li>• Timer shows but does NOT auto-submit</li>
                <li>• Hints available</li>
              </ul>
            </button>
            <button
              onClick={() => s.set({ interviewMode: "real" })}
              className={`text-left p-4 rounded-2xl border transition ${
                s.interviewMode === "real"
                  ? "border-primary bg-primary/10"
                  : "glass hover:border-white/20"
              }`}
            >
              <div className="text-lg font-semibold mb-1">⚔️ Real Mode</div>
              <ul className="text-xs text-muted-foreground space-y-0.5">
                <li>• Strict 90s timer, auto-submits</li>
                <li>• No hints</li>
                <li>• Exactly like a real interview</li>
              </ul>
            </button>
          </div>
        </Field>

        <button disabled={!canStart} onClick={() => navigate("/interview")} className="btn-primary w-full">
          Start Interview →
        </button>

      </div>
    </main>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium mb-2">{label}</label>
      {children}
      {hint && <p className="text-xs text-muted-foreground mt-2">{hint}</p>}
    </div>
  );
}

function SegGroup({
  value, onChange, options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { v: string; l: string }[];
}) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {options.map((o) => (
        <button
          key={o.v}
          onClick={() => onChange(o.v)}
          className={`py-3 rounded-xl text-sm font-medium transition ${
            value === o.v ? "bg-primary text-primary-foreground" : "glass hover:border-white/20"
          }`}
        >
          {o.l}
        </button>
      ))}
    </div>
  );
}
