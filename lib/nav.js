// Sidebar nav definition — icon path data (rendered by <Icon/>) ported from
// the original ico(paths) helper.
export const NAV_SECTIONS = [
  {
    header: "Tổng quan",
    items: [
      { href: "/", label: "Trang chủ", icon: ["M3 10.5 12 3l9 7.5", "M5 9.5V21h14V9.5"] },
      // { href: "/home2", label: "Trang chủ 2", icon: [...] }, // Tạm ẩn
      { href: "/planning", label: "Planning KPI", icon: ["M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z", "M9 16l2 2 4-4"], adminOnly: true },
    ],
  },
  {
    header: "Kết quả KPI",
    items: [
      { href: "/company", label: "KPI Company", icon: ["M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16", "M16 8h2a2 2 0 0 1 2 2v11", "M8 7h2M8 11h2M8 15h2"] },
      { href: "/khoi", label: "KPI Khối", icon: ["M3 3v18h18", "M7 12v5M12 8v9M17 14v3"] },
      { href: "/kpi", label: "KPI Cá nhân", icon: ["M12 3 15 9l7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"] },
    ],
  },
  {
    header: "Quản lý kinh doanh",
    items: [
      { href: "/pnl", label: "Phân tích P&L", icon: ["M3 3v18h18", "M7 17V8M11 17V6M15 17v-4M19 17v-7"], adminOnly: true },
      { href: "/pipeline", label: "Báo cáo Sale Pipeline", icon: ["M3 5h18l-7 8v6l-4 2v-8L3 5Z"] },
      { href: "/pipeline-v2", label: "Sale Pipeline V2", icon: ["M3 5h18l-7 8v6l-4 2v-8L3 5Z"] },
      { href: "/kenh-ban", label: "Báo cáo Quản lý kênh bán", icon: ["M4 21V9l8-6 8 6v12", "M9 21v-6h6v6"] },
      { href: "/khcn", label: "Kênh bán KHCN", icon: ["M17 20a4 4 0 0 0-10 0", "M12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"] },
      { href: "/khdn", label: "Kênh bán KHDN", icon: ["M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16", "M16 8h2a2 2 0 0 1 2 2v11", "M8 7h2M8 11h2M8 15h2"] },
      { href: "/ctv", label: "Báo cáo Quản lý CTV", icon: ["M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2", "M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z", "M20 21v-2a4 4 0 0 0-3-3.87", "M15.5 3.13a4 4 0 0 1 0 7.75"] },
    ],
  },
  {
    header: "Kế hoạch 2027",
    items: [
      { href: "/kh2027", label: "Tổng quan 2027", icon: ["M3 3v18h18", "M7 15l4-4 3 3 5-6"] },
      { href: "/kh2027/nhom", label: "Kế hoạch theo nhóm", icon: ["M3 3h7v7H3z", "M14 3h7v7h-7z", "M3 14h7v7H3z", "M14 14h7v7h-7z"] },
      { href: "/kh2027/pipeline", label: "Pipeline go-live", icon: ["M3 12h4l3-8 4 16 3-8h4"] },
      { href: "/kh2027/dau-vao", label: "Sơ đồ luồng đầu vào", icon: ["M3 12h4l3-8 4 16 3-8h4"] },
      { href: "/kh2027/dau-vao/danh-muc", label: "Danh mục đầu vào", icon: ["M8 6h13M8 12h13M8 18h13", "M3 6h.01M3 12h.01M3 18h.01"] },
      { href: "/kh2027/dau-vao/tien-do", label: "Tiến độ go-live đầu vào", icon: ["M3 4h18v16H3z", "M3 10h18", "M8 2v4M16 2v4"] },
      { href: "/kh2027/phan-quyen", label: "Phân quyền & kế hoạch", icon: ["M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z", "M9 12l2 2 4-4"] },
    ],
  },
  {
    header: "Đầu vào và dự án",
    items: [
      { href: "/psp", label: "Tổng quan PSP", icon: ["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z", "M2 12h20", "M12 2a15 15 0 0 1 4 10 15 15 0 0 1-4 10 15 15 0 0 1-4-10A15 15 0 0 1 12 2z"] },
      { href: "/doi-tac", label: "Luồng đối tác & hợp đồng", icon: ["M16 3h5v5", "M21 3l-7 7", "M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"] },
      { href: "/vendor", label: "Vendor & Provider Inventory", icon: ["M12 2 2 7l10 5 10-5-10-5Z", "M2 17l10 5 10-5", "M2 12l10 5 10-5"] },
      { href: "/partner", label: "Dự án Partner Platform", icon: ["M16 3h5v5", "M21 3l-7 7", "M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5", "M12 12m-3 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0"] },
      { href: "/hello-vietnam", label: "IFC Hello Vietnam", icon: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z", "M3 12h18", "M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"] },
    ],
  },
  {
    header: "Sản phẩm và dịch vụ",
    items: [
      { href: "/sp", label: "Báo cáo sản phẩm", icon: ["M21 8 12 3 3 8l9 5 9-5Z", "M3 8v8l9 5 9-5V8"] },
      { href: "/ota", label: "Báo cáo Dịch vụ OTA", icon: ["M2 12h20", "M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"] },
      { href: "/bhxh", label: "Báo cáo Dịch vụ BHXH", icon: ["M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z"] },
      { href: "/gd", label: "Báo cáo DV Loa thanh toán", icon: ["M4 7h13l-3-3", "M20 17H7l3 3"] },
    ],
  },
  {
    header: "Thị trường",
    items: [
      { href: "/forex", label: "Báo cáo Thị trường ngoại hối", icon: ["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z", "M2 12h20", "M12 2c3 3.6 4 8 0 20M12 2c-3 3.6-4 8 0 20"] },
      { href: "/stock", label: "Báo cáo Thị trường chứng khoán", icon: ["M3 3v18h18", "M7 16l4-4 4 4 5-6"] },
    ],
  },
  {
    header: "Merchant onboarding",
    items: [
      { href: "/merchant-onboarding", label: "Merchant Onboarding", icon: ["M16 3h5v5", "M21 3l-7 7", "M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"], adminOnly: true },
    ],
  },
  {
    header: "Quản trị",
    items: [
      { href: "/quan-tri", label: "Quản lý tài khoản", icon: ["M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2", "M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z", "M12 14l2 2 4-4"] },
      { href: "/login-report", label: "Báo cáo đăng nhập", icon: ["M12 20V10", "M18 20V4", "M6 20v-4"], adminOnly: true },
    ],
  },
];

// Feature grid on the home page (id maps to href above).
export const FEATURES = [
  { href: "/", title: "Trang chủ", desc: "Tổng quan điều hành", iconBg: "color-mix(in srgb, var(--accent) 16%, transparent)", icon: ["M3 10.5 12 3l9 7.5", "M5 9.5V21h14V9.5"] },
  { href: "/planning", title: "Planning KPI", desc: "Kế hoạch kinh doanh 2026", iconBg: "color-mix(in srgb, var(--green) 14%, transparent)", icon: ["M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z", "M9 16l2 2 4-4"], adminOnly: true },
  { href: "/company", title: "KPI Company", desc: "Chỉ tiêu toàn công ty", iconBg: "color-mix(in srgb, var(--accent) 16%, transparent)", icon: ["M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16", "M16 8h2a2 2 0 0 1 2 2v11", "M8 7h2M8 11h2M8 15h2"] },
  { href: "/khoi", title: "KPI Khối", desc: "Chỉ tiêu theo khối", iconBg: "color-mix(in srgb, var(--green) 14%, transparent)", icon: ["M3 3v18h18", "M7 12v5M12 8v9M17 14v3"] },
  { href: "/gd", title: "Báo cáo DV Loa thanh toán", desc: "Chi tiết giao dịch", iconBg: "color-mix(in srgb, var(--accent) 16%, transparent)", icon: ["M4 7h13l-3-3", "M20 17H7l3 3"] },
  { href: "/kpi", title: "KPI Cá nhân", desc: "KPI Khối & cá nhân", iconBg: "color-mix(in srgb, var(--accent) 16%, transparent)", icon: ["M12 3 15 9l7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"] },
  { href: "/sp", title: "Báo cáo sản phẩm", desc: "Hiệu quả sản phẩm", iconBg: "color-mix(in srgb, var(--green) 14%, transparent)", icon: ["M21 8 12 3 3 8l9 5 9-5Z", "M3 8v8l9 5 9-5V8"] },
  { href: "/ota", title: "Dịch vụ OTA", desc: "Vé máy bay & du lịch", iconBg: "color-mix(in srgb, var(--amber) 14%, transparent)", icon: ["M2 12h20", "M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"] },
  { href: "/bhxh", title: "Dịch vụ BHXH", desc: "Bảo hiểm xã hội", iconBg: "color-mix(in srgb, var(--accent) 16%, transparent)", icon: ["M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z"] },
  { href: "/pnl", title: "Phân tích P&L", desc: "Lãi lỗ theo sản phẩm", iconBg: "color-mix(in srgb, var(--amber) 14%, transparent)", icon: ["M3 3v18h18", "M7 17V8M11 17V6M15 17v-4M19 17v-7"], adminOnly: true },
  { href: "/pipeline", title: "Sale Pipeline", desc: "Cơ hội & dự báo", iconBg: "color-mix(in srgb, var(--accent) 16%, transparent)", icon: ["M3 5h18l-7 8v6l-4 2v-8L3 5Z"] },
  { href: "/kenh-ban", title: "Quản lý Kênh bán", desc: "Đóng góp KHCN & KHDN", iconBg: "color-mix(in srgb, var(--accent) 16%, transparent)", icon: ["M4 21V9l8-6 8 6v12", "M9 21v-6h6v6"] },
  { href: "/ctv", title: "Quản lý CTV", desc: "Hiệu quả giới thiệu KH", iconBg: "color-mix(in srgb, var(--green) 14%, transparent)", icon: ["M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2", "M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z", "M20 21v-2a4 4 0 0 0-3-3.87", "M15.5 3.13a4 4 0 0 1 0 7.75"] },
  { href: "/forex", title: "Thị trường ngoại hối", desc: "Tỷ giá ngoại tệ realtime", iconBg: "color-mix(in srgb, var(--amber) 14%, transparent)", icon: ["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z", "M2 12h20", "M12 2c3 3.6 4 8 0 20M12 2c-3 3.6-4 8 0 20"] },
  { href: "/stock", title: "Thị trường chứng khoán", desc: "VN-Index & cổ phiếu", iconBg: "color-mix(in srgb, var(--accent) 16%, transparent)", icon: ["M3 3v18h18", "M7 16l4-4 4 4 5-6"] },
];
