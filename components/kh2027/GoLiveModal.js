"use client";

import { useState } from "react";
import { Modal, Pill } from "./ui";
import { STAGES, STAGE_BY_KEY } from "@/lib/kh2027/model";
import { dateLabel, f, goLive, monthLabel, userName } from "@/lib/kh2027/calc";
import { assignOf } from "@/lib/kh2027/perm";

const FIELD_LABEL = { target: "Mục tiêu KD", commit: "Cam kết Tech Hub", stage: "Giai đoạn", actual: "Go-live thực tế", agreed: "KD đồng ý go-live", blocker: "Vướng mắc" };

function show(field, v) {
  if (v == null || v === "") return "trống";
  if (field === "stage") return STAGE_BY_KEY[v]?.label || v;
  if (field === "agreed") return v ? "Đồng ý" : "Chưa";
  if (["target", "commit", "actual"].includes(field)) return dateLabel(v);
  return String(v);
}

export default function GoLiveModal({ p, k, onClose }) {
  const { state, today, act, allUsers } = k;
  const gl = goLive(p, state, today);
  const canKd = k.can("golive.target", p.ma);
  const canAgree = k.can("golive.agree", p.ma);
  const canTech = k.can("golive.tech", p.ma);
  const a = assignOf(state, p.ma);
  const stored = state?.projects?.[p.ma]?.golive || {};
  const [form, setForm] = useState({
    target: gl.target,
    commit: gl.commit || "",
    stage: stored.stage || "",
    actual: gl.actual || "",
    agreed: gl.agreed,
    blocker: gl.blocker,
  });
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const set = (key, v) => setForm((s) => ({ ...s, [key]: v }));
  const commitChanged = (form.commit || null) !== (gl.commit || null);

  async function save() {
    const fields = {};
    if (canKd && form.target !== gl.target) fields.target = form.target;
    if (canAgree && form.agreed !== gl.agreed) fields.agreed = form.agreed;
    if (canTech) {
      if (commitChanged) fields.commit = form.commit || null;
      if ((form.stage || null) !== (stored.stage || null)) fields.stage = form.stage || null;
      if ((form.actual || null) !== (gl.actual || null)) fields.actual = form.actual || null;
      if ((form.blocker || "") !== (gl.blocker || "")) fields.blocker = form.blocker;
    }
    if (!Object.keys(fields).length) return onClose();
    setBusy(true);
    setMsg(null);
    try {
      await act("golive.update", { ma: p.ma, fields, reason });
      onClose();
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  }

  const readOnly = !canKd && !canTech && !canAgree;

  return (
    <Modal title={`${p.ma} · ${p.name}`} sub={`DT 2027 ${f(p.plan.DT.reduce((s, v) => s + v, 0))} tỷ · PIC ${userName(allUsers, a.pic) || "chưa giao"} · Tech Hub ${userName(allUsers, a.techhub) || "chưa giao"}`} onClose={onClose}>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <Pill tone="violet">{gl.stageInfo?.label}</Pill>
        {gl.lag != null && <Pill tone={gl.lag > 0 ? "bad" : "good"}>Lệch mốc {gl.lag > 0 ? `+${gl.lag}` : gl.lag} tháng</Pill>}
        {gl.affected.DT > 0 && <Pill tone="bad">DT bị ảnh hưởng {f(gl.affected.DT)} tỷ</Pill>}
        {gl.flags.map((x) => (
          <Pill key={x.key} tone={x.tone}>
            {x.label}
          </Pill>
        ))}
      </div>

      <div className="k7-form">
        <label>
          Mục tiêu go-live (Kinh doanh)
          <input type="date" className="k7-input" value={form.target} disabled={!canKd || busy} onChange={(e) => set("target", e.target.value)} />
        </label>
        <label>
          Cam kết go-live (Tech Hub)
          <input type="date" className="k7-input" value={form.commit} disabled={!canTech || busy} onChange={(e) => set("commit", e.target.value)} />
        </label>
        <label>
          Giai đoạn (Tech Hub)
          <select className="k7-select" value={form.stage} disabled={!canTech || busy} onChange={(e) => set("stage", e.target.value)}>
            <option value="">Tự động ({gl.stageInfo?.label})</option>
            {STAGES.filter((s) => s.key !== "co_doanh_thu").map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Go-live thực tế (Tech Hub xác nhận)
          <input type="date" className="k7-input" value={form.actual} disabled={!canTech || busy} onChange={(e) => set("actual", e.target.value)} />
        </label>
      </div>

      <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "var(--text)" }}>
        <input type="checkbox" checked={!!form.agreed} disabled={!canAgree || busy || !form.actual} onChange={(e) => set("agreed", e.target.checked)} />
        Kinh doanh đồng ý ngày go-live thực tế
      </label>

      <label style={{ display: "flex", flexDirection: "column", gap: 5, fontSize: 12, fontWeight: 500, color: "var(--text-dim)" }}>
        Ghi chú vướng mắc (bên đang giữ việc)
        <textarea className="k7-textarea" value={form.blocker} disabled={!canTech || busy} onChange={(e) => set("blocker", e.target.value)} />
      </label>

      {canTech && commitChanged && gl.commit && (
        <label style={{ display: "flex", flexDirection: "column", gap: 5, fontSize: 12, fontWeight: 500, color: "var(--red)" }}>
          Lý do đổi ngày cam kết (bắt buộc)
          <input className="k7-input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ví dụ: đối tác chậm bàn giao môi trường UAT" />
        </label>
      )}

      {readOnly && <div className="k7-alert info">Anh/chị đang xem. Kinh doanh (PIC) sửa mục tiêu, Tech Hub sửa cam kết và tiến độ. Admin gán vai trò ở trang Phân quyền.</div>}
      {msg && <div className="k7-alert bad">{msg}</div>}

      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
        <button type="button" className="k7-btn" onClick={onClose}>
          Hủy
        </button>
        {!readOnly && (
          <button type="button" className="k7-btn primary" onClick={save} disabled={busy}>
            {busy ? "Đang lưu…" : "Lưu thay đổi"}
          </button>
        )}
      </div>

      <div>
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-dim)", marginBottom: 6 }}>Lịch sử thay đổi</div>
        <div className="k7-hist">
          {gl.hist.length === 0 && <div>Chưa có thay đổi. Mục tiêu KD mặc định {monthLabel(gl.target)} theo kế hoạch.</div>}
          {gl.hist.map((h, i) => (
            <div key={i}>
              {new Date(h.at).toLocaleString("vi-VN")} · {userName(allUsers, h.by)} · {FIELD_LABEL[h.field] || h.field}: {show(h.field, h.old)} → <b style={{ color: "var(--text)" }}>{show(h.field, h.new)}</b>
              {h.reason ? ` · Lý do: ${h.reason}` : ""}
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}
