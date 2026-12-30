"use client";

import { useState } from "react";
import Link from "next/link";
import { useKh2027 } from "@/lib/kh2027/useKh2027";
import { useDauVao } from "@/lib/dauvao2027/useDauVao";
import { STATUSES as INPUT_STATUSES } from "@/lib/dauvao2027/data";
import { f, fg, fgrowth, fpct, getProjects, goLive, margin, monthIndex, planYear, userName } from "@/lib/kh2027/calc";
import { COMPANY_2026 } from "@/lib/kh2027/groupInfo";
import { ISSUE_TIERS, STATUSES } from "@/lib/kh2027/model";
import { assignOf } from "@/lib/kh2027/perm";
import { Card, Head, KbToggle, Loading, MonthSelect, PctPill, ShareBar } from "@/components/kh2027/ui";
import { milestoneGaps } from "@/lib/kh2027/crossCheck";
import { useScope } from "@/components/kh2027/scope";
import { inputTip } from "@/components/dauvao2027/inputTip";
import { tip } from "@/components/ui/HoverTip";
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

// Trang đầu của Kế hoạch 2027: mục tiêu năm, rồi ba câu hỏi dẫn sang ba trang còn lại.
export default function Overview2027() {
  const k = useKh2027();
  const inputs = useDauVao().items;
  const { kb, setKb, m, setM } = useScope();
  const [focus, setFocus] = useState(0);
  if (!k.state) return <div className="k7"><Loading error={k.error} /></div>;

  const o = computeOverview(k, kb, m);
  const T = o.total;
  const anyActual = o.results.some((r) => r.DT.thCum > 0 || r.GMV.thCum > 0);
  const live = o.projects.filter((p) => !p.stopped);
  const M = METRICS[focus];
  const noLn = live.filter((p) => planYear(p, "DT") > 0 && planYear(p, "LN") === 0);

  return (
    <div className="k7">
      <Head
        title="Mục tiêu 2027"
        sub={anyActual ? `Thực hiện lũy kế đến hết T${m}/2027, đơn vị tỷ đồng` : "Cả năm phải đạt bao nhiêu và đang đi đến đâu. Chưa có số thực hiện nên trang đang hiển thị kế hoạch, đơn vị tỷ đồng"}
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
                    {x.key !== "LN" && <span><b className="k7-up">{fgrowth(b.khYear / COMPANY_2026.plan[x.key] - 1)}</b> so kế hoạch 2026</span>}
                    {x.key === "LN" && noLn.length > 0 && <span>Chưa gồm {noLn.map((p) => `${p.ma} ${p.short}`).join(", ")} (chờ số)</span>}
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

      <div className="k7-ask">
        <AskGroups o={o} k={k} />
        <AskGoLive o={o} k={k} />
        <AskInputs items={inputs} o={o} k={k} />
      </div>

      {anyActual && <Card
        title={`Tình trạng ${live.length} dự án`}
        cap={`${live.filter((p) => p.level === "DTK").length} đang triển khai, ${live.filter((p) => p.level === "TN").length} tiềm năng, ${live.filter((p) => p.pipeline).length} dự án mới cần go-live`}
      >
        <div className="k7-dots">
          {STATUS_ORDER.flatMap((s) =>
            o.results.filter((r) => r.status === s).map((r) => (
              <Link key={r.p.ma} href={`/kh2027/du-an/${r.p.ma}`} className={`k7-pdot ${s}`} {...projectTip(r, m)} aria-label={`${r.p.ma} ${r.p.short}, ${STATUSES[s].label}`} />
            ))
          )}
        </div>
        <ul className="k7-dotkey">
          {STATUS_ORDER.map((s) => (
            <li key={s} className={o.counts[s] ? "" : "zero"} {...tip({ t: STATUSES[s].label, s: STATUS_NOTE[s] })}>
              <i className={`k7-pdot ${s}`} aria-hidden="true" />
              {STATUSES[s].label} <b>{o.counts[s]}</b>
            </li>
          ))}
        </ul>
      </Card>}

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

function projectTip(r, m) {
  const b = r[r.key];
  const v = r.key === "GMV" ? fg : f;
  const tone = { xanh: "good", vang: "warn", do: "bad" }[r.status];
  return tip({
    t: `${r.p.ma} ${r.p.short}`,
    rows: [
      ["Tình trạng", STATUSES[r.status].label, tone],
      [`Kế hoạch đến T${m}${r.key === "GMV" ? " (GMV)" : ""}`, `${v(b.khCum)} tỷ`],
      b.hasAct && ["Thực hiện", `${v(b.thCum)} tỷ`],
      b.pctCum != null && ["Đạt", fpct(b.pctCum), tone],
      ["Kế hoạch năm", `${v(b.khYear)} tỷ`],
    ],
  });
}

// Mỗi khối: một câu hỏi, câu trả lời, một hình và điều cần chú ý. Bấm để sang trang chi tiết.
function Ask({ href, q, a, children, note }) {
  return (
    <Link href={href} className="k7-askcard">
      <h2>{q}</h2>
      <p className="a">{a}</p>
      <div className="viz">{children}</div>
      <p className="n">{note}</p>
    </Link>
  );
}

function AskGroups({ o, k }) {
  const tot = o.total.DT.khYear;
  const top = [...o.groups].sort((a, b) => b.agg.DT.khYear - a.agg.DT.khYear)[0];
  const kb1 = getProjects(k.state).filter((p) => p.level === "DTK" && !p.stopped).reduce((a, p) => a + planYear(p, "DT"), 0);
  const tn = getProjects(k.state).filter((p) => p.level === "TN" && !p.stopped);
  return (
    <Ask
      href="/kh2027/nhom"
      q="Doanh thu đến từ đâu?"
      a={<><b>{fpct(top.agg.DT.khYear / tot, 0)}</b> từ {top.name}</>}
      note={`KB1 cam kết ${f(kb1)} tỷ. KB2 cộng thêm ${f(tn.reduce((a, p) => a + planYear(p, "DT"), 0))} tỷ từ ${tn.length} dự án tiềm năng.`}
    >
      <ShareBar
        label="Cơ cấu doanh thu theo nhóm"
        items={o.groups.map((g) => ({ name: g.name, color: g.color, value: g.agg.DT.khYear, rows: [["Lợi nhuận gộp", `${f(g.agg.LN.khYear)} tỷ`], ["Số dự án", g.list.filter((p) => !p.stopped).length]] }))}
      />
    </Ask>
  );
}

function AskGoLive({ o, k }) {
  const pipe = o.projects.filter((p) => p.pipeline && !p.stopped).map((p) => ({ p, g: goLive(p, k.state, k.today) }));
  const wait = pipe.filter((x) => !x.g.commit && !x.g.actual);
  const late = pipe.filter((x) => x.g.late);
  const lost = late.reduce((a, x) => a + x.g.affected.DT, 0);
  const urgent = wait.filter((x) => !x.g.late && x.g.flags.some((y) => y.key === "no_commit"));
  const dt = (list) => list.reduce((a, x) => a + planYear(x.p, "DT"), 0);
  return (
    <Ask
      href="/kh2027/pipeline"
      q="Dự án mới khi nào chạy?"
      a={<><b>{pipe.length} dự án</b>, {f(dt(pipe))} tỷ doanh thu</>}
      note={(late.length ? `${late.length} dự án đang quá hạn, đã mất ${f(lost)} tỷ doanh thu kế hoạch. ` : "") + (wait.length ? `${wait.length === pipe.length ? "Tất cả" : `${wait.length} dự án`} chưa có ngày cam kết của Tech Hub${urgent.length ? `, ${urgent.length} dự án (${f(dt(urgent))} tỷ) đến hạn trong 60 ngày` : ""}.` : "Tất cả dự án mới đã có ngày cam kết của Tech Hub.")}
    >
      <div className="k7-cal">
        {Array.from({ length: 12 }, (_, i) => {
          const list = pipe.filter((x) => monthIndex(x.g.actual || x.g.commit || x.g.target) === i + 1);
          return (
            <span key={i} {...(list.length ? tip({ t: `Go-live tháng ${i + 1}/2027`, rows: [["Doanh thu năm", `${f(dt(list))} tỷ`]], list: list.map((x) => `${x.p.ma} ${x.p.short}${x.g.actual ? ", đã chạy" : x.g.commit ? ", đã cam kết" : ", chờ cam kết"}${x.g.late ? `, trễ ${x.g.lag} tháng` : ""}`) }) : {})}>
              <span className="st">{list.map((x) => <i key={x.p.ma} className={x.g.actual ? "live" : x.g.commit ? "ok" : ""} />)}</span>
              <em>T{i + 1}</em>
            </span>
          );
        })}
      </div>
    </Ask>
  );
}

function AskInputs({ items, o, k }) {
  if (!items) return <Ask href="/kh2027/dau-vao" q="Tiền vào qua đâu?" a="Đang tải…" note="" />;
  const live = items.filter((x) => x.status === "golive");
  const gaps = milestoneGaps(o.projects, items, k.state, k.today).length;
  const none = items.filter((x) => !x.golive);
  return (
    <Ask
      href="/kh2027/dau-vao"
      q="Tiền vào qua đâu?"
      a={<><b>{items.length} đầu vào</b>, {live.length} đang chạy</>}
      note={!none.length && !gaps ? "Tất cả đầu vào đã có mốc và khớp với kế hoạch." : [none.length && `${none.length} đầu vào chưa có mốc go-live`, gaps && `${gaps} dự án có mốc chưa khớp với kế hoạch`].filter(Boolean).join(", ") + "."}
    >
      <div className="k7-inputs">
        {INPUT_STATUSES.flatMap((s) => {
          const list = items.filter((x) => x.status === s.key);
          return list.map((x) => (
            <i key={x.id} className={`dv-dot ${s.key}`} {...inputTip(x)} />
          ));
        })}
      </div>
    </Ask>
  );
}
