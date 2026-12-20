"use client";

import { useState } from "react";
import Link from "next/link";
import { useKh2027 } from "@/lib/kh2027/useKh2027";
import { defaultMonth, f, fg, getProjects, isLocked, metricDefs, userName } from "@/lib/kh2027/calc";
import { assignOf } from "@/lib/kh2027/perm";
import { parseCsv, toCsv, downloadText } from "@/lib/kh2027/csv";
import { Card, Head, Kh27Nav, Loading, MonthSelect, Pill } from "@/components/kh2027/ui";

export default function DataEntry2027() {
  const k = useKh2027();
  const [m, setM] = useState(() => defaultMonth());
  if (!k.state) return <div className="k7"><Kh27Nav /><Loading error={k.error} /></div>;
  return <EntryBody key={m} k={k} m={m} setM={setM} />;
}

const val = (v) => (v == null ? "" : String(v));

function EntryBody({ k, m, setM }) {
  const projects = getProjects(k.state).filter((p) => !p.stopped);
  const locked = isLocked(k.state, m, k.today);
  const canLock = k.can("lock");
  const editable = projects.filter((p) => k.can("actual.pic", p.ma) || k.can("actual.kt", p.ma));
  const [onlyMine, setOnlyMine] = useState(editable.length > 0 && editable.length < projects.length);
  const list = onlyMine ? editable : projects;
  const stored = (ma) => k.state.projects?.[ma]?.actuals?.[m] || {};
  const [draft, setDraft] = useState(() =>
    Object.fromEntries(
      projects.map((p) => {
        const e = stored(p.ma);
        return [p.ma, { pic: { GMV: val(e.pic?.GMV), DT: val(e.pic?.DT), LN: val(e.pic?.LN) }, kt: { DT: val(e.kt?.DT), LN: val(e.kt?.LN) } }];
      }),
    ),
  );
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [openMa, setOpenMa] = useState(null);

  const setCell = (ma, part, key, v) => setDraft((d) => ({ ...d, [ma]: { ...d[ma], [part]: { ...d[ma][part], [key]: v } } }));

  const changedRows = () =>
    projects
      .map((p) => {
        const e = stored(p.ma);
        const d = draft[p.ma];
        const row = { ma: p.ma };
        const diff = (part, keys) => {
          const o = {};
          keys.forEach((key) => {
            if (d[part][key] !== val(e[part]?.[key])) o[key] = d[part][key];
          });
          return Object.keys(o).length ? o : null;
        };
        const pic = k.can("actual.pic", p.ma) ? diff("pic", ["GMV", "DT", "LN"]) : null;
        const kt = k.can("actual.kt", p.ma) ? diff("kt", ["DT", "LN"]) : null;
        if (pic) row.pic = pic;
        if (kt) row.kt = kt;
        return pic || kt ? row : null;
      })
      .filter(Boolean);

  async function save() {
    const rows = changedRows();
    if (!rows.length) return setMsg({ tone: "info", text: "Không có thay đổi để lưu." });
    setBusy(true);
    setMsg(null);
    try {
      await k.act("actual.save", { m, rows });
      setMsg({ tone: "good", text: `Đã lưu số tháng ${m} cho ${rows.length} dự án.` });
    } catch (e) {
      setMsg({ tone: "bad", text: e.message });
    } finally {
      setBusy(false);
    }
  }

  async function toggleLock() {
    setBusy(true);
    setMsg(null);
    try {
      await k.act("lock.set", { m, locked: !locked });
    } catch (e) {
      setMsg({ tone: "bad", text: e.message });
    } finally {
      setBusy(false);
    }
  }

  const dirty = changedRows().length;
  const lockY = m === 12 ? 2028 : 2027;
  const lockM = m === 12 ? 1 : m + 1;

  return (
    <div className="k7">
      <Kh27Nav />
      <Head title="Nhập số liệu thực hiện" sub="PIC nhập ngày 1–3 · Kế toán đối chiếu ngày 4 · chốt và khóa số ngày 5 · đơn vị tỷ đồng">
        <MonthSelect m={m} setM={setM} />
        <Pill tone={locked ? "bad" : "good"} dot>
          {locked ? "Đã khóa" : `Mở đến 05/${String(lockM).padStart(2, "0")}/${lockY}`}
        </Pill>
        {canLock && (
          <button type="button" className="k7-btn" onClick={toggleLock} disabled={busy}>
            {locked ? `Mở khóa T${m}` : `Khóa số T${m}`}
          </button>
        )}
      </Head>

      {!editable.length && (
        <div className="k7-alert info">
          Tài khoản của anh/chị chưa được giao nhập số. PIC được giao ở trang <Link href="/kh2027/phan-quyen">Phân quyền & kế hoạch</Link>; bảng dưới đây chỉ để xem.
        </div>
      )}
      {locked && <div className="k7-alert bad">Số tháng {m}/2027 đã khóa. Chỉ Kế toán hoặc Admin mở khóa được; mọi chỉnh sửa sau khi mở đều lưu lịch sử.</div>}
      {msg && <div className={`k7-alert ${msg.tone}`}>{msg.text}</div>}

      <Card
        title={`Số thực hiện tháng ${m}/2027`}
        cap="Kế toán xác nhận doanh thu và LN gộp chính thức; số xác nhận ghi đè số PIC tạm nhập"
        right={
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            {editable.length > 0 && editable.length < projects.length && (
              <label style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 13, color: "var(--text-dim)" }}>
                <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} /> Chỉ dự án của tôi
              </label>
            )}
            <button type="button" className="k7-btn primary" onClick={save} disabled={busy || locked || !dirty}>
              {busy ? "Đang lưu…" : dirty ? `Lưu ${dirty} dự án` : "Lưu"}
            </button>
          </div>
        }
      >
        <div className="k7-tablewrap">
          <table className="k7-table">
            <thead>
              <tr>
                <th rowSpan={2}>Dự án</th>
                <th colSpan={3} className="c">Kế hoạch tháng</th>
                <th colSpan={3} className="c">PIC nhập</th>
                <th colSpan={2} className="c">Kế toán xác nhận</th>
                <th rowSpan={2}></th>
              </tr>
              <tr>
                <th className="r">GMV</th>
                <th className="r">DT</th>
                <th className="r">LN</th>
                <th className="r">GMV</th>
                <th className="r">DT</th>
                <th className="r">LN</th>
                <th className="r">DT</th>
                <th className="r">LN</th>
              </tr>
            </thead>
            <tbody>
              {list.map((p) => {
                const canPic = k.can("actual.pic", p.ma) && !locked;
                const canKt = k.can("actual.kt", p.ma) && !locked;
                const e = stored(p.ma);
                const d = draft[p.ma];
                const a = assignOf(k.state, p.ma);
                return (
                  <RowGroup key={p.ma}>
                    <tr>
                      <td>
                        <span className="ma">{p.ma}</span> <Link href={`/kh2027/du-an/${p.ma}`}>{p.short}</Link>
                        <div className="k7-note">
                          PIC {userName(k.allUsers, a.pic) || "chưa giao"}
                          {e.pic?.by ? ` · ${userName(k.allUsers, e.pic.by)} nhập ${new Date(e.pic.at).toLocaleDateString("vi-VN")}` : ""}
                          {e.kt?.by ? ` · KT xác nhận` : ""}
                        </div>
                      </td>
                      <td className="r" style={{ color: "var(--text-dim)" }}>{fg(p.plan.GMV[m - 1])}</td>
                      <td className="r" style={{ color: "var(--text-dim)" }}>{f(p.plan.DT[m - 1])}</td>
                      <td className="r" style={{ color: "var(--text-dim)" }}>{f(p.plan.LN[m - 1])}</td>
                      {["GMV", "DT", "LN"].map((key) => (
                        <td key={key} className="r">
                          <input className="k7-input num" inputMode="decimal" aria-label={`${p.ma} ${key} PIC`} value={d.pic[key]} disabled={!canPic} onChange={(ev) => setCell(p.ma, "pic", key, ev.target.value)} />
                        </td>
                      ))}
                      {["DT", "LN"].map((key) => (
                        <td key={key} className="r">
                          <input className="k7-input num" inputMode="decimal" aria-label={`${p.ma} ${key} Kế toán`} value={d.kt[key]} disabled={!canKt} onChange={(ev) => setCell(p.ma, "kt", key, ev.target.value)} />
                        </td>
                      ))}
                      <td className="r">
                        {metricDefs(k.state, p.ma).length > 0 && (
                          <button type="button" className="k7-btn sm" onClick={() => setOpenMa(openMa === p.ma ? null : p.ma)}>
                            {openMa === p.ma ? "Ẩn chỉ số" : "Chỉ số"}
                          </button>
                        )}
                      </td>
                    </tr>
                    {openMa === p.ma && (
                      <tr>
                        <td colSpan={10} style={{ background: "var(--sunken)" }}>
                          <MetricEntry p={p} k={k} m={m} disabled={!canPic} />
                        </td>
                      </tr>
                    )}
                  </RowGroup>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <CsvImport k={k} m={m} projects={projects} />
    </div>
  );
}

function RowGroup({ children }) {
  return <>{children}</>;
}

function MetricEntry({ p, k, m, disabled }) {
  const defs = metricDefs(k.state, p.ma);
  const values = k.state.projects?.[p.ma]?.metrics?.values || {};
  const [d, setD] = useState(() => Object.fromEntries(defs.map((x) => [x.id, val(values[x.id]?.[m])])));
  const [msg, setMsg] = useState(null);
  async function save() {
    setMsg(null);
    try {
      await k.act("metric.save", { ma: p.ma, m, values: d });
      setMsg({ tone: "good", text: "Đã lưu chỉ số." });
    } catch (e) {
      setMsg({ tone: "bad", text: e.message });
    }
  }
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, padding: "6px 2px" }}>
      <div className="k7-form">
        {defs.map((x) => (
          <label key={x.id}>
            {x.tier === "bao_truoc" ? "Báo trước · " : "Vận hành · "}
            {x.name} ({x.unit})
            <input className="k7-input" inputMode="decimal" value={d[x.id]} disabled={disabled} onChange={(e) => setD({ ...d, [x.id]: e.target.value })} />
          </label>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        {!disabled && (
          <button type="button" className="k7-btn primary sm" onClick={save}>
            Lưu chỉ số T{m}
          </button>
        )}
        {msg && <span className={`k7-pill ${msg.tone}`}>{msg.text}</span>}
      </div>
    </div>
  );
}

function CsvImport({ k, m, projects }) {
  const [rows, setRows] = useState(null);
  const [part, setPart] = useState(k.can("actual.pic", projects[0]?.ma) || !k.can("actual.kt", projects[0]?.ma) ? "pic" : "kt");
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const canImport = projects.some((p) => k.can("actual.pic", p.ma) || k.can("actual.kt", p.ma));
  const byMa = Object.fromEntries(projects.map((p) => [p.ma, p]));

  function template() {
    const out = [];
    projects.forEach((p) => ["GMV", "DT", "LN"].forEach((c) => out.push({ ma_du_an: p.ma, ten_du_an: p.name, muc_do: p.level, chi_tieu: c, thang: m, gia_tri_ty_dong: "" })));
    downloadText(`mau_nhap_so_T${m}_2027.csv`, toCsv(out));
  }

  async function onFile(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    setMsg(null);
    if (!file) return;
    try {
      const parsed = parseCsv(await file.text()).filter((r) => r.gia_tri_ty_dong !== "");
      const bad = parsed.filter((r) => !byMa[r.ma_du_an] || !["GMV", "DT", "LN"].includes(r.chi_tieu.toUpperCase()) || !(Number(r.thang) >= 1 && Number(r.thang) <= 12));
      if (bad.length) throw new Error(`${bad.length} dòng không hợp lệ (mã dự án, chỉ tiêu hoặc tháng sai), ví dụ: ${bad[0].ma_du_an} / ${bad[0].chi_tieu} / ${bad[0].thang}`);
      setRows(parsed);
    } catch (err) {
      setRows(null);
      setMsg({ tone: "bad", text: err.message });
    }
  }

  async function apply() {
    setBusy(true);
    setMsg(null);
    try {
      const months = {};
      for (const r of rows) {
        const mm = Number(r.thang);
        const key = r.chi_tieu.toUpperCase();
        if (part === "kt" && key === "GMV") continue;
        const bucket = (months[mm] = months[mm] || {});
        const row = (bucket[r.ma_du_an] = bucket[r.ma_du_an] || { ma: r.ma_du_an, [part]: {} });
        row[part][key] = r.gia_tri_ty_dong;
      }
      let n = 0;
      for (const [mm, bucket] of Object.entries(months)) {
        await k.act("actual.save", { m: Number(mm), rows: Object.values(bucket) });
        n += Object.keys(bucket).length;
      }
      setMsg({ tone: "good", text: `Đã nhập ${rows.length} dòng (${n} lượt dự án-tháng).` });
      setRows(null);
    } catch (err) {
      setMsg({ tone: "bad", text: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="Nhập hàng loạt bằng file CSV" cap="Cùng cột với kh_2027_theo_thang.csv: ma_du_an, ten_du_an, muc_do, chi_tieu (GMV/DT/LN), thang, gia_tri_ty_dong. Có thể lưu từ Excel dưới dạng CSV UTF-8.">
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        <button type="button" className="k7-btn" onClick={template}>
          Tải file mẫu T{m}
        </button>
        {canImport && (
          <>
            <select className="k7-select" value={part} onChange={(e) => setPart(e.target.value)} aria-label="Nhập vào cột">
              <option value="pic">Nhập vào cột PIC</option>
              <option value="kt">Nhập vào cột Kế toán xác nhận</option>
            </select>
            <label className="k7-btn" style={{ cursor: "pointer" }}>
              Chọn file CSV
              <input type="file" accept=".csv,text/csv" onChange={onFile} style={{ display: "none" }} />
            </label>
          </>
        )}
      </div>
      {rows && (
        <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
          <div className="k7-alert info">
            Đọc được {rows.length} dòng có số, {new Set(rows.map((r) => r.ma_du_an)).size} dự án, tháng {[...new Set(rows.map((r) => Number(r.thang)))].sort((a, b) => a - b).join(", ")}. Dòng nào không có quyền hoặc rơi vào tháng đã khóa sẽ báo lỗi và không lưu.
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" className="k7-btn primary" onClick={apply} disabled={busy}>
              {busy ? "Đang nhập…" : "Xác nhận nhập"}
            </button>
            <button type="button" className="k7-btn" onClick={() => setRows(null)}>
              Hủy
            </button>
          </div>
        </div>
      )}
      {msg && <div className={`k7-alert ${msg.tone}`} style={{ marginTop: 12 }}>{msg.text}</div>}
    </Card>
  );
}
