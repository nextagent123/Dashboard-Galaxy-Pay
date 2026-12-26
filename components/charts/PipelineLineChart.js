"use client";

import { fromPoints } from "@/components/charts/smoothPath";
import { useState } from "react";
import { vnTy } from "@/lib/format";
import ChartTooltip from "./ChartTooltip";
import useChartWidth from "./useChartWidth";

// Runrate progression line: prevYear anchor + cumulative YTD monthly points,
// against a dashed Target reference line (with a Gap bracket when short).
export default function PipelineLineChart({ monthlyTargets, prevYear, runrate, target, unit, color }) {
  const [ref, chartW] = useChartWidth(440, 320);
  const chartH = 190, padX = 10, padY = 34;
  const monthly = [{ x: 0, v: prevYear * 0.42, label: "2025" }];
  let cum = 0;
  monthlyTargets.forEach((v, i) => {
    cum += v;
    monthly.push({ x: monthly.length, v: cum, label: `T${i + 1}` });
  });
  const maxV = target;
  const xScale = (i) => padX + (i / (monthly.length - 1)) * (chartW - 2 * padX);
  const yScale = (v) => chartH - padY - (Math.min(v, maxV) / maxV) * (chartH - 2 * padY);
  const pts = monthly.map((p, i) => `${xScale(i).toFixed(1)},${yScale(p.v).toFixed(1)}`).join(" ");
  const targetY = yScale(target);
  const runrateY = yScale(runrate);
  const lastX = xScale(monthly.length - 1);
  const lastY = yScale(monthly[monthly.length - 1].v);
  const gap = target - runrate;
  const [hover, setHover] = useState(null);

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <svg viewBox={`0 0 ${chartW} 215`} width="100%" style={{ overflow: "visible", display: "block" }}>
        <line x1={padX} x2={chartW - padX - 8} y1={targetY} y2={targetY} stroke={color} strokeWidth={1.6} strokeDasharray="7,5" opacity={0.9} />
        <text x={chartW - padX - 12} y={targetY - 8} fontSize={13} fill={color} textAnchor="end" fontWeight={600}>
          Mục tiêu 2026: {vnTy(target)} {unit}
        </text>
        {gap > 0 && (
          <g>
            <line x1={chartW - padX - 6} x2={chartW - padX - 6} y1={targetY} y2={runrateY} stroke={color} strokeWidth={1.4} />
            <polygon points={`${chartW - padX - 10},${targetY + 3} ${chartW - padX - 2},${targetY + 3} ${chartW - padX - 6},${targetY - 3}`} fill={color} />
            <polygon points={`${chartW - padX - 10},${runrateY - 3} ${chartW - padX - 2},${runrateY - 3} ${chartW - padX - 6},${runrateY + 3}`} fill={color} />
            <text x={chartW - padX - 14} y={(targetY + runrateY) / 2 + 4} fontSize={12.5} fill="var(--text-dim)" textAnchor="end" fontWeight={500}>
              Còn thiếu {vnTy(Math.abs(gap))} {unit}
            </text>
          </g>
        )}
        <path fill="none" stroke={color} strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round" d={fromPoints(pts)} />
        {monthly.map((p, i) => (
          <circle key={i} cx={xScale(i)} cy={yScale(p.v)} r={hover === i ? 6 : i === monthly.length - 1 ? 4.5 : 0} fill={color} stroke="var(--card-bg)" strokeWidth={1.5} style={{ transition: "r 0.15s" }} />
        ))}
        {monthly.map((p, i) => (
          <rect
            key={"h" + i}
            x={xScale(i) - (chartW - 2 * padX) / (monthly.length - 1) / 2}
            y={0}
            width={(chartW - 2 * padX) / (monthly.length - 1)}
            height={chartH}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            style={{ cursor: "pointer" }}
          />
        ))}
        <text x={padX} y={chartH - 6} fontSize={13} fill="var(--text-strong)" fontWeight={500}>
          <tspan>Runrate hiện tại: </tspan>
          <tspan fill={color} fontWeight={600}>{vnTy(runrate)} {unit}</tspan>
        </text>
        <text x={padX} y={chartH + 12} fontSize={12} fill="var(--text-dim)">
          (so với {vnTy(prevYear)} {unit} năm 2025)
        </text>
      </svg>
      {hover != null && (
        <ChartTooltip x={(xScale(hover) / chartW) * 100} y={(yScale(monthly[hover].v) / 215) * 100}>
          <div style={{ fontWeight: 600, color: "var(--text-dim)", fontSize: 12 }}>{monthly[hover].label}</div>
          <div style={{ color, fontWeight: 600 }}>{vnTy(monthly[hover].v)} {unit}</div>
        </ChartTooltip>
      )}
    </div>
  );
}
