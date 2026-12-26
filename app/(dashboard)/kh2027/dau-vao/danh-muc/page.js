"use client";

import { useState } from "react";
import { useDauVao } from "@/lib/dauvao2027/useDauVao";
import { FLOWS, STATUSES, goliveLabel } from "@/lib/dauvao2027/data";
import { Card, Head, Kh27Nav, Loading, Seg } from "@/components/kh2027/ui";
import { EditModal, FlowBadge, KbTag, MaLink, StatusPill } from "@/components/dauvao2027/ui";

export default function DauVaoList() {
  const d = useDauVao();
  const [flow, setFlow] = useState("all");
  const [status, setStatus] = useState("all");
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState(null);
  if (!d.items) return <div className="k7"><Kh27Nav /><Loading error={d.error} /></div>;

  const kw = q.trim().toLowerCase();
  const rows = d.items.filter(
    (x) =>
      (flow === "all" || x.flow === flow) &&
      (status === "all" || x.status === status) &&
      (!kw || [x.bank, x.partner, x.project, x.ma, x.target, x.note].join(" ").toLowerCase().includes(kw))
  );

  return (
    <div className="k7">
      <Kh27Nav />
      <Head title="Danh mục dự án đầu vào 2027" sub="Ngân hàng hợp tác → Đối tác TGTT → Dự án · mục tiêu, kịch bản, mốc go-live và tiến độ" />

      <Card
        title={`${rows.length} / ${d.items.length} dự án`}
        cap={d.isAdmin ? "Bấm “Sửa” để cập nhật tiến độ, mốc go-live, mục tiêu" : "Chỉ admin được cập nhật"}
        right={<input className="k7-input" style={{ maxWidth: 240 }} placeholder="Tìm ngân hàng, đối tác, dự án…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Tìm kiếm" />}
      >
        <div className="dv-filters">
          <Seg label="Luồng" value={flow} onChange={setFlow} options={[["all", "Tất cả luồng"], ...FLOWS.map((f) => [f.key, `${f.no} ${f.label}`])]} />
          <Seg label="Tiến độ" value={status} onChange={setStatus} options={[["all", "Mọi tiến độ"], ...STATUSES.map((s) => [s.key, s.label])]} />
        </div>
        <div className="k7-tablewrap">
          <table className="k7-table dv-table">
            <thead>
              <tr>
                <th className="c">Luồng</th>
                <th>Ngân hàng hợp tác</th>
                <th>Đối tác TGTT</th>
                <th>Dự án triển khai</th>
                <th>Mục tiêu 2027</th>
                <th className="c">KB</th>
                <th>Mốc go-live</th>
                <th>Tiến độ</th>
                {d.isAdmin && <th />}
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
                    {it.note && <div className="k7-cap">{it.note}</div>}
                  </td>
                  <td>{it.target || <span className="k7-dim">Đang cập nhật</span>}</td>
                  <td className="c"><KbTag kb={it.kb} /></td>
                  <td className="nw">{it.golive ? goliveLabel(it.golive) : <span className="k7-dim">Đang cập nhật</span>}</td>
                  <td className="nw"><StatusPill status={it.status} /></td>
                  {d.isAdmin && (
                    <td><button type="button" className="k7-btn sm" onClick={() => setEdit(it)}>Sửa</button></td>
                  )}
                </tr>
              ))}
              {!rows.length && (
                <tr><td colSpan={9} className="c k7-dim">Không có dự án phù hợp bộ lọc.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="k7-cap" style={{ marginTop: 10 }}>
          Ví SDWO là dự án 3.4, Trace ID là dự án 3.2 trong KH 2027. Trạm Công dân số theo dõi riêng, không đưa vào KH 2027. Kiều hối Visa xếp theo HDBank (KHCN HDBank). “GMV 2025” là số thực tế PTTT 2025; còn lại theo KH 2027.
        </p>
      </Card>

      {d.store?.hist?.length > 0 && (
        <Card title="Lịch sử cập nhật" cap="20 thay đổi gần nhất">
          <ul className="dv-todo">
            {d.store.hist.slice(0, 20).map((h, i) => (
              <li key={i}>
                <b>{new Date(h.at).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })}</b>
                <span>
                  {h.name || h.by} · {h.project}:{" "}
                  {h.changes.map((c) => `${LABEL[c.k] || c.k} ${show(c.k, c.from)} → ${show(c.k, c.to)}`).join("; ")}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {edit && <EditModal it={edit} onClose={() => setEdit(null)} onSave={d.update} />}
    </div>
  );
}

const LABEL = { status: "tiến độ", golive: "mốc", kb: "KB", target: "mục tiêu", note: "ghi chú" };
function show(k, v) {
  if (v == null || v === "") return "trống";
  if (k === "status") return STATUSES.find((s) => s.key === v)?.label || v;
  if (k === "golive") return goliveLabel(v);
  return v;
}
