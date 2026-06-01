import type { AvatarState } from "@/store/interview";

export default function Avatar({ state }: { state: AvatarState }) {
  const speaking = state === "speaking";
  const listening = state === "listening";
  const thinking = state === "thinking" || state === "processing";

  return (
    <div className={`relative mx-auto w-40 h-40 md:w-56 md:h-56 rounded-full grid place-items-center ${listening ? "pulse-glow" : ""}`}
      style={{
        background:
          "radial-gradient(circle at 30% 30%, color-mix(in oklab, var(--color-primary) 50%, transparent), color-mix(in oklab, var(--color-accent) 30%, transparent) 70%, transparent)",
      }}>
      <svg viewBox="0 0 100 100" className="w-28 h-28 md:w-40 md:h-40">
        <circle cx="50" cy="42" r="26" fill="url(#g)" />
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="oklch(0.78 0.15 260)" />
            <stop offset="100%" stopColor="oklch(0.62 0.2 300)" />
          </linearGradient>
        </defs>
        {/* eyes */}
        <circle cx="40" cy="40" r="3" fill="#0a0a1a" />
        <circle cx="60" cy="40" r="3" fill="#0a0a1a" />
        {/* mouth */}
        <g
          style={{ transformOrigin: "50px 55px" }}
          className={speaking ? "mouth-talk" : ""}
        >
          <rect x="40" y="52" width="20" height="6" rx="3" fill="#0a0a1a" />
        </g>
        {thinking && (
          <g>
            <circle cx="76" cy="22" r="2" fill="#fff" opacity="0.8">
              <animate attributeName="opacity" values="0.2;1;0.2" dur="1s" repeatCount="indefinite" />
            </circle>
            <circle cx="82" cy="18" r="2" fill="#fff" opacity="0.6">
              <animate attributeName="opacity" values="0.2;1;0.2" dur="1s" begin="0.2s" repeatCount="indefinite" />
            </circle>
            <circle cx="88" cy="14" r="2" fill="#fff" opacity="0.4">
              <animate attributeName="opacity" values="0.2;1;0.2" dur="1s" begin="0.4s" repeatCount="indefinite" />
            </circle>
          </g>
        )}
      </svg>
    </div>
  );
}
