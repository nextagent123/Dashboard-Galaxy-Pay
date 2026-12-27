import PageTitle from "./PageTitle";

export function PageHeader({ title, subtitle, right }) {
  return (
    <header className="page-header">
      <div className="page-header__text">
        <PageTitle>{title}</PageTitle>
        {subtitle && <div className="page-sub">{subtitle}</div>}
      </div>
      {right}
    </header>
  );
}

export const ReportHeader = PageHeader;

export function DateBadge({ children }) {
  return (
    <div className="date-badge">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <rect x="3" y="4.5" width="18" height="16" rx="2" />
        <path d="M3 9h18M8 2.5v4M16 2.5v4" />
      </svg>
      {children}
    </div>
  );
}
