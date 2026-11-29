// Compact KPI strip card used on OTA / Loa / Product / Personal-KPI pages.
export default function StatCard({ label, val, sub, deltaStr, deltaColor }) {
  return (
    <div
      style={{
        background: "var(--card-bg)",
        border: "1px solid var(--border)",
        boxShadow: "var(--shadow-md)",
        borderRadius: 14,
        padding: "18px 20px",
        minHeight: 108,
        display: "flex",
        flexDirection: "column",
        gap: 6,
        justifyContent: sub || deltaStr ? undefined : "center",
      }}
    >
      <div style={{ fontSize: 11, color: "var(--text-faint)", letterSpacing: 0.8, fontWeight: 700, textTransform: "uppercase" }}>{label}</div>
      <div className="mono" style={{ fontSize: 28, fontWeight: 800, color: "var(--text)", marginTop: 2, letterSpacing: -0.6 }}>{val}</div>
      {sub && <div style={{ fontSize: 11, color: "var(--text-dim)", marginTop: 2 }}>{sub}</div>}
      {deltaStr && <div style={{ fontSize: 11, color: deltaColor, fontWeight: 600, marginTop: 2 }}>{deltaStr}</div>}
    </div>
  );
}
