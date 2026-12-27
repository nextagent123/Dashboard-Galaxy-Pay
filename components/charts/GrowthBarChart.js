"use client";

import { useState, useMemo } from "react";
import ChartTooltip from "./ChartTooltip";
import useChartWidth from "./useChartWidth";

function polyFit(ys, degree) {
  const n = ys.length;
  const xs = ys.map((_, i) => i);
  const size = degree + 1;
  const m = Array.from({ length: size }, () => new Array(size + 1).fill(0));
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      for (let k = 0; k < n; k++) m[r][c] += Math.pow(xs[k], r + c);
    }
    for (let k = 0; k < n; k++) m[r][size] += ys[k] * Math.pow(xs[k], r);
  }
  for (let col = 0; col < size; col++) {
    let pivot = col;
    for (let row = col + 1; row < size; row++) if (Math.abs(m[row][col]) > Math.abs(m[pivot][col])) pivot = row;
    [m[col], m[pivot]] = [m[pivot], m[col]];
    for (let row = col + 1; row < size; row++) {
      const f = m[row][col] / m[col][col];
      for (let j = col; j <= size; j++) m[row][j] -= f * m[col][j];
    }
  }
  const coeffs = new Array(size);
  for (let i = size - 1; i >= 0; i--) {
    coeffs[i] = m[i][size];
    for (let j = i + 1; j < size; j++) coeffs[i] -= m[i][j] * coeffs[j];
    coeffs[i] /= m[i][i];
  }
  return (x) => coeffs.reduce((sum, c, p) => sum + c * Math.pow(x, p), 0);
}

// Viền nền quanh chữ để đường xu hướng không cắt qua số.
const HALO = { stroke: "var(--card-bg)", strokeWidth: 4, paintOrder: "stroke" };

export default function GrowthBarChart({ title, unit, years, h1, fullYear, forecastYear, heightPx = 260 }) {
  const [hover, setHover] = useState(null);

  const max = useMemo(() => Math.max(...fullYear, ...h1), [h1, fullYear]);
  const poly = useMemo(() => polyFit(fullYear, 2), [fullYear]);
  const suffix = unit === "Triệu đồng" ? "m" : "b";

  const [ref, svgW] = useChartWidth(520, 420);
  const svgH = heightPx;
  const padL = 65;
  const padR = 20;
  const padT = 30;
  const padB = 40;
  const chartW = svgW - padL - padR;
  const chartH = svgH - padT - padB;
  const ceiling = max * 1.18;

  const groupW = chartW / years.length;
  const barW = groupW * 0.16;
  const barGap = groupW * 0.2;

  const toH = (v) => (v / ceiling) * chartH;
  const toY = (v) => padT + chartH - toH(v);

  const gridLines = 5;
  const gridStep = ceiling / gridLines;

  const trendPoints = years.map((_, i) => {
    const x = padL + i * groupW + groupW / 2;
    const y = toY(poly(i));
    return `${x},${y}`;
  }).join(" ");

  const fmt = (v) => v >= 1000 ? v.toLocaleString("vi-VN") : String(v);

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-strong)", marginBottom: 6 }}>{title} ({unit})</div>
      <svg viewBox={`0 0 ${svgW} ${svgH}`} width="100%">
        {Array.from({ length: gridLines + 1 }, (_, i) => {
          const val = Math.round(gridStep * i);
          const y = toY(val);
          return (
            <g key={i}>
              <line x1={padL} x2={svgW - padR} y1={y} y2={y} stroke="var(--border-soft)" strokeWidth="1" />
              <text x={padL - 8} y={y + 4} textAnchor="end" fill="var(--text-faint)" fontSize="11">{fmt(val)}</text>
            </g>
          );
        })}

        <polyline points={trendPoints} fill="none" stroke="var(--chart-amber)" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 8" />
        {years.map((yr, i) => {
          const cx = padL + i * groupW + groupW / 2;
          const h1Val = h1[i];
          const fyVal = fullYear[i];
          const isForecast = yr === forecastYear;
          const isHovered = hover === i;
          // Hai nhãn gần như ngang nhau thì đẩy nhãn cả năm lên một dòng.
          const lift = h1Val > 0 && Math.abs(toY(h1Val) - toY(fyVal)) < 16 ? 16 : 0;

          return (
            <g key={yr} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} style={{ cursor: "pointer" }}>
              {h1Val > 0 && (
                <>
                  <rect
                    x={cx - barW - barGap / 2}
                    y={toY(h1Val)}
                    width={barW}
                    height={toH(h1Val)}
                    rx={Math.min(barW, toH(h1Val)) / 2}
                    fill="var(--data-soft)"
                  />
                  <text x={cx - barW / 2 - barGap / 2} y={toY(h1Val) - 6} {...HALO} textAnchor="middle" fill="var(--text-dim)" fontSize="11" fontWeight="500">
                    {fmt(h1Val)} {suffix}
                  </text>
                </>
              )}

              <rect
                x={cx + barGap / 2}
                y={toY(fyVal)}
                width={barW}
                height={toH(fyVal)}
                rx={Math.min(barW, toH(fyVal)) / 2}
                fill="var(--accent)" opacity={isForecast ? 0.55 : 1}
                style={isHovered ? { filter: "brightness(1.2)" } : undefined}
              />
              <text x={cx + barW / 2 + barGap / 2} y={toY(fyVal) - 6 - lift} {...HALO} textAnchor="middle" fill={isForecast ? "var(--accent)" : "var(--text)"} fontSize="11" fontWeight="600">
                {fmt(fyVal)} {suffix}
              </text>

              <text x={cx} y={svgH - 8} textAnchor="middle" fill="var(--text-dim)" fontSize="12" fontWeight="500">{yr}</text>
            </g>
          );
        })}

      </svg>

      <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 8, fontSize: 12, color: "var(--text-dim)" }}>
        <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
          <span style={{ width: 14, height: 10, borderRadius: 2, background: "color-mix(in srgb, var(--accent) 32%, transparent)", display: "inline-block" }} /> H1
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
          <span style={{ width: 14, height: 10, borderRadius: 2, background: "var(--accent)", display: "inline-block" }} /> Full year
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
          <span style={{ width: 20, height: 0, borderTop: "3px dotted var(--chart-amber)", display: "inline-block" }} /> Poly. (Full year)
        </span>
      </div>

      {hover != null && (
        <ChartTooltip x={((hover + 0.5) / years.length) * 100} y={0}>
          <div style={{ fontWeight: 600, color: "var(--text-dim)", fontSize: 12 }}>{years[hover]}</div>
          <div style={{ color: "var(--text-dim)" }}>H1: <b>{fmt(h1[hover])} {suffix}</b></div>
          <div style={{ color: "var(--accent-light)" }}>Full Year: <b>{fmt(fullYear[hover])} {suffix}</b>{years[hover] === forecastYear ? " (F)" : ""}</div>
        </ChartTooltip>
      )}
    </div>
  );
}
