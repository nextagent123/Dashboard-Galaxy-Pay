"use client";

import { useState } from "react";
import Link from "next/link";
import { useKh2027 } from "@/lib/kh2027/useKh2027";
import { aggregate, f, fg, fgrowth, fpct, getProjects, inKb, margin, marginText } from "@/lib/kh2027/calc";
import { GROUPS } from "@/lib/kh2027/model";
import { COMPANY_2026, GROUP_KH2026, SALES_COST } from "@/lib/kh2027/groupInfo";
import { groupTotals } from "@/lib/kh2027/groups";
import { Card, Head, KbToggle, Loading, MonthSelect, PctPill, Pill, Seg } from "@/components/kh2027/ui";
import { useScope } from "@/components/kh2027/scope";
import { tip } from "@/components/ui/HoverTip";

const growth = (now, before) => (before > 0 ? now / before - 1 : null);

export default function Groups2027() {
  const k = useKh2027();
  const { kb, setKb, m, setM } = useScope();
  const [tab, setTab] = useState("kb");
  if (!k.state) return <div className="k7"><Loading error={k.error} /></div>;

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

  const share = (g) => (T.DT > 0 ? g.t.DT / T.DT : 0);
  const added = G.map((g) => ({ ...g, add: g.t2.DT - g.t1.DT }));
  const maxAdd = Math.max(0.0001, ...added.map((g) => g.add));
  const margins = G.filter((g) => g.t.DT > 0).map((g) => ({ ...g, mg: margin(g.t.LN, g.t.DT) })).sort((a, b) => (b.mg || 0) - (a.mg || 0));
  const maxMg = Math.max(0.0001, ...margins.map((g) => g.mg || 0));
  const avg = margin(T.LN, T.DT);

  return (
    <div className="k7">
      <Head title="Nhóm và dự án" sub={`Nhóm nào mang về bao nhiêu trong ${f(T.DT)} tỷ doanh thu ${kb}. Bấm vào nhóm để xem từng dự án.`}>
        <KbToggle kb={kb} setKb={setKb} />
        <MonthSelect m={m} setM={setM} />
      </Head>

      <div className="k7-groupcards">
        {G.map((g) => {
          const before = GROUP_KH2026[g.no]?.DT || 0;
          const key = g.agg.DT.khCum > 0 ? "DT" : "GMV";
          const plan = g.agg.plan.DT;
          const act = g.agg.act.DT;
          const max = Math.max(0.0001, ...plan, ...act.map((v) => v || 0));
          const h = (v) => `${Math.max(v > 0 ? 7 : 0, (v / max) * 100)}%`;
          return (
            <Link key={g.no} href={`/kh2027/nhom/${g.no}`} className="k7-gcard">
              <div className="top">
                <span className="k7-num" style={{ background: g.color }}>{g.no}</span>
                <div style={{ minWidth: 0 }}>
                  <h3>{g.name}</h3>
                  <div className="k7-cap">
                    {g.t.count} dự án{g.t.tn ? `, trong đó ${g.t.tn} tiềm năng` : ""}{g.stopped ? `, ${g.stopped} đã dừng` : ""}
                  </div>
                </div>
              </div>
              <div className="mid">
                <div>
                  <div className="v">{f(g.t.DT)}<small>tỷ, {fpct(share(g))} cả công ty</small></div>
                  <div className="k7-cap">
                    {before ? <><Delta v={growth(g.t.DT, before)} />{GROUP_KH2026[g.no]?.note ? "*" : ""} so kế hoạch 2026</> : "Nhóm mới năm 2027"}
                  </div>
                </div>
              </div>
              <div className={act.some((v) => v != null) ? "k7-bars has" : "k7-bars"} role="img" aria-label={`Kế hoạch doanh thu 12 tháng: ${plan.map((v, i) => `T${i + 1} ${f(v)}`).join(", ")}`}>
                {plan.map((v, i) => (
                  <span key={i} className={i + 1 === m ? "now" : ""} {...tip({ t: `${g.name}, tháng ${i + 1}`, c: g.color, rows: [["Kế hoạch", `${f(v)} tỷ`], act[i] != null && ["Thực hiện", `${f(act[i])} tỷ`], act[i] != null && v > 0 && ["Đạt", fpct(act[i] / v), act[i] / v >= 0.95 ? "good" : act[i] / v >= 0.8 ? "warn" : "bad"], ["Lũy kế kế hoạch", `${f(plan.slice(0, i + 1).reduce((a, x) => a + x, 0))} tỷ`]] })}>
                    <i style={{ height: h(v) }} />
                    {act[i] != null && <i style={{ height: h(act[i]) }} />}
                  </span>
                ))}
              </div>
              <dl>
                <div><dt>GMV</dt><dd>{g.t.GMV ? fg(g.t.GMV) : "–"}</dd></div>
                <div><dt>LN gộp</dt><dd>{f(g.t.LN)}</dd></div>
                {g.agg[key].pctCum != null && <div><dt>Đạt đến T{m}</dt><dd><PctPill v={g.agg[key].pctCum} /></dd></div>}
              </dl>
            </Link>
          );
        })}
      </div>
      {/* Ghi chú cho dấu * ở nhóm 6 */}
      <p className="k7-note k7-foot">
        * Kế hoạch 2026 của nhóm 6 gồm ID Check (RAR) 10,99 tỷ, dự án này đã dừng năm 2027. Không tính RAR, kế hoạch 2026 của nhóm là 4,19 tỷ nên kế hoạch 2027 (4,37 tỷ) tăng {fgrowth(4.366 / 4.188 - 1)}.
      </p>

      <Card
        title="So sánh các nhóm"
        cap={{
          kb: `KB2 thêm ${f(T2.DT - T1.DT)} tỷ doanh thu so với KB1. KB1 là dự án đang triển khai, KB2 cộng thêm dự án tiềm năng.`,
          bien: `Lợi nhuận gộp trên doanh thu, ${kb}. Vạch đứng là bình quân ${fpct(avg)}.`,
          quy: `Doanh thu (DT) và lợi nhuận gộp (LN) theo quý, ${kb}, tỷ đồng`,
          cp: "Hoa hồng đối tác, tiếp khách, quà tặng năm 2027, tỷ đồng",
        }[tab]}
        right={<Seg label="Chọn bảng" value={tab} onChange={setTab} options={[["kb", "KB1 và KB2"], ["bien", "Biên lợi nhuận"], ["quy", "Theo quý"], ["cp", "Chi phí bán hàng"]]} />}
      >
        {tab === "kb" && (
          <div className="k7-hbars two">
            {added.map((g) => (
              <div key={g.no} className={g.add > 0.004 ? "" : "zero"} {...tip({ t: g.name, c: g.color, rows: [["KB1 cam kết", `${f(g.t1.DT)} tỷ`], ["KB2 mở rộng", `${f(g.t2.DT)} tỷ`], ["Tăng thêm", g.add > 0.004 ? `+${f(g.add)} tỷ` : "Không đổi"], ["Dự án tiềm năng", g.t2.tn || 0]] })}>
                <span className="nm">{g.name}</span>
                <span className="trk"><i style={{ width: `${(g.add / maxAdd) * 100}%` }} /></span>
                <b>{g.add > 0.004 ? `+${f(g.add)}` : "Không đổi"}</b>
              </div>
            ))}
          </div>
        )}
        {tab === "bien" && (
          <div className="k7-hbars">
            {margins.map((g) => (
              <div key={g.no} {...tip({ t: g.name, c: g.color, rows: [["Doanh thu", `${f(g.t.DT)} tỷ`], ["Lợi nhuận gộp", `${f(g.t.LN)} tỷ`], ["Biên", marginText(g.mg)], ["Bình quân công ty", fpct(avg)]] })}>
                <span className="nm">{g.name}</span>
                <span className="trk">
                  <i style={{ width: `${((g.mg || 0) / maxMg) * 100}%` }} />
                  {avg != null && <em style={{ left: `${(avg / maxMg) * 100}%` }} />}
                </span>
                <b>{marginText(g.mg)}</b>
                <span className="det">{f(g.t.LN)} / {f(g.t.DT)}</span>
              </div>
            ))}
          </div>
        )}
        {tab === "kb" && (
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
        )}
        {tab === "quy" && (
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
        )}
        {tab === "cp" && (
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
        )}
      </Card>
    </div>
  );
}

function Delta({ v }) {
  return <b className={v == null ? "" : v < 0 ? "k7-down" : "k7-up"}>{fgrowth(v)}</b>;
}
