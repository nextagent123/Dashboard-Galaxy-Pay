"use client";

import { useState } from "react";
import Link from "next/link";
import { getHome } from "@/lib/metrics";
import { FEATURES } from "@/lib/nav";
import Icon from "@/components/ui/Icon";
import SegmentedTabs from "@/components/ui/SegmentedTabs";
import SectionCard from "@/components/ui/SectionCard";
import { PageHeader, DateBadge } from "@/components/ui/PageHeader";
import { useAuth } from "@/components/AuthProvider";
import BarTrendChart from "@/components/charts/BarTrendChart";

const PERIOD_OPTIONS = [
  { value: "month", label: "Tháng" },
  { value: "quarter", label: "Quý" },
  { value: "h1", label: "H1" },
  { value: "year", label: "Năm" },
];

export default function HomePage() {
  const { isAdmin, allowedRoutes } = useAuth();
  const [period, setPeriod] = useState("year");
  const data = getHome(period);
  return (
    <>

      <PageHeader
        title="Tổng quan hoạt động kinh doanh"
        subtitle={data.periodRange}
        right={
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <SegmentedTabs options={PERIOD_OPTIONS} value={period} onChange={setPeriod} />
            <DateBadge>Số liệu đến 12/11/2026</DateBadge>
          </div>
        }
      />

      <section className="home-board" aria-label="Kết quả ba chỉ tiêu chính">
        {data.metrics.map((m) => {
          const t = data.targets.find((x) => x.name === m.label) || data.targets[data.metrics.indexOf(m)];
          return (
            <article key={m.key} className="home-goal">
              <h2 className="home-goal__name">{m.label}</h2>
              <div className="home-goal__val">
                <span className="mono">{m.value}</span>
                <small>{m.unit}</small>
              </div>
              <div className="home-goal__delta">
                <b style={{ color: m.deltaColor }}>{m.deltaArrow} {m.delta}</b> so với kỳ trước
              </div>
              <dl className="home-goal__facts">
                <div>
                  <dt>{m.compLabel}</dt>
                  <dd className="mono" style={{ color: m.h1Color }}>{m.h1pct}</dd>
                </div>
                <div>
                  <dt>Đạt mục tiêu H1 ({t.h1})</dt>
                  <dd className="mono" style={{ color: t.h1Color }}>{t.h1pct}</dd>
                </div>
              </dl>
              <div className="home-meter" role="img" aria-label={`Lũy kế ${t.actual}, đạt ${t.yearPct} mục tiêu năm ${t.year}`}>
                <span className="home-meter__fill" style={{ width: t.fill }} />
                <span className="home-meter__mark" style={{ left: t.h1mark }} />
              </div>
              <div className="home-meter__cap">
                <span>Lũy kế <b className="mono">{t.actual}</b></span>
                <span><b className="mono">{t.yearPct}</b> của {t.year} cả năm</span>
              </div>
            </article>
          );
        })}
      </section>

      <section className="home-pace">
        <div className="home-pace__lead">
          <span className="mono home-pace__num" style={{ color: data.paceAhead ? "var(--green)" : "var(--amber)" }}>{data.paceAvg}</span>
          <div>
            <h2>{data.paceAhead ? "Đang đúng hoặc vượt tiến độ" : "Đang chậm hơn tiến độ"}</h2>
            <p>Lũy kế T1–T{data.monthsN} so với kế hoạch cùng kỳ, bình quân GMV, doanh thu và lợi nhuận</p>
          </div>
        </div>
        <dl className="home-pace__facts">
          <div><dt>Chỉ số đạt kế hoạch cùng kỳ</dt><dd className="mono">{data.paceOnTrack}</dd></div>
          <div><dt>Biên lợi nhuận gộp</dt><dd className="mono">{data.marginPct}</dd></div>
          <div><dt>Cần chú ý</dt><dd style={{ color: "var(--red)" }}>{data.attentionLabel}</dd></div>
        </dl>
        <Link href="/khoi" className="btn-quiet">Xem KPI Khối</Link>
      </section>

      <SectionCard
        title="Xu hướng GMV theo tháng 2026"
        subtitle={null}
        right={
          <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
            <span className="mono" style={{ fontSize: 22, fontWeight: 700 }}>{data.trendTotal}</span>
            <span style={{ fontSize: 12, color: "var(--text-dim)" }}>lũy kế T1–T{data.monthsN}</span>
          </div>
        }
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 12, color: "var(--text-dim)", marginTop: 6, marginBottom: -8 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 10, height: 10, borderRadius: 3, background: "var(--accent)" }} />Thực đạt (T1–T{data.monthsN})
          </span>
          <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 10, height: 10, borderRadius: 3, background: "repeating-linear-gradient(135deg,var(--text-faintest),var(--text-faintest) 3px,transparent 3px,transparent 6px)" }} />Kế hoạch (T{data.monthsN + 1}–T12)
          </span>
          <span style={{ color: "var(--text-faint)" }}>Đơn vị: tỷ VND</span>
        </div>
        <BarTrendChart data={data.trend} />
      </SectionCard>

      <section className="grid-2">
        <SectionCard
          title="Xu hướng Doanh thu theo tháng 2026"
          right={
            <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
              <span className="mono" style={{ fontSize: 20, fontWeight: 700 }}>{data.trendTotalDT}</span>
              <span style={{ fontSize: 12, color: "var(--text-dim)" }}>lũy kế T1–T{data.monthsN}</span>
            </div>
          }
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 12, color: "var(--text-dim)", marginTop: 6, marginBottom: -6 }}>
            <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: "var(--green)" }} />Thực đạt (T1–T{data.monthsN})
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: "repeating-linear-gradient(135deg,var(--text-faintest),var(--text-faintest) 3px,transparent 3px,transparent 6px)" }} />Kế hoạch (T{data.monthsN + 1}–T12)
            </span>
          </div>
          <BarTrendChart data={data.trendDT} heightPx={180} gap="6px" maxBarWidth={34} valueFontSize={11} labelFontSize={11.5} />
        </SectionCard>

        <SectionCard
          title="Xu hướng Lợi nhuận theo tháng 2026"
          right={
            <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
              <span className="mono" style={{ fontSize: 20, fontWeight: 700 }}>{data.trendTotalLN}</span>
              <span style={{ fontSize: 12, color: "var(--text-dim)" }}>lũy kế T1–T{data.monthsN}</span>
            </div>
          }
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 12, color: "var(--text-dim)", marginTop: 6, marginBottom: -6 }}>
            <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: "var(--amber)" }} />Thực đạt (T1–T{data.monthsN})
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: "repeating-linear-gradient(135deg,var(--text-faintest),var(--text-faintest) 3px,transparent 3px,transparent 6px)" }} />Kế hoạch (T{data.monthsN + 1}–T12)
            </span>
          </div>
          <BarTrendChart data={data.trendLN} heightPx={180} gap="6px" maxBarWidth={34} valueFontSize={11} labelFontSize={11.5} />
        </SectionCard>
      </section>

      <section>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Mở nhanh báo cáo</h2>
        <div className="home-links">
          {FEATURES.filter((f) => {
            if (f.href === "/") return false;
            if (f.adminOnly && !isAdmin) return false;
            if (allowedRoutes && !allowedRoutes.includes(f.href)) return false;
            return true;
          }).map((f) => (
            <Link key={f.href} href={f.href} className="home-link">
              <Icon paths={f.icon} size={18} />
              <span>
                <b>{f.title}</b>
                <small>{f.desc}</small>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
