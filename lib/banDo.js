// Hiểu câu nhờ chỉ đường, tìm quán và mở đúng chỗ trên Google Maps.
// Emma không tự đưa địa chỉ hay số điện thoại vì chưa có nguồn kiểm chứng.
import { NO, QUESTION, TAIL, readable } from "./lich.js";

const FORMS = {
  chi: "chỉ", duong: "đường", den: "đến", toi: "tới", tu: "từ", ra: "ra", ve: "về", qua: "qua", sang: "sang", di: "đi", dan: "dẫn", cach: "cách",
  ban: "bản", do: "đồ", tim: "tìm", kiem: "kiếm", goi: "gợi", y: "ý", de: "đề để", xuat: "xuất", quan: "quán", nha: "nhà", hang: "hàng", tiem: "tiệm",
  khach: "khách", san: "sạn", cho: "cho chỗ", noi: "nơi", an: "ăn", cua: "cửa", dau: "đâu", o: "ở", dia: "địa", so: "số", dien: "điện", thoai: "thoại",
};
const E = "(?![\\p{L}\\p{N}#])";
const WHO = "(?:anh|chi|#+|minh|em|a|c)";
const LEAD = `^(?:(?:emma|em)(?: oi)?[ ,]+)*(?:${WHO} (?:muon|can|nho)(?: em)? )?(?:(?:hay|nho) (?:em )?)?`;
const HELP = `(?: (?:giup|gium|dum|ho|cho)(?: ${WHO}${E})?)*`;
const TO = "(?:den|toi|ra|ve|qua|sang|di)";
const HOW = "(?:(?:nhu )?the nao|duong nao|bang cach nao|lam sao|ra sao)";
const PLACE = "(?:quan|nha hang|tiem|khach san|cay xang|tram xang|tram sac|atm|benh vien|nha thuoc|sieu thi|cua hang|bai (?:do |giu )?xe|cafe|ca phe|cho an|noi an|resort|spa)";
const FEW = "(?:(?:vai|may|mot vai|mot so|mot|cac|nhung|\\d{1,2}) )?";
const rx = (s) => new RegExp(s, "u");
const DIR = [
  rx(`${LEAD}(?:chi|dan|tim) duong(?: di)?${HELP}(?: (?:di )?${TO}${E})?`),
  rx(`${LEAD}(?:mo |xem )(?:ban do|google maps?|maps?)${HELP} (?:duong )?(?:di )?${TO}${E}`),
  rx(`${LEAD}(?:duong|cach) (?:di )?(?:den|toi|ra|ve|qua|sang)${E}`),
];
const DIR_HOW = [
  rx(`${LEAD}(?:lam sao (?:de )?)?di (?:den|toi|ra|ve|qua|sang) (?=.+ (?:di )?${HOW}$)`),
  rx(`${LEAD}(?=tu .+ (?:den|toi|ra|ve|qua|sang) .+ di ${HOW}$)`),
];
const FIND = rx(`${LEAD}(?:tim|kiem|goi y|de xuat|gioi thieu)(?: kiem)?${HELP} (?:em |anh |chi )?${FEW}(?=${PLACE}${E})`);
const WHERE = [
  rx(`${LEAD}(?=${PLACE}${E}.* (?:o dau|nao (?:ngon|gan|dep|tot).*|gan day|gan nhat)$)`),
  rx(`${LEAD}(?:gan day|quanh day|o gan day) (?:co )(?=${PLACE}${E})`),
  rx(`${LEAD}(?:cho ${WHO} )?(?:xin )?(?:dia chi|so dien thoai|sdt)(?: va (?:dia chi|so dien thoai|sdt))?(?: cua)? (?=${PLACE}${E})`),
];
const WORK = /\b(?:soft ?pos|pos|qr|kpi|gmv|doanh thu|loi nhuan|merchant|onboarding|pipeline|bieu phi|hop dong|thanh toan|san pham|doi tac|khach hang|kich ban|quy \d|thang \d|muc tieu|ke hoach|bao cao|dau vao|go ?live)\b/;
const VAGUE = /^(?:(?:quán|chỗ|nơi|nhà hàng|tiệm|đằng|ở)(?: ăn)? ?)?(?:đó|này|ấy|kia|đấy|do|nay|there|it)$|^(?:nhà|nha|nhà anh|nhà chị|công ty|cong ty|văn phòng|home|work|the office)$/iu;
const EN_DIR = /^(?:emma[, ]+)?(?:(?:please|can you|could you) )?(?:(?:show|give|get)(?: me)? )?(?:the )?(?:directions? to|navigate to|how (?:do|can) i get to|route to) (?:the )?/;
const EN_FIND = /^(?:emma[, ]+)?(?:(?:please|can you|could you) )?(?:find|recommend|suggest|show)(?: me)? (?:an? |some |\d{1,2} )?(?=.*\b(?:restaurants?|cafes?|coffee shops?|hotels?|bars?|atms?|gas stations?|hospitals?|pharmac(?:y|ies)|supermarkets?)\b)/;
const MODES = [
  ["walking", / (?:(?:bang )?(?:di|cach di) bo|on foot|walking)$/],
  ["driving", / (?:(?:bang |di )?(?:xe hoi|o to|xe o to)|by car)$/],
  ["transit", / (?:(?:bang |di )?(?:xe buyt|xe bus)|by bus)$/],
  ["", / (?:bang |di )?xe may$/],
];
const HERE = /^(?:đây|day|chỗ này|chỗ anh|chỗ chị|vị trí hiện tại|nhà|công ty|here)$/iu;

export const ASK_MAP = (you) => `Dạ, ${you} muốn đi đến đâu ạ? Nhắn tên quán hoặc địa chỉ kèm quận giúp em nhé.`;
export const ASK_MAP_EN = "Where would you like to go? Please give me the place name or address.";
const ASKED = /muốn đi đến đâu ạ\?|^Where would you like to go\?/;

const tidy = (s) => String(s || "").normalize("NFC").replace(/\s+/g, " ").trim();
const trim = (s) => tidy(s).replace(/^[\s,.;:–-]+|[\s,.;:–-]+$/g, "");
const cut = (m, text) => text.slice(m.index + m[0].length);

function direction(input, en) {
  let text = trim(input);
  let mode = "";
  const how = readable(text, FORMS).match(new RegExp(` (?:(?:thi )?di )?${HOW}$`, "u"));
  if (how) text = trim(text.slice(0, how.index));
  for (const [name, r] of MODES) {
    const m = ` ${readable(text, {})}`.match(r);
    if (m) {
      mode = name;
      text = trim(text.slice(0, Math.max(0, m.index - 1)));
      break;
    }
  }
  let from = "";
  const f = readable(text, FORMS);
  const m = en ? text.match(/^(.+?) from (.+)$/i) : null;
  if (m) [text, from] = [m[1], m[2]];
  else {
    const r = f.match(/^tu (.+?) (?:den|toi|ra|ve|qua|sang) (?=.)/);
    if (r) {
      from = trim(text.slice(3, 3 + r[1].length));
      text = text.slice(r[0].length);
    }
  }
  const to = trim(text);
  if (!to || VAGUE.test(to)) return { kind: "ask", en };
  return { kind: "go", en, map: { to: to.slice(0, 150), from: HERE.test(from) ? "" : from.slice(0, 150), mode } };
}

// Trả về { kind: "go", map: { to, from, mode } } | { kind: "find", map: { q } } | { kind: "ask" } | null
export function mapCommand(input, history = []) {
  const raw = tidy(input);
  if (!raw || raw.length > 300) return null;
  const text = trim(raw.replace(TAIL, "").replace(/\?+$/, "").replace(/ (?:em|emma)$/iu, ""));
  const work = WORK.test(readable(text, {}));
  const f = readable(text, FORMS);
  const lower = text.toLowerCase();
  let m = lower.match(EN_DIR);
  if (m) return direction(cut(m, text), true);
  if ((m = lower.match(EN_FIND)) && !WORK.test(lower)) return { kind: "find", en: true, map: { q: trim(cut(m, text)).slice(0, 150) } };
  if (!work) for (const r of DIR) if ((m = f.match(r))) return direction(cut(m, text), false);
  if (!work) {
    for (const r of DIR_HOW) if ((m = f.match(r))) return direction(cut(m, text), false);
    for (const r of [FIND, ...WHERE]) {
      if (!(m = f.match(r))) continue;
      const q = trim(cut(m, text).replace(/ (?:ở đâu|o dau|(?:nào|nao)?(?: ?(?:không|khong|ko))?)$/iu, ""));
      if (q) return { kind: "find", en: false, map: { q: q.slice(0, 150) } };
    }
  }
  const last = history[history.length - 1];
  if (last?.role === "assistant" && ASKED.test(last.content) && text.length <= 150 && !NO.test(text) && !QUESTION.test(raw) && !/^(?:mở|mo|open) /iu.test(text))
    return direction(text, last.content.startsWith("Where"));
  return null;
}

export function mapLink({ to, from, mode, q }) {
  if (q) return `https://www.google.com/maps/search/?${new URLSearchParams({ api: "1", query: q })}`;
  return `https://www.google.com/maps/dir/?${new URLSearchParams({ api: "1", destination: to, ...(from && { origin: from }), ...(mode && { travelmode: mode }) })}`;
}

// Bản ghi lưu kèm tin nhắn, chỉ giữ đúng các trường cần.
export function cleanMap(m) {
  if (!m || typeof m !== "object") return null;
  const s = (v) => (typeof v === "string" ? v.slice(0, 150) : "");
  if (s(m.q)) return { q: s(m.q) };
  return s(m.to) ? { to: s(m.to), from: s(m.from), mode: ["walking", "driving", "transit"].includes(m.mode) ? m.mode : "" } : null;
}
