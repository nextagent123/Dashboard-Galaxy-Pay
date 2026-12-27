// Tiêu đề đứng ngoài, nội dung nằm trong thẻ trắng bên dưới.
export default function SectionCard({ title, subtitle, icon, right, children, style, dark = false }) {
  return (
    <section className="sec">
      {(title || right) && (
        <div className="sec__head">
          {title && (
            <div className="sec__text">
              <h2>{icon && <span aria-hidden="true">{icon} </span>}{title}</h2>
              {subtitle && <p>{subtitle}</p>}
            </div>
          )}
          {right}
        </div>
      )}
      <div className="card" style={{ background: dark ? "var(--surface-hover)" : undefined, ...style }}>{children}</div>
    </section>
  );
}
