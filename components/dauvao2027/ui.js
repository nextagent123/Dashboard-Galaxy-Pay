"use client";

import { useState } from "react";
import Link from "next/link";
import { FLOW_BY_KEY, GOLIVE_OPTIONS, STATUSES, STATUS_BY_KEY, goliveLabel } from "@/lib/dauvao2027/data";
import { Modal, Pill } from "@/components/kh2027/ui";

export function StatusDot({ status }) {
  return <i className={`dv-dot ${status}`} aria-hidden="true" />;
}

export function StatusPill({ status }) {
  const s = STATUS_BY_KEY[status] || STATUS_BY_KEY.can_xac_nhan;
  return (
    <Pill tone={s.tone} dot>
      {s.label}
    </Pill>
  );
}

export function StatusLegend() {
  return (
    <div className="dv-legend">
      {STATUSES.map((s) => (
        <span key={s.key}>
          <StatusDot status={s.key} /> {s.label}
        </span>
      ))}
    </div>
  );
}

export function FlowBadge({ flow }) {
  const f = FLOW_BY_KEY[flow];
  return (
    <span className="dv-flow" style={{ "--fc": f.color }} title={f.long}>
      {f.no}
    </span>
  );
}

export function KbTag({ kb }) {
  if (!kb) return <span className="k7-dim">–</span>;
  return <span className={`dv-kb ${kb === "KB2" ? "kb2" : ""}`}>{kb}</span>;
}

export function MaLink({ it }) {
  if (!it.ma) return null;
  return (
    <Link href={`/kh2027/du-an/${it.ma}`} className="dv-ma" title={it.maNote || `Dự án ${it.ma} trong Kế hoạch 2027`}>
      {it.ma}
      {it.maNote ? "*" : ""}
    </Link>
  );
}

// Hộp sửa của admin: tiến độ, mốc go-live, kịch bản, mục tiêu, ghi chú.
export function EditModal({ it, onClose, onSave }) {
  const [v, setV] = useState({ status: it.status, golive: it.golive || "", kb: it.kb || "", target: it.target || "", note: it.note || "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await onSave(it.id, v);
      onClose();
    } catch (x) {
      setErr(x.message);
      setBusy(false);
    }
  }

  return (
    <Modal title={it.project} sub={`${it.bank} → ${it.partner}`} onClose={onClose}>
      <form className="k7-form" onSubmit={submit}>
        <label>
          Tiến độ
          <select className="k7-select" value={v.status} onChange={set("status")}>
            {STATUSES.map((s) => (
              <option key={s.key} value={s.key}>{s.label}</option>
            ))}
          </select>
        </label>
        <label>
          Mốc go-live
          <select className="k7-select" value={v.golive} onChange={set("golive")}>
            {GOLIVE_OPTIONS.map(([val, l]) => (
              <option key={val} value={val}>{l}</option>
            ))}
          </select>
        </label>
        <label>
          Kịch bản
          <select className="k7-select" value={v.kb} onChange={set("kb")}>
            <option value="">Chưa xếp</option>
            <option value="KB1">KB1 · cam kết</option>
            <option value="KB2">KB2 · mở rộng</option>
          </select>
        </label>
        <label>
          Mục tiêu 2027
          <input className="k7-input" value={v.target} onChange={set("target")} placeholder="VD: GMV 600 tỷ · DT 12 tỷ" maxLength={200} />
        </label>
        <label>
          Ghi chú
          <input className="k7-input" value={v.note} onChange={set("note")} placeholder="VD: chờ chốt giá với ngân hàng" maxLength={200} />
        </label>
        {err && <div className="k7-alert bad">{err}</div>}
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button type="button" className="k7-btn" onClick={onClose}>Hủy</button>
          <button type="submit" className="k7-btn primary" disabled={busy}>{busy ? "Đang lưu…" : "Lưu"}</button>
        </div>
      </form>
    </Modal>
  );
}

export { goliveLabel };
