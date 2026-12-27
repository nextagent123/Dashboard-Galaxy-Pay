// Nhận diện yêu cầu mở trang trong khung chat, chạy ở trình duyệt trước khi gọi AI.
// Danh sách trang được mở luôn lấy từ useVisibleNav(); bảng dưới chỉ là các cách gọi tên.

// Bỏ dấu, viết thường, bỏ ký tự lạ để câu gõ và câu nói so khớp như nhau.
export function plain(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/\bp\s*(&|and|va|n)\s*l\b/g, "pnl")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\bk p i\b/g, "kpi")
    .replace(/\bpipe line\b/g, "pipeline")
    .replace(/\bgolive\b/g, "go live")
    .trim();
}

// Tên đầu tiên là tên trang; các tên sau là từ đồng nghĩa.
const NAMES = {
  "/": ["trang chu", "tong quan hoat dong kinh doanh", "man hinh chinh", "home"],
  "/planning": ["planning kpi", "planning", "ke hoach kpi", "ke hoach kinh doanh 2026", "ke hoach 2026", "kpi"],
  "/company": ["kpi company", "kpi cong ty", "kpi toan cong ty", "company", "cong ty", "kpi"],
  "/khoi": ["kpi khoi", "kpi khoi kinh doanh", "khoi kinh doanh", "khoi", "kpi"],
  "/kpi": ["kpi ca nhan", "kpi nhan vien", "kpi bdm", "ca nhan", "kpi"],
  "/pnl": ["phan tich pnl", "pnl", "lai lo", "loi lo", "phan tich lai lo"],
  "/pipeline": ["bao cao sale pipeline", "sale pipeline", "sales pipeline", "pipeline", "co hoi kinh doanh", "co hoi ban hang"],
  "/pipeline-v2": ["sale pipeline v2", "sales pipeline v2", "pipeline v2", "pipeline 2", "pipeline ban 2"],
  "/kenh-ban": ["bao cao quan ly kenh ban", "quan ly kenh ban", "kenh ban"],
  "/khcn": ["kenh ban khcn", "khcn", "khach hang ca nhan", "kenh khach hang ca nhan"],
  "/khdn": ["kenh ban khdn", "khdn", "khach hang doanh nghiep", "kenh khach hang doanh nghiep"],
  "/ctv": ["bao cao quan ly ctv", "quan ly ctv", "ctv", "cong tac vien", "quan ly cong tac vien"],
  "/kh2027": ["muc tieu 2027", "ke hoach 2027", "kpi 2027", "chi tieu 2027", "muc tieu nam 2027", "ke hoach nam 2027"],
  "/kh2027/nhom": ["nhom va du an", "nhom du an", "danh sach du an", "du an 2027", "du an"],
  "/kh2027/pipeline": ["tien do go live", "go live", "tien do 2027", "pipeline 2027", "sale pipeline 2027", "lich go live"],
  "/kh2027/dau-vao": ["quan ly dau vao", "dau vao 2027", "quan ly dau vao 2027", "dau vao", "luong dau vao"],
  "/kh2027/phan-quyen": ["phan quyen ke hoach 2027", "phan quyen 2027", "phan quyen"],
  "/psp": ["tong quan psp", "psp"],
  "/doi-tac": ["luong doi tac hop dong", "luong doi tac va hop dong", "luong doi tac", "hop dong", "doi tac"],
  "/vendor": ["vendor provider inventory", "vendor", "provider", "nha cung cap"],
  "/partner": ["du an partner platform", "partner platform", "partner", "doi tac", "du an"],
  "/hello-vietnam": ["ifc hello vietnam", "hello vietnam", "hello viet nam", "ifc"],
  "/sp": ["bao cao san pham", "san pham"],
  "/ota": ["bao cao dich vu ota", "dich vu ota", "ota", "ve may bay", "du lich"],
  "/bhxh": ["bao cao dich vu bhxh", "dich vu bhxh", "bhxh", "bao hiem xa hoi", "bao hiem"],
  "/gd": ["bao cao dv loa thanh toan", "dich vu loa thanh toan", "loa thanh toan", "loa"],
  "/forex": ["bao cao thi truong ngoai hoi", "thi truong ngoai hoi", "ngoai hoi", "ty gia", "ti gia", "ngoai te", "forex", "thi truong"],
  "/stock": ["bao cao thi truong chung khoan", "thi truong chung khoan", "chung khoan", "co phieu", "vn index", "vnindex", "stock", "thi truong"],
  "/merchant-onboarding": ["merchant onboarding", "onboarding", "merchant", "mo diem ban"],
  "/quan-tri": ["quan ly tai khoan", "quan ly user", "quan ly nguoi dung", "danh sach user"],
  "/login-report": ["bao cao dang nhap", "lich su dang nhap", "nhat ky dang nhap"],
};

const WHO = "(?:anh chi|anh|chi|minh|toi|em|a|c)";
const CALLING = new RegExp(`^(?:(?:hey|hi|alo|nay|ne|da|oke|okie|ok|u|uhm|vay|bay gio|gio)\\s+)*(?:(?:emma|em ma|ema|em)(?:\\s+(?:oi|a|nay|nhe))?\\s+)?`);
const POLITE = new RegExp(`^(?:hay|vui long|lam on|nho em|nho|phien em|phien|lam phien|${WHO} (?:muon|can|dinh)|muon|can|co the|giup ${WHO}|giup|dum ${WHO}|dum)\\s+`);
// Ý định mở trang rõ ràng. "mo" loại các chữ trùng khi bỏ dấu: mô tả, mô hình, mở rộng…
const STRONG = new RegExp(`^(?:(?:cho|dua) ${WHO} (?:vao|den|toi|sang|qua|mo)|cho mo|mo(?! (?:ta|hinh|rong|phong|dau|bai|the)\\b)|vao|chuyen (?:sang|qua|den|toi|ve)|chuyen|truy cap|di den|di toi|open|go to)(?:\\s+|$)`);
const SOFT = new RegExp(`^(?:cho ${WHO} xem|cho xem|xem|coi|cho ${WHO} coi|hien thi|hien|quay lai|quay ve|tro ve|tro lai|ve|sang|qua|show)(?:\\s+|$)`);
const TAIL = new RegExp(`\\s+(?:giup ${WHO}|giup|dum ${WHO}|dum|ho ${WHO}|ho|cho ${WHO}|duoc khong|dc khong|duoc ko|dc ko|di|nhe|nha|nhen|nghen|a|voi|ngay|len|ra|coi|xem|thu|lai|hom nay|hien tai|em oi|emma oi|emma|em|trang|report|cai)$`);
const PAGE_WORD = /\b(?:trang|bao cao|man hinh|muc|tab|dashboard|report)\b/;
const QUESTION = /\b(?:sao|tai sao|bao nhieu|the nao|nhu nao|ra sao|la gi|gi|may|khi nao|luc nao|ai|dau|so sanh|tang|giam|cao nhat|thap nhat|cach|khong|chua|nen|hay la|hoac)\b/;

const strip = (text, re) => {
  let cur = text;
  for (;;) {
    const next = cur.replace(re, "").trim();
    if (next === cur) return cur;
    cur = next;
  }
};

const pageOf = (href, items) =>
  items.find((i) => i.href === href) || items.find((i) => i.also?.includes(i.href) && i.href.startsWith(href + "/"));

// Tìm mọi trang được nhắc tới, ưu tiên tên dài nhất: "kpi khoi" thắng "kpi".
function findPages(target, visible) {
  const hits = [];
  const add = (href, name) => {
    const at = ` ${target} `.indexOf(` ${name} `);
    if (name && at >= 0) hits.push({ href, start: at, end: at + name.length });
  };
  for (const [href, names] of Object.entries(NAMES)) names.forEach((n) => add(href, n));
  // Trang mới thêm vào menu mà chưa có tên gọi ở bảng trên vẫn mở được bằng nhãn của nó.
  visible.forEach((i) => add(Object.keys(NAMES).find((h) => pageOf(h, visible) === i) || i.href, plain(i.label)));

  const size = (h) => h.end - h.start;
  const kept = hits.filter((h) => !hits.some((o) => size(o) > size(h) && o.start < h.end && h.start < o.end));
  let rest = ` ${target} `;
  kept.forEach((h) => {
    rest = rest.slice(0, h.start + 1) + " ".repeat(size(h)) + rest.slice(h.end + 1);
  });
  return { hrefs: [...new Set(kept.map((h) => h.href))], rest: rest.replace(/\s+/g, " ").trim() };
}

const FILLER = /\b(?:trang|bao cao|man hinh|muc|phan|tab|dashboard|so lieu|nam|2026|hom nay|hien tai|cua|va|giup|cho|anh|chi|minh|toi|em|nhe|nha|a|ngay|di|nhanh|lai|len|ra|thu|xem|vao|cai|cac|menu|dum|ho)\b/g;

function nearest(target, visible) {
  const words = new Set(target.split(" ").filter((w) => w.length > 1));
  const score = (i) => plain(i.label).split(" ").filter((w) => words.has(w) && !/^(?:bao|cao|trang|quan|ly)$/.test(w)).length;
  const ranked = visible.map((i) => [score(i), i]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]);
  return ranked.slice(0, 3).map(([, i]) => i);
}

/**
 * Trả về:
 *  - null: không phải yêu cầu mở trang, gửi AI trả lời
 *  - { kind: "open", item }
 *  - { kind: "choose", items }: khớp nhiều trang, hoặc chưa nói trang nào (items rỗng)
 *  - { kind: "blocked", items }: không có trang hoặc không có quyền, items là trang gần nhất
 * pending: các trang Emma vừa đưa ra để chọn, nên câu trả lời ngắn như "khối" cũng hiểu.
 */
export function findNav(text, sections, pending) {
  const visible = sections.flatMap((s) => s.items);
  let t = plain(text);
  if (!t || t.length > 120) return null;
  t = strip(t.replace(CALLING, ""), POLITE).replace(CALLING, "");

  const verb = t.match(STRONG) || t.match(SOFT);
  const strong = STRONG.test(t);
  const body = strip(verb ? t.slice(verb[0].length) : t, TAIL);
  const { hrefs, rest } = findPages(body, visible);
  const left = rest.replace(FILLER, " ").replace(/\s+/g, " ").trim();

  if (pending?.length && !left) {
    const picked = pending.filter((i) => hrefs.some((h) => pageOf(h, [i])));
    if (picked.length === 1) return { kind: "open", item: picked[0] };
  }

  if (!verb) {
    // Không có động từ: chỉ nhận khi câu đúng là tên trang.
    const isName =
      visible.some((i) => plain(i.label) === t) ||
      Object.values(NAMES).some(([n]) => n === body || n.replace(/^(?:bao cao|phan tich) /, "") === body);
    if (!isName) return null;
  } else {
    if (QUESTION.test(left)) return null;
    if (!hrefs.length) {
      const noun = PAGE_WORD.test(t);
      if (noun && !left) return { kind: "choose", items: [] };
      return noun && strong ? { kind: "blocked", items: nearest(body, visible) } : null;
    }
    if (left && (!strong || left.split(" ").length > 3)) return null;
  }

  const items = [...new Set(hrefs.map((h) => pageOf(h, visible)).filter(Boolean))];
  if (items.length === 1) return { kind: "open", item: items[0] };
  if (items.length > 1) return { kind: "choose", items };
  return { kind: "blocked", items: nearest(body, visible) };
}
