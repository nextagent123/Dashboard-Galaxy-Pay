"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useKh2027 } from "@/lib/kh2027/useKh2027";
import { f, fg, goLive, groupSummaries, hasRevenue, margin, monthLabel, planVersions, planYear, getProjects } from "@/lib/kh2027/calc";
import { GROUP_BY_NO, STAGES } from "@/lib/kh2027/model";
import { Card, Head, Kh27Nav, KbToggle, Kpi, Loading, MarginPill, Pill, Seg } from "@/components/kh2027/ui";
import GoLiveModal from "@/components/kh2027/GoLiveModal";

// LN gộp kế hoạch: dự án có doanh thu nhưng LN = 0 coi là "chờ số" (ví dụ 1.6 Payment Hub quốc tế).
const lnOf = (p) => {
  const ln = planYear(p, "LN");
  return ln === 0 && planYear(p, "DT") > 0 ? null : ln;
};

export default function PipelineGoLive2027() {
  const k = useKh2027();
  const [kb, setKb] = useState("KB2");
  const [open, setOpen] = useState(null);
  const [drag, setDrag] = useState(null); // { ma, over }
  const [toast, setToast] = useState(null);
  const [scope, setScope] = useState("moi"); // "moi" = dự án mới · "tat_ca" = toàn bộ dự án theo KB
  const toastTimer = useRef(null);

  if (!k.state) return <div className="k7"><Kh27Nav /><Loading error={k.error} /></div>;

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
  const pipeGroups = groups.filter((g) => g.pipe.length);

  return (
    <div className="k7">
      <Kh27Nav />
      <Head title="Pipeline go-live 2027" sub={`${pipe.length} dự án mới cần go-live · ${version.label} · đơn vị tỷ đồng`}>
        <KbToggle kb={kb} setKb={setKb} />
      </Head>

      {k.error && <div className="k7-alert bad">Không đồng bộ được dữ liệu mới nhất: {k.error}</div>}

      <div className="k7-grid4">
        <Kpi variant="dark" label={`Doanh thu pipeline · ${kb}`} value={f(P.dt)} sub={`LN gộp ${f(P.ln)} · biên ${fmtM(margin(P.ln, P.dt))} · ${live}/${pipe.length} đã go-live`} />
        <Kpi variant={noCommit ? "amber" : ""} label="Chờ Tech Hub cam kết" value={`${noCommit}/${pipe.length}`} sub={`${flagged} dự án có cờ cảnh báo`} />
        <Kpi variant={affected > 0 ? "amber" : ""} label="DT bị ảnh hưởng do lệch mốc" value={f(affected)} sub="Theo cam kết / go-live thực tế so mục tiêu" />
        <Kpi variant="violet" label="DT mất nếu cả pipeline trễ 1 tháng" value={f(loss1)} sub="Doanh thu kế hoạch của tháng mục tiêu" />
      </div>

      <Card
        title="Bảng tiến độ go-live"
        cap={canDrag ? "Kéo thẻ sang cột khác để đổi giai đoạn · bấm vào thẻ để cập nhật mốc" : "Bấm vào thẻ để xem và cập nhật mốc go-live"}
        right={<Seg label="Dự án hiển thị" value={scope} onChange={setScope} options={[["moi", `Dự án mới · ${pipe.length}`], ["tat_ca", `Tất cả ${kb} · ${all.length}`]]} />}
      >
        <ol className="k7-board" aria-label="Các giai đoạn go-live">
          {STAGES.map((s, si) => {
            const list = [...byStage[s.key]].sort((a, b) => planYear(b, "DT") - planYear(a, "DT"));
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
                      {list.length > 0 && <em>DT {f(dt)}</em>}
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
                        title={can ? "Kéo sang cột khác để đổi giai đoạn" : undefined}
                      >
                        <span className="k7-kc-top">
                          <span>{p.ma} · Nhóm {p.group}</span>
                          {p.level === "TN" && <span className="k7-tag">KB2</span>}
                        </span>
                        <span className="t">{p.short}</span>
                        <span className="m">
                          <span>{planYear(p, "DT") > 0 ? `DT ${f(planYear(p, "DT"))}` : `GMV ${fg(planYear(p, "GMV"))}`}</span>
                          {p.pipeline ? <span>MT {monthLabel(g.target)}</span> : <span>Đang vận hành</span>}
                        </span>
                        {p.pipeline && (
                          <span className="k7-kc-commit">
                            {g.actual ? (
                              <Pill tone="good">Go-live {monthLabel(g.actual)}</Pill>
                            ) : g.commit ? (
                              <Pill tone={g.lag > 0 ? "bad" : "good"}>Cam kết {monthLabel(g.commit)}</Pill>
                            ) : (
                              <Pill tone="warn" dot>Chờ cam kết</Pill>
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
        </ol>
      </Card>

      <Card title="Dự án mới theo nhóm" cap="Mục tiêu KD, cam kết Tech Hub và doanh thu chịu ảnh hưởng nếu trễ">
        <div className="k7-pgroups">
          {pipeGroups.map((g) => (
            <section key={g.no} className="k7-pgroup">
              <div className="k7-pgroup-head">
                <span className="k7-num sm" style={{ background: g.color }}>{g.no}</span>
                <h3>{g.name}</h3>
                <span className="k7-pgroup-stats">
                  <span>DT pipeline <b>{f(g.pipeDT)}</b></span>
                  <span>LN <b>{f(g.pipeLN)}</b></span>
                  <span className="amber">Mất nếu trễ 1 tháng <b>{f(g.pipe.reduce((a, p) => a + gl[p.ma].loss1, 0))}</b></span>
                </span>
                <Link href={`/kh2027/nhom/${g.no}`} className="k7-btn sm">Chi tiết nhóm →</Link>
              </div>
              <PipeTable rows={g.pipe} gl={gl} onOpen={setOpen} />
            </section>
          ))}
          {!pipeGroups.length && <div className="k7-empty">Không có dự án mới trong {kb}.</div>}
        </div>
      </Card>

      <Card title="Cách đọc" cap="Quy ước tính trên trang này">
        <ul className="k7-howto">
          <li><b>Mục tiêu KD</b>: mặc định là tháng đầu tiên có doanh thu trong kế hoạch 2027; Kinh doanh điều chỉnh khi cần.</li>
          <li><b>Lệch mốc</b> = tháng cam kết Tech Hub − tháng mục tiêu KD (≤ 0 là ổn).</li>
          <li><b>DT mất nếu trễ 1 tháng</b> = doanh thu kế hoạch của tháng mục tiêu. <b>DT bị ảnh hưởng</b> = tổng KH doanh thu từ tháng mục tiêu đến trước tháng cam kết (sau go-live: trước tháng go-live thực tế).</li>
          <li><b>Cảnh báo</b> khi chưa có cam kết trong vòng 60 ngày trước mục tiêu, cam kết muộn hơn mục tiêu, hoặc đã qua ngày cam kết mà chưa go-live. Họp pipeline 2 tuần/lần, chỉ xem dự án có cờ.</li>
        </ul>
      </Card>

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
  const sorted = [...rows].sort((a, b) => planYear(b, "DT") - planYear(a, "DT"));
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
            <th className="r">DT 2027</th>
            <th className="r">LN gộp</th>
            <th className="c">Biên LN</th>
            <th className="r">GMV</th>
            <th>Mục tiêu KD</th>
            <th>Cam kết TH</th>
            <th className="c">Lệch mốc</th>
            <th className="r">DT ảnh hưởng</th>
            <th>Mất nếu trễ 1 tháng</th>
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
                    {g.flags.map((x) => (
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
                    <Pill tone="warn" dot>Chờ cam kết</Pill>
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
