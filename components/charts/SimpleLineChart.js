"use client";

import { fromPoints } from "@/components/charts/smoothPath";
import { useState } from "react";
import { vnInt } from "@/lib/format";
import ChartTooltip from "./ChartTooltip";
import useChartWidth from "./useChartWidth";

// Single-series line chart with area fill and value labels — used for the
// OTA "Booking Count" trend.
export default function SimpleLineChart({ labels, values, color = "var(--red)" }) {
  const [ref, cW] = useChartWidth(700, 440);
  const cH = 260, pL = 36, pR = 20, pT = 36, pB = 36;
  const iW = cW - pL - pR, iH = cH - pT - pB;
  const maxV = Math.max(...values, 1) * 1.2;
  const n = labels.length;
  const step = n > 1 ? iW / (n - 1) : 0;
  const x = (i) => pL + step * i;
  const y = (v) => pT + iH - (v / maxV) * iH;
  const linePts = values.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  const [hover, setHover] = useState(null);

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <svg viewBox={`0 0 ${cW} ${cH}`} width="100%" style={{ display: "block" }}>
        <line x1={pL} x2={cW - pR} y1={pT + iH} y2={pT + iH} stroke="var(--border)" strokeWidth={1} />
        <path d={`${fromPoints(linePts)}L${x(n - 1)},${pT + iH}L${x(0)},${pT + iH}Z`} fill={color} opacity={0.12} />
        <path fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" d={fromPoints(linePts)} />
        {values.map((v, i) => (
          <circle key={i} cx={x(i)} cy={y(v)} r={hover === i ? 5.5 : 4} fill={color} stroke="var(--card-bg)" strokeWidth={1.3} style={{ transition: "r 0.15s" }} />
        ))}
        {values.map((v, i) => (
          <text key={"l" + i} x={x(i)} y={y(v) - 12} fontSize={12} fontWeight={600} fill={color} textAnchor="middle" className="mono">
            {vnInt(v)}
          </text>
        ))}
        {labels.map((l, i) => (
          <text key={"x" + i} x={x(i)} y={cH - 12} fontSize={11.5} fill="var(--text-dim)" textAnchor="middle" fontWeight={500}>
            {l}
          </text>
        ))}
        {values.map((v, i) => (
          <rect
            key={"h" + i}
            x={x(i) - step / 2}
            y={pT}
            width={step || iW}
            height={iH}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            style={{ cursor: "pointer" }}
          />
        ))}
      </svg>
      {hover != null && (
        <ChartTooltip x={(x(hover) / cW) * 100} y={(y(values[hover]) / cH) * 100}>
          <div style={{ fontWeight: 600, color: "var(--text-dim)", fontSize: 12 }}>{labels[hover]}</div>
          <div style={{ color, fontWeight: 600 }}>{vnInt(values[hover])}</div>
        </ChartTooltip>
      )}
    </div>
  );
}
