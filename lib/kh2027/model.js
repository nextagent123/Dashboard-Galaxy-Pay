// Danh mục cố định của module "Kế hoạch 2027 · Pipeline go-live":
// 6 nhóm dự án, giai đoạn pipeline, vai trò, chỉ số vận hành/báo trước.
// Dùng chung cho client và API route.

export const YEAR = 2027;
export const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
export const METRICS = ["GMV", "DT", "LN"];
export const METRIC_LABEL = { GMV: "GMV", DT: "Doanh thu", LN: "LN gộp" };

export const GROUPS = [
  { no: "1", name: "Airline – dịch vụ cho Vietjet", color: "#2f5fd0" },
  { no: "2", name: "Giải pháp thanh toán số HDFG", color: "#12b392" },
  { no: "3", name: "Hạ tầng thanh toán số quốc gia", color: "#19a3e6" },
  { no: "4", name: "SkyPartner Platform", color: "#d6489f" },
  { no: "5", name: "Thầu & tổng thầu", color: "#ff9838" },
  { no: "6", name: "Dịch vụ duy trì", color: "#8d9bbd" },
];
export const GROUP_BY_NO = Object.fromEntries(GROUPS.map((g) => [g.no, g]));

// Giai đoạn pipeline (mục 0.2). owner = bên giữ việc ở giai đoạn đó.
export const STAGES = [
  { key: "cho_cam_ket", label: "Chờ Tech Hub cam kết", owner: "Tech Hub" },
  { key: "phat_trien", label: "Phát triển & tích hợp", owner: "Tech Hub" },
  { key: "uat", label: "UAT", owner: "Tech Hub" },
  { key: "golive", label: "Go-live", owner: "Tech Hub" },
  { key: "co_doanh_thu", label: "Có doanh thu", owner: "Kinh doanh" },
];
export const STAGE_BY_KEY = Object.fromEntries(STAGES.map((s) => [s.key, s]));

// Vai trò của module (gán trên trang Phân quyền). Admin hệ thống có mọi quyền.
export const ROLES = [
  { key: "kd", label: "Kinh doanh · PIC", desc: "Nhập số thực hiện, nguyên nhân/hành động, mục tiêu go-live cho dự án được giao" },
  { key: "kd_lead", label: "Trưởng phòng / Khối KD", desc: "Xem tất cả, sửa mục tiêu go-live, duyệt mục tiêu chỉ số, giao PIC" },
  { key: "techhub", label: "Tech Hub", desc: "Nhập cam kết go-live, giai đoạn, go-live thực tế, vướng mắc kỹ thuật" },
  { key: "ketoan", label: "Kế toán", desc: "Xác nhận doanh thu/LN gộp chính thức, khóa và mở khóa số tháng" },
  { key: "bld", label: "Ban lãnh đạo", desc: "Xem tổng quan và báo cáo" },
];
export const ROLE_LABEL = Object.fromEntries(ROLES.map((r) => [r.key, r.label]));

// Trạng thái kết quả tháng (mục 4).
export const STATUSES = {
  chua_den_ky: { label: "Chưa đến kỳ", tone: "muted" },
  chua_nhap: { label: "Chưa nhập", tone: "info" },
  xanh: { label: "Xanh", tone: "good" },
  vang: { label: "Vàng", tone: "warn" },
  do: { label: "Đỏ", tone: "bad" },
  dung: { label: "Dừng", tone: "muted" },
};

export const ISSUE_TIERS = [
  { key: "ket_qua", label: "Kết quả" },
  { key: "van_hanh", label: "Vận hành" },
  { key: "bao_truoc", label: "Báo trước" },
  { key: "ky_thuat", label: "Kỹ thuật / go-live" },
];

// Chỉ số vận hành (tầng 2) và báo trước (tầng 3) mặc định theo mục 3.
const M = (name, unit) => ({ name, unit });
const METRIC_TEMPLATES = [
  { match: ["1.1"], ops: [M("Số giao dịch", "GD"), M("Giá trị bình quân", "triệu đ"), M("Tỷ lệ giao dịch thành công", "%"), M("Tỷ lệ phí", "%")], lead: [M("Lượng khách Vietjet", "lượt"), M("Tỷ trọng thẻ quốc tế", "%")] },
  { match: ["1.2."], ops: [M("Số giao dịch", "GD"), M("Số thiết bị / quầy hoạt động", "điểm")], lead: [M("Điểm bán, quầy mới triển khai", "điểm")] },
  { match: ["1.3."], ops: [M("GMV theo ngân hàng", "tỷ đ"), M("Số đại lý hoạt động", "đại lý")], lead: [M("Đại lý mới kết nối", "đại lý")] },
  { match: ["1.4"], ops: [M("Số giao dịch", "GD"), M("Giá trị bình quân", "triệu đ"), M("Phí bình quân", "%")], lead: [M("Tỷ trọng luồng quốc tế qua CYBS", "%")] },
  { match: ["1.5"], ops: [M("Số tàu đã lắp", "tàu"), M("Số khách mua gói / chuyến", "khách"), M("Doanh thu / khách", "nghìn đ")], lead: [M("Số tàu theo lịch lắp", "tàu")] },
  { match: ["1.6"], ops: [M("DT Smartro", "tỷ đ"), M("DT Alipay", "tỷ đ"), M("DT Azupay", "tỷ đ"), M("DT PayU", "tỷ đ")], lead: [M("Thị trường / đối tác sắp mở", "đối tác")] },
  { match: ["2.1", "2.2"], ops: [M("Số merchant có giao dịch", "merchant"), M("GMV / merchant", "triệu đ")], lead: [M("Merchant do ĐVKD giới thiệu", "merchant"), M("Merchant mới onboard", "merchant")] },
  { match: ["2.3"], ops: [M("Số giao dịch", "GD"), M("Giá trị nhận", "tỷ đ")], lead: [M("Kênh chi trả mới", "kênh")] },
  { match: ["3.1"], ops: [M("Số giao dịch qua VNeID", "GD")], lead: [M("Địa phương / tuyến mới kết nối", "tuyến")] },
  { match: ["3.2"], ops: [M("Số yêu cầu xử lý", "yêu cầu")], lead: [M("Mốc nghiệm thu đạt", "mốc")] },
  { match: ["3.3"], ops: [M("Người dùng hoạt động", "người"), M("Số giao dịch", "GD")], lead: [M("Merchant, dịch vụ mới tích hợp", "đơn vị")] },
  { match: ["3.4"], ops: [M("Ví hoạt động", "ví"), M("GMV / ví", "triệu đ"), M("Điểm bán có giao dịch", "điểm")], lead: [{ ...M("Ví mở mới", "ví"), target: 50000 }, { ...M("Điểm bán mới", "điểm"), target: 250 }] },
  { match: ["4.1"], ops: [M("Số đối tác đang chạy", "đối tác"), M("GMV", "tỷ đ"), M("Doanh thu / đối tác", "triệu đ")], lead: [M("Đối tác đang tích hợp", "đối tác")] },
  { match: ["4.2"], ops: [M("Số đơn hàng", "đơn"), M("Giá trị đơn bình quân", "nghìn đ")], lead: [M("Sản phẩm / nhà cung cấp mới", "đơn vị")] },
  { match: ["5.1"], ops: [M("Số thiết bị giao", "thiết bị")], lead: [M("Gói thầu đang chào", "gói")] },
  { match: ["6.2"], ops: [M("Số vé", "vé"), M("Giá trị bình quân", "triệu đ")], lead: [] },
  { match: ["6.3"], ops: [M("Số giao dịch thu hộ", "GD")], lead: [] },
];

export function defaultMetricDefs(ma) {
  const t = METRIC_TEMPLATES.find((x) => x.match.some((m) => (m.endsWith(".") ? ma.startsWith(m) : ma === m)));
  if (!t) return [];
  return [
    ...t.ops.map((m, i) => ({ id: `o${i + 1}`, tier: "van_hanh", target: null, ...m })),
    ...t.lead.map((m, i) => ({ id: `l${i + 1}`, tier: "bao_truoc", target: null, ...m })),
  ];
}
