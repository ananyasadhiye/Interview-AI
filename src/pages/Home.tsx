import { useState } from "react";
import { Link } from "react-router-dom";
import { getTheme, toggleTheme } from "@/lib/theme";

export default function Home() {
  const [theme, setThemeState] = useState(getTheme());
  return (
    <main className="min-h-screen px-6 py-16 max-w-5xl mx-auto">
      <nav className="flex justify-between items-center mb-20">
        <div className="text-xl font-bold text-gradient">AI Interview Coach</div>
        <div className="flex items-center gap-4">
          <Link to="/history" className="text-sm text-muted-foreground hover:text-foreground">
            History
          </Link>
          <button
            onClick={() => { toggleTheme(); setThemeState(getTheme()); }}
            className="text-sm glass px-3 py-2 rounded-xl hover:border-white/20"
            title="Toggle theme"
          >
            {theme === "dark" ? "☀️" : "🌙"}
          </button>
        </div>
      </nav>

      <section className="text-center fade-up">
        <h1 className="text-5xl md:text-7xl font-extrabold mb-6 leading-tight">
          Crush your next <span className="text-gradient">interview</span>.
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
          Realistic voice interviews with an AI coach. Get instant, brutally honest feedback —
          scores, strengths, fixes, and a downloadable PDF report.
        </p>
        <div className="flex flex-wrap gap-3 justify-center">
          <Link to="/setup" className="btn-primary">Start a free interview →</Link>
          <Link to="/history" className="px-6 py-3 rounded-xl glass hover:border-white/20">
            View past reports
          </Link>
        </div>
      </section>

      <section className="grid md:grid-cols-3 gap-5 mt-24">
        {[
          { t: "Voice-first", d: "Speak naturally. We transcribe, score, and respond in real time." },
          { t: "Webcam confidence", d: "Optional camera signal scores your presence and energy." },
          { t: "Shareable PDF", d: "Export your report or share a link with mentors." },
        ].map((f) => (
          <div key={f.t} className="glass rounded-2xl p-6">
            <h3 className="font-semibold mb-2">{f.t}</h3>
            <p className="text-sm text-muted-foreground">{f.d}</p>
          </div>
        ))}
      </section>

      <footer className="text-center text-xs text-muted-foreground mt-24">
        Runs entirely in your browser. Your resume and answers never leave your device, except to call the Groq AI you configured.
      </footer>
    </main>
  );
}
