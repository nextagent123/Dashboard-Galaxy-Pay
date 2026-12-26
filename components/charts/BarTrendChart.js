"use client";

import { useState } from "react";
import ChartTooltip from "./ChartTooltip";

// Simple flex/div bar chart (no SVG) — ported from the home/company monthly
// trend markup: value label above, bar, month label below.
export default function BarTrendChart({ data, heightPx = 220, gap = "10px", maxBarWidth = 46, labelPrefix = "", valueFontSize = 10.5, labelFontSize = 11 }) {
  const [hover, setHover] = useState(null);
  return (
    <div style={{ position: "relative" }}>
      <div style={{ display: "flex", alignItems: "flex-end", gap, height: heightPx, marginTop: 16, paddingTop: 24 }} className="chart-tall">
        {data.map((b, i) => (
          <div
            key={i}
            style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 8, height: "100%", justifyContent: "flex-end", cursor: "pointer" }}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          >
            <div style={{ flex: 1, minHeight: 0, width: "100%", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
            <div
              style={{
                position: "relative",
                width: "100%",
                maxWidth: maxBarWidth,
                height: b.height,
                borderRadius: "8px 8px 4px 4px",
                background: b.bar,
                transition: "height 0.5s cubic-bezier(.4,0,.2,1), filter 0.15s",
                filter: hover === i ? "brightness(1.25)" : "none",
                }}
            >
              <span className="mono" style={{ position: "absolute", bottom: "100%", left: "50%", transform: "translateX(-50%)", marginBottom: 6, whiteSpace: "nowrap", fontSize: valueFontSize, fontWeight: 600, color: b.valColor }}>{b.value}</span>
            </div>
            </div>
            <span style={{ fontSize: labelFontSize, color: b.labelColor, fontWeight: b.labelWeight }}>{labelPrefix}{b.label}</span>
          </div>
        ))}
      </div>
      {hover != null && (
        <ChartTooltip x={((hover + 0.5) / data.length) * 100} y={0}>
          <div style={{ fontWeight: 700, color: "var(--text-dim)", fontSize: 12 }}>{labelPrefix}{data[hover].label}</div>
          <div style={{ color: data[hover].valColor, fontWeight: 700 }}>{data[hover].value}</div>
        </ChartTooltip>
      )}
    </div>
  );
}
