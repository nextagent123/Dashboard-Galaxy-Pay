"use client";

import StatCard from "@/components/ui/StatCard";
import { useState } from "react";
import { getNvkdSummary, getNvkdList, getNvkdMonthlyTrend, getNvkdDetail } from "@/lib/metrics";
import { ReportHeader, DateBadge } from "@/components/ui/PageHeader";
import SectionCard from "@/components/ui/SectionCard";
import SimpleBarChart from "@/components/charts/SimpleBarChart";

const ACCENT = "var(--accent)";
const fmtVndShort = (v) => (v >= 1e6 ? (v / 1e6).toLocaleString("vi-VN", { maximumFractionDigits: 1 }) + "tr" : v.toLocaleString("vi-VN"));
const MEDALS = ["1", "2", "3"];
const PODIUM_ORDER = [1, 0, 2]; // silver, gold, bronze — gold in the middle

export default function CtvReportPage() {
  const summary = getNvkdSummary();
  const list = getNvkdList();
  const monthlyTrend = getNvkdMonthlyTrend();
  const [selected, setSelected] = useState("all");
  const [query, setQuery] = useState("");
  const rows = getNvkdDetail(selected, query);

  const top3 = list.slice(0, 3);
  const nonZero = monthlyTrend.filter((m) => m.revenue > 0);
  const momentum = nonZero.length >= 2 && nonZero[nonZero.length - 2].revenue > 0
    ? (nonZero[nonZero.length - 1].revenue / nonZero[nonZero.length - 2].revenue - 1) * 100
    : null;

  return (
    <>
      <ReportHeader
        title="Hiệu quả cộng tác viên (NVKD)"
        subtitle="Số lượng khách hàng giới thiệu, doanh thu phát sinh & hoa hồng nhận được"
        right={<DateBadge>{summary.totalCtv} cộng tác viên</DateBadge>}
      />

      {/* ===== Hero — tổng đóng góp ===== */}
      <section
        style={{
          position: "relative",
          overflow: "hidden",
          borderRadius: 12,
          border: "1px solid color-mix(in srgb, var(--accent) 28%, transparent)",
          background:
            "var(--card-bg)",
          padding: "28px 30px",
          display: "flex",
          flexWrap: "wrap",
          gap: 26,
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div style={{ minWidth: 260 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "var(--accent-light)", }}>
            Doanh thu phát sinh từ cộng tác viên
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 12, marginTop: 10 }}>
            <span
              className="mono"
              style={{
                fontSize: 46, fontWeight: 700, letterSpacing: -1.5, lineHeight: 1,
                color: "var(--text)",
              }}
            >
              {summary.totalRevenueStr}
            </span>
            {momentum != null && (
              <span
                style={{
                  display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12.5, fontWeight: 700,
                  padding: "5px 11px", borderRadius: 9,
                  color: momentum >= 0 ? "var(--green)" : "var(--red)",
                  background: momentum >= 0 ? "color-mix(in srgb, var(--green) 14%, transparent)" : "color-mix(in srgb, var(--red) 14%, transparent)",
                }}
              >
                {momentum >= 0 ? "▲" : "▼"} {(momentum >= 0 ? "+" : "") + momentum.toFixed(1)}% kỳ gần nhất
              </span>
            )}
          </div>
          <div style={{ fontSize: 13, color: "var(--text-dim)", marginTop: 12, display: "flex", flexWrap: "wrap", gap: "6px 18px" }}>
            <span><b style={{ color: "var(--text-strong)" }}>{summary.totalCtv}</b> cộng tác viên</span>
            <span style={{ color: "var(--text-faint)" }}>•</span>
            <span><b style={{ color: "var(--text-strong)" }}>{summary.totalCustomers}</b> lượt giới thiệu</span>
            <span style={{ color: "var(--text-faint)" }}>•</span>
            <span>Hoa hồng <b style={{ color: "var(--amber)" }}>{summary.totalCommissionStr}</b></span>
          </div>
        </div>
        <div style={{ display: "flex", gap: 26 }}>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 12, color: "var(--text-dim)", }}>TB / cộng tác viên</div>
            <div className="mono" style={{ fontSize: 22, fontWeight: 700, color: "var(--text-strong)", marginTop: 4 }}>{summary.avgRevenueStr}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 12, color: "var(--text-dim)", }}>Lợi nhuận gộp</div>
            <div className="mono" style={{ fontSize: 22, fontWeight: 700, color: "var(--green)", marginTop: 4 }}>{summary.totalProfitStr}</div>
          </div>
        </div>
      </section>

      {/* ===== Bục vinh danh Top 3 ===== */}
      <section>
        <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-strong)", marginBottom: 14, display: "flex", alignItems: "center", gap: 8 }}>
          Ba cộng tác viên dẫn đầu
        </div>
        <div style={{ alignItems: "end" }} className="grid-3 podium">
          {PODIUM_ORDER.map((idx) => {
            const c = top3[idx];
            if (!c) return <div key={idx} />;
            const isGold = idx === 0;
            return (
              <div
                key={c.name}
                onClick={() => setSelected(c.name)}
                style={{
                  position: "relative",
                  overflow: "hidden",
                  cursor: "pointer",
                  borderRadius: 12,
                  padding: isGold ? "26px 22px 24px" : "20px 20px",
                  border: `1px solid color-mix(in srgb, ${c.tier.color} 33%, transparent)`,
                  background: "var(--card-bg)",
                }}
              >
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", position: "relative", gap: 10 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-dim)" }}>Hạng {MEDALS[idx]}</div>
                  <div
                    style={{
                      width: isGold ? 66 : 54, height: isGold ? 66 : 54, borderRadius: "50%",
                      background: c.tier.bg, display: "flex", alignItems: "center", justifyContent: "center",
                      fontWeight: 700, color: "var(--card-bg)", fontSize: isGold ? 22 : 18,
                    }}
                    className="mono"
                  >
                    {c.initials}
                  </div>
                  <div>
                    <div style={{ fontSize: isGold ? 16 : 14, fontWeight: 700, color: "var(--text-strong)", lineHeight: 1.25 }}>{c.name}</div>
                    <div style={{ display: "inline-flex", alignItems: "center", gap: 4, marginTop: 6, fontSize: 11, fontWeight: 700, color: "var(--card-bg)", background: c.tier.bg, padding: "2px 9px", borderRadius: 6 }}>
                      {c.tier.label}
                    </div>
                  </div>
                  <div className="mono" style={{ fontSize: isGold ? 24 : 20, fontWeight: 700, color: c.tier.color, letterSpacing: -0.5 }}>{c.revenueStr}</div>
                  <div style={{ display: "flex", gap: 16, fontSize: 12, color: "var(--text-dim)" }}>
                    <span>{c.shareStr} tổng DT</span>
                    <span>{c.uniqueCustomers} KH</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ===== KPI strip ===== */}
      <div className="grid-4">
        {[
          { label: "Tổng số CTV", val: String(summary.totalCtv), sub: "Đang phát sinh doanh thu", accent: ACCENT },
          { label: "Lượt KH giới thiệu", val: String(summary.totalCustomers), sub: "Tổng lượt phát sinh", accent: "var(--cyan)" },
          { label: "Doanh thu phát sinh", val: summary.totalRevenueStr, sub: "Cộng dồn tất cả CTV", accent: "var(--green)" },
          { label: "Hoa hồng chi trả", val: summary.totalCommissionStr, sub: "Cộng dồn tất cả CTV", accent: "var(--amber)" },
        ].map((s) => (
          <StatCard key={s.label} label={s.label} val={s.val} sub={s.sub} />
        ))}
      </div>

      {/* ===== Xu hướng theo tháng ===== */}
      <SectionCard title="Doanh thu theo tháng" subtitle="Toàn bộ cộng tác viên · theo tháng phát sinh">
        <SimpleBarChart
          labels={monthlyTrend.map((m) => m.label)}
          values={monthlyTrend.map((m) => m.revenue)}
          color={ACCENT}
          formatValue={fmtVndShort}
        />
      </SectionCard>

      {/* ===== Bảng xếp hạng ===== */}
      <SectionCard title="Bảng xếp hạng cộng tác viên" subtitle={`${list.length} CTV · sắp xếp theo doanh thu đóng góp`}>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 6 }}>
          {list.map((n) => {
            const isSelected = selected === n.name;
            return (
              <div
                key={n.name}
                onClick={() => setSelected(n.name)}
                style={{
                  display: "grid",
                  gridTemplateColumns: "34px 40px 1fr 128px 100px 96px",
                  alignItems: "center",
                  gap: 12,
                  padding: "11px 14px",
                  borderRadius: 12,
                  cursor: "pointer",
                  border: `1px solid ${isSelected ? ACCENT : "var(--border-soft)"}`,
                  background: isSelected ? "color-mix(in srgb, var(--accent) 8%, transparent)" : "color-mix(in srgb, var(--text) 3%, transparent)",
                }}
                className="ctv-rank-row"
              >
                <span className="mono" style={{ fontSize: 13, fontWeight: 700, color: n.rank <= 3 ? n.tier.color : "var(--text-faintest)", textAlign: "center" }}>
                  {n.rank <= 3 ? MEDALS[n.rank - 1] : n.rank}
                </span>
                <span
                  className="mono"
                  style={{ width: 34, height: 34, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "var(--card-bg)", background: n.tier.bg, flexShrink: 0 }}
                >
                  {n.initials}
                </span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 13.5, fontWeight: 700, color: "var(--text-strong)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{n.name}</span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: n.tier.color, border: `1px solid color-mix(in srgb, ${n.tier.color} 33%, transparent)`, borderRadius: 5, padding: "1px 6px", flexShrink: 0 }}>{n.tier.label}</span>
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-dim)", marginTop: 3 }}>{n.uniqueCustomers} KH · {n.quantity.toLocaleString("vi-VN")} thiết bị</div>
                </div>
                <div>
                  <div style={{ height: 7, borderRadius: 4, background: "var(--surface-raised)", overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${Math.max(n.revenueBarPct, 2)}%`, borderRadius: 4, background: `${n.tier.color}` }} />
                  </div>
                  <div style={{ fontSize: 11.5, color: "var(--text-dim)", marginTop: 4 }}>{n.shareStr} tổng DT</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div className="mono" style={{ fontSize: 13.5, fontWeight: 700, color: "var(--text-strong)" }}>{n.revenueStr}</div>
                  <div style={{ fontSize: 11.5, color: "var(--amber)", marginTop: 2 }}>HH {n.commissionStr}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: ACCENT, background: `color-mix(in srgb, ${ACCENT} 10%, transparent)`, border: `1px solid color-mix(in srgb, ${ACCENT} 27%, transparent)`, borderRadius: 8, padding: "5px 10px" }}>
                    Chi tiết
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </SectionCard>

      {/* ===== Chi tiết khách hàng ===== */}
      <SectionCard
        title="Danh sách khách hàng chi tiết"
        subtitle={`${selected === "all" ? "Tất cả CTV" : selected} · ${rows.length} lượt phát sinh`}
        right={
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <select value={selected} onChange={(e) => setSelected(e.target.value)} style={selectStyle}>
              <option value="all">Tất cả CTV</option>
              {list.map((n) => (
                <option key={n.name} value={n.name}>{n.name}</option>
              ))}
            </select>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm khách hàng..."
              style={{ background: "var(--surface-soft)", border: "1px solid var(--border)", borderRadius: 10, padding: "9px 12px", fontSize: 12.5, color: "var(--text-strong)", outline: "none", minWidth: 180 }}
            />
          </div>
        }
      >
        <div className="table-wrap" style={{ marginTop: 14, border: "1px solid var(--border-soft)", borderRadius: 12 }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5, minWidth: 720 }}>
            <thead>
              <tr style={{ textAlign: "left", color: "var(--text-dim)", fontSize: 12, background: "var(--surface-hover)" }}>
                <th style={thStyle}>Khách hàng</th>
                {selected === "all" && <th style={thStyle}>CTV</th>}
                <th style={thStyle}>Tháng</th>
                <th style={{ ...thStyle, textAlign: "right" }}>SL</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Doanh thu</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Hoa hồng</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Lợi nhuận gộp</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} style={{ borderTop: "1px solid var(--border-soft)" }}>
                  <td style={{ ...tdStyle, fontWeight: 600, color: "var(--text-strong)" }}>{r.khachHang}</td>
                  {selected === "all" && <td style={tdStyle}>{r.nvkd}</td>}
                  <td style={tdStyle}>{r.thang}</td>
                  <td className="mono" style={{ ...tdStyle, textAlign: "right" }}>{r.soLuongStr}</td>
                  <td className="mono" style={{ ...tdStyle, textAlign: "right", fontWeight: 700 }}>{r.doanhThuStr}</td>
                  <td className="mono" style={{ ...tdStyle, textAlign: "right", color: "var(--amber)" }}>{r.hoaHongStr}</td>
                  <td className="mono" style={{ ...tdStyle, textAlign: "right", color: "var(--green)" }}>{r.loiNhuanGopStr}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && (
            <div style={{ textAlign: "center", padding: "32px 0", color: "var(--text-dim)", fontSize: 13 }}>Không tìm thấy khách hàng phù hợp.</div>
          )}
        </div>
      </SectionCard>
    </>
  );
}

const thStyle = { padding: "10px 12px" };
const tdStyle = { padding: "10px 12px", color: "var(--text)" };
const selectStyle = {
  background: "var(--surface-soft)",
  border: "1px solid var(--border)",
  borderRadius: 10,
  padding: "9px 12px",
  fontSize: 12.5,
  color: "var(--text-strong)",
  outline: "none",
  cursor: "pointer",
};
