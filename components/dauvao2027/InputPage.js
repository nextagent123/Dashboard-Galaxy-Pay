"use client";

import { Fragment, useMemo, useState } from "react";
import { useDauVao } from "@/lib/dauvao2027/useDauVao";
import { FLOWS, STATUSES, STATUS_BY_KEY, goliveLabel, goliveMonth } from "@/lib/dauvao2027/data";
import { Card, Head, Loading, Seg } from "@/components/kh2027/ui";
import { tip } from "@/components/ui/HoverTip";
import { EditModal, FlowBadge, KbTag, MaLink, StatusDot, StatusPill } from "./ui";
import FlowMap from "./FlowMap";
import FlowShow from "./FlowShow";
import { inputTip } from "./inputTip";

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);
const ORDER = Object.fromEntries(STATUSES.map((s, i) => [s.key, i]));
const byStatus = (a, b) => ORDER[a.status] - ORDER[b.status];
const VIEWS = [["so-do", "Sơ đồ"], ["danh-sach", "Danh sách"], ["lich", "Lịch go-live"]];

function missingOf(it) {
  return [!it.target && "mục tiêu", !it.kb && "kịch bản", !it.golive && "mốc go-live"].filter(Boolean);
}

// Một danh mục đầu vào, ba cách xem. Bộ lọc phía trên áp dụng cho cả ba.
export default function InputPage({ start = "so-do" }) {
  const d = useDauVao();
  const [view, setView] = useState(start);
  const [edit, setEdit] = useState(null);
  const [show, setShow] = useState(null); // trang mở đầu của khung trình bày
  const [filter, setFilter] = useState(null); // { kind: "status" | "month" | "missing", v }
  const items = d.items;
  const shown = useMemo(() => {
    if (!items || !filter) return items || [];
    return items.filter((x) =>
      filter.kind === "status" ? x.status === filter.v : filter.kind === "month" ? goliveMonth(x.golive) === filter.v : x.status !== "golive" && missingOf(x).length > 0
    );
  }, [items, filter]);
  if (!items) return <div className="k7"><Loading error={d.error} /></div>;

  const isOn = (kind, v) => filter?.kind === kind && filter.v === v;
  const toggle = (kind, v) => setFilter(isOn(kind, v) ? null : { kind, v });
  const onEdit = d.isAdmin ? setEdit : null;
  const missing = items.filter((x) => x.status !== "golive" && missingOf(x).length);
  const dated = items.filter((x) => goliveMonth(x.golive)).length;
  const done = items.filter((x) => x.golive === "2026").length;
  const filterLabel = !filter ? "" : filter.kind === "status" ? STATUS_BY_KEY[filter.v].label : filter.kind === "month" ? `Go-live T${filter.v}/2027` : "Thiếu thông tin";

  return (
    <div className="k7">
      <Head title="Quản lý đầu vào" sub="Tiền vào Galaxy Pay qua ngân hàng nào, đối tác nào và phục vụ dự án nào" />
      {d.error && <div className="k7-alert bad">Không đồng bộ được dữ liệu mới nhất: {d.error}</div>}

      <section className="k7-card dv-sum" aria-label="Lọc theo tiến độ và tháng">
        <div>
          <h3>{items.length} dự án đầu vào</h3>
          <div className="dv-meter">
            {STATUSES.map((s) => {
              const list = items.filter((x) => x.status === s.key);
              if (!list.length) return null;
              return (
                <button key={s.key} type="button" className={`${s.key} ${filter && !isOn("status", s.key) ? "off" : ""}`} style={{ flexGrow: list.length }} aria-pressed={isOn("status", s.key)} onClick={() => toggle("status", s.key)}>
                  <span className="cells" aria-hidden="true">{list.map((x) => <i key={x.id} {...inputTip(x)} />)}</span>
                  <strong>{list.length}</strong>
                  <span className="lb">{s.label}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <h3>{done} đã chạy từ 2026, {dated} có mốc 2027, {items.length - done - dated} chưa có mốc</h3>
          <div className="dv-months">
            {MONTHS.map((m) => {
              const list = items.filter((x) => goliveMonth(x.golive) === m).sort(byStatus);
              return (
                <button key={m} type="button" disabled={!list.length} className={filter && !isOn("month", m) ? "off" : ""} aria-pressed={isOn("month", m)} aria-label={`Tháng ${m}: ${list.length} dự án`} onClick={() => toggle("month", m)} {...(list.length ? tip({ t: `Go-live tháng ${m}/2027`, list: list.map((x) => `${x.project} (${x.partner})`) }) : {})}>
                  <span className="stack">{list.map((x) => <StatusDot key={x.id} status={x.status} />)}</span>
                  <span className="m">T{m}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="dv-bar">
          <p>Bấm vào tiến độ hoặc tháng để lọc.</p>
          {filter && <button type="button" className="k7-btn sm" onClick={() => setFilter(null)}>{filterLabel}: {shown.length} dự án. Bỏ lọc</button>}
          {missing.length > 0 && filter?.kind !== "missing" && (
            <button type="button" className="k7-btn sm" onClick={() => { setFilter({ kind: "missing" }); setView("danh-sach"); }}>Xem {missing.length} dự án thiếu thông tin</button>
          )}
        </div>
      </section>

      <Card
        title={{ "so-do": "Đường đi của dòng tiền", "danh-sach": "Danh sách đầu vào", lich: "Lịch go-live 2027" }[view]}
        cap={`${view === "so-do" ? "Rê chuột vào ngân hàng, đối tác hoặc dự án để thấy đường đi." : view === "lich" ? "Mỗi dòng là một dự án đầu vào." : "Mục tiêu, kịch bản, mốc và tiến độ của từng dự án."}${!d.isAdmin ? "" : view === "danh-sach" ? " Bấm Sửa để cập nhật." : " Bấm vào dự án để cập nhật."}`}
        right={
          <div className="dv-views">
            <button type="button" className="k7-btn" onClick={() => setShow(view === "lich" ? "lich" : "nh")}>Trình chiếu</button>
            {/* Bấm Sơ đồ là mở luôn khung trình bày, đóng lại thì về sơ đồ để cập nhật. */}
            <Seg label="Cách xem" value={view} onChange={(v) => { setView(v); if (v === "so-do") setShow("nh"); }} options={VIEWS} />
          </div>
        }
      >
        {view === "so-do" && <FlowMap items={shown} onEdit={onEdit} />}
        {view === "danh-sach" && <InputList items={shown} onEdit={onEdit} missing={filter?.kind === "missing"} />}
        {view === "lich" && <InputCalendar items={shown} onEdit={onEdit} />}
      </Card>

      {view === "danh-sach" && d.store?.hist?.length > 0 && <History hist={d.store.hist} />}
      {show && <FlowShow items={shown} note={filterLabel} start={show} onClose={() => setShow(null)} />}
      {edit && <EditModal it={edit} onClose={() => setEdit(null)} onSave={d.update} />}
    </div>
  );
}

function InputList({ items, onEdit, missing }) {
  const [flow, setFlow] = useState("all");
  const [q, setQ] = useState("");
  const kw = q.trim().toLowerCase();
  const rows = items.filter((x) => (flow === "all" || x.flow === flow) && (!kw || [x.bank, x.partner, x.project, x.ma, x.target, x.note].join(" ").toLowerCase().includes(kw)));
  return (
    <>
      <div className="dv-filters">
        <Seg label="Luồng" value={flow} onChange={setFlow} options={[["all", "Tất cả luồng"], ...FLOWS.map((f) => [f.key, f.label])]} />
        <input className="k7-input" placeholder="Tìm ngân hàng, đối tác, dự án…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Tìm kiếm" />
      </div>
      <div className="k7-tablewrap">
        <table className="k7-table dv-table">
          <thead>
            <tr>
              <th className="c">Luồng</th>
              <th>Ngân hàng hợp tác</th>
              <th>Đối tác trung gian</th>
              <th>Dự án triển khai</th>
              <th>Mục tiêu 2027</th>
              <th className="c">Kịch bản</th>
              <th>Mốc go-live</th>
              <th>Tiến độ</th>
              {onEdit && <th />}
            </tr>
          </thead>
          <tbody>
            {rows.map((it) => (
              <tr key={it.id}>
                <td className="c"><FlowBadge flow={it.flow} /></td>
                <td className="nw">{it.bank}</td>
                <td className="nw">{it.partner}</td>
                <td>
                  <b>{it.project}</b> <MaLink it={it} />
                  {missing && <div className="k7-cap dv-lack">Thiếu {missingOf(it).join(", ")}</div>}
                  {it.note && <div className="k7-cap">{it.note}</div>}
                </td>
                <td>{it.target || <span className="k7-dim">Chưa có</span>}</td>
                <td className="c"><KbTag kb={it.kb} /></td>
                <td className="nw">{it.golive ? goliveLabel(it.golive) : <span className="k7-dim">Chưa có</span>}</td>
                <td className="nw"><StatusPill status={it.status} /></td>
                {onEdit && <td><button type="button" className="k7-btn sm" onClick={() => onEdit(it)} aria-label={`Sửa ${it.project}`}>Sửa</button></td>}
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={9} className="c k7-dim">Không có dự án phù hợp bộ lọc.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="k7-cap" style={{ marginTop: 10 }}>
        Ví SDWO là dự án 3.4, Trace ID là dự án 3.2 trong Kế hoạch 2027. Trạm Công dân số theo dõi riêng, không đưa vào Kế hoạch 2027. Kiều hối Visa xếp theo HDBank. “GMV 2025” là số thực tế năm 2025, còn lại theo Kế hoạch 2027.
      </p>
    </>
  );
}

function InputCalendar({ items, onEdit }) {
  if (!items.length) return <div className="fm-empty">Không có dự án nào khớp bộ lọc này.</div>;
  return (
    <div className="k7-tablewrap">
      <table className="dv-gantt">
        <thead>
          <tr>
            <th className="l">Dự án</th>
            <th>2026</th>
            {MONTHS.map((m) => <th key={m}>T{m}</th>)}
            <th>Chưa có mốc</th>
          </tr>
        </thead>
        <tbody>
          {FLOWS.map((f) => {
            const list = items.filter((x) => x.flow === f.key);
            if (!list.length) return null;
            return (
              <Fragment key={f.key}>
                <tr className="dv-gsec"><td colSpan={15}>{f.long}</td></tr>
                {list.map((it) => {
                  const m = goliveMonth(it.golive);
                  const dot = <span className="dv-mk" {...inputTip(it)}><StatusDot status={it.status} /></span>;
                  return (
                    <tr key={it.id}>
                      <td className="l">
                        {onEdit ? <button type="button" className="dv-glabel" onClick={() => onEdit(it)}>{it.project}</button> : <span className="dv-glabel">{it.project}</span>}
                        <small>{it.bank === "Galaxy Pay Global" || it.bank.includes("trực tiếp") ? it.partner : `${it.bank}, ${it.partner}`}</small>
                      </td>
                      <td>{it.golive === "2026" && dot}</td>
                      {MONTHS.map((x) => <td key={x} className={Math.ceil(x / 3) % 2 ? "q" : ""}>{m === x && dot}</td>)}
                      <td>{!it.golive && dot}</td>
                    </tr>
                  );
                })}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function History({ hist }) {
  return (
    <Card title="Lịch sử cập nhật" cap="20 thay đổi gần nhất">
      <ul className="dv-todo">
        {hist.slice(0, 20).map((h, i) => (
          <li key={i}>
            <b>{new Date(h.at).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })}</b>
            <span>
              {h.name || h.by}, {h.project}: {h.changes.map((c) => `${LABEL[c.k] || c.k} ${show(c.k, c.from)} → ${show(c.k, c.to)}`).join("; ")}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

const LABEL = { status: "tiến độ", golive: "mốc", kb: "KB", target: "mục tiêu", note: "ghi chú" };
function show(k, v) {
  if (v == null || v === "") return "trống";
  if (k === "status") return STATUS_BY_KEY[v]?.label || v;
  if (k === "golive") return goliveLabel(v);
  return v;
}
