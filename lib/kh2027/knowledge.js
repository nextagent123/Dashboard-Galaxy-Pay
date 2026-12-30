// Kiến thức "Kế hoạch 2027" cho Emma, tính từ đúng dữ liệu và công thức của các trang.
import { f, fg, fgrowth, fpct, getProjects, goLive, groupSummaries, inKb, margin, monthLabel, planYear } from "./calc";
import { COMPANY_2026 } from "./groupInfo";
import { METRICS, METRIC_LABEL, MONTHS } from "./model";

const fmt = (k, v) => (k === "GMV" ? fg(v) : f(v));
const trio = (get) => METRICS.map((k) => `${METRIC_LABEL[k]} ${fmt(k, get(k))}`).join(", ");

export function buildPlanKnowledge(state) {
  const all = getProjects(state);
  const lines = [
    "=== MỤC TIÊU, NHÓM DỰ ÁN VÀ TIẾN ĐỘ GO-LIVE 2027 (đơn vị tỷ đồng) ===",
    "KB1 = kịch bản cam kết, chỉ gồm dự án đang triển khai. KB2 = kịch bản mở rộng, gồm KB1 và thêm dự án tiềm năng.",
  ];
  for (const kb of ["KB1", "KB2"]) {
    const list = all.filter((p) => !p.stopped && inKb(p, kb));
    const year = Object.fromEntries(METRICS.map((k) => [k, list.reduce((a, p) => a + planYear(p, k), 0)]));
    lines.push(`\n[${kb}] Mục tiêu cả năm: ${trio((k) => year[k])}; biên LN gộp ${fpct(margin(year.LN, year.DT))}.`);
    lines.push(`So thực đạt 2026: ${METRICS.map((k) => `${METRIC_LABEL[k]} ${fgrowth(year[k] / COMPANY_2026.actual[k] - 1)}`).join(", ")}.`);
    lines.push(`Doanh thu kế hoạch từng tháng: ${MONTHS.map((m) => `T${m} ${f(list.reduce((a, p) => a + (p.plan.DT[m - 1] || 0), 0))}`).join("; ")}.`);
    for (const g of groupSummaries(all, kb))
      lines.push(`- Nhóm ${g.no} ${g.name}: ${trio((k) => ({ GMV: g.gmv, DT: g.dt, LN: g.ln })[k])}; ${g.all.length} dự án, ${g.pipe.length} dự án mới cần go-live.`);
  }
  lines.push("\nTừng dự án (số cả năm 2027):");
  for (const p of all) {
    const parts = [`${p.ma} ${p.name}`, p.stopped ? "không triển khai năm 2027" : inKb(p, "KB1") ? "KB1" : "chỉ KB2", trio((k) => planYear(p, k))];
    if (p.pipeline && !p.stopped) {
      const g = goLive(p, state);
      parts.push(`mục tiêu go-live ${monthLabel(g.target)}`, g.actual ? `đã go-live ${monthLabel(g.actual)}` : g.commit ? `Tech Hub cam kết ${monthLabel(g.commit)}` : "chưa có cam kết Tech Hub", `giai đoạn: ${g.stageInfo?.label}`);
      if (g.lag > 0) parts.push(`${g.late ? "đang quá hạn" : "lệch mốc"} ${g.lag} tháng, doanh thu kế hoạch bị mất ${f(g.affected.DT)}`);
      if (!g.actual) parts.push(`nếu trễ 1 tháng mất ${f(g.loss1)} doanh thu`);
      if (g.blocker) parts.push(`vướng mắc: ${g.blocker}`);
    }
    lines.push(`- ${parts.join(" | ")}`);
  }
  return lines.join("\n");
}
