"use client";

import Icon from "@/components/ui/Icon";
import { ReportHeader } from "@/components/ui/PageHeader";

const ACCENT = "var(--cyan)";

const PARTNERS = [
  { name: "Galaxy Pay", color: "var(--accent)" },
  { name: "HDBank", color: "var(--green)" },
  { name: "VietinBank", color: "var(--accent)" },
  { name: "Vietcombank", color: "#0F766E" },
];

const PROVIDERS = [
  {
    title: "Thẻ / Tài khoản thanh toán",
    badge: "Trực tiếp",
    badgeType: "direct",
    headGrad: "var(--surface-soft)",
    content: (
      <>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {["Cybersource", "Mastercard", "Adyen"].map((n) => (
            <Chip key={n} large>{n}</Chip>
          ))}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 8 }}>
          {["Visa", "Mastercard", "Amex", "JCB", "UnionPay"].map((n) => (
            <Chip key={n}>{n}</Chip>
          ))}
        </div>
        <GroupLabel>Nội địa</GroupLabel>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
          <Chip>NAPAS</Chip>
        </div>
        <div style={{ fontSize: 11.5, color: "var(--text-dim)", marginTop: 4 }}>
          Thẻ/Tài khoản TT Nội địa và Quốc tế
        </div>
        <GroupLabel>Big Tech Payment</GroupLabel>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
          {["G Pay", "Samsung Pay", "Apple Pay"].map((n) => (
            <Chip key={n}>{n}</Chip>
          ))}
        </div>
      </>
    ),
  },
  {
    title: "Ví điện tử & QR",
    badge: "Trực tiếp",
    badgeType: "direct",
    headGrad: "var(--surface-soft)",
    content: (
      <>
        <div style={{ textAlign: "center", padding: "6px 0" }}>
          <div style={{ fontSize: 20, fontWeight: 600, color: "var(--accent)" }}>SkyPay</div>
          <div style={{ fontSize: 11.5, color: "var(--text-dim)" }}>Ví điện tử tích hợp</div>
        </div>
        <GroupLabel>Đổi SkyPoint</GroupLabel>
        <div style={{ display: "flex", justifyContent: "center" }}>
          <Chip style={{ borderColor: "var(--amber)", color: "var(--amber)" }}>SkyPoint</Chip>
        </div>
        <GroupLabel>Ví điện tử khác</GroupLabel>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
          {["MoMo", "ZaloPay", "VNPay", "Viettel Money"].map((n) => (
            <Chip key={n}>{n}</Chip>
          ))}
        </div>
        <GroupLabel>Mã QR</GroupLabel>
        <div style={{ display: "flex" }}>
          <Chip style={{ flex: 1, textAlign: "center", justifyContent: "center" }}>VietQR Code</Chip>
        </div>
      </>
    ),
  },
  {
    title: "Đa tiền tệ quốc tế",
    badge: "Mở rộng",
    badgeType: "new",
    headGrad: "var(--surface-soft)",
    content: (
      <>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {["Cybersource", "Mastercard"].map((n) => (
            <Chip key={n} large>{n}</Chip>
          ))}
        </div>
        <div style={{ fontSize: 11.5, color: "var(--text-dim)", marginTop: 4 }}>
          Payment Gateway Services
        </div>
        <GroupLabel>Tiền tệ hỗ trợ</GroupLabel>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
          {["RM", "¥", "$", "$", "₹", "¥", "$", "NT$", "₩", "S$", "฿", "Rp"].map((c, i) => (
            <CurrencyDot key={i}>{c}</CurrencyDot>
          ))}
        </div>
        <div style={{ fontSize: 11.5, color: "var(--text-dim)", marginTop: 4 }}>
          12+ tiền tệ · 13+ thị trường
        </div>
      </>
    ),
  },
  {
    title: "Alternative Payment",
    badge: "Mở rộng",
    badgeType: "new",
    headGrad: "var(--surface-soft)",
    content: (
      <>
        {[
          { flag: "🇨🇳", name: "Alipay+", detail: "CNY · Alipay Hub" },
          { flag: "🇦🇺", name: "PayID / POLi", detail: "AUD · Azupay" },
          { flag: "🇰🇷", name: "Smartro", detail: "KRW · KakaoPay" },
          { flag: "🇮🇳", name: "PayU", detail: "INR · UPI" },
          { flag: "🇹🇭", name: "2C2P", detail: "THB · JPY" },
          { flag: "🇮🇩", name: "DOKU", detail: "IDR · QRIS" },
          { flag: "🇪🇺", name: "Adyen Hub", detail: "EUR · iDEAL" },
        ].map((a) => (
          <div key={a.name} style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 0" }}>
            <span style={{ fontSize: 16, width: 24, textAlign: "center", flexShrink: 0 }}>{a.flag}</span>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{a.name}</div>
              <div className="mono" style={{ fontSize: 11.5, color: "var(--text-dim)" }}>{a.detail}</div>
            </div>
          </div>
        ))}
      </>
    ),
  },
];

const MARKETS = [
  { flag: "🇻🇳", name: "Việt Nam", psp: "VND · NAPAS · MoMo · ZaloPay", methods: ["Thẻ", "VietQR", "CK", "Ví"], live: true },
  { flag: "🌐", name: "Thẻ quốc tế", psp: "Cybs · MPGS · Adyen", methods: ["Visa", "MC", "JCB", "Amex", "UnionPay"], live: true },
  { flag: "🇰🇷", name: "Hàn Quốc", psp: "KRW · Smartro", methods: ["KakaoPay", "TossPay", "NaverPay"] },
  { flag: "🇯🇵", name: "Nhật Bản", psp: "JPY · 2C2P", methods: ["PayPay", "Konbini"] },
  { flag: "🇨🇳", name: "Trung Quốc", psp: "CNY · Alipay Hub", methods: ["Alipay", "WeChat Pay"] },
  { flag: "🇮🇳", name: "Ấn Độ", psp: "INR · PayU", methods: ["UPI", "PhonePe", "LazyPay"] },
  { flag: "🇮🇩", name: "Indonesia", psp: "IDR · DOKU", methods: ["QRIS", "OVO", "BRI Ceria"] },
  { flag: "🇦🇺", name: "Úc · NZ", psp: "AUD · Azupay · POLi", methods: ["PayID", "Afterpay", "Zip"] },
  { flag: "🇪🇺", name: "Châu Âu", psp: "EUR · Adyen Hub", methods: ["iDEAL", "Klarna", "Trustly"] },
];

const STATS = [
  { val: "10+", label: "PSP quốc tế" },
  { val: "13+", label: "Thị trường" },
  { val: "40+", label: "Phương thức TT" },
  { val: "3", label: "Ngân hàng QT (VN)" },
];

function Chip({ children, large, style }) {
  return (
    <span
      style={{
        padding: large ? "8px 12px" : "6px 10px",
        borderRadius: 12,
        border: "1px solid var(--border)",
        background: "var(--surface-soft)",
        fontSize: large ? 13 : 12,
        fontWeight: 500,
        whiteSpace: "nowrap",
        display: "inline-flex",
        alignItems: "center",
        ...style,
      }}
    >
      {children}
    </span>
  );
}

function GroupLabel({ children }) {
  return (
    <div
      style={{
        fontSize: 11.5,
        fontWeight: 500,
        color: "var(--accent)",
        display: "flex",
        alignItems: "center",
        gap: 6,
        marginTop: 10,
        marginBottom: 2,
      }}
    >
      <span style={{ width: 14, height: 1, background: "var(--border)" }} />
      {children}
    </div>
  );
}

function CurrencyDot({ children }) {
  return (
    <span
      style={{
        width: 30,
        height: 30,
        borderRadius: "50%",
        border: "1px solid var(--border)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 12,
        fontWeight: 500,
        color: "var(--text-dim)",
        background: "var(--surface-hover)",
      }}
    >
      {children}
    </span>
  );
}

const badgeStyles = {
  direct: { background: "rgba(13,148,136,0.2)", color: "var(--cyan)" },
  new: { background: "color-mix(in srgb, var(--cyan) 20%, transparent)", color: "var(--cyan)" },
};

export default function PspPage() {
  return (
    <>
      <ReportHeader
        title="Nền tảng điều phối thanh toán"
        subtitle="Payment Orchestration Platform — Quy hoạch đầu vào PSP"
      />

      {/* Flow diagram */}
      <section className="card" style={{ padding: "28px 32px 24px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 0, marginBottom: 24, flexWrap: "wrap" }}>
          <FlowNode icon={<Icon paths={["M4 9l1.5-5h13L20 9", "M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0A2.7 2.7 0 0 0 20 9", "M5 12v8h14v-8", "M10 20v-5h4v5"]} size={24} />} label="Merchant" />
          <FlowArrow />
          <FlowNode
            icon={
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.8" strokeLinecap="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="2" y1="12" x2="22" y2="12" />
                <path d="M12 2a15 15 0 0 1 4 10 15 15 0 0 1-4 10 15 15 0 0 1-4-10A15 15 0 0 1 12 2z" />
              </svg>
            }
            label="Payment Orchestration"
            platform
          />
          <FlowArrow />
          <FlowNode icon={<Icon paths={["M4 5h16v11H4z", "M2 20h20"]} size={24} />} label="Web" />
          <FlowNode icon={<Icon paths={["M7 2h10v20H7z", "M11 18h2"]} size={24} />} label="Mobile" />
          <FlowNode icon={<Icon paths={["M3 5h18v14H3z", "M3 10h18", "M7 15h3"]} size={24} />} label="POS / SDK" />
        </div>

        {/* Partners */}
        <div style={{ display: "flex", justifyContent: "center", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
          {PARTNERS.map((p) => (
            <span
              key={p.name}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "5px 12px",
                borderRadius: 8,
                border: "1px solid var(--border)",
                background: "var(--surface-hover)",
                fontSize: 12,
                fontWeight: 500,
              }}
            >
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: p.color }} />
              {p.name}
            </span>
          ))}
        </div>

        {/* Axis */}
        <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 8px", margin: "12px 0 20px", height: 32 }}>
          <span style={{ fontSize: 16, fontWeight: 600, color: "var(--red)", position: "relative", zIndex: 1 }}>Việt Nam</span>
          <div style={{ position: "absolute", left: 70, right: 70, top: "50%", height: 0, borderTop: "2px dashed var(--border)" }} />
          <span style={{ fontSize: 16, fontWeight: 600, color: "var(--accent)", position: "relative", zIndex: 1 }}>Quốc tế</span>
        </div>

        {/* Provider grid */}
        <div className="psp-grid">
          {PROVIDERS.map((p) => (
            <div key={p.title} className="psp-card">
              <div
                style={{
                  padding: "14px 16px 12px",
                  borderBottom: "1px solid var(--border)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  background: p.headGrad,
                }}
              >
                <span style={{ fontSize: 12.5, fontWeight: 600 }}>{p.title}</span>
                <span
                  style={{
                    fontSize: 11.5,
                    fontWeight: 500,
                    padding: "3px 9px",
                    borderRadius: 999,
                    ...badgeStyles[p.badgeType],
                  }}
                >
                  {p.badge}
                </span>
              </div>
              <div style={{ padding: "14px 16px", display: "flex", flexDirection: "column", gap: 4, flex: 1 }}>
                {p.content}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Global coverage */}
      <section className="card" style={{ padding: "24px 28px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 12 }}>
          <h2 style={{ fontSize: 18, fontWeight: 600, display: "flex", alignItems: "center", gap: 8 }}>
            Phạm vi toàn cầu
            <span style={{ fontSize: 11.5, fontWeight: 500, padding: "3px 9px", borderRadius: 999, background: "color-mix(in srgb, var(--green) 15%, transparent)", color: "var(--green)" }}>Tương lai</span>
          </h2>
          <div style={{ display: "flex", gap: 12 }}>
            <LegendItem color="var(--green)" label="Đang chạy" />
            <LegendItem color="var(--cyan)" label="Mở rộng" />
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 10 }}>
          {MARKETS.map((m) => (
            <div
              key={m.name}
              style={{
                padding: 14,
                borderRadius: 14,
                border: "1px solid var(--border)",
                background: "var(--surface-hover)",
                display: "flex",
                flexDirection: "column",
                gap: 5,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 13, fontWeight: 600 }}>{m.flag} {m.name}</span>
                {m.live && (
                  <span style={{ fontSize: 11, fontWeight: 500, padding: "2px 7px", borderRadius: 999, background: "color-mix(in srgb, var(--green) 15%, transparent)", color: "var(--green)" }}>
                    Đang chạy
                  </span>
                )}
              </div>
              <div className="mono" style={{ fontSize: 11.5, color: "var(--text-dim)" }}>{m.psp}</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 3 }}>
                {m.methods.map((mt) => (
                  <span key={mt} style={{ fontSize: 11, fontWeight: 500, padding: "2px 6px", borderRadius: 4, background: "color-mix(in srgb, var(--accent) 15%, transparent)", color: "var(--accent)" }}>
                    {mt}
                  </span>
                ))}
              </div>
            </div>
          ))}
          <div
            style={{
              padding: 14,
              borderRadius: 14,
              border: "1px dashed color-mix(in srgb, var(--accent) 40%, transparent)",
              background: "color-mix(in srgb, var(--accent) 4%, transparent)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              textAlign: "center",
              gap: 4,
            }}
          >
            <div style={{ fontSize: 11.5, fontWeight: 600, color: "var(--accent)" }}>Có thể mở rộng</div>
            <div style={{ fontSize: 12, color: "var(--text-dim)" }}>PSP mới cắm vào cùng lớp điều phối</div>
          </div>
        </div>

        {/* Stats bar */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 12,
            marginTop: 20,
            paddingTop: 20,
            borderTop: "1px solid var(--border)",
          }}
        >
          {STATS.map((s) => (
            <div key={s.label}>
              <div style={{ fontSize: 28, fontWeight: 600, letterSpacing: "-0.03em", lineHeight: 1, color: "var(--text)" }}>
                {s.val}
              </div>
              <div style={{ fontSize: 12, color: "var(--text-dim)", marginTop: 5, fontWeight: 500 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      <div className="mono" style={{ fontSize: 12, color: "var(--text-faint)" }}>
        Galaxy Pay · ©2025 — Bảo mật — Galaxy Pay Confidential
      </div>
    </>
  );
}

function FlowNode({ icon, label, platform }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, minWidth: 80 }}>
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: 20,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 24,
          ...(platform
            ? {
                background: "var(--accent-grad)",
                color: "white",
                border: "none",
              }
            : {
                background: "var(--surface-soft)",
                color: "var(--text-dim)",
                border: "1px solid var(--border)",
              }),
        }}
      >
        {icon}
      </div>
      <span style={{ fontSize: 12, fontWeight: 500, color: platform ? "var(--accent)" : "var(--text-dim)", textAlign: "center", maxWidth: 90 }}>
        {label}
      </span>
    </div>
  );
}

function FlowArrow() {
  return (
    <div style={{ display: "flex", alignItems: "center", padding: "0 6px", flexShrink: 0 }}>
      <div style={{ width: 40, height: 0, borderTop: "2px dashed var(--border)" }} />
      <div style={{ width: 0, height: 0, borderTop: "6px solid transparent", borderBottom: "6px solid transparent", borderLeft: "8px solid var(--accent)" }} />
    </div>
  );
}

function LegendItem({ color, label }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12, fontWeight: 500, color: "var(--text-dim)" }}>
      <span style={{ width: 7, height: 7, borderRadius: "50%", background: color }} />
      {label}
    </div>
  );
}
