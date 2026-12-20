"use client";

import { useState } from "react";
import { useKh2027 } from "@/lib/kh2027/useKh2027";
import { defaultMonth } from "@/lib/kh2027/calc";
import { Kh27Nav, Loading } from "@/components/kh2027/ui";
import OverviewBody from "@/components/kh2027/OverviewBody";

// Trang đầu của Kế hoạch 2027: tổng quan kết quả.
export default function Overview2027() {
  const k = useKh2027();
  const [kb, setKb] = useState("KB2");
  const [m, setM] = useState(() => defaultMonth());
  if (!k.state) return <div className="k7"><Kh27Nav /><Loading error={k.error} /></div>;
  return <OverviewBody k={k} kb={kb} setKb={setKb} m={m} setM={setM} />;
}
