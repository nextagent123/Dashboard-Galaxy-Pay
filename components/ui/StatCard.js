// Ô chỉ số gọn dùng ở OTA / Loa / Sản phẩm / KPI cá nhân.
export default function StatCard({ label, val, sub, deltaStr, deltaColor }) {
  return (
    <div className="stat-card">
      <div className="kpi-card__label">{label}</div>
      <div className="stat-card__val mono">{val}</div>
      {sub && <div className="stat-card__sub">{sub}</div>}
      {deltaStr && <div className="stat-card__sub" style={{ color: deltaColor, fontWeight: 600 }}>{deltaStr}</div>}
    </div>
  );
}
