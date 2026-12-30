import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getEnv, getKnowledge, fetchLiveContext, buildGeneralPrompt, generateAnswer } from "@/lib/assistant";
import { zaloCall, sendText, envList, safeEqual } from "@/lib/zalo";
import { formatZaloAnswer } from "@/lib/zaloFormat";
import { memoryCommand, memoryPrompt } from "@/lib/emmaMemory";
import { ASK, calendarCommand, encodeEvent, whenText } from "@/lib/lich";
import { ASK_MAP, mapCommand, mapLink } from "@/lib/banDo";
import { signLink } from "@/lib/session";
import { forgetAll, loadContext, saveContext, zaloMemoryReply, zaloNotes } from "@/lib/zaloMemory";

const AI_BUSY_REPLY = "Dạ, em đang gặp chút trục trặc khi xử lý câu hỏi, anh/chị hỏi lại giúp em sau ít phút nhé.";

const MEC_ANH_TAI = "Em sẽ méc Anh Tài nha 😅";

const ZALO_STYLE = `

KÊNH TRẢ LỜI — ZALO (ưu tiên cao hơn mọi hướng dẫn trình bày ở trên):
Zalo chỉ hiển thị chữ thường: KHÔNG dùng markdown (không **, #, bảng, \`code\`).

ĐỊNH DẠNG "THẺ TÓM TẮT" — dùng cho mọi câu trả lời có nội dung (hệ thống sẽ tự kẻ khung và in hoa tiêu đề, bạn KHÔNG tự kẻ khung):
TIÊU ĐỀ: <2–6 từ, nêu đúng chủ đề câu hỏi>
<1–2 câu trả lời thẳng vào trọng tâm, giọng nhẹ nhàng, mở đầu bằng "Dạ,">

- <ý chính 1, ngắn gọn>
- <ý chính 2>
- <2–6 ý; nếu cần chia nhóm thì thêm 1 dòng tên nhóm ngắn kết thúc bằng dấu ":" trước các ý>

TÓM LẠI: <1 câu chốt ý hoặc gợi ý hành động>

Ngoại lệ: câu chào hỏi xã giao, cảm ơn, hoặc câu trả lời chỉ 1–2 câu thì trả lời tự nhiên, KHÔNG dùng định dạng thẻ.
Độ dài: cả câu trả lời tối đa khoảng 1.500 ký tự. Câu hỏi lớn thì chọn những ý quan trọng nhất và mời người hỏi hỏi tiếp phần còn lại.
Emoji: không đặt emoji ở dòng TIÊU ĐỀ và TÓM LẠI; trong thân bài tối đa 1–2 cái.

NGÔN TỪ KHÔNG PHÙ HỢP: Nếu tin nhắn có lời xúc phạm, chửi bới, thô tục, quấy rối, miệt thị cá nhân/nhóm người, hoặc cố tình khiêu khích, thì KHÔNG trả lời nội dung câu hỏi. Chỉ đáp 1–2 câu từ chối nhẹ nhàng, lịch sự, xưng "em", mời người hỏi dùng ngôn từ phù hợp, và kết thúc bằng đúng câu: "${MEC_ANH_TAI}"`;

const REFUSALS = [
  "Dạ, câu này có ngôn từ chưa phù hợp nên em xin phép không trả lời ạ. Anh/chị hỏi lại nhẹ nhàng hơn giúp em nhé.",
  "Dạ, em chỉ hỗ trợ khi mình trao đổi bằng ngôn từ lịch sự thôi ạ. Anh/chị diễn đạt lại giúp em nha.",
  "Dạ, em xin phép không phản hồi nội dung này ạ. Mình giữ nhóm làm việc văn minh giúp em nhé.",
];

// Vietnamese profanity/insults incl. common teencode. Ambiguous unaccented words (e.g. "cac", "buoi") are left out.
const BAD_WORDS = [
  "địt", "đụ", "đéo", "đếch", "lồn", "buồi", "cặc", "đĩ", "đcm", "dcm", "đm", "đmm", "dmm", "đkm", "dkm",
  "đcmm", "dcmm", "cmm", "vcl", "vkl", "vcc", "clgt", "dit me", "du ma", "đù má", "đụ má", "mẹ mày", "má mày",
  "óc chó", "chó chết", "đồ chó", "súc vật", "khốn nạn", "mất dạy", "đồ ngu", "thằng ngu", "con ngu", "bot ngu",
  "ngu như bò", "ngu vậy", "ngu thế", "ngu quá", "cút đi", "fuck", "shit", "bitch",
];
const BAD_RE = new RegExp(
  `(?:^|[^\\p{L}\\p{N}])(?:${BAD_WORDS.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?=$|[^\\p{L}\\p{N}])`,
  "iu"
);

const HELLO_BONUS_REPLY = "Dạ, dự án Hello mỗi người được thưởng 1 cái iPhone Duo ạ 😄";

const ANH_TAI_REPLY = "Dạ, anh Tài là anh guộc của em ạ.";
// "tài" is also part of common words (tài chính, tài khoản, tài xế...), so only match it used as a person's name.
const ANH_TAI_RE = new RegExp(
  String.raw`(?:^|[^\p{L}\p{N}])(?:(?:anh|a|sếp|sep|ông|ong|bác|bac)\s+t[àa]i|cao\s+v[ăa]n\s+t[àa]i|t[àa]i\s+cao|t[àa]i\s+l[àa]\s+ai)(?=$|[^\p{L}\p{N}])(?!\s+(?:xế|xe|chính|chinh|khoản|khoan|liệu|lieu|trợ|tro|sản|san|năng|nang|nguyên|nguyen|lộc|loc|lẻ|le)(?:$|[^\p{L}\p{N}]))`,
  "iu"
);

function isAnhTaiQuestion(text) {
  return ANH_TAI_RE.test(text.normalize("NFC").toLowerCase());
}

function isHelloBonusQuestion(text) {
  const t = text.normalize("NFC").toLowerCase();
  return /\bhello\b/.test(t) && /(thưởng|thuong|bonus)/.test(t);
}

function isOffensive(text) {
  return BAD_RE.test(text.normalize("NFC").toLowerCase());
}

function refusal() {
  return `${REFUSALS[Math.floor(Math.random() * REFUSALS.length)]}\n${MEC_ANH_TAI}`;
}

const HELP = `🤖 Trợ lý Khối Kinh doanh — trợ lý kiến thức tổng hợp
Trong nhóm: @tên bot + câu hỏi (hoặc reply tin của bot).

Ví dụ:
• Thanh toán QR khác thanh toán thẻ thế nào?
• Soạn giúp email mời đối tác họp tuần sau
• Dịch đoạn này sang tiếng Anh: ...
• Gợi ý kịch bản chào bán SoftPOS cho quán cà phê
• Biểu phí SoftPOS của Galaxy Pay?

Em nhớ được mấy câu hỏi gần nhất của từng người trong 24 giờ, nên cứ hỏi tiếp tự nhiên ạ.
• Nhớ giúp anh: họp giao ban thứ Hai 9h
• Em nhớ gì về anh?
• Quên chuyện họp giao ban
• Đặt lịch họp giao ban 9h thứ Hai hàng tuần
• Nhắc anh 3h chiều mai gọi khách A
• Chỉ đường đến chợ Bến Thành
• Tìm quán hải sản gần Quận 1
Điều dặn trong nhóm thì cả nhóm cùng thấy. /quenhet để xóa hết.

Số liệu kinh doanh chi tiết: xem trên salereport.vn
/id — xem Chat ID / User ID`;

const seen = new Map();
let botName = null;

function isDuplicate(messageId) {
  if (!messageId) return false;
  if (seen.has(messageId)) return true;
  seen.set(messageId, Date.now());
  if (seen.size > 500) seen.delete(seen.keys().next().value);
  return false;
}

async function getBotName(token) {
  if (botName !== null) return botName;
  try {
    const me = await zaloCall(token, "getMe");
    botName = me?.display_name || me?.account_name || "";
  } catch {
    botName = "";
  }
  return botName;
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function stripMention(text, name) {
  for (const n of [name, getEnv("ZALO_BOT_NAME")].filter(Boolean)) {
    const re = new RegExp(`^\\s*@${escapeRegExp(n)}[\\s,:]*`, "i");
    if (re.test(text)) return text.replace(re, "").trim();
  }
  const cmd = text.match(/^\s*@[^\s/]+[\s,:]+(\/.*)$/s);
  return cmd ? cmd[1].trim() : text.trim();
}

// Soạn lịch kèm đường dẫn để người hỏi tự bấm thêm vào điện thoại.
function calendarReply(plan, origin) {
  if (plan.kind === "ask") return ASK[plan.need]("anh/chị");
  if (plan.kind === "past") return "Dạ, thời điểm này đã qua rồi ạ. Anh/chị nhắn lại giúp em với ngày giờ khác nhé.";
  if (plan.kind === "bad") return "Dạ, em không thấy ngày này trên lịch ạ. Anh/chị kiểm tra lại ngày giúp em nhé.";
  if (plan.kind === "change") return "Dạ, em chưa sửa hay xóa được lịch đã có trên điện thoại ạ. Anh/chị sửa trong ứng dụng lịch, hoặc nhờ em soạn lịch mới nhé.";
  const code = encodeEvent(plan.ev);
  const guess = plan.guess ? "\nEm hiểu là buổi chiều, nếu là buổi sáng thì anh/chị nhắn lại kèm chữ “sáng” giúp em." : "";
  return `Dạ, em soạn lịch xong rồi ạ:\n▸ ${plan.ev.t}\n▸ ${whenText(plan.ev)}${guess}\n\nBấm vào đây để thêm vào lịch điện thoại:\n${origin}/api/lich?d=${code}&s=${signLink(code)}`;
}

function mapReply({ kind, map }) {
  if (kind === "ask") return ASK_MAP("anh/chị");
  if (kind === "go") return `Dạ, đường đến ${map.to} từ ${map.from || "vị trí hiện tại của anh/chị"} đây ạ:\n${mapLink(map)}`;
  return `Dạ, em mở sẵn “${map.q}” trên Google Maps rồi ạ. Anh/chị bấm vào để xem địa chỉ, số điện thoại, điểm đánh giá và chỉ đường nhé:\n${mapLink(map)}`;
}

async function answerQuestion(question, origin, history, chatId) {
  const [knowledge, live, notes] = await Promise.all([
    getKnowledge(),
    fetchLiveContext(question, origin),
    zaloNotes(chatId).catch(() => []),
  ]);
  const systemPrompt = buildGeneralPrompt(knowledge) + ZALO_STYLE;
  const ai = await generateAnswer([...history, { role: "user", content: question.slice(0, 4000) }], systemPrompt, {
    liveContext: live + memoryPrompt(notes),
    claude: true,
  });
  return ai ? { text: formatZaloAnswer(ai), keep: ai } : { text: AI_BUSY_REPLY };
}

async function handleUpdate(raw, token, origin) {
  const update = raw?.result && typeof raw.result === "object" ? raw.result : raw || {};
  const msg = update.message || {};
  const chatId = String(msg.chat?.id ?? "");
  const sender = msg.from || {};
  const userId = String(sender.id ?? "");
  const text = (msg.text || msg.caption || "").trim();
  if (!chatId || sender.is_bot || !text) return;
  if (isDuplicate(String(msg.message_id ?? ""))) return;

  const clean = stripMention(text, await getBotName(token));
  const cmd = clean.startsWith("/") ? clean.slice(1).split(/\s+/)[0].split("@")[0].toLowerCase() : "";
  // Dashboard figures are internal: answer only in allow-listed chats or for admin users.
  const allowed = envList("ZALO_ALLOWED_CHAT_IDS").has(chatId) || envList("ZALO_ADMIN_USER_IDS").has(userId);

  // The Bot API has no real mention/reply-to, so name the asker in text when in a group.
  const askerName = sender.display_name || sender.name || "";
  const reply = (body) =>
    sendText(token, chatId, askerName && chatId !== userId ? `@${askerName}\n${body}` : body);

  if (cmd === "id") {
    const note = allowed ? "" : "\nNhóm/người dùng này chưa được cấp quyền hỏi số liệu.";
    return reply(`Chat ID: ${chatId}\nUser ID của bạn: ${userId}${note}`);
  }
  if (!allowed) {
    return reply(
      `Dạ, nhóm này chưa được cấp quyền hỏi số liệu salereport nên mình chưa trả lời được ạ.\nNhờ quản trị viên thêm Chat ID ${chatId} vào danh sách cho phép (ZALO_ALLOWED_CHAT_IDS).`
    );
  }
  if (!clean || ["help", "start", "trogiup"].includes(cmd)) return reply(HELP);
  if (isOffensive(clean)) return reply(refusal());
  const group = chatId !== userId;
  if (cmd === "quenhet") {
    const done = await forgetAll(chatId, userId).then(() => true, () => false);
    return reply(done ? "Dạ, em đã quên hết những điều đã dặn ở đây rồi ạ." : "Dạ, em chưa xóa được, anh/chị thử lại giúp em sau ít phút nhé.");
  }
  // Đọc trí nhớ bị lỗi thì vẫn trả lời, chỉ là không có ngữ cảnh.
  const history = await loadContext(chatId, userId).catch(() => []);
  const keep = (answer) => saveContext(chatId, userId, history, clean, answer).catch((e) => console.error("Zalo nhớ ngữ cảnh:", e.message));
  const plan = calendarCommand(clean, history);
  if (plan) {
    const body = calendarReply(plan, origin);
    await reply(body);
    return keep(body.split("\n\nBấm vào đây")[0]);
  }
  const memo = memoryCommand(clean);
  if (memo) {
    const body = await zaloMemoryReply(memo, { chatId, by: group ? askerName : "", group });
    if (body) return reply(body);
  }
  const place = memo ? null : mapCommand(clean, history);
  if (place) {
    const body = mapReply(place);
    await reply(body);
    return keep(body.split("\nhttps://")[0]);
  }
  if (isHelloBonusQuestion(clean)) return reply(HELLO_BONUS_REPLY);
  if (isAnhTaiQuestion(clean)) return reply(ANH_TAI_REPLY);

  await zaloCall(token, "sendChatAction", { chat_id: chatId, action: "typing" }).catch(() => {});
  const answer = await answerQuestion(clean, origin, history, chatId);
  await reply(answer.text);
  if (answer.keep) await keep(answer.keep);
}

export async function GET() {
  return new Response("OK");
}

export async function POST(request) {
  const token = getEnv("ZALO_BOT_TOKEN");
  const secret = getEnv("ZALO_WEBHOOK_SECRET");
  if (!token || !secret) return new Response("Zalo bot chưa được cấu hình", { status: 503 });
  if (!safeEqual(request.headers.get("x-bot-api-secret-token") || "", secret)) {
    return new Response("Forbidden", { status: 403 });
  }

  let update;
  try {
    update = await request.json();
  } catch {
    return new Response("Bad request", { status: 400 });
  }

  // Zalo expects a fast 200; the AI answer is generated and sent after responding.
  const job = handleUpdate(update, token, new URL(request.url).origin).catch((e) =>
    console.error("Zalo webhook:", e.message)
  );
  try {
    getCloudflareContext().ctx.waitUntil(job);
  } catch {
    await job;
  }
  return Response.json({ ok: true });
}
