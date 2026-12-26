"use client";

import { useState } from "react";
import Link from "next/link";
import { useKh2027 } from "@/lib/kh2027/useKh2027";
import { defaultMonth, f, fg, fgrowth, fpct, margin, userName } from "@/lib/kh2027/calc";
import { COMPANY_2026 } from "@/lib/kh2027/groupInfo";
import { ISSUE_TIERS, STATUSES } from "@/lib/kh2027/model";
import { assignOf } from "@/lib/kh2027/perm";
import { Card, Head, Kh27Nav, KbToggle, Loading, MonthSelect, PctPill } from "@/components/kh2027/ui";
import { computeOverview } from "@/components/kh2027/OverviewBody";
import PlanCurve from "@/components/kh2027/PlanCurve";

const METRICS = [
  { key: "DT", label: "Doanh thu", fmt: f, prev: (v) => f(v, 0) },
  { key: "GMV", label: "GMV", fmt: fg, prev: fg },
  { key: "LN", label: "Lợi nhuận gộp", fmt: f, prev: (v) => f(v, 0) },
];

const STATUS_ORDER = ["xanh", "vang", "do", "chua_nhap", "chua_den_ky", "dung"];
const STATUS_NOTE = {
  xanh: "đạt từ 95% kế hoạch lũy kế",
  vang: "đạt 80–95%",
  do: "dưới 80% hoặc go-live trễ từ 1 tháng",
  chua_nhap: "đã hết tháng, chưa có số",
  chua_den_ky: "chưa tới tháng có kế hoạch hoặc kỳ nhập",
  dung: "không triển khai năm 2027",
};

// Trang đầu của Kế hoạch 2027: mục tiêu năm, nhịp từng nhóm, tình trạng dự án.
export default function Overview2027() {
  const k = useKh2027();
  const [kb, setKb] = useState("KB2");
  const [m, setM] = useState(() => defaultMonth());
  const [focus, setFocus] = useState(0);
  if (!k.state) return <div className="k7"><Kh27Nav /><Loading error={k.error} /></div>;

  const o = computeOverview(k, kb, m);
  const T = o.total;
  const anyActual = o.results.some((r) => r.DT.thCum > 0 || r.GMV.thCum > 0);
  const live = o.projects.filter((p) => !p.stopped);
  const M = METRICS[focus];

  return (
    <div className="k7">
      <Kh27Nav />
      <Head
        title="Tổng quan kế hoạch 2027"
        sub={anyActual ? `Thực hiện lũy kế đến hết T${m}/2027, đơn vị tỷ đồng` : "Chưa có số thực hiện, trang đang hiển thị kế hoạch. Đơn vị tỷ đồng"}
      >
        <KbToggle kb={kb} setKb={setKb} />
        <MonthSelect m={m} setM={setM} />
      </Head>

      <section className="goal" aria-label="Mục tiêu năm 2027">
        <div className="goal__list">
          {METRICS.map((x, i) => {
            const b = T[x.key];
            return (
              <button key={x.key} type="button" className="goal__item" aria-pressed={i === focus} onClick={() => setFocus(i)}>
                <span className="goal__top">
                  <b>{x.label}</b>
                  {anyActual ? <PctPill v={b.pctCum} /> : x.key === "LN" && <span>Biên {fpct(margin(b.khYear, T.DT.khYear))}</span>}
                </span>
                <span className="goal__val k7-goalval">{x.fmt(anyActual ? b.thCum : b.khYear)}<small>tỷ</small></span>
                {anyActual ? (
                  <span className="goal__cap" style={{ marginTop: 0 }}>
                    <span>Kế hoạch đến T{m} <b>{x.fmt(b.khCum)}</b></span>
                    <span>Dự báo năm <b>{x.fmt(b.forecast)}</b> ({fpct(b.pctForecast)})</span>
                  </span>
                ) : (
                  <span className="goal__cap" style={{ marginTop: 0 }}>
                    <span><b className="k7-up">{fgrowth(b.khYear / COMPANY_2026.actual[x.key] - 1)}</b> so thực đạt 2026 ({x.prev(COMPANY_2026.actual[x.key])})</span>
                    {x.key === "DT" && <span><b className="k7-up">{fgrowth(b.khYear / COMPANY_2026.plan.DT - 1)}</b> so kế hoạch 2026</span>}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="goal__chart">
          <h2>{M.label} lũy kế qua từng tháng</h2>
          <p>{anyActual ? "Đường liền là thực hiện, đường chấm là kế hoạch" : `Kế hoạch kịch bản ${kb}`}</p>
          <PlanCurve plan={T.plan[M.key]} act={T.act[M.key]} m={m} fmt={(v) => `${M.fmt(v)} tỷ`} hasAct={anyActual} />
        </div>
      </section>

      <Card title="Nhịp doanh thu của 6 nhóm" cap={`Mỗi cột là một tháng, ${anyActual ? "cột đậm là số thực hiện" : `cột đậm là T${m}`}. Bấm vào nhóm để xem dự án.`}>
        <div className="k7-rhythm">
          {o.groups.map((g) => (
            <GroupRow key={g.no} g={g} m={m} total={T.DT.khYear} anyActual={anyActual} />
          ))}
        </div>
      </Card>

      <Card
        title={`${live.length} dự án trong danh mục`}
        cap={`${live.filter((p) => p.level === "DTK").length} đang triển khai, ${live.filter((p) => p.level === "TN").length} tiềm năng, ${live.filter((p) => p.pipeline).length} dự án mới cần go-live`}
      >
        <div className="k7-dots">
          {STATUS_ORDER.flatMap((s) =>
            o.results.filter((r) => r.status === s).map((r) => (
              <Link key={r.p.ma} href={`/kh2027/du-an/${r.p.ma}`} className={`k7-pdot ${s}`} title={`${r.p.ma} ${r.p.short}: ${STATUSES[s].label}`} aria-label={`${r.p.ma} ${r.p.short}, ${STATUSES[s].label}`} />
            ))
          )}
        </div>
        <ul className="k7-dotkey">
          {STATUS_ORDER.map((s) => (
            <li key={s} className={o.counts[s] ? "" : "zero"} title={STATUS_NOTE[s]}>
              <i className={`k7-pdot ${s}`} aria-hidden="true" />
              {STATUSES[s].label} <b>{o.counts[s]}</b>
            </li>
          ))}
        </ul>
        <p className="k7-note">Xanh là đạt từ 95% kế hoạch lũy kế, vàng 80–95%, đỏ dưới 80% hoặc go-live trễ từ 1 tháng. Mỗi ô là một dự án, bấm vào để xem.</p>
      </Card>

      {anyActual && (
        <div className="k7-grid2">
          <Card title="3 dự án lệch âm lớn nhất" cap="Theo chênh lệch doanh thu lũy kế, kèm nguyên nhân và hành động mới nhất">
            {o.worst.length === 0 && <div className="k7-empty">Chưa có dự án lệch âm.</div>}
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {o.worst.map((r) => {
                const issue = (k.state.projects?.[r.p.ma]?.issues || []).find((x) => x.state === "mo");
                return (
                  <div key={r.p.ma}>
                    <div className="k7-line">
                      <Link href={`/kh2027/du-an/${r.p.ma}`}>{r.p.ma} {r.p.short}</Link>
                      <b style={{ color: "var(--red)" }}>{f(r.DT.diff)} tỷ, đạt {fpct(r.DT.pctCum)}</b>
                    </div>
                    <div className="k7-note">
                      PIC {userName(k.allUsers, assignOf(k.state, r.p.ma).pic) || "chưa giao"}.{" "}
                      {issue
                        ? `Nguyên nhân (${ISSUE_TIERS.find((t) => t.key === issue.tier)?.label}): ${issue.cause}. Hành động: ${issue.action}. ${issue.owner}, hạn ${issue.due}.`
                        : <span style={{ color: "var(--red)" }}>Chưa có nguyên nhân và hành động.</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
          <Card title="Dự án tiềm năng đã có doanh thu" cap="Dự án KB2 đã phát sinh doanh thu thật">
            {o.kb2Live.length === 0 && <div className="k7-empty">Chưa có dự án KB2 nào phát sinh doanh thu.</div>}
            {o.kb2Live.map((r) => (
              <div key={r.p.ma} className="k7-line" style={{ padding: "7px 0" }}>
                <Link href={`/kh2027/du-an/${r.p.ma}`}>{r.p.ma} {r.p.short}</Link>
                <b>{f(r.DT.thCum)} tỷ</b>
              </div>
            ))}
          </Card>
        </div>
      )}
    </div>
  );
}

function GroupRow({ g, m, total, anyActual }) {
  const plan = g.agg.plan.DT;
  const act = g.agg.act.DT;
  const b = g.agg.DT;
  const max = Math.max(0.0001, ...plan, ...act.map((v) => v || 0));
  const h = (v) => `${Math.max(v > 0 ? 7 : 0, (v / max) * 100)}%`;
  return (
    <Link href={`/kh2027/nhom/${g.no}`} className="k7-rrow">
      <span className="k7-num sm" style={{ background: g.color }}>{g.no}</span>
      <span className="nm">
        <b>{g.name}</b>
        <span>{g.list.filter((p) => !p.stopped).length} dự án, {fpct(total > 0 ? b.khYear / total : null)} doanh thu</span>
      </span>
      <span className={anyActual ? "bars has" : "bars"} role="img" aria-label={`Kế hoạch doanh thu 12 tháng: ${plan.map((v, i) => `T${i + 1} ${f(v)}`).join(", ")}`}>
        {plan.map((v, i) => (
          <span key={i} className={i + 1 === m ? "now" : ""} title={`T${i + 1}: kế hoạch ${f(v)} tỷ${act[i] != null ? `, thực hiện ${f(act[i])} tỷ` : ""}`}>
            <i style={{ height: h(v) }} />
            {act[i] != null && <i style={{ height: h(act[i]) }} />}
          </span>
        ))}
      </span>
      <span className="yr"><b>{f(b.khYear)}</b><span>kế hoạch năm</span></span>
      <span className="yr">
        <b>{f(anyActual ? b.thCum : b.khCum)}</b>
        <span>{anyActual ? "thực hiện" : "kế hoạch"} đến T{m}</span>
      </span>
      {anyActual && <span className="yr"><PctPill v={b.pctCum} /><span>dự báo {f(b.forecast)}</span></span>}
    </Link>
  );
}
