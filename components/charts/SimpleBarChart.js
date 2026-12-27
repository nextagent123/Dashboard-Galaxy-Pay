"use client";

import { fillOf, peakIndex, softOf } from "@/components/charts/chartColors";

import { useState } from "react";
import ChartTooltip from "./ChartTooltip";
import useChartWidth from "./useChartWidth";

// Single-series bar chart with value labels — used for the OTA "Revenue Report" trend.
export default function SimpleBarChart({ labels, values, color = "var(--red)", formatValue }) {
  const [ref, cW] = useChartWidth(700, 440);
  const cH = 260, pL = 40, pR = 20, pT = 36, pB = 36;
  const iW = cW - pL - pR, iH = cH - pT - pB;
  const maxV = Math.max(...values, 1) * 1.2;
  const n = labels.length;
  const step = iW / n;
  const barW = Math.min(step * 0.4, 18);
  const y = (v) => pT + iH - (v / maxV) * iH;
  const fmt = formatValue || ((v) => v.toLocaleString("vi-VN"));
  const [hover, setHover] = useState(null);

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <svg viewBox={`0 0 ${cW} ${cH}`} width="100%" style={{ display: "block" }}>
        <line x1={pL} x2={cW - pR} y1={pT + iH} y2={pT + iH} stroke="var(--border)" strokeWidth={1} />
        {values.map((v, i) => {
          const bx = pL + step * i + (step - barW) / 2;
          const by = y(v);
          const isHover = hover === i;
          return (
            <g key={i}>
              <rect
                x={bx - 3}
                y={pT}
                width={barW + 6}
                height={iH}
                fill="transparent"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                style={{ cursor: "pointer" }}
              />
              <rect x={bx} y={by} width={barW} height={pT + iH - by} fill={i === peakIndex(values) ? fillOf(color) : softOf(color)} opacity={isHover ? 0.85 : 1} rx={Math.min(barW, pT + iH - by) / 2} style={{ transition: "opacity 0.15s", pointerEvents: "none" }} />
              <text x={bx + barW / 2} y={by - 10} fontSize={11.5} fontWeight={500} fill="var(--text-dim)" textAnchor="middle" className="mono" style={{ pointerEvents: "none" }}>
                {fmt(v)}
              </text>
            </g>
          );
        })}
        {labels.map((l, i) => (
          <text key={"x" + i} x={pL + step * i + step / 2} y={cH - 12} fontSize={11.5} fill="var(--text-dim)" textAnchor="middle" fontWeight={500}>
            {l}
          </text>
        ))}
      </svg>
      {hover != null && (
        <ChartTooltip x={((pL + step * hover + step / 2) / cW) * 100} y={(y(values[hover]) / cH) * 100}>
          <div style={{ fontWeight: 600, color: "var(--text-dim)", fontSize: 12 }}>{labels[hover]}</div>
          <div style={{ color, fontWeight: 600 }}>{fmt(values[hover])}</div>
        </ChartTooltip>
      )}
    </div>
  );
}
