"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useKh2027 } from "@/lib/kh2027/useKh2027";
import { dateLabel, f, fg, fnum, fpct, getProjects, margin, metricDefs, projectResult, userName } from "@/lib/kh2027/calc";
import { GROUP_BY_NO, ISSUE_TIERS, METRIC_LABEL, STAGE_BY_KEY } from "@/lib/kh2027/model";
import { assignOf } from "@/lib/kh2027/perm";
import { Card, Head, Kpi, Loading, MarginPill, MonthSelect, PlanActualChart, Pill, Seg, StatusPill } from "@/components/kh2027/ui";
import { useScope } from "@/components/kh2027/scope";
import GoLiveModal from "@/components/kh2027/GoLiveModal";

export default function ProjectDetail2027() {
  const params = useParams();
  const ma = decodeURIComponent(String(params.ma || ""));
  const k = useKh2027();
  const { m, setM } = useScope();
  const [metric, setMetric] = useState("DT");
  const [openGl, setOpenGl] = useState(false);
  if (!k.state) return <div className="k7"><Loading error={k.error} /></div>;
  const p = getProjects(k.state).find((x) => x.ma === ma);
  if (!p)
    return (
      <div className="k7">
        <div className="k7-empty">
          Không tìm thấy dự án {ma}. <Link href="/kh2027/nhom">Về kế hoạch theo nhóm</Link>
        </div>
      </div>
    );

  const r = projectResult(p, k.state, m, k.today);
  const a = assignOf(k.state, p.ma);
  const ps = k.state.projects?.[p.ma] || {};
  const g = GROUP_BY_NO[p.group];
  const plan = p.plan[metric];
  const act = Array.from({ length: 12 }, (_, i) => {
    const e = ps.actuals?.[i + 1];
    if (!e) return null;
    if (metric !== "GMV" && e.kt?.[metric] != null) return Number(e.kt[metric]);
    return e.pic?.[metric] != null ? Number(e.pic[metric]) : null;
  });

  return (
    <div className="k7">
      <Head eyebrow={<Link href={`/kh2027/nhom/${p.group}`} style={{ color: "inherit" }}>← {g?.name || `Nhóm ${p.group}`}</Link>} title={`${p.ma} · ${p.name}`} sub={`${p.level === "DTK" ? "DTK · KB1 cam kết" : "TN · KB2 tiềm năng"} · PIC ${userName(k.allUsers, a.pic) || "chưa giao"} · Tech Hub ${userName(k.allUsers, a.techhub) || "chưa giao"}`}>
        <StatusPill info={r.statusInfo} />
        <MonthSelect m={m} setM={setM} />
      </Head>

      <div className="k7-grid4">
        <Kpi variant="dark" label={`Doanh thu TH lũy kế T${m}`} value={f(r.DT.thCum)} sub={`${fpct(r.DT.pctCum)} KH lũy kế ${f(r.DT.khCum)}`} />
        <Kpi label="Dự báo doanh thu cả năm" value={f(r.DT.forecast)} sub={`${fpct(r.DT.pctForecast)} KH năm ${f(r.DT.khYear)}`} />
        <Kpi label="GMV TH lũy kế" value={fg(r.GMV.thCum)} sub={`${fpct(r.GMV.pctCum)} KH lũy kế ${fg(r.GMV.khCum)}`} />
        <Kpi
          variant="violet"
          label="Biên LN gộp · KH / TH"
          value={<span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}><MarginPill m={margin(r.LN.khYear, r.DT.khYear)} /> <MarginPill m={r.DT.thCum > 0 ? margin(r.LN.thCum, r.DT.thCum) : null} /></span>}
          sub={`LN gộp TH lũy kế ${f(r.LN.thCum)} · KH năm ${f(r.LN.khYear)}`}
        />
      </div>

      {p.pipeline && (
        <Card
          title="Mốc go-live"
          cap="Kinh doanh giữ mục tiêu · Tech Hub giữ cam kết, giai đoạn, go-live thực tế"
          right={
            <button type="button" className="k7-btn primary sm" onClick={() => setOpenGl(true)}>
              Cập nhật mốc
            </button>
          }
        >
          <div style={{ display: "flex", gap: 18, flexWrap: "wrap", alignItems: "center" }}>
            <Info l="Giai đoạn" v={<Pill tone="violet">{r.golive.stageInfo?.label}</Pill>} />
            <Info l="Mục tiêu KD" v={dateLabel(r.golive.target)} />
            <Info l="Cam kết Tech Hub" v={r.golive.commit ? dateLabel(r.golive.commit) : <span style={{ color: "var(--amber)" }}>Chưa có</span>} />
            <Info l="Go-live thực tế" v={r.golive.actual ? `${dateLabel(r.golive.actual)}${r.golive.agreed ? " · KD đồng ý" : ""}` : "–"} />
            <Info l="Lệch mốc" v={r.golive.lag == null ? "–" : `${r.golive.lag > 0 ? "+" : ""}${r.golive.lag} tháng`} />
            <Info l="DT bị ảnh hưởng" v={f(r.golive.affected.DT)} />
            <Info l="DT mất nếu trễ 1 tháng" v={f(r.golive.loss1)} />
          </div>
          {(r.golive.flags.length > 0 || r.golive.blocker) && (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 12 }}>
              {r.golive.flags.map((x) => (
                <Pill key={x.key} tone={x.tone}>{x.label}</Pill>
              ))}
              {r.golive.blocker && <span className="k7-note">Vướng mắc: {r.golive.blocker}</span>}
            </div>
          )}
        </Card>
      )}

      <Card title="Kế hoạch vs thực hiện 12 tháng" cap="Đơn vị tỷ đồng" right={<Seg label="Chỉ tiêu" value={metric} onChange={setMetric} options={["GMV", "DT", "LN"].map((x) => [x, METRIC_LABEL[x]])} />}>
        <PlanActualChart plan={plan} act={act} color={metric === "GMV" ? "var(--cyan)" : metric === "LN" ? "var(--green)" : "var(--accent)"} />
        <div className="k7-tablewrap" style={{ marginTop: 12 }}>
          <table className="k7-table">
            <thead>
              <tr>
                <th></th>
                {plan.map((_, i) => (
                  <th key={i} className="r">T{i + 1}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>KH</td>
                {plan.map((v, i) => (
                  <td key={i} className="r">{metric === "GMV" ? fg(v) : f(v)}</td>
                ))}
              </tr>
              <tr>
                <td>TH</td>
                {act.map((v, i) => (
                  <td key={i} className="r"><b>{v == null ? "–" : metric === "GMV" ? fg(v) : f(v)}</b></td>
                ))}
              </tr>
              <tr>
                <td>%</td>
                {act.map((v, i) => (
                  <td key={i} className="r">{v == null || !plan[i] ? "–" : fpct(v / plan[i], 0)}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      <MetricsCard p={p} k={k} m={m} />
      <IssuesCard p={p} k={k} status={r.status} />
      <AuditCard ps={ps} k={k} />

      {openGl && <GoLiveModal p={p} k={k} onClose={() => setOpenGl(false)} />}
    </div>
  );
}

function Info({ l, v }) {
  return (
    <div>
      <div style={{ fontSize: 12, color: "var(--text-faint)" }}>{l}</div>
      <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text)", marginTop: 2 }}>{v}</div>
    </div>
  );
}

function MetricsCard({ p, k, m }) {
  const defs = metricDefs(k.state, p.ma);
  const values = k.state.projects?.[p.ma]?.metrics?.values || {};
  const [edit, setEdit] = useState(null);
  const [msg, setMsg] = useState("");
  const canPic = k.can("actual.pic", p.ma);
  const canTarget = k.can("metric.target", p.ma);
  const val = (id, mm) => values[id]?.[mm];
  const pct = (a, b) => (a == null || b == null || Number(b) === 0 ? null : Number(a) / Number(b) - 1);

  async function saveDefs() {
    setMsg("");
    try {
      await k.act("metric.defs", { ma: p.ma, defs: edit });
      setEdit(null);
    } catch (e) {
      setMsg(e.message);
    }
  }

  const section = (tier, title) => {
    const list = defs.filter((d) => d.tier === tier);
    return (
      <div>
        <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text-dim)", margin: "6px 0" }}>{title}</div>
        {list.length === 0 ? (
          <div className="k7-note">Chưa có chỉ số.</div>
        ) : (
          <div className="k7-tablewrap">
            <table className="k7-table">
              <thead>
                <tr>
                  <th>Chỉ số</th>
                  <th>Đơn vị</th>
                  <th className="r">Mục tiêu năm</th>
                  <th className="r">T{m - 1 || "–"}</th>
                  <th className="r">T{m}</th>
                  <th className="r">So tháng trước</th>
                </tr>
              </thead>
              <tbody>
                {list.map((d) => {
                  const ch = pct(val(d.id, m), val(d.id, m - 1));
                  return (
                    <tr key={d.id}>
                      <td>{d.name}</td>
                      <td style={{ color: "var(--text-dim)" }}>{d.unit}</td>
                      <td className="r">{fnum(d.target)}</td>
                      <td className="r">{fnum(val(d.id, m - 1))}</td>
                      <td className="r"><b>{fnum(val(d.id, m))}</b></td>
                      <td className="r" style={{ color: ch == null ? undefined : ch >= 0 ? "var(--green)" : "var(--red)" }}>{ch == null ? "–" : `${ch >= 0 ? "+" : ""}${fpct(ch)}`}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  };

  return (
    <Card
      title="Phân rã doanh thu & chỉ số báo trước"
      cap="Doanh thu = GMV × tỷ lệ phí; GMV = số khách hoạt động × số giao dịch/khách × giá trị bình quân. Số tháng nhập ở trang Nhập số liệu."
      right={
        (canPic || canTarget) &&
        !edit && (
          <button type="button" className="k7-btn sm" onClick={() => setEdit(defs.map((d) => ({ ...d })))}>
            Sửa danh mục chỉ số
          </button>
        )
      }
    >
      {edit ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {edit.map((d, i) => (
            <div key={d.id} style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <select className="k7-select" value={d.tier} disabled={!canPic} onChange={(e) => setEdit(edit.map((x, j) => (j === i ? { ...x, tier: e.target.value } : x)))}>
                <option value="van_hanh">Vận hành</option>
                <option value="bao_truoc">Báo trước</option>
              </select>
              <input className="k7-input" style={{ flex: "2 1 200px" }} value={d.name} disabled={!canPic} placeholder="Tên chỉ số" onChange={(e) => setEdit(edit.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
              <input className="k7-input" style={{ width: 100 }} value={d.unit} disabled={!canPic} placeholder="Đơn vị" onChange={(e) => setEdit(edit.map((x, j) => (j === i ? { ...x, unit: e.target.value } : x)))} />
              <input className="k7-input num" value={d.target ?? ""} disabled={!canTarget} placeholder="Mục tiêu năm" title={canTarget ? "" : "Trưởng phòng / Khối KD duyệt mục tiêu"} onChange={(e) => setEdit(edit.map((x, j) => (j === i ? { ...x, target: e.target.value } : x)))} />
              {canPic && (
                <button type="button" className="k7-btn sm" onClick={() => setEdit(edit.filter((_, j) => j !== i))}>
                  Xóa
                </button>
              )}
            </div>
          ))}
          {msg && <div className="k7-alert bad">{msg}</div>}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {canPic && (
              <button type="button" className="k7-btn sm" onClick={() => setEdit([...edit, { id: `c${Date.now().toString(36)}`, name: "", unit: "", tier: "van_hanh", target: null }])}>
                + Thêm chỉ số
              </button>
            )}
            <span style={{ flex: 1 }} />
            <button type="button" className="k7-btn sm" onClick={() => setEdit(null)}>Hủy</button>
            <button type="button" className="k7-btn primary sm" onClick={saveDefs}>Lưu danh mục</button>
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {section("van_hanh", "Chỉ số vận hành (vì sao đạt / không đạt)")}
          {section("bao_truoc", "Chỉ số báo trước (tháng sau có đạt không)")}
        </div>
      )}
    </Card>
  );
}

function IssuesCard({ p, k, status }) {
  const issues = k.state.projects?.[p.ma]?.issues || [];
  const canEdit = k.can("actual.pic", p.ma) || k.can("golive.tech", p.ma);
  const blank = { tier: "ket_qua", cause: "", action: "", owner: "", due: "" };
  const [form, setForm] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const missing = status === "do" && !issues.some((x) => x.state === "mo");

  async function add(e) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      await k.act("issue.add", { ma: p.ma, issue: form });
      setForm(blank);
    } catch (err) {
      setMsg(err.message);
    } finally {
      setBusy(false);
    }
  }
  async function toggle(it) {
    try {
      await k.act("issue.update", { ma: p.ma, id: it.id, state: it.state === "mo" ? "xong" : "mo" });
    } catch (err) {
      setMsg(err.message);
    }
  }

  return (
    <Card title="Nhật ký nguyên nhân & hành động" cap="Dự án Đỏ bắt buộc có nguyên nhân (tầng chỉ số gây lệch), hành động, người xử lý, hạn xử lý">
      {missing && <div className="k7-alert bad" style={{ marginBottom: 12 }}>Dự án đang Đỏ nhưng chưa có nguyên nhân và hành động đang mở.</div>}
      {canEdit && (
        <form onSubmit={add} className="k7-form" style={{ marginBottom: 14 }}>
          <label>
            Tầng chỉ số gây lệch
            <select className="k7-select" value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value })}>
              {ISSUE_TIERS.map((t) => (
                <option key={t.key} value={t.key}>{t.label}</option>
              ))}
            </select>
          </label>
          <label style={{ gridColumn: "span 2" }}>
            Nguyên nhân
            <input className="k7-input" value={form.cause} onChange={(e) => setForm({ ...form, cause: e.target.value })} required />
          </label>
          <label style={{ gridColumn: "span 2" }}>
            Hành động
            <input className="k7-input" value={form.action} onChange={(e) => setForm({ ...form, action: e.target.value })} required />
          </label>
          <label>
            Người xử lý
            <input className="k7-input" value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} required />
          </label>
          <label>
            Hạn xử lý
            <input type="date" className="k7-input" value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })} required />
          </label>
          <label style={{ justifyContent: "flex-end" }}>
            <button type="submit" className="k7-btn primary" disabled={busy}>{busy ? "Đang lưu…" : "Thêm"}</button>
          </label>
        </form>
      )}
      {msg && <div className="k7-alert bad" style={{ marginBottom: 12 }}>{msg}</div>}
      {issues.length === 0 ? (
        <div className="k7-note">Chưa có ghi nhận.</div>
      ) : (
        <div className="k7-tablewrap">
          <table className="k7-table">
            <thead>
              <tr>
                <th>Tầng</th>
                <th>Nguyên nhân</th>
                <th>Hành động</th>
                <th>Người xử lý</th>
                <th>Hạn</th>
                <th>Tình trạng</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {issues.map((it) => (
                <tr key={it.id}>
                  <td style={{ whiteSpace: "nowrap" }}>{ISSUE_TIERS.find((t) => t.key === it.tier)?.label || it.tier}</td>
                  <td>{it.cause}</td>
                  <td>{it.action}</td>
                  <td>{it.owner}</td>
                  <td style={{ whiteSpace: "nowrap", color: it.state === "mo" && it.due < k.today ? "var(--red)" : undefined }}>{dateLabel(it.due)}</td>
                  <td><Pill tone={it.state === "mo" ? "warn" : "good"}>{it.state === "mo" ? "Đang xử lý" : "Đã xong"}</Pill></td>
                  <td className="r">
                    {canEdit && (
                      <button type="button" className="k7-btn sm" onClick={() => toggle(it)}>
                        {it.state === "mo" ? "Đánh dấu xong" : "Mở lại"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

const AUDIT_FIELD = {
  "pic.GMV": "GMV (PIC)", "pic.DT": "Doanh thu (PIC)", "pic.LN": "LN gộp (PIC)",
  "kt.DT": "Doanh thu (Kế toán)", "kt.LN": "LN gộp (Kế toán)",
  "golive.target": "Mục tiêu go-live", "golive.commit": "Cam kết Tech Hub", "golive.stage": "Giai đoạn", "golive.actual": "Go-live thực tế", "golive.agreed": "KD đồng ý go-live", "golive.blocker": "Vướng mắc",
  "metric.defs": "Danh mục chỉ số", "issue.add": "Thêm nguyên nhân/hành động", "issue.state": "Tình trạng xử lý",
};

function auditVal(field, v) {
  if (v == null || v === "") return "trống";
  if (field === "golive.stage") return STAGE_BY_KEY[v]?.label || v;
  if (field === "golive.agreed") return v ? "Đồng ý" : "Chưa";
  if (field === "issue.state") return v === "mo" ? "Đang xử lý" : "Đã xong";
  if (/^golive\.(target|commit|actual)$/.test(field)) return dateLabel(v);
  if (typeof v === "number") return v.toLocaleString("vi-VN", { maximumFractionDigits: 4 });
  return String(v);
}

function AuditCard({ ps, k }) {
  const [all, setAll] = useState(false);
  const list = ps.audit || [];
  const shown = all ? list : list.slice(0, 12);
  return (
    <Card title="Lịch sử chỉnh sửa" cap="Ai sửa, khi nào, giá trị cũ / mới">
      {list.length === 0 ? (
        <div className="k7-note">Chưa có chỉnh sửa.</div>
      ) : (
        <div className="k7-hist" style={{ maxHeight: "none" }}>
          {shown.map((h, i) => (
            <div key={i}>
              {new Date(h.at).toLocaleString("vi-VN")} · {userName(k.allUsers, h.by)} · {h.m ? `T${h.m} · ` : ""}
              {AUDIT_FIELD[h.field] || h.field}: {auditVal(h.field, h.old)} → <b style={{ color: "var(--text)" }}>{auditVal(h.field, h.new)}</b>
              {h.reason ? ` · Lý do: ${h.reason}` : ""}
            </div>
          ))}
          {list.length > 12 && (
            <button type="button" className="k7-btn sm" style={{ alignSelf: "flex-start" }} onClick={() => setAll(!all)}>
              {all ? "Thu gọn" : `Xem tất cả ${list.length}`}
            </button>
          )}
        </div>
      )}
    </Card>
  );
}

