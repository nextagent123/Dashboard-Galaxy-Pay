"use client";

import { useState } from "react";
import ChartTooltip from "./ChartTooltip";

// 6-axis radar/hexagon used on the personal-KPI player cards.
export default function RadarHexagon({ axes, accent }) {
  const hR = 88, hcx = 110, hcy = 105;
  const axPts = axes.map((a, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI) / 3;
    const outer = { x: hcx + hR * Math.cos(angle), y: hcy + hR * Math.sin(angle) };
    const inner = { x: hcx + ((hR * a.val) / 100) * Math.cos(angle), y: hcy + ((hR * a.val) / 100) * Math.sin(angle) };
    const labelPos = { x: hcx + (hR + 18) * Math.cos(angle), y: hcy + (hR + 18) * Math.sin(angle) };
    return { ...a, outer, inner, labelPos, angle };
  });
  const outerPoly = axPts.map((p) => `${p.outer.x},${p.outer.y}`).join(" ");
  const innerPoly = axPts.map((p) => `${p.inner.x},${p.inner.y}`).join(" ");
  const [hover, setHover] = useState(null);

  return (
    <div style={{ position: "relative" }}>
      <svg viewBox="0 0 220 220" width="100%" style={{ display: "block", overflow: "visible" }}>
        <polygon fill="color-mix(in srgb, var(--text) 3%, transparent)" stroke="color-mix(in srgb, var(--text) 12%, transparent)" strokeWidth={1} points={outerPoly} />
        {[0.25, 0.5, 0.75].map((k, gi) => (
          <polygon
            key={"g" + gi}
            fill="none"
            stroke="var(--border-soft)"
            strokeWidth={0.8}
            points={axPts.map((p) => `${hcx + hR * k * Math.cos(p.angle)},${hcy + hR * k * Math.sin(p.angle)}`).join(" ")}
          />
        ))}
        {axPts.map((p, i) => (
          <line key={"ax" + i} x1={hcx} y1={hcy} x2={p.outer.x} y2={p.outer.y} stroke="color-mix(in srgb, var(--text) 8%, transparent)" strokeWidth={0.8} />
        ))}
        <polygon fill={accent} fillOpacity={0.22} stroke={accent} strokeWidth={2} points={innerPoly} />
        {axPts.map((p, i) => (
          <circle key={"d" + i} cx={p.inner.x} cy={p.inner.y} r={hover === i ? 5 : 2.8} fill={accent} style={{ transition: "r 0.15s" }} />
        ))}
        {axPts.map((p, i) => (
          <text key={"lb" + i} x={p.labelPos.x} y={p.labelPos.y + 4} fontSize={10.5} fill="var(--text-dim)" textAnchor="middle" fontWeight={500}>
            {p.label}
          </text>
        ))}
        {axPts.map((p, i) => (
          <text key={"v" + i} x={p.inner.x} y={p.inner.y - 6} fontSize={9.5} fill={accent} textAnchor="middle" fontWeight={600} className="mono">
            {p.val.toFixed(0)}
          </text>
        ))}
        {axPts.map((p, i) => (
          <circle
            key={"hit" + i}
            cx={p.inner.x}
            cy={p.inner.y}
            r={14}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            style={{ cursor: "pointer" }}
          />
        ))}
      </svg>
      {hover != null && (
        <ChartTooltip x={(axPts[hover].inner.x / 220) * 100} y={(axPts[hover].inner.y / 220) * 100}>
          <div style={{ fontWeight: 600, color: "var(--text-dim)", fontSize: 12 }}>{axPts[hover].label}</div>
          <div style={{ color: accent, fontWeight: 600 }}>{axPts[hover].val.toFixed(0)} / 100</div>
        </ChartTooltip>
      )}
    </div>
  );
}
