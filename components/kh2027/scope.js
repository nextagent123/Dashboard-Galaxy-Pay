"use client";

import { useState } from "react";
import { defaultMonth } from "@/lib/kh2027/calc";

// Kịch bản và tháng đang xem đi theo người dùng khi chuyển giữa các trang Kế hoạch 2027.
const kept = { kb: "KB2", m: null };

export function useScope() {
  const [kb, setKbState] = useState(kept.kb);
  const [m, setMState] = useState(() => kept.m || defaultMonth());
  const setKb = (v) => setKbState((kept.kb = v));
  const setM = (v) => setMState((kept.m = v));
  return { kb, setKb, m, setM };
}
