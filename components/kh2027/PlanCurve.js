"use client";

import { useEffect, useRef, useState } from "react";
import smoothPath from "@/components/charts/smoothPath";
import { tip } from "@/components/ui/HoverTip";

const cum = (a) => {
  let s = 0;
  return a.map((v) => (s += v || 0));
};

// Kế hoạch lũy kế 12 tháng. Có số thực hiện thì vẽ thêm đường thực hiện đến tháng đang xem.
export default function PlanCurve({ plan, act, m, fmt, hasAct }) {
  const ref = useRef(null);
  const [size, setSize] = useState({ w: 760, h: 330 });
  const [hover, setHover] = useState(null);

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setSize({ w: Math.max(270, e.contentRect.width), h: Math.max(240, e.contentRect.height) }));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);

  const { w, h } = size;
  const narrow = w < 520;
  const P = cum(plan);
  const A = cum(act);
  const left = 14, right = 26, top = 52, bottom = 34;
  const max = Math.max(0.0001, P[11], hasAct ? A[m - 1] : 0);
  const x = (i) => left + (i / 12) * (w - left - right);
  const y = (v) => h - bottom - (v / max) * (h - top - bottom);
  const pts = (a) => [[x(0), y(0)], ...a.map((v, i) => [x(i + 1), y(v)])];
  const area = (a) => `${smoothPath(pts(a))}L${x(a.length)},${y(0)}L${x(0)},${y(0)}Z`;
  const colW = (w - left - right) / 12;
  const main = hasAct ? A.slice(0, m) : P;
  const now = hasAct ? A[m - 1] : P[m - 1];
  // Nhãn tháng đang xem: lật sang trái khi gần mép phải.
  const flip = m > 6;
  // Đặt nhãn cao hơn đoạn đường phía sau để không đè lên đường.
  const tagY = flip ? y(Math.max(now, P[m - 1])) - 22 : y(Math.max(now, P[Math.min(11, m + (narrow ? 5 : 3))])) - 26;

  return (
    <div className="goal__plot" ref={ref}>
      <svg width={w} height={h} role="img" aria-label={`Kế hoạch lũy kế đến T${m}: ${fmt(P[m - 1])}, cả năm ${fmt(P[11])}${hasAct ? `, thực hiện lũy kế ${fmt(A[m - 1])}` : ""}`}>
        <defs>
          <linearGradient id="curve-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--accent)" stopOpacity="0.28" />
            <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area(P)} fill={hasAct ? "var(--surface-soft)" : "url(#curve-fill)"} />
        {hasAct && <path d={area(main)} fill="url(#curve-fill)" />}
        {hasAct && <path d={smoothPath(pts(P))} fill="none" stroke="var(--data-soft)" strokeWidth={3} strokeLinecap="round" strokeDasharray="1 9" />}
        <path d={smoothPath(pts(main))} fill="none" stroke="var(--accent)" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />

        {MONTH_IDX.map((i) => (
          <text key={i} x={x(i + 1)} y={h - 8} fontSize={12.5} textAnchor="middle" fontWeight={i === m - 1 ? 600 : 400} fill={i === m - 1 ? "var(--text)" : "var(--text-faint)"}>
            {narrow && i % 2 === 0 && i !== m - 1 ? "" : `T${i + 1}`}
          </text>
        ))}

        <circle cx={x(12)} cy={y(P[11])} r={6} fill="var(--card-bg)" stroke="var(--accent)" strokeWidth={4} />
        <text x={x(12)} y={y(P[11]) - 20} fontSize={14} textAnchor="end" fontWeight={500} fill="var(--text)">
          Cả năm {fmt(P[11])}
        </text>

        {m < 12 && (
          <>
            {!flip && <line x1={x(m)} x2={x(m)} y1={y(now) - 13} y2={tagY + 8} stroke="var(--field-line)" strokeWidth={2} strokeLinecap="round" />}
            <circle cx={x(m)} cy={y(now)} r={8} fill="var(--accent)" stroke="var(--card-bg)" strokeWidth={4} />
            <text x={x(m) + (flip ? -16 : 0)} y={tagY} fontSize={13.5} textAnchor={flip ? "end" : "start"} fontWeight={500} fill="var(--text-dim)">
              {hasAct ? "Thực hiện" : "Kế hoạch"} đến T{m}: {fmt(now)}
            </text>
          </>
        )}

        {hover != null && (
          <g pointerEvents="none">
            <line x1={x(hover + 1)} x2={x(hover + 1)} y1={y(P[hover])} y2={y(0)} stroke="var(--accent)" strokeWidth={2} strokeDasharray="2 6" strokeLinecap="round" />
            <circle cx={x(hover + 1)} cy={y(P[hover])} r={7} fill="var(--card-bg)" stroke={hasAct ? "var(--data-soft)" : "var(--accent)"} strokeWidth={4} />
            {hasAct && hover < m && <circle cx={x(hover + 1)} cy={y(A[hover])} r={7} fill="var(--card-bg)" stroke="var(--accent)" strokeWidth={4} />}
          </g>
        )}
        {MONTH_IDX.map((i) => (
          <rect key={i} x={x(i + 1) - colW / 2} y={0} width={colW} height={h} fill="transparent" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
            {...tip({
              t: `Tháng ${i + 1}/2027`,
              rows: [
                ["Kế hoạch tháng", fmt(plan[i])],
                ["Kế hoạch lũy kế", fmt(P[i])],
                !hasAct && ["Đã đi được", `${Math.round((P[i] / P[11]) * 100) || 0}% cả năm`],
                hasAct && i < m && act[i] != null && ["Thực hiện tháng", fmt(act[i])],
                hasAct && i < m && ["Thực hiện lũy kế", fmt(A[i]), A[i] >= P[i] * 0.95 ? "good" : A[i] >= P[i] * 0.8 ? "warn" : "bad"],
              ],
            })}
          />
        ))}
      </svg>
    </div>
  );
}

const MONTH_IDX = Array.from({ length: 12 }, (_, i) => i);
