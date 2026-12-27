import StatIcon from "./StatIcon";

// Ô chỉ số gọn: hình tròn bên trái, nhãn và số bên phải.
export default function StatCard({ label, val, sub, deltaStr, deltaColor, icon }) {
  return (
    <div className="stat-card">
      <StatIcon label={label}>{icon}</StatIcon>
      <div className="stat-card__body">
        <div className="kpi-card__label">{label}</div>
        <div className={`stat-card__val mono${String(val).length > 12 ? " long" : ""}`}>{val}</div>
        {sub && <div className="stat-card__sub">{sub}</div>}
        {deltaStr && <div className="stat-card__sub" style={{ color: deltaColor, fontWeight: 500 }}>{deltaStr}</div>}
      </div>
    </div>
  );
}
