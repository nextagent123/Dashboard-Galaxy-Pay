export default function SectionCard({ title, subtitle, icon, right, children, style, dark = false }) {
  return (
    <section className="card" style={{ background: dark ? "var(--surface-hover)" : undefined, borderColor: dark ? "var(--border-soft)" : undefined, ...style }}>
      {(title || right) && (
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: title ? 20 : 0 }}>
          {title && (
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              {icon && <span style={{ fontSize: 18 }}>{icon}</span>}
              <div>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 500, letterSpacing: -0.2 }}>{title}</h2>
                {subtitle && <div style={{ fontSize: 13, color: "var(--text-dim)", marginTop: 3 }}>{subtitle}</div>}
              </div>
            </div>
          )}
          {right}
        </div>
      )}
      {children}
    </section>
  );
}
