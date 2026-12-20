// Giọng nói cho chatbot web, dùng Web Speech API có sẵn trong trình duyệt:
//  - Nhận giọng nói (SpeechRecognition): Chrome, Edge, Safari. Firefox chưa hỗ trợ.
//  - Đọc câu trả lời (speechSynthesis): hầu hết trình duyệt; chất lượng giọng
//    tiếng Việt tùy máy (Chrome "Google Tiếng Việt", Edge "HoaiMy/NamMinh", iOS "Linh").

export function recognitionClass() {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function canListen() {
  return !!recognitionClass();
}

export function canSpeak() {
  return typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
}

const RECOGNITION_ERRORS = {
  "not-allowed": "Trình duyệt chưa cho phép dùng micro. Anh/chị bấm biểu tượng ổ khóa cạnh địa chỉ trang → cho phép Micro rồi thử lại.",
  "service-not-allowed": "Trình duyệt đang chặn nhận giọng nói. Anh/chị thử trên Chrome hoặc Edge.",
  "no-speech": "Em chưa nghe thấy gì, anh/chị bấm micro và nói lại nhé.",
  "audio-capture": "Không tìm thấy micro trên thiết bị.",
  network: "Mất kết nối khi nhận giọng nói, anh/chị thử lại nhé.",
};
export const recognitionErrorText = (code) => RECOGNITION_ERRORS[code] || "Không nhận được giọng nói, anh/chị thử lại nhé.";

// Bỏ định dạng markdown, bảng, link, emoji để đọc lên tự nhiên.
export function toSpeakable(md) {
  return String(md || "")
    .replace(/```[\s\S]*?```/g, " ")
    .split("\n")
    .filter((l) => !/^\s*\|/.test(l) && !/^\s*[-:| ]{3,}\s*$/.test(l))
    .join("\n")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[*_`#>~]+/g, "")
    .replace(/^\s*[-•▸]\s+/gm, "")
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "")
    // Đọc mốc thời gian kiểu báo cáo: "T1-T10/2026" → "tháng 1 đến tháng 10 năm 2026".
    .replace(/\bT(\d{1,2})\s*[-–]\s*T(\d{1,2})\b/g, "tháng $1 đến tháng $2")
    .replace(/\bT(\d{1,2})\b/g, "tháng $1")
    .replace(/(tháng \d{1,2})\/(\d{4})/g, "$1 năm $2")
    .replace(/\bQ([1-4])\b/g, "quý $1")
    .replace(/\s*\n+\s*/g, ". ")
    .replace(/([.!?;:,])\s*\.(\s|$)/g, "$1 ")
    .replace(/(\.\s*){2,}/g, ". ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

// Chia câu ngắn: Chrome hay ngắt giữa chừng với đoạn đọc dài trên ~15 giây.
function chunks(text, max = 180) {
  const parts = text.match(/[^.!?;:]+[.!?;:]*/g) || [text];
  const out = [];
  let cur = "";
  for (const raw of parts) {
    const p = raw.trim();
    if (!p) continue;
    if ((cur + " " + p).trim().length <= max) cur = (cur + " " + p).trim();
    else {
      if (cur) out.push(cur);
      if (p.length <= max) cur = p;
      else {
        const words = p.split(/\s+/);
        cur = "";
        for (const w of words) {
          if ((cur + " " + w).trim().length > max) {
            out.push(cur);
            cur = w;
          } else cur = (cur + " " + w).trim();
        }
      }
    }
  }
  if (cur) out.push(cur);
  return out;
}

const PREFERRED = [/HoaiMy/i, /NamMinh/i, /Google/i, /Linh/i, /An\b/i];
export function vietnameseVoice() {
  if (!canSpeak()) return null;
  const vi = window.speechSynthesis.getVoices().filter((v) => /^vi([-_]|$)/i.test(v.lang));
  for (const re of PREFERRED) {
    const v = vi.find((x) => re.test(x.name));
    if (v) return v;
  }
  return vi[0] || null;
}

let session = 0;

export function stopSpeaking() {
  session++;
  if (canSpeak()) window.speechSynthesis.cancel();
}

// iOS/Safari chỉ cho đọc tự động sau khi người dùng đã bấm: gọi hàm này trong sự kiện bấm.
export function primeSpeech() {
  if (!canSpeak()) return;
  try {
    const u = new SpeechSynthesisUtterance(" ");
    u.volume = 0;
    window.speechSynthesis.speak(u);
  } catch {}
}

// Đọc văn bản; onEnd gọi khi đọc xong hoặc bị dừng.
export function speak(text, { onEnd } = {}) {
  if (!canSpeak()) {
    onEnd?.();
    return false;
  }
  stopSpeaking();
  const my = ++session;
  const list = chunks(toSpeakable(text));
  if (!list.length) {
    onEnd?.();
    return false;
  }
  const voice = vietnameseVoice();
  let i = 0;
  const next = () => {
    if (my !== session) return onEnd?.();
    if (i >= list.length) return onEnd?.();
    const u = new SpeechSynthesisUtterance(list[i++]);
    u.lang = voice?.lang || "vi-VN";
    if (voice) u.voice = voice;
    u.rate = 1.05;
    u.onend = next;
    u.onerror = () => (my === session ? next() : onEnd?.());
    window.speechSynthesis.speak(u);
  };
  next();
  return true;
}
