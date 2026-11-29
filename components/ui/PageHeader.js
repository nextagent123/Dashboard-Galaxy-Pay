export function Eyebrow({ children }) {
  return (
    <div style={{
      fontSize: 11, fontWeight: 700, letterSpacing: 1.6,
      color: "var(--accent)", textTransform: "uppercase",
      display: "flex", alignItems: "center", gap: 8,
    }}>
      <span style={{
        width: 16, height: 2, borderRadius: 1,
        background: "var(--accent-grad)",
        display: "inline-block",
      }}/>
      {children}
    </div>
  );
}

export function EyebrowWide({ children }) {
  return (
    <div style={{
      fontSize: 11, fontWeight: 700, letterSpacing: 1.6,
      color: "var(--accent)", textTransform: "uppercase",
      display: "flex", alignItems: "center", gap: 8,
    }}>
      <span style={{
        width: 16, height: 2, borderRadius: 1,
        background: "var(--accent-grad)",
        display: "inline-block",
      }}/>
      {children}
    </div>
  );
}

export function PageHeader({ eyebrow, title, subtitle, right }) {
  return (
    <header className="page-header" style={{
      display: "flex", alignItems: "flex-end", justifyContent: "space-between",
      gap: 20, flexWrap: "wrap",
      paddingTop: 6,
      paddingBottom: 2,
    }}>
      <div>
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 style={{
          margin: "8px 0 0", fontSize: 28, fontWeight: 750,
          letterSpacing: -0.6, lineHeight: 1.2, color: "var(--text)",
        }}>{title}</h1>
        {subtitle && (
          <div style={{ fontSize: 13.5, color: "var(--text-faint)", marginTop: 6, lineHeight: 1.55, maxWidth: 760 }}>
            {subtitle}
          </div>
        )}
      </div>
      {right}
    </header>
  );
}

export function ReportHeader({ eyebrow, title, subtitle, right }) {
  return (
    <header className="page-header" style={{
      display: "flex", alignItems: "flex-end", justifyContent: "space-between",
      gap: 20, flexWrap: "wrap",
      paddingTop: 6,
      paddingBottom: 2,
    }}>
      <div>
        <EyebrowWide>{eyebrow}</EyebrowWide>
        <h1 style={{
          fontSize: 30, margin: "8px 0 0",
          letterSpacing: -0.7, textWrap: "balance", lineHeight: 1.2,
          fontWeight: 750, color: "var(--text)",
        }}>{title}</h1>
        {subtitle && (
          <div style={{ fontSize: 13.5, color: "var(--text-faint)", marginTop: 6, lineHeight: 1.55, maxWidth: 760 }}>
            {subtitle}
          </div>
        )}
      </div>
      {right}
    </header>
  );
}

export function DateBadge({ children }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 8,
      padding: "8px 14px", minHeight: 38,
      background: "var(--card-bg)",
      border: "1px solid var(--border)",
      boxShadow: "var(--shadow-sm)",
      borderRadius: 10,
      fontSize: 12.5, fontWeight: 600,
      color: "var(--text-dim)",
      whiteSpace: "nowrap",
    }}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round">
        <rect x="3" y="4.5" width="18" height="16" rx="2" />
        <path d="M3 9h18M8 2.5v4M16 2.5v4" />
      </svg>
      {children}
    </div>
  );
}
