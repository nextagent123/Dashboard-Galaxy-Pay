"use client";

import { useLayoutEffect, useRef } from "react";

// Shared hover tooltip for chart components. Charts wrap their own root in a
// position:relative div and render this positioned by percentage (x/y as %
// of the chart's own box) so it works regardless of the chart's internal
// coordinate system (SVG viewBox or plain flex/div layout).
export default function ChartTooltip({ x, y, align = "top", children }) {
  const box = useRef(null);
  // Khung biểu đồ có thể cắt phần tràn: dời khung thông số vào trong để luôn đọc được đủ.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.translate = "none";
    let clip = el.parentElement;
    while (clip && getComputedStyle(clip).overflowX === "visible") clip = clip.parentElement;
    if (!clip) return;
    const a = el.getBoundingClientRect();
    const b = clip.getBoundingClientRect();
    const dx = a.left < b.left ? b.left - a.left + 2 : a.right > b.right ? b.right - a.right - 2 : 0;
    const dy = a.top < b.top ? b.top - a.top + 2 : 0;
    if (dx || dy) el.style.translate = `${dx}px ${dy}px`;
  });
  if (x == null || y == null) return null;
  const isTop = align === "top";
  return (
    <div
      ref={box}
      style={{
        position: "absolute",
        left: `${x}%`,
        top: `${y}%`,
        transform: isTop ? "translate(-50%, -100%) translateY(-10px)" : "translate(-50%, 0) translateY(10px)",
        background: "var(--tooltip-bg)",
        border: "1px solid var(--border)",
        borderRadius: 14,
        padding: "7px 11px",
        fontSize: 12,
        color: "var(--text)",
        pointerEvents: "none",
        whiteSpace: "nowrap",
        boxShadow: "var(--shadow-lg)",
        zIndex: 30,
        lineHeight: 1.5,
      }}
    >
      {children}
    </div>
  );
}
