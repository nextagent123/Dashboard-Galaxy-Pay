"use client";

import { softOf } from "@/components/charts/chartColors";

import { fromPoints } from "@/components/charts/smoothPath";
import { useState } from "react";
import { vn, vnInt, vnTy } from "@/lib/format";
import ChartTooltip from "./ChartTooltip";
import useChartWidth from "./useChartWidth";

// Bar (GTGD, tỷ VND) + line (SLGD) combo chart used on the product report page.
// `header` toggles the taller "main" variant (title + legend baked into the SVG);
// the monthly-overview variant omits it and is a bit shorter.
export default function ComboBarLineChart({ labels, gtgd, slgd, accent, header = false }) {
  const [ref, cW] = useChartWidth(900, 560);
  const cH = header ? 320 : 260;
  const pL = header ? 56 : 46;
  const pR = header ? 36 : 24;
  const pT = header ? 52 : 30;
  const pB = header ? 44 : 34;
  const iW = cW - pL - pR;
  const iH = cH - pT - pB;
  const barMaxRaw = Math.max(...gtgd, 0.01);
  const lineMaxRaw = Math.max(...slgd, 1);
  const barMax = barMaxRaw * 1.35;
  const lineMax = lineMaxRaw * (header ? 1.2 : 1.2);
  const n = labels.length;
  const step = iW / Math.max(n, 1);
  const barW = Math.min(step * (header ? 0.55 : 0.6), 34);
  const barX = (i) => pL + step * i + (step - barW) / 2;
  const barY = (v) => pT + iH - (v / barMax) * iH;
  const lineX = (i) => pL + step * i + step / 2;
  const lineY = (v) => pT + iH * 0.15 + (1 - v / lineMax) * iH * (header ? 0.55 : 0.55);
  const fontScale = header ? 1 : 0.93;
  const [hover, setHover] = useState(null);

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <svg viewBox={`0 0 ${cW} ${cH}`} width="100%" style={{ display: "block" }}>
        {header && (
          <>
            {cW >= 720 && <text x={pL} y={26} fontSize={13} fontWeight={500} fill="var(--text-dim)">
              Theo kỳ: GTGD tỷ VND (cột) và số giao dịch (đường)
            </text>}
            <rect x={cW - pR - 200} y={16} width={12} height={12} fill={softOf(accent)} rx={4} />
            <text x={cW - pR - 183} y={26} fontSize={12} fill="var(--text)">GTGD (tỷ)</text>
            <line x1={cW - pR - 98} x2={cW - pR - 78} y1={22} y2={22} stroke="var(--chart-amber)" strokeWidth={3} />
            <circle cx={cW - pR - 88} cy={22} r={4} fill="var(--chart-amber)" />
            <text x={cW - pR - 72} y={26} fontSize={12} fill="var(--text)">SLGD</text>
          </>
        )}
        <line x1={pL} x2={cW - pR} y1={pT + iH} y2={pT + iH} stroke="var(--border)" strokeWidth={1} />
        {gtgd.map((v, i) => {
          const bh = Math.max(1, pT + iH - barY(v));
          const labelInside = bh > (header ? 32 : 28);
          const ly = labelInside ? barY(v) + (header ? 16 : 14) : pT + iH + (header ? 14 : 13);
          const lc = labelInside ? "var(--text)" : "var(--text-dim)";
          return (
            <g key={"b" + i}>
              <rect x={barX(i)} y={barY(v)} width={barW} height={bh} fill={softOf(accent)} opacity={hover === i ? 0.8 : 1} rx={barW / 2} style={{ transition: "opacity 0.15s" }} />
              {v > 0 && (
                <text x={barX(i) + barW / 2} y={ly} fontSize={11.5 * fontScale} fontWeight={600} fill={lc} textAnchor="middle" className="mono">
                  {v >= 1 ? vn(v, 1) : (v * 1000).toFixed(0) + "tr"}
                </text>
              )}
            </g>
          );
        })}
        <path fill="none" stroke="var(--chart-amber)" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" d={fromPoints(slgd.map((v, i) => `${lineX(i)},${lineY(v)}`).join(" "))} />
        {slgd.map((v, i) => (v > 0 ? <circle key={"d" + i} cx={lineX(i)} cy={lineY(v)} r={hover === i ? (header ? 5.5 : 5) : (header ? 4 : 3.5)} fill="var(--chart-amber)" stroke="var(--card-bg)" strokeWidth={header ? 1.5 : 1.2} style={{ transition: "r 0.15s" }} /> : null))}
        {slgd.map((v, i) => (v > 0 ? (
          <text key={"l" + i} x={lineX(i)} y={lineY(v) - (header ? 11 : 9)} fontSize={11.5 * fontScale} fontWeight={600} fill="var(--amber)" textAnchor="middle" className="mono">
            {vnInt(v)}
          </text>
        ) : null))}
        {labels.map((w, i) => (
          <text key={"x" + i} x={lineX(i)} y={cH - (header ? 14 : 12)} fontSize={11.5 * fontScale} fill="var(--text-dim)" textAnchor="middle" fontWeight={500}>
            {w}
          </text>
        ))}
        {labels.map((_, i) => (
          <rect
            key={"h" + i}
            x={pL + step * i}
            y={pT}
            width={step}
            height={iH}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            style={{ cursor: "pointer" }}
          />
        ))}
      </svg>
      {hover != null && (
        <ChartTooltip x={(lineX(hover) / cW) * 100} y={(Math.min(barY(gtgd[hover]), lineY(slgd[hover])) / cH) * 100}>
          <div style={{ fontWeight: 600, color: "var(--text-dim)", fontSize: 12 }}>{labels[hover]}</div>
          <div style={{ color: accent, fontWeight: 600 }}>GTGD: {vnTy(gtgd[hover])} tỷ</div>
          <div style={{ color: "var(--amber)", fontWeight: 600 }}>SLGD: {vnInt(slgd[hover])}</div>
        </ChartTooltip>
      )}
    </div>
  );
}
