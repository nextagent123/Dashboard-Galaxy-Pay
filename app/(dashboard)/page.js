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
import GoalCurve from "@/components/charts/GoalCurve";
import BarTrendChart from "@/components/charts/BarTrendChart";

const PERIOD_OPTIONS = [
  { value: "month", label: "Tháng" },
  { value: "quarter", label: "Quý" },
  { value: "h1", label: "H1" },
  { value: "year", label: "Năm" },
];

function Legend({ n }) {
  return (
    <div className="chart-legend">
      <span><i style={{ background: "var(--data-soft)" }} />Thực đạt (T1–T{n})</span>
      <span><i style={{ background: "var(--accent)" }} />Tháng cao nhất</span>
      <span><i style={{ background: "var(--data-plan)" }} />Kế hoạch (T{n + 1}–T12)</span>
      <span>Đơn vị: tỷ VND</span>
    </div>
  );
}

export default function HomePage() {
  const { isAdmin, allowedRoutes } = useAuth();
  const [period, setPeriod] = useState("year");
  const [focus, setFocus] = useState(0);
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

      <section className="goal" aria-label="Kết quả ba chỉ tiêu chính">
        <div className="goal__list">
          {data.metrics.map((m, i) => {
            const t = data.targets[i];
            return (
              <button key={m.key} type="button" className="goal__item" aria-pressed={i === focus} onClick={() => setFocus(i)}>
                <span className="goal__top">
                  <b>{m.label}</b>
                  <span><span style={{ color: m.deltaColor, fontWeight: 500 }}>{m.deltaArrow} {m.delta}</span> so với kỳ trước</span>
                </span>
                <span className="goal__val mono">{m.value}<small>{m.unit}</small></span>
                <span className="home-meter" role="img" aria-label={`Lũy kế ${t.actual}, đạt ${t.yearPct} mục tiêu năm ${t.year}`}>
                  <span className="home-meter__fill" style={{ width: t.fill }} />
                  <span className="home-meter__mark" style={{ left: t.h1mark }} />
                </span>
                <span className="goal__cap">
                  <span><b>{t.yearPct}</b> của {t.year} cả năm</span>
                  <span>H1 đạt <b style={{ color: t.h1Color }}>{t.h1pct}</b> của {t.h1}</span>
                </span>
                {period !== "year" && (
                  <span className="goal__cap" style={{ marginTop: 2 }}>
                    <span>{m.compLabel} <b>{m.h1pct}</b></span>
                    <span>Lũy kế <b>{t.actual}</b></span>
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="goal__chart">
          <h2>{data.metrics[focus].label} trên đường về đích</h2>
          <p>Lũy kế từng tháng, đường chấm là kế hoạch</p>
          <GoalCurve actual={data.curves[focus].actual} plan={data.curves[focus].plan} />
        </div>
      </section>

      <section className="home-pace">
        <div className="home-pace__lead">
          <span className="mono home-pace__num">{data.paceAvg}</span>
          <div>
            <h2>{data.paceAhead ? "Đang đúng hoặc vượt tiến độ" : "Đang chậm hơn tiến độ"}</h2>
            <p>Lũy kế T1–T{data.monthsN} so với kế hoạch cùng kỳ, bình quân GMV, doanh thu và lợi nhuận</p>
          </div>
        </div>
        <dl className="home-pace__facts">
          <div><dt>Chỉ số đạt kế hoạch</dt><dd className="mono">{data.paceOnTrack}</dd></div>
          <div><dt>Biên lợi nhuận gộp</dt><dd className="mono">{data.marginPct}</dd></div>
          <div><dt>Cần chú ý</dt><dd>{data.attentionLabel}</dd></div>
        </dl>
        <Link href="/khoi" className="btn-quiet">Xem KPI Khối</Link>
      </section>

      <SectionCard
        title="Xu hướng GMV theo tháng 2026"
                right={
          <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
            <span className="mono" style={{ fontSize: 22, fontWeight: 600 }}>{data.trendTotal}</span>
            <span style={{ fontSize: 12, color: "var(--text-dim)" }}>lũy kế T1–T{data.monthsN}</span>
          </div>
        }
      >
        <Legend n={data.monthsN} />
        <BarTrendChart data={data.trend} />
      </SectionCard>

      <section className="grid-2">
        <SectionCard
          title="Xu hướng Doanh thu theo tháng 2026"
          right={
            <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
              <span className="mono" style={{ fontSize: 20, fontWeight: 600 }}>{data.trendTotalDT}</span>
              <span style={{ fontSize: 12, color: "var(--text-dim)" }}>lũy kế T1–T{data.monthsN}</span>
            </div>
          }
        >
          <Legend n={data.monthsN} />
          <BarTrendChart data={data.trendDT} heightPx={180} gap="6px" maxBarWidth={34} valueFontSize={11} labelFontSize={11.5} />
        </SectionCard>

        <SectionCard
          title="Xu hướng Lợi nhuận theo tháng 2026"
          right={
            <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
              <span className="mono" style={{ fontSize: 20, fontWeight: 600 }}>{data.trendTotalLN}</span>
              <span style={{ fontSize: 12, color: "var(--text-dim)" }}>lũy kế T1–T{data.monthsN}</span>
            </div>
          }
        >
          <Legend n={data.monthsN} />
          <BarTrendChart data={data.trendLN} heightPx={180} gap="6px" maxBarWidth={34} valueFontSize={11} labelFontSize={11.5} />
        </SectionCard>
      </section>

      <section>
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>Mở nhanh báo cáo</h2>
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
