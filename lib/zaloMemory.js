// Trí nhớ của bot Zalo, tách khỏi trí nhớ trên web để điều dặn riêng không lộ ra nhóm.
// Ngữ cảnh: theo từng người trong từng nhóm, tự hết sau 24 giờ. Điều dặn: chung cho cả nhóm.
import "server-only";
import { supabase } from "@/lib/supabase";
import { supabaseWriter } from "@/lib/supabaseAdmin";
import { readKey, removeKeys, writeKey } from "@/lib/userStore";
import { addNote, loadNotes, removeNote } from "@/lib/emmaStore";
import { matchNotes } from "@/lib/emmaMemory";

const TTL = 24 * 3600 * 1000;
const TURNS = 10; // 5 câu hỏi và 5 câu trả lời
const LEN = 1500;
const PREFIX = "zalo_chat_";
const chatKey = (chatId, userId) => `${PREFIX}${chatId}_${userId}`;
const owner = (chatId) => `zalo:${chatId}`;

export async function loadContext(chatId, userId) {
  const saved = await readKey(chatKey(chatId, userId), null);
  return saved && Date.now() - Date.parse(saved.at) < TTL ? saved.list : [];
}

export async function saveContext(chatId, userId, history, question, answer) {
  const list = [...history, { role: "user", content: question.slice(0, LEN) }, { role: "assistant", content: answer.slice(0, LEN) }];
  await writeKey(chatKey(chatId, userId), { at: new Date().toISOString(), list: list.slice(-TURNS) });
  // Dọn ngữ cảnh đã quá hạn của mọi người.
  if (supabase) {
    await supabaseWriter().from("dashboard_data").delete()
      .like("key", `${PREFIX}%`).lt("data->>at", new Date(Date.now() - TTL).toISOString());
  }
}

export const zaloNotes = (chatId) => loadNotes(owner(chatId));

export async function forgetAll(chatId, userId) {
  await removeNote(owner(chatId), "all");
  await removeKeys([chatKey(chatId, userId)]);
}

const list = (notes) => notes.map((n) => `▸ ${n.text}${n.by ? ` (${n.by} dặn)` : ""}`).join("\n");

// Trả lời câu nhờ nhớ, xem lại, quên. null: không khớp điều nào, để AI trả lời như câu hỏi thường.
export async function zaloMemoryReply(memo, { chatId, by, group }) {
  const id = owner(chatId);
  try {
    if (memo.kind === "save") {
      await addNote(id, memo.text, by);
      return `Dạ, em nhớ rồi ạ: ${memo.text}${group ? "\nCả nhóm mình đều hỏi lại em được điều này nha." : ""}`;
    }
    if (memo.kind === "what") return "Dạ, anh/chị muốn em nhớ điều gì ạ? Ví dụ: “Nhớ giúp anh: họp giao ban thứ Hai 9h”.";
    if (memo.kind === "secret") return "Dạ, em xin phép không lưu mật khẩu hay mã bí mật để giữ an toàn cho mình ạ.";
    const notes = await loadNotes(id);
    if (memo.kind === "forget") {
      const found = matchNotes(notes, memo.query);
      if (found.length === 1) {
        await removeNote(id, found[0].id);
        return `Dạ, em đã quên điều này rồi ạ: ${found[0].text}`;
      }
      if (found.length) return `Dạ, em thấy có ${found.length} điều gần giống nhau, anh/chị nói rõ hơn giúp em nhé:\n${list(found)}`;
      if (!memo.sure) return null;
    }
    if (!notes.length) return `Dạ, ${group ? "nhóm mình" : "anh/chị"} chưa dặn em nhớ điều gì ạ. Nhắn “Nhớ giúp anh: …” là em ghi lại.`;
    return `Dạ, em đang nhớ giúp ${group ? "nhóm mình" : "anh/chị"}:\n${list(notes)}\n\nMuốn em quên điều nào thì nhắn “Quên chuyện …”. Muốn quên hết thì nhắn /quenhet`;
  } catch (e) {
    return `Dạ, em chưa làm được ạ. ${e.message}`;
  }
}
