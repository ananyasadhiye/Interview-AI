import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useInterview, saveToHistory } from "@/store/interview";
import { generateQuestions, evaluateInterview, getHint, getQuickFeedback } from "@/lib/groq";
import Avatar from "@/components/Avatar";
import WebcamPanel from "@/components/WebcamPanel";

const ANSWER_TIME = 90; // seconds

function countFillers(text: string): { word: string; count: number }[] {
  const fillers = ["um", "uh", "like", "basically", "you know", "sort of", "kind of", "actually", "literally", "right"];
  return fillers
    .map((w) => ({ word: w, count: (text.toLowerCase().match(new RegExp(`\\b${w}\\b`, "g")) || []).length }))
    .filter((f) => f.count > 0)
    .sort((a, b) => b.count - a.count);
}

const STAR_GUIDE = [
  { label: "S — Situation", desc: "Set the scene. What was the context?" },
  { label: "T — Task", desc: "What was your responsibility?" },
  { label: "A — Action", desc: "What did YOU specifically do?" },
  { label: "R — Result", desc: "What was the outcome? Use numbers if possible." },
];

export default function Interview() {
  const s = useInterview();
  const navigate = useNavigate();
  const [transcript, setTranscript] = useState("");
  const [timer, setTimer] = useState(ANSWER_TIME);
  const [phase, setPhase] = useState<"loading" | "ready" | "asking" | "answering" | "evaluating" | "error">("loading");
  const [errorMsg, setErrorMsg] = useState("");
  const [showStar, setShowStar] = useState(false);
  const [practiceMsg, setPracticeMsg] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [hintLoading, setHintLoading] = useState(false);
  const recognitionRef = useRef<any>(null);
  const silenceTimerRef = useRef<number | null>(null);
  const tickRef = useRef<number | null>(null);
  const webcamScoreRef = useRef<number>(0);
  const initialized = useRef(false);
  const submittedRef = useRef(false);
  const phaseRef = useRef<string>("loading");

  const isPractice = s.interviewMode === "practice";

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    if (!s.apiKey || !s.resumeText || !s.jobRole) {
      navigate("/setup");
      return;
    }

    (async () => {
      try {
        s.set({ avatarState: "thinking", isLoading: true, fillerCounts: [], perQuestionFeedback: [] });
        const qs = await generateQuestions({
          apiKey: s.apiKey,
          resumeText: s.resumeText,
          jobRole: s.jobRole,
          interviewType: s.interviewType,
          difficulty: s.difficulty,
          numQuestions: s.numQuestions,
          college: s.college,
          branch: s.branch,
        });
        s.set({ questions: qs, answers: new Array(qs.length).fill(""), currentQuestionIndex: 0, isLoading: false });
        setPhase("ready");
        setTimeout(() => askQuestion(0, qs), 500);
      } catch (e: any) {
        setErrorMsg(e?.message || "Failed to generate questions");
        setPhase("error");
        s.set({ isLoading: false });
      }
    })();

    return () => stopAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function stopAll() {
    try { recognitionRef.current?.stop(); } catch {}
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    if (tickRef.current) clearInterval(tickRef.current);
    window.speechSynthesis?.cancel();
  }

  function speak(text: string, onEnd: () => void) {
    if (!("speechSynthesis" in window)) { onEnd(); return; }
    const trySpeak = () => {
      const voices = window.speechSynthesis.getVoices();
      if (!voices.length) {
        window.speechSynthesis.onvoiceschanged = () => trySpeak();
        return;
      }
      const u = new SpeechSynthesisUtterance(text);
      const preferred =
        voices.find((v) => /Google US English|Samantha|Aria|Jenny/i.test(v.name)) ||
        voices.find((v) => v.lang === "en-US") ||
        voices.find((v) => v.lang.startsWith("en")) ||
        voices[0];
      if (preferred) u.voice = preferred;
      u.rate = 1;
      u.pitch = 1;
      u.onend = onEnd;
      u.onerror = onEnd;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    };
    trySpeak();
  }

  function askQuestion(idx: number, questions = s.questions) {
    const q = questions[idx];
    if (!q) return;
    submittedRef.current = false;
    setTranscript("");
    setHint(null);
    setPracticeMsg(false);
    s.set({ avatarState: "speaking", currentQuestionIndex: idx });
    phaseRef.current = "asking";
    setPhase("asking");
    speak(q, () => startListening(idx));
  }

  function startListening(idx: number) {
    s.set({ avatarState: "listening" });
    phaseRef.current = "answering";
    setPhase("answering");
    setTimer(ANSWER_TIME);

    if (tickRef.current) clearInterval(tickRef.current);
    tickRef.current = window.setInterval(() => {
      setTimer((t) => {
        if (t <= 1) {
          if (isPractice) {
            // Practice mode: never auto-submit, just gently reset
            setPracticeMsg(true);
            return 30;
          }
          if (!submittedRef.current) submitAnswer(idx);
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    const SR: any = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setErrorMsg("Speech recognition not supported. Use Chrome/Edge.");
      setPhase("error");
      return;
    }
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";

    let finalText = "";
    rec.onresult = (e: any) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalText += t + " ";
        else interim += t;
      }
      setTranscript((finalText + interim).trim());

      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      if (!isPractice) {
        silenceTimerRef.current = window.setTimeout(() => {
          if ((finalText + interim).trim().length > 10) submitAnswer(idx, (finalText + interim).trim());
        }, 3000);
      }
    };
    rec.onerror = () => {};
    rec.onend = () => {
      // Chrome auto-stops on silence — restart if still listening
      if (phaseRef.current === "answering" && !submittedRef.current) {
        try { rec.start(); } catch {}
      }
    };
    try { rec.start(); } catch {}
    recognitionRef.current = rec;
  }

  async function requestHint() {
    if (hintLoading) return;
    setHintLoading(true);
    try {
      const h = await getHint({
        apiKey: s.apiKey,
        question: s.questions[s.currentQuestionIndex] || "",
        transcript,
      });
      setHint(h);
    } catch {
      setHint("Couldn't load a hint right now — try structuring your answer with a clear example.");
    } finally {
      setHintLoading(false);
    }
  }

  function submitAnswer(idx: number, textArg?: string) {
    submittedRef.current = true;
    if (tickRef.current) clearInterval(tickRef.current);
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    try { recognitionRef.current?.stop(); } catch {}

    const finalAnswer = (textArg ?? transcript).trim();
    const newAnswers = [...s.answers];
    newAnswers[idx] = finalAnswer || "(no answer)";

    const currentQuestion = s.questions[idx] || "";
    const fillers = countFillers(finalAnswer);
    const updatedFillers = [...s.fillerCounts, fillers];

    s.set({ answers: newAnswers, fillerCounts: updatedFillers, avatarState: "processing" });
    setTranscript(finalAnswer);

    // Silent fire-and-forget per-question feedback — never blocks the interview
    getQuickFeedback({ apiKey: s.apiKey, question: currentQuestion, answer: finalAnswer })
      .then((fb) => s.set({ perQuestionFeedback: [...useInterview.getState().perQuestionFeedback, fb] }))
      .catch(() => {});

    setTimeout(() => {
      const next = idx + 1;
      if (next < s.questions.length) askQuestion(next);
      else evaluate(newAnswers, updatedFillers);
    }, 800);
  }

  async function evaluate(answers: string[], fillerCounts: { word: string; count: number }[][]) {
    phaseRef.current = "evaluating";
    setPhase("evaluating");
    s.set({ avatarState: "thinking" });
    try {
      const qa = s.questions.map((q, i) => ({ question: q, answer: answers[i] || "" }));
      const report = await evaluateInterview({
        apiKey: s.apiKey,
        jobRole: s.jobRole,
        interviewType: s.interviewType,
        qa,
        webcamConfidence: s.enableWebcam ? webcamScoreRef.current : undefined,
        fillerCounts,
      });
      s.set({ report, webcamConfidence: webcamScoreRef.current });
      saveToHistory({
        id: crypto.randomUUID?.() || String(Date.now()),
        date: new Date().toISOString(),
        jobRole: s.jobRole,
        interviewType: s.interviewType,
        difficulty: s.difficulty,
        report,
        webcamConfidence: s.enableWebcam ? webcamScoreRef.current : undefined,
      });
      navigate("/report");
    } catch (e: any) {
      setErrorMsg(e?.message || "Failed to evaluate");
      setPhase("error");
    }
  }

  if (phase === "error") {
    return (
      <main className="min-h-screen grid place-items-center px-6">
        <div className="glass rounded-2xl p-8 max-w-md text-center">
          <h2 className="text-xl font-bold mb-2">Something went wrong</h2>
          <p className="text-sm text-muted-foreground mb-6">{errorMsg}</p>
          <button onClick={() => navigate("/setup")} className="btn-primary">Back to setup</button>
        </div>
      </main>
    );
  }

  const q = s.questions[s.currentQuestionIndex];
  const liveFillers = countFillers(transcript);

  return (
    <main className="min-h-screen px-6 py-8 max-w-5xl mx-auto pb-[60vh] md:pb-8">
      <div className="flex justify-between items-center mb-6">
        <button onClick={() => { stopAll(); navigate("/setup"); }} className="text-sm text-muted-foreground hover:text-foreground">
          ← Exit
        </button>
        <div className="flex items-center gap-3">
          {/* Mode badge — clearly visible during interview */}
          <span className={`text-xs font-medium px-3 py-1 rounded-full border ${
            isPractice
              ? "bg-success/10 border-success/30 text-success"
              : "bg-destructive/10 border-destructive/30 text-destructive"
          }`}>
            {isPractice ? "🎯 Practice Mode" : "⚔️ Real Mode"}
          </span>
          <span className="text-sm text-muted-foreground">
            {s.questions.length > 0 && `Q ${s.currentQuestionIndex + 1} / ${s.questions.length}`}
          </span>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_auto] gap-6 items-start">
        <div>
          {/* Avatar + question — sticky on mobile */}
          <div className="md:static sticky top-0 z-10 bg-transparent">
            <Avatar state={s.avatarState} />

            <div className="mt-8 text-center">
              {phase === "loading" && <p className="text-muted-foreground">Preparing your interview…</p>}
              {phase === "evaluating" && <p className="text-muted-foreground">Evaluating your answers…</p>}
              {(phase === "asking" || phase === "answering") && q && (
                <div className="fade-up">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Question</p>
                  <p className="text-xl md:text-2xl font-semibold max-w-2xl mx-auto">{q}</p>
                </div>
              )}
            </div>

            {/* Tell me about yourself coach card — practice mode only */}
            {isPractice && (phase === "asking" || phase === "answering") && q?.toLowerCase().includes("tell me about yourself") && (
              <div className="glass rounded-2xl p-4 mt-4 max-w-2xl mx-auto fade-up">
                <p className="text-sm font-semibold mb-3">💡 Structure your answer:</p>
                <div className="grid grid-cols-2 gap-2 text-sm text-muted-foreground">
                  <span>1️⃣ Name &amp; College</span>
                  <span>2️⃣ Branch &amp; Year</span>
                  <span>3️⃣ Key Skills</span>
                  <span>4️⃣ Best Project</span>
                  <span>5️⃣ Why this role</span>
                  <span>6️⃣ Your goal</span>
                </div>
              </div>
            )}
          </div>

          {/* Bottom sheet for transcript + controls — fixed on mobile, normal flow on desktop */}
          {phase === "answering" && (
            <div className="fixed bottom-0 left-0 right-0 z-20 px-4 pb-4 pt-3 bg-background/90 backdrop-blur border-t border-white/10 md:static md:bg-transparent md:border-0 md:backdrop-blur-0 md:p-0 md:mt-8 max-w-2xl mx-auto">
              <div className="flex justify-between text-xs text-muted-foreground mb-2">
                <span>{isPractice ? "Speaking…" : "Listening…"}</span>
                <span className={`tabular-nums font-medium ${!isPractice && timer <= 15 ? "text-destructive" : ""}`}>
                  {timer}s {!isPractice && timer <= 15 ? "⚠️" : ""}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden mb-4">
                <div
                  className={`h-full transition-all ${!isPractice && timer <= 15 ? "bg-destructive" : "bg-gradient-to-r from-primary to-accent"}`}
                  style={{ width: `${(timer / ANSWER_TIME) * 100}%` }}
                />
              </div>

              {isPractice && practiceMsg && (
                <div className="text-center text-sm text-primary mb-3 pulse-glow rounded-xl py-2">
                  Take your time… 🎯
                </div>
              )}

              <div className="glass rounded-2xl p-5 min-h-[100px] max-h-[28vh] overflow-auto text-sm leading-relaxed">
                {transcript || <span className="text-muted-foreground italic">Start speaking…</span>}
              </div>

              {liveFillers.length > 0 && (
                <div className="text-xs text-warning mt-2">
                  ⚠️ Filler words: {liveFillers.map((f) => `"${f.word}" ×${f.count}`).join(", ")}
                </div>
              )}

              {isPractice && (
                <div className="mt-3">
                  <button
                    onClick={requestHint}
                    disabled={hintLoading}
                    className="px-4 py-2 rounded-xl glass hover:border-white/30 text-sm disabled:opacity-50"
                  >
                    {hintLoading ? "Thinking…" : "💡 Need a hint?"}
                  </button>
                  {hintLoading && (
                    <div className="mt-2 text-xs text-muted-foreground">⏳ Coaching you…</div>
                  )}
                  {hint && (
                    <div className="glass rounded-2xl p-4 mt-2 text-sm fade-up">
                      💡 {hint}
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center justify-center gap-3 mt-4 flex-wrap">
                {isPractice && (
                  <button
                    onClick={() => submitAnswer(s.currentQuestionIndex, "(skipped)")}
                    className="px-4 py-2 rounded-xl border border-white/10 hover:border-white/30 text-sm"
                  >
                    Skip
                  </button>
                )}
                <button onClick={() => submitAnswer(s.currentQuestionIndex)} className="btn-primary">
                  Submit answer →
                </button>
                {isPractice && (
                  <button
                    onClick={() => setShowStar(true)}
                    className="px-4 py-2 rounded-xl border border-white/10 hover:border-white/30 text-sm"
                  >
                    📖 How to answer
                  </button>
                )}
                {!isPractice && (
                  <button
                    onClick={() => submitAnswer(s.currentQuestionIndex, "(no answer)")}
                    className="px-4 py-2 rounded-xl border border-white/10 hover:border-destructive/40 text-sm text-muted-foreground hover:text-destructive/80 transition-colors"
                  >
                    Skip question
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {s.enableWebcam && (
          <div className="justify-self-center lg:justify-self-end">
            <WebcamPanel enabled={s.enableWebcam} onScore={(v) => { webcamScoreRef.current = v; }} />
          </div>
        )}
      </div>

      {showStar && (
        <div
          className="fixed inset-0 z-50 bg-black/60 grid place-items-center px-6"
          onClick={() => setShowStar(false)}
        >
          <div
            className="glass rounded-2xl p-6 max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold">⭐ STAR Method</h3>
              <button onClick={() => setShowStar(false)} className="text-muted-foreground hover:text-foreground">✕</button>
            </div>
            {STAR_GUIDE.map((item) => (
              <div key={item.label} className="mb-3">
                <p className="font-semibold">{item.label}</p>
                <p className="text-sm text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
