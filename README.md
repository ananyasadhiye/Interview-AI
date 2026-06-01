# AI Interview Coach

A 100% browser-based AI interview practice platform. Voice-driven, webcam-aware, with instant feedback and downloadable PDF reports.

## Features

- 🎙️ **Voice-first interviews** — Web Speech API for STT + TTS (no server)
- 🤖 **AI-generated questions & evaluation** — Groq (Llama 3.3 70B)
- 📄 **PDF resume parsing** — pdf.js, fully client-side
- 📷 **Optional webcam** — non-verbal confidence signal stays on device
- 📊 **Beautiful animated reports** — overall + 4 sub-scores
- 💾 **History** — saved in localStorage on your device
- 📥 **PDF export** — download report as PDF
- 🔗 **Shareable links** — self-contained URL (no backend)

## Tech Stack

- Vite + React 18 + TypeScript
- React Router
- Tailwind CSS v4
- Zustand state
- jsPDF, pdfjs-dist
- Groq API (you provide your own free key)

## Local dev

```bash
npm install
npm run dev
```

## Deploy to Vercel

1. Push this repo to GitHub.
2. Import in Vercel — it auto-detects Vite.
3. Build command: `npm run build` · Output: `dist`.
4. The included `vercel.json` rewrites all routes to `index.html` (SPA).

That's it. No env vars needed — users paste their own Groq key in the app, stored in their browser only.

## Browser support

Chrome and Edge recommended (Web Speech API). Firefox lacks `webkitSpeechRecognition`.

## Privacy

- Resume text never leaves your browser, except as part of the Groq API call you make.
- Webcam frames are processed locally only; nothing is uploaded.
- History is stored in `localStorage`.

## License

MIT
