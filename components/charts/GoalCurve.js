"use client";

import { useEffect, useRef, useState } from "react";
import { vn, vnTy } from "@/lib/format";
import ChartTooltip from "./ChartTooltip";
import smoothPath from "./smoothPath";

// Đường về đích: thực đạt lũy kế so với kế hoạch lũy kế 12 tháng.
export default function GoalCurve({ actual, plan }) {
  const ref = useRef(null);
  const [size, setSize] = useState({ w: 760, h: 340 });
  const [hover, setHover] = useState(null);

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setSize({ w: Math.max(280, e.contentRect.width), h: Math.max(240, e.contentRect.height) }));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);

  const { w, h } = size;
  const narrow = w < 520;
  const left = 14, right = narrow ? 18 : 26, top = 46, bottom = 34;
  const max = Math.max(plan[11], actual[actual.length - 1]);
  const x = (i) => left + (i / 12) * (w - left - right);
  const y = (v) => h - bottom - (v / max) * (h - top - bottom);
  // Điểm 0 là đầu năm, tháng i nằm ở vị trí i.
  const pts = (a) => [[x(0), y(0)], ...a.map((v, i) => [x(i + 1), y(v)])];
  const act = pts(actual);
  const n = actual.length;
  const now = act[n];
  const line = smoothPath(act);
  const gap = plan[n - 1] - actual[n - 1];
  const planNowY = y(plan[n - 1]);
  const colW = (w - left - right) / 12;

  return (
    <div className="goal__plot" ref={ref}>
      <svg width={w} height={h} role="img" aria-label={`Lũy kế thực đạt ${vnTy(actual[n - 1])} tỷ, kế hoạch cùng kỳ ${vnTy(plan[n - 1])} tỷ, mục tiêu năm ${vnTy(plan[11])} tỷ`}>
        <defs>
          <linearGradient id="curve-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--accent)" stopOpacity="0.28" />
            <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`${smoothPath(pts(plan))}L${x(12)},${y(0)}L${x(0)},${y(0)}Z`} fill="var(--surface-soft)" />
        <path d={`${line}L${now[0]},${y(0)}L${x(0)},${y(0)}Z`} fill="url(#curve-fill)" />
        <path d={smoothPath(pts(plan))} fill="none" stroke="var(--data-soft)" strokeWidth={3} strokeLinecap="round" strokeDasharray="1 9" />
        <path d={line} fill="none" stroke="var(--accent)" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />

        {plan.map((_, i) => (
          <text key={i} x={x(i + 1)} y={h - 8} fontSize={12.5} textAnchor="middle" fontWeight={i === n - 1 ? 600 : 400} fill={i === n - 1 ? "var(--text)" : "var(--text-faint)"}>
            {narrow && i % 2 === 0 && i !== n - 1 ? "" : `T${i + 1}`}
          </text>
        ))}

        <circle cx={x(12)} cy={y(plan[11])} r={6} fill="var(--card-bg)" stroke="var(--accent-2)" strokeWidth={4} />
        <text x={x(12)} y={y(plan[11]) - 18} fontSize={13.5} textAnchor="end" fontWeight={500} fill="var(--text-dim)">
          Đích năm {vnTy(plan[11])} tỷ
        </text>

        {Math.abs(gap) > 0 && (
          <line x1={now[0]} x2={now[0]} y1={now[1] - 12} y2={planNowY + (gap > 0 ? 6 : -6)} stroke="var(--amber)" strokeWidth={3} strokeLinecap="round" />
        )}
        <circle cx={now[0]} cy={now[1]} r={8} fill="var(--accent)" stroke="var(--card-bg)" strokeWidth={4} />
        <text x={now[0] - 16} y={planNowY - 26} fontSize={14} textAnchor="end" fontWeight={500} fill={gap > 0 ? "var(--amber)" : "var(--green)"}>
          {gap > 0 ? "Còn thiếu" : "Vượt"} {vnTy(Math.abs(gap))} tỷ so với kế hoạch T{n}
        </text>

        {hover != null && <circle cx={x(hover + 1)} cy={y(hover < n ? actual[hover] : plan[hover])} r={6} fill="var(--card-bg)" stroke="var(--accent)" strokeWidth={3} />}
        {plan.map((_, i) => (
          <rect key={i} x={x(i + 1) - colW / 2} y={0} width={colW} height={h} fill="transparent" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} />
        ))}
      </svg>
      {hover != null && (
        <ChartTooltip x={(x(hover + 1) / w) * 100} y={(y(plan[hover]) / h) * 100}>
          <div style={{ fontWeight: 600, fontSize: 13 }}>Lũy kế đến T{hover + 1}</div>
          {hover < n && <div>Thực đạt: <b>{vnTy(actual[hover])} tỷ</b></div>}
          <div>Kế hoạch: <b>{vnTy(plan[hover])} tỷ</b></div>
          {hover < n && <div>Đạt {vn((actual[hover] / plan[hover]) * 100, 1)}% kế hoạch</div>}
        </ChartTooltip>
      )}
    </div>
  );
}
