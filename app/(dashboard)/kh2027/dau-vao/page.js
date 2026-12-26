"use client";

import { useMemo, useState } from "react";
import { useDauVao } from "@/lib/dauvao2027/useDauVao";
import { STATUSES, STATUS_BY_KEY, goliveMonth } from "@/lib/dauvao2027/data";
import { Card, Head, Kh27Nav, Loading } from "@/components/kh2027/ui";
import { EditModal, StatusDot } from "@/components/dauvao2027/ui";
import FlowMap from "@/components/dauvao2027/FlowMap";

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);
const ORDER = Object.fromEntries(STATUSES.map((s, i) => [s.key, i]));
const byStatus = (a, b) => ORDER[a.status] - ORDER[b.status];

function missingOf(it) {
  return [!it.target && "mục tiêu", !it.kb && "kịch bản", !it.golive && "mốc go-live"].filter(Boolean);
}

export default function DauVaoFlow() {
  const d = useDauVao();
  const [edit, setEdit] = useState(null);
  const [filter, setFilter] = useState(null); // { kind: "status" | "month", v }
  const items = d.items;
  const shown = useMemo(() => {
    if (!items || !filter) return items || [];
    return items.filter((x) => (filter.kind === "status" ? x.status === filter.v : goliveMonth(x.golive) === filter.v));
  }, [items, filter]);
  if (!items) return <div className="k7"><Kh27Nav /><Loading error={d.error} /></div>;

  const toggle = (kind, v) => setFilter(filter?.kind === kind && filter.v === v ? null : { kind, v });
  const isOn = (kind, v) => filter?.kind === kind && filter.v === v;
  const onEdit = d.isAdmin ? setEdit : null;

  const partners = Object.entries(Object.groupBy ? Object.groupBy(items, (x) => x.partner) : items.reduce((o, x) => ({ ...o, [x.partner]: [...(o[x.partner] || []), x] }), {}))
    .map(([key, list]) => ({ key, list: [...list].sort(byStatus) }))
    .sort((a, b) => b.list.length - a.list.length || a.key.localeCompare(b.key, "vi"));
  const missing = items.filter((x) => x.status !== "golive" && missingOf(x).length).sort((a, b) => missingOf(b).length - missingOf(a).length);
  const dated = items.filter((x) => goliveMonth(x.golive)).length;

  return (
    <div className="k7">
      <Kh27Nav />
      <Head title="Chiến lược quản lý đầu vào 2027" sub="Tiền vào Galaxy Pay qua ngân hàng nào, đối tác nào và phục vụ dự án nào" />

      {d.error && <div className="k7-alert bad">Không đồng bộ được dữ liệu mới nhất: {d.error}</div>}

      <section className="k7-card dv-sum" aria-label="Tổng quan tiến độ">
        <div className="dv-sum-status">
          <h3>{items.length} dự án đầu vào</h3>
          <div className="dv-meter">
            {STATUSES.map((s) => {
              const n = items.filter((x) => x.status === s.key).length;
              if (!n) return null;
              return (
                <button key={s.key} type="button" className={`${s.key} ${filter && !isOn("status", s.key) ? "off" : ""}`} style={{ flexGrow: n }} aria-pressed={isOn("status", s.key)} onClick={() => toggle("status", s.key)}>
                  <span className="cells" aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i} />)}</span>
                  <strong>{n}</strong>
                  <span className="lb">{s.label}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="dv-sum-months">
          <h3>{dated} dự án có mốc go-live trong 2027</h3>
          <div className="dv-months">
            {MONTHS.map((m) => {
              const list = items.filter((x) => goliveMonth(x.golive) === m).sort(byStatus);
              return (
                <button key={m} type="button" disabled={!list.length} className={filter && !isOn("month", m) ? "off" : ""} aria-pressed={isOn("month", m)} aria-label={`Tháng ${m}: ${list.length} dự án`} title={list.map((x) => x.project).join("\n") || undefined} onClick={() => toggle("month", m)}>
                  <span className="stack">{list.map((x) => <StatusDot key={x.id} status={x.status} />)}</span>
                  <span className="m">T{m}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <Card
        title="Sơ đồ luồng đầu vào"
        cap={d.isAdmin ? "Rê chuột để xem đường đi của từng dự án. Bấm vào dự án để cập nhật." : "Rê chuột để xem đường đi của từng dự án."}
        right={filter && (
          <button type="button" className="k7-btn sm" onClick={() => setFilter(null)}>
            {filter.kind === "status" ? STATUS_BY_KEY[filter.v].label : `Go-live T${filter.v}/2027`}: {shown.length} dự án. Bỏ lọc
          </button>
        )}
      >
        <FlowMap items={shown} onEdit={onEdit} />
      </Card>

      <div className="k7-grid2 dv-bottom">
        <Card title="Dự án theo đối tác" cap="Mỗi chấm là một dự án, màu theo tiến độ">
          <ul className="dv-partners">
            {partners.map((p) => (
              <li key={p.key}>
                <span>{p.key}</span>
                <span className="dots">{p.list.map((x) => <span key={x.id} title={`${x.project} (${STATUS_BY_KEY[x.status].label})`}><StatusDot status={x.status} /></span>)}</span>
                <b>{p.list.length}</b>
              </li>
            ))}
          </ul>
        </Card>
        <Card title={`${missing.length} dự án còn thiếu thông tin`} cap="Cần chốt thêm để theo dõi được kết quả">
          <ul className="dv-missing">
            {missing.map((it) => (
              <li key={it.id}>
                <div>
                  <b>{it.project}</b>
                  <small>{it.partner}{it.note ? `. ${it.note}` : ""}</small>
                </div>
                <span>Thiếu {missingOf(it).join(", ")}</span>
                {onEdit && <button type="button" className="k7-btn sm" onClick={() => onEdit(it)} aria-label={`Bổ sung ${it.project}`}>Bổ sung</button>}
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {edit && <EditModal it={edit} onClose={() => setEdit(null)} onSave={d.update} />}
    </div>
  );
}
