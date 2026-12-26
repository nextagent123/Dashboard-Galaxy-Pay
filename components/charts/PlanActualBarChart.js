"use client";

import { useState } from "react";
import ChartTooltip from "./ChartTooltip";

// Khối Kinh doanh "Thực đạt vs Kế hoạch" chart: a wide pale plan column with the
// actual bar standing inside it, with a % completion badge floating above each pair.
export default function PlanActualBarChart({ data, heightPx = 280 }) {
  const [hover, setHover] = useState(null);
  return (
    <div className="table-wrap">
    <div style={{ position: "relative", minWidth: 660 }}>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 14, height: heightPx, paddingTop: 26 }} className="chart-tall">
        {data.map((b, i) => (
          <div
            key={i}
            style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 8, height: "100%", justifyContent: "flex-end", position: "relative", cursor: "pointer" }}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          >
            <div style={{ position: "relative", display: "flex", gap: 3, alignItems: "flex-end", height: "100%", width: "100%", justifyContent: "center" }}>
              <span
                className="mono"
                style={{
                  position: "absolute", top: -20, left: "50%", transform: "translateX(-50%)",
                  fontSize: 11, fontWeight: 600, padding: "2px 6px", borderRadius: 8,
                  color: b.pctColor, background: b.pctBg, whiteSpace: "nowrap",
                }}
              >
                {b.pct}
              </span>
              <div style={{ position: "absolute", bottom: 0, width: "min(44px, 100%)", height: b.planH, borderRadius: 16, background: "var(--data-plan)" }} />
              <div
                style={{
                  position: "relative", width: "min(24px, 60%)", height: b.actH, borderRadius: 12, background: b.actBg,
                  transition: "filter 0.15s", filter: hover === i ? "brightness(1.08)" : "none",
                }}
              />
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
              <span className="mono" style={{ fontSize: 11, color: b.actColor, fontWeight: 600 }}>{b.actV}</span>
              <span style={{ fontSize: 12, color: b.labelColor, fontWeight: b.labelWeight }}>T{b.label}</span>
            </div>
          </div>
        ))}
      </div>
      {hover != null && (
        <ChartTooltip x={((hover + 0.5) / data.length) * 100} y={0}>
          <div style={{ fontWeight: 600, color: "var(--text-dim)", fontSize: 12 }}>Tháng {data[hover].label}</div>
          <div style={{ color: "var(--accent-light)" }}>Kế hoạch: <b>{data[hover].planVStr ?? "—"}</b></div>
          <div style={{ color: data[hover].actColor }}>Thực tế: <b>{data[hover].actV}</b></div>
          <div style={{ color: data[hover].pctColor, fontWeight: 600 }}>{data[hover].pct}</div>
        </ChartTooltip>
      )}
    </div>
    </div>
  );
}
