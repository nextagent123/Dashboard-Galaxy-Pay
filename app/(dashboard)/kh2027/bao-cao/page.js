"use client";

import { useState } from "react";
import { useKh2027 } from "@/lib/kh2027/useKh2027";
import { dateLabel, defaultMonth, f, getProjects, goLive, inKb, monthLabel, planYear } from "@/lib/kh2027/calc";
import { Card, Kh27Nav, KbToggle, Loading, MonthSelect, Pill } from "@/components/kh2027/ui";
import OverviewBody from "@/components/kh2027/OverviewBody";

export default function Report2027() {
  const k = useKh2027();
  const [kb, setKb] = useState("KB2");
  const [m, setM] = useState(() => defaultMonth());
  if (!k.state) return <div className="k7"><Kh27Nav /><Loading error={k.error} /></div>;

  const pipe = getProjects(k.state).filter((p) => p.pipeline && !p.stopped && inKb(p, kb));
  const gl = pipe.map((p) => ({ p, g: goLive(p, k.state, k.today) }));
  const flagged = gl.filter((x) => x.g.flags.length);
  const affected = gl.reduce((a, x) => a + x.g.affected.DT, 0);

  return (
    <div className="k7">
      <Kh27Nav />
      <div className="k7-card k7-noprint" style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        <b style={{ color: "var(--text)" }}>Báo cáo 1 trang cho Ban lãnh đạo</b>
        <span className="k7-note">Chọn kịch bản, tháng rồi bấm In để lưu PDF (khổ A4 dọc).</span>
        <span style={{ flex: 1 }} />
        <KbToggle kb={kb} setKb={setKb} />
        <MonthSelect m={m} setM={setM} />
        <button type="button" className="k7-btn primary" onClick={() => window.print()}>
          In / Lưu PDF
        </button>
      </div>

      <OverviewBody k={k} kb={kb} m={m} printable />

      <Card title="Pipeline go-live" cap={`${pipe.length} dự án mới · DT bị ảnh hưởng do lệch mốc ${f(affected)} tỷ · ${flagged.length} dự án có cờ cảnh báo`}>
        <div className="k7-tablewrap">
          <table className="k7-table">
            <thead>
              <tr>
                <th>Dự án</th>
                <th className="r">DT 2027</th>
                <th>Giai đoạn</th>
                <th>Mục tiêu KD</th>
                <th>Cam kết Tech Hub</th>
                <th>Cảnh báo</th>
              </tr>
            </thead>
            <tbody>
              {gl
                .sort((a, b) => planYear(b.p, "DT") - planYear(a.p, "DT"))
                .map(({ p, g }) => (
                  <tr key={p.ma}>
                    <td><span className="ma">{p.ma}</span> {p.short}</td>
                    <td className="r">{f(planYear(p, "DT"))}</td>
                    <td>{g.stageInfo?.label}</td>
                    <td>{monthLabel(g.target)}</td>
                    <td>{g.actual ? `Go-live ${dateLabel(g.actual)}` : g.commit ? dateLabel(g.commit) : "Chờ cam kết"}</td>
                    <td>
                      <div className="k7-flags">
                        {g.flags.map((x) => (
                          <Pill key={x.key} tone={x.tone}>{x.label}</Pill>
                        ))}
                        {!g.flags.length && <span style={{ color: "var(--text-faint)" }}>–</span>}
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <div className="k7-note" style={{ marginTop: 8 }}>Lập ngày {dateLabel(k.today)} từ salereport.vn · Kế hoạch 2027 · đơn vị tỷ đồng.</div>
      </Card>
    </div>
  );
}
