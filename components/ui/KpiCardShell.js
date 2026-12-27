import StatIcon from "./StatIcon";

// Ô chỉ số dùng chung cho Trang chủ / KPI Company / KPI Khối.
export default function KpiCardShell({ label, icon, children }) {
  return (
    <div className="kpi-card">
      <div className="kpi-card__head">
        <StatIcon label={label}>{icon}</StatIcon>
        <span className="kpi-card__label">{label}</span>
      </div>
      {children}
    </div>
  );
}
