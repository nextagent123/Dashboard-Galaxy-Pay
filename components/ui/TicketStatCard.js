import Icon from "./Icon";

// Ô chỉ số của báo cáo dịch vụ OTA.
export default function TicketStatCard({ icon, label, val, sub }) {
  return (
    <div className="stat-card">
      <div className="kpi-card__head">
        <span className="kpi-card__icon"><Icon paths={icon} size={16} /></span>
        <span className="kpi-card__label">{label}</span>
      </div>
      <div className="stat-card__val mono">{val}</div>
      {sub && <div className="stat-card__sub">{sub}</div>}
    </div>
  );
}
