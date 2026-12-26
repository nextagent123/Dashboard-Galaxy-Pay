"use client";

import { Fragment, useState } from "react";
import { useDauVao } from "@/lib/dauvao2027/useDauVao";
import { FLOWS, goliveMonth } from "@/lib/dauvao2027/data";
import { Card, Head, Kh27Nav, Kpi, Loading } from "@/components/kh2027/ui";
import { EditModal, FlowBadge, KbTag, MaLink, StatusDot } from "@/components/dauvao2027/ui";

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

function Mark({ it }) {
  if (it.golive === "2026") return <i className="dv-mk done" title="Đã go-live 2026" />;
  return <i className={`dv-mk ${it.kb === "KB2" ? "kb2" : "kb1"}`} title={`Mốc go-live ${it.kb || ""}`} />;
}

export default function DauVaoTimeline() {
  const d = useDauVao();
  const [edit, setEdit] = useState(null);
  if (!d.items) return <div className="k7"><Kh27Nav /><Loading error={d.error} /></div>;

  const items = d.items;
  const done = items.filter((x) => x.golive === "2026");
  const planned = items.filter((x) => goliveMonth(x.golive));
  const none = items.filter((x) => !x.golive);
  const q = [1, 2, 3, 4].map((n) => planned.filter((x) => Math.ceil(goliveMonth(x.golive) / 3) === n));
  const upcoming = [...planned].sort((a, b) => goliveMonth(a.golive) - goliveMonth(b.golive));

  return (
    <div className="k7">
      <Kh27Nav />
      <Head title="Tiến độ go-live theo dự án" sub="Mốc go-live 2027 theo tháng · theo KH 2027 và roadmap Q4.2026" />

      <div className="k7-grid4">
        <Kpi variant="dark" label="Đã go-live (2026)" value={done.length} sub="Đang chạy, giữ ổn định" />
        <Kpi variant="violet" label="Có mốc 2027" value={planned.length} sub={`Q1 ${q[0].length} · Q2 ${q[1].length} · Q3 ${q[2].length} · Q4 ${q[3].length}`} />
        <Kpi label="Mốc gần nhất" value={upcoming[0] ? `T${goliveMonth(upcoming[0].golive)}/2027` : "–"} sub={upcoming.filter((x) => x.golive === upcoming[0]?.golive).map((x) => x.project).join(" · ")} />
        <Kpi variant="amber" label="Chưa có mốc" value={none.length} sub="Cần chốt thời gian go-live" />
      </div>

      <Card title="Lộ trình go-live 2027" cap={d.isAdmin ? "Bấm vào tên dự án để đổi mốc go-live" : "Mỗi dòng là một dự án đầu vào"} right={
        <div className="dv-legend">
          <span><i className="dv-mk done" /> Đã go-live</span>
          <span><i className="dv-mk kb1" /> Mốc KB1</span>
          <span><i className="dv-mk kb2" /> Mốc KB2</span>
        </div>
      }>
        <div className="k7-tablewrap">
          <table className="dv-gantt">
            <thead>
              <tr>
                <th rowSpan={2} className="l">Dự án · đối tác</th>
                <th rowSpan={2}>KB</th>
                <th rowSpan={2} className="y26">2026</th>
                {[1, 2, 3, 4].map((n) => <th key={n} colSpan={3} className={`qh q${n % 2}`}>Q{n}</th>)}
                <th rowSpan={2} className="nm">Chưa có mốc</th>
              </tr>
              <tr>
                {MONTHS.map((m) => <th key={m} className={`mh q${Math.ceil(m / 3) % 2}`}>T{m}</th>)}
              </tr>
            </thead>
            <tbody>
              {FLOWS.map((f) => {
                const list = items.filter((x) => x.flow === f.key);
                if (!list.length) return null;
                return (
                  <Fragment key={f.key}>
                    <tr className="dv-gsec" style={{ "--fc": f.color }}>
                      <td colSpan={16}><FlowBadge flow={f.key} /> {f.long}</td>
                    </tr>
                    {list.map((it) => {
                      const m = goliveMonth(it.golive);
                      return (
                        <tr key={it.id}>
                          <td className="l">
                            <button type="button" className={`dv-glabel ${d.isAdmin ? "edit" : ""}`} onClick={d.isAdmin ? () => setEdit(it) : undefined} tabIndex={d.isAdmin ? 0 : -1}>
                              <StatusDot status={it.status} />
                              <span>
                                <span className="t"><b>{it.project}</b> <MaLink it={it} /></span>
                                <small>{it.bank} → {it.partner}</small>
                              </span>
                            </button>
                          </td>
                          <td className="c"><KbTag kb={it.kb} /></td>
                          <td className="y26">{it.golive === "2026" && <Mark it={it} />}</td>
                          {MONTHS.map((mm) => (
                            <td key={mm} className={`q${Math.ceil(mm / 3) % 2}`}>{m === mm && <Mark it={it} />}</td>
                          ))}
                          <td className="nm">{!it.golive && <span>Đang cập nhật</span>}</td>
                        </tr>
                      );
                    })}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="k7-grid4 dv-quarters">
        {q.map((list, i) => (
          <Card key={i} title={`Quý ${i + 1}/2027 · ${list.length} mốc`}>
            {list.length ? (
              <ul className="dv-todo">
                {list.sort((a, b) => goliveMonth(a.golive) - goliveMonth(b.golive)).map((it) => (
                  <li key={it.id}>
                    <b>T{goliveMonth(it.golive)}</b>
                    <span>{it.project} · {it.partner}{it.target ? ` · ${it.target}` : ""}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="k7-dim">Chưa có mốc go-live trong quý.</div>
            )}
          </Card>
        ))}
      </div>

      {edit && <EditModal it={edit} onClose={() => setEdit(null)} onSave={d.update} />}
    </div>
  );
}
