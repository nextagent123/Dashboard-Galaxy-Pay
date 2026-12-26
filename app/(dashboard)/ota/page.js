"use client";

import { useState } from "react";
import { getOtaReport, getOtaAgentOptions, getOtaPeriodOptions, getOtaMonthlyOverview } from "@/lib/metrics";
import { vnLoc } from "@/lib/format";
import { ReportHeader } from "@/components/ui/PageHeader";
import TicketStatCard from "@/components/ui/TicketStatCard";
import PlaneIcon from "@/components/ui/PlaneIcon";
import SimpleLineChart from "@/components/charts/SimpleLineChart";
import SimpleBarChart from "@/components/charts/SimpleBarChart";

const ICONS = {
  doc: ["M6 3h9l4 4v14H6z", "M15 3v4h4", "M9 12h6M9 16h6"],
  check: ["M12 2a10 10 0 1 0 0.01 0Z", "M8 12l3 3 5-6"],
  cancel: ["M12 2a10 10 0 1 0 0.01 0Z", "M9 9l6 6M15 9l-6 6"],
  wallet: ["M3 7h18v12H3z", "M3 7l3-4h10l3 4", "M16.5 13a1.5 1.5 0 1 0 0.01 0Z"],
};

const ACCENT = "var(--cyan)";

export default function OtaPage() {
  const agentOptions = getOtaAgentOptions();
  const [agent, setAgent] = useState(agentOptions[0]?.value || "");
  const periodOptions = getOtaPeriodOptions(agent);
  const [periodKey, setPeriodKey] = useState(periodOptions[0]?.value || "");
  const r = getOtaReport(agent, periodKey || undefined);
  const m = getOtaMonthlyOverview();

  function handleAgentChange(next) {
    setAgent(next);
    const nextPeriods = getOtaPeriodOptions(next);
    setPeriodKey(nextPeriods[0]?.value || "");
  }

  return (
    <>
      <ReportHeader
        title="Báo cáo Dịch vụ OTA"
        subtitle="Số lượng & Giá trị giao dịch vé máy bay — Tổng quan năm &amp; chi tiết theo đối tác"
      />

      {/* Annual monthly overview — all partners combined */}
      <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-strong)", display: "flex", alignItems: "center", gap: 8 }}>
        <PlaneIcon size={15} color={ACCENT} />
        Tổng quan theo tháng · Cả năm 2026 (tất cả đối tác)
      </div>

      <div className="grid-4">
        <TicketStatCard icon={ICONS.doc} iconBg={`color-mix(in srgb, ${ACCENT} 13%, transparent)`} iconColor={ACCENT} accent={ACCENT} label="Total Bookings" val={m.kpiCards[0].val} sub={m.kpiCards[0].sub} />
        <TicketStatCard icon={ICONS.check} iconBg="color-mix(in srgb, var(--green) 16%, transparent)" iconColor="var(--green)" accent="var(--green)" label="Successful Bookings" val={m.kpiCards[1].val} sub={m.kpiCards[1].sub} />
        <TicketStatCard icon={ICONS.cancel} iconBg="color-mix(in srgb, var(--red) 16%, transparent)" iconColor="var(--red)" accent="var(--red)" label="Cancelled Bookings" val={m.kpiCards[2].val} sub={m.kpiCards[2].sub} />
        <TicketStatCard icon={ICONS.wallet} iconBg="color-mix(in srgb, var(--amber) 16%, transparent)" iconColor="var(--amber)" accent="var(--amber)" label="Total Revenue" val={m.kpiCards[3].val} sub={m.kpiCards[3].sub} />
      </div>

      <section className="card" style={{ padding: "22px 24px" }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text-strong)", marginBottom: 4 }}>Booking Count</div>
        <div style={{ fontSize: 12, color: "var(--text-dim)", marginBottom: 6 }}>Số lượng đơn đặt theo tháng · Cả năm 2026</div>
        <SimpleLineChart labels={m.labels} values={m.monthlyBookings} color={ACCENT} />
      </section>

      <section className="card" style={{ padding: "22px 24px" }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text-strong)", marginBottom: 4 }}>Revenue Report</div>
        <div style={{ fontSize: 12, color: "var(--text-dim)", marginBottom: 6 }}>Doanh thu theo tháng (VND) · Cả năm 2026</div>
        <SimpleBarChart labels={m.labels} values={m.monthlyRevenue} color={ACCENT} formatValue={(v) => (v >= 1e6 ? vnLoc(v / 1e6, 0) + "tr" : vnLoc(v, 0))} />
      </section>

      <div style={{ fontSize: 12, color: "var(--text-faintest)" }}>
        Số liệu theo tháng được quy đổi tỷ lệ từ ảnh biểu đồ báo cáo để khớp đúng 4 số tổng đã xác nhận cả năm (Total/Successful/Cancelled Bookings, Total Revenue) — sẽ cập nhật số chính xác từng tháng khi có dữ liệu gốc.
      </div>

      <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-strong)", marginTop: 4 }}>Chi tiết theo đối tác</div>

      {/* Boarding-pass style hero */}
      <section
        style={{
          position: "relative",
          overflow: "hidden",
          borderRadius: 12,
          border: `1px solid color-mix(in srgb, ${ACCENT} 20%, transparent)`,
          background: "var(--card-bg)",
        }}
      >
        <div style={{ position: "absolute", top: -18, right: -10, opacity: 0.14, transform: "rotate(35deg)" }}>
          <PlaneIcon size={140} color={ACCENT} />
        </div>
        <div style={{ position: "relative" }} className="ota-hero-grid">
          <div style={{ padding: "22px 26px", display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div
                style={{
                  width: 46, height: 46, borderRadius: 12, background: `${ACCENT}`,
                  display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                  boxShadow: `0 8px 20px color-mix(in srgb, ${ACCENT} 27%, transparent)`,
                }}
              >
                <PlaneIcon size={22} color="#fff" />
              </div>
              <div>
                <div style={{ fontSize: 12, color: ACCENT, fontWeight: 700 }}>Đối tác OTA</div>
                <div style={{ fontSize: 19, fontWeight: 700, color: "var(--text-strong)", marginTop: 2 }}>{r.agent}</div>
                <div style={{ fontSize: 12, color: "var(--text-dim)", marginTop: 2 }}>Mã đối tác: {r.agentCode}</div>
              </div>
            </div>
          </div>

          {/* Dashed perforation divider */}
          <div
            style={{
              display: "flex", alignItems: "center", justifyContent: "center", flexWrap: "wrap", gap: 16, padding: "22px 26px", minWidth: 0,
              borderLeft: `1px dashed color-mix(in srgb, ${ACCENT} 33%, transparent)`,
            }}
            className="ota-filter-col"
          >
            <label style={{ display: "flex", flexDirection: "column", gap: 5, flex: 1, minWidth: 140 }}>
              <span style={{ fontSize: 11.5, fontWeight: 700, color: "var(--text-dim)", }}>Đối tác</span>
              <select value={agent} onChange={(e) => handleAgentChange(e.target.value)} style={selectStyle}>
                {agentOptions.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 5, flex: 1, minWidth: 140 }}>
              <span style={{ fontSize: 11.5, fontWeight: 700, color: "var(--text-dim)", }}>Kỳ báo cáo</span>
              <select value={periodKey} onChange={(e) => setPeriodKey(e.target.value)} style={selectStyle}>
                {periodOptions.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </section>

      <div className="grid-4">
        <TicketStatCard icon={ICONS.doc} iconBg={`color-mix(in srgb, ${ACCENT} 13%, transparent)`} iconColor={ACCENT} accent={ACCENT} label="Total Bookings" val={r.kpiCards[0].val} sub={r.kpiCards[0].sub} />
        <TicketStatCard icon={ICONS.check} iconBg="color-mix(in srgb, var(--green) 16%, transparent)" iconColor="var(--green)" accent="var(--green)" label="Successful Bookings" val={r.kpiCards[1].val} sub={r.kpiCards[1].sub} />
        <TicketStatCard icon={ICONS.cancel} iconBg="color-mix(in srgb, var(--red) 16%, transparent)" iconColor="var(--red)" accent="var(--red)" label="Cancelled Bookings" val={r.kpiCards[2].val} sub={r.kpiCards[2].sub} />
        <TicketStatCard icon={ICONS.wallet} iconBg="color-mix(in srgb, var(--amber) 16%, transparent)" iconColor="var(--amber)" accent="var(--amber)" label="Total Revenue" val={r.kpiCards[3].val} sub={r.kpiCards[3].sub} />
      </div>

      <section className="card" style={{ padding: "22px 24px" }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text-strong)", marginBottom: 4 }}>Booking Count</div>
        <div style={{ fontSize: 12, color: "var(--text-dim)", marginBottom: 6 }}>Số lượng đơn đặt theo ngày · {r.periodLabel}</div>
        <SimpleLineChart labels={r.labels} values={r.dailyBookings} color={ACCENT} />
      </section>

      <section className="card" style={{ padding: "22px 24px" }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text-strong)", marginBottom: 4 }}>Revenue Report</div>
        <div style={{ fontSize: 12, color: "var(--text-dim)", marginBottom: 6 }}>Doanh thu theo ngày (VND) · {r.periodLabel}</div>
        <SimpleBarChart labels={r.labels} values={r.dailyRevenue} color={ACCENT} formatValue={(v) => (v >= 1e6 ? vnLoc(v / 1e6, 0) + "tr" : vnLoc(v, 0))} />
      </section>

      <div style={{ fontSize: 12, color: "var(--text-faintest)" }}>
        Số liệu chi tiết theo ngày được quy đổi tỷ lệ từ báo cáo gốc để khớp đúng 4 số tổng đã xác nhận (Total/Successful/Cancelled Bookings, Total Revenue) — sẽ cập nhật số chính xác từng ngày khi có dữ liệu gốc.
      </div>
    </>
  );
}

const selectStyle = {
  background: "var(--surface-soft)",
  border: "1px solid var(--border)",
  borderRadius: 9,
  padding: "9px 10px",
  fontSize: 12.5,
  color: "var(--text-strong)",
  outline: "none",
  cursor: "pointer",
};
