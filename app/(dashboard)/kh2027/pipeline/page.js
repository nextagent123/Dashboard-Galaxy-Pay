"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useKh2027 } from "@/lib/kh2027/useKh2027";
import { f, fg, goLive, groupSummaries, hasRevenue, margin, monthLabel, planVersions, planYear, getProjects } from "@/lib/kh2027/calc";
import { GROUP_BY_NO, STAGES } from "@/lib/kh2027/model";
import { Card, Head, KbToggle, Kpi, Loading, MarginPill, Pill, Seg } from "@/components/kh2027/ui";
import { milestoneGaps } from "@/lib/kh2027/crossCheck";
import { useDauVao } from "@/lib/dauvao2027/useDauVao";
import { useScope } from "@/components/kh2027/scope";
import { tip } from "@/components/ui/HoverTip";
import GoLiveModal from "@/components/kh2027/GoLiveModal";

// LN gộp kế hoạch: dự án có doanh thu nhưng LN = 0 coi là "chờ số" (ví dụ 1.6 Payment Hub quốc tế).
const lnOf = (p) => {
  const ln = planYear(p, "LN");
  return ln === 0 && planYear(p, "DT") > 0 ? null : ln;
};

// Mốc gần nhất lên trước, cùng mốc thì doanh thu lớn lên trước.
const byDate = (gl) => (a, b) => String(gl[a.ma].target).localeCompare(String(gl[b.ma].target)) || planYear(b, "DT") - planYear(a, "DT");

export default function PipelineGoLive2027() {
  const k = useKh2027();
  const inputs = useDauVao().items;
  const { kb, setKb } = useScope();
  const [view, setView] = useState("bang"); // "bang" = kéo thả theo giai đoạn, "ds" = danh sách theo nhóm
  const [open, setOpen] = useState(null);
  const [drag, setDrag] = useState(null); // { ma, over }
  const [toast, setToast] = useState(null);
  const [scope, setScope] = useState("moi"); // "moi" = dự án mới · "tat_ca" = toàn bộ dự án theo KB
  const toastTimer = useRef(null);

  if (!k.state) return <div className="k7"><Loading error={k.error} /></div>;

  const projects = getProjects(k.state);
  const groups = groupSummaries(projects, kb);
  const pipe = groups.flatMap((g) => g.pipe);
  const tot = (list, key) => list.reduce((a, p) => a + planYear(p, key), 0);
  const all = groups.flatMap((g) => g.all);
  const gl = Object.fromEntries(all.map((p) => [p.ma, { ...goLive(p, k.state, k.today), inPipe: !!p.pipeline }]));
  const cards = scope === "moi" ? pipe : all;
  const P = { dt: tot(pipe, "DT"), ln: tot(pipe, "LN") };
  const loss1 = pipe.reduce((a, p) => a + gl[p.ma].loss1, 0);
  const affected = pipe.reduce((a, p) => a + gl[p.ma].affected.DT, 0);
  const noCommit = pipe.filter((p) => !gl[p.ma].commit && !gl[p.ma].actual).length;
  const flagged = pipe.filter((p) => gl[p.ma].flags.length).length;
  const overdue = pipe.filter((p) => gl[p.ma].late).length;
  const live = pipe.filter((p) => gl[p.ma].actual || gl[p.ma].stage === "co_doanh_thu").length;
  const version = planVersions(k.state).find((v) => v.id === (k.state.plans?.active || planVersions(k.state)[0].id)) || planVersions(k.state)[0];
  const canDrag = cards.some((p) => k.can("golive.tech", p.ma));

  function notify(tone, text, keep = false) {
    clearTimeout(toastTimer.current);
    setToast({ tone, text });
    if (!keep) toastTimer.current = setTimeout(() => setToast(null), tone === "bad" ? 8000 : 4500);
  }

  // Kéo thả thẻ dự án sang giai đoạn khác (người có quyền Tech Hub / Admin).
  async function moveTo(ma, stage) {
    setDrag(null);
    const p = cards.find((x) => x.ma === ma);
    if (!p || gl[ma].stage === stage) return;
    if (stage === "co_doanh_thu" && p.pipeline) {
      notify("info", `“Có doanh thu” tự chuyển khi ${p.short} có doanh thu thực hiện > 0 ở trang Nhập số liệu.`);
      return;
    }
    if (hasRevenue(k.state, ma) && stage !== "co_doanh_thu") {
      notify("info", `${p.short} đã có doanh thu thực hiện nên luôn nằm ở “Có doanh thu”.`);
      return;
    }
    const label = STAGES.find((x) => x.key === stage)?.label;
    notify("info", `Đang chuyển ${p.short} sang “${label}”…`, true);
    try {
      await k.act("golive.update", { ma, fields: { stage } });
      const after = gl[ma].actual && ["cho_cam_ket", "phat_trien", "uat"].includes(stage);
      notify("good", after ? `${p.short} đã có ngày go-live thực tế nên vẫn ở “Go-live”. Xóa ngày go-live thực tế trong “Cập nhật” nếu cần.` : `Đã chuyển ${p.short} sang “${label}”.`);
    } catch (e) {
      notify("bad", e.message);
    }
  }

  const byStage = Object.fromEntries(STAGES.map((s) => [s.key, []]));
  cards.forEach((p) => byStage[gl[p.ma].stage]?.push(p));
  const gaps = milestoneGaps(all, inputs, k.state, k.today);
  const pipeGroups = groups.filter((g) => g.pipe.length);

  return (
    <div className="k7">
      <Head title="Tiến độ go-live" sub={`${pipe.length} dự án mới phải chạy trong năm, ${live} đã go-live. ${version.label}, đơn vị tỷ đồng`}>
        <KbToggle kb={kb} setKb={setKb} />
      </Head>

      {k.error && <div className="k7-alert bad">Không đồng bộ được dữ liệu mới nhất: {k.error}</div>}

      <div className="k7-grid4">
        <Kpi variant="dark" label={`Doanh thu ${pipe.length} dự án mới`} value={f(P.dt)} sub={`Lợi nhuận gộp ${f(P.ln)}, biên ${fmtM(margin(P.ln, P.dt))}`} />
        <Kpi variant={noCommit ? "amber" : ""} label="Chờ Tech Hub cam kết ngày" value={`${noCommit}/${pipe.length}`} sub={`${flagged} dự án có cảnh báo gấp`} />
        <Kpi label="Mất nếu tất cả trễ 1 tháng" value={f(loss1)} sub="Doanh thu kế hoạch của tháng mục tiêu" />
        <Kpi variant={affected > 0 ? "amber" : ""} label="Đã mất do lệch mốc" value={f(affected)} sub={overdue ? `${overdue} dự án đang quá hạn, tự tính đến hết tháng trước` : "Quá tháng mục tiêu mà chưa go-live sẽ tự tính"} />
      </div>

      <Card
        title={view === "bang" ? "Dự án đang ở giai đoạn nào" : "Mốc và doanh thu của từng dự án mới"}
        cap={view === "ds" ? "Mục tiêu của Kinh doanh, cam kết của Tech Hub và doanh thu chịu ảnh hưởng nếu trễ" : canDrag ? "Mốc gần nhất xếp trên cùng. Kéo thẻ sang cột khác để đổi giai đoạn, bấm vào thẻ để cập nhật mốc." : "Bấm vào thẻ để xem và cập nhật mốc go-live"}
        right={<div className="k7-tools">
          {view === "bang" && <Seg label="Dự án hiển thị" value={scope} onChange={setScope} options={[["moi", `Dự án mới (${pipe.length})`], ["tat_ca", `Tất cả ${kb} (${all.length})`]]} />}
          <Seg label="Cách xem" value={view} onChange={setView} options={[["bang", "Theo giai đoạn"], ["ds", "Danh sách"]]} />
        </div>}
      >
        {view === "bang" && <ol className="k7-board" aria-label="Các giai đoạn go-live">
          {STAGES.map((s, si) => {
            const list = [...byStage[s.key]].sort((a, b) => byDate(gl)(a, b));
            const dt = list.reduce((a, p) => a + planYear(p, "DT"), 0);
            const hot = s.key === "cho_cam_ket" && list.some((p) => p.pipeline);
            return (
              <li
                key={s.key}
                className={`k7-lane ${hot ? "hot" : ""} ${drag?.over === s.key ? "drop" : ""}`}
                onDragOver={(e) => {
                  if (!drag) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (drag.over !== s.key) setDrag({ ...drag, over: s.key });
                }}
                onDragLeave={(e) => {
                  if (drag && !e.currentTarget.contains(e.relatedTarget)) setDrag({ ...drag, over: null });
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const ma = e.dataTransfer.getData("text/plain") || drag?.ma;
                  if (ma) moveTo(ma, s.key);
                }}
              >
                <div className="k7-lane-head">
                  <span className="k7-step">{si + 1}</span>
                  <div className="k7-lane-title">
                    <b>{s.label}</b>
                    <span>
                      <span className={`k7-owner ${s.owner === "Kinh doanh" ? "kd" : "th"}`}>{s.owner}</span>
                      {list.length > 0 && <em>{f(dt)} tỷ</em>}
                    </span>
                  </div>
                  <span className="k7-lane-n">{list.length}</span>
                </div>
                <div className="k7-lane-body">
                  {list.map((p) => {
                    const g = gl[p.ma];
                    const grp = GROUP_BY_NO[p.group];
                    const can = k.can("golive.tech", p.ma);
                    return (
                      <button
                        type="button"
                        key={p.ma}
                        className={`k7-kcard ${drag?.ma === p.ma ? "dragging" : ""}`}
                        style={{ "--gc": grp?.color }}
                        draggable={can}
                        onDragStart={(e) => {
                          e.dataTransfer.setData("text/plain", p.ma);
                          e.dataTransfer.effectAllowed = "move";
                          setDrag({ ma: p.ma, over: null });
                        }}
                        onDragEnd={() => setDrag(null)}
                        onClick={() => setOpen(p)}
                        {...tip({
                          t: `${p.ma} ${p.short}`,
                          c: grp?.color,
                          rows: [
                            ["Doanh thu 2027", `${f(planYear(p, "DT"))} tỷ`],
                            ["Lợi nhuận gộp", lnOf(p) == null ? "Chờ số" : `${f(lnOf(p))} tỷ`],
                            planYear(p, "GMV") > 0 && ["GMV", `${fg(planYear(p, "GMV"))} tỷ`],
                            p.pipeline && ["Mục tiêu go-live", monthLabel(g.target)],
                            p.pipeline && ["Tech Hub cam kết", g.commit ? monthLabel(g.commit) : "Chưa có", g.commit ? "" : "warn"],
                            p.pipeline && g.lag != null && ["Lệch mốc", `${g.lag > 0 ? "+" : ""}${g.lag} tháng`, g.lag > 0 ? "bad" : "good"],
                            g.affected.DT > 0 && ["Đã mất do lệch mốc", `${f(g.affected.DT)} tỷ`, "bad"],
                            p.pipeline && !g.actual && ["Trễ 1 tháng mất", `${f(g.loss1)} tỷ`],
                          ],
                          s: g.blocker ? `Vướng mắc: ${g.blocker}` : "",
                        })}
                      >
                        <span className="k7-kc-top">
                          <span>{p.ma}</span>
                          {p.level === "TN" && <span className="k7-tag">KB2</span>}
                        </span>
                        <span className="t">{p.short}</span>
                        <span className="m">
                          <span>{planYear(p, "DT") > 0 ? `${f(planYear(p, "DT"))} tỷ` : `GMV ${fg(planYear(p, "GMV"))} tỷ`}</span>
                          {p.pipeline ? <span>Mục tiêu {monthLabel(g.target)}</span> : <span>Đang vận hành</span>}
                        </span>
                        {p.pipeline && (
                          <span className="k7-kc-commit">
                            {g.actual ? (
                              <Pill tone="good">Go-live {monthLabel(g.actual)}</Pill>
                            ) : g.commit ? (
                              <Pill tone={g.lag > 0 ? "bad" : "good"}>Cam kết {monthLabel(g.commit)}</Pill>
                            ) : (
                              <Pill tone={g.flags.some((x) => x.key === "no_commit") ? "bad" : "warn"} dot>{g.flags.some((x) => x.key === "no_commit") ? "Gấp, chờ cam kết" : "Chờ cam kết"}</Pill>
                            )}
                            {g.flags
                              .filter((x) => x.key !== "no_commit")
                              .map((x) => (
                                <Pill key={x.key} tone={x.tone}>{x.label}</Pill>
                              ))}
                          </span>
                        )}
                      </button>
                    );
                  })}
                  {!list.length && <div className="k7-lane-empty">{canDrag ? "Kéo thẻ dự án vào đây" : "Chưa có dự án"}</div>}
                </div>
              </li>
            );
          })}
        </ol>}

        {view === "ds" && <div className="k7-pgroups">
          {pipeGroups.map((g) => (
            <section key={g.no} className="k7-pgroup">
              <div className="k7-pgroup-head">
                <span className="k7-num sm" style={{ background: g.color }}>{g.no}</span>
                <h3>{g.name}</h3>
                <span className="k7-pgroup-stats">
                  <span>Doanh thu <b>{f(g.pipeDT)}</b></span>
                  <span>Lợi nhuận gộp <b>{f(g.pipeLN)}</b></span>
                  <span className="amber">Mất nếu trễ 1 tháng <b>{f(g.pipe.reduce((a, p) => a + gl[p.ma].loss1, 0))}</b></span>
                </span>
                <Link href={`/kh2027/nhom/${g.no}`} className="k7-btn sm">Chi tiết nhóm →</Link>
              </div>
              <PipeTable rows={g.pipe} gl={gl} onOpen={setOpen} />
            </section>
          ))}
          {!pipeGroups.length && <div className="k7-empty">Không có dự án mới trong {kb}.</div>}
        </div>}
      </Card>

      {gaps.length > 0 && (
        <Card title={`${gaps.length} dự án có mốc chưa khớp với Quản lý đầu vào`} cap="Cùng một dự án nhưng hai nơi ghi khác nhau. Cần chốt lại một mốc.">
          <ul className="k7-gaps">
            {gaps.map((x) => (
              <li key={x.p.ma}>
                <Link href={`/kh2027/du-an/${x.p.ma}`}>{x.p.ma} {x.p.short}</Link>
                <span>{x.p.pipeline ? "Mục tiêu go-live" : "Có doanh thu từ"} <b>{x.plan}</b></span>
                <span>Đầu vào ghi <b>{x.input.toLowerCase().startsWith("chưa") ? "chưa có mốc" : x.input}</b></span>
                <em>{x.noDate ? "Bổ sung mốc đầu vào" : x.later ? "Doanh thu tính sớm hơn đầu vào" : "Đầu vào sẵn sàng sớm hơn kế hoạch"}</em>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <details className="k7-card k7-more">
        <summary>Các con số trên trang này được tính thế nào</summary>
        <ul className="k7-howto">
          <li><b>Mục tiêu KD</b>: mặc định là tháng đầu tiên có doanh thu trong kế hoạch 2027; Kinh doanh điều chỉnh khi cần.</li>
          <li><b>Lệch mốc</b> = tháng cam kết Tech Hub − tháng mục tiêu KD (≤ 0 là ổn). Đã qua tháng mục tiêu và tháng cam kết mà chưa go-live thì tự tính đến tháng hiện tại.</li>
          <li><b>Trễ 1 tháng mất</b> = doanh thu kế hoạch của tháng mục tiêu. <b>Đã mất do lệch mốc</b> = tổng KH doanh thu từ tháng mục tiêu đến trước tháng cam kết (sau go-live: trước tháng go-live thực tế; đang quá hạn: trước tháng hiện tại). Khi nhập cam kết mới hoặc ngày go-live thật thì tính lại theo ngày đó.</li>
          <li><b>Cảnh báo</b> khi chưa có cam kết trong vòng 60 ngày trước mục tiêu, cam kết muộn hơn mục tiêu, hoặc đã qua ngày cam kết mà chưa go-live. Đến tháng mục tiêu thì báo “Đến hạn tháng này”. Họp pipeline 2 tuần/lần, chỉ xem dự án có cờ.</li>
        </ul>
      </details>

      {toast && (
        <div className={`k7-toast ${toast.tone}`} role="status">
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)} aria-label="Đóng thông báo">×</button>
        </div>
      )}

      {open && <GoLiveModal p={open} k={k} onClose={() => setOpen(null)} />}
    </div>
  );
}

const fmtM = (m) => (m == null ? "Chờ số" : (m * 100).toLocaleString("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "%");

function PipeTable({ rows, gl, onOpen }) {
  const sorted = [...rows].sort(byDate(gl));
  const maxLoss = Math.max(0.01, ...Object.entries(gl).filter(([, g]) => g.inPipe).map(([, g]) => g.loss1));
  return (
    <div className="k7-tablewrap">
      <table className="k7-table k7-ptable">
        <colgroup>
          <col style={{ width: "21%" }} />
          <col style={{ width: "7%" }} />
          <col style={{ width: "6%" }} />
          <col style={{ width: "7%" }} />
          <col style={{ width: "6%" }} />
          <col style={{ width: "8%" }} />
          <col style={{ width: "10%" }} />
          <col style={{ width: "6%" }} />
          <col style={{ width: "7%" }} />
          <col style={{ width: "13%" }} />
          <col style={{ width: "9%" }} />
        </colgroup>
        <thead>
          <tr>
            <th>Dự án</th>
            <th className="r">Doanh thu</th>
            <th className="r">LN gộp</th>
            <th className="c">Biên LN</th>
            <th className="r">GMV</th>
            <th>Mục tiêu</th>
            <th>Tech Hub cam kết</th>
            <th className="c">Lệch mốc</th>
            <th className="r">Đã mất</th>
            <th>Trễ 1 tháng mất</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((p) => {
            const g = gl[p.ma];
            const ln = lnOf(p);
            const gmv = planYear(p, "GMV");
            return (
              <tr key={p.ma}>
                <td>
                  <span className="ma">{p.ma}</span>{" "}
                  <Link href={`/kh2027/du-an/${p.ma}`}>{p.short}</Link> {p.level === "TN" && <span className="k7-tag">KB2</span>}
                  <div className="k7-flags" style={{ marginTop: g.flags.length ? 4 : 0 }}>
                    {g.flags.filter((x) => x.key !== "no_commit").map((x) => (
                      <Pill key={x.key} tone={x.tone}>
                        {x.label}
                      </Pill>
                    ))}
                  </div>
                </td>
                <td className="r"><b>{f(planYear(p, "DT"))}</b></td>
                <td className="r">{ln == null ? "–" : f(ln)}</td>
                <td className="c"><MarginPill m={ln == null ? null : margin(ln, planYear(p, "DT"))} /></td>
                <td className="r">{gmv > 0 ? fg(gmv) : "–"}</td>
                <td><Pill tone="violet">{monthLabel(g.target)}</Pill></td>
                <td>
                  {g.actual ? (
                    <Pill tone="good">Go-live {monthLabel(g.actual)}</Pill>
                  ) : g.commit ? (
                    <Pill tone={g.lag > 0 ? "bad" : "good"}>{monthLabel(g.commit)}</Pill>
                  ) : (
                    <Pill tone={g.flags.some((x) => x.key === "no_commit") ? "bad" : "warn"} dot>{g.flags.some((x) => x.key === "no_commit") ? "Gấp, chưa có" : "Chưa có"}</Pill>
                  )}
                </td>
                <td className="c">{g.lag == null ? "–" : <b style={{ color: g.lag > 0 ? "var(--red)" : "var(--green)" }}>{g.lag > 0 ? `+${g.lag}` : g.lag}</b>}</td>
                <td className="r" style={{ color: g.affected.DT > 0 ? "var(--red)" : undefined }}>{g.affected.DT > 0 ? f(g.affected.DT) : "–"}</td>
                <td>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div className="k7-bar" style={{ flex: 1 }}>
                      <span style={{ width: `${Math.max(4, (g.loss1 / maxLoss) * 100)}%`, background: "var(--amber)" }} />
                    </div>
                    <b style={{ minWidth: 40, textAlign: "right" }}>{f(g.loss1)}</b>
                  </div>
                </td>
                <td className="r">
                  <button type="button" className="k7-btn sm" onClick={() => onOpen(p)}>
                    Cập nhật
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
