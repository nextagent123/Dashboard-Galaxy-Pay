// Ô chỉ số của báo cáo Loa thanh toán.
export default function LoaStatCard({ icon, label, val, sub }) {
  return (
    <div className="stat-card">
      <div className="kpi-card__head">
        <span className="kpi-card__icon">{icon}</span>
        <span className="kpi-card__label">{label}</span>
      </div>
      <div className="stat-card__val mono">{val}</div>
      {sub && <div className="stat-card__sub">{sub}</div>}
    </div>
  );
}
