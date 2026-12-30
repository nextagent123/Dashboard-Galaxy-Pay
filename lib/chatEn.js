// Phần tiếng Anh của Emma: dùng khi nói bằng micro (chỉ nhận tiếng Anh) hoặc gõ câu tiếng Anh.

import { EMMA } from "./emma.js";

// Tên đầu tiên là tên Emma đọc lên; các tên sau là cách gọi khác.
const NAMES = {
  "/": ["the home page", "home page", "home", "homepage", "overview", "main page", "dashboard"],
  "/planning": ["KPI Planning", "planning kpi", "planning", "2026 plan", "kpi"],
  "/company": ["the company KPI report", "company kpi", "kpi company", "company", "kpi"],
  "/khoi": ["the business division KPI report", "business division kpi", "business division", "division kpi", "kpi division", "department kpi", "kpi department", "division", "department", "business unit", "kpi"],
  "/kpi": ["the individual KPI report", "individual kpi", "personal kpi", "kpi individual", "kpi personal", "staff kpi", "individual", "personal", "kpi"],
  "/pnl": ["the P&L report", "pnl", "profit and loss", "p and l", "pl"],
  "/pipeline": ["the sales pipeline", "sales pipeline", "sale pipeline", "pipeline", "opportunities"],
  "/pipeline-v2": ["sales pipeline version 2", "sales pipeline v2", "sale pipeline v2", "pipeline v2", "pipeline 2", "pipeline version 2", "pipeline version two", "second pipeline"],
  "/kenh-ban": ["the sales channel report", "sales channel", "sales channels", "sale channel", "channels", "channel"],
  "/khcn": ["the retail customer channel", "retail customer", "retail customers", "individual customer", "individual customers", "retail channel"],
  "/khdn": ["the corporate customer channel", "corporate customer", "corporate customers", "business customers", "corporate channel", "enterprise customers"],
  "/ctv": ["the collaborator report", "collaborator", "collaborators", "referral", "referrals", "affiliate", "affiliates"],
  "/kh2027": ["the 2027 targets", "2027 target", "2027 targets", "2027 plan", "plan 2027", "target 2027", "targets 2027", "2027 goals"],
  "/kh2027/nhom": ["the 2027 groups and projects", "groups and projects", "project groups", "project list", "2027 projects", "projects"],
  "/kh2027/pipeline": ["the go-live progress", "go live progress", "go live", "golive", "project progress", "2027 pipeline", "pipeline 2027"],
  "/kh2027/dau-vao": ["the 2027 input management page", "input management", "inputs", "input", "input flow"],
  "/kh2027/phan-quyen": ["the 2027 plan permissions", "2027 permissions", "permissions"],
  "/psp": ["the PSP overview", "psp overview", "psp", "payment orchestration"],
  "/doi-tac": ["the partner flow and contracts", "partner flow", "contracts", "contract", "partners"],
  "/vendor": ["the vendor inventory", "vendor inventory", "vendor", "vendors", "providers", "provider"],
  "/partner": ["the Partner Platform project", "partner platform", "partner project"],
  "/hello-vietnam": ["Hello Vietnam", "hello vietnam", "hello viet nam", "ifc"],
  "/sp": ["the product report", "product report", "products", "product"],
  "/ota": ["the OTA report", "ota", "flight tickets", "flights", "travel"],
  "/bhxh": ["the social insurance report", "social insurance", "insurance"],
  "/gd": ["the payment speaker report", "payment speaker", "payment speakers", "sound box", "soundbox", "speaker", "speakers"],
  "/forex": ["the foreign exchange report", "foreign exchange", "exchange rates", "exchange rate", "forex", "currency", "currencies"],
  "/stock": ["the stock market report", "stock market", "stocks", "stock", "shares", "securities"],
  "/merchant-onboarding": ["merchant onboarding", "onboarding", "merchant", "merchants"],
  "/quan-tri": ["account management", "user management", "accounts", "users"],
  "/login-report": ["the login report", "login report", "login history", "logins", "login"],
};

const norm = (t) =>
  String(t || "")
    .toLowerCase()
    .replace(/\bp\s*(?:&|and|n)\s*l\b/g, "pnl")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\bk p i\b/g, "kpi")
    .replace(/\bgo life\b/g, "go live")
    .replace(/\bpipe line\b/g, "pipeline")
    .replace(/\bversion two\b/g, "version 2")
    .trim();

const START = /^(?:(?:hey|hi|hello(?! viet)|ok|okay|please|emma|emmas|so|now|and|dear)\s+|(?:can|could|would|will) you\s+(?:please\s+)?|i (?:want|need|would like|d like) (?:you )?to\s+|i want\s+|let me\s+|let s\s+|help me\s+(?:to\s+)?)+/;
const VERB = /^(?:open(?: up)?|show(?: me)?|go(?: back)? to|take me to|bring(?: me)?(?: up| to)?|pull up|display|view|see|look at|switch to|move to|navigate to|launch|check)(?:\s+|$)/;
const ASKING = /\b(?:what|why|how|when|which|who|whose|much|many|compare|versus|explain|difference|is|are|was|were|did|does|do|better|worse|increase|decrease|highest|lowest)\b/;
const FILLER = /\b(?:the|a|an|my|our|me|us|page|report|reports|screen|tab|section|dashboard|of|for|in|on|and|to|please|now|thanks|thank|you|emma|kpi|kpis|this|year|2026|today|again|quickly)\b/g;

// Câu gõ tay được coi là tiếng Anh khi không có dấu tiếng Việt và có từ hai từ tiếng Anh rõ ràng trở lên.
const WORDS = /\b(?:what|how|why|when|which|who|where|show|open|please|tell|give|explain|compare|much|many|revenue|profit|report|is|are|your|our|you|does|did|this|year|month|of|hello)\b/g;
export function isEnglish(text) {
  const t = String(text || "").toLowerCase();
  if (/[^\u0000-\u007f‘’“”–—…]/.test(t)) return false;
  return new Set(t.match(WORDS) || []).size >= 2;
}

export const enName = (item) => NAMES[item.href]?.[0] || item.label;

// Giống findNav nhưng cho câu tiếng Anh. Trang được mở luôn nằm trong danh sách tài khoản được xem.
export function findNavEn(text, sections) {
  const visible = sections.flatMap((s) => s.items);
  const t = norm(text).replace(START, "");
  if (!t || t.length > 120) return null;
  const verb = t.match(VERB);
  const body = verb ? t.slice(verb[0].length) : t;
  const hits = [];
  for (const [href, names] of Object.entries(NAMES)) {
    for (const n of names.map(norm)) {
      const at = ` ${body} `.indexOf(` ${n} `);
      if (at >= 0) hits.push({ href, start: at, end: at + n.length });
    }
  }
  const size = (h) => h.end - h.start;
  // "dashboard", "page" đứng cuối chỉ là từ đệm khi đã có tên trang khác.
  const real = hits.some((h) => h.href !== "/") ? hits.filter((h) => h.href !== "/") : hits;
  const kept = real.filter((h) => !real.some((o) => size(o) > size(h) && o.start < h.end && h.start < o.end));
  let rest = ` ${body} `;
  kept.forEach((h) => {
    rest = rest.slice(0, h.start + 1) + " ".repeat(size(h)) + rest.slice(h.end + 1);
  });
  const left = rest.replace(FILLER, " ").replace(/\s+/g, " ").trim();
  if (!kept.length) return verb && !left && /\b(?:page|report|reports|dashboard|kpi)\b/.test(body) ? { kind: "choose", items: [] } : null;
  if (ASKING.test(left) || (verb ? left.split(" ").length > 2 : left)) return null;
  const hrefs = [...new Set(kept.map((h) => h.href))];
  const items = hrefs.map((h) => visible.find((i) => i.href === h)).filter(Boolean);
  if (items.length === 1) return { kind: "open", item: items[0] };
  if (items.length > 1) return { kind: "choose", items };
  return { kind: "blocked", items: [] };
}

export const EN_TEXT = {
  saved: (t) => `Got it, I'll remember: ${t}.`,
  what: "What would you like me to remember? For example: \"Remember that the review is on Monday at 9\".",
  secret: "Sorry, I don't store passwords or secret codes. Please keep them somewhere safer.",
  go: (m) => `Tap the button below for directions to **${m.to}** from ${m.from ? `**${m.from}**` : "your current location"}.`,
  find: (m) => `Tap the button below to see **${m.q}** on Google Maps, with addresses, phone numbers, ratings and directions.`,
  event: (when, title) => `Here it is: **${title}**, ${when}. Tap a button below to add it to your calendar.`,
  guess: " I assumed the afternoon. If you meant the morning, please ask again with \"am\".",
  past: "That time has already passed. Please ask again with a later date or time.",
  bad: "I couldn't find that date on the calendar. Please ask again with the right date.",
  change: "I can't change or delete events in your calendar. Please do that in your calendar app, or ask me to schedule a new one.",
  notes: (list) => (list.length ? `Here is what I remember for you:\n${list.map((n) => `- ${n.text}`).join("\n")}` : "You haven't asked me to remember anything yet."),
  forgot: (t) => `Done, I've forgotten: ${t}.`,
  noMatch: "I couldn't find exactly one matching note. You can pick what to forget from the list.",
  open: (item) => `Sure, opening ${enName(item)} for you.`,
  choose: "Which page would you like me to open?",
  blocked: "Sorry, your account can't open that page. You can view the pages below.",
};

export function aboutEmmaEn(question) {
  const q = norm(question);
  if (q.length > 80) return "";
  if (/\bare you (?:a |an )?(?:real|human|person|robot|bot|ai|machine)\b/.test(q)) return `I'm an AI assistant, not a real person. I'm ${EMMA}, and I help you view the Business Division's reports and figures.`;
  if (/\b(?:who are you|what is your name|what s your name|whats your name|your name|introduce yourself)\b/.test(q))
    return `I'm ${EMMA}, the assistant of the Business Division at Galaxy Pay. I can open reports, look up figures and answer questions. How can I help you?`;
  return "";
}

// Thêm vào cuối hướng dẫn cho AI khi người dùng dùng tiếng Anh.
export const EN_PROMPT = `

LANGUAGE (overrides every language rule above): the user is speaking English. Reply ONLY in clear, natural English. Do not use "Dạ", "ạ", "em" or "anh/chị"; say "I" and "you". Translate report and product names into English. Write numbers in English format: "192,1 tỷ" becomes "192.1 billion VND", "13.897 tỷ" becomes "13,897 billion VND". Your answer may be read aloud, so prefer short sentences and avoid tables unless the user asks for one. Keep every internal-data restriction above.`;

export const EN_SORRY = "Sorry, I can't answer that in English right now. Please try again in a moment, or type your question in Vietnamese.";
