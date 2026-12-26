// Chiến lược quản lý đầu vào 2027 – lấy từ file 25.12_CHIEN_LUOC_QUAN_LY_DAU_VAO.pptx.
// Cấu trúc: Ngân hàng hợp tác → Đối tác trung gian thanh toán (TGTT) → Dự án triển khai.
// Số liệu "GMV 2025" là thực tế PTTT 2025; còn lại theo KH 2027.
// Admin cập nhật tiến độ / mốc / mục tiêu trên web; phần sửa lưu ở Supabase (key "dauvao2027").

export const YEAR = 2027;

export const FLOWS = [
  { key: "nh", no: "1", label: "Qua ngân hàng", long: "Luồng qua ngân hàng", color: "#6B45F5" },
  { key: "tt", no: "2", label: "Trực tiếp", long: "Luồng trực tiếp (không qua ngân hàng)", color: "#D6334B" },
  { key: "qt", no: "3", label: "Payment Hub QT", long: "Payment Hub quốc tế (qua Galaxy Pay Global)", color: "#C98410" },
  { key: "cx", no: "?", label: "Chưa xác định NH", long: "Chưa xác định ngân hàng", color: "#8A86A0" },
];
export const FLOW_BY_KEY = Object.fromEntries(FLOWS.map((f) => [f.key, f]));

export const STATUSES = [
  { key: "golive", label: "Go-live", tone: "good" },
  { key: "tich_hop", label: "Đang tích hợp", tone: "violet" },
  { key: "tiem_nang", label: "Tiềm năng", tone: "bad" },
  { key: "can_xac_nhan", label: "Cần xác nhận", tone: "muted" },
];
export const STATUS_BY_KEY = Object.fromEntries(STATUSES.map((s) => [s.key, s]));

// Đối tác hợp tác trực tiếp với Galaxy Pay (luồng 2): ghi chú hiển thị trên sơ đồ.
export const DIRECT_PARTNERS = {
  Visa: "Hợp tác trực tiếp với Galaxy Pay",
  Mastercard: "★ Đối tác chiến lược · hợp tác trực tiếp",
  "2C2P (VTC Pay)": "Hợp tác trực tiếp với Galaxy Pay",
  Napas: "Hợp tác trực tiếp với Galaxy Pay",
};

// golive: "2026" (đã go-live năm 2026), "2027-MM" (mốc 2027) hoặc null (chưa có mốc).
// ma: mã dự án trong Kế hoạch 2027 (nếu có), maNote: ghi chú về việc ghép mã.
export const BASE_ITEMS = [
  // ① Qua ngân hàng
  { id: "nh-hdb-applepay", flow: "nh", bank: "HDBank", partner: "Visa – CYBS", project: "Apple Pay, Google Pay cho Vietjet", target: "", kb: null, golive: null, status: "can_xac_nhan" },
  { id: "nh-hdb-kieuhoi", flow: "nh", bank: "HDBank", partner: "Visa", project: "Kiều hối Cloud Currency – KHCN HDBank", ma: "2.3", target: "GMV 859 tỷ · DT 1,5 tỷ", kb: "KB2", golive: "2027-01", status: "tiem_nang" },
  { id: "nh-hdb-vnpayqr", flow: "nh", bank: "HDBank", partner: "VNPay", project: "VNPay QR", target: "GMV 1.000 tỷ · DT 12 tỷ", kb: "KB1", golive: null, status: "tich_hop" },
  { id: "nh-hdb-tiktok", flow: "nh", bank: "HDBank", partner: "2C2P (VTC Pay)", project: "TikTok – Temu (Master Merchant)", target: "", kb: null, golive: null, status: "can_xac_nhan" },
  { id: "nh-hdb-softpos", flow: "nh", bank: "HDBank", partner: "2C2P (VTC Pay)", project: "SoftPOS Hadilao", target: "", kb: null, golive: null, status: "can_xac_nhan" },
  { id: "nh-hdb-upi", flow: "nh", bank: "HDBank", partner: "UPI", project: "Sandbox (dự kiến)", target: "", kb: null, golive: null, status: "can_xac_nhan" },
  { id: "nh-vtb-cybs", flow: "nh", bank: "VietinBank", partner: "Visa – CYBS", project: "Thẻ quốc tế Vietjet (CYBS–VTB)", target: "GMV 2025: 1.096 tỷ", kb: "KB1", golive: "2026", status: "golive" },
  { id: "nh-vcb-cybs", flow: "nh", bank: "Vietcombank", partner: "Visa – CYBS", project: "CYBS–VCB cho Vietjet", ma: "1.4", target: "GMV 600 tỷ · DT 12 tỷ", kb: "KB1", golive: "2027-04", status: "tich_hop" },
  { id: "nh-topup-hdb", flow: "nh", bank: "HDB · VCB · MB · BIDV", partner: "Kết nối trực tiếp NH", project: "Topup đại lý – HDBank", ma: "1.3.1", target: "GMV 5.030 tỷ · DT 0", kb: "KB1", golive: "2027-01", status: "can_xac_nhan" },
  { id: "nh-topup-vcb", flow: "nh", bank: "HDB · VCB · MB · BIDV", partner: "Kết nối trực tiếp NH", project: "Topup đại lý – Vietcombank", ma: "1.3.2", target: "GMV 5.400 tỷ · DT 0,3 tỷ", kb: "KB1", golive: "2026", status: "golive" },
  { id: "nh-topup-mb", flow: "nh", bank: "HDB · VCB · MB · BIDV", partner: "Kết nối trực tiếp NH", project: "Topup đại lý – MB", ma: "1.3.3", target: "GMV 5.280 tỷ · DT 0,2 tỷ", kb: "KB1", golive: "2027-04", status: "tich_hop" },
  { id: "nh-topup-bidv", flow: "nh", bank: "HDB · VCB · MB · BIDV", partner: "Kết nối trực tiếp NH", project: "Topup đại lý – BIDV", ma: "1.3.4", target: "GMV 1.560 tỷ · DT 0,6 tỷ", kb: "KB1", golive: "2027-04", status: "tich_hop" },
  { id: "nh-vikki-vigt", flow: "nh", bank: "Vikki Bank", partner: "Liên kết ví", project: "Ví Giao thông", target: "", kb: null, golive: null, status: "can_xac_nhan" },

  // ② Trực tiếp
  { id: "tt-visa-c2p", flow: "tt", bank: "Visa · trực tiếp", partner: "Visa", project: "Click to Pay cho Vietjet", target: "Visa tài trợ 1,3 tỷ (2026)", kb: null, golive: "2026", status: "golive" },
  { id: "tt-visa-sdwo", flow: "tt", bank: "Visa · trực tiếp", partner: "Visa", project: "Ví SDWO (mở SkyTravel)", ma: "3.4", maNote: "Đã xác nhận: chính là dự án 3.4 Sandbox VIFC – Ví Sky Travel", target: "50.000 ví · DT 12,8 tỷ", kb: "KB2", golive: null, status: "can_xac_nhan" },
  { id: "tt-mc-tramcds", flow: "tt", bank: "Mastercard · trực tiếp", partner: "Mastercard", project: "Trạm Công dân số (tài trợ)", target: "Tài trợ 2 triệu USD", kb: "KB2", golive: null, status: "can_xac_nhan", note: "Theo dõi riêng, không đưa vào Kế hoạch 2027" },
  { id: "tt-mc-mso", flow: "tt", bank: "Mastercard · trực tiếp", partner: "Mastercard", project: "Kết nối MSO – PayFac", target: "", kb: null, golive: null, status: "can_xac_nhan" },
  { id: "tt-mc-traceid", flow: "tt", bank: "Mastercard · trực tiếp", partner: "Mastercard", project: "Trace ID – Truy vết dòng tiền BCA", ma: "3.2", maNote: "Đã xác nhận: chính là dự án 3.2 Truy vết dòng tiền (BCA)", target: "DT 10 tỷ · LN 3 tỷ", kb: "KB2", golive: "2027-07", status: "tiem_nang" },
  { id: "tt-mc-paylocal", flow: "tt", bank: "Mastercard · trực tiếp", partner: "Mastercard", project: "Pay Local SkyTravel", target: "", kb: null, golive: null, status: "can_xac_nhan" },
  { id: "tt-2c2p-bin", flow: "tt", bank: "2C2P · trực tiếp", partner: "2C2P (VTC Pay)", project: "Pay Local BIN cho Vietjet", target: "", kb: null, golive: null, status: "can_xac_nhan" },
  { id: "tt-napas-qr", flow: "tt", bank: "Napas · trực tiếp", partner: "Napas", project: "QR Pay, QR Global", target: "Trong KB doanh số Vietjet", kb: "KB1", golive: "2026", status: "golive" },
  { id: "tt-napas-dpp", flow: "tt", bank: "Napas · trực tiếp", partner: "Napas", project: "Napas DPP", target: "", kb: null, golive: null, status: "can_xac_nhan" },

  // ③ Payment Hub quốc tế
  { id: "qt-hub-smartro", flow: "qt", bank: "Galaxy Pay Global", partner: "Smartro, Alipay, Azupay", project: "Payment Hub QT cho Vietjet", ma: "1.6", target: "DT 12,9 tỷ (cả Payment Hub)", kb: "KB2", golive: "2027-04", status: "tiem_nang" },
  { id: "qt-hub-payu", flow: "qt", bank: "Galaxy Pay Global", partner: "PayU", project: "Payment Hub QT cho Vietjet", ma: "1.6", target: "Nằm trong 12,9 tỷ", kb: "KB2", golive: "2027-06", status: "tiem_nang" },

  // ? Chưa xác định ngân hàng
  { id: "cx-cybs-vj", flow: "cx", bank: "Chưa xác định NH", partner: "Visa – CYBS", project: "Thẻ quốc tế Vietjet (tuyến “CYBS”)", target: "GMV 2025: 1.315 tỷ", kb: "KB1", golive: "2026", status: "golive" },
  { id: "cx-mpgs-vj", flow: "cx", bank: "Chưa xác định NH", partner: "Mastercard – MPGS", project: "Thẻ quốc tế Vietjet (nội tệ, ngoại tệ)", target: "GMV 2025: 5.067 tỷ", kb: "KB1", golive: "2026", status: "golive" },
  { id: "cx-mpgs-th", flow: "cx", bank: "Chưa xác định NH", partner: "Mastercard – MPGS", project: "Ngoại tệ Vietjet Thái Lan", target: "", kb: null, golive: null, status: "can_xac_nhan" },
];

export const EDITABLE = ["status", "golive", "target", "kb", "note"];

// Ghép dữ liệu gốc với phần admin đã sửa.
export function mergeItems(store) {
  const ov = store?.items || {};
  return BASE_ITEMS.map((it) => ({ ...it, ...(ov[it.id] || {}), edited: !!ov[it.id] }));
}

export const goliveMonth = (g) => (g && g.startsWith(`${YEAR}-`) ? Number(g.slice(5, 7)) : null);
export function goliveLabel(g) {
  if (!g) return "Chưa có mốc";
  if (g === "2026") return "Đã go-live 2026";
  const m = goliveMonth(g);
  return m ? `T${m}/${YEAR}` : g;
}
export const GOLIVE_OPTIONS = [["", "Chưa có mốc"], ["2026", "Đã go-live 2026"], ...Array.from({ length: 12 }, (_, i) => [`${YEAR}-${String(i + 1).padStart(2, "0")}`, `T${i + 1}/${YEAR}`])];
