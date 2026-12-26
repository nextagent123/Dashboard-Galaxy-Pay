// Ô chỉ số dùng chung cho Trang chủ / KPI Company / KPI Khối. Khi đứng cạnh nhau
// trong một lưới, các ô được CSS nối thành một dải liền (xem .kpi-card).
export default function KpiCardShell({ label, icon, children }) {
  return (
    <div className="kpi-card">
      <div className="kpi-card__head">
        <span className="kpi-card__icon">{icon}</span>
        <span className="kpi-card__label">{label}</span>
      </div>
      {children}
    </div>
  );
}
