// Hiểu câu nhờ đặt lịch bằng luật cố định (không nhờ AI đoán ngày giờ).
// Giờ Việt Nam luôn là UTC+7 nên tính trực tiếp trên mốc phút.
const DAY = 1440;
const TZ = 420;
const HOUR = 60;

// Bỏ dấu từng chữ, giữ nguyên độ dài để cắt đúng chỗ trên câu gốc.
const fold = (s) => [...s].map((c) => {
  const f = c.toLowerCase().replace("đ", "d").normalize("NFD")[0];
  return f.length === c.length ? f : c;
}).join("");

// Câu có dấu thì chữ phải đúng dấu: "sang" không phải "sáng", "này" không phải "nay".
const FORMS = {
  nay: "nay", mai: "mai", mot: "mốt", kia: "kia", sang: "sáng", trua: "trưa", chieu: "chiều", toi: "tối tới", dem: "đêm",
  hai: "hai", ba: "ba", tu: "tư từ", nam: "năm", sau: "sáu sau", bay: "bảy bẩy", thu: "thứ", ngay: "ngày", thang: "tháng",
  gio: "giờ", tuan: "tuần", hom: "hôm", den: "đến", chu: "chủ chúa", nhat: "nhật", moi: "mỗi", hang: "hàng hằng", ca: "cả",
  nua: "nữa nửa", tieng: "tiếng", phut: "phút", ruoi: "rưỡi", kem: "kém", buoi: "buổi", vao: "vào", luc: "lúc", trong: "trong",
};
const B = "(?<![\\p{L}\\p{N}])";
const E = "(?![\\p{L}\\p{N}])";
const PART = "(?:buoi )?(?<!an )(sang|trua|chieu|toi|dem)";
const MIN = `(?:(\\d{2})(?!\\d)|\\s?(\\d{1,2})\\s?(?:p|phut)${E}|\\s(\\d{2})(?=\\s*(?:$|[|,.;–-]|(?:sang|trua|chieu|toi|den|mai|ngay|thu|hom|t[2-7]|cn|chu nhat)${E}))|\\s?(ruoi)|\\s?kem (\\d{1,2})(?:\\s?phut)?)?`;
const T = `(\\d{1,2})(?:\\s?(?:gio|h|g)${MIN}|:(\\d{2}))${E}`;
const PRE = "(?:(?:vao|luc|tu|hoi) )*";
const WD = "(?:thu\\s?(2|3|4|5|6|7|hai|ba|tu|nam|sau|bay)|t([2-7])|(chu nhat|cn))";
const DM = "(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}|\\d{2}))?(?![\\d/])";
const WHO = "(?:anh|chi|minh|toi|em|a|c)";
const LEAD = `^(?:(?:emma|em)(?: oi)?[ ,]+)*(?:${WHO} (?:muon|can|nho)(?: em)? )?(?:(?:hay|nho) (?:em )?)?`;
const ADD = new RegExp(`${LEAD}(?:(?:dat|tao|len|them|ghi|luu|book|xep|set|note)(?: (?:giup|gium|dum|ho|cho)(?: ${WHO})?)*(?: (?:mot|1|cai))*(?: (?:lich hen|lich|cuoc hen|hen|nhac hen)(?! su| trinh)${E}|(?= cuoc hop))|hen(?= (?:giup|cho)))`, "u");
const REMIND = new RegExp(`${LEAD}nhac(?: nho| lich| hen)?${E}`, "u");
const HELPWHO = new RegExp(`^ (?:giup|gium|dum|ho|cho)?(?: ?${WHO})?${E}`, "u");
const CHANGE = new RegExp(`${LEAD}(?:xoa|huy|doi|sua|bo)(?: (?:giup|gium|ho|cho)(?: ${WHO})?)? (?:cai )?(?:lich|cuoc hop|cuoc hen)(?! su)${E}`, "u");
const EN_ADD = /^(?:emma[, ]+)?(?:(?:please|can you|could you) )?(?:schedule|book|add|create|set up|set)(?: me)? (?:an? |the )?(?=.*\b(?:meeting|call|appointment|event|lunch|dinner|reminder|calendar)\b)(?:(?:event|appointment|reminder)(?: (?:to|for|called))? )?/;
const EN_REMIND = /^(?:emma[, ]+)?(?:(?:please|can you|could you) )?remind me (?:to |about )?/;
export const TAIL = /(?:[ ,]*(?:nha|nhé|nhe|nghen|ạ|giúp anh|giúp chị|giúp em|được không|duoc khong|được ko|em ơi|please)(?: em| emma)?)*[ .!?]*$/iu;
export const QUESTION = /(?:\?|(?:^|\s)(?:gì|gi|không|khong|ko|chưa|chua|bao nhiêu|mấy giờ|khi nào|nào|thế nào|sao|ra sao))\s*$/iu;
const LINK = /^(?:[\s,.;:–-]|(?:vào|vao|lúc|luc|từ|hồi|là|rằng|cho|ngày|at|on|from|to)(?=\s|$))+|(?:[\s,.;:–-]|(?<=\s)(?:vào|vao|lúc|luc|từ|đến|hồi|ngày|at|on|from))+$/giu;
const WEEK = { hai: 1, ba: 2, tu: 3, nam: 4, sau: 5, bay: 6 };
const EN_WEEK = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const EN_MONTH = "january|february|march|april|may|june|july|august|september|october|november|december";

const minuteOf = (y, m, d) => {
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? t.getTime() / 60000 : null;
};

function to24(h, part) {
  if (h > 23) return null;
  if (part === "pm" || part === "chieu") return h < 12 ? h + 12 : h;
  if (part === "am") return h === 12 ? 0 : h;
  if (part === "trua") return h < 4 ? h + 12 : h;
  if (part === "toi") return h === 12 ? 24 : h < 12 ? h + 12 : h;
  if (part === "dem") return h === 12 ? 24 : h >= 7 && h < 12 ? h + 12 : h;
  return h;
}

// Bản không dấu để tìm ngày giờ, che đi những chữ khác dấu và tên người (chị Mai).
export function readable(raw, forms = FORMS) {
  const f = fold(raw);
  const accented = f !== raw.toLowerCase();
  return f.replace(/[a-z]+/g, (w, i) => {
    const wrong = accented && forms[w] && !forms[w].split(" ").includes(raw.slice(i, i + w.length).toLowerCase());
    const name = w === "mai" && /(?:^| )(?:chi|anh|em|co|ba|ong|ms|mr) $/.test(f.slice(0, i));
    return wrong || name ? "#".repeat(w.length) : w;
  });
}

// Tách ngày, giờ, thời lượng, lặp lại ra khỏi câu; phần còn lại là tên việc.
function extract(input, now) {
  let raw = input;
  let f = readable(raw);
  const take = (pattern, flags = "gu") => {
    for (const m of f.matchAll(new RegExp(pattern, flags))) {
      const span = raw.slice(m.index, m.index + m[0].length).toLowerCase();
      raw = `${raw.slice(0, m.index)} | ${raw.slice(m.index + m[0].length)}`;
      f = `${f.slice(0, m.index)} | ${f.slice(m.index + m[0].length)}`;
      return Object.assign(m, { span });
    }
    return null;
  };
  // "thứ Hai tới" là thứ Hai sắp tới, không phải buổi tối.
  const partOf = (m, i) => (m[i] === "toi" && /tới/.test(m.span) ? null : m[i]);
  const local = now + TZ;
  const today = local - (local % DAY);
  const dow = new Date(today * 60000).getUTCDay();
  const out = {};
  let part = null;
  let m;

  if ((m = take(`${B}(?:hang|moi) (ngay|tuan|thang)${E}|${B}every (day|week|month)\\b|\\b(daily|weekly|monthly)\\b`)))
    out.r = { ngay: "DAILY", day: "DAILY", daily: "DAILY", tuan: "WEEKLY", week: "WEEKLY", weekly: "WEEKLY", thang: "MONTHLY", month: "MONTHLY", monthly: "MONTHLY" }[m[1] || m[2] || m[3]];
  else if (take(`${B}(?:moi|every) (?=thu |t[2-7]|chu nhat|cn|${EN_WEEK.join("|")})`)) out.r = "WEEKLY";
  if (take(`${B}ca ngay${E}|\\ball day\\b`)) out.allday = true;

  if ((m = take(`${B}(?:sau )?(?:(\\d{1,3})\\s?(phut|tieng|gio|h)|(nua) tieng) nua${E}|\\bin (\\d{1,3}|an?|half an) (minutes?|hours?)\\b`))) {
    const n = m[3] || m[4] === "half an" ? 0.5 : /^an?$/.test(m[4]) ? 1 : +(m[1] || m[4]);
    out.start = now + n * (m[2] === "phut" || /^min/.test(m[5]) ? 1 : HOUR);
  }
  if ((m = take(`${B}(?:trong(?: vong)?|keo dai) (?:(\\d{1,2})\\s?(?:h|tieng|gio)(?: (ruoi)|\\s?(\\d{2})(?:\\s?phut)?)?|(\\d{1,3})\\s?(?:p|phut)|(nua) tieng)${E}|${B}(\\d{1,2}) tieng(?: (ruoi))?${E}`)))
    out.len = m[5] ? 30 : m[4] ? +m[4] : +(m[1] || m[6]) * HOUR + (m[2] || m[7] ? 30 : +(m[3] || 0));
  else if ((m = take("\\bfor (\\d{1,3}|an?|one|two|three|half an) (minutes?|hours?)\\b"))) {
    const n = { a: 1, an: 1, one: 1, two: 2, three: 3, "half an": 0.5 }[m[1]] ?? +m[1];
    out.len = n * (m[2].startsWith("h") ? HOUR : 1);
  }

  // ---- ngày ----
  const yearOf = (y) => (y ? (+y < 100 ? 2000 + +y : +y) : null);
  const thisYear = new Date(today * 60000).getUTCFullYear();
  const dayMonth = (d, mo, y) => {
    const year = yearOf(y);
    const at = minuteOf(year || thisYear, +mo, +d);
    return at !== null && !year && at < today ? minuteOf(thisYear + 1, +mo, +d) : at;
  };
  if ((m = take(`${B}(?:tu )?(?:ngay )?${DM}\\s*(?:-|–|den|toi)\\s*(?:ngay )?${DM}`))) {
    out.day = dayMonth(m[1], m[2], m[3] || m[6]);
    out.lastDay = dayMonth(m[4], m[5], m[6]);
    if (out.lastDay !== null && out.lastDay < out.day) out.lastDay = dayMonth(m[4], m[5], thisYear + 1);
  } else if ((m = take(`${B}(?:${PART} )?(?:ngay )?(?!24/7)${DM}`))) {
    part = partOf(m, 1);
    out.day = dayMonth(m[2], m[3], m[4]);
  } else if ((m = take(`${B}(?:${PART} )?(?:ngay )?(\\d{1,2}) thang (\\d{1,2})(?:,? nam (\\d{4}))?${E}`))) {
    part = partOf(m, 1);
    out.day = dayMonth(m[2], m[3], m[4]);
  } else if ((m = take(`\\b(?:on )?(?:(${EN_MONTH}) (?:the )?(\\d{1,2})(?:st|nd|rd|th)?|(?:the )?(\\d{1,2})(?:st|nd|rd|th)? (?:of )?(${EN_MONTH}))(?:,? (\\d{4}))?\\b`))) {
    out.day = dayMonth(m[2] || m[3], EN_MONTH.split("|").indexOf(m[1] || m[4]) + 1, m[5]);
  } else if ((m = take(`${B}(?:${PART} )?${WD}(?: (?:nay|toi|sau)(?!\\s?\\d))?(?: ${PART})?${E}`)) || (m = take(`\\b(?:on )?(?:next |this )?(${EN_WEEK.join("|")})(?: (morning|afternoon|evening))?\\b`))) {
    const en = EN_WEEK.indexOf(m[1]);
    const wd = en >= 0 ? en : m[4] ? 0 : WEEK[m[2]] ?? +(m[2] || m[3]) - 1;
    part = en >= 0 ? { morning: "sang", afternoon: "chieu", evening: "toi" }[m[2]] : partOf(m, 1) || partOf(m, 5);
    const week = take(`${B}tuan (nay|sau|toi)${E}`);
    if (week) out.day = today + ((wd + 6) % 7 - (dow + 6) % 7 + (week[1] === "nay" ? 0 : 7)) * DAY;
    else {
      out.day = today + ((wd - dow + 7) % 7) * DAY;
      out.soon = 7;
    }
  } else if ((m = take(`${B}(?:(?:${PART} )?hom nay|${PART} nay|today|tonight|this (morning|afternoon|evening))${E}`))) {
    part = partOf(m, 1) || partOf(m, 2) || (/tonight|evening/.test(m[0]) ? "toi" : /afternoon/.test(m[0]) ? "chieu" : null);
    out.day = today;
  } else if ((m = take(`${B}(?:${PART} )?(?:ngay )?mai(?: ${PART})?${E}|\\btomorrow(?: (morning|afternoon|evening))?\\b`))) {
    part = partOf(m, 1) || partOf(m, 2) || { morning: "sang", afternoon: "chieu", evening: "toi" }[m[3]];
    out.day = today + DAY;
  } else if ((m = take(`${B}(?:${PART} )?ngay (?:mot|kia)${E}`)) || (/mốt/i.test(raw) && (m = take(`${B}(?:${PART} )?mot${E}`)))) {
    part = partOf(m, 1);
    out.day = today + 2 * DAY;
  } else if ((m = take(`${B}(\\d{1,2}) ngay nua${E}`))) out.day = today + +m[1] * DAY;
  else if ((m = take(`${B}(?:${PART} )?ngay (\\d{1,2})${E}(?!\\s?(?:h|gio|:))`))) {
    part = partOf(m, 1);
    const d = new Date(today * 60000);
    for (let i = 0; i < 3 && !(out.day >= today); i++) {
      const n = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + i, 1));
      out.day = minuteOf(n.getUTCFullYear(), n.getUTCMonth() + 1, +m[2]);
    }
  }
  if (out.day === null) out.bad = true;

  // ---- giờ ----
  const mins = (a, i) => (a[i + 4] ? -+a[i + 4] : a[i + 3] ? 30 : +(a[i] || a[i + 1] || a[i + 2] || a[i + 5] || 0));
  const clock = (h, mi, p) => {
    const p2 = p || part;
    const hour = to24(+h, p2);
    if (hour === null || Math.abs(mi) > 59) return null;
    // "3h" không nói buổi: hiểu là chiều và báo rõ để người dùng kiểm tra.
    if (!p2 && +h >= 1 && +h <= 5) {
      out.guess = true;
      return (hour + 12) * HOUR + mi;
    }
    return hour * HOUR + mi;
  };
  let from = null;
  let to = null;
  if ((m = take("\\b(?:at |from )?(\\d{1,2})(?::(\\d{2}))?\\s?([ap])\\.?m\\b\\.?(?: ?(?:to|until|-) ?(\\d{1,2})(?::(\\d{2}))?\\s?([ap])\\.?m\\b\\.?)?"))) {
    from = clock(m[1], +(m[2] || 0), `${m[3]}m`);
    if (m[4]) to = clock(m[4], +(m[5] || 0), `${m[6]}m`);
  } else if ((m = take(`${B}${PRE}(?:${PART} )?(\\d{1,2})(?:\\s?(?:gio|h|g)${MIN}|:(\\d{2}))?(?: ${PART})?\\s*(?:-|–|den|toi)\\s*${T}(?: ${PART})?${E}`))) {
    const p2 = partOf(m, 17);
    const p1 = m[1] || (m[9] && !(m[9] === "toi" && !/tối/.test(m.span)) ? m[9] : null);
    from = clock(m[2], mins(m, 3), p1 || (+m[2] <= +m[10] ? p2 : "none"));
    to = clock(m[10], mins(m, 11), p2 || p1);
  } else if ((m = take(`${B}${PRE}(?:${PART} )?${T}(?: ${PART})?${E}`))) {
    from = clock(m[2], mins(m, 3), partOf(m, 1) || partOf(m, 9));
  } else if ((m = take("\\bat (\\d{1,2})(?::(\\d{2}))?(?: o'?clock)?(?![\\d:])|\\b(\\d{1,2}) o'?clock\\b"))) from = clock(m[1] || m[3], +(m[2] || 0), null);
  else if (take("\\b(?:at )?noon\\b")) from = 12 * HOUR;
  if (from !== null) {
    out.time = from;
    if (to !== null) {
      while (to <= from) to += to + 12 * HOUR > from && to < 12 * HOUR ? 12 * HOUR : DAY;
      out.len = to - from;
    }
  }
  out.any = out.day !== undefined || out.time !== undefined || out.start !== undefined || !!out.allday;
  out.rest = raw.split("|").map((s) => s.replace(LINK, "").trim()).filter(Boolean).join(" ");
  return out;
}

const EXAMPLE = "họp giao ban 9h thứ Hai";
export const ASK = {
  all: (you) => `Dạ, ${you} muốn đặt lịch việc gì, ngày nào, mấy giờ ạ? Ví dụ: “${EXAMPLE}”.`,
  day: (you) => `Dạ, ${you} muốn đặt lịch vào ngày nào ạ?`,
  time: (you) => `Dạ, ${you} muốn đặt lịch lúc mấy giờ ạ? Nếu bận cả ngày thì nhắn “cả ngày” giúp em.`,
};
export const ASK_EN = { all: "What should I schedule, and when? For example: \"meeting with HDBank on Monday at 9 am\".", day: "What day should I put it on?", time: "What time should it start?" };
const ASKED = /đặt lịch (?:việc gì, ngày nào, mấy giờ|vào ngày nào|lúc mấy giờ) ạ\?|What (?:should I schedule|day should I put|time should it start)/;
const ASKED_ALL = /đặt lịch việc gì|What should I schedule/;
export const NO = /^(?:thôi|khỏi|không|ko|no|never mind|bỏ qua)(?![\p{L}])/iu;

const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

// history: các tin trước đó, để ghép câu trả lời khi Emma vừa hỏi thêm ngày hoặc giờ.
// Trả về { kind: "event", ev, guess } | { kind: "ask", need } | past | bad | change | null.
export function calendarCommand(input, history = [], nowMs = Date.now()) {
  const now = Math.floor(nowMs / 60000);
  const tidy = (s) => String(s || "").normalize("NFC").replace(/[|\s]+/g, " ").trim();
  let text = tidy(input);
  if (!text || text.length > 400) return null;
  const starts = (s) => [ADD, REMIND, CHANGE, EN_ADD, EN_REMIND].some((r) => r.test(fold(s)));
  if (!starts(text)) {
    let i = history.length - 1;
    if (i < 1 || history[i].role !== "assistant" || !ASKED.test(history[i].content) || (NO.test(text) || QUESTION.test(text) ? true : !extract(text, now).any && !(ASKED_ALL.test(history[i].content) && text.length <= 120))) return null;
    for (; i >= 1 && history[i].role === "assistant" && ASKED.test(history[i].content); i -= 2) text = `${tidy(history[i - 1].content).replace(TAIL, "")} , ${text}`;
  }
  text = text.replace(TAIL, "");
  const f = fold(text);
  if (CHANGE.test(f)) return QUESTION.test(text) ? null : { kind: "change" };
  const en = !/[^\u0000-\u007f‘’“”–—]/.test(text) && (EN_ADD.test(f) || EN_REMIND.test(f));
  const remind = EN_REMIND.test(f) || (!ADD.test(f) && REMIND.test(f));
  const head = f.match(en ? (EN_REMIND.test(f) ? EN_REMIND : EN_ADD) : ADD.test(f) ? ADD : REMIND);
  if (!head) return null;
  let rest = text.slice(head[0].length);
  if (!en) {
    const who = fold(rest).match(HELPWHO);
    // "cho anh Nam" là tên người, giữ lại trong tên việc.
    if (who && !/t[ốớ]i$/i.test(rest.slice(0, who[0].length)) && !/^\s*\p{Lu}/u.test(rest.slice(who[0].length))) rest = rest.slice(who[0].length);
  }
  const x = extract(rest, now);
  if (remind && !x.any) return null;
  if (!x.any && QUESTION.test(text)) return null;
  const done = (o) => ({ ...o, en });
  if (!x.any && !x.rest) return done({ kind: "ask", need: "all" });
  if (x.bad) return done({ kind: "bad" });

  let start = x.start;
  let allday = false;
  let len = x.len || (remind ? 30 : 60);
  if (start === undefined) {
    const today = now + TZ - ((now + TZ) % DAY);
    let { day } = x;
    if (day === undefined && x.time !== undefined && (remind || x.r === "DAILY")) day = today + (today + x.time - TZ <= now ? DAY : 0);
    if (day === undefined) return done({ kind: "ask", need: "day" });
    if (x.time === undefined) {
      if (!x.allday && x.lastDay == null) return done({ kind: "ask", need: "time" });
      allday = true;
      start = day;
      len = (x.lastDay != null ? x.lastDay - day : 0) + DAY;
      if (day < today) return done({ kind: "past" });
    } else {
      start = day + x.time - TZ;
      if (start <= now && x.soon) start += 7 * DAY;
      if (start <= now) return done({ kind: "past" });
      // Vừa có giờ vừa kéo dài nhiều ngày: tính đến hết ngày cuối.
      if (x.lastDay != null && x.lastDay > day) len = x.lastDay + DAY - TZ - start;
    }
  }
  const title = cap(x.rest.replace(/\s+/g, " ").trim()).slice(0, 120) || (en ? "Appointment" : "Lịch hẹn");
  return done({ kind: "event", guess: !!x.guess, ev: { t: title, s: start, e: start + len, a: allday, r: x.r || "", m: remind ? 0 : 30 } });
}

// ---- hiển thị và đường dẫn ----
const two = (n) => String(n).padStart(2, "0");
const wall = (min) => new Date(min * 60000);
const DOW = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];

export function whenText(ev, en = false) {
  const off = ev.a ? 0 : TZ;
  const a = wall(ev.s + off);
  const b = wall(ev.e + off - (ev.a ? DAY : 0));
  const day = (d) => (en ? `${cap(EN_WEEK[d.getUTCDay()])}, ${d.getUTCDate()} ${cap(EN_MONTH.split("|")[d.getUTCMonth()])} ${d.getUTCFullYear()}` : `${DOW[d.getUTCDay()]}, ${two(d.getUTCDate())}/${two(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`);
  const time = (d) => `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`;
  const same = day(a) === day(b);
  const sep = en ? "to" : "đến";
  const text = ev.a
    ? same ? `${day(a)}, ${en ? "all day" : "cả ngày"}` : `${day(a)} ${sep} ${day(b)}`
    : same ? `${day(a)}, ${time(a)} ${sep} ${time(b)}` : `${day(a)}, ${time(a)} ${sep} ${day(b)}, ${time(b)}`;
  const rep = { DAILY: ["lặp lại hằng ngày", "every day"], WEEKLY: ["lặp lại hằng tuần", "every week"], MONTHLY: ["lặp lại hằng tháng", "every month"] }[ev.r];
  return rep ? `${text}, ${rep[en ? 1 : 0]}` : text;
}

const stamp = (min, allday) => wall(min).toISOString().replace(/[-:]|\.\d+/g, "").slice(0, allday ? 8 : 16);

export function googleLink(ev) {
  const q = new URLSearchParams({ action: "TEMPLATE", text: ev.t, dates: `${stamp(ev.s, ev.a)}/${stamp(ev.e, ev.a)}`, ctz: "Asia/Ho_Chi_Minh" });
  if (ev.r) q.set("recur", `RRULE:FREQ=${ev.r}`);
  return `https://calendar.google.com/calendar/render?${q}`;
}

export function encodeEvent(ev) {
  const bytes = new TextEncoder().encode(JSON.stringify([ev.t, ev.s, ev.e, ev.a ? 1 : 0, ev.r, ev.m]));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeEvent(code) {
  try {
    if (typeof code !== "string" || code.length > 1200) return null;
    const bytes = Uint8Array.from(atob(code.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    const [t, s, e, a, r, m] = JSON.parse(new TextDecoder().decode(bytes));
    const ok = typeof t === "string" && t && t.length <= 120 && [s, e, m].every(Number.isInteger) && e > s && s > 0 && e < 1e8 && ["", "DAILY", "WEEKLY", "MONTHLY"].includes(r);
    return ok ? { t, s, e, a: !!a, r, m } : null;
  } catch {
    return null;
  }
}

// Tệp lịch chuẩn cho iPhone, Outlook và các ứng dụng lịch khác.
export function icsFile(ev, id) {
  const esc = (s) => s.replace(/[\r\n]+/g, " ").replace(/[\\;,]/g, "\\$&");
  const cut = (line) => {
    const out = [""];
    let size = 0;
    for (const c of line) {
      const n = new TextEncoder().encode(c).length;
      if (size + n > 73) {
        out.push(" ");
        size = 1;
      }
      out[out.length - 1] += c;
      size += n;
    }
    return out.join("\r\n");
  };
  const at = (name, min) => (ev.a ? `${name};VALUE=DATE:${stamp(min, true)}` : `${name}:${stamp(min)}`);
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Galaxy Pay//Emma//VI", "METHOD:PUBLISH", "BEGIN:VEVENT",
    `UID:${id}@salereport.vn`, `DTSTAMP:${stamp(Math.floor(Date.now() / 60000))}`, at("DTSTART", ev.s), at("DTEND", ev.e),
    ...(ev.r ? [`RRULE:FREQ=${ev.r}`] : []),
    `SUMMARY:${esc(ev.t)}`,
    ...(ev.a ? [] : ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(ev.t)}`, `TRIGGER:${ev.m ? `-PT${ev.m}M` : "PT0S"}`, "END:VALARM"]),
    "END:VEVENT", "END:VCALENDAR", "",
  ].map(cut).join("\r\n");
}
