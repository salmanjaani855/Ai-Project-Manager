"use client";

const SIZE = 116;
const STROKE = 10;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function ProgressRing({ value = 0, className }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  const offset = CIRCUMFERENCE - (pct / 100) * CIRCUMFERENCE;

  return (
    <div
      className={className}
      style={{
        position: "relative",
        width: SIZE,
        height: SIZE,
        borderRadius: "50%",
        background: "var(--neu-surface)",
        boxShadow: "var(--shadow-inset-ring)",
        display: "grid",
        placeItems: "center",
      }}
      aria-label={`${pct}% complete`}
    >
      <svg
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        style={{ position: "absolute", inset: 0, transform: "rotate(-90deg)" }}
      >
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="rgba(26,145,250,0.18)"
          strokeWidth={STROKE}
        />
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="#1a91fa"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
        />
      </svg>
      <div
        style={{
          width: 78,
          height: 78,
          borderRadius: "50%",
          background: "var(--neu-surface)",
          boxShadow: "var(--shadow-ring-mid), var(--shadow-inset-ring)",
          display: "grid",
          placeItems: "center",
          zIndex: 1,
        }}
      >
        <span
          style={{
            fontFamily: "var(--font-ui)",
            fontWeight: 600,
            fontSize: 18,
            color: "var(--color-text-primary)",
          }}
        >
          {Math.round(pct)}%
        </span>
      </div>
    </div>
  );
}
