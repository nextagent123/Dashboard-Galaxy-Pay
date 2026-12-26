// Derived calculations ported 1:1 from the dc.html logic class. Every function
// here is pure (data in, plain numbers/strings out) — charts and cards render
// from these, no JSX/SVG is built in this file.
import {
  FALLBACK_TGT,
  FALLBACK_ACT,
  COMPANY,
  KHOI,
  PIPELINE_GROUPS,
  STATUS_COLORS,
  PRODUCTS,
  BDM,
  KHOI_YTD,
  OTA_REPORTS,
  OTA_MONTHLY_OVERVIEW,
  LOA_SOURCES,
  MONTHS_12,
  CHANNEL_SALES,
  NVKD_SALES,
  PNL_PRODUCTS,
} from "./data";
import { vn, vnTy, pctS, cCol, sum, pctColor as pctColor100, vnLoc, vnInt } from "./format";

// ============================================================================
// TRANG CHỦ
// ============================================================================
const PERIOD_DEFS = (ACT, TGT, N) => {
  const q = Math.ceil(N / 3);
  const qs = (q - 1) * 3;
  const qRange = qs + 1 === N ? `T${N}` : `T${qs + 1}–T${N}`;
  const h1N = Math.min(6, N);
  return {
    month: { range: `Tháng ${N}/2026 · số liệu trong tháng`, pick: (a) => a[N - 1], tPick: (t) => t[N - 1], comp: `Hoàn thành KH tháng ${N}` },
    quarter: { range: `Quý ${q}/2026 · lũy kế ${qRange}`, pick: (a) => sum(a.slice(qs, N)), tPick: (t) => sum(t.slice(qs, N)), comp: `Hoàn thành KH Quý ${q} (LK)` },
    h1: { range: `Nửa đầu 2026 (H1) · T1–T${h1N}`, pick: (a) => sum(a.slice(0, h1N)), tPick: (t) => sum(t.slice(0, 6)), comp: "Hoàn thành Target H1" },
    year: { range: `Năm 2026 · lũy kế T1–T${N}`, pick: (a) => sum(a.slice(0, N)), tPick: (t) => sum(t), comp: "Hoàn thành Target năm" },
  };
};

const M_DEFS = [
  { key: "gmv", label: "GMV", iconBg: "color-mix(in srgb, var(--accent) 16%, transparent)", glow: "color-mix(in srgb, var(--accent) 50%, transparent)" },
  { key: "dt", label: "Doanh thu", iconBg: "color-mix(in srgb, var(--green) 14%, transparent)", glow: "color-mix(in srgb, var(--green) 40%, transparent)" },
  { key: "ln", label: "Lợi nhuận", iconBg: "color-mix(in srgb, var(--amber) 14%, transparent)", glow: "color-mix(in srgb, var(--amber) 35%, transparent)" },
];

export function getHome(period) {
  const TGT = FALLBACK_TGT;
  const ACT = FALLBACK_ACT;
  const N = ACT.gmv.length;
  const PDEF = PERIOD_DEFS(ACT, TGT, N)[period];
  const mom = (k) => (ACT[k][N - 1] / ACT[k][N - 2] - 1) * 100;

  const metrics = M_DEFS.map((d) => {
    const val = PDEF.pick(ACT[d.key]);
    const tgt = PDEF.tPick(TGT[d.key]);
    const p = (val / tgt) * 100;
    const dm = mom(d.key);
    return {
      key: d.key,
      label: d.label,
      value: vnTy(val),
      unit: "tỷ VND",
      delta: vn(Math.abs(dm), 1) + "%",
      deltaArrow: dm >= 0 ? "↑" : "↓",
      deltaColor: dm >= 0 ? "var(--green)" : "var(--red)",
      deltaBg: dm >= 0 ? "color-mix(in srgb, var(--green) 12%, transparent)" : "color-mix(in srgb, var(--red) 12%, transparent)",
      iconBg: d.iconBg,
      glow: d.glow,
      compLabel: PDEF.comp,
      h1pct: pctS(p),
      h1bar: Math.min(p, 100) + "%",
      h1Color: p >= 100 ? "var(--green)" : "var(--accent)",
    };
  });

  const targets = [
    { key: "gmv", name: "GMV" },
    { key: "dt", name: "Doanh thu" },
    { key: "ln", name: "Lợi nhuận" },
  ].map((r) => {
    const act = sum(ACT[r.key].slice(0, N));
    const yr = sum(TGT[r.key]);
    const h1 = sum(TGT[r.key].slice(0, 6));
    const fillP = (act / yr) * 100;
    const markP = (h1 / yr) * 100;
    const h1P = (sum(ACT[r.key].slice(0, Math.min(6, N))) / h1) * 100;
    const paceP = (act / sum(TGT[r.key].slice(0, N))) * 100;
    return {
      name: r.name,
      paceRaw: paceP,
      pacePct: pctS(paceP),
      actual: vnTy(act) + " tỷ",
      year: vnTy(yr) + " tỷ",
      h1: vnTy(h1) + " tỷ",
      fill: fillP + "%",
      h1mark: markP + "%",
      yearPct: pctS(fillP),
      h1pct: pctS(h1P),
      h1pctRaw: h1P,
      h1Color: cCol(h1P),
    };
  });

  const attention = targets.reduce((worst, t) => (t.paceRaw < worst.paceRaw ? t : worst), targets[0]);
  const paceAvg = sum(targets.map((t) => t.paceRaw)) / targets.length;
  const marginPct = (sum(ACT.ln) / sum(ACT.dt)) * 100;

  const mLbl = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"];
  const THEMES = {
    indigo: { peak: "var(--accent)", norm: "color-mix(in srgb, var(--accent) 58%, var(--card-bg))", accent: "var(--accent)" },
    green: { peak: "var(--green)", norm: "color-mix(in srgb, var(--green) 58%, var(--card-bg))", accent: "var(--green)" },
    amber: { peak: "var(--amber)", norm: "color-mix(in srgb, var(--amber) 58%, var(--card-bg))", accent: "var(--amber)" },
  };
  const makeTrend = (act, tgt, dec, th) => {
    const T = THEMES[th];
    const all = tgt.map((t, i) => (i < N ? act[i] : t));
    const maxV = Math.max(...all);
    const pk = act.indexOf(Math.max(...act.slice(0, N)));
    return all.map((v, i) => {
      const isPlan = i >= N;
      const isPeak = i === pk;
      return {
        label: mLbl[i],
        value: vn(v, dec),
        height: 8 + (v / maxV) * 92 + "%",
        bar: isPlan
          ? "repeating-linear-gradient(135deg,color-mix(in srgb, var(--text) 7%, transparent),color-mix(in srgb, var(--text) 7%, transparent) 4px,transparent 4px,transparent 8px)"
          : isPeak
            ? T.peak
            : T.norm,
        valColor: isPlan ? "var(--text-faintest)" : isPeak ? T.accent : "var(--text-faint)",
        labelColor: isPlan ? "var(--text-faintest)" : isPeak ? T.accent : "var(--text-faint)",
        labelWeight: isPeak ? 700 : 500,
      };
    });
  };

  return {
    periodRange: PDEF.range,
    metrics,
    targets,
    trend: makeTrend(ACT.gmv, TGT.gmv, 0, "indigo"),
    trendDT: makeTrend(ACT.dt, TGT.dt, 1, "green"),
    trendLN: makeTrend(ACT.ln, TGT.ln, 1, "amber"),
    trendTotal: vnTy(sum(ACT.gmv)) + " tỷ",
    trendTotalDT: vn(sum(ACT.dt), 1) + " tỷ",
    trendTotalLN: vn(sum(ACT.ln), 1) + " tỷ",
    marginPct: vn(marginPct, 1) + "%",
    monthsN: N,
    paceAvg: pctS(paceAvg),
    paceAhead: paceAvg >= 100,
    paceOnTrack: `${targets.filter((t) => t.paceRaw >= 100).length} / ${targets.length}`,
    attentionLabel: `${attention.name} · ${attention.pacePct} KH`,
  };
}

// ============================================================================
// AI INSIGHT — nhận định bám sát số liệu getHome() thực tế: chỉ mô tả chỉ số
// kinh doanh và yếu tố tăng trưởng, không dùng ngôn từ tự khen/đánh giá chủ quan.
// ============================================================================
// KPI COMPANY
// ============================================================================
const COMPANY_ICON_BG = { gmv: "color-mix(in srgb, var(--accent) 16%, transparent)", dt: "color-mix(in srgb, var(--green) 14%, transparent)", ln: "color-mix(in srgb, var(--amber) 14%, transparent)" };
const COMPANY_GLOW = { gmv: "color-mix(in srgb, var(--accent) 50%, transparent)", dt: "color-mix(in srgb, var(--green) 40%, transparent)", ln: "color-mix(in srgb, var(--amber) 35%, transparent)" };

export function getCompanyKpi() {
  return ["gmv", "dt", "ln"].map((key) => {
    const c = COMPANY[key];
    const yr = sum(c.data);
    const h1 = sum(c.data.slice(0, 6));
    const h2 = yr - h1;
    let peakI = 0;
    c.data.forEach((v, i) => { if (v > c.data[peakI]) peakI = i; });
    return { key, label: c.name, year: vnTy(yr), h1: vnTy(h1), h2: vnTy(h2), peakM: peakI + 1, peakV: vnTy(c.data[peakI]) + " tỷ", iconBg: COMPANY_ICON_BG[key], glow: COMPANY_GLOW[key] };
  });
}

export function getCompanyBars(metric) {
  const cData = COMPANY[metric];
  const cMax = Math.max(...cData.data);
  let cPeakI = 0;
  cData.data.forEach((v, i) => { if (v > cData.data[cPeakI]) cPeakI = i; });
  const dec = metric === "gmv" ? 0 : 1;
  return cData.data.map((v, i) => {
    const isPeak = i === cPeakI;
    return {
      label: String(i + 1).padStart(2, "0"),
      value: vn(v, dec),
      height: 10 + (v / cMax) * 90 + "%",
      bar: isPeak ? cData.peak : cData.norm,
      valColor: isPeak ? cData.accent : "var(--text-faint)",
      labelColor: isPeak ? cData.accent : "var(--text-faint)",
      labelWeight: isPeak ? 700 : 500,
    };
  });
}

export function getCompanyRows() {
  return ["gmv", "dt", "ln"].map((k) => {
    const c = COMPANY[k];
    const dec = k === "gmv" ? 0 : 1;
    let mx = 0, mxi = 0;
    c.data.forEach((v, i) => { if (v > mx) { mx = v; mxi = i; } });
    return {
      name: c.name,
      cells: c.data.map((v, i) => ({ v: vn(v, dec), color: i === mxi ? c.accent : "var(--text-dimmer)" })),
      total: vnTy(sum(c.data)),
    };
  });
}

// ============================================================================
// KPI KHỐI KINH DOANH
// ============================================================================
const KHOI_ICON_BG = { gmv: "color-mix(in srgb, var(--accent) 16%, transparent)", dt: "color-mix(in srgb, var(--green) 14%, transparent)", ln: "color-mix(in srgb, var(--amber) 14%, transparent)", dv: "color-mix(in srgb, var(--accent) 16%, transparent)" };
const KHOI_GLOW = { gmv: "color-mix(in srgb, var(--accent) 50%, transparent)", dt: "color-mix(in srgb, var(--green) 40%, transparent)", ln: "color-mix(in srgb, var(--amber) 35%, transparent)", dv: "color-mix(in srgb, var(--accent) 50%, transparent)" };

export function getKhoiKpi() {
  return ["gmv", "dt", "ln", "dv"].map((key) => {
    const kd = KHOI[key];
    const act5 = sum(kd.act);
    const plan5 = sum(kd.plan.slice(0, kd.act.length));
    const yr = sum(kd.plan);
    const p = plan5 > 0 ? (act5 / plan5) * 100 : 0;
    const dec = key === "dv" ? 0 : key === "gmv" ? 0 : 1;
    return {
      key,
      label: kd.name,
      unit: kd.unit,
      act: key === "gmv" ? vnTy(act5) : vn(act5, dec),
      plan5: key === "gmv" ? vnTy(plan5) : vn(plan5, dec),
      yr: key === "gmv" ? vnTy(yr) : vn(yr, dec),
      pct: pctS(p),
      bar: Math.min(p, 100) + "%",
      pctColor: pctColor100(p),
      barBg: p >= 100 ? "var(--green)" : p >= 80 ? "var(--amber)" : "var(--red)",
      iconBg: KHOI_ICON_BG[key],
      glow: KHOI_GLOW[key],
    };
  });
}

export function getKhoiBars(metric) {
  const kData = KHOI[metric];
  const kMax = Math.max(...kData.plan, ...kData.act);
  const kDec = metric === "gmv" || metric === "dv" ? 0 : 1;
  const actMax = Math.max(...kData.act);
  return kData.plan.map((planV, i) => {
    const actV = i < kData.act.length ? kData.act[i] : null;
    const isPeak = actV !== null && actV === actMax;
    const pctM = actV !== null && planV > 0 ? (actV / planV) * 100 : null;
    return {
      label: String(i + 1).padStart(2, "0"),
      planH: 6 + (planV / kMax) * 94 + "%",
      planVStr: vn(planV, kDec),
      actH: actV !== null ? 6 + (actV / kMax) * 94 + "%" : "0%",
      actBg: actV === null ? "transparent" : isPeak ? kData.peak : "color-mix(in srgb, var(--accent) 58%, var(--card-bg))",
      actV: actV !== null ? vn(actV, kDec) : "",
      actColor: isPeak ? kData.accent : "var(--text-dimmer)",
      labelColor: i < kData.act.length ? "var(--text-dimmer)" : "var(--text-faintest)",
      labelWeight: isPeak ? 700 : 500,
      pct: pctM !== null ? vn(pctM, 0) + "%" : "",
      pctColor: pctM === null ? "transparent" : pctM >= 100 ? "var(--green)" : pctM >= 80 ? "var(--amber)" : "var(--red)",
      pctBg: pctM === null ? "transparent" : pctM >= 100 ? "color-mix(in srgb, var(--green) 14%, transparent)" : pctM >= 80 ? "color-mix(in srgb, var(--amber) 14%, transparent)" : "color-mix(in srgb, var(--red) 14%, transparent)",
    };
  });
}

export function getKhoiRows() {
  const rows = [];
  ["gmv", "dt", "ln", "dv"].forEach((k) => {
    const kd = KHOI[k];
    const dec = k === "gmv" || k === "dv" ? 0 : 1;
    const act5 = sum(kd.act);
    const plan5 = sum(kd.plan.slice(0, kd.act.length));
    rows.push({
      name: kd.name, type: "Thực đạt", typeColor: "var(--accent)", typeBg: "color-mix(in srgb, var(--accent) 18%, transparent)",
      nameWeight: 700, nameColor: "var(--text)", rowBg: "color-mix(in srgb, var(--accent) 4%, transparent)",
      cells: MONTHS_12.map((_, i) => (i < kd.act.length ? { v: vn(kd.act[i], dec), color: "var(--text)" } : { v: "–", color: "var(--text-faintest)" })),
      total: vn(act5, dec), totalColor: "var(--accent)",
    });
    rows.push({
      name: "", type: "Kế hoạch", typeColor: "var(--text-faint)", typeBg: "color-mix(in srgb, var(--text) 6%, transparent)",
      nameWeight: 500, nameColor: "var(--text-faint)", rowBg: "transparent",
      cells: kd.plan.map((v) => ({ v: v === 0 ? "–" : vn(v, dec), color: "var(--text-faint)" })),
      total: vn(sum(kd.plan), dec), totalColor: "var(--text-dimmer)",
    });
    rows.push({
      name: "", type: "% Đạt", typeColor: "var(--amber)", typeBg: "color-mix(in srgb, var(--amber) 15%, transparent)",
      nameWeight: 500, nameColor: "var(--text-faint)", rowBg: "transparent",
      cells: MONTHS_12.map((_, i) => {
        if (i < kd.act.length && kd.plan[i] > 0) { const p = (kd.act[i] / kd.plan[i]) * 100; return { v: vn(p, 0) + "%", color: pctColor100(p) }; }
        return { v: "–", color: "var(--text-faintest)" };
      }),
      total: plan5 > 0 ? vn((act5 / plan5) * 100, 1) + "%" : "–",
      totalColor: plan5 > 0 ? pctColor100((act5 / plan5) * 100) : "var(--text-dimmer)",
    });
  });
  return rows;
}

export function getRunrate() {
  return ["gmv", "dt", "ln", "dv"].map((k) => {
    const kd = KHOI[k];
    const dec = k === "gmv" || k === "dv" ? 0 : 1;
    const act5 = sum(kd.act);
    const perMonth = act5 / kd.act.length;
    const forecast = perMonth * 12;
    const yrPlan = sum(kd.plan);
    const pct = (forecast / yrPlan) * 100;
    const gap = forecast - yrPlan;
    const monthlyPlanAvg = yrPlan / 12;
    const paceDelta = (perMonth / monthlyPlanAvg - 1) * 100;
    const unitSuffix = k === "dv" ? "" : " tỷ";
    const fmt = (v) => (k === "gmv" ? vnTy(v) : vn(v, dec)) + unitSuffix;
    return {
      key: k,
      name: kd.name,
      act5: fmt(act5),
      perMonth: fmt(perMonth),
      planPerMonth: fmt(monthlyPlanAvg),
      paceDelta: (paceDelta >= 0 ? "+" : "") + vn(paceDelta, 1) + "%",
      paceColor: paceDelta >= 0 ? "var(--green)" : "var(--red)",
      paceBg: paceDelta >= 0 ? "color-mix(in srgb, var(--green) 14%, transparent)" : "color-mix(in srgb, var(--red) 14%, transparent)",
      paceArrow: paceDelta >= 0 ? "↑" : "↓",
      forecast: fmt(forecast),
      yrPlan: fmt(yrPlan),
      pct: vn(pct, 1) + "%",
      pctColor: pctColor100(pct),
      gap: (gap >= 0 ? "+" : "") + fmt(Math.abs(gap)),
      gapColor: gap >= 0 ? "var(--green)" : "var(--red)",
      barW: Math.min(pct, 100) + "%",
      markerLeft: Math.min((100 / Math.max(pct, 100)) * 100, 100) + "%",
    };
  });
}

// ============================================================================
// SALEPIPELINE
// ============================================================================
export function getPipelineGroups(filter) {
  const groups = filter === "all" ? PIPELINE_GROUPS : PIPELINE_GROUPS.filter((g) => g.key === filter);
  return groups.map((g) => {
    const projects = g.projects || [];
    const featured = g.featured || [];
    const app = g.target > 0 ? (g.runrate / g.target) * 100 : 0;
    const gap = g.target - g.runrate;
    const totProj = sum(projects.map((p) => p.target || 0));
    return {
      ...g,
      projects,
      appStr: vn(app, 1) + "%",
      appColor: cCol(app),
      gapLabel: gap >= 0 ? "Thiếu KPI" : "Vượt KPI",
      gapStr: vnTy(Math.abs(gap)) + " " + (g.unit || ""),
      targetStr: vnTy(g.target),
      runrateStr: vnTy(g.runrate),
      actYTDStr: vnTy(g.actYTD),
      prevStr: vnTy(g.prevYear),
      totProjStr: vnTy(totProj),
      featured: (() => {
        if (!featured.length) return [];
        const featMax = Math.max(...featured.map((f) => f.value || 0));
        return featured.map((f) => ({ ...f, barH: Math.max(35, featMax > 0 ? ((f.value || 0) / featMax) * 140 : 35) }));
      })(),
      projRows: projects.map((p, i) => ({
        ...p,
        idx: i + 1,
        targetStr: vnTy(p.target || 0) + " " + (g.unit || ""),
        statusColor: STATUS_COLORS[p.status] || "var(--text-faint)",
        statusBg: `color-mix(in srgb, ${STATUS_COLORS[p.status] || "var(--text-faint)"} 13%, transparent)`,
      })),
    };
  });
}

export const PIPELINE_TABS = [
  { id: "all", label: "Tất cả", short: "ALL", color: "var(--accent)" },
  { id: "gmv", label: "GMV", short: "GMV", color: "var(--accent)" },
  { id: "dt", label: "Doanh thu", short: "REV", color: "var(--green)" },
  { id: "ln", label: "Lợi nhuận", short: "LN", color: "var(--amber)" },
];

// ============================================================================
// BÁO CÁO SẢN PHẨM
// ============================================================================
function fmtGTGD(v) {
  if (v == null) return "–";
  if (v >= 1) return vnLoc(v, 2) + " tỷ";
  if (v >= 0.001) return vnLoc(v * 1000, 0) + " tr";
  return v > 0 ? vnLoc(v * 1e9, 0) + " đ" : "0";
}

export function getProductGroups({ query = "", pick = "", period = "week", range = "5" } = {}) {
  const q = query.trim().toLowerCase();
  const rangeN = range === "3" ? 3 : range === "all" ? 999 : 5;
  const filtered = PRODUCTS.filter((p) => {
    if (pick && p.key !== pick) return false;
    if (q && p.name.toLowerCase().indexOf(q) < 0 && p.code.toLowerCase().indexOf(q) < 0) return false;
    return true;
  });
  const isWeek = period === "week";

  const groups = filtered.map((p) => {
    const allRows = isWeek ? p.weeks : p.months;
    const rows = allRows.slice(Math.max(0, allRows.length - rangeN));
    const labels = rows.map((r) => r[0]);
    const gtgd = rows.map((r) => r[1] || 0);
    const slgd = rows.map((r) => r[2] || 0);
    const cumGTGD = sum(p.months.map((m) => m[1] || 0));
    const cumSLGD = sum(p.months.map((m) => m[2] || 0));
    const lastIdx = rows.length - 1;
    const lastLabel = labels[lastIdx] || "";
    const prevLabel = labels[lastIdx - 1] || "";
    const lastG = gtgd[lastIdx] || 0, prevG = gtgd[lastIdx - 1] || 0;
    const lastS = slgd[lastIdx] || 0, prevS = slgd[lastIdx - 1] || 0;
    const dG = prevG > 0 ? (lastG / prevG - 1) * 100 : null;
    const dS = prevS > 0 ? (lastS / prevS - 1) * 100 : null;

    const kpiCards = [
      { val: fmtGTGD(cumGTGD), label: `Lũy kế GTGD (${p.months.length} tháng)`, delta: null },
      { val: vnInt(cumSLGD), label: `Lũy kế SLGD (${p.months.length} tháng)`, delta: null },
      { val: fmtGTGD(lastG), label: "GTGD " + lastLabel, delta: dG },
      { val: vnInt(lastS), label: "SLGD " + lastLabel, delta: dS },
    ].map((k) => ({
      ...k,
      deltaStr: k.delta == null ? "" : `${k.delta >= 0 ? "▲" : "▼"} ${Math.abs(k.delta).toFixed(0)}% so với ${prevLabel}`,
      deltaColor: k.delta == null ? "" : k.delta >= 0 ? "var(--green)" : "var(--red)",
    }));

    return {
      ...p,
      labels, gtgd, slgd,
      monthLabels: p.months.map((m) => m[0]),
      monthGtgd: p.months.map((m) => m[1] || 0),
      monthSlgd: p.months.map((m) => m[2] || 0),
      isWeek,
      kpiCards,
    };
  });

  return { groups, matchCount: filtered.length };
}

export const PRODUCT_OPTIONS = PRODUCTS.map((p) => ({ key: p.key, name: p.name }));

// ============================================================================
// KPI CÁ NHÂN
// ============================================================================
function fmtVal(v, unit) {
  if (v == null) return "–";
  if (unit === "tỷ") return vnLoc(v, v < 10 ? 2 : v < 100 ? 1 : 0) + " tỷ";
  return vnLoc(v, 0) + " tr";
}
const toBillion = (v, unit) => (v == null ? null : unit === "tỷ" ? v : v / 1000);

const PERSON_METRIC_DEFS = [
  { key: "gmv", label: "GMV", khoiKey: "gmv", color: "var(--accent)" },
  { key: "rev", label: "Revenue", khoiKey: "rev", color: "var(--green)" },
  { key: "gp", label: "Gross Profit", khoiKey: "gp", color: "var(--amber)" },
];

// period: 'year' (T1-T12, default) | 'h1' (T1-T6) | 'h2' (T7-T12) | 'm1'..'m12' (1 tháng)
export function periodToRange(period) {
  if (period === "h1") return [0, 6];
  if (period === "h2") return [6, 12];
  if (period && /^m\d{1,2}$/.test(period)) {
    const m = parseInt(period.slice(1), 10);
    return [m - 1, m];
  }
  return [0, 12];
}

export const PERSON_PERIOD_OPTIONS = [
  { value: "year", label: "Cả năm (T1–T12)", group: "Giai đoạn" },
  { value: "h1", label: "Nửa đầu năm (T1–T6)", group: "Giai đoạn" },
  { value: "h2", label: "Nửa cuối năm (T7–T12)", group: "Giai đoạn" },
  ...Array.from({ length: 12 }, (_, i) => ({ value: `m${i + 1}`, label: `Tháng ${i + 1}`, group: "Theo tháng" })),
];

export function getPersonalKpi(period = "year") {
  const [rangeStart, rangeEnd] = periodToRange(period);
  const people = BDM.filter((person) => person.metrics).map((person) => {
    const M = PERSON_METRIC_DEFS.map((m) => {
      const d = person.metrics[m.key] || { unit: "tỷ", kpi: [], actual: [] };
      const kpi = d.kpi || [];
      const actual = d.actual || [];
      let kYTD = 0, aYTD = 0, nMonths = 0;
      const anyActual = actual.slice(rangeStart, rangeEnd).some((v) => v != null);
      for (let i = rangeStart; i < rangeEnd; i++) {
        if (actual[i] != null) {
          kYTD += kpi[i] || 0;
          aYTD += actual[i] || 0;
          nMonths++;
        }
      }
      const pct = anyActual && kYTD > 0 ? (aYTD / kYTD) * 100 : null;
      const kFY = sum(kpi.map((v) => v || 0));
      const aBil = toBillion(aYTD, d.unit || "tỷ");
      const contrib = KHOI_YTD[m.khoiKey] > 0 ? (aBil / KHOI_YTD[m.khoiKey]) * 100 : 0;
      return {
        ...m,
        unit: d.unit || "tỷ",
        kpi,
        actual,
        actualYTDStr: aYTD > 0 ? fmtVal(aYTD, d.unit) : "–",
        kpiYTDStr: kYTD > 0 ? fmtVal(kYTD, d.unit) : "–",
        kpiFYStr: fmtVal(kFY, d.unit),
        nMonths,
        pct,
        pctStr: pct == null ? "—" : pct.toFixed(0) + "%",
        barWidth: (pct == null ? 0 : Math.min(pct, 100)) + "%",
        barColor: m.color,
        barGlow: "none",
        contribStr: contrib.toFixed(2) + "%",
        statusColor: pct == null ? "var(--text-faint)" : pct >= 100 ? "var(--green)" : pct >= 80 ? "var(--amber)" : "var(--red)",
        statusIcon: pct == null ? "–" : pct >= 100 ? "▲" : pct >= 80 ? "●" : "▼",
        statusLabel: pct == null ? "Chưa có DL" : pct >= 100 ? "Vượt KPI" : pct >= 80 ? "Đang đuổi" : "Chưa đạt",
      };
    });

    const validPct = M.map((m) => m.pct).filter((v) => v != null);
    const avgPct = validPct.length ? validPct.reduce((s, v) => s + v, 0) / validPct.length : 0;
    const rating = validPct.length ? Math.max(45, Math.min(99, Math.round(48 + avgPct * 0.35))) : 50;
    const tier =
      rating >= 90 ? { label: "ELITE", color: "var(--amber)", bg: "var(--amber)" } :
      rating >= 80 ? { label: "STAR", color: "var(--accent)", bg: "var(--accent)" } :
      rating >= 70 ? { label: "PRO", color: "var(--cyan)", bg: "var(--cyan)" } :
      rating >= 60 ? { label: "PROSPECT", color: "var(--cyan)", bg: "var(--cyan)" } :
      { label: "ROOKIE", color: "var(--text-faint)", bg: "var(--text-faint)" };

    const coverage = (Math.max(...M.map((m) => m.nMonths)) / Math.max(rangeEnd - rangeStart, 1)) * 100;
    const contribAvg = M.reduce((s, m) => s + parseFloat(m.contribStr), 0) / 3;
    const norm = (v) => Math.max(0, Math.min(100, v));
    const axes = [
      { label: "GMV", val: norm(M[0].pct || 0) },
      { label: "Revenue", val: norm(M[1].pct || 0) },
      { label: "GP", val: norm(M[2].pct || 0) },
      { label: "Đóng góp", val: norm(contribAvg * 3) },
      { label: "Độ phủ", val: norm(coverage) },
      { label: "Tổng", val: norm(avgPct) },
    ];

    return {
      ...person,
      metricRows: M,
      rating,
      tier,
      axes,
      overallPctStr: validPct.length ? avgPct.toFixed(0) + "%" : "—",
      contribAvgStr: contribAvg.toFixed(2) + "%",
    };
  });

  const khoiTotals = {
    gmv: vnTy(sum(KHOI.gmv.plan)) + " Tỷ",
    dt: vn(sum(KHOI.dt.plan), 0) + " Tỷ",
    ln: vn(sum(KHOI.ln.plan), 0) + " Tỷ",
  };

  return { people, khoiTotals };
}

// ============================================================================
// BÁO CÁO DỊCH VỤ OTA
// ============================================================================
export function getOtaAgentOptions() {
  const seen = new Set();
  const opts = [];
  OTA_REPORTS.forEach((r) => {
    if (!seen.has(r.agent)) { seen.add(r.agent); opts.push({ value: r.agent, label: r.agent }); }
  });
  return opts;
}

export function getOtaPeriodOptions(agent) {
  return OTA_REPORTS.filter((r) => r.agent === agent).map((r) => ({ value: r.periodKey, label: r.periodLabel }));
}

export function getOtaReport(agent, periodKey) {
  const r =
    OTA_REPORTS.find((x) => x.agent === agent && x.periodKey === periodKey) ||
    OTA_REPORTS.find((x) => x.agent === agent) ||
    OTA_REPORTS[0];
  const dailyBookings = r.daily.map((d) => d.bookings);
  const dailyRevenue = r.daily.map((d) => d.revenue);
  const successRate = r.totalBookings > 0 ? (r.successfulBookings / r.totalBookings) * 100 : 0;
  return {
    agent: r.agent,
    agentCode: r.agentCode,
    periodKey: r.periodKey,
    periodLabel: r.periodLabel,
    labels: r.daily.map((d) => d.label),
    dailyBookings,
    dailyRevenue,
    kpiCards: [
      { label: "Total Bookings", val: vnInt(r.totalBookings), sub: "Tổng số đơn đặt" },
      { label: "Successful Bookings", val: vnInt(r.successfulBookings), sub: pctS_(successRate) + " tỷ lệ thành công" },
      { label: "Cancelled Bookings", val: vnInt(r.cancelledBookings), sub: "Đơn huỷ" },
      { label: "Total Revenue", val: vnInt(r.totalRevenue) + " đ", sub: "Doanh thu kỳ báo cáo" },
    ],
  };
}
function pctS_(n) {
  return n.toFixed(0) + "%";
}

export function getOtaMonthlyOverview() {
  const r = OTA_MONTHLY_OVERVIEW;
  const successRate = r.totalBookings > 0 ? (r.successfulBookings / r.totalBookings) * 100 : 0;
  return {
    labels: r.monthly.map((m) => m.label),
    monthlyBookings: r.monthly.map((m) => m.bookings),
    monthlyRevenue: r.monthly.map((m) => m.revenue),
    kpiCards: [
      { label: "Total Bookings", val: vnInt(r.totalBookings), sub: "Tổng số đơn đặt · cả năm" },
      { label: "Successful Bookings", val: vnInt(r.successfulBookings), sub: pctS_(successRate) + " tỷ lệ thành công" },
      { label: "Cancelled Bookings", val: vnInt(r.cancelledBookings), sub: "Đơn huỷ" },
      { label: "Total Revenue", val: vnInt(r.totalRevenue) + " đ", sub: "Doanh thu cả năm" },
    ],
  };
}

// ============================================================================
// BÁO CÁO DỊCH VỤ LOA THANH TOÁN
// ============================================================================
const LOA_STATUS_LABEL = { done: "Hoàn thành", processing: "Đang triển khai" };
const LOA_STATUS_COLOR = { done: "var(--green)", processing: "var(--amber)" };
const LOA_STATUS_BG = { done: "color-mix(in srgb, var(--green) 14%, transparent)", processing: "color-mix(in srgb, var(--amber) 14%, transparent)" };

export function getLoaReport() {
  const rows = LOA_SOURCES.map((s) => ({
    ...s,
    unitsStr: vnInt(s.units),
    revenueStr: vnInt(s.revenue) + " đ",
    grossProfitStr: vnInt(s.grossProfit) + " đ",
    statusLabel: LOA_STATUS_LABEL[s.status],
    statusColor: LOA_STATUS_COLOR[s.status],
    statusBg: LOA_STATUS_BG[s.status],
  }));
  const totalUnits = sum(LOA_SOURCES.map((s) => s.units));
  const totalRevenue = sum(LOA_SOURCES.map((s) => s.revenue));
  const totalGrossProfit = sum(LOA_SOURCES.map((s) => s.grossProfit));
  const doneCount = LOA_SOURCES.filter((s) => s.status === "done").length;
  const processingCount = LOA_SOURCES.filter((s) => s.status === "processing").length;

  return {
    rows,
    kpiCards: [
      { label: "Tổng nguồn KH", val: String(LOA_SOURCES.length), sub: "Đang theo dõi" },
      { label: "Thiết bị bán ra", val: vnInt(totalUnits), sub: "Cộng dồn tất cả nguồn" },
      { label: "Doanh thu (chưa VAT)", val: vnTy(totalRevenue / 1e9) + " Tỷ", sub: vn(totalGrossProfit / 1e6, 1) + " triệu lợi nhuận gộp" },
      { label: "Đang triển khai", val: `${processingCount} / ${LOA_SOURCES.length}`, sub: `${doneCount} nguồn đã hoàn thành` },
    ],
    totalUnitsStr: vnInt(totalUnits),
    totalRevenueStr: vnInt(totalRevenue) + " đ",
    totalGrossProfitStr: vnInt(totalGrossProfit) + " đ",
  };
}

// ============================================================================
// SHARED HELPERS — Kênh bán / Cộng tác viên (dữ liệu dạng "1 dòng = 1 KH/tháng")
// ============================================================================
function monthSortKey(thang) {
  const [m, y] = thang.split("/").map(Number);
  return y * 12 + m;
}
function monthLabelShort(thang) {
  const [m, y] = thang.split("/");
  return `T${m}/${y.slice(2)}`;
}
function sortedMonths(rows) {
  const set = new Set(rows.map((r) => r.thang));
  return [...set].sort((a, b) => monthSortKey(a) - monthSortKey(b));
}
// VND thô (không phải đơn vị tỷ) → chuỗi hiển thị gọn theo tỷ/triệu/đồng.
function fmtVND(v) {
  if (v == null) return "–";
  const abs = Math.abs(v);
  if (abs >= 1e9) return vnLoc(v / 1e9, 2) + " tỷ";
  if (abs >= 1e6) return vnLoc(v / 1e6, 1) + " triệu";
  return vnInt(v) + " đ";
}

// ============================================================================
// BÁO CÁO QUẢN LÝ KÊNH BÁN — nguồn: CHANNEL_SALES (sheet "Kênh bán")
// ============================================================================
export const CHANNEL_LABELS = { KHCN: "Khách hàng cá nhân (KHCN)", KHDN: "Khách hàng doanh nghiệp (KHDN)" };
export const CHANNEL_COLORS = { KHCN: "var(--accent)", KHDN: "var(--green)" };

export const CHANNEL_OPTIONS = [
  { value: "all", label: "Tất cả kênh" },
  { value: "KHCN", label: CHANNEL_LABELS.KHCN },
  { value: "KHDN", label: CHANNEL_LABELS.KHDN },
];

export function getChannelReport() {
  const totalRevenue = sum(CHANNEL_SALES.map((r) => r.doanhThu));
  const totalProfit = sum(CHANNEL_SALES.map((r) => r.loiNhuan));
  const months = sortedMonths(CHANNEL_SALES);

  const channels = ["KHCN", "KHDN"].map((key) => {
    const rows = CHANNEL_SALES.filter((r) => r.kenh === key);
    const revenue = sum(rows.map((r) => r.doanhThu));
    const quantity = sum(rows.map((r) => r.soLuong));
    const profit = sum(rows.map((r) => r.loiNhuan));
    const commission = sum(rows.map((r) => r.hoaHong || 0));
    const uniqueCustomers = new Set(rows.map((r) => r.khachHang)).size;
    const rowMonths = rows.map((r) => r.thang).sort((a, b) => monthSortKey(a) - monthSortKey(b));
    const share = totalRevenue > 0 ? (revenue / totalRevenue) * 100 : 0;
    const margin = revenue > 0 ? (profit / revenue) * 100 : 0;
    const avgRevenue = uniqueCustomers > 0 ? revenue / uniqueCustomers : 0;
    return {
      key,
      label: CHANNEL_LABELS[key],
      color: CHANNEL_COLORS[key],
      customerCount: rows.length,
      uniqueCustomers,
      quantity,
      revenue,
      profit,
      commission,
      revenueStr: fmtVND(revenue),
      profitStr: fmtVND(profit),
      commissionStr: fmtVND(commission),
      avgRevenueStr: fmtVND(avgRevenue),
      shareStr: vn(share, 1) + "%",
      sharePct: share,
      marginStr: vn(margin, 1) + "%",
      marginPct: margin,
      firstMonthLabel: monthLabelShort(rowMonths[0]),
      lastMonthLabel: monthLabelShort(rowMonths[rowMonths.length - 1]),
      activeMonths: new Set(rowMonths).size,
    };
  });

  const monthlyTrend = months.map((m) => {
    const khcn = sum(CHANNEL_SALES.filter((r) => r.thang === m && r.kenh === "KHCN").map((r) => r.doanhThu));
    const khdn = sum(CHANNEL_SALES.filter((r) => r.thang === m && r.kenh === "KHDN").map((r) => r.doanhThu));
    return { label: monthLabelShort(m), khcn, khdn, total: khcn + khdn };
  });

  // Đà tăng trưởng: so tháng gần nhất có phát sinh với tháng liền trước.
  const nonZero = monthlyTrend.filter((m) => m.total > 0);
  const last = nonZero[nonZero.length - 1];
  const prev = nonZero[nonZero.length - 2];
  const momentum = prev && prev.total > 0 ? (last.total / prev.total - 1) * 100 : null;
  const leadChannel = channels.reduce((a, b) => (b.revenue > a.revenue ? b : a), channels[0]);
  const totalMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;

  return {
    channels,
    monthlyTrend,
    totalRevenue,
    totalRevenueStr: fmtVND(totalRevenue),
    totalProfitStr: fmtVND(totalProfit),
    totalMarginStr: vn(totalMargin, 1) + "%",
    totalUniqueCustomers: new Set(CHANNEL_SALES.map((r) => r.khachHang)).size,
    totalTransactions: CHANNEL_SALES.length,
    totalQuantity: sum(CHANNEL_SALES.map((r) => r.soLuong)),
    periodLabel: `${monthLabelShort(months[0])} – ${monthLabelShort(months[months.length - 1])}`,
    momentum,
    momentumStr: momentum == null ? null : (momentum >= 0 ? "+" : "") + vn(momentum, 1) + "%",
    peakMonthLabel: nonZero.reduce((a, b) => (b.total > a.total ? b : a), nonZero[0]).label,
    leadChannelLabel: leadChannel.label,
    leadChannelShareStr: leadChannel.shareStr,
  };
}

// Danh sách khách hàng chi tiết do 1 kênh giới thiệu (hoặc "all").
export function getChannelDetail(channelKey, query = "") {
  const q = query.trim().toLowerCase();
  const rows = channelKey === "all" ? CHANNEL_SALES : CHANNEL_SALES.filter((r) => r.kenh === channelKey);
  return rows
    .filter((r) => !q || r.khachHang.toLowerCase().indexOf(q) >= 0)
    .slice()
    .sort((a, b) => monthSortKey(b.thang) - monthSortKey(a.thang) || b.doanhThu - a.doanhThu)
    .map((r) => ({
      kenh: r.kenh,
      kenhLabel: CHANNEL_LABELS[r.kenh],
      kenhColor: CHANNEL_COLORS[r.kenh],
      khachHang: r.khachHang,
      thang: monthLabelShort(r.thang),
      soLuongStr: vnInt(r.soLuong),
      doanhThuStr: fmtVND(r.doanhThu),
      hoaHongStr: fmtVND(r.hoaHong),
      loiNhuanStr: fmtVND(r.loiNhuan),
    }));
}

export function getSingleChannelReport(channelKey) {
  const rows = CHANNEL_SALES.filter((r) => r.kenh === channelKey);
  const revenue = sum(rows.map((r) => r.doanhThu));
  const quantity = sum(rows.map((r) => r.soLuong));
  const commission = sum(rows.map((r) => r.hoaHong || 0));
  const uniqueCustomers = new Set(rows.map((r) => r.khachHang)).size;
  const months = sortedMonths(rows);
  const avgRevenue = uniqueCustomers > 0 ? revenue / uniqueCustomers : 0;

  const monthlyTrend = months.map((m) => {
    const mRows = rows.filter((r) => r.thang === m);
    return {
      label: monthLabelShort(m),
      revenue: sum(mRows.map((r) => r.doanhThu)),
      quantity: sum(mRows.map((r) => r.soLuong)),
      customers: new Set(mRows.map((r) => r.khachHang)).size,
    };
  });

  const nonZero = monthlyTrend.filter((m) => m.revenue > 0);
  const last = nonZero[nonZero.length - 1];
  const prev = nonZero[nonZero.length - 2];
  const momentum = prev && prev.revenue > 0 ? (last.revenue / prev.revenue - 1) * 100 : null;

  const topCustomers = Object.values(
    rows.reduce((acc, r) => {
      if (!acc[r.khachHang]) acc[r.khachHang] = { name: r.khachHang, revenue: 0, quantity: 0, months: new Set() };
      acc[r.khachHang].revenue += r.doanhThu;
      acc[r.khachHang].quantity += r.soLuong;
      acc[r.khachHang].months.add(r.thang);
      return acc;
    }, {})
  )
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 10)
    .map((c, i) => ({
      rank: i + 1,
      name: c.name,
      revenueStr: fmtVND(c.revenue),
      revenue: c.revenue,
      quantityStr: vnInt(c.quantity),
      months: c.months.size,
      sharePct: revenue > 0 ? (c.revenue / revenue) * 100 : 0,
    }));

  return {
    key: channelKey,
    label: CHANNEL_LABELS[channelKey],
    color: CHANNEL_COLORS[channelKey],
    revenue,
    revenueStr: fmtVND(revenue),
    commissionStr: fmtVND(commission),
    avgRevenueStr: fmtVND(avgRevenue),
    uniqueCustomers,
    quantity,
    monthlyTrend,
    topCustomers,
    momentum,
    momentumStr: momentum == null ? null : (momentum >= 0 ? "+" : "") + vn(momentum, 1) + "%",
    periodLabel: months.length > 0 ? `${monthLabelShort(months[0])} – ${monthLabelShort(months[months.length - 1])}` : "",
    peakMonth: nonZero.length > 0 ? nonZero.reduce((a, b) => (b.revenue > a.revenue ? b : a), nonZero[0]).label : "",
  };
}

// ============================================================================
// BÁO CÁO CỘNG TÁC VIÊN (NVKD) — nguồn: NVKD_SALES (sheet "NVKD")
// ============================================================================
export function getNvkdSummary() {
  const names = [...new Set(NVKD_SALES.map((r) => r.nvkd))];
  const totalRevenue = sum(NVKD_SALES.map((r) => r.doanhThu));
  const totalCommission = sum(NVKD_SALES.map((r) => r.hoaHong || 0));
  const totalProfit = sum(NVKD_SALES.map((r) => r.loiNhuanGop));
  const totalQuantity = sum(NVKD_SALES.map((r) => r.soLuong));
  const avgRevenue = names.length > 0 ? totalRevenue / names.length : 0;
  return {
    totalCtv: names.length,
    totalCustomers: NVKD_SALES.length,
    totalQuantity,
    totalRevenue,
    totalRevenueStr: fmtVND(totalRevenue),
    totalCommissionStr: fmtVND(totalCommission),
    totalProfitStr: fmtVND(totalProfit),
    avgRevenueStr: fmtVND(avgRevenue),
  };
}

// Xếp hạng: >=15% tổng doanh thu = Kim cương, >=5% = Vàng, >=1% = Bạc, else Đồng.
function ctvTier(sharePct) {
  if (sharePct >= 15) return { label: "KIM CƯƠNG", color: "var(--cyan)", bg: "var(--cyan)" };
  if (sharePct >= 5) return { label: "VÀNG", color: "var(--amber)", bg: "var(--amber)" };
  if (sharePct >= 1) return { label: "BẠC", color: "var(--text-dimmer)", bg: "var(--text-faint)" };
  return { label: "ĐỒNG", color: "var(--amber)", bg: "var(--amber)" };
}

// Bảng xếp hạng CTV: số KH giới thiệu, SL, doanh thu, hoa hồng — sắp theo doanh thu giảm dần.
export function getNvkdList() {
  const names = [...new Set(NVKD_SALES.map((r) => r.nvkd))];
  const totalRevenue = sum(NVKD_SALES.map((r) => r.doanhThu));
  const list = names
    .map((name) => {
      const rows = NVKD_SALES.filter((r) => r.nvkd === name);
      const revenue = sum(rows.map((r) => r.doanhThu));
      const commission = sum(rows.map((r) => r.hoaHong || 0));
      const profit = sum(rows.map((r) => r.loiNhuanGop));
      const quantity = sum(rows.map((r) => r.soLuong));
      const uniqueCustomers = new Set(rows.map((r) => r.khachHang)).size;
      const share = totalRevenue > 0 ? (revenue / totalRevenue) * 100 : 0;
      return {
        name,
        initials: name.split(/\s+/).slice(-2).map((w) => w[0]).join("").toUpperCase(),
        customerCount: rows.length,
        uniqueCustomers,
        quantity,
        revenue,
        commission,
        profit,
        share,
        shareStr: vn(share, 1) + "%",
        revenueStr: fmtVND(revenue),
        commissionStr: fmtVND(commission),
        profitStr: fmtVND(profit),
        tier: ctvTier(share),
      };
    })
    .sort((a, b) => b.revenue - a.revenue);
  const maxRevenue = list.length ? list[0].revenue : 1;
  return list.map((n, i) => ({ ...n, rank: i + 1, revenueBarPct: maxRevenue > 0 ? (n.revenue / maxRevenue) * 100 : 0 }));
}

export const NVKD_OPTIONS = [{ value: "all", label: "Tất cả CTV" }, ...getNvkdList().map((n) => ({ value: n.name, label: n.name }))];

export function getNvkdMonthlyTrend() {
  const months = sortedMonths(NVKD_SALES);
  return months.map((m) => ({
    label: monthLabelShort(m),
    revenue: sum(NVKD_SALES.filter((r) => r.thang === m).map((r) => r.doanhThu)),
  }));
}

// Danh sách khách hàng chi tiết do 1 CTV giới thiệu (hoặc "all").
export function getNvkdDetail(name, query = "") {
  const q = query.trim().toLowerCase();
  const rows = name === "all" ? NVKD_SALES : NVKD_SALES.filter((r) => r.nvkd === name);
  return rows
    .filter((r) => !q || r.khachHang.toLowerCase().indexOf(q) >= 0)
    .slice()
    .sort((a, b) => monthSortKey(b.thang) - monthSortKey(a.thang) || b.doanhThu - a.doanhThu)
    .map((r) => ({
      nvkd: r.nvkd,
      khachHang: r.khachHang,
      thang: monthLabelShort(r.thang),
      soLuongStr: vnInt(r.soLuong),
      doanhThuStr: fmtVND(r.doanhThu),
      hoaHongStr: fmtVND(r.hoaHong),
      loiNhuanGopStr: fmtVND(r.loiNhuanGop),
    }));
}

// ============================================================================
// BÁO CÁO P&L THEO NHÓM SẢN PHẨM
// ============================================================================
const MONTH_LABELS_7 = ["T1", "T2", "T3", "T4", "T5", "T6", "T7"];

function pnlSum(arr) { return arr.reduce((a, b) => a + b, 0); }
function pnlMargin(profit, revenue) { return revenue > 0 ? (profit / revenue) * 100 : 0; }
function pnlMoM(arr, idx) {
  if (idx <= 0 || !arr[idx - 1]) return null;
  return ((arr[idx] - arr[idx - 1]) / Math.abs(arr[idx - 1])) * 100;
}

function pnlFmt(v, d) { return v >= 1 || v <= -1 ? vnLoc(v, d || 1) : vnLoc(v, d || 2); }

function processSubItem(s) {
  const m = s.monthly;
  const N = m.revenue.length;
  const totalRevenue = pnlSum(m.revenue);
  const totalGrossProfit = pnlSum(m.grossProfit);
  const totalNetProfit = pnlSum(m.netProfit);
  const totalMerchants = m.merchants ? m.merchants[N - 1] : 0;
  const grossMargin = pnlMargin(totalGrossProfit, totalRevenue);
  const netMargin = pnlMargin(totalNetProfit, totalRevenue);
  return {
    ...s, totalRevenue, totalGrossProfit, totalNetProfit, totalMerchants,
    grossMargin, netMargin,
    totalRevenueStr: pnlFmt(totalRevenue),
    totalGrossProfitStr: pnlFmt(totalGrossProfit),
    totalNetProfitStr: pnlFmt(totalNetProfit),
    grossMarginStr: vn(grossMargin, 1) + "%",
    netMarginStr: vn(netMargin, 1) + "%",
    labels: MONTH_LABELS_7,
  };
}

export function getPnlReport() {
  const products = PNL_PRODUCTS.map((p) => {
    const m = p.monthly;
    const N = m.revenue.length;
    const totalRevenue = pnlSum(m.revenue);
    const totalCogs = pnlSum(m.cogs);
    const totalGrossProfit = pnlSum(m.grossProfit);
    const totalOpex = pnlSum(m.opex);
    const totalNetProfit = pnlSum(m.netProfit);
    const totalGMV = pnlSum(m.gmv);
    const totalMerchants = m.merchants[N - 1];
    const totalTransactions = pnlSum(m.transactions);

    const grossMargin = pnlMargin(totalGrossProfit, totalRevenue);
    const netMargin = pnlMargin(totalNetProfit, totalRevenue);
    const cogsRatio = totalRevenue > 0 ? (totalCogs / totalRevenue) * 100 : 0;
    const opexRatio = totalRevenue > 0 ? (totalOpex / totalRevenue) * 100 : 0;

    const revenueTarget = p.targets.revenue;
    const gpTarget = p.targets.grossProfit;
    const npTarget = p.targets.netProfit;
    const revPct = revenueTarget > 0 ? (totalRevenue / revenueTarget) * 100 : 0;
    const gpPct = gpTarget > 0 ? (totalGrossProfit / gpTarget) * 100 : 0;
    const npPct = npTarget > 0 ? (totalNetProfit / npTarget) * 100 : 0;

    const revRunrate = N > 0 ? (totalRevenue / N) * 12 : 0;
    const gpRunrate = N > 0 ? (totalGrossProfit / N) * 12 : 0;
    const npRunrate = N > 0 ? (totalNetProfit / N) * 12 : 0;

    const lastRevMoM = pnlMoM(m.revenue, N - 1);
    const lastGpMoM = pnlMoM(m.grossProfit, N - 1);

    const monthlyGrossMargin = m.revenue.map((r, i) => pnlMargin(m.grossProfit[i], r));
    const monthlyNetMargin = m.revenue.map((r, i) => pnlMargin(m.netProfit[i], r));

    const waterfall = [
      { label: "Doanh thu", value: totalRevenue, type: "revenue" },
      { label: "COGS", value: -totalCogs, type: "cost" },
      { label: "LN gộp", value: totalGrossProfit, type: "subtotal" },
      { label: "OPEX", value: -totalOpex, type: "cost" },
      { label: "LN ròng", value: totalNetProfit, type: "total" },
    ];

    // Process sub-items for expandable "Dịch vụ khác" detail
    const processedSubItems = (p.subItems || []).map(processSubItem);

    return {
      ...p,
      totalRevenue, totalCogs, totalGrossProfit, totalOpex, totalNetProfit,
      totalGMV, totalMerchants, totalTransactions,
      grossMargin, netMargin, cogsRatio, opexRatio,
      revPct, gpPct, npPct,
      revRunrate, gpRunrate, npRunrate,
      lastRevMoM, lastGpMoM,
      monthlyGrossMargin, monthlyNetMargin,
      waterfall,
      subItems: processedSubItems,
      labels: MONTH_LABELS_7,
      totalRevenueStr: pnlFmt(totalRevenue),
      totalGrossProfitStr: pnlFmt(totalGrossProfit),
      totalNetProfitStr: pnlFmt(totalNetProfit),
      grossMarginStr: vn(grossMargin, 1) + "%",
      netMarginStr: vn(netMargin, 1) + "%",
      revPctStr: vn(revPct, 1) + "%",
    };
  });

  const consolidatedRevenue = pnlSum(products.map((p) => p.totalRevenue));
  const consolidatedGP = pnlSum(products.map((p) => p.totalGrossProfit));
  const consolidatedNP = pnlSum(products.map((p) => p.totalNetProfit));
  const consolidatedGrossMargin = pnlMargin(consolidatedGP, consolidatedRevenue);
  const consolidatedNetMargin = pnlMargin(consolidatedNP, consolidatedRevenue);

  const consolidatedMonthly = MONTH_LABELS_7.map((label, i) => ({
    label,
    revenue: pnlSum(products.map((p) => p.monthly.revenue[i])),
    grossProfit: pnlSum(products.map((p) => p.monthly.grossProfit[i])),
    netProfit: pnlSum(products.map((p) => p.monthly.netProfit[i])),
  }));

  return {
    products,
    consolidatedRevenue,
    consolidatedGP,
    consolidatedNP,
    consolidatedGrossMargin,
    consolidatedNetMargin,
    consolidatedMonthly,
    consolidatedRevenueStr: pnlFmt(consolidatedRevenue),
    consolidatedGPStr: pnlFmt(consolidatedGP),
    consolidatedNPStr: pnlFmt(consolidatedNP),
    consolidatedGrossMarginStr: vn(consolidatedGrossMargin, 1) + "%",
    consolidatedNetMarginStr: vn(consolidatedNetMargin, 1) + "%",
  };
}
