"use client";

import { fromPoints } from "@/components/charts/smoothPath";
import { useState } from "react";
import { vnInt } from "@/lib/format";
import ChartTooltip from "./ChartTooltip";
import useChartWidth from "./useChartWidth";

// Stacked GTGD bars (left axis) + total-customer line (right axis).
export default function LoaComboTrend({ months, customers }) {
  const [ref, tW] = useChartWidth(900, 560);
  const tH = 300, tPL = 48, tPR = 48, tPT = 32, tPB = 50;
  const tIW = tW - tPL - tPR, tIH = tH - tPT - tPB;
  const monthTotalsGT = months.map((_, mi) => customers.reduce((s, c) => s + c.gtgd[mi], 0));
  const monthTotalsC = months.map((_, mi) => customers.reduce((s, c) => s + c.cust[mi], 0));
  const monthMaxGT = Math.max(...monthTotalsGT) * 1.2 || 1;
  const monthMaxC = Math.max(...monthTotalsC) * 1.2 || 1;
  const stepM = tIW / months.length;
  const barMW = Math.min(stepM * 0.6, 60);
  const lineX = (mi) => tPL + mi * stepM + stepM / 2;
  const lineY = (v) => tPT + tIH - (v / monthMaxC) * tIH * 0.7;
  const linePts = monthTotalsC.map((v, mi) => (v > 0 ? `${lineX(mi)},${lineY(v)}` : null)).filter(Boolean).join(" ");
  const [hover, setHover] = useState(null);

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <svg viewBox={`0 0 ${tW} ${tH}`} width="100%" style={{ display: "block" }}>
        <line x1={tPL} x2={tW - tPR} y1={tPT + tIH} y2={tPT + tIH} stroke="var(--border)" strokeWidth={1} />
        <text x={tPL} y={20} fontSize={11} fill="var(--text-dim)">GTGD (Tỷ) — trục trái</text>
        <text x={tW - tPR} y={20} fontSize={11} fill="var(--amber)" textAnchor="end">Số KH (line) — trục phải</text>
        {months.map((m, mi) => {
          const xb = tPL + mi * stepM + (stepM - barMW) / 2;
          let stackY = tPT + tIH;
          const isEmpty = monthTotalsGT[mi] === 0;
          const isHover = hover === mi;
          const segs = customers.map((c) => {
            const v = c.gtgd[mi];
            const h = (v / monthMaxGT) * tIH;
            stackY -= h;
            return <rect key={c.name} x={xb} y={stackY} width={barMW} height={h} fill={c.color} opacity={isHover ? 1 : 0.9} style={{ transition: "opacity 0.15s" }} />;
          });
          return (
            <g key={mi}>
              {segs}
              {!isEmpty && <text x={xb + barMW / 2} y={stackY - 6} fontSize={10.5} fill="var(--text-strong)" fontWeight={600} textAnchor="middle" className="mono">{monthTotalsGT[mi].toFixed(1)}</text>}
              <text x={xb + barMW / 2} y={tH - 24} fontSize={11.5} fill={isEmpty ? "var(--text-faintest)" : "var(--text-dim)"} textAnchor="middle" fontWeight={500}>{m}</text>
              <rect
                x={tPL + mi * stepM}
                y={tPT}
                width={stepM}
                height={tIH}
                fill="transparent"
                onMouseEnter={() => setHover(mi)}
                onMouseLeave={() => setHover(null)}
                style={{ cursor: "pointer" }}
              />
            </g>
          );
        })}
        <path fill="none" stroke="var(--amber)" strokeWidth={2.4} d={fromPoints(linePts)} strokeLinejoin="round" strokeLinecap="round" />
        {monthTotalsC.map((v, mi) => (v > 0 ? <circle key={mi} cx={lineX(mi)} cy={lineY(v)} r={hover === mi ? 5 : 3.5} fill="var(--amber)" style={{ transition: "r 0.15s" }} /> : null))}
      </svg>
      {hover != null && (
        <ChartTooltip x={(lineX(hover) / tW) * 100} y={(Math.min(tPT + tIH - (monthTotalsGT[hover] / monthMaxGT) * tIH, lineY(monthTotalsC[hover])) / tH) * 100}>
          <div style={{ fontWeight: 600, color: "var(--text-dim)", fontSize: 12 }}>{months[hover]}</div>
          <div style={{ color: "var(--text)", fontWeight: 600 }}>GTGD: {monthTotalsGT[hover].toFixed(1)} tỷ</div>
          <div style={{ color: "var(--amber)", fontWeight: 600 }}>Số KH: {vnInt(monthTotalsC[hover])}</div>
          {customers.map((c) => (
            <div key={c.name} style={{ color: c.color, fontSize: 12 }}>{c.name}: {c.gtgd[hover].toFixed(1)} tỷ</div>
          ))}
        </ChartTooltip>
      )}
    </div>
  );
}
