"use client";

import { useEffect, useRef, useState } from "react";

// Đo bề rộng thật của khung biểu đồ để chữ và cột luôn giữ đúng cỡ,
// không bị phóng to/thu nhỏ theo màn hình.
export default function useChartWidth(initial = 800, min = 440) {
  const ref = useRef(null);
  const [width, setWidth] = useState(initial);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) => {
      const w = Math.round(entry.contentRect.width);
      if (w > 0) setWidth(Math.max(w, min));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [min]);

  return [ref, width];
}
