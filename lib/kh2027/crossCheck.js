// Đối chiếu mốc của cùng một dự án giữa Kế hoạch 2027 và Quản lý đầu vào.
import { goliveLabel, goliveMonth } from "@/lib/dauvao2027/data";
import { goLive, monthIndex, monthLabel } from "@/lib/kh2027/calc";

export function milestoneGaps(projects, inputs, state, today) {
  const out = [];
  for (const p of projects) {
    if (p.stopped) continue;
    const links = (inputs || []).filter((x) => x.ma === p.ma);
    if (!links.length || links.some((x) => x.golive === "2026")) continue;
    const g = goLive(p, state, today);
    if (g.actual) continue;
    const date = g.commit || g.target;
    if (links.some((x) => goliveMonth(x.golive) === monthIndex(date))) continue;
    out.push({ p, plan: monthLabel(date), input: [...new Set(links.map((x) => goliveLabel(x.golive)))].join(", "), noDate: links.every((x) => !x.golive), later: links.some((x) => goliveMonth(x.golive) > monthIndex(date)) });
  }
  return out;
}
