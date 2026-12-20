// Gom dự án theo nhóm / nhóm con để hiển thị trang "Theo nhóm".
import { inKb, planYear } from "@/lib/kh2027/calc";
import { SUBGROUPS, subgroupOf } from "@/lib/kh2027/groupInfo";

const KEYS = ["GMV", "DT", "LN"];

// So sánh mã dự án "1.2.10" > "1.2.9".
export function cmpMa(a, b) {
  const x = a.split(".").map(Number);
  const y = b.split(".").map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? -1) - (y[i] ?? -1);
    if (d) return d;
  }
  return 0;
}

const sumPlans = (list) => {
  const plan = {};
  for (const k of KEYS) plan[k] = Array.from({ length: 12 }, (_, i) => list.reduce((a, p) => a + (p.plan[k][i] || 0), 0));
  return plan;
};

export const yearOf = (row, k) => row.plan[k].reduce((a, v) => a + (v || 0), 0);

// Dòng hiển thị của một nhóm: dự án (đã lọc theo KB) xen dòng cộng gộp nhóm con.
// Mỗi dòng: { kind: "project" | "sub", ma, name, level?, p?, depth, plan }
export function groupRows(projects, no, kb) {
  const list = projects.filter((p) => p.group === no && inKb(p, kb)).sort((a, b) => cmpMa(a.ma, b.ma));
  const subs = SUBGROUPS[no] || [];
  const rows = [];
  const seen = new Set();
  for (const p of list) {
    const sc = subgroupOf(p);
    if (sc && !seen.has(sc)) {
      seen.add(sc);
      const members = list.filter((x) => subgroupOf(x) === sc);
      const s = subs.find((x) => x.code === sc);
      rows.push({ kind: "sub", ma: sc, name: s.name, depth: 0, plan: sumPlans(members), count: members.length });
    }
    rows.push({ kind: "project", ma: p.ma, name: p.name, short: p.short, level: p.level, p, depth: sc ? 1 : 0, plan: p.plan });
  }
  const live = list.filter((p) => !p.stopped);
  return { rows, projects: list, live, total: sumPlans(live) };
}

// Tổng nhóm theo KB.
export function groupTotals(projects, no, kb) {
  const list = projects.filter((p) => p.group === no && !p.stopped && inKb(p, kb));
  const out = { count: list.length, dtk: list.filter((p) => p.level === "DTK").length, tn: list.filter((p) => p.level === "TN").length };
  for (const k of KEYS) out[k] = list.reduce((a, p) => a + planYear(p, k), 0);
  out.quarters = [0, 1, 2, 3].map((q) => {
    const r = {};
    for (const k of KEYS) r[k] = list.reduce((a, p) => a + p.plan[k].slice(q * 3, q * 3 + 3).reduce((x, y) => x + (y || 0), 0), 0);
    return r;
  });
  return out;
}

export const quarterOf = (arr) => [0, 1, 2, 3].map((q) => arr.slice(q * 3, q * 3 + 3).reduce((a, v) => a + (v || 0), 0));
