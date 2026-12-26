"use client";

import { useState } from "react";
import Link from "next/link";
import { useDauVao } from "@/lib/dauvao2027/useDauVao";
import { DIRECT_PARTNERS, FLOWS, STATUSES, goliveMonth } from "@/lib/dauvao2027/data";
import { Card, Head, Kh27Nav, Kpi, Loading } from "@/components/kh2027/ui";
import { EditModal, FlowBadge, MaLink, StatusDot, StatusLegend } from "@/components/dauvao2027/ui";

// Gom các dòng liên tiếp theo một khóa, giữ thứ tự.
function groupBy(list, key) {
  const out = [];
  for (const it of list) {
    const k = it[key];
    const last = out[out.length - 1];
    if (last && last.key === k) last.items.push(it);
    else out.push({ key: k, items: [it] });
  }
  return out;
}

export default function DauVaoFlow() {
  const d = useDauVao();
  const [edit, setEdit] = useState(null);
  if (!d.items) return <div className="k7"><Kh27Nav /><Loading error={d.error} /></div>;

  const items = d.items;
  const count = (s) => items.filter((x) => x.status === s).length;
  const confirm = items.filter((x) => x.status === "can_xac_nhan");
  const linked = items.filter((x) => x.ma);
  const partners = groupBy([...items].sort((a, b) => a.partner.localeCompare(b.partner, "vi")), "partner");
  const q = [0, 1, 2, 3].map((i) => items.filter((x) => { const m = goliveMonth(x.golive); return m && Math.ceil(m / 3) === i + 1; }).length);

  const Chip = ({ it }) => (
    <button type="button" className={`dv-chip ${d.isAdmin ? "edit" : ""}`} onClick={d.isAdmin ? () => setEdit(it) : undefined} title={[it.target, it.note, it.maNote].filter(Boolean).join(" · ") || undefined} tabIndex={d.isAdmin ? 0 : -1}>
      <StatusDot status={it.status} />
      <span className="nm">{it.project}</span>
      <MaLink it={it} />
      {goliveMonth(it.golive) && <span className="when">T{goliveMonth(it.golive)}/2027</span>}
      {it.kb === "KB2" && <span className="dv-kb kb2">KB2</span>}
    </button>
  );

  return (
    <div className="k7">
      <Kh27Nav />
      <Head title="Chiến lược quản lý đầu vào 2027" sub={`Qua ngân hàng và trực tiếp · Ngân hàng hợp tác → Đối tác TGTT → Dự án triển khai · ${items.length} dự án`}>
        <StatusLegend />
      </Head>

      {d.error && <div className="k7-alert bad">Không đồng bộ được dữ liệu mới nhất: {d.error}</div>}

      <div className="k7-grid4">
        <Kpi variant="dark" label="Đã go-live" value={count("golive")} sub={`${items.length} dự án đầu vào · ${FLOWS.length} luồng`} />
        <Kpi variant="violet" label="Đang tích hợp" value={count("tich_hop")} sub={`Mốc 2027: Q1 ${q[0]} · Q2 ${q[1]} · Q3 ${q[2]} · Q4 ${q[3]}`} />
        <Kpi label="Tiềm năng" value={count("tiem_nang")} sub="Chủ yếu thuộc KB2" />
        <Kpi variant="amber" label="Đang cập nhật" value={count("can_xac_nhan")} sub="Chưa đủ mục tiêu, KB hoặc mốc go-live" />
      </div>

      <Card title="Sơ đồ luồng đầu vào" cap={d.isAdmin ? "Bấm vào dự án để cập nhật tiến độ, mốc go-live, mục tiêu" : "Di chuột vào dự án để xem mục tiêu"}>
        <div className="dv-map">
          <div className="dv-hub" aria-hidden="true">
            <b>GALAXY PAY</b>
            <span>Trung gian thanh toán</span>
          </div>
          <div className="dv-bands">
            <div className="dv-cols" aria-hidden="true">
              <span>Ngân hàng hợp tác</span>
              <span>Đối tác TGTT</span>
              <span>Dự án triển khai</span>
            </div>
            {FLOWS.map((f) => {
              const list = items.filter((x) => x.flow === f.key);
              if (!list.length) return null;
              return (
                <section key={f.key} className="dv-band" style={{ "--fc": f.color }}>
                  <h3>
                    <FlowBadge flow={f.key} /> {f.long}
                  </h3>
                  {f.key === "tt"
                    ? groupBy(list, "partner").map((p) => (
                        <div key={p.key} className="dv-row direct">
                          <div className="dv-box strong">
                            <b>{p.key}</b>
                            <span>{DIRECT_PARTNERS[p.key]}{p.key === "Mastercard" ? ` · ${p.items.filter((x) => !x.side).length} dự án đang theo dõi + MPGS Thailand` : ""}</span>
                          </div>
                          <div className="dv-projects">
                            {p.items.map((it) => <Chip key={it.id} it={it} />)}
                          </div>
                        </div>
                      ))
                    : groupBy(list, "bank").map((b) => (
                        <div key={b.key} className="dv-row">
                          <div className="dv-box bank"><b>{b.key}</b></div>
                          <div className="dv-sub">
                            {groupBy(b.items, "partner").map((p) => (
                              <div key={p.key} className="dv-subrow">
                                <div className="dv-box partner"><b>{p.key}</b></div>
                                <div className="dv-projects">
                                  {p.items.map((it) => <Chip key={it.id} it={it} />)}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                </section>
              );
            })}
          </div>
        </div>
      </Card>

      <div className="k7-grid2">
        <Card title="Theo đối tác TGTT" cap="Số dự án theo tiến độ">
          <div className="k7-tablewrap">
            <table className="k7-table">
              <thead>
                <tr>
                  <th>Đối tác</th>
                  <th className="c">Dự án</th>
                  {STATUSES.map((s) => (
                    <th key={s.key} className="c"><StatusDot status={s.key} /> {s.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {partners.map((p) => (
                  <tr key={p.key}>
                    <td style={{ whiteSpace: "nowrap" }}>{p.key}</td>
                    <td className="c"><b>{p.items.length}</b></td>
                    {STATUSES.map((s) => {
                      const n = p.items.filter((x) => x.status === s.key).length;
                      return <td key={s.key} className="c">{n || <span className="k7-dim">–</span>}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <div style={{ display: "flex", flexDirection: "column", gap: 18, minWidth: 0 }}>
          <Card title={`Đang cập nhật · ${confirm.length} dự án`} cap="Việc cần chốt thêm: mục tiêu, kịch bản, mốc go-live">
            <ul className="dv-todo">
              {groupBy([...confirm].sort((a, b) => a.partner.localeCompare(b.partner, "vi")), "partner").map((p) => (
                <li key={p.key}>
                  <b>{p.key}</b>
                  <span>{p.items.map((x) => x.project).join(" · ")}</span>
                </li>
              ))}
            </ul>
          </Card>
          <Card title="Liên kết với Kế hoạch 2027" cap="Dự án đầu vào đã có mã trong kế hoạch kinh doanh">
            <ul className="dv-todo">
              {linked.map((it) => (
                <li key={it.id}>
                  <Link href={`/kh2027/du-an/${it.ma}`}><b>{it.ma}</b></Link>
                  <span>
                    {it.project} · {it.partner}
                    {it.maNote && <em> · {it.maNote}</em>}
                  </span>
                </li>
              ))}
              {items.filter((x) => x.note === "Theo dõi riêng, không đưa vào Kế hoạch 2027").map((it) => (
                <li key={it.id} className="warn">
                  <b>Theo dõi riêng</b>
                  <span>{it.project} ({it.target}) – không đưa vào Kế hoạch 2027</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      {edit && <EditModal it={edit} onClose={() => setEdit(null)} onSave={d.update} />}
    </div>
  );
}
