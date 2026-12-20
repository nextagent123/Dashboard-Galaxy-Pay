"use client";

import Link from "next/link";
import { aggregate, f, fg, fgrowth, fpct, getProjects, inKb, margin, projectResult, userName } from "@/lib/kh2027/calc";
import { COMPANY_2026 } from "@/lib/kh2027/groupInfo";
import { GROUPS, STATUSES, ISSUE_TIERS } from "@/lib/kh2027/model";
import { assignOf } from "@/lib/kh2027/perm";
import { Card, Head, Kh27Nav, KbToggle, Kpi, MonthSelect, PctPill, PlanActualChart, StatusPill } from "./ui";

export function computeOverview(k, kb, m) {
  const projects = getProjects(k.state).filter((p) => inKb(p, kb));
  const results = projects.map((p) => projectResult(p, k.state, m, k.today));
  const total = aggregate(projects, k.state, m);
  const groups = GROUPS.map((g) => {
    const list = projects.filter((p) => p.group === g.no);
    return { ...g, list, agg: aggregate(list, k.state, m) };
  }).filter((g) => g.list.length);
  const counts = Object.fromEntries(Object.keys(STATUSES).map((s) => [s, results.filter((r) => r.status === s).length]));
  const worst = results
    .filter((r) => r.status !== "chua_den_ky" && r.status !== "dung" && r.DT.diff != null && r.DT.diff < 0)
    .sort((a, b) => a.DT.diff - b.DT.diff)
    .slice(0, 3);
  const kb2Live = getProjects(k.state).filter((p) => p.level === "TN").map((p) => projectResult(p, k.state, m, k.today)).filter((r) => r.DT.thCum > 0);
  return { projects, results, total, groups, counts, worst, kb2Live };
}

export default function OverviewBody({ k, kb, setKb, m, setM, printable = false }) {
  const o = computeOverview(k, kb, m);
  const T = o.total;
  const anyActual = o.results.some((r) => r.DT.thCum > 0 || r.GMV.thCum > 0);

  return (
    <div className={`k7 ${printable ? "k7-print" : ""}`}>
      {!printable && <Kh27Nav />}
      <Head title={printable ? `Báo cáo kết quả kinh doanh dự án 2027 · T${m}/2027` : "Tổng quan kết quả dự án 2027"} sub={`Kịch bản ${kb} · số lũy kế đến hết T${m}/2027 · đơn vị tỷ đồng`}>
        {setKb && <KbToggle kb={kb} setKb={setKb} />}
        {setM && <MonthSelect m={m} setM={setM} />}
      </Head>

      {!anyActual && !printable && <div className="k7-alert info">Chưa có số thực hiện năm 2027: trang đang hiển thị kế hoạch. PIC nhập số ở trang “Nhập số liệu” từ ngày 1–3 hằng tháng, số tháng khóa sau ngày 5 tháng kế tiếp.</div>}

      {!anyActual && (
        <div className="k7-grid4">
          <Kpi variant="dark" label={`Kế hoạch doanh thu 2027 · ${kb}`} value={f(T.DT.khYear)} sub={`${fgrowth(T.DT.khYear / COMPANY_2026.actual.DT - 1)} so thực đạt 2026 (${f(COMPANY_2026.actual.DT, 0)}) · ${fgrowth(T.DT.khYear / COMPANY_2026.plan.DT - 1)} so KH 2026`} />
          <Kpi label="Kế hoạch GMV 2027" value={fg(T.GMV.khYear)} sub={`${fgrowth(T.GMV.khYear / COMPANY_2026.actual.GMV - 1)} so thực đạt 2026 (${fg(COMPANY_2026.actual.GMV)})`} />
          <Kpi variant="violet" label="Kế hoạch LN gộp 2027" value={f(T.LN.khYear)} sub={`Biên ${fpct(margin(T.LN.khYear, T.DT.khYear))} · ${fgrowth(T.LN.khYear / COMPANY_2026.actual.LN - 1)} so thực đạt 2026 (${f(COMPANY_2026.actual.LN, 0)})`} />
          <Kpi
            label="Danh mục dự án"
            value={o.projects.filter((p) => !p.stopped).length}
            sub={`${o.projects.filter((p) => !p.stopped && p.level === "DTK").length} đang triển khai · ${o.projects.filter((p) => p.level === "TN").length} tiềm năng · ${o.projects.filter((p) => p.pipeline).length} dự án mới cần go-live`}
          />
        </div>
      )}

      {anyActual && <div className="k7-grid3">
        {[["GMV", "GMV"], ["DT", "Doanh thu"], ["LN", "LN gộp"]].map(([key, label]) => {
          const b = T[key];
          return (
            <Kpi
              key={key}
              variant={key === "DT" ? "dark" : ""}
              label={`${label} · TH lũy kế`}
              value={key === "GMV" ? fg(b.thCum) : f(b.thCum)}
              sub={`${fpct(b.pctCum)} KH lũy kế (${key === "GMV" ? fg(b.khCum) : f(b.khCum)}) · dự báo năm ${key === "GMV" ? fg(b.forecast) : f(b.forecast)} = ${fpct(b.pctForecast)} KH`}
            />
          );
        })}
      </div>}

      <div className="k7-grid2">
        <Card title="Doanh thu cộng dồn: kế hoạch vs thực hiện" cap={`Kịch bản ${kb}`}>
          <PlanActualChart plan={T.plan.DT} act={T.act.DT} cumulative height={printable ? 170 : 220} />
        </Card>
        <Card title="Số dự án theo trạng thái" cap={`Tháng ${m}/2027 · tính theo doanh thu (GMV nếu chưa có KH doanh thu)`}>
          <div className="k7-grid3" style={{ gap: 10 }}>
            {["xanh", "vang", "do", "chua_nhap", "chua_den_ky", "dung"].map((s) => (
              <div key={s} className="k7-kpi" style={{ padding: "12px 14px", boxShadow: "none" }}>
                <StatusPill info={STATUSES[s]} />
                <div className="v" style={{ fontSize: 26, margin: "6px 0 0" }}>{o.counts[s]}</div>
              </div>
            ))}
          </div>
          <div className="k7-note" style={{ marginTop: 10 }}>Xanh ≥ 95% KH lũy kế · Vàng 80–95% · Đỏ &lt; 80% hoặc go-live trễ ≥ 1 tháng.</div>
        </Card>
      </div>

      <Card title="Kết quả theo 6 nhóm dự án" cap="Doanh thu: KH, TH lũy kế, % lũy kế và dự báo cả năm">
        <div className="k7-tablewrap">
          <table className="k7-table">
            <thead>
              <tr>
                <th>Nhóm</th>
                <th className="r">KH năm</th>
                <th className="r">KH lũy kế</th>
                <th className="r">TH lũy kế</th>
                <th className="c">% lũy kế</th>
                <th className="r">Chênh lệch</th>
                <th className="r">Dự báo năm</th>
                <th className="c">% dự báo</th>
                <th className="r">LN gộp TH</th>
              </tr>
            </thead>
            <tbody>
              {o.groups.map((g) => (
                <tr key={g.no}>
                  <td>
                    <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                      <i style={{ width: 10, height: 10, borderRadius: 3, background: g.color }} />
                      {g.no}. {g.name}
                    </span>
                  </td>
                  <td className="r">{f(g.agg.DT.khYear)}</td>
                  <td className="r">{f(g.agg.DT.khCum)}</td>
                  <td className="r"><b>{f(g.agg.DT.thCum)}</b></td>
                  <td className="c"><PctPill v={g.agg.DT.pctCum} /></td>
                  <td className="r" style={{ color: g.agg.DT.diff == null ? undefined : g.agg.DT.diff < 0 ? "var(--red)" : "var(--green)" }}>{f(g.agg.DT.diff)}</td>
                  <td className="r">{f(g.agg.DT.forecast)}</td>
                  <td className="c">{fpct(g.agg.DT.pctForecast)}</td>
                  <td className="r">{f(g.agg.LN.thCum)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>Tổng {kb}</td>
                <td className="r">{f(T.DT.khYear)}</td>
                <td className="r">{f(T.DT.khCum)}</td>
                <td className="r">{f(T.DT.thCum)}</td>
                <td className="c"><PctPill v={T.DT.pctCum} /></td>
                <td className="r">{f(T.DT.diff)}</td>
                <td className="r">{f(T.DT.forecast)}</td>
                <td className="c">{fpct(T.DT.pctForecast)}</td>
                <td className="r">{f(T.LN.thCum)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>

      <div className="k7-grid2">
        <Card title="3 dự án lệch âm lớn nhất" cap="Theo chênh lệch doanh thu lũy kế, kèm nguyên nhân và hành động mới nhất">
          {o.worst.length === 0 && <div className="k7-empty">Chưa có dự án lệch âm.</div>}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {o.worst.map((r) => {
              const issue = (k.state.projects?.[r.p.ma]?.issues || []).find((x) => x.state === "mo");
              return (
                <div key={r.p.ma} style={{ borderLeft: "3px solid var(--red)", paddingLeft: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                    <Link href={`/kh2027/du-an/${r.p.ma}`} style={{ fontWeight: 700, color: "var(--text)", textDecoration: "none" }}>
                      {r.p.ma} · {r.p.short}
                    </Link>
                    <span style={{ color: "var(--red)", fontWeight: 700 }}>{f(r.DT.diff)} tỷ · {fpct(r.DT.pctCum)}</span>
                  </div>
                  <div className="k7-note">
                    PIC {userName(k.allUsers, assignOf(k.state, r.p.ma).pic) || "chưa giao"} ·{" "}
                    {issue ? (
                      <>
                        Nguyên nhân ({ISSUE_TIERS.find((t) => t.key === issue.tier)?.label}): {issue.cause} · Hành động: {issue.action} · {issue.owner}, hạn {issue.due}
                      </>
                    ) : (
                      <span style={{ color: "var(--red)" }}>Chưa có nguyên nhân / hành động</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
        <Card title="Dự án KB2 đã có doanh thu thật" cap="Dự án tiềm năng (TN) đã phát sinh doanh thu">
          {o.kb2Live.length === 0 && <div className="k7-empty">Chưa có dự án KB2 nào phát sinh doanh thu.</div>}
          {o.kb2Live.map((r) => (
            <div key={r.p.ma} style={{ display: "flex", justifyContent: "space-between", gap: 8, padding: "6px 0", borderBottom: "1px solid var(--border-faint)" }}>
              <span>{r.p.ma} · {r.p.short}</span>
              <b>{f(r.DT.thCum)} tỷ</b>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}
