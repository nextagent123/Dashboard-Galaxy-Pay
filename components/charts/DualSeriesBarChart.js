"use client";

import { fillOf } from "@/components/charts/chartColors";

import { useState } from "react";
import ChartTooltip from "./ChartTooltip";
import useChartWidth from "./useChartWidth";

// Grouped bar chart comparing 2 series per month (e.g. KHCN vs KHDN revenue).
export default function DualSeriesBarChart({ data, seriesA, seriesB, colorA, colorB, formatValue }) {
  const [ref, cW] = useChartWidth(760, 440);
  const cH = 280, pL = 44, pR = 20, pT = 30, pB = 40;
  const iW = cW - pL - pR, iH = cH - pT - pB;
  const n = data.length;
  const groupW = iW / Math.max(n, 1);
  const barW = Math.min(14, groupW * 0.24);
  const barGap = 7;
  const maxV = Math.max(...data.map((d) => Math.max(d[seriesA], d[seriesB])), 1) * 1.15;
  const y = (v) => pT + iH - (v / maxV) * iH;
  const fmt = formatValue || ((v) => v.toLocaleString("vi-VN"));
  const [hover, setHover] = useState(null);

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <svg viewBox={`0 0 ${cW} ${cH}`} width="100%" style={{ display: "block" }}>
        <line x1={pL} x2={cW - pR} y1={pT + iH} y2={pT + iH} stroke="var(--border)" strokeWidth={1} />
        {data.map((d, i) => {
          const gx = pL + i * groupW + (groupW - (barW * 2 + barGap)) / 2;
          const ay = y(d[seriesA]);
          const by = y(d[seriesB]);
          const keyA = `${i}-a`;
          const keyB = `${i}-b`;
          return (
            <g key={i}>
              <rect x={gx} y={ay} width={barW} height={Math.max(pT + iH - ay, 1)} fill={fillOf(colorA)} rx={Math.min(barW, pT + iH - ay) / 2} opacity={hover === keyA ? 0.8 : 1} style={{ transition: "opacity 0.15s" }} />
              <rect x={gx + barW + barGap} y={by} width={barW} height={Math.max(pT + iH - by, 1)} fill={fillOf(colorB)} rx={Math.min(barW, pT + iH - by) / 2} opacity={hover === keyB ? 0.8 : 1} style={{ transition: "opacity 0.15s" }} />
              <rect x={gx - 2} y={pT} width={barW + 4} height={iH} fill="transparent" onMouseEnter={() => setHover(keyA)} onMouseLeave={() => setHover(null)} style={{ cursor: "pointer" }} />
              <rect x={gx + barW + barGap - 2} y={pT} width={barW + 4} height={iH} fill="transparent" onMouseEnter={() => setHover(keyB)} onMouseLeave={() => setHover(null)} style={{ cursor: "pointer" }} />
              <text x={pL + i * groupW + groupW / 2} y={cH - 14} fontSize={11.5} fill="var(--text-dim)" textAnchor="middle" fontWeight={500}>
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
      {hover != null &&
        (() => {
          const [iStr, which] = hover.split("-");
          const i = parseInt(iStr, 10);
          const d = data[i];
          const isA = which === "a";
          const gx = pL + i * groupW + (groupW - (barW * 2 + barGap)) / 2;
          const bx = isA ? gx : gx + barW + barGap;
          const val = isA ? d[seriesA] : d[seriesB];
          const color = isA ? colorA : colorB;
          return (
            <ChartTooltip x={((bx + barW / 2) / cW) * 100} y={(y(val) / cH) * 100}>
              <div style={{ fontWeight: 600, color: "var(--text-dim)", fontSize: 12 }}>{d.label}</div>
              <div style={{ color, fontWeight: 600 }}>{fmt(val)}</div>
            </ChartTooltip>
          );
        })()}
    </div>
  );
}
