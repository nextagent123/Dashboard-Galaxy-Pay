// Công thức của module Kế hoạch 2027 (đặc tả mục 0.3 và 4). Hàm thuần,
// dùng chung cho các trang, báo cáo và API route.

import { BASE_PROJECTS, PLAN_BASE_ID, PLAN_BASE_LABEL } from "./baseData";
import { GROUPS, MONTHS, STATUSES, YEAR, STAGE_BY_KEY, defaultMetricDefs } from "./model";

// ---------- định dạng ----------
export const f = (v, d = 2) =>
  v == null || Number.isNaN(v) ? "–" : v.toLocaleString("vi-VN", { minimumFractionDigits: d, maximumFractionDigits: d });
export const fg = (v) => (v == null || Number.isNaN(v) ? "–" : v.toLocaleString("vi-VN", { maximumFractionDigits: 1 }));
export const fpct = (v, d = 1) =>
  v == null || !Number.isFinite(v) ? "–" : (v * 100).toLocaleString("vi-VN", { minimumFractionDigits: d, maximumFractionDigits: d }) + "%";
// Tăng trưởng có dấu: +12,3% / −4,5%.
export const fgrowth = (v, d = 1) => (v == null || !Number.isFinite(v) ? "–" : (v > 0 ? "+" : "") + fpct(v, d));
export const fnum = (v) => (v == null || v === "" ? "–" : Number(v).toLocaleString("vi-VN", { maximumFractionDigits: 2 }));

// ---------- tháng / ngày ----------
// Chỉ số tháng tương đối với năm kế hoạch: T1/2027 = 1, T12/2026 = 0, T1/2028 = 13.
export function monthIndex(dateStr) {
  if (!dateStr) return null;
  const [y, m] = String(dateStr).split("-").map(Number);
  if (!y || !m) return null;
  return (y - YEAR) * 12 + m;
}
export function monthLabel(dateStr) {
  if (!dateStr) return "–";
  const [y, m] = String(dateStr).split("-").map(Number);
  return `T${m}/${y}`;
}
export function dateLabel(dateStr) {
  if (!dateStr) return "–";
  const [y, m, d] = String(dateStr).split("-");
  return d ? `${d}/${m}/${y}` : `${m}/${y}`;
}
export const todayISO = () => {
  const d = new Date();
  // Giờ Việt Nam (UTC+7) để mốc khóa số / cảnh báo không lệch ngày.
  const vn = new Date(d.getTime() + (7 * 60 + d.getTimezoneOffset()) * 60000);
  return vn.toISOString().slice(0, 10);
};
export function daysBetween(a, b) {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
}
export function defaultTarget(p) {
  const m = p.start || 1;
  return `${YEAR}-${String(m).padStart(2, "0")}-01`;
}

const sum = (arr, from = 1, to = 12) => {
  let s = 0;
  for (let i = Math.max(1, from); i <= Math.min(12, to); i++) s += arr[i - 1] || 0;
  return s;
};

// ---------- biên LN gộp ----------
export const margin = (ln, dt) => (dt > 0 && ln != null ? ln / dt : null);
export function marginTone(m) {
  if (m == null) return "muted";
  if (m >= 0.2) return "good";
  if (m >= 0.1) return "warn";
  return "bad";
}
export const marginText = (m) => (m == null ? "Chờ số" : fpct(m));

// ---------- danh mục & kế hoạch ----------
export function planVersions(state) {
  const extra = state?.plans?.versions || [];
  return [{ id: PLAN_BASE_ID, label: PLAN_BASE_LABEL, base: true }, ...extra.map(({ projects, ...v }) => v)];
}
export function getProjects(state) {
  const active = state?.plans?.active;
  const v = active && (state?.plans?.versions || []).find((x) => x.id === active);
  return v?.projects?.length ? v.projects : BASE_PROJECTS;
}
export const inKb = (p, kb) => kb === "KB2" || p.level === "DTK";
export const planYear = (p, k) => sum(p.plan[k]);
export const hasLnPlan = (p) => planYear(p, "LN") > 0 || planYear(p, "DT") === 0;

export function projState(state, ma) {
  return state?.projects?.[ma] || {};
}
export function metricDefs(state, ma) {
  const s = projState(state, ma);
  return s.metrics?.defs || defaultMetricDefs(ma);
}

// ---------- số thực hiện ----------
// Số hiệu lực của tháng m: Kế toán xác nhận (DT, LN) ghi đè số PIC tạm nhập.
export function actualValue(state, ma, m, k) {
  const e = projState(state, ma).actuals?.[m];
  if (!e) return null;
  if (k !== "GMV" && e.kt && e.kt[k] != null && e.kt[k] !== "") return Number(e.kt[k]);
  if (e.pic && e.pic[k] != null && e.pic[k] !== "") return Number(e.pic[k]);
  return null;
}
export function hasRevenue(state, ma) {
  return MONTHS.some((m) => (actualValue(state, ma, m, "DT") || 0) > 0);
}

// ---------- pipeline go-live (mục 0.3) ----------
export function goLive(p, state, today = todayISO()) {
  const g = projState(state, p.ma).golive || {};
  const target = g.target || defaultTarget(p);
  const commit = g.commit || null;
  const actual = g.actual || null;
  const tM = monthIndex(target);
  // Dự án đang vận hành (không thuộc pipeline) mặc định ở "Có doanh thu".
  let stage = g.stage || (!p.pipeline ? "co_doanh_thu" : commit ? "phat_trien" : "cho_cam_ket");
  if (actual && ["cho_cam_ket", "phat_trien", "uat"].includes(stage)) stage = "golive";
  if (hasRevenue(state, p.ma)) stage = "co_doanh_thu";
  const live = !!actual || ["golive", "co_doanh_thu"].includes(stage);

  // Chưa go-live mà đã qua tháng mục tiêu và tháng cam kết: tự tính trễ đến tháng hiện tại.
  const nowM = monthIndex(today);
  const refM = monthIndex(actual || commit);
  const late = !!p.pipeline && !live && nowM > Math.max(tM, refM ?? tM);
  const endM = late ? nowM : refM;
  const lag = endM == null ? null : endM - tM;
  // DT/GMV/LN bị ảnh hưởng = KH các tháng từ tháng mục tiêu đến trước tháng go-live thực tế,
  // tháng cam kết, hoặc tháng hiện tại nếu đang quá hạn.
  const affected = {};
  for (const k of ["GMV", "DT", "LN"]) affected[k] = lag > 0 ? sum(p.plan[k], tM, endM - 1) : 0;
  // DT mất nếu trễ 1 tháng = KH doanh thu của tháng mục tiêu (theo kế hoạch từng tháng).
  const loss1 = tM >= 1 && tM <= 12 ? p.plan.DT[tM - 1] || 0 : 0;

  const flags = [];
  if (p.pipeline && !live) {
    if (!commit && daysBetween(today, target) <= 60) flags.push({ key: "no_commit", label: "Chưa có cam kết Tech Hub", tone: "bad" });
    if (late) flags.push({ key: "late_now", label: `Đã trễ ${lag} tháng`, tone: "bad" });
    else {
      if (commit && lag > 0) flags.push({ key: "late_commit", label: `Cam kết trễ ${lag} tháng`, tone: "bad" });
      if (commit && commit < today) flags.push({ key: "overdue", label: "Quá ngày cam kết, chưa go-live", tone: "bad" });
      if (nowM === tM && !(lag > 0)) flags.push({ key: "due", label: "Đến hạn tháng này", tone: "warn" });
    }
  }
  if (p.pipeline && live && !actual) flags.push({ key: "no_date", label: "Chưa nhập ngày go-live thật", tone: "warn" });
  if (p.pipeline && actual && lag > 0) flags.push({ key: "late_live", label: `Go-live trễ ${lag} tháng`, tone: "warn" });

  return { target, commit, actual, agreed: !!g.agreed, blocker: g.blocker || "", hist: g.hist || [], tM, lag, late, affected, loss1, stage, stageInfo: STAGE_BY_KEY[stage], flags };
}

// ---------- kết quả tháng (mục 4) ----------
function seriesOf(state, ma, k) {
  return MONTHS.map((m) => actualValue(state, ma, m, k));
}

export function calcBlock(plan, act, m) {
  // plan, act: mảng 12 tháng (act có thể null = chưa nhập)
  const khM = plan[m - 1] || 0;
  const thM = act[m - 1];
  const khCum = sum(plan, 1, m);
  let thCum = 0;
  for (let i = 0; i < m; i++) thCum += act[i] || 0;
  const khYear = sum(plan);
  // Chưa nhập tháng nào trong kỳ: chưa có tỷ lệ đạt, dự báo tạm bằng kế hoạch năm.
  const hasAct = act.slice(0, m).some((v) => v != null);
  const pctM = khM > 0 && thM != null ? thM / khM : null;
  const pctCum = khCum > 0 && hasAct ? thCum / khCum : null;
  const rest = sum(plan, m + 1, 12);
  const forecast = hasAct ? thCum + rest * (pctCum == null ? 1 : pctCum) : khYear;
  return { khM, thM, khCum, thCum, khYear, hasAct, pctM, pctCum, forecast, pctForecast: khYear > 0 ? forecast / khYear : null, diff: hasAct ? thCum - khCum : null };
}

export function projectResult(p, state, m, today = todayISO()) {
  const out = { p };
  for (const k of ["GMV", "DT", "LN"]) out[k] = calcBlock(p.plan[k], seriesOf(state, p.ma, k), m);
  const key = out.DT.khCum > 0 ? "DT" : "GMV";
  out.key = key;
  const gl = p.pipeline ? goLive(p, state, today) : null;
  out.golive = gl;
  let status;
  if (p.stopped) status = "dung";
  else if (out[key].khCum === 0) status = "chua_den_ky";
  else if (gl && gl.lag != null && gl.lag >= 1) status = "do";
  // Tháng chưa kết thúc mà chưa có số: chưa đến kỳ nhập (không tính là thiếu số).
  else if (out[key].thM == null && monthIndex(today) <= m) status = "chua_den_ky";
  else if (out[key].thM == null) status = "chua_nhap";
  else if (out[key].pctCum == null || out[key].pctCum < 0.8) status = "do";
  else if (out[key].pctCum < 0.95) status = "vang";
  else status = "xanh";
  out.status = status;
  out.statusInfo = STATUSES[status];
  return out;
}

export function aggregate(projects, state, m) {
  const plan = { GMV: Array(12).fill(0), DT: Array(12).fill(0), LN: Array(12).fill(0) };
  const act = { GMV: Array(12).fill(null), DT: Array(12).fill(null), LN: Array(12).fill(null) };
  for (const p of projects) {
    for (const k of ["GMV", "DT", "LN"]) {
      for (let i = 0; i < 12; i++) {
        plan[k][i] += p.plan[k][i] || 0;
        const v = actualValue(state, p.ma, i + 1, k);
        if (v != null) act[k][i] = (act[k][i] || 0) + v;
      }
    }
  }
  const out = { plan, act };
  for (const k of ["GMV", "DT", "LN"]) out[k] = calcBlock(plan[k], act[k], m);
  return out;
}

// Khóa số: tháng m bị khóa sau ngày 5 của tháng kế tiếp, trừ khi Kế toán/Admin mở lại.
export function isLocked(state, m, today = todayISO()) {
  const L = state?.locks || {};
  if (L.manual?.[m]) return true;
  if (L.unlocked?.[m]) return false;
  const y = m === 12 ? YEAR + 1 : YEAR;
  const nm = m === 12 ? 1 : m + 1;
  const lockDate = `${y}-${String(nm).padStart(2, "0")}-05`;
  return today > lockDate;
}

// Tháng mặc định để xem: tháng gần nhất đã qua trong 2027 (trước 2027 → T1).
export function defaultMonth(today = todayISO()) {
  const idx = monthIndex(today);
  if (idx <= 1) return 1;
  return Math.min(12, idx - 1);
}

// ---------- tổng hợp theo nhóm ----------
export function groupSummaries(projects, kb) {
  return GROUPS.map((g) => {
    const all = projects.filter((p) => p.group === g.no && !p.stopped && inKb(p, kb));
    const pipe = all.filter((p) => p.pipeline);
    const running = all.filter((p) => !p.pipeline);
    const tot = (list, k) => list.reduce((a, p) => a + planYear(p, k), 0);
    return {
      ...g,
      all, pipe, running,
      dt: tot(all, "DT"), ln: tot(all, "LN"), gmv: tot(all, "GMV"),
      pipeDT: tot(pipe, "DT"), pipeLN: tot(pipe, "LN"),
      runDT: tot(running, "DT"),
    };
  });
}

export function runningText(g, allProjects) {
  const stopped = allProjects.filter((p) => p.group === g.no && p.stopped);
  if (!g.running.length) return g.pipe.length ? "Toàn bộ nhóm là dự án mới" : "Chưa có dự án";
  const names = g.running.length <= 2 ? g.running.map((p) => p.short).join(", ") : `${g.running.length} dự án`;
  return `Đang vận hành ${names} · DT ${f(g.runDT)}` + (stopped.length ? ` · ${stopped.map((p) => p.short).join(", ")} đã dừng` : "");
}

export function userName(allUsers, u) {
  if (!u) return "";
  return allUsers?.find((x) => x.u === u)?.name || u;
}
