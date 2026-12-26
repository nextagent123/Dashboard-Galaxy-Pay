"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useKh2027 } from "@/lib/kh2027/useKh2027";
import { aggregate, defaultMonth, f, fg, fgrowth, fpct, getProjects, goLive, margin, monthLabel, projectResult } from "@/lib/kh2027/calc";
import { GROUPS, GROUP_BY_NO } from "@/lib/kh2027/model";
import { BASIS, GROUP_INTRO, GROUP_KH2026, GROUP_TABLES } from "@/lib/kh2027/groupInfo";
import { groupRows, quarterOf, yearOf } from "@/lib/kh2027/groups";
import { Card, Donut, Head, Kh27Nav, KbToggle, Kpi, Loading, MarginPill, MonthSelect, PctPill, PlanActualChart, Pill, Seg, StatusPill } from "@/components/kh2027/ui";

const METRIC_NAME = { GMV: "GMV", DT: "Doanh thu", LN: "LN gộp" };
const share = (v, tot) => (tot > 0 && v ? v / tot : null);
const fz = (v, d = 2) => (v ? f(v, d) : "–");
const fgz = (v) => (v ? fg(v) : "–");

export default function GroupDetail2027() {
  const params = useParams();
  const no = String(params.no || "");
  const k = useKh2027();
  const [kb, setKb] = useState("KB2");
  const [m, setM] = useState(() => defaultMonth());
  const [metric, setMetric] = useState("DT");
  const [period, setPeriod] = useState("thang");
  if (!k.state) return <div className="k7"><Kh27Nav /><Loading error={k.error} /></div>;
  const g = GROUP_BY_NO[no];
  if (!g)
    return (
      <div className="k7">
        <Kh27Nav />
        <div className="k7-empty">
          Không tìm thấy nhóm {no}. <Link href="/kh2027/nhom">Về danh sách nhóm</Link>
        </div>
      </div>
    );

  const projects = getProjects(k.state);
  const { rows, live, total } = groupRows(projects, no, kb);
  const T = { GMV: yearOf({ plan: total }, "GMV"), DT: yearOf({ plan: total }, "DT"), LN: yearOf({ plan: total }, "LN") };
  const before = GROUP_KH2026[no] || {};
  const agg = aggregate(live, k.state, m);
  const excluded = kb === "KB1" ? projects.filter((p) => p.group === no && p.level === "TN") : [];
  const results = Object.fromEntries(live.map((p) => [p.ma, projectResult(p, k.state, m, k.today)]));
  const pipeCount = live.filter((p) => p.pipeline).length;
  const topRows = rows.filter((r) => r.depth === 0 && !(r.p?.stopped));
  const palette = ["#2f5fd0", "#12b392", "#ff9838", "#d6489f", "#19a3e6", "#8fc23a", "#8d9bbd", "#e4574f"];
  const idx = GROUPS.findIndex((x) => x.no === no);
  const prev = GROUPS[idx - 1];
  const next = GROUPS[idx + 1];

  return (
    <div className="k7">
      <Kh27Nav />
      <Head eyebrow={<Link href="/kh2027/nhom" style={{ color: "inherit" }}>← Kế hoạch theo nhóm</Link>} title={`Nhóm ${g.no} · ${g.name}`} sub={`${live.length} dự án · ${pipeCount} dự án mới cần go-live · kịch bản ${kb} · đơn vị tỷ đồng`}>
        <KbToggle kb={kb} setKb={setKb} />
        <MonthSelect m={m} setM={setM} />
      </Head>

      <p className="k7-note" style={{ margin: "-4px 0 14px", maxWidth: 900 }}>{GROUP_INTRO[no]}</p>

      <div className="k7-grid4">
        <Kpi variant="dark" label={`Doanh thu ${kb}`} value={f(T.DT)} sub={before.DT ? `${fgrowth(T.DT / before.DT - 1)} so KH 2026 (${f(before.DT)})` : "Nhóm mới năm 2027"} />
        <Kpi label="GMV" value={fgz(T.GMV)} sub={before.GMV ? `KH 2026: ${fg(before.GMV)} · ${fgrowth(T.GMV / before.GMV - 1)}` : `Take rate ${fpct(share(T.DT, T.GMV), 2)}`} />
        <Kpi variant="violet" label="LN gộp" value={f(T.LN)} sub={`Biên ${fpct(margin(T.LN, T.DT))}${before.LN ? ` · KH 2026: ${f(before.LN)} (${fgrowth(T.LN / before.LN - 1)})` : ""}`} />
        <Kpi variant="amber" label={`DT thực hiện lũy kế T${m}`} value={f(agg.DT.thCum)} sub={agg.DT.hasAct ? `${fpct(agg.DT.pctCum)} KH lũy kế ${f(agg.DT.khCum)}` : `Chưa nhập số · KH lũy kế ${f(agg.DT.khCum)}`} />
      </div>

      <Card title="Nguồn đóng góp GMV, doanh thu, lợi nhuận gộp" cap={`Kế hoạch 2027 ${kb} · tỷ trọng tính trên tổng nhóm`}>
        <div className="k7-tablewrap">
          <table className="k7-table">
            <thead>
              <tr>
                <th>Mã</th>
                <th>Nguồn đóng góp</th>
                <th className="r">GMV</th>
                <th className="r">Tỷ trọng</th>
                <th className="r">Doanh thu</th>
                <th className="r">Tỷ trọng</th>
                <th className="r">LN gộp</th>
                <th className="r">Tỷ trọng</th>
                <th className="r">Take rate</th>
                <th className="c">Biên LN</th>
                <th>Cơ sở tính</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const v = { GMV: yearOf(r, "GMV"), DT: yearOf(r, "DT"), LN: yearOf(r, "LN") };
                const sub = r.kind === "sub";
                const stopped = r.p?.stopped;
                const lnWait = !sub && v.LN === 0 && v.DT > 0;
                return (
                  <tr key={r.ma} className={sub ? "k7-subrow" : stopped ? "k7-dimrow" : undefined}>
                    <td className="ma">{r.ma}</td>
                    <td style={{ paddingLeft: r.depth ? 26 : undefined, minWidth: 200 }}>
                      {sub ? (
                        <b>{r.name}</b>
                      ) : (
                        <>
                          <Link href={`/kh2027/du-an/${r.ma}`}>{r.name}</Link>{" "}
                          {r.level === "TN" && <span className="k7-tag">KB2</span>} {r.p.pipeline && <Pill tone="violet">Dự án mới</Pill>} {stopped && <Pill tone="bad">Đã dừng</Pill>}
                        </>
                      )}
                    </td>
                    <td className="r">{fgz(v.GMV)}</td>
                    <td className="r k7-dim">{fpct(share(v.GMV, T.GMV))}</td>
                    <td className="r"><b>{fz(v.DT)}</b></td>
                    <td className="r k7-dim">{fpct(share(v.DT, T.DT))}</td>
                    <td className="r">{lnWait ? <Pill tone="warn">Chờ số</Pill> : fz(v.LN)}</td>
                    <td className="r k7-dim">{fpct(share(v.LN, T.LN))}</td>
                    <td className="r">{v.GMV > 0 && v.DT > 0 ? fpct(v.DT / v.GMV, 2) : "–"}</td>
                    <td className="c">{v.DT > 0 && !lnWait ? <MarginPill m={margin(v.LN, v.DT)} /> : "–"}</td>
                    <td className="k7-dim" style={{ minWidth: 180 }}>{sub ? `${r.count} dự án` : BASIS[r.ma] || ""}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <td></td>
                <td>Tổng nhóm {kb}</td>
                <td className="r">{fgz(T.GMV)}</td>
                <td className="r">100%</td>
                <td className="r">{f(T.DT)}</td>
                <td className="r">100%</td>
                <td className="r">{f(T.LN)}</td>
                <td className="r">100%</td>
                <td className="r">{T.GMV > 0 ? fpct(T.DT / T.GMV, 2) : "–"}</td>
                <td className="c"><MarginPill m={margin(T.LN, T.DT)} /></td>
                <td></td>
              </tr>
              {before.DT > 0 && (
                <>
                  <tr>
                    <td></td>
                    <td>KH 2026 nhóm</td>
                    <td className="r">{fgz(before.GMV)}</td>
                    <td></td>
                    <td className="r">{f(before.DT)}</td>
                    <td></td>
                    <td className="r">{f(before.LN)}</td>
                    <td colSpan={4} className="k7-dim">{before.note || ""}</td>
                  </tr>
                  <tr>
                    <td></td>
                    <td>Tăng trưởng so KH 2026</td>
                    <td className="r">{before.GMV ? fgrowth(T.GMV / before.GMV - 1) : "–"}</td>
                    <td></td>
                    <td className="r">{fgrowth(T.DT / before.DT - 1)}</td>
                    <td></td>
                    <td className="r">{fgrowth(T.LN / before.LN - 1)}</td>
                    <td colSpan={4}></td>
                  </tr>
                </>
              )}
            </tfoot>
          </table>
        </div>
        {excluded.length > 0 && (
          <div className="k7-note" style={{ marginTop: 10 }}>
            KB1 chưa tính {excluded.length} dự án tiềm năng: {excluded.map((p) => `${p.ma} ${p.short}`).join(", ")}. Chọn KB2 để xem đủ.
          </div>
        )}
      </Card>

      <div className="k7-grid2">
        <Card title="Cơ cấu doanh thu nhóm" cap={`Theo nguồn đóng góp · ${kb}`}>
          <Donut
            label="Cơ cấu doanh thu nhóm"
            items={topRows
              .map((r, i) => ({ name: `${r.ma} ${r.kind === "sub" ? r.name : r.short || r.name}`, value: yearOf(r, "DT"), color: palette[i % palette.length] }))
              .filter((x) => x.value > 0)}
          />
        </Card>
        <Card title={`${METRIC_NAME[metric]} kế hoạch và thực hiện`} cap="Cột: kế hoạch từng tháng · đường: thực hiện" right={<Seg label="Chỉ tiêu" value={metric} onChange={setMetric} options={[["DT", "DT"], ["LN", "LN"], ["GMV", "GMV"]]} />}>
          <PlanActualChart plan={agg.plan[metric]} act={agg.act[metric]} color={g.color} />
        </Card>
      </div>

      <Card
        title={`${METRIC_NAME[metric]} kế hoạch ${period === "thang" ? "theo tháng" : "theo quý"}`}
        cap={`Kế hoạch 2027 ${kb} · tỷ đồng`}
        right={
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Seg label="Chỉ tiêu" value={metric} onChange={setMetric} options={[["DT", "Doanh thu"], ["LN", "LN gộp"], ["GMV", "GMV"]]} />
            <Seg label="Kỳ" value={period} onChange={setPeriod} options={[["thang", "Tháng"], ["quy", "Quý"]]} />
          </div>
        }
      >
        <div className="k7-tablewrap">
          <table className="k7-table k7-months">
            <thead>
              <tr>
                <th>Dự án</th>
                {(period === "thang" ? Array.from({ length: 12 }, (_, i) => `T${i + 1}`) : ["Q1", "Q2", "Q3", "Q4"]).map((x) => (
                  <th key={x} className="r">{x}</th>
                ))}
                <th className="r">Cả năm</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const arr = period === "thang" ? r.plan[metric] : quarterOf(r.plan[metric]);
                return (
                  <tr key={r.ma} className={r.kind === "sub" ? "k7-subrow" : r.p?.stopped ? "k7-dimrow" : undefined}>
                    <td style={{ paddingLeft: r.depth ? 26 : undefined, whiteSpace: "nowrap" }}>
                      <span className="ma">{r.ma}</span> {r.kind === "sub" ? <b>{r.name}</b> : r.short || r.name}
                    </td>
                    {arr.map((v, i) => (
                      <td key={i} className="r">{metric === "GMV" ? fgz(v) : fz(v)}</td>
                    ))}
                    <td className="r"><b>{metric === "GMV" ? fgz(yearOf(r, metric)) : fz(yearOf(r, metric))}</b></td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <td>Tổng nhóm</td>
                {(period === "thang" ? total[metric] : quarterOf(total[metric])).map((v, i) => (
                  <td key={i} className="r">{metric === "GMV" ? fgz(v) : fz(v)}</td>
                ))}
                <td className="r">{metric === "GMV" ? fgz(T.GMV) : f(T[metric])}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>

      <Card title={`Theo dõi thực hiện đến T${m}/2027`} cap="Doanh thu (dự án chưa có KH doanh thu theo dõi theo GMV) · Đạt = TH lũy kế ÷ KH lũy kế">
        <div className="k7-tablewrap">
          <table className="k7-table">
            <thead>
              <tr>
                <th>Dự án</th>
                <th>Go-live</th>
                <th className="r">KH lũy kế</th>
                <th className="r">TH lũy kế</th>
                <th className="c">Đạt</th>
                <th className="r">KH năm</th>
                <th className="r">Dự báo năm</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {rows
                .filter((r) => r.kind === "project")
                .map((r) => {
                  const res = results[r.ma];
                  if (!res) {
                    return (
                      <tr key={r.ma} className="k7-dimrow">
                        <td style={{ paddingLeft: r.depth ? 26 : undefined }}><span className="ma">{r.ma}</span> {r.short || r.name}</td>
                        <td colSpan={6} className="k7-dim">Đã dừng triển khai</td>
                        <td><Pill tone="bad">Dừng</Pill></td>
                      </tr>
                    );
                  }
                  const b = res[res.key];
                  const gl = r.p.pipeline ? goLive(r.p, k.state, k.today) : null;
                  return (
                    <tr key={r.ma}>
                      <td style={{ paddingLeft: r.depth ? 26 : undefined }}>
                        <span className="ma">{r.ma}</span> <Link href={`/kh2027/du-an/${r.ma}`}>{r.short || r.name}</Link>
                        {res.key === "GMV" && <div className="k7-note">Theo GMV</div>}
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        {gl ? (
                          gl.actual ? <Pill tone="good">Go-live {monthLabel(gl.actual)}</Pill> : <span>MT {monthLabel(gl.target)} · {gl.commit ? `cam kết ${monthLabel(gl.commit)}` : <span style={{ color: "var(--amber)" }}>chờ cam kết</span>}</span>
                        ) : (
                          <span className="k7-dim">Đang vận hành</span>
                        )}
                      </td>
                      <td className="r">{res.key === "GMV" ? fg(b.khCum) : f(b.khCum)}</td>
                      <td className="r"><b>{b.hasAct ? (res.key === "GMV" ? fg(b.thCum) : f(b.thCum)) : "–"}</b></td>
                      <td className="c"><PctPill v={b.pctCum} /></td>
                      <td className="r">{res.key === "GMV" ? fg(b.khYear) : f(b.khYear)}</td>
                      <td className="r">{res.key === "GMV" ? fg(b.forecast) : f(b.forecast)}</td>
                      <td><StatusPill info={res.statusInfo} /></td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </Card>

      {(GROUP_TABLES[no] || []).length > 0 && (
        <div className="k7-grid2">
          {GROUP_TABLES[no].map((t) => (
            <Card key={t.title} title={t.title} cap={t.cap}>
              <div className="k7-tablewrap">
                <table className="k7-table">
                  <thead>
                    <tr>
                      {t.head.map((h, i) => (
                        <th key={i} className={i ? "r" : undefined}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {t.rows.map((row, ri) => (
                      <tr key={ri}>
                        {row.map((c, i) => (
                          <td key={i} className={i ? "r" : undefined} style={i === 0 ? { whiteSpace: "pre" } : undefined}>{c}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                  {t.foot && (
                    <tfoot>
                      <tr>
                        {t.foot.map((c, i) => (
                          <td key={i} className={i ? "r" : undefined}>{c}</td>
                        ))}
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
              {t.note && <div className="k7-note" style={{ marginTop: 10 }}>{t.note}</div>}
            </Card>
          ))}
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
        {prev ? <Link className="k7-btn" href={`/kh2027/nhom/${prev.no}`}>← Nhóm {prev.no}. {prev.name}</Link> : <span />}
        {next && <Link className="k7-btn" href={`/kh2027/nhom/${next.no}`}>Nhóm {next.no}. {next.name} →</Link>}
      </div>
    </div>
  );
}

