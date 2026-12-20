"use client";

import { useState } from "react";
import Link from "next/link";
import { useKh2027 } from "@/lib/kh2027/useKh2027";
import { aggregate, defaultMonth, f, fg, fgrowth, fpct, getProjects, inKb, margin } from "@/lib/kh2027/calc";
import { GROUPS } from "@/lib/kh2027/model";
import { COMPANY_2026, GROUP_INTRO, GROUP_KH2026, SALES_COST } from "@/lib/kh2027/groupInfo";
import { groupTotals } from "@/lib/kh2027/groups";
import { Card, Donut, Head, Kh27Nav, KbToggle, Kpi, Loading, MarginBars, MarginPill, MonthSelect, PctPill, Pill } from "@/components/kh2027/ui";

const growth = (now, before) => (before > 0 ? now / before - 1 : null);

export default function Groups2027() {
  const k = useKh2027();
  const [kb, setKb] = useState("KB2");
  const [m, setM] = useState(() => defaultMonth());
  if (!k.state) return <div className="k7"><Kh27Nav /><Loading error={k.error} /></div>;

  const projects = getProjects(k.state);
  const G = GROUPS.map((g) => {
    const t1 = groupTotals(projects, g.no, "KB1");
    const t2 = groupTotals(projects, g.no, "KB2");
    const t = kb === "KB1" ? t1 : t2;
    const list = projects.filter((p) => p.group === g.no && !p.stopped && inKb(p, kb));
    const agg = aggregate(list, k.state, m);
    return { ...g, t1, t2, t, agg, stopped: projects.filter((p) => p.group === g.no && p.stopped).length };
  });
  const sum = (key, which = "t") => G.reduce((a, g) => a + g[which][key], 0);
  const T = { GMV: sum("GMV"), DT: sum("DT"), LN: sum("LN") };
  const T1 = { GMV: sum("GMV", "t1"), DT: sum("DT", "t1"), LN: sum("LN", "t1") };
  const T2 = { GMV: sum("GMV", "t2"), DT: sum("DT", "t2"), LN: sum("LN", "t2") };
  const costTotal = SALES_COST.reduce((a, x) => a + x[1], 0);

  return (
    <div className="k7">
      <Kh27Nav />
      <Head title="Kế hoạch 2027 theo nhóm dự án" sub={`6 nhóm · ${projects.length} dự án · kịch bản ${kb} · đơn vị tỷ đồng`}>
        <KbToggle kb={kb} setKb={setKb} />
        <MonthSelect m={m} setM={setM} />
      </Head>

      <div className="k7-grid4">
        <Kpi variant="dark" label={`Doanh thu ${kb}`} value={f(T.DT)} sub={`${fgrowth(growth(T.DT, COMPANY_2026.actual.DT))} so thực đạt 2026 (${f(COMPANY_2026.actual.DT, 0)}) · ${fgrowth(growth(T.DT, COMPANY_2026.plan.DT))} so KH 2026`} />
        <Kpi label={`GMV ${kb}`} value={fg(T.GMV)} sub={`${fgrowth(growth(T.GMV, COMPANY_2026.actual.GMV))} so thực đạt 2026 (${fg(COMPANY_2026.actual.GMV)}) · ${fgrowth(growth(T.GMV, COMPANY_2026.plan.GMV))} so KH 2026`} />
        <Kpi variant="violet" label={`LN gộp ${kb}`} value={f(T.LN)} sub={`Biên ${fpct(margin(T.LN, T.DT))} · ${fgrowth(growth(T.LN, COMPANY_2026.actual.LN))} so thực đạt 2026 (${f(COMPANY_2026.actual.LN, 0)})`} />
        <Kpi variant="amber" label="Chi phí bán hàng 2027" value={f(costTotal)} sub="Hoa hồng đối tác, tiếp khách, quà tặng" />
      </div>

      <Card title="So sánh KB1 và KB2 theo nhóm" cap="KB1 = dự án đang triển khai (DTK) · KB2 = DTK + tiềm năng (TN)">
        <div className="k7-tablewrap">
          <table className="k7-table">
            <thead>
              <tr>
                <th>Nhóm</th>
                <th className="r">GMV KB1</th>
                <th className="r">DT KB1</th>
                <th className="r">LN KB1</th>
                <th className="r">GMV KB2</th>
                <th className="r">DT KB2</th>
                <th className="r">LN KB2</th>
                <th className="r">DT KH 2026</th>
                <th className="c">DT {kb} so KH 2026</th>
              </tr>
            </thead>
            <tbody>
              {G.map((g) => {
                const before = GROUP_KH2026[g.no]?.DT || 0;
                return (
                  <tr key={g.no}>
                    <td>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                        <i style={{ width: 10, height: 10, borderRadius: 3, background: g.color, display: "inline-block" }} />
                        <Link href={`/kh2027/nhom/${g.no}`}>{g.no}. {g.name}</Link>
                      </span>
                    </td>
                    <td className="r">{g.t1.GMV ? fg(g.t1.GMV) : "–"}</td>
                    <td className="r">{f(g.t1.DT)}</td>
                    <td className="r">{f(g.t1.LN)}</td>
                    <td className="r">{g.t2.GMV ? fg(g.t2.GMV) : "–"}</td>
                    <td className="r"><b>{f(g.t2.DT)}</b></td>
                    <td className="r">{f(g.t2.LN)}</td>
                    <td className="r">{before ? f(before) : "–"}</td>
                    <td className="c">{before ? <Pill tone={g.t.DT >= before ? "good" : GROUP_KH2026[g.no]?.note ? "warn" : "bad"} title={GROUP_KH2026[g.no]?.note}>{fgrowth(growth(g.t.DT, before))}{GROUP_KH2026[g.no]?.note ? " *" : ""}</Pill> : <Pill>Mới</Pill>}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <td>Tổng cộng</td>
                <td className="r">{fg(T1.GMV)}</td>
                <td className="r">{f(T1.DT)}</td>
                <td className="r">{f(T1.LN)}</td>
                <td className="r">{fg(T2.GMV)}</td>
                <td className="r">{f(T2.DT)}</td>
                <td className="r">{f(T2.LN)}</td>
                <td className="r">{f(COMPANY_2026.plan.DT)}</td>
                <td className="c">{fgrowth(growth(T.DT, COMPANY_2026.plan.DT))}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <div className="k7-note" style={{ marginTop: 10 }}>
          * Nhóm 6: KH 2026 gồm ID Check (RAR) 10,99 tỷ, dự án này đã dừng năm 2027. Không tính RAR, KH 2026 của nhóm là 4,19 tỷ nên KH 2027 (4,37 tỷ) tăng {fgrowth(4.366 / 4.188 - 1)}. Nhóm 2–5 là nhóm mới năm 2027.
        </div>
      </Card>

      <div className="k7-grid2">
        <Card title="Cơ cấu doanh thu theo nhóm" cap={`Kế hoạch ${kb}`}>
          <Donut label="Cơ cấu doanh thu theo nhóm" items={G.map((g) => ({ name: g.name, value: g.t.DT, color: g.color }))} />
        </Card>
        <Card
          title="Biên lợi nhuận gộp theo nhóm"
          cap={`LN gộp ÷ doanh thu · vạch đen là bình quân ${kb}`}
          right={
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <Pill tone="good">≥ 20%</Pill>
              <Pill tone="warn">10–20%</Pill>
              <Pill tone="bad">&lt; 10%</Pill>
            </div>
          }
        >
          <MarginBars
            avg={margin(T.LN, T.DT)}
            rows={G.filter((g) => g.t.DT > 0)
              .map((g) => ({ name: g.name, color: g.color, ln: g.t.LN, dt: g.t.DT, m: margin(g.t.LN, g.t.DT) }))
              .sort((a, b) => (b.m || 0) - (a.m || 0))}
          />
        </Card>
      </div>

      <Card title="Doanh thu và LN gộp theo quý" cap={`Kế hoạch ${kb} · tỷ đồng`}>
          <div className="k7-tablewrap">
            <table className="k7-table">
              <thead>
                <tr>
                  <th>Nhóm</th>
                  {["Q1", "Q2", "Q3", "Q4"].map((q) => (
                    <th key={q} className="r">DT {q}</th>
                  ))}
                  <th className="r">DT năm</th>
                  {["Q1", "Q2", "Q3", "Q4"].map((q) => (
                    <th key={"l" + q} className="r">LN {q}</th>
                  ))}
                  <th className="r">LN năm</th>
                </tr>
              </thead>
              <tbody>
                {G.map((g) => (
                  <tr key={g.no}>
                    <td style={{ whiteSpace: "nowrap" }}>{g.no}. {g.name}</td>
                    {g.t.quarters.map((q, i) => (
                      <td key={i} className="r">{f(q.DT)}</td>
                    ))}
                    <td className="r"><b>{f(g.t.DT)}</b></td>
                    {g.t.quarters.map((q, i) => (
                      <td key={"l" + i} className="r">{f(q.LN)}</td>
                    ))}
                    <td className="r"><b>{f(g.t.LN)}</b></td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td>Tổng cộng</td>
                  {[0, 1, 2, 3].map((i) => (
                    <td key={i} className="r">{f(G.reduce((a, g) => a + g.t.quarters[i].DT, 0))}</td>
                  ))}
                  <td className="r">{f(T.DT)}</td>
                  {[0, 1, 2, 3].map((i) => (
                    <td key={"l" + i} className="r">{f(G.reduce((a, g) => a + g.t.quarters[i].LN, 0))}</td>
                  ))}
                  <td className="r">{f(T.LN)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </Card>

      <div className="k7-groupcards">
        {G.map((g) => {
          const key = g.agg.DT.khCum > 0 ? "DT" : "GMV";
          return (
            <Link key={g.no} href={`/kh2027/nhom/${g.no}`} className="k7-gcard">
              <div className="k7-group-head" style={{ marginBottom: 10 }}>
                <span className="k7-num" style={{ background: g.color }}>{g.no}</span>
                <div style={{ minWidth: 0 }}>
                  <h3>{g.name}</h3>
                  <div className="k7-cap">
                    {g.t.count} dự án · {g.t.dtk} DTK{g.t.tn ? ` · ${g.t.tn} TN` : ""}
                    {g.stopped ? ` · ${g.stopped} đã dừng` : ""}
                  </div>
                </div>
              </div>
              <p className="k7-note" style={{ margin: "0 0 12px" }}>{GROUP_INTRO[g.no]}</p>
              <div className="k7-gstats">
                <div><span>GMV</span><b>{g.t.GMV ? fg(g.t.GMV) : "–"}</b></div>
                <div><span>Doanh thu</span><b>{f(g.t.DT)}</b></div>
                <div><span>LN gộp</span><b>{f(g.t.LN)}</b></div>
                <div><span>Biên LN</span><MarginPill m={margin(g.t.LN, g.t.DT)} /></div>
                <div><span>Tỷ trọng DT</span><b>{fpct(T.DT > 0 ? g.t.DT / T.DT : null)}</b></div>
                <div><span>Đạt lũy kế T{m}</span><PctPill v={g.agg[key].pctCum} /></div>
              </div>
              <span className="k7-glink">Xem chi tiết nhóm →</span>
            </Link>
          );
        })}
      </div>

      <Card title="Chi phí bán hàng 2027" cap="Sheet Chi phí · tỷ đồng">
        <div className="k7-tablewrap">
          <table className="k7-table">
            <tbody>
              {SALES_COST.map(([n, v]) => (
                <tr key={n}>
                  <td>{n}</td>
                  <td className="r">{f(v, 3)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>Tổng chi phí bán hàng</td>
                <td className="r">{f(costTotal, 3)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>
    </div>
  );
}
