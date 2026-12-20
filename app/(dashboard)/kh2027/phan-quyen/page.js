"use client";

import { useState } from "react";
import { useKh2027 } from "@/lib/kh2027/useKh2027";
import { f, getProjects, planVersions, planYear, userName } from "@/lib/kh2027/calc";
import { ROLES } from "@/lib/kh2027/model";
import { PLAN_BASE_ID } from "@/lib/kh2027/baseData";
import { assignOf } from "@/lib/kh2027/perm";
import { parseCsv, toCsv, downloadText } from "@/lib/kh2027/csv";
import { Card, Head, Kh27Nav, Loading, Pill } from "@/components/kh2027/ui";

export default function Permissions2027() {
  const k = useKh2027();
  const [msg, setMsg] = useState(null);
  if (!k.state) return <div className="k7"><Kh27Nav /><Loading error={k.error} /></div>;

  const run = async (action, payload, ok) => {
    setMsg(null);
    try {
      await k.act(action, payload);
      if (ok) setMsg({ tone: "good", text: ok });
    } catch (e) {
      setMsg({ tone: "bad", text: e.message });
    }
  };

  const isAdmin = !!k.user?.isAdmin;
  const canAssign = k.can("assign");

  return (
    <div className="k7">
      <Kh27Nav />
      <Head title="Phân quyền & kế hoạch 2027" sub="Gán vai trò, giao PIC / đầu mối Tech Hub cho từng dự án, nạp phiên bản kế hoạch">
        <Pill tone="violet">Vai trò của bạn: {isAdmin ? "Admin" : k.roles.map((r) => ROLES.find((x) => x.key === r)?.label).join(", ") || "Chỉ xem"}</Pill>
      </Head>
      {k.state.storage === "memory" && <div className="k7-alert bad">Máy chủ chưa kết nối Supabase: dữ liệu nhập chỉ lưu tạm và sẽ mất khi khởi động lại.</div>}
      {msg && <div className={`k7-alert ${msg.tone}`}>{msg.text}</div>}

      <RolesCard k={k} isAdmin={isAdmin} run={run} />
      <AssignCard k={k} canAssign={canAssign} run={run} />
      <PlanCard k={k} isAdmin={isAdmin} run={run} />

      <Card title="Số liệu cần bổ sung trước khi chạy thật" cap="Theo ghi chú trong gói bàn giao">
        <ul className="k7-note" style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 4 }}>
          <li>1.6 Payment Hub quốc tế: GMV và LN gộp đang để 0 (biên LN hiện “Chờ số”).</li>
          <li>2.3 Kiều hối: LN đang bằng doanh thu (biên 100%), cần kiểm tra lại.</li>
          <li>1.4 Cổng CYBS_VCB: biên 2%, cần xác nhận lại.</li>
          <li>Trạm Công dân số: chưa có trong file kế hoạch (doanh thu gộp 700 triệu/trạm; 100 / 250 / 350 tỷ cho 2027–2029). Khi có kế hoạch theo tháng, nạp như một dự án TN mới.</li>
          <li>Ngày cam kết go-live của Tech Hub cho 11 dự án pipeline.</li>
        </ul>
      </Card>
    </div>
  );
}

function RolesCard({ k, isAdmin, run }) {
  const users = k.allUsers || [];
  const map = k.state.roles?.users || {};
  return (
    <Card title="Vai trò người dùng" cap={isAdmin ? "Tích chọn để gán vai trò. Admin hệ thống luôn có toàn quyền." : "Chỉ Admin được gán vai trò."}>
      <div className="k7-tablewrap">
        <table className="k7-table">
          <thead>
            <tr>
              <th>Tài khoản</th>
              {ROLES.map((r) => (
                <th key={r.key} className="c" title={r.desc}>{r.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const mine = map[u.u] || [];
              return (
                <tr key={u.u}>
                  <td>
                    <b>{u.name}</b> <span className="ma">@{u.u}</span> {u.isAdmin && <Pill tone="warn">Admin</Pill>}
                    <div className="k7-note">{u.role}</div>
                  </td>
                  {ROLES.map((r) => (
                    <td key={r.key} className="c">
                      <input
                        type="checkbox"
                        aria-label={`${u.name} – ${r.label}`}
                        checked={mine.includes(r.key)}
                        disabled={!isAdmin}
                        onChange={(e) => {
                          const next = e.target.checked ? [...mine, r.key] : mine.filter((x) => x !== r.key);
                          run("roles.set", { u: u.u, roles: next }, `Đã cập nhật vai trò cho ${u.name}.`);
                        }}
                      />
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="k7-note" style={{ marginTop: 10, display: "grid", gap: 2 }}>
        {ROLES.map((r) => (
          <span key={r.key}><b>{r.label}:</b> {r.desc}</span>
        ))}
      </div>
    </Card>
  );
}

function AssignCard({ k, canAssign, run }) {
  const users = k.allUsers || [];
  const roleMap = k.state.roles?.users || {};
  const withRole = (role) => [...users].sort((a, b) => Number((roleMap[b.u] || []).includes(role)) - Number((roleMap[a.u] || []).includes(role)));
  const projects = getProjects(k.state).filter((p) => !p.stopped);
  const opts = (list, role) =>
    list.map((u) => (
      <option key={u.u} value={u.u}>
        {u.name}{(roleMap[u.u] || []).includes(role) ? " ✓" : ""}
      </option>
    ));
  return (
    <Card title="Giao PIC và đầu mối Tech Hub" cap={canAssign ? "PIC nhập số và nguyên nhân/hành động; đầu mối Tech Hub nhập cam kết và tiến độ go-live. Dấu ✓ là người đã có vai trò phù hợp." : "Chỉ Trưởng phòng / Khối Kinh doanh hoặc Admin được giao."}>
      <div className="k7-tablewrap">
        <table className="k7-table">
          <thead>
            <tr>
              <th>Dự án</th>
              <th className="r">DT KH 2027</th>
              <th>PIC kinh doanh</th>
              <th>Đầu mối Tech Hub</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((p) => {
              const a = assignOf(k.state, p.ma);
              return (
                <tr key={p.ma}>
                  <td><span className="ma">{p.ma}</span> {p.short} {p.pipeline && <Pill tone="violet">Pipeline</Pill>}</td>
                  <td className="r">{f(planYear(p, "DT"))}</td>
                  <td>
                    <select className="k7-select" value={a.pic || ""} disabled={!canAssign} onChange={(e) => run("assign.set", { ma: p.ma, pic: e.target.value || null, techhub: a.techhub || null }, `Đã giao PIC ${p.ma}: ${userName(users, e.target.value) || "bỏ trống"}.`)}>
                      <option value="">Chưa giao</option>
                      {opts(withRole("kd"), "kd")}
                    </select>
                  </td>
                  <td>
                    {p.pipeline ? (
                      <select className="k7-select" value={a.techhub || ""} disabled={!canAssign} onChange={(e) => run("assign.set", { ma: p.ma, pic: a.pic || null, techhub: e.target.value || null }, `Đã giao Tech Hub ${p.ma}: ${userName(users, e.target.value) || "mọi Tech Hub"}.`)}>
                        <option value="">Mọi tài khoản Tech Hub</option>
                        {opts(withRole("techhub"), "techhub")}
                      </select>
                    ) : (
                      <span style={{ color: "var(--text-faint)" }}>Đang vận hành</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function PlanCard({ k, isAdmin, run }) {
  const versions = planVersions(k.state);
  const active = k.state.plans?.active || PLAN_BASE_ID;
  const [label, setLabel] = useState("");
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState("");
  const projects = getProjects(k.state);

  function exportCurrent() {
    const out = [];
    projects.forEach((p) => ["GMV", "DT", "LN"].forEach((c) => p.plan[c].forEach((v, i) => out.push({ ma_du_an: p.ma, ten_du_an: p.name, muc_do: p.level, chi_tieu: c, thang: i + 1, gia_tri_ty_dong: v }))));
    downloadText("kh_2027_theo_thang.csv", toCsv(out));
  }
  async function onFile(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    setErr("");
    if (!file) return;
    try {
      setRows(parseCsv(await file.text()));
    } catch (x) {
      setErr(x.message);
    }
  }
  const sumOf = (list, c, lvl) => list.filter((r) => r.chi_tieu?.toUpperCase() === c && (!lvl || r.muc_do?.toUpperCase() === lvl)).reduce((a, r) => a + (Number(String(r.gia_tri_ty_dong).replace(",", ".")) || 0), 0);

  return (
    <Card title="Phiên bản kế hoạch" cap="Khi kế hoạch thay đổi, nạp file CSV mới thành phiên bản mới; phiên bản cũ được giữ để đối chiếu.">
      <div className="k7-tablewrap">
        <table className="k7-table">
          <thead>
            <tr>
              <th>Phiên bản</th>
              <th>Nạp lúc</th>
              <th>Người nạp</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {versions.map((v) => (
              <tr key={v.id}>
                <td><b>{v.label}</b> {v.id === active && <Pill tone="good">Đang dùng</Pill>}</td>
                <td>{v.at ? new Date(v.at).toLocaleString("vi-VN") : "Gói bàn giao"}</td>
                <td>{v.by ? userName(k.allUsers, v.by) : "–"}</td>
                <td className="r">
                  {isAdmin && v.id !== active && (
                    <button type="button" className="k7-btn sm" onClick={() => run("plan.activate", { id: v.base ? null : v.id }, `Đã chuyển sang ${v.label}.`)}>
                      Dùng phiên bản này
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginTop: 12 }}>
        <button type="button" className="k7-btn" onClick={exportCurrent}>Tải kế hoạch đang dùng (CSV)</button>
        {isAdmin && (
          <>
            <input className="k7-input" placeholder="Tên phiên bản, ví dụ: KH điều chỉnh 03/2027" value={label} onChange={(e) => setLabel(e.target.value)} style={{ minWidth: 260 }} />
            <label className="k7-btn" style={{ cursor: "pointer" }}>
              Chọn file kế hoạch CSV
              <input type="file" accept=".csv,text/csv" onChange={onFile} style={{ display: "none" }} />
            </label>
          </>
        )}
      </div>
      {err && <div className="k7-alert bad" style={{ marginTop: 10 }}>{err}</div>}
      {rows && (
        <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
          <div className="k7-alert info">
            {rows.length} dòng · {new Set(rows.map((r) => r.ma_du_an)).size} dự án · KB2: DT {f(sumOf(rows, "DT"))} · LN {f(sumOf(rows, "LN"))} · GMV {f(sumOf(rows, "GMV"), 1)} · KB1 (DTK): DT {f(sumOf(rows, "DT", "DTK"))} tỷ đồng
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              className="k7-btn primary"
              onClick={async () => {
                await run("plan.import", { label, rows }, "Đã nạp và kích hoạt phiên bản kế hoạch mới.");
                setRows(null);
                setLabel("");
              }}
            >
              Nạp thành phiên bản mới
            </button>
            <button type="button" className="k7-btn" onClick={() => setRows(null)}>Hủy</button>
          </div>
        </div>
      )}
    </Card>
  );
}
