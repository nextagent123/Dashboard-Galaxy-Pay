import { STATUS_BY_KEY, goliveLabel } from "@/lib/dauvao2027/data";
import { tip } from "@/components/ui/HoverTip";

const TONE = { golive: "good", tiem_nang: "bad" };

// Thông số của một dự án đầu vào, dùng chung cho sơ đồ, lịch, trang Mục tiêu.
export function inputTip(it) {
  return tip({
    t: it.project,
    rows: [
      ["Ngân hàng", it.bank],
      ["Đối tác", it.partner],
      ["Mục tiêu 2027", it.target || "Chưa có"],
      ["Kịch bản", it.kb || "Chưa xếp"],
      ["Go-live", goliveLabel(it.golive)],
      ["Tiến độ", STATUS_BY_KEY[it.status]?.label, TONE[it.status]],
    ],
    s: it.note,
  });
}
