"use client";

import { useMemo, useState } from "react";
import { FLOWS, STATUSES, STATUS_BY_KEY, goliveLabel, goliveMonth } from "@/lib/dauvao2027/data";
import { KbTag, MaLink, StatusDot } from "./ui";
import { inputTip } from "./inputTip";
import { tip } from "@/components/ui/HoverTip";

// Sơ đồ tuyến: Galaxy Pay → ngân hàng → đối tác TGTT → dự án.
// Vị trí tính sẵn theo số dòng (không cần đo DOM) nên đường nối luôn khớp.
const ROW_H = 46;
const HEAD = 46;
const GAP = 14;
const TOP = 62;
const NODE = 34;
const X = { trunk: 24, bank: 72, bankW: 164, partner: 288, partnerW: 172, item: 512 };

function groupBy(list, key) {
  const out = [];
  for (const it of list) {
    const last = out[out.length - 1];
    if (last && last.key === it[key]) last.items.push(it);
    else out.push({ key: it[key], items: [it] });
  }
  return out;
}

const mid = (a) => (a[0].y + a[a.length - 1].y) / 2;
const curve = (x1, y1, x2, y2) => {
  const c = (x2 - x1) / 2;
  return `M${x1} ${y1}C${x1 + c} ${y1} ${x2 - c} ${y2} ${x2} ${y2}`;
};
// Nhánh rẽ ra từ trục chính, bo góc.
const branch = (y, x2) => `M${X.trunk} ${y - 14}Q${X.trunk} ${y} ${X.trunk + 14} ${y}H${x2}`;

function buildLayout(items, { row: ROW = ROW_H, heads: showHeads = true } = {}) {
  const heads = [], nodes = [], links = [], rows = [];
  let y = TOP;
  for (const f of FLOWS) {
    const list = items.filter((x) => x.flow === f.key);
    if (!list.length) continue;
    if (showHeads) {
      heads.push({ flow: f, y, n: list.length });
      y += HEAD;
    }
    const placed = list.map((it, i) => ({ it, y: y + i * ROW + ROW / 2 }));
    rows.push(...placed);
    const at = new Map(placed.map((p) => [p.it.id, p]));
    const direct = f.key === "tt";
    for (const b of groupBy(list, "bank")) {
      const partners = groupBy(b.items, "partner").map((p) => {
        const ps = p.items.map((it) => at.get(it.id));
        const py = mid(ps);
        const ids = p.items.map((it) => it.id);
        nodes.push({ id: `p-${f.key}-${b.key}-${p.key}`, kind: "partner", label: p.key, star: direct && p.key === "Mastercard", y: py, ids });
        ps.forEach((r) => links.push({ id: `i-${r.it.id}`, d: curve(X.partner + X.partnerW, py, X.item, r.y), ids: [r.it.id], status: r.it.status }));
        return { y: py, ids };
      });
      const ids = b.items.map((it) => it.id);
      if (direct) {
        partners.forEach((p, i) => links.push({ id: `d-${b.key}-${i}`, d: branch(p.y, X.partner), ids: p.ids }));
      } else {
        const by = mid(partners);
        nodes.push({ id: `b-${f.key}-${b.key}`, kind: "bank", label: b.key, y: by, ids });
        links.push({ id: `b-${f.key}-${b.key}`, d: branch(by, X.bank), ids });
        partners.forEach((p, i) => links.push({ id: `bp-${b.key}-${i}`, d: curve(X.bank + X.bankW, by, X.partner, p.y), ids: p.ids }));
      }
    }
    y += list.length * ROW + GAP;
  }
  const ends = links.filter((l) => l.d.startsWith(`M${X.trunk} `)).map((l) => Number(l.d.split(" ")[1].split("Q")[0]));
  return { heads, nodes, links, rows, height: y, trunkEnd: Math.max(TOP, ...ends) };
}

// Chiều cao sơ đồ, để khung trình bày tính tỉ lệ phóng.
export const mapHeight = (items, opt) => buildLayout(items, opt).height;

function Row({ it, onEdit, dim, on, ...rest }) {
  const m = goliveMonth(it.golive);
  return (
    <div className={`fm-item ${onEdit ? "edit" : ""} ${dim ? "dim" : ""} ${on ? "hot" : ""}`} {...inputTip(it)} {...rest}>
      <StatusDot status={it.status} />
      <div className="fm-main">
        <div className="fm-name">
          {onEdit ? (
            <button type="button" onClick={() => onEdit(it)} aria-label={`Cập nhật ${it.project}`}>{it.project}</button>
          ) : (
            <b>{it.project}</b>
          )}
          <MaLink it={it} />
        </div>
        <div className="fm-target">
          {it.target || it.note || "Chưa có mục tiêu"}
        </div>
      </div>
      <span className="fm-kb">{it.kb ? <KbTag kb={it.kb} /> : null}</span>
      <span className={`fm-when ${it.golive ? "" : "none"}`}>{m ? `T${m}/2027` : it.golive ? "Đang chạy" : "Chưa có mốc"}</span>
      <span className="sr-only">{STATUS_BY_KEY[it.status]?.label}, {goliveLabel(it.golive)}</span>
    </div>
  );
}

function nodeTip(n, items) {
  const list = items.filter((x) => n.ids.includes(x.id));
  return tip({ t: n.label, rows: STATUSES.map((s) => [s.label, list.filter((x) => x.status === s.key).length]).filter((r) => r[1]), list: list.map((x) => x.project), s: n.star ? "Đối tác chiến lược" : "" });
}

export default function FlowMap({ items, onEdit, row = ROW_H, heads = true }) {
  const L = useMemo(() => buildLayout(items, { row, heads }), [items, row, heads]);
  const [hover, setHover] = useState(null);
  const [pin, setPin] = useState(null);
  const pinned = pin ? L.nodes.find((n) => n.id === pin) : null;
  const active = hover || pinned?.ids || null;
  const isOn = (ids) => !!active && ids.some((id) => active.includes(id));
  const cls = (ids) => (active ? (isOn(ids) ? "hot" : "dim") : "");
  const track = (ids) => ({ onMouseEnter: () => setHover(ids), onMouseLeave: () => setHover(null) });

  if (!items.length) return <div className="fm-empty">Không có dự án nào khớp bộ lọc này.</div>;

  return (
    <>
      <div className="fm" style={{ height: L.height }}>
        <svg className="fm-lines" width={X.item} height={L.height} aria-hidden="true">
          {L.links.map((l) => (
            <path key={l.id} className={`fm-link ${l.status || ""} ${cls(l.ids)}`} d={l.d} />
          ))}
          <path className="fm-link trunk" d={`M${X.trunk} 40V${L.trunkEnd}`} />
        </svg>
        <div className="fm-hub">Galaxy Pay</div>
        <div className="fm-col" style={{ left: X.bank + 84 }}>Ngân hàng</div>
        <div className="fm-col" style={{ left: X.partner }}>Đối tác trung gian</div>
        <div className="fm-col" style={{ left: X.item }}>Dự án và mục tiêu</div>
        <div className="fm-col end">Go-live</div>

        {L.heads.map((h) => (
          <div key={h.flow.key} className="fm-sec" style={{ top: h.y }}>
            <b>{h.flow.long}</b>
            <span>{h.n} dự án</span>
          </div>
        ))}
        {L.nodes.map((n) => (
          <button
            key={n.id}
            type="button"
            className={`fm-node ${n.kind} ${cls(n.ids)}`}
            style={{ top: n.y - NODE / 2, height: NODE, left: n.kind === "bank" ? X.bank : X.partner, width: n.kind === "bank" ? X.bankW : X.partnerW }}
            aria-pressed={pin === n.id}
            {...nodeTip(n, items)}
            onClick={() => setPin(pin === n.id ? null : n.id)}
            {...track(n.ids)}
          >
            <span>{n.label}</span>
            {n.star && <em>Chiến lược</em>}
          </button>
        ))}
        {L.rows.map(({ it, y }) => (
          <div key={it.id} className="fm-slot" style={{ top: y - row / 2, height: row, left: X.item }}>
            <Row it={it} onEdit={onEdit} dim={!!active && !isOn([it.id])} on={isOn([it.id])} {...track([it.id])} />
          </div>
        ))}
      </div>

      {/* Màn hình nhỏ: cùng nội dung, xếp dọc theo luồng */}
      <div className="fm-stack">
        {FLOWS.map((f) => {
          const list = items.filter((x) => x.flow === f.key);
          if (!list.length) return null;
          return (
            <section key={f.key}>
              <h4>{f.long} <span>{list.length} dự án</span></h4>
              {groupBy(list, "bank").map((b) => groupBy(b.items, "partner").map((p) => (
                <div key={b.key + p.key} className="fm-group">
                  <div className="fm-route">{f.key === "tt" ? <b>{p.key}</b> : <><span>{b.key}</span><i aria-hidden="true" /><b>{p.key}</b></>}</div>
                  {p.items.map((it) => <Row key={it.id} it={it} onEdit={onEdit} />)}
                </div>
              )))}
            </section>
          );
        })}
      </div>
    </>
  );
}
