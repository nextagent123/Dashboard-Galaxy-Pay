"use client";

import { useState } from "react";
import { getPipelineGroups, PIPELINE_TABS } from "@/lib/metrics";
import { ReportHeader, DateBadge } from "@/components/ui/PageHeader";
import ErrorBoundary from "@/components/ErrorBoundary";
import PipelineLineChart from "@/components/charts/PipelineLineChart";
import WaterfallChart from "@/components/charts/WaterfallChart";

export default function PipelinePage() {
  const [filter, setFilter] = useState("all");
  const groups = getPipelineGroups(filter);
  const activeLabel = (PIPELINE_TABS.find((t) => t.id === filter) || {}).label || "Tất cả";

  return (
    <>
      <ReportHeader
        title={`Chiến lược Pipeline 2026 · ${activeLabel}`}
        subtitle="3 vùng chiến lược: GMV — Doanh thu — Lợi nhuận · Runrate & dự án trọng điểm theo trạng thái go-live"
        right={<DateBadge>Số liệu lũy kế đến 12/11/2026</DateBadge>}
      />

      <section style={{ display: "flex", alignItems: "center", gap: 12, background: "var(--card-bg-soft)", border: "1px solid var(--border)", borderRadius: 12, padding: 8, flexWrap: "wrap" }}>
        <div style={{ padding: "0 14px", display: "flex", alignItems: "center", gap: 8, fontSize: 12, fontWeight: 700, color: "var(--text-dim)", borderRight: "1px solid var(--border-soft)", marginRight: 4 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 4h16M4 12h16M4 20h10" /></svg>
          <span>Lọc theo chiến lược</span>
        </div>
        {PIPELINE_TABS.map((t) => {
          const active = filter === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setFilter(t.id)}
              style={{
                border: "none", fontSize: 12.5, fontWeight: 700, padding: "8px 16px", borderRadius: 9, transition: "all .2s",
                background: active ? `${t.color}` : "transparent",
                color: active ? "var(--card-bg)" : "var(--text-dim)",
              }}
            >
              {t.label}
            </button>
          );
        })}
      </section>

      {groups.map((g) => (
        <ErrorBoundary key={g.key}>
        <section
          style={{
            background: "var(--card-bg)",
            border: "1px solid var(--border)",
            borderRadius: 12,
            overflow: "hidden",
          }}
        >
          <div style={{ padding: "24px 26px 22px", display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 18, borderBottom: `1px solid ${g.zoneBorder}`, flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16, minWidth: 0, flex: 1 }}>
              <div
                style={{
                  width: 56, height: 56, borderRadius: 12, background: `${g.color}`,
                  display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, color: "#fff",
                  fontSize: 16, flexShrink: 0,
                }}
              >
                {g.short}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: g.color }}>{g.zoneTag}</div>
                <div style={{ fontSize: 22, fontWeight: 700, color: "var(--text-strong)", letterSpacing: -0.3, lineHeight: 1.2, marginTop: 4 }}>Chỉ tiêu {g.label}</div>
                <div style={{ fontSize: 12.5, color: "var(--text-dim)", marginTop: 5, lineHeight: 1.45, maxWidth: 620 }}>{g.zoneNarrative}</div>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "stretch", gap: 10, flexWrap: "wrap" }}>
              <div style={{ background: "var(--sunken)", border: "1px solid var(--border-soft)", borderRadius: 10, padding: "10px 14px", minWidth: 112 }}>
                <div style={{ fontSize: 11.5, color: "var(--text-dim)", }}>Thực đạt YTD</div>
                <div className="mono" style={{ fontSize: 18, fontWeight: 700, color: "var(--text-strong)", marginTop: 2 }}>{g.actYTDStr} <span style={{ fontSize: 12, color: "var(--text-dim)" }}>{g.unit}</span></div>
              </div>
              <div style={{ background: "var(--sunken)", border: "1px solid var(--border-soft)", borderRadius: 10, padding: "10px 14px", minWidth: 112 }}>
                <div style={{ fontSize: 11.5, color: "var(--text-dim)", }}>Runrate FY</div>
                <div className="mono" style={{ fontSize: 18, fontWeight: 700, color: g.color, marginTop: 2 }}>{g.runrateStr} <span style={{ fontSize: 12, color: "var(--text-dim)" }}>{g.unit}</span></div>
              </div>
              <div style={{ background: "var(--card-bg)", border: `1px solid ${g.zoneBorder}`, borderRadius: 10, padding: "10px 14px", minWidth: 112 }}>
                <div style={{ fontSize: 11.5, color: g.color, fontWeight: 700 }}>Tỷ lệ đạt (APP)</div>
                <div className="mono" style={{ fontSize: 22, fontWeight: 700, color: g.appColor, marginTop: 2 }}>{g.appStr}</div>
              </div>
            </div>
          </div>

          <div style={{ padding: "22px 24px", display: "flex", flexDirection: "column", gap: 18 }}>
            <div className="grid-pipeline-highlight" style={{ background: "var(--surface-hover)", border: "1px solid var(--border-soft)", borderRadius: 12, padding: "22px 24px", overflow: "visible" }}>
              <div style={{ width: "100%", alignSelf: "center" }}>
                <PipelineLineChart monthlyTargets={g.monthlyTargets} prevYear={g.prevYear} runrate={g.runrate} target={g.target} unit={g.unit} color={g.color} />
              </div>

              {g.featured.map((f, fi) => (
                <div key={fi} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, justifyContent: "flex-end" }}>
                  <div style={{ display: "flex", alignItems: "flex-end", gap: 18, height: 150, width: "100%", justifyContent: "center" }}>
                    <div
                      style={{
                        width: 56, height: f.barH,
                        background: fi === 0 ? `${g.barCol}` : `color-mix(in srgb, ${g.barCol} 45%, var(--card-bg))`,
                        borderRadius: "7px 7px 0 0",
                      }}
                    />
                    <div style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end", paddingBottom: 6, lineHeight: 1.35 }}>
                      <div style={{ fontSize: 12, color: "var(--text-dim)" }}>{f.kind}</div>
                      <div className="mono" style={{ fontSize: 17, fontWeight: 700, color: "var(--text-strong)", marginTop: 2 }}>{f.valStr}</div>
                    </div>
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-dim)", textAlign: "center", lineHeight: 1.45, padding: "0 4px", textWrap: "balance" }}>{f.title}</div>
                </div>
              ))}
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "12px 28px", padding: "2px 4px" }}>
              <div style={{ whiteSpace: "nowrap" }}><span style={{ fontSize: 12, color: "var(--text-dim)" }}>Thực đạt T1–T10:</span><span className="mono" style={{ fontWeight: 700, color: "var(--text-strong)" }}>{g.actYTDStr} {g.unit}</span></div>
              <div style={{ whiteSpace: "nowrap" }}><span style={{ fontSize: 12, color: "var(--text-dim)" }}>Runrate cả năm: </span><span className="mono" style={{ fontWeight: 700, color: g.color }}>{g.runrateStr} {g.unit}</span></div>
              <div style={{ whiteSpace: "nowrap" }}><span style={{ fontSize: 12, color: "var(--text-dim)" }}>{g.gapLabel}: </span><span className="mono" style={{ fontWeight: 700, color: g.appColor }}>{g.gapStr}</span></div>
              <div style={{ whiteSpace: "nowrap" }}><span style={{ fontSize: 12, color: "var(--text-dim)" }}>APP: </span><span className="mono" style={{ fontWeight: 700, color: g.appColor }}>{g.appStr}</span></div>
            </div>

            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text-strong)" }}>Dự án trọng điểm — {g.label}</div>
                <div style={{ fontSize: 12, color: "var(--text-dim)" }}>Tổng đóng góp: <span className="mono" style={{ color: "var(--text-strong)", fontWeight: 700 }}>{g.totProjStr} {g.unit}</span></div>
              </div>
              <div className="table-wrap" style={{ border: "1px solid var(--border-soft)", borderRadius: 11 }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5, minWidth: 760 }}>
                  <thead>
                    <tr style={{ background: "var(--surface-hover)" }}>
                      <th style={{ padding: "11px 14px", textAlign: "left", fontSize: 12, fontWeight: 700, color: "var(--text-dim)", width: 40 }}>#</th>
                      <th style={{ padding: "11px 14px", textAlign: "left", fontSize: 12, fontWeight: 700, color: "var(--text-dim)", }}>Dự án</th>
                      <th style={{ padding: "11px 14px", textAlign: "right", fontSize: 12, fontWeight: 700, color: "var(--text-dim)", }}>Doanh số mục tiêu</th>
                      <th style={{ padding: "11px 14px", textAlign: "center", fontSize: 12, fontWeight: 700, color: "var(--text-dim)", }}>Go-live dự kiến</th>
                      <th style={{ padding: "11px 14px", textAlign: "center", fontSize: 12, fontWeight: 700, color: "var(--text-dim)", }}>Trạng thái</th>
                      <th style={{ padding: "11px 14px", textAlign: "left", fontSize: 12, fontWeight: 700, color: "var(--text-dim)", }}>Ghi chú tiến độ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {g.projRows.map((p) => (
                      <tr key={p.idx}>
                        <td className="mono" style={{ padding: "12px 14px", borderTop: "1px solid var(--border-faint)", color: "var(--text-dim)" }}>{p.idx}</td>
                        <td style={{ padding: "12px 14px", borderTop: "1px solid var(--border-faint)", color: "var(--text-strong)", fontWeight: 600 }}>{p.name}</td>
                        <td className="mono" style={{ padding: "12px 14px", borderTop: "1px solid var(--border-faint)", textAlign: "right", color: "var(--text-strong)", fontWeight: 700 }}>{p.targetStr}</td>
                        <td className="mono" style={{ padding: "12px 14px", borderTop: "1px solid var(--border-faint)", textAlign: "center", color: "var(--text-dim)" }}>{p.goLive}</td>
                        <td style={{ padding: "12px 14px", borderTop: "1px solid var(--border-faint)", textAlign: "center" }}>
                          <span style={{ display: "inline-block", padding: "4px 10px", borderRadius: 12, fontSize: 12, fontWeight: 700, color: p.statusColor, background: p.statusBg, border: `1px solid ${p.statusColor}`, whiteSpace: "nowrap" }}>{p.status}</span>
                        </td>
                        <td style={{ padding: "12px 14px", borderTop: "1px solid var(--border-faint)", color: "var(--text-dim)", fontSize: 12, lineHeight: 1.45 }}>{p.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div style={{ background: "var(--surface-hover)", border: "1px solid var(--border-soft)", borderRadius: 12, padding: "22px 24px 18px" }}>
              <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 14, gap: 16, flexWrap: "wrap" }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text-strong)" }}>Biểu đồ Waterfall — Lấp GAP {g.label}</div>
                  <div style={{ fontSize: 12, color: "var(--text-dim)", marginTop: 3 }}>Từ Current Runrate cộng dồn đóng góp từng dự án đến Tổng dự kiến, đối chiếu Target 2026</div>
                </div>
                <div style={{ display: "flex", gap: 16, fontSize: 12, color: "var(--text-dim)", alignItems: "center", flexWrap: "wrap" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span style={{ width: 12, height: 10, background: "var(--text-faint)", borderRadius: 2 }} />Runrate</span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span style={{ width: 12, height: 10, background: "var(--green)", borderRadius: 2 }} />On Processing</span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span style={{ width: 12, height: 10, background: "var(--amber)", borderRadius: 2 }} />Risk</span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span style={{ width: 12, height: 10, background: "var(--red)", borderRadius: 2 }} />Miss Deadline</span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span style={{ width: 12, height: 2, background: "var(--red)" }} />Target</span>
                </div>
              </div>
              <div style={{ width: "100%" }}>
                <WaterfallChart runrate={g.runrate} target={g.target} projects={g.projects} unit={g.unit} barCol={g.barCol} />
              </div>
            </div>
          </div>
        </section>
        </ErrorBoundary>
      ))}
    </>
  );
}
