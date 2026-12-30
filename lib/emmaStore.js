// Trí nhớ của Emma, tách riêng theo từng tài khoản, chỉ máy chủ đọc ghi.
import "server-only";
import { readKey, removeKeys, writeKey } from "@/lib/userStore";
import { cleanMap } from "@/lib/banDo";
import { CHAT_LEN, CHAT_MAX, NOTE_LEN, NOTE_MAX, hasSecret } from "@/lib/emmaMemory";

const chatKey = (u) => `emma_chat_${u}`;
const noteKey = (u) => `emma_notes_${u}`;

export const loadChat = (u) => readKey(chatKey(u), []);
export const loadNotes = (u) => readKey(noteKey(u), []);
export const forgetUser = (u) => removeKeys([chatKey(u), noteKey(u)]);

export async function saveChat(u, chat) {
  const list = (Array.isArray(chat) ? chat : [])
    .filter((m) => m && typeof m.content === "string" && m.content.trim())
    .slice(-CHAT_MAX)
    .map((m) => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: m.content.slice(0, CHAT_LEN),
      ...(m.lang === "en" && { lang: "en" }),
      ...(m.quiet && { quiet: true }),
      ...(typeof m.cal === "string" && /^[\w-]{10,1200}$/.test(m.cal) && { cal: m.cal }),
      ...(cleanMap(m.map) && { map: cleanMap(m.map) }),
    }));
  if (list.length) await writeKey(chatKey(u), list);
  else await removeKeys([chatKey(u)]);
}

export async function addNote(u, value, by = "") {
  const text = String(value || "").replace(/\s+/g, " ").trim().slice(0, NOTE_LEN);
  if (!text) throw new Error("Chưa có nội dung để nhớ.");
  if (hasSecret(text)) throw new Error("Em không lưu mật khẩu hay mã bí mật.");
  const notes = await loadNotes(u);
  if (notes.some((n) => n.text.toLowerCase() === text.toLowerCase())) return notes;
  if (notes.length >= NOTE_MAX) throw new Error(`Em đã nhớ đủ ${NOTE_MAX} điều, cần xóa bớt điều cũ trước.`);
  const next = [...notes, { id: crypto.randomUUID(), text, at: new Date().toISOString(), ...(by && { by: by.slice(0, 60) }) }];
  await writeKey(noteKey(u), next);
  return next;
}

export async function removeNote(u, id) {
  const next = id === "all" ? [] : (await loadNotes(u)).filter((n) => n.id !== id);
  if (next.length) await writeKey(noteKey(u), next);
  else await removeKeys([noteKey(u)]);
  return next;
}
