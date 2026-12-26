import { ReportHeader } from "./ui/PageHeader";
import Icon from "./ui/Icon";

export default function ComingSoon({ title, subtitle, icon }) {
  return (
    <>
      <ReportHeader title={title} subtitle={subtitle} />
      <section
        style={{
          flex: 1,
          minHeight: 360,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 18,
          textAlign: "center",
          background: "var(--surface-hover)",
          border: "1px dashed color-mix(in srgb, var(--text) 12%, transparent)",
          borderRadius: 12,
          padding: 48,
        }}
      >
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: 12,
            background: "color-mix(in srgb, var(--accent) 14%, transparent)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--accent)",
          }}
        >
          <Icon paths={icon} size={30} strokeWidth={1.6} />
        </div>
        <div>
          <div style={{ fontSize: 18, fontWeight: 700, color: "var(--text-strong)" }}>Phân hệ đang được xây dựng</div>
          <div style={{ fontSize: 13.5, color: "var(--text-dim)", marginTop: 8, maxWidth: 420, lineHeight: 1.6 }}>
            Nội dung báo cáo này chưa được thiết kế. Khi có số liệu và yêu cầu cụ thể, phân hệ sẽ được bổ sung vào đây.
          </div>
        </div>
      </section>
    </>
  );
}
