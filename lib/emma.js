// Emma: tên gọi, lời chào và các trang gợi ý của khung chat web.

import { plain } from "./chatNav.js";

export const EMMA = "Emma";
export const EMMA_ROLE = "Trợ lý Khối Kinh doanh";

// Cách gọi từng user theo danh sách đã xác nhận. User mới chưa có ở đây thì gọi "anh/chị".
const CALL = {
  taicv: { you: "anh", name: "Tài" },
  diem: { you: "chị" },
  anhvq: { you: "anh" },
  kimanh: { you: "chị" },
  sinh: { you: "anh" },
  hang: { you: "chị" },
  nhan: { you: "chị" },
  tuan: { you: "anh" },
  tuyet: { you: "chị" },
  haibui: { you: "anh" },
  thangdong: { you: "anh" },
};

// { you: "anh" | "chị" | "anh/chị", You: viết hoa đầu câu, name }
export function callOf(user) {
  const c = CALL[user?.u];
  const you = c?.you || "anh/chị";
  const name = c?.name ?? user?.name ?? "";
  return { you, You: you[0].toUpperCase() + you.slice(1), name };
}

const TOP_PAGES = ["/khoi", "/company", "/pipeline", "/kh2027", "/kh2027/pipeline", "/kh2027/dau-vao"];
// Tên trên ô gợi ý khi tên trong menu chưa đủ rõ nếu đứng một mình.
const TOP_LABEL = { "/kh2027/dau-vao": "Quản lý đầu vào 2027" };

// 4–6 trang hay dùng trong số trang tài khoản được xem; thiếu thì lấy thêm trang khác.
export function topPages(sections) {
  const all = sections.flatMap((s) => s.items);
  const top = TOP_PAGES.map((h) => all.find((i) => i.href === h)).filter(Boolean).map((i) => (TOP_LABEL[i.href] ? { ...i, label: TOP_LABEL[i.href] } : i));
  if (top.length >= 4) return top;
  return [...top, ...all.filter((i) => i.href !== "/" && !top.some((t) => t.href === i.href))].slice(0, 4);
}

// Câu hỏi về chính Emma: trả lời cố định để AI nào đang chạy cũng nói giống nhau.
export function aboutEmma(question, you = "anh/chị") {
  const q = ` ${String(question || "").toLowerCase().normalize("NFC").replace(/[?!.,]/g, " ").replace(/\s+/g, " ").trim()} `;
  if (q.length > 80) return "";
  const s = plain(q);
  const You = you[0].toUpperCase() + you.slice(1);
  if (/\b(?:nguoi that|la nguoi hay|la nguoi khong|nguoi hay may|nguoi hay ai|la robot|la bot|la may|co phai ai|co phai la ai)\b/.test(s) || /\b(?:em|emma|ban) (?:co phai )?la ai (?:khong|ko|a|ha|phai khong)\b/.test(s) || /là người hay| là máy /.test(q))
    return `Dạ, em là trợ lý AI, không phải người thật ạ. Em là ${EMMA}, hỗ trợ ${you} xem báo cáo và số liệu của Khối Kinh doanh.`;
  if (/\b(?:em|emma|ban|may) (?:ten )?(?:la )?(?:ai|gi)$/.test(s) || /\b(?:em|ban) ten (?:la )?gi\b/.test(s) || /\bten (?:cua )?(?:em|ban) (?:la )?gi\b/.test(s) || /\b(?:gioi thieu ve em|gioi thieu ban than|em la ai|ban la ai)\b/.test(s))
    return `Dạ, em là ${EMMA}, Trợ lý của Khối Kinh doanh - Công ty Galaxy Pay ạ. Em có thể mở báo cáo, tra số liệu và trả lời câu hỏi. ${You} cần em hỗ trợ gì ạ?`;
  return "";
}
