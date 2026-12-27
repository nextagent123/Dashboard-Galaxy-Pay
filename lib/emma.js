// Emma: tên gọi, lời chào và các trang gợi ý của khung chat web.

export const EMMA = "Emma";
export const EMMA_ROLE = "Trợ lý Khối Kinh doanh";

// Cách gọi từng user theo danh sách đã xác nhận. User mới chưa có ở đây thì gọi "anh/chị".
// taicv mang tên chung "Khối Kinh doanh" nên lời chào không kèm tên.
const CALL = {
  taicv: { you: "anh", name: "" },
  diem: { you: "chị" },
  anhvq: { you: "anh" },
  kimanh: { you: "chị" },
  sinh: { you: "anh" },
  hang: { you: "chị" },
  nhan: { you: "chị" },
  tuan: { you: "anh" },
  tuyet: { you: "chị" },
  haibui: { you: "anh" },
};

// { you: "anh" | "chị" | "anh/chị", You: viết hoa đầu câu, name }
export function callOf(user) {
  const c = CALL[user?.u];
  const you = c?.you || "anh/chị";
  const name = c?.name ?? user?.name ?? "";
  return { you, You: you[0].toUpperCase() + you.slice(1), name };
}

const TOP_PAGES = ["/khoi", "/company", "/pipeline", "/kh2027", "/kh2027/pipeline", "/sp"];

// 4–6 trang hay dùng trong số trang tài khoản được xem; thiếu thì lấy thêm trang khác.
export function topPages(sections) {
  const all = sections.flatMap((s) => s.items);
  const top = TOP_PAGES.map((h) => all.find((i) => i.href === h)).filter(Boolean);
  if (top.length >= 4) return top;
  return [...top, ...all.filter((i) => i.href !== "/" && !top.includes(i))].slice(0, 4);
}
