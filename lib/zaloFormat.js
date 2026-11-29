// Formatting for bot answers sent to Zalo, which renders plain text only.
// The model writes a light structure (TIÊU ĐỀ / bullets / TÓM LẠI); the
// frame itself is drawn here so every card looks the same.

export const ZALO_CARD_RULE = "━━━━━━━━━━━━━━";
// Two Zalo messages (2,000 chars each) minus room for the "@name" line and frame.
export const ZALO_ANSWER_MAX = 3600;

const MORE_HINT = "👉 Anh/chị hỏi tiếp để em nói thêm nhé.";

// Zalo renders plain text only.
export function toPlain(text) {
  return text
    .replace(/```[a-zA-Z]*\n?/g, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/^[ \t]*[-*][ \t]+/gm, "• ")
    .replace(/`/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Trim to `max` characters at a line (or word) boundary and invite a follow-up.
export function capLength(text, max = ZALO_ANSWER_MAX) {
  if (text.length <= max) return text;
  const room = max - MORE_HINT.length - 3;
  let cut = text.lastIndexOf("\n", room);
  if (cut < room * 0.6) cut = text.lastIndexOf(" ", room);
  if (cut <= 0) cut = room;
  return `${text.slice(0, cut).trimEnd()}\n…\n${MORE_HINT}`;
}

const TITLE_RE = /^[ \t]*(?:[•▸*\-\p{Extended_Pictographic}\uFE0F][ \t]*)*TIÊU ĐỀ[ \t]*[:：][ \t]*(.+)$/imu;
const SUMMARY_RE = /^[ \t]*(?:[•▸*\-\p{Extended_Pictographic}\uFE0F][ \t]*)*TÓM LẠI[ \t]*[:：][ \t]*/gimu;

// Turn a model answer into a framed "summary card":
//   ━━━━━━━━━━━━━━
//   TITLE
//   ━━━━━━━━━━━━━━
//   body with ▸ bullets
//   Tóm lại: …
//   ━━━━━━━━━━━━━━
// Answers without a TIÊU ĐỀ line (greetings, one-liners) stay as plain text.
export function formatZaloAnswer(raw) {
  const text = toPlain(raw || "");
  const m = text.match(TITLE_RE);
  if (!m) return capLength(text.replace(SUMMARY_RE, "Tóm lại: "));

  const title = m[1]
    .replace(/[\p{Extended_Pictographic}\uFE0F]/gu, "")
    .trim()
    .replace(/[.:：\s]+$/, "")
    .toLocaleUpperCase("vi");
  let body = text.replace(m[0], "").trim();
  body = body
    .replace(SUMMARY_RE, "Tóm lại: ")
    .replace(/^[ \t]*[•▪◦\-*][ \t]+/gm, "▸ ")
    .replace(/\n{3,}/g, "\n\n");

  const frameLen = (ZALO_CARD_RULE.length + 1) * 3 + title.length + 1;
  body = capLength(body, ZALO_ANSWER_MAX - frameLen);
  return [ZALO_CARD_RULE, title, ZALO_CARD_RULE, body, ZALO_CARD_RULE].join("\n");
}
