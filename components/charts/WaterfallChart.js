"use client";

import { fillOf } from "@/components/charts/chartColors";

import { useState } from "react";
import { vnTy } from "@/lib/format";
import { STATUS_COLORS } from "@/lib/data";
import ChartTooltip from "./ChartTooltip";
import useChartWidth from "./useChartWidth";

// Cắt tên dự án thành tối đa 3 dòng vừa bề rộng cột.
function wrapLabel(text, maxChars) {
  const lines = [];
  let cur = "";
  for (const word of String(text).split(/\s+/)) {
    if (cur && (cur + " " + word).length > maxChars) {
      lines.push(cur);
      cur = word;
    } else cur = cur ? cur + " " + word : word;
  }
  if (cur) lines.push(cur);
  if (lines.length > 3) return [...lines.slice(0, 2), lines[2].replace(/[\s,(]+$/, "") + "…"];
  return lines;
}

// Waterfall: CRR baseline + each project's contribution stacked → Total,
// compared against the dashed Target line.
export default function WaterfallChart({ runrate, target, projects, unit, barCol }) {
  const [ref, wfW] = useChartWidth(1000, 640);
  const wfH = 340, wfPadL = 8, wfPadR = 8, wfPadT = 44, wfPadB = 66;
  const wfInnerH = wfH - wfPadT - wfPadB;
  const wfInnerW = wfW - wfPadL - wfPadR;

  const steps = [{ label: "CRR", value: runrate, type: "base" }];
  let running = runrate;
  projects.forEach((p) => {
    running += p.target;
    steps.push({ label: p.name, value: p.target, type: "step", status: p.status, running });
  });
  steps.push({ label: "Total", value: running, type: "total" });

  const wfMax = Math.max(target, running) * 1.22;
  const wfBarW = Math.min((wfInnerW / steps.length) * 0.65, 72);
  const wfGap = wfInnerW / steps.length - wfBarW;
  const wfStepW = wfBarW + wfGap;
  const yWf = (v) => wfPadT + wfInnerH - (v / wfMax) * wfInnerH;
  const xWf = (i) => wfPadL + wfGap / 2 + i * wfStepW;
  const wfTargetY = yWf(target);
  const wfFinalReached = running >= target;
  const [hover, setHover] = useState(null);

  let wfCum = 0;
  const bars = [];
  const labelsTop = [];
  const labelsBot = [];
  const connectors = [];
  const hitRects = [];
  const barTops = [];

  steps.forEach((s, i) => {
    const bx = xWf(i);
    let barTop, barBot, barCol_;
    if (s.type === "base") {
      barBot = yWf(0);
      barTop = yWf(s.value);
      barCol_ = "var(--text-faint)";
      wfCum = s.value;
    } else if (s.type === "step") {
      barBot = yWf(wfCum);
      barTop = yWf(wfCum + s.value);
      barCol_ = STATUS_COLORS[s.status] || barCol;
      wfCum += s.value;
    } else {
      barBot = yWf(0);
      barTop = yWf(s.value);
      barCol_ = wfFinalReached ? "var(--green)" : "var(--red)";
    }
    barTops.push(barTop);
    bars.push(
      <rect key={"bar" + i} x={bx} y={barTop} width={wfBarW} height={Math.max(2, barBot - barTop)} fill={fillOf(barCol_)} opacity={s.type === "step" ? (hover === i ? 1 : 0.92) : 1} rx={8} style={{ transition: "opacity 0.15s" }} />
    );
    labelsTop.push(
      <text key={"lt" + i} x={bx + wfBarW / 2} y={barTop - 8} fontSize={13} fill="var(--text-strong)" fontWeight={600} textAnchor="middle" className="mono" stroke="var(--card-bg)" strokeWidth={4} paintOrder="stroke" strokeLinejoin="round">
        {s.type === "step" ? `+${vnTy(s.value)}` : vnTy(s.value)}
      </text>
    );
    if (s.type === "step") {
      labelsTop.push(
        <text key={"lr" + i} x={bx + wfBarW / 2} y={barTop - 24} fontSize={10.5} fill="var(--text-dim)" textAnchor="middle" className="mono" stroke="var(--card-bg)" strokeWidth={4} paintOrder="stroke" strokeLinejoin="round">
          Σ {vnTy(s.running)}
        </text>
      );
    }
    const nameLines = wrapLabel(s.label, Math.max(7, Math.floor((wfStepW - 6) / 6.2)));
    labelsBot.push(
      <text
        key={"lb" + i}
        x={bx + wfBarW / 2}
        y={wfPadT + wfInnerH + 18}
        fontSize={11.5}
        fill={s.type === "base" ? "var(--text-dim)" : s.type === "total" ? (wfFinalReached ? "var(--green)" : "var(--red)") : "var(--text)"}
        textAnchor="middle"
        fontWeight={s.type === "step" ? 500 : 600}
      >
        {nameLines.map((ln, li) => (
          <tspan key={li} x={bx + wfBarW / 2} dy={li ? 14 : 0}>{ln}</tspan>
        ))}
      </text>
    );
    if (i < steps.length - 1) {
      const nextIsTotal = steps[i + 1].type === "total";
      const yConn = nextIsTotal ? yWf(wfCum) : barTop;
      connectors.push(<line key={"c" + i} x1={bx + wfBarW} x2={xWf(i + 1)} y1={yConn} y2={yConn} stroke="var(--text-faint)" strokeWidth={1.2} strokeDasharray="4,3" />);
    }
    hitRects.push(
      <rect
        key={"h" + i}
        x={bx}
        y={wfPadT}
        width={wfBarW}
        height={wfInnerH}
        fill="transparent"
        onMouseEnter={() => setHover(i)}
        onMouseLeave={() => setHover(null)}
        style={{ cursor: "pointer" }}
      />
    );
  });

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <svg viewBox={`0 0 ${wfW} ${wfH}`} width="100%" style={{ overflow: "visible", display: "block" }}>
        <line x1={wfPadL} x2={wfW - wfPadR} y1={yWf(0)} y2={yWf(0)} stroke="var(--border)" strokeWidth={1} />
        <line x1={wfPadL} x2={wfW - wfPadR} y1={wfTargetY} y2={wfTargetY} stroke="var(--red)" strokeWidth={1.6} strokeDasharray="8,5" opacity={0.85} />
        <text x={wfPadL} y={wfTargetY - 8} fontSize={12.5} fill="var(--red)" fontWeight={600}>
          Mục tiêu {vnTy(target)} {unit}
        </text>
        {connectors}
        {bars}
        {labelsTop}
        {labelsBot}
        {hitRects}
      </svg>
      {hover != null && (
        <ChartTooltip x={((xWf(hover) + wfBarW / 2) / wfW) * 100} y={(barTops[hover] / wfH) * 100}>
          <div style={{ fontWeight: 600, color: "var(--text-dim)", fontSize: 12 }}>{steps[hover].label}</div>
          <div style={{ color: "var(--text)", fontWeight: 600 }}>
            {steps[hover].type === "step" ? `+${vnTy(steps[hover].value)}` : vnTy(steps[hover].value)} {unit}
          </div>
          {steps[hover].type === "step" && <div style={{ color: "var(--text-dim)" }}>Lũy kế: {vnTy(steps[hover].running)} {unit}</div>}
        </ChartTooltip>
      )}
    </div>
  );
}
