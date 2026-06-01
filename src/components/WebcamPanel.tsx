import { useEffect, useRef, useState } from "react";

/**
 * Webcam preview + simple confidence signal derived from:
 * - frame brightness/variance (proxy for being visible & well-lit)
 * - microphone volume stability (talking energy)
 * Returns a 0-100 score via onScore() updated periodically.
 */
export default function WebcamPanel({
  enabled,
  onScore,
}: {
  enabled: boolean;
  onScore?: (score: number) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 320, height: 240, facingMode: "user" },
          audio: true,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }

        const AC = window.AudioContext || (window as any).webkitAudioContext;
        const ac = new AC();
        audioCtxRef.current = ac;
        const src = ac.createMediaStreamSource(stream);
        const analyser = ac.createAnalyser();
        analyser.fftSize = 512;
        src.connect(analyser);
        const audioData = new Uint8Array(analyser.frequencyBinCount);

        const scores: number[] = [];
        const tick = () => {
          if (cancelled) return;

          // Frame analysis (brightness + variance)
          let visScore = 0;
          const v = videoRef.current;
          const c = canvasRef.current;
          if (v && c && v.videoWidth) {
            const ctx = c.getContext("2d");
            if (ctx) {
              c.width = 80; c.height = 60;
              ctx.drawImage(v, 0, 0, 80, 60);
              const img = ctx.getImageData(0, 0, 80, 60).data;
              let sum = 0, sumSq = 0, n = 0;
              for (let i = 0; i < img.length; i += 16) {
                const g = (img[i] + img[i + 1] + img[i + 2]) / 3;
                sum += g; sumSq += g * g; n++;
              }
              const mean = sum / n;
              const variance = sumSq / n - mean * mean;
              const brightnessOK = mean > 40 && mean < 220 ? 1 : 0.4;
              const detail = Math.min(1, variance / 1500);
              visScore = (brightnessOK * 0.5 + detail * 0.5) * 100;
            }
          }

          // Audio energy
          analyser.getByteFrequencyData(audioData);
          let sum = 0;
          for (let i = 0; i < audioData.length; i++) sum += audioData[i];
          const avg = sum / audioData.length;
          const voiceScore = Math.min(100, (avg / 60) * 100);

          const combined = visScore * 0.6 + voiceScore * 0.4;
          scores.push(combined);
          if (scores.length > 30) scores.shift();
          const smoothed = Math.round(
            scores.reduce((a, b) => a + b, 0) / scores.length
          );
          setScore(smoothed);
          onScore?.(smoothed);

          rafRef.current = window.setTimeout(tick, 250) as unknown as number;
        };
        tick();
      } catch (e: any) {
        setError(e?.message || "Could not access webcam");
      }
    })();

    return () => {
      cancelled = true;
      if (rafRef.current) clearTimeout(rafRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      audioCtxRef.current?.close().catch(() => {});
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div className="glass rounded-2xl p-3 w-full max-w-[280px]">
      <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-black">
        <video ref={videoRef} muted playsInline className="w-full h-full object-cover" />
        <canvas ref={canvasRef} className="hidden" />
        <div className="absolute bottom-2 left-2 right-2 flex items-center gap-2 text-xs">
          <div className="flex-1 h-1.5 rounded-full bg-white/20 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primary to-accent transition-all"
              style={{ width: `${score}%` }}
            />
          </div>
          <span className="text-white/90 tabular-nums">{score}</span>
        </div>
      </div>
      {error && <p className="text-destructive text-xs mt-2">{error}</p>}
      <p className="text-[10px] text-muted-foreground mt-2 text-center">
        Confidence signal — stays on your device
      </p>
    </div>
  );
}
