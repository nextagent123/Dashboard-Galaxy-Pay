"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { f, fpct, marginText, marginTone } from "@/lib/kh2027/calc";
import { MONTHS } from "@/lib/kh2027/model";

export const KH27_TABS = [
  { href: "/kh2027", label: "Tổng quan", sec: "Theo dõi" },
  { href: "/kh2027/nhom", label: "Theo nhóm" },
  { href: "/kh2027/pipeline", label: "Pipeline go-live" },
  { href: "/kh2027/dau-vao", label: "Đầu vào: Sơ đồ luồng", sec: "Quản lý đầu vào" },
  { href: "/kh2027/dau-vao/danh-muc", label: "Danh mục đầu vào" },
  { href: "/kh2027/dau-vao/tien-do", label: "Tiến độ đầu vào" },
  { href: "/kh2027/phan-quyen", label: "Phân quyền", sec: "Quản trị" },
];

export function Kh27Nav() {
  const path = usePathname();
  const ref = useRef(null);
  // Trên điện thoại thanh tab cuộn ngang: đưa tab đang mở vào giữa.
  useEffect(() => {
    const nav = ref.current;
    const on = nav?.querySelector("a.on");
    if (!on) return;
    const n = nav.getBoundingClientRect();
    const a = on.getBoundingClientRect();
    nav.scrollLeft += a.left - n.left - (n.width - a.width) / 2;
  }, [path]);
  return (
    <nav ref={ref} className="k7-nav" aria-label="Kế hoạch 2027">
      {KH27_TABS.map((t) => {
        const on = t.href === "/kh2027" || t.href === "/kh2027/dau-vao" ? path === t.href : path.startsWith(t.href);
        return (
          <span key={t.href} className="k7-navitem">
            {t.sec && t.href !== "/kh2027" && <span className="k7-navsep" aria-hidden="true" />}
            <Link href={t.href} className={on ? "on" : ""} aria-current={on ? "page" : undefined}>
              {t.label}
            </Link>
          </span>
        );
      })}
    </nav>
  );
}

export function Head({ eyebrow, title, sub, children }) {
  return (
    <div className="k7-head">
      <div>
        {eyebrow && <div className="k7-eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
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
      <div className="l">{label}</div>
      <div className="v">{value}</div>
      {sub && <div className="s">{sub}</div>}
    </div>
  );
}

export function Card({ title, cap, right, children, className = "", style }) {
  return (
    <section className={`k7-card ${className}`} style={style}>
      {(title || right) && (
        <div className="k7-card-head">
          <div>
            {title && <h3>{title}</h3>}
            {cap && <div className="k7-cap">{cap}</div>}
          </div>
          {right}
        </div>
      )}
      {children}
    </section>
  );
}

// Biểu đồ tròn (conic-gradient) + chú thích.
export function Donut({ items, unit = "tỷ đồng", label }) {
  const tot = items.reduce((a, x) => a + x.value, 0);
  let acc = 0;
  const list = items.filter((x) => x.value > 0).sort((a, b) => b.value - a.value);
  const stops = list.map((x) => {
    const from = (acc / tot) * 100;
    acc += x.value;
    return `${x.color} ${from.toFixed(2)}% ${((acc / tot) * 100).toFixed(2)}%`;
  });
  return (
    <div className="k7-donut">
      <div
        className="k7-ring"
        role="img"
        aria-label={`${label}: ${list.map((x) => `${x.name} ${fpct(x.value / tot)}`).join(", ")}`}
        style={{ background: tot > 0 ? `conic-gradient(${stops.join(",")})` : "var(--sunken)" }}
      >
        <div className="hole">
          <b>{f(tot)}</b>
          <span>{unit}</span>
        </div>
      </div>
      <div className="k7-legend">
        {list.map((x) => (
          <div key={x.name}>
            <i style={{ background: x.color }} />
            <span>{x.name}</span>
            <b>{f(x.value)}</b>
            <span className="p">{fpct(x.value / tot)}</span>
          </div>
        ))}
        {!list.length && <span className="k7-note">Chưa có dữ liệu</span>}
      </div>
    </div>
  );
}

const TONE_COLOR = { good: "var(--green)", warn: "var(--amber)", bad: "var(--red)", muted: "var(--text-faint)" };
export const toneColor = (t) => TONE_COLOR[t] || TONE_COLOR.muted;

export function MarginBars({ rows, avg, maxM = 0.35 }) {
  return (
    <div className="k7-margins">
      {rows.map((r) => {
        const tone = marginTone(r.m);
        return (
          <div className="k7-mrow" key={r.name}>
            <div className="nm">
              <i style={{ background: r.color }} />
              <span>{r.name}</span>
            </div>
            <div className="trk">
              <span style={{ width: `${Math.min(100, ((r.m || 0) / maxM) * 100).toFixed(1)}%`, background: toneColor(tone) }} />
              {avg != null && <em style={{ left: `${((avg / maxM) * 100).toFixed(1)}%` }} title={`Bình quân ${marginText(avg)}`} />}
            </div>
            <b style={{ color: toneColor(tone), textAlign: "right" }}>{marginText(r.m)}</b>
            <span className="det">
              LN {f(r.ln)} / DT {f(r.dt)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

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
            <g key={i}>
              <rect x={x + bw * 0.18} width={bw * 0.3} y={y(v)} height={Math.max(0, y(0) - y(v))} rx="3" fill={color} opacity="0.22">
                <title>{`T${i + 1} · KH ${f(v)} ${unit}`}</title>
              </rect>
              {a != null && (
                <rect x={x + bw * 0.52} width={bw * 0.3} y={y(a)} height={Math.max(0, y(0) - y(a))} rx="3" fill={color}>
                  <title>{`T${i + 1} · TH ${f(a)} ${unit}`}</title>
                </rect>
              )}
              <text x={x + bw / 2} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--text-faint)">
                T{i + 1}
              </text>
            </g>
          );
        })}
      </svg>
      <div style={{ display: "flex", gap: 14, fontSize: 12, color: "var(--text-dim)", marginTop: 6 }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <i style={{ width: 12, height: 12, borderRadius: 3, background: color, opacity: 0.22 }} /> Kế hoạch{cumulative ? " lũy kế" : ""}
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <i style={{ width: 12, height: 12, borderRadius: 3, background: color }} /> Thực hiện{cumulative ? " lũy kế" : ""}
        </span>
      </div>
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
