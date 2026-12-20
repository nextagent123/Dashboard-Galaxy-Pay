"use client";

import { useState } from "react";
import Link from "next/link";
import { useKh2027 } from "@/lib/kh2027/useKh2027";
import { f, fg, goLive, groupSummaries, hasRevenue, margin, monthLabel, planVersions, planYear, runningText, getProjects } from "@/lib/kh2027/calc";
import { STAGES } from "@/lib/kh2027/model";
import { Card, Donut, Head, Kh27Nav, KbToggle, Kpi, Loading, MarginBars, MarginPill, Pill, Seg } from "@/components/kh2027/ui";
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
  const [moveMsg, setMoveMsg] = useState(null);
  const [scope, setScope] = useState("moi"); // "moi" = 11 dự án mới · "tat_ca" = toàn bộ dự án theo KB

  if (!k.state) return <div className="k7"><Kh27Nav /><Loading error={k.error} /></div>;

  const projects = getProjects(k.state);
  const groups = groupSummaries(projects, kb);
  const pipe = groups.flatMap((g) => g.pipe);
  const tot = (list, key) => list.reduce((a, p) => a + planYear(p, key), 0);
  const all = groups.flatMap((g) => g.all);
  const gl = Object.fromEntries(all.map((p) => [p.ma, { ...goLive(p, k.state, k.today), inPipe: !!p.pipeline }]));
  const cards = scope === "moi" ? pipe : all;
  const T = { dt: tot(all, "DT"), ln: tot(all, "LN"), gmv: tot(all, "GMV") };
  const P = { dt: tot(pipe, "DT"), ln: tot(pipe, "LN") };
  const loss1 = pipe.reduce((a, p) => a + gl[p.ma].loss1, 0);
  const affected = pipe.reduce((a, p) => a + gl[p.ma].affected.DT, 0);
  const noCommit = pipe.filter((p) => !gl[p.ma].commit && !gl[p.ma].actual).length;
  const flagged = pipe.filter((p) => gl[p.ma].flags.length).length;
  const avg = margin(T.ln, T.dt);
  const version = planVersions(k.state).find((v) => v.id === (k.state.plans?.active || planVersions(k.state)[0].id)) || planVersions(k.state)[0];
  const runCount = all.filter((p) => !p.pipeline).length;

  // Kéo thả thẻ dự án sang giai đoạn khác (người có quyền Tech Hub / Admin).
  async function moveTo(ma, stage) {
    setDrag(null);
    const p = cards.find((x) => x.ma === ma);
    if (!p || gl[ma].stage === stage) return;
    if (stage === "co_doanh_thu" && p.pipeline) {
      setMoveMsg({ tone: "info", text: `“Có doanh thu” tự chuyển khi ${p.short} có số doanh thu thực hiện > 0 ở trang Nhập số liệu.` });
      return;
    }
    if (hasRevenue(k.state, ma) && stage !== "co_doanh_thu") {
      setMoveMsg({ tone: "info", text: `${p.short} đã có doanh thu thực hiện nên luôn nằm ở “Có doanh thu”.` });
      return;
    }
    const label = STAGES.find((x) => x.key === stage)?.label;
    setMoveMsg({ tone: "info", text: `Đang chuyển ${p.short} sang “${label}”…` });
    try {
      await k.act("golive.update", { ma, fields: { stage } });
      const after = gl[ma].actual && ["cho_cam_ket", "phat_trien", "uat"].includes(stage);
      setMoveMsg({ tone: "good", text: after ? `${p.short} đã có ngày go-live thực tế nên vẫn hiện ở “Go-live”. Xóa ngày go-live thực tế trong “Cập nhật” nếu cần.` : `Đã chuyển ${p.short} sang “${label}”.` });
    } catch (e) {
      setMoveMsg({ tone: "bad", text: e.message });
    }
  }

  const stageCounts = Object.fromEntries(STAGES.map((s) => [s.key, []]));
  cards.forEach((p) => stageCounts[gl[p.ma].stage]?.push(p));

  return (
    <div className="k7">
      <Kh27Nav />
      <Head title="Pipeline go-live dự án 2027" sub="Kinh doanh giữ đóng góp và mục tiêu go-live · Tech Hub giữ cam kết và tiến độ">
        <KbToggle kb={kb} setKb={setKb} />
        <span className="k7-chip">{version.label} · đơn vị tỷ đồng</span>
      </Head>

      {k.error && <div className="k7-alert bad">Không đồng bộ được dữ liệu mới nhất: {k.error}</div>}

      <div className={`k7-alert ${affected > 0 || flagged ? "bad" : "info"}`} style={{ display: "flex", gap: 18, flexWrap: "wrap", alignItems: "center" }}>
        <span>
          <b>Doanh thu bị ảnh hưởng do lệch mốc go-live: {f(affected)} tỷ</b>
        </span>
        <span>{noCommit}/{pipe.length} dự án chờ Tech Hub cam kết</span>
        <span>{flagged} dự án có cờ cảnh báo</span>
      </div>

      <div className="k7-grid4">
        <Kpi variant="dark" label={`Doanh thu kế hoạch 2027 · ${kb}`} value={f(T.dt)} sub={`GMV ${fg(T.gmv)} · LN gộp ${f(T.ln)} · biên ${(avg * 100).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%`} />
        <Kpi label={`Đang vận hành · ${runCount} dự án`} value={f(T.dt - P.dt)} sub="Theo dõi kết quả hằng tháng" />
        <Kpi variant="violet" label={`Pipeline · ${pipe.length} dự án mới`} value={f(P.dt)} sub={`LN gộp ${f(P.ln)} · cần go-live đúng hạn`} />
        <Kpi variant="amber" label="DT mất nếu cả pipeline trễ 1 tháng" value={f(loss1)} sub={`${noCommit}/${pipe.length} dự án chờ Tech Hub cam kết`} />
      </div>

      <div className="k7-grid2">
        <Card title="Cơ cấu doanh thu 2027 theo nhóm" cap={`Toàn bộ kế hoạch ${kb} · 6 nhóm dự án`}>
          <Donut label="Cơ cấu doanh thu 2027" items={groups.map((g) => ({ name: g.name, value: g.dt, color: g.color }))} />
        </Card>
        <Card title="Cơ cấu doanh thu pipeline" cap={`${pipe.length} dự án mới cần go-live · theo nhóm`}>
          <Donut label="Cơ cấu doanh thu pipeline" items={groups.map((g) => ({ name: g.name, value: g.pipeDT, color: g.color }))} />
        </Card>
      </div>

      <Card
        title="Biên lợi nhuận gộp theo nhóm"
        cap={`Biên LN gộp = LN gộp ÷ doanh thu · kế hoạch 2027 ${kb}`}
        right={
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <Pill tone="good">≥ 20% tốt</Pill>
            <Pill tone="warn">10–20% trung bình</Pill>
            <Pill tone="bad">&lt; 10% thấp</Pill>
          </div>
        }
      >
        <div className="k7-grid3" style={{ marginBottom: 16 }}>
          <Kpi variant="dark" label="Toàn kế hoạch" value={fmtM(avg)} />
          <Kpi variant="violet" label="Pipeline dự án mới" value={fmtM(margin(P.ln, P.dt))} />
          <Kpi label="Đang vận hành" value={fmtM(margin(T.ln - P.ln, T.dt - P.dt))} />
        </div>
        <MarginBars
          avg={avg}
          rows={groups
            .filter((g) => g.dt > 0)
            .map((g) => ({ name: g.name, color: g.color, ln: g.ln, dt: g.dt, m: margin(g.ln, g.dt) }))
            .sort((a, b) => (b.m || 0) - (a.m || 0))}
        />
        <div className="k7-note" style={{ marginTop: 10 }}>Vạch đen trên mỗi thanh là biên bình quân toàn kế hoạch.</div>
      </Card>

      <Card title="Các bước của pipeline" cap={pipe.some((p) => k.can("golive.tech", p.ma)) ? "Kéo thả thẻ dự án sang cột khác để đổi giai đoạn · bấm vào thẻ để cập nhật mốc go-live" : "Bấm vào thẻ dự án để xem và cập nhật mốc go-live"} right={<span className="k7-note">Kinh doanh giữ đóng góp và mục tiêu · Tech Hub giữ cam kết và tiến độ</span>}>
        <div className="k7-scope">
          <Seg label="Dự án hiển thị" value={scope} onChange={setScope} options={[["moi", `Dự án mới (${pipe.length})`], ["tat_ca", `Tất cả dự án ${kb} (${all.length})`]]} />
          {scope === "tat_ca" && <span className="k7-note">Dự án đang vận hành nằm ở “Có doanh thu”. Chọn KB1/KB2 ở đầu trang để đổi danh sách.</span>}
        </div>
        {moveMsg && <div className={`k7-alert ${moveMsg.tone}`} style={{ marginBottom: 10 }}>{moveMsg.text}</div>}
        <div className="k7-kanban">
          {STAGES.map((s) => {
            const list = stageCounts[s.key];
            return (
              <div
                key={s.key}
                className={`k7-col ${s.key === "cho_cam_ket" && list.length ? "hot" : ""} ${drag?.over === s.key ? "drop" : ""}`}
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
                <div className="k7-col-head">
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <span className={`k7-owner ${s.owner === "Kinh doanh" ? "kd" : "th"}`} style={{ alignSelf: "flex-start" }}>
                      {s.owner}
                    </span>
                    <span className="t">{s.label}</span>
                  </div>
                  <span className="n">{list.length}</span>
                </div>
                {list
                  .sort((a, b) => planYear(b, "DT") - planYear(a, "DT"))
                  .map((p) => {
                    const g = gl[p.ma];
                    return (
                      <button
                        type="button"
                        key={p.ma}
                        className={`k7-kcard ${drag?.ma === p.ma ? "dragging" : ""}`}
                        draggable={k.can("golive.tech", p.ma)}
                        onDragStart={(e) => {
                          e.dataTransfer.setData("text/plain", p.ma);
                          e.dataTransfer.effectAllowed = "move";
                          setDrag({ ma: p.ma, over: null });
                        }}
                        onDragEnd={() => setDrag(null)}
                        onClick={() => setOpen(p)}
                        title={k.can("golive.tech", p.ma) ? "Kéo sang cột khác để đổi giai đoạn" : undefined}
                      >
                        <span className="t">
                          <span className="ma" style={{ color: "var(--text-faint)", fontWeight: 500 }}>{p.ma}</span> {p.short}
                        </span>
                        <span className="m">
                          <span>{planYear(p, "DT") > 0 ? `DT ${f(planYear(p, "DT"))}` : `GMV ${fg(planYear(p, "GMV"))}`}</span>
                          {p.pipeline ? <span>MT {monthLabel(g.target)}</span> : <span>Nhóm {p.group}{p.level === "TN" ? " · KB2" : ""}</span>}
                        </span>
                        {p.pipeline ? (
                          <span className="m">
                            <span>Cam kết</span>
                            <b style={{ color: g.commit ? "var(--text)" : "var(--amber)" }}>{g.commit ? monthLabel(g.commit) : "chưa có"}</b>
                          </span>
                        ) : (
                          <span className="m">
                            <span>Đang vận hành</span>
                          </span>
                        )}
                        {g.flags.length > 0 && (
                          <span className="k7-flags">
                            {g.flags.map((x) => (
                              <Pill key={x.key} tone={x.tone}>
                                {x.label}
                              </Pill>
                            ))}
                          </span>
                        )}
                      </button>
                    );
                  })}
              </div>
            );
          })}
        </div>
      </Card>

      {groups.map((g) => (
        <Card key={g.no}>
          <div className="k7-group">
            <div className="k7-group-head">
              <span className="k7-num" style={{ background: g.color }}>{g.no}</span>
              <div style={{ minWidth: 0 }}>
                <h3>{g.name}</h3>
                <div className="k7-cap">{runningText(g, projects)}</div>
              </div>
              <Link href={`/kh2027/nhom/${g.no}`} className="k7-btn sm" style={{ whiteSpace: "nowrap" }}>Chi tiết nhóm →</Link>
              {g.pipe.length > 0 ? (
                <div className="k7-group-stats">
                  <Stat l="DT pipeline" v={f(g.pipeDT)} />
                  <Stat l="LN gộp" v={f(g.pipeLN)} />
                  <Stat l="Biên LN" v={fmtM(margin(g.pipeLN, g.pipeDT))} />
                  <Stat l="Mất nếu trễ 1 tháng" v={f(g.pipe.reduce((a, p) => a + gl[p.ma].loss1, 0))} amber />
                </div>
              ) : (
                <div style={{ marginLeft: "auto" }}>
                  <Pill tone="good">Không có dự án mới</Pill>
                </div>
              )}
            </div>
            {g.pipe.length > 0 && <PipeTable rows={g.pipe} gl={gl} onOpen={setOpen} />}
          </div>
        </Card>
      ))}

      <div className="k7-legend-foot">
        <Card>
          <div className="k7-note">
            <b>Mục tiêu KD</b> mặc định là tháng đầu tiên có doanh thu trong kế hoạch 2027; Kinh doanh điều chỉnh khi cần. <b>Lệch mốc</b> = tháng cam kết Tech Hub − tháng mục tiêu KD (≤ 0 là ổn).
          </div>
        </Card>
        <Card>
          <div className="k7-note">
            <b>DT mất nếu trễ 1 tháng</b> = doanh thu kế hoạch của tháng mục tiêu. <b>DT bị ảnh hưởng</b> = tổng KH doanh thu các tháng từ mục tiêu đến trước tháng cam kết (sau go-live: trước tháng go-live thực tế).
          </div>
        </Card>
        <Card>
          <div className="k7-note">
            <b>Cảnh báo</b> khi chưa có cam kết Tech Hub trong vòng 60 ngày trước mục tiêu, cam kết muộn hơn mục tiêu, hoặc đã qua ngày cam kết mà chưa go-live. Họp pipeline 2 tuần/lần, chỉ xem dự án có cờ.
          </div>
        </Card>
      </div>

      {open && <GoLiveModal p={open} k={k} onClose={() => setOpen(null)} />}
    </div>
  );
}

const fmtM = (m) => (m == null ? "Chờ số" : (m * 100).toLocaleString("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "%");

function Stat({ l, v, amber }) {
  return (
    <div className="k7-stat">
      <div className="l" style={amber ? { color: "var(--amber)" } : undefined}>{l}</div>
      <div className="v" style={amber ? { color: "var(--amber)" } : undefined}>{v}</div>
    </div>
  );
}

function PipeTable({ rows, gl, onOpen }) {
  const sorted = [...rows].sort((a, b) => planYear(b, "DT") - planYear(a, "DT"));
  const maxLoss = Math.max(0.01, ...Object.entries(gl).filter(([, g]) => g.inPipe).map(([, g]) => g.loss1));
  return (
    <div className="k7-tablewrap">
      <table className="k7-table">
        <thead>
          <tr>
            <th>Dự án</th>
            <th className="r">DT 2027</th>
            <th className="r">LN gộp</th>
            <th className="c">Biên LN</th>
            <th className="r">GMV</th>
            <th>Mục tiêu KD</th>
            <th>Cam kết Tech Hub</th>
            <th className="c">Lệch mốc</th>
            <th className="r">DT bị ảnh hưởng</th>
            <th style={{ minWidth: 150 }}>DT mất nếu trễ 1 tháng</th>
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
