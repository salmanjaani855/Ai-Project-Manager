"use client";

import { useMemo, useState } from "react";
import styles from "./ProjectOverview.module.css";

const RISK_COLORS = {
  Low: "#b3d2f5",
  Medium: "#2e81df",
  High: "#155eb0",
};

function StatusBars({ byStatus = {}, total = 0 }) {
  const entries = Object.entries(byStatus);
  const max = Math.max(1, ...entries.map(([, count]) => count), total);

  return (
    <div className={styles.bars} role="img" aria-label="Projects by status">
      {entries.map(([label, count], index) => {
        const height = Math.max(8, Math.round((count / max) * 130));
        return (
          <div key={label} className={styles.barCol}>
            <div className={styles.track}>
              <div
                className={`${styles.fill} ${
                  index % 2 === 0 ? styles.fillEven : styles.fillOdd
                }`}
                style={{ height }}
                title={`${label}: ${count}`}
              />
            </div>
            <span className={styles.axis}>{label.split(" ")[0]}</span>
          </div>
        );
      })}
    </div>
  );
}

function MonthlyLine({ series = [] }) {
  const width = 320;
  const height = 170;
  const padX = 18;
  const padY = 18;
  const max = Math.max(1, ...series.map((item) => item.count));

  const points = series.map((item, index) => {
    const x =
      padX +
      (series.length <= 1
        ? (width - padX * 2) / 2
        : (index / (series.length - 1)) * (width - padX * 2));
    const y = height - padY - (item.count / max) * (height - padY * 2);
    return { ...item, x, y };
  });

  const path = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");

  return (
    <svg
      className={styles.lineWrap}
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      height="180"
      role="img"
      aria-label="Monthly project creation"
    >
      {[0.25, 0.5, 0.75].map((ratio) => (
        <line
          key={ratio}
          x1={padX}
          x2={width - padX}
          y1={padY + (height - padY * 2) * ratio}
          y2={padY + (height - padY * 2) * ratio}
          stroke="rgba(173,185,216,0.25)"
          strokeWidth="1"
        />
      ))}
      {points.length ? (
        <path d={path} fill="none" stroke="#1a91fa" strokeWidth="3" />
      ) : null}
      {points.map((point) => (
        <g key={point.month}>
          <circle cx={point.x} cy={point.y} r="5" fill="#ffffff" stroke="#1a91fa" strokeWidth="2" />
          <text
            x={point.x}
            y={height - 2}
            textAnchor="middle"
            fill="#adb9d8"
            fontSize="9"
          >
            {point.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

function RiskDonut({ breakdown = {} }) {
  const entries = ["Low", "Medium", "High"].map((key) => ({
    key,
    value: breakdown[key] || 0,
    color: RISK_COLORS[key],
  }));
  const total = entries.reduce((sum, item) => sum + item.value, 0) || 1;
  const size = 160;
  const stroke = 28;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  let cursor = 0;
  const arcs = entries.map((item) => {
    const length = (item.value / total) * circumference;
    const arc = { ...item, length, offset: cursor };
    cursor += length;
    return arc;
  });

  return (
    <div className={styles.donutWrap}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(59,68,81,0.55)"
          strokeWidth={stroke}
        />
        {arcs.map((arc) => (
          <circle
            key={arc.key}
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={arc.color}
            strokeWidth={stroke}
            strokeDasharray={`${arc.length} ${circumference - arc.length}`}
            strokeDashoffset={-arc.offset}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            strokeLinecap="butt"
          />
        ))}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius - stroke / 2 - 8}
          fill="var(--neu-surface)"
          style={{ filter: "drop-shadow(0 8px 16px rgba(0,0,0,0.35))" }}
        />
      </svg>
      <div className={styles.legend}>
        {entries.map((item) => (
          <div key={item.key} className={styles.legendItem}>
            <span className={styles.swatch} style={{ background: item.color }} />
            {item.key} ({item.value})
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ProjectOverview({ data }) {
  const [mode, setMode] = useState("monthly");
  const total = data?.counts?.total ?? 0;
  const completed = data?.counts?.completedTasks ?? 0;
  const series = data?.monthlySeries ?? [];
  const seriesTotal = useMemo(
    () => series.reduce((sum, item) => sum + (item.count || 0), 0),
    [series],
  );

  return (
    <section className={styles.grid} aria-label="Project overview">
      <article className={styles.panel}>
        <div className={styles.heading}>
          <div>
            <p className={styles.kicker}>
              {mode === "monthly" ? "Monthly Stats" : "Weekly Stats"}
            </p>
            <p className={styles.stat}>
              {total}
              <img
                className={styles.trend}
                src="/assets/icon-trend-up.svg"
                alt=""
                width={14}
                height={14}
              />
            </p>
          </div>
          <div className={styles.toggle}>
            <button
              type="button"
              className={mode === "monthly" ? styles.toggleActive : ""}
              onClick={() => setMode("monthly")}
            >
              Monthly
            </button>
            <button
              type="button"
              className={mode === "weekly" ? styles.toggleActive : ""}
              onClick={() => setMode("weekly")}
            >
              Weekly
            </button>
          </div>
        </div>
        {total === 0 ? (
          <p className={styles.emptyNote}>No projects yet — bars will fill as you add work.</p>
        ) : null}
        <StatusBars byStatus={data?.counts?.byStatus} total={total} />
      </article>

      <article className={styles.panel}>
        <div className={styles.heading}>
          <div>
            <p className={styles.kicker}>Monthly Project Views</p>
            <p className={styles.stat}>
              {seriesTotal || completed}
              <img
                className={styles.trend}
                src="/assets/icon-trend-up.svg"
                alt=""
                width={14}
                height={14}
              />
            </p>
          </div>
        </div>
        <MonthlyLine series={series} />
      </article>

      <article className={styles.panel}>
        <div className={styles.heading}>
          <div>
            <p className={styles.kicker}>Risk Breakdown</p>
          </div>
        </div>
        <RiskDonut breakdown={data?.riskBreakdown} />
      </article>
    </section>
  );
}
