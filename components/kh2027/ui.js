"use client";

import { tip } from "@/components/ui/HoverTip";
import PageTitle from "@/components/ui/PageTitle";
import StatIcon from "@/components/ui/StatIcon";
import { f, fpct, marginText, marginTone } from "@/lib/kh2027/calc";
import { MONTHS } from "@/lib/kh2027/model";

export function Head({ eyebrow, title, sub, children }) {
  return (
    <div className="k7-head">
      <div>
        {eyebrow && <div className="k7-eyebrow">{eyebrow}</div>}
        <PageTitle>{title}</PageTitle>
        {sub && <div className="k7-sub">{sub}</div>}
      </div>
      {children && <div className="k7-tools">{children}</div>}
    </div>
  );
}

export function Seg({ value, options, onChange, label }) {
  return (
    <div className="k7-seg" role="group" aria-label={label}>
      {options.map(([k, l]) => (
        <button key={k} type="button" className={value === k ? "on" : ""} aria-pressed={value === k} onClick={() => onChange(k)}>
          {l}
        </button>
      ))}
    </div>
  );
}

export function KbToggle({ kb, setKb }) {
  return <Seg label="Kịch bản" value={kb} onChange={setKb} options={[["KB1", "KB1 · cam kết"], ["KB2", "KB2 · mở rộng"]]} />;
}

export function MonthSelect({ m, setM }) {
  return (
    <label className="k7-chip" style={{ padding: "4px 6px 4px 11px" }}>
      Tháng
      <select className="k7-select" value={m} onChange={(e) => setM(Number(e.target.value))} style={{ border: 0, padding: "4px 6px" }}>
        {MONTHS.map((x) => (
          <option key={x} value={x}>
            T{x}/2027
          </option>
        ))}
      </select>
    </label>
  );
}

export function Pill({ tone = "muted", children, dot, title }) {
  return (
    <span className={`k7-pill ${tone}`} title={title}>
      {dot && <span className="k7-dot" />}
      {children}
    </span>
  );
}

export function MarginPill({ m }) {
  return <Pill tone={marginTone(m)}>{marginText(m)}</Pill>;
}

export function StatusPill({ info }) {
  if (!info) return null;
  return (
    <Pill tone={info.tone} dot>
      {info.label}
    </Pill>
  );
}

export function PctPill({ v }) {
  if (v == null) return <span style={{ color: "var(--text-faint)" }}>–</span>;
  const tone = v >= 0.95 ? "good" : v >= 0.8 ? "warn" : "bad";
  return <Pill tone={tone}>{fpct(v)}</Pill>;
}

export function Kpi({ variant = "", label, value, sub }) {
  return (
    <div className={`k7-kpi ${variant}`}>
      <StatIcon label={label} />
      <div className="l">{label}</div>
      <div className="v">{value}</div>
      {sub && <div className="s">{sub}</div>}
    </div>
  );
}

export function Card({ title, cap, right, children, className = "", style }) {
  return (
    <section className="sec">
      {(title || right) && (
        <div className="sec__head">
          <div className="sec__text">
            {title && <h2>{title}</h2>}
            {cap && <p>{cap}</p>}
          </div>
          {right}
        </div>
      )}
      <div className={`k7-card ${className}`} style={style}>{children}</div>
    </section>
  );
}

// Thanh cơ cấu: mỗi đoạn là một nguồn, rê chuột để xem số.
export function ShareBar({ items, label, fmt = (v) => `${f(v)} tỷ`, name = "Doanh thu" }) {
  const list = items.filter((x) => x.value > 0);
  const tot = list.reduce((a, x) => a + x.value, 0);
  return (
    <div className="k7-share" role="img" aria-label={`${label}: ${list.map((x) => `${x.name} ${fpct(x.value / tot)}`).join(", ")}`}>
      {list.map((x) => (
        <span key={x.name} style={{ flexGrow: x.value, background: x.color }} {...tip({ t: x.name, c: x.color, rows: [[name, fmt(x.value)], ["Tỷ trọng", fpct(x.value / tot)], ...(x.rows || [])] })}>
          {x.value / tot > 0.3 ? x.name : ""}
        </span>
      ))}
    </div>
  );
}

const TONE_COLOR = { good: "var(--green)", warn: "var(--amber)", bad: "var(--red)", muted: "var(--text-faint)" };
export const toneColor = (t) => TONE_COLOR[t] || TONE_COLOR.muted;

export function Modal({ title, sub, onClose, children }) {
  return (
    <div className="k7-modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()} role="presentation">
      <div className="k7-modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="k7-modal-head">
          <div>
            <h3 style={{ margin: 0, fontSize: 17, fontWeight: 600, color: "var(--text)" }}>{title}</h3>
            {sub && <div className="k7-sub">{sub}</div>}
          </div>
          <button type="button" className="k7-btn sm" onClick={onClose} aria-label="Đóng">
            Đóng
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Loading({ error }) {
  return <div className="k7-empty">{error ? `Không tải được dữ liệu: ${error}` : "Đang tải dữ liệu Kế hoạch 2027…"}</div>;
}

// Biểu đồ KH vs TH 12 tháng: cột KH (nhạt) + cột TH (đậm), tùy chọn đường lũy kế.
export function PlanActualChart({ plan, act, height = 220, color = "var(--accent)", unit = "tỷ", cumulative = false }) {
  const P = cumulative ? cum(plan) : plan;
  const A = cumulative ? cumNull(act) : act;
  const max = Math.max(0.0001, ...P, ...A.filter((x) => x != null));
  const any = A.some((v) => v != null);
  const W = 720;
  const H = height;
  const pad = { l: 8, r: 8, t: 16, b: 26 };
  const bw = (W - pad.l - pad.r) / 12;
  const y = (v) => pad.t + (H - pad.t - pad.b) * (1 - v / max);
  return (
    <div style={{ overflowX: "auto" }}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", minWidth: 480, height: "auto", display: "block" }} role="img" aria-label="Kế hoạch so với thực hiện theo tháng">
        {[0.25, 0.5, 0.75, 1].map((t) => (
          <line key={t} x1={pad.l} x2={W - pad.r} y1={y(max * t)} y2={y(max * t)} stroke="var(--border-faint)" />
        ))}
        {P.map((v, i) => {
          const x = pad.l + i * bw;
          const a = A[i];
          return (
            <g key={i} className="k7-mcol" {...tip({ t: `Tháng ${i + 1}/2027`, rows: [["Kế hoạch", `${f(v)} ${unit}`], a != null && ["Thực hiện", `${f(a)} ${unit}`], a != null && v > 0 && ["Đạt", fpct(a / v), a / v >= 0.95 ? "good" : a / v >= 0.8 ? "warn" : "bad"]] })}>
              <rect className="hit" x={x + 2} width={bw - 4} y={0} height={H} rx="10" />
              <rect x={x + bw / 2 - (any ? 15 : 7)} width={any ? 13 : 14} y={y(v)} height={Math.max(0, y(0) - y(v))} rx="7" fill={color} opacity={any ? 0.25 : 0.55}>
              </rect>
              {a != null && (
                <rect x={x + bw / 2 + 2} width={13} y={y(a)} height={Math.max(0, y(0) - y(a))} rx="7" fill={color}>
                </rect>
              )}
              <text x={x + bw / 2} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--text-faint)">
                T{i + 1}
              </text>
            </g>
          );
        })}
      </svg>
      {any && <div style={{ display: "flex", gap: 14, fontSize: 12, color: "var(--text-dim)", marginTop: 6 }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <i style={{ width: 12, height: 12, borderRadius: 3, background: color, opacity: 0.22 }} /> Kế hoạch{cumulative ? " lũy kế" : ""}
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <i style={{ width: 12, height: 12, borderRadius: 3, background: color }} /> Thực hiện{cumulative ? " lũy kế" : ""}
        </span>
      </div>}
    </div>
  );
}
function cum(a) {
  let s = 0;
  return a.map((v) => (s += v || 0));
}
function cumNull(a) {
  let s = 0;
  let last = -1;
  a.forEach((v, i) => v != null && (last = i));
  return a.map((v, i) => (i <= last ? (s += v || 0) : null));
}
