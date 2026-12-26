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

// iPad đời mới tự nhận là Mac nên phải xem thêm cảm ứng.
export function isIOS() {
  if (typeof navigator === "undefined") return false;
  return /iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
}

export function isTouch() {
  return typeof window !== "undefined" && !!window.matchMedia?.("(pointer: coarse)").matches;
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
    .replace(/\bH([12])\b/g, "nửa năm $1")
    // Chữ viết tắt hay gặp trong báo cáo kinh doanh → đọc nguyên chữ.
    .replace(/\bGMV\b/g, "Gi Em Vi")
    .replace(/\bDT\b/g, "doanh thu")
    .replace(/\bLN\b/g, "lợi nhuận")
    .replace(/\bKH\b/g, "kế hoạch")
    .replace(/\bTH\b/g, "thực hiện")
    .replace(/\bBLĐ\b/g, "ban lãnh đạo")
    .replace(/\bKB([12])\b/g, "khối $1")
    .replace(/\bVN[DĐ]\b/g, "đồng")
    .replace(/\bYoY\b/gi, "so cùng kỳ")
    .replace(/\bMoM\b/gi, "so tháng trước")
    .replace(/\bvs\.?(?=\s)/gi, "so với")
    // Số kiểu Việt Nam: "1.234,5" → "1234 phẩy 5"; "12,5%" → "12 phẩy 5 phần trăm".
    .replace(/(\d)\.(?=\d{3}(\D|$))/g, "$1")
    .replace(/(\d),(\d)/g, "$1 phẩy $2")
    .replace(/(\d)\s*%/g, "$1 phần trăm")
    .replace(/(giảm|tăng|lỗ|lãi)\s*[-+−]\s*(\d)/g, "$1 $2")
    .replace(/\+(\d)/g, "tăng $1")
    .replace(/(^|\s)[-−](\d)/g, "$1âm $2")
    .replace(/\s*(→|=>|->)\s*/g, ", ")
    .replace(/\s*[()]\s*/g, ", ")
    .replace(/\s*\/\s*(tháng|năm|ngày)\b/g, " mỗi $1")
    .replace(/\s*\n+\s*/g, ". ")
    .replace(/([.!?;:,])\s*\.(\s|$)/g, "$1 ")
    .replace(/(\.\s*){2,}/g, ". ")
    .replace(/,\s*([.,])/g, "$1")
    .replace(/(^|[.!?]\s*),\s*/g, "$1")
    .replace(/\s{2,}/g, " ")
    .replace(/[\s,]+$/g, "")
    .trim();
}

// Chia câu ngắn: Chrome hay ngắt giữa chừng với đoạn đọc dài trên ~15 giây.
function chunks(text, max = 140) {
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

// Ưu tiên giọng tự nhiên (Online/Natural/Enhanced) trước giọng cài sẵn.
const PREFERRED = [/HoaiMy/i, /NamMinh/i, /Google/i, /Linh.*(Enhanced|Premium|nâng cao)/i, /Linh/i, /\bAn\b/i];
export function vietnameseVoice() {
  if (!canSpeak()) return null;
  const vi = window.speechSynthesis.getVoices().filter((v) => /^vi([-_]|$)/i.test(v.lang));
  for (const re of PREFERRED) {
    const v = vi.find((x) => re.test(x.name));
    if (v) return v;
  }
  return vi[0] || null;
}

// Chrome nạp danh sách giọng chậm: chờ tối đa ~1,5 giây.
export function voicesReady() {
  if (!canSpeak()) return Promise.resolve([]);
  const now = window.speechSynthesis.getVoices();
  if (now.length) return Promise.resolve(now);
  return new Promise((resolve) => {
    const done = () => resolve(window.speechSynthesis.getVoices());
    window.speechSynthesis.addEventListener?.("voiceschanged", done, { once: true });
    setTimeout(done, 1500);
  });
}

export async function hasVietnameseVoice() {
  await voicesReady();
  return !!vietnameseVoice();
}

export function missingVoiceHelp() {
  const ua = typeof navigator === "undefined" ? "" : navigator.userAgent;
  if (/Windows/i.test(ua))
    return "Máy chưa có giọng đọc tiếng Việt nên đọc sẽ không rõ. Cách thêm: Cài đặt Windows → Thời gian & ngôn ngữ → Giọng nói → Thêm giọng nói → Tiếng Việt, rồi tắt mở lại Chrome.";
  if (/Mac OS X/i.test(ua) && !/iPhone|iPad/i.test(ua))
    return "Máy chưa có giọng đọc tiếng Việt nên đọc sẽ không rõ. Cách thêm: Cài đặt hệ thống → Trợ năng → Nội dung được đọc → Giọng hệ thống → tải giọng Tiếng Việt (Linh), rồi mở lại Chrome.";
  if (/Android/i.test(ua))
    return "Máy chưa có giọng đọc tiếng Việt. Cách thêm: Cài đặt → Chuyển văn bản thành giọng nói → Google → tải gói Tiếng Việt.";
  if (/iPhone|iPad/i.test(ua))
    return "Máy chưa có giọng đọc tiếng Việt. Cách thêm: Cài đặt → Trợ năng → Nội dung được đọc → Giọng nói → Tiếng Việt → tải giọng Linh.";
  return "Máy chưa có giọng đọc tiếng Việt nên đọc có thể không rõ.";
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
    u.rate = 0.9; // chậm hơn một chút cho rõ chữ
    u.pitch = 1;
    u.onend = next;
    u.onerror = () => (my === session ? next() : onEnd?.());
    window.speechSynthesis.speak(u);
  };
  next();
  return true;
}
