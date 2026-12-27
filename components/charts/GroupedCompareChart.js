"use client";

import { fillOf } from "@/components/charts/chartColors";

import { useState } from "react";
import ChartTooltip from "./ChartTooltip";
import useChartWidth from "./useChartWidth";

// Grouped bar chart comparing % KPI achievement across people (3 bars/person),
// with a dashed 100% "Đạt KPI" reference line.
export default function GroupedCompareChart({ people }) {
  const [ref, cW] = useChartWidth(900, 520);
  const cH = 320, pL = 44, pR = 24, pT = 40, pB = 62;
  const iW = cW - pL - pR, iH = cH - pT - pB;
  const groupW = iW / people.length;
  const barGap = Math.min(40, (groupW - 60) / 3);
  const barW = Math.min(18, Math.max(12, (groupW - 24 - 2 * barGap) / 3));
  const groupInnerW = 3 * barW + 2 * barGap;
  const yMax = 120;
  const yBar = (v) => pT + iH - (Math.min(v, yMax) / yMax) * iH;
  const [hover, setHover] = useState(null);

  return (
    <div className="table-wrap">
    <div ref={ref} style={{ position: "relative", minWidth: 600 }}>
      <svg viewBox={`0 0 ${cW} ${cH}`} width="100%" style={{ display: "block" }}>
        <line x1={pL} x2={cW - pR} y1={pT + iH} y2={pT + iH} stroke="var(--border)" strokeWidth={1} />
        {[0, 50, 100].map((g) => (
          <g key={g}>
            <line x1={pL} x2={cW - pR} y1={yBar(g)} y2={yBar(g)} stroke={g === 100 ? "var(--red)" : "var(--border)"} strokeWidth={g === 100 ? 1.4 : 1} strokeDasharray={g === 100 ? "6,4" : "3,4"} opacity={g === 100 ? 0.85 : 0.5} />
            <text x={pL - 8} y={yBar(g) + 4} fontSize={11} fill="var(--text-dim)" textAnchor="end">{g}%</text>
            {g === 100 && <text x={cW - pR - 4} y={yBar(g) - 6} fontSize={10.5} fill="var(--red)" textAnchor="end" fontWeight={600}>Đạt KPI</text>}
          </g>
        ))}
        {people.map((person, gi) => {
          const gx = pL + gi * groupW + (groupW - groupInnerW) / 2;
          return (
            <g key={gi}>
              {person.metricRows.map((m, mi) => {
                const bx = gx + mi * (barW + barGap);
                const val = m.pct == null ? 0 : m.pct;
                const by = yBar(val);
                const bh = pT + iH - by;
                const isEmpty = m.pct == null;
                const key = `${gi}-${mi}`;
                const isHover = hover === key;
                return (
                  <g key={mi}>
                    {isEmpty ? (
                      <rect x={bx} y={pT + iH - 8} width={barW} height={8} fill="none" stroke={m.color} strokeWidth={1.2} strokeDasharray="3,3" opacity={0.4} rx={3} />
                    ) : (
                      <rect x={bx} y={by} width={barW} height={Math.max(bh, 2)} fill={fillOf(m.color)} rx={barW / 2} opacity={isHover ? 0.8 : 1} style={{ transition: "opacity 0.15s" }} />
                    )}
                    {!isEmpty && <text x={bx + barW / 2} y={by - 8} fontSize={12} fill={m.color} fontWeight={600} textAnchor="middle" className="mono">{m.pctStr}</text>}
                    {isEmpty && <text x={bx + barW / 2} y={pT + iH - 14} fontSize={11} fill="var(--text-faintest)" textAnchor="middle">—</text>}
                    <text x={bx + barW / 2} y={pT + iH + 14} fontSize={9.5} fill={m.color} textAnchor="middle" fontWeight={500}>{m.label}</text>
                    {!isEmpty && (
                      <rect
                        x={bx}
                        y={pT}
                        width={barW}
                        height={iH}
                        fill="transparent"
                        onMouseEnter={() => setHover(key)}
                        onMouseLeave={() => setHover(null)}
                        style={{ cursor: "pointer" }}
                      />
                    )}
                  </g>
                );
              })}
              <text x={pL + gi * groupW + groupW / 2} y={cH - 24} fontSize={12.5} fill="var(--text-strong)" textAnchor="middle" fontWeight={600}>{person.name}</text>
              <text x={pL + gi * groupW + groupW / 2} y={cH - 10} fontSize={10.5} fill="var(--text-dim)" textAnchor="middle">{person.role}</text>
            </g>
          );
        })}
      </svg>
      {hover != null && (() => {
        const [gi, mi] = hover.split("-").map(Number);
        const person = people[gi];
        const m = person.metricRows[mi];
        const gx = pL + gi * groupW + (groupW - groupInnerW) / 2;
        const bx = gx + mi * (barW + barGap);
        const by = yBar(m.pct == null ? 0 : m.pct);
        return (
          <ChartTooltip x={((bx + barW / 2) / cW) * 100} y={(by / cH) * 100}>
            <div style={{ fontWeight: 600, color: "var(--text-dim)", fontSize: 12 }}>{person.name} · {m.label}</div>
            <div style={{ color: m.color, fontWeight: 600 }}>{m.pctStr} hoàn thành KPI</div>
          </ChartTooltip>
        );
      })()}
    </div>
    </div>
  );
}
