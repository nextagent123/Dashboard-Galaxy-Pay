// Kiến thức "Chiến lược quản lý đầu vào 2027" cho chatbot (web + Zalo).
// Dựng từ dữ liệu gốc + phần admin đã cập nhật, nên chatbot luôn theo số mới nhất.
import { DIRECT_PARTNERS, FLOWS, STATUS_BY_KEY, goliveLabel, goliveMonth, mergeItems } from "./data";

export const DAUVAO_KEYS = [
  "đầu vào", "dau vao", "luồng", "ngân hàng", "đối tác", "tgtt", "trung gian", "go-live", "golive", "go live",
  "cybs", "cybersource", "visa", "mastercard", "mpgs", "napas", "2c2p", "vtc pay", "vnpay", "upi", "payu", "smartro",
  "alipay", "azupay", "payment hub", "topup", "hdbank", "hdb", "vietinbank", "vtb", "vietcombank", "vcb", "bidv", "mb bank",
  "vikki", "apple pay", "google pay", "click to pay", "sdwo", "trace id", "payfac", "mso", "softpos", "tiktok", "temu",
  "kiều hối", "cloud currency", "công dân số", "pay local", "qr global", "dpp", "ví giao thông",
];

export function buildDauVaoKnowledge(store) {
  const items = mergeItems(store);
  const count = (s) => items.filter((x) => x.status === s).length;
  const lines = [
    "\n=== CHIẾN LƯỢC QUẢN LÝ ĐẦU VÀO 2027 (mục Kế hoạch 2027 → Quản lý đầu vào trên salereport.vn; xem theo Sơ đồ, Danh sách hoặc Lịch go-live; bấm Sơ đồ hoặc nút Trình chiếu để mở khung trình bày toàn màn hình) ===",
    "Cấu trúc: Ngân hàng hợp tác → Đối tác trung gian thanh toán (TGTT) → Dự án triển khai. Galaxy Pay là trung gian thanh toán.",
    `Theo bản 26/12. Tổng ${items.length} dự án đầu vào: ${count("golive")} đã go-live, ${count("tich_hop")} đang tích hợp, ${count("tiem_nang")} tiềm năng, ${count("can_xac_nhan")} đang cập nhật (updating).`,
    "KB1 = kịch bản cam kết, KB2 = kịch bản mở rộng. 'GMV 2025' là số thực tế PTTT 2025; còn lại là mục tiêu KH 2027.",
  ];
  for (const f of FLOWS) {
    const list = items.filter((x) => x.flow === f.key);
    if (!list.length) continue;
    lines.push(`\n[${f.no}] ${f.long}:`);
    for (const it of list) {
      const parts = [
        `${it.bank} → ${it.partner} → ${it.project}${it.ma ? ` (mã KH2027 ${it.ma})` : ""}`,
        `mục tiêu: ${it.target || "đang cập nhật"}`,
        `KB: ${it.kb || "chưa xếp"}`,
        `go-live: ${it.golive ? goliveLabel(it.golive) : "chưa có mốc"}`,
        `tiến độ: ${STATUS_BY_KEY[it.status]?.label || it.status}`,
      ];
      if (it.note) parts.push(`ghi chú: ${it.note}`);
      if (it.maNote) parts.push(it.maNote);
      lines.push(`- ${parts.join(" | ")}`);
    }
  }
  lines.push("\nĐối tác hợp tác trực tiếp: " + Object.entries(DIRECT_PARTNERS).map(([k, v]) => `${k} (${v})`).join("; ") + ".");
  const planned = items.filter((x) => goliveMonth(x.golive)).sort((a, b) => goliveMonth(a.golive) - goliveMonth(b.golive));
  lines.push("Lộ trình go-live 2027: " + (planned.map((x) => `T${goliveMonth(x.golive)} ${x.project} (${x.partner})`).join("; ") || "chưa có") + ".");
  lines.push("Kiều hối Visa xếp theo HDBank (KHCN HDBank). Ví SDWO (mở SkyTravel) chính là dự án 3.4 Sandbox VIFC – Ví Sky Travel; Trace ID chính là dự án 3.2 Truy vết dòng tiền BCA (đã xác nhận). Trạm Công dân số (Mastercard tài trợ 2 triệu USD) chỉ theo dõi riêng, không đưa vào Kế hoạch 2027.");
  return lines.join("\n");
}
