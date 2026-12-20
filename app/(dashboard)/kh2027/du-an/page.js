"use client";

import { useState } from "react";
import Link from "next/link";
import { useKh2027 } from "@/lib/kh2027/useKh2027";
import { defaultMonth, f, fpct, getProjects, monthLabel, projectResult, userName } from "@/lib/kh2027/calc";
import { GROUPS, STATUSES } from "@/lib/kh2027/model";
import { assignOf } from "@/lib/kh2027/perm";
import { Card, Head, Kh27Nav, Loading, MonthSelect, PctPill, Pill, StatusPill } from "@/components/kh2027/ui";

export default function ProjectList2027() {
  const k = useKh2027();
  const [m, setM] = useState(() => defaultMonth());
  const [fGroup, setGroup] = useState("");
  const [fLevel, setLevel] = useState("");
  const [fStatus, setStatus] = useState("");
  const [fPic, setPic] = useState("");
  if (!k.state) return <div className="k7"><Kh27Nav /><Loading error={k.error} /></div>;

  const rows = getProjects(k.state).map((p) => {
    const r = projectResult(p, k.state, m, k.today);
    const a = assignOf(k.state, p.ma);
    const openIssue = (k.state.projects?.[p.ma]?.issues || []).some((x) => x.state === "mo");
    return { p, r, a, openIssue };
  });
  const pics = [...new Set(rows.map((x) => x.a.pic).filter(Boolean))];
  const shown = rows.filter(
    (x) =>
      (!fGroup || x.p.group === fGroup) &&
      (!fLevel || x.p.level === fLevel) &&
      (!fStatus || x.r.status === fStatus) &&
      (!fPic || (fPic === "_none" ? !x.a.pic : x.a.pic === fPic)),
  );
  const keyVal = (r, part) => (r.key === "GMV" ? r.GMV[part] : r.DT[part]);

  return (
    <div className="k7">
      <Kh27Nav />
      <Head title="Danh sách dự án 2027" sub={`${rows.length} dự án · số tháng ${m}/2027 · đơn vị tỷ đồng`}>
        <MonthSelect m={m} setM={setM} />
      </Head>

      <Card>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
          <select className="k7-select" value={fGroup} onChange={(e) => setGroup(e.target.value)} aria-label="Lọc nhóm">
            <option value="">Tất cả nhóm</option>
            {GROUPS.map((g) => (
              <option key={g.no} value={g.no}>
                {g.no}. {g.name}
              </option>
            ))}
          </select>
          <select className="k7-select" value={fLevel} onChange={(e) => setLevel(e.target.value)} aria-label="Lọc mức độ">
            <option value="">Mọi mức độ</option>
            <option value="DTK">DTK · KB1</option>
            <option value="TN">TN · chỉ KB2</option>
          </select>
          <select className="k7-select" value={fStatus} onChange={(e) => setStatus(e.target.value)} aria-label="Lọc trạng thái">
            <option value="">Mọi trạng thái</option>
            {Object.entries(STATUSES).map(([key, s]) => (
              <option key={key} value={key}>
                {s.label}
              </option>
            ))}
          </select>
          <select className="k7-select" value={fPic} onChange={(e) => setPic(e.target.value)} aria-label="Lọc PIC">
            <option value="">Mọi PIC</option>
            <option value="_none">Chưa giao PIC</option>
            {pics.map((u) => (
              <option key={u} value={u}>
                {userName(k.allUsers, u)}
              </option>
            ))}
          </select>
          <span className="k7-note" style={{ alignSelf: "center" }}>
            Đang hiện {shown.length}/{rows.length}
          </span>
        </div>
        <div className="k7-tablewrap">
          <table className="k7-table">
            <thead>
              <tr>
                <th>Dự án</th>
                <th>Nhóm</th>
                <th className="c">Mức độ</th>
                <th>PIC</th>
                <th>Go-live KH / thực tế</th>
                <th className="r">KH tháng</th>
                <th className="r">TH tháng</th>
                <th className="c">% tháng</th>
                <th className="c">% lũy kế</th>
                <th className="r">Dự báo năm</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {shown.map(({ p, r, a, openIssue }) => (
                <tr key={p.ma}>
                  <td>
                    <span className="ma">{p.ma}</span> <Link href={`/kh2027/du-an/${p.ma}`}>{p.short}</Link>
                    {r.key === "GMV" && r.status !== "dung" && <div className="k7-note">Theo dõi theo GMV</div>}
                  </td>
                  <td style={{ color: "var(--text-dim)", whiteSpace: "nowrap" }}>Nhóm {p.group}</td>
                  <td className="c"><Pill tone={p.level === "DTK" ? "violet" : "muted"}>{p.level}</Pill></td>
                  <td style={{ whiteSpace: "nowrap" }}>{userName(k.allUsers, a.pic) || <span style={{ color: "var(--text-faint)" }}>Chưa giao</span>}</td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    {p.pipeline ? (
                      <>
                        {monthLabel(r.golive.target)} / {r.golive.actual ? <b>{monthLabel(r.golive.actual)}</b> : <span style={{ color: "var(--text-faint)" }}>chưa</span>}
                      </>
                    ) : p.stopped ? (
                      "–"
                    ) : (
                      <span style={{ color: "var(--text-faint)" }}>Đang vận hành</span>
                    )}
                  </td>
                  <td className="r">{f(keyVal(r, "khM"))}</td>
                  <td className="r"><b>{keyVal(r, "thM") == null ? "–" : f(keyVal(r, "thM"))}</b></td>
                  <td className="c"><PctPill v={keyVal(r, "pctM")} /></td>
                  <td className="c"><PctPill v={keyVal(r, "pctCum")} /></td>
                  <td className="r" title={fpct(keyVal(r, "pctForecast"))}>{f(keyVal(r, "forecast"))}</td>
                  <td>
                    <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                      <StatusPill info={r.statusInfo} />
                      {r.status === "do" && !openIssue && <Pill tone="bad">Thiếu hành động</Pill>}
                    </div>
                  </td>
                </tr>
              ))}
              {!shown.length && (
                <tr>
                  <td colSpan={11} className="k7-empty">Không có dự án phù hợp bộ lọc.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="k7-note" style={{ marginTop: 10 }}>
          KH/TH tháng và % theo doanh thu; dự án chưa có kế hoạch doanh thu (1.2.2 MBNT, 1.3.1 Topup HDBank) theo dõi theo GMV. Dự án Đỏ bắt buộc có nguyên nhân, hành động, người xử lý và hạn xử lý.
        </div>
      </Card>
    </div>
  );
}
