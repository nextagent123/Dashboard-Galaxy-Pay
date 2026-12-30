"use client";

import { useState, useRef, useEffect, useCallback, useEffectEvent, useTransition } from "react";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import { VOICE_LANG, canListen, canSpeak, hasVoice, missingVoiceHelp, primeSpeech, isIOS, isTouch, recognitionClass, recognitionErrorText, speak, stopSpeaking } from "@/lib/voice";
import { findNav } from "@/lib/chatNav";
import { EN_TEXT, enName, findNavEn, isEnglish } from "@/lib/chatEn";
import { EMMA, EMMA_ROLE, callOf, topPages } from "@/lib/emma";
import { useAuth } from "./AuthProvider";
import { useVisibleNav } from "./Sidebar";
import EmmaHome, { PathIcon } from "./chat/EmmaHome";
import EmmaMemory from "./chat/EmmaMemory";
import useMemory from "./chat/useMemory";
import { matchNotes, memoryCommand } from "@/lib/emmaMemory";
import { ASK, ASK_EN, calendarCommand, decodeEvent, encodeEvent, googleLink, whenText } from "@/lib/lich";
import { ASK_MAP, ASK_MAP_EN, mapCommand, mapLink } from "@/lib/banDo";
import EmmaRing, { EMMA_STATES } from "./chat/EmmaRing";
import "./chat/chat.css";

const BOOK = { title: "Đặt lịch", sub: "Thêm lịch vào điện thoại", prompt: "Đặt lịch" };
const SUGGESTIONS = [
  BOOK,
  { title: "Tổng quan kinh doanh", sub: "Lũy kế năm nay đến đâu?", prompt: "Tổng quan kinh doanh" },
  { title: "Tiến độ KPI", sub: "GMV, doanh thu, lợi nhuận", prompt: "Tiến độ KPI" },
  { title: "Biểu phí dịch vụ", sub: "Các dịch vụ của Galaxy Pay", prompt: "Biểu phí dịch vụ" },
  { title: "SoftPOS là gì?", sub: "Khác POS truyền thống ra sao", prompt: "SoftPOS là gì?" },
];

// Khung chat thu về góc: chỉ dùng transform và opacity.
const MOVE = { duration: 400, easing: "cubic-bezier(0.22, 0.8, 0.24, 1)" };
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function renderMarkdown(text) {
  if (!text) return null;
  const lines = text.split("\n");
  const elements = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (/^#{1,3}\s/.test(line)) {
      const level = line.match(/^(#{1,3})/)[1].length;
      const content = line.replace(/^#{1,3}\s+/, "");
      elements.push(
        <div key={i} className={`cb-md-h${level}`}>
          {inlineFormat(content)}
        </div>
      );
    } else if (/^[•\-\*]\s/.test(line)) {
      const items = [];
      while (i < lines.length && /^[•\-\*]\s/.test(lines[i])) {
        items.push(lines[i].replace(/^[•\-\*]\s+/, ""));
        i++;
      }
      elements.push(
        <ul key={`list-${i}`} className="cb-md-list">
          {items.map((item, j) => (
            <li key={j}>{inlineFormat(item)}</li>
          ))}
        </ul>
      );
      continue;
    } else if (/^\d+[\.\)]\s/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+[\.\)]\s/.test(lines[i])) {
        items.push(lines[i].replace(/^\d+[\.\)]\s+/, ""));
        i++;
      }
      elements.push(
        <ol key={`list-${i}`} className="cb-md-list cb-md-ol">
          {items.map((item, j) => (
            <li key={j}>{inlineFormat(item)}</li>
          ))}
        </ol>
      );
      continue;
    } else if (line.trim() === "---" || line.trim() === "—") {
      elements.push(<hr key={i} className="cb-md-hr" />);
    } else if (line.trim() === "") {
      elements.push(<div key={i} className="cb-md-spacer" />);
    } else {
      elements.push(
        <div key={i} className="cb-md-p">
          {inlineFormat(line)}
        </div>
      );
    }
    i++;
  }

  return <div className="cb-md">{elements}</div>;
}

function inlineFormat(text) {
  const parts = [];
  let remaining = text;
  let key = 0;

  while (remaining.length > 0) {
    const boldMatch = remaining.match(/\*\*(.+?)\*\*/);
    const italicMatch = remaining.match(/(?<!\*)\*([^*]+?)\*(?!\*)/);
    const codeMatch = remaining.match(/`([^`]+?)`/);

    let firstMatch = null;
    let firstIdx = remaining.length;

    if (boldMatch && boldMatch.index < firstIdx) {
      firstMatch = { type: "bold", match: boldMatch };
      firstIdx = boldMatch.index;
    }
    if (italicMatch && italicMatch.index < firstIdx) {
      firstMatch = { type: "italic", match: italicMatch };
      firstIdx = italicMatch.index;
    }
    if (codeMatch && codeMatch.index < firstIdx) {
      firstMatch = { type: "code", match: codeMatch };
      firstIdx = codeMatch.index;
    }

    if (!firstMatch) {
      parts.push(remaining);
      break;
    }

    if (firstIdx > 0) {
      parts.push(remaining.slice(0, firstIdx));
    }

    const m = firstMatch.match;
    if (firstMatch.type === "bold") {
      parts.push(<strong key={key++}>{m[1]}</strong>);
    } else if (firstMatch.type === "italic") {
      parts.push(<em key={key++}>{m[1]}</em>);
    } else if (firstMatch.type === "code") {
      parts.push(<code key={key++} className="cb-md-code">{m[1]}</code>);
    }

    remaining = remaining.slice(firstIdx + m[0].length);
  }

  return parts;
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  }
  return (
    <button type="button" className="cb-action-btn" onClick={copy} aria-label="Sao chép câu trả lời">
      {copied ? (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
      ) : (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" /></svg>
      )}
      <span>{copied ? "Đã chép" : "Sao chép"}</span>
    </button>
  );
}

const VOICE_EN = VOICE_LANG.startsWith("en");
const EN_NOTE = VOICE_EN ? " tiếng Anh" : "";
// Chỉ đọc thành tiếng những câu đúng ngôn ngữ của giọng đọc.
const speakable = (lang) => (VOICE_EN ? lang === "en" : lang !== "en");
const QUIET_MS = 2000; // im lặng sau khi đã nói → coi như nói xong
const NO_SPEECH_MS = 8000; // bật micro mà chưa nghe thấy gì
const MAX_LISTEN_MS = 60000;

export default function ChatBot() {
  const { user, allowedRoutes } = useAuth();
  const call = callOf(user);
  const sections = useVisibleNav();
  const router = useRouter();
  const [opening, startOpening] = useTransition();
  const restricted = !!allowedRoutes;
  // closed: chỉ còn nút ở góc; center: khung chào giữa màn hình; corner: khung chat ở góc.
  // Khung chào hiện mỗi lần đăng nhập hoặc tải lại trang; chuyển giữa các báo cáo thì không.
  const [view, setView] = useState("center");
  const open = view !== "closed";
  const center = view === "center";
  const [messages, setMessages] = useState([]);
  // Khung chào luôn mở đầu bằng lời chào, dù còn cuộc trò chuyện trước.
  const [fresh, setFresh] = useState(true);
  const [showNotes, setShowNotes] = useState(false);
  const isEmpty = !showNotes && (messages.length === 0 || (center && fresh));
  const welcome = center && isEmpty;
  const panelRef = useRef(null);
  const launcherRef = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const memory = useMemory({ messages, setMessages, busy: loading });
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const abortRef = useRef(null);

  // ---- giọng nói ----
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState("");
  const [speakingIdx, setSpeakingIdx] = useState(null);
  const [autoSpeak, setAutoSpeak] = useState(() => {
    try {
      return canSpeak() && localStorage.getItem("gpChatAutoSpeak") === "1";
    } catch {
      return false;
    }
  });
  const recRef = useRef(null);
  const voiceTurnRef = useRef(false);
  const autoSpeakRef = useRef(autoSpeak);
  useEffect(() => {
    autoSpeakRef.current = autoSpeak;
  }, [autoSpeak]);

  const voiceWarnedRef = useRef(false);
  const speakMsg = useCallback((idx, text) => {
    setSpeakingIdx(idx);
    if (!voiceWarnedRef.current) {
      voiceWarnedRef.current = true;
      hasVoice().then((ok) => {
        if (!ok) setVoiceNote(missingVoiceHelp());
      });
    }
    const ok = speak(text, { onEnd: () => setSpeakingIdx((cur) => (cur === idx ? null : cur)) });
    if (!ok) setSpeakingIdx(null);
  }, []);

  const stopVoice = useCallback(() => {
    recRef.current?.cancel();
    stopSpeaking();
    setSpeakingIdx(null);
  }, []);

  useEffect(() => () => stopVoice(), [stopVoice]);

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  useEffect(() => {
    // Điện thoại: không tự bật bàn phím che mất khung chat.
    if (!open) return;
    if (isTouch()) panelRef.current?.focus({ preventScroll: true });
    else inputRef.current?.focus();
    // Ô nhập đổi chỗ khi khung chào chuyển sang hội thoại nên phải đặt lại focus.
  }, [open, welcome]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 160) + "px";
  }, [input]);

  function newChat() {
    setShowNotes(false);
    stopVoice();
    setVoiceNote("");
    abortRef.current?.abort();
    setMessages([]);
    setInput("");
    setLoading(false);
    inputRef.current?.focus();
  }

  function stop() {
    abortRef.current?.abort();
  }

  async function send(history) {
    const lang = history[history.length - 1].lang;
    setMessages(history);
    setFresh(false);
    setLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;
    let assistantText = "";

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history.slice(-12).map(({ role, content }) => ({ role, content })),
          you: call.you,
          lang,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `Lỗi ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let rafId = null;
      let pendingUpdate = false;

      const flushUpdate = () => {
        pendingUpdate = false;
        const snapshot = assistantText;
        setMessages((prev) => {
          const next = [...prev];
          next[next.length - 1] = { role: "assistant", content: snapshot, lang };
          return next;
        });
      };

      setMessages((prev) => [...prev, { role: "assistant", content: "", lang }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6);
          if (data === "[DONE]") continue;
          try {
            const evt = JSON.parse(data);
            if (evt.text) {
              assistantText += evt.text;
              if (!pendingUpdate) {
                pendingUpdate = true;
                rafId = requestAnimationFrame(flushUpdate);
              }
            }
          } catch {}
        }
      }
      if (rafId) cancelAnimationFrame(rafId);
      flushUpdate();
      if (assistantText && speakable(lang) && (voiceTurnRef.current || autoSpeakRef.current)) speakMsg(history.length, assistantText);
    } catch (err) {
      if (err.name === "AbortError") {
        if (!assistantText) {
          setMessages((prev) => (prev[prev.length - 1]?.role === "assistant" ? prev.slice(0, -1) : prev));
        }
      } else {
        setMessages((prev) => [
          ...prev.filter((m, i) => !(i === prev.length - 1 && m.role === "assistant" && !m.content)),
          { role: "assistant", content: `Dạ, em xin lỗi, đã có lỗi xảy ra: ${err.message}` },
        ]);
      }
    } finally {
      abortRef.current = null;
      voiceTurnRef.current = false;
      setLoading(false);
    }
  }

  function handleSend(e, overrideText, viaVoice = false) {
    e?.preventDefault();
    const text = (overrideText || input).trim();
    if (!text || loading) return;
    stopSpeaking();
    setSpeakingIdx(null);
    if (!viaVoice) {
      recRef.current?.cancel();
      voiceTurnRef.current = false;
    }
    // Nói bằng micro hoặc gõ tiếng Anh thì cả lượt đó dùng tiếng Anh.
    const plan = calendarCommand(text, messages);
    const memo = plan ? null : memoryCommand(text);
    const place = plan || memo ? null : mapCommand(text, messages);
    const lang = (viaVoice && VOICE_EN) || memo?.en || plan?.en || place?.en || isEnglish(text) ? "en" : undefined;
    if (autoSpeak && speakable(lang)) primeSpeech();
    setInput("");
    setVoiceNote("");
    setShowNotes(false);
    if (plan) return book(plan, text, viaVoice, lang);
    if (place) return guide(place, text, viaVoice, lang);
    if (memo && (memo.kind !== "forget" || memo.sure || matchNotes(memory.notes, memo.query).length)) return remember(memo, text, viaVoice, lang);
    const nav = (lang && findNavEn(text, sections)) || findNav(text, sections, messages[messages.length - 1]?.options);
    if (nav) {
      voiceTurnRef.current = false;
      if (nav.kind === "open") return openPage(nav.item, text, viaVoice, lang);
      const blocked = nav.kind === "blocked";
      const options = nav.items.length ? nav.items : topPages(sections);
      const content = lang ? EN_TEXT[nav.kind] : blocked
        ? `Dạ, tài khoản của ${call.you} không mở được trang này ạ. ${call.You} có thể xem các trang dưới đây.`
        : `Dạ, ${call.you} muốn em mở trang nào ạ?`;
      setFresh(false);
      setMessages([...messages, { role: "user", content: text, lang }, { role: "assistant", content, options, lang }]);
      if (speakable(lang) && (viaVoice || autoSpeak)) speakMsg(messages.length + 1, content);
      return;
    }
    send([...messages, { role: "user", content: text, lang }]);
  }

  // Soạn lịch: người dùng bấm nút thì lịch mới vào điện thoại, nên không nói là đã đặt.
  function book(plan, text, viaVoice, lang) {
    const { you } = call;
    let content;
    let cal;
    if (plan.kind === "event") {
      cal = encodeEvent(plan.ev);
      const when = whenText(plan.ev, !!lang);
      content = lang
        ? EN_TEXT.event(when, plan.ev.t) + (plan.guess ? EN_TEXT.guess : "")
        : `Dạ, em soạn lịch xong rồi ạ:\n**${plan.ev.t}**\n${when}\n${plan.guess ? `Em hiểu là buổi chiều, nếu là buổi sáng thì ${you} nhắn lại kèm chữ “sáng” giúp em.\n` : ""}${call.You} bấm nút bên dưới để thêm vào lịch nhé.`;
    } else if (plan.kind === "ask") content = lang ? ASK_EN[plan.need] : ASK[plan.need](you);
    else if (lang) content = EN_TEXT[plan.kind];
    else if (plan.kind === "past") content = `Dạ, thời điểm này đã qua rồi ạ. ${call.You} nhắn lại giúp em với ngày giờ khác nhé.`;
    else if (plan.kind === "bad") content = `Dạ, em không thấy ngày này trên lịch ạ. ${call.You} kiểm tra lại ngày giúp em nhé.`;
    else content = `Dạ, em chưa sửa hay xóa được lịch đã có trên điện thoại ạ. ${call.You} sửa trong ứng dụng lịch, hoặc nhờ em soạn lịch mới nhé.`;
    answer(text, { content, cal }, viaVoice, lang);
  }

  // Chỉ đường, tìm quán: mở Google Maps, Emma không tự đưa địa chỉ.
  function guide({ kind, map }, text, viaVoice, lang) {
    const { you, You } = call;
    let content;
    if (kind === "ask") content = lang ? ASK_MAP_EN : ASK_MAP(you);
    else if (lang) content = EN_TEXT[kind](map);
    else if (kind === "go") content = `Dạ, em có đường đến **${map.to}** từ ${map.from ? `**${map.from}**` : `vị trí hiện tại của ${you}`} rồi ạ. ${You} bấm nút bên dưới nhé.`;
    else content = `Dạ, ${you} bấm nút bên dưới để xem **${map.q}** trên Google Maps nhé. Trong đó có địa chỉ, số điện thoại, điểm đánh giá và nút chỉ đường ạ.`;
    answer(text, { content, map }, viaVoice, lang);
  }

  // Câu trả lời soạn sẵn, không qua AI.
  function answer(text, reply, viaVoice, lang) {
    voiceTurnRef.current = false;
    setFresh(false);
    setMessages([...messages, { role: "user", content: text, lang }, { role: "assistant", lang, quiet: true, ...reply }]);
    if (speakable(lang) && (viaVoice || autoSpeak)) speakMsg(messages.length + 1, reply.content);
  }

  // Ghi nhớ, xem lại, quên: chỉ báo xong khi máy chủ đã lưu.
  async function remember(memo, text, viaVoice, lang) {
    const { you, You } = call;
    const short = you.split("/")[0];
    voiceTurnRef.current = false;
    setFresh(false);
    setLoading(true);
    setMessages((prev) => [...prev, { role: "user", content: text, lang }]);
    let content;
    let list = false;
    try {
      if (memo.kind === "save") {
        await memory.addNote(memo.text);
        content = lang ? EN_TEXT.saved(memo.text) : `Dạ, em nhớ rồi ạ: **${memo.text}**`;
      } else if (memo.kind === "what") {
        content = lang ? EN_TEXT.what : `Dạ, ${you} muốn em nhớ điều gì ạ? Ví dụ: “Nhớ giúp ${short}: họp giao ban thứ Hai 9h”.`;
      } else if (memo.kind === "secret") {
        content = lang ? EN_TEXT.secret : `Dạ, em xin phép không lưu mật khẩu hay mã bí mật để giữ an toàn cho ${you} ạ.`;
      } else if (memo.kind === "list") {
        const notes = await memory.readNotes();
        list = notes.length > 0;
        content = lang
          ? EN_TEXT.notes(notes)
          : list
            ? `Dạ, em đang nhớ giúp ${you}:\n${notes.map((n) => `- ${n.text}`).join("\n")}`
            : `Dạ, ${you} chưa dặn em nhớ điều gì ạ. ${You} nhắn “Nhớ giúp ${short}: …” là em ghi lại.`;
      } else {
        const found = memo.kind === "forget" ? matchNotes(memory.notes, memo.query) : [];
        if (found.length === 1) {
          await memory.removeNote(found[0].id);
          content = lang ? EN_TEXT.forgot(found[0].text) : `Dạ, em đã quên điều này rồi ạ: ${found[0].text}`;
        } else {
          list = true;
          content = lang ? EN_TEXT.noMatch : `Dạ, ${you} chọn điều muốn em quên trong danh sách giúp em nhé.`;
        }
      }
    } catch (e) {
      content = lang ? "Sorry, I couldn't save that. Please try again." : `Dạ, em chưa làm được ạ. ${e.message}`;
    }
    setMessages((prev) => [...prev, { role: "assistant", content, lang, quiet: true, list }]);
    setLoading(false);
    if (speakable(lang) && (viaVoice || autoSpeak)) speakMsg(messages.length + 1, content);
  }

  function regenerate() {
    if (loading) return;
    const lastUser = messages.map((m) => m.role).lastIndexOf("user");
    if (lastUser < 0) return;
    recRef.current?.cancel();
    send(messages.slice(0, lastUser + 1));
  }

  // Bấm micro: nói tiếng Anh (VOICE_LANG), chữ hiện dần trong ô nhập, nói xong tự gửi và đọc câu trả lời.
  // iPhone có thể không báo "nghe xong", nên tự đếm khoảng lặng và tắt micro
  // ngay khi bấm, không chờ trình duyệt.
  function toggleListen() {
    if (recRef.current) {
      if (isIOS()) primeSpeech();
      recRef.current.finish();
      return;
    }
    const Rec = recognitionClass();
    if (!Rec || loading) return;
    stopSpeaking();
    setSpeakingIdx(null);
    // iPhone: phát tiếng ngay trước khi bật micro dễ làm micro không thu được.
    if (!isIOS()) primeSpeech();
    if (isTouch()) inputRef.current?.blur();
    setVoiceNote("");
    const base = input.trim();
    const rec = new Rec();
    rec.lang = VOICE_LANG;
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;

    let heard = "";
    let done = false;
    let failed = false;
    let quietTimer = null;
    let closeTimer = null;
    const maxTimer = setTimeout(() => finish(), MAX_LISTEN_MS);

    const close = () => {
      done = true;
      clearTimeout(quietTimer);
      clearTimeout(closeTimer);
      clearTimeout(maxTimer);
      if (recRef.current === ctl) recRef.current = null;
      setListening(false);
      try {
        rec.abort();
      } catch {}
    };
    const settle = () => {
      if (done) return;
      close();
      if (heard) {
        voiceTurnRef.current = true;
        handleSend(null, [base, heard].filter(Boolean).join(" "), true);
      } else if (!failed) setVoiceNote(recognitionErrorText("no-speech"));
    };
    // Tắt micro ngay trên màn hình, chờ thêm một nhịp để nhận nốt chữ cuối rồi gửi.
    function finish() {
      if (done || closeTimer) return;
      setListening(false);
      closeTimer = setTimeout(settle, 700);
      try {
        rec.stop();
      } catch {
        settle();
      }
    }
    const waitQuiet = (ms) => {
      clearTimeout(quietTimer);
      quietTimer = setTimeout(finish, ms);
    };
    const ctl = { finish, cancel: close };

    rec.onstart = () => {
      if (!done && !heard) waitQuiet(NO_SPEECH_MS);
    };
    rec.onresult = (ev) => {
      if (done) return;
      let text = "";
      for (let i = 0; i < ev.results.length; i++) text += ev.results[i][0].transcript;
      heard = text.trim() || heard;
      setInput([base, heard].filter(Boolean).join(" "));
      if (heard) waitQuiet(QUIET_MS);
    };
    rec.onerror = (ev) => {
      if (done || ev.error === "aborted") return;
      failed = true;
      setVoiceNote(recognitionErrorText(ev.error));
      settle();
    };
    rec.onend = settle;
    recRef.current = ctl;
    try {
      rec.start();
      setListening(true);
    } catch {
      close();
      setVoiceNote("Không bật được micro, anh/chị thử lại nhé.");
    }
  }

  // Khung chào thu nhỏ về góc (toCorner) hoặc về hẳn nút Emma.
  function leaveCenter(toCorner) {
    const el = panelRef.current;
    const from = el?.getBoundingClientRect();
    if (toCorner) {
      flushSync(() => setView("corner"));
      if (!from || calm() || innerWidth <= 640) return;
      const to = el.getBoundingClientRect();
      el.animate(
        [
          { transformOrigin: "0 0", transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})` },
          { transformOrigin: "0 0", transform: "none" },
        ],
        MOVE
      );
      return;
    }
    const done = () => {
      flushSync(() => setView("closed"));
      launcherRef.current?.focus({ preventScroll: true });
    };
    if (!from || calm()) return done();
    const dx = innerWidth - 50 - (from.left + from.width / 2);
    const dy = innerHeight - 50 - (from.top + from.height / 2);
    el.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(0.08)`, opacity: 0 }], { ...MOVE, fill: "forwards" }).onfinish = done;
  }

  function closePanel() {
    stopVoice();
    if (center) leaveCenter(false);
    else {
      flushSync(() => setView("closed"));
      launcherRef.current?.focus({ preventScroll: true });
    }
  }

  function openPage(item, asked, viaVoice = false, lang) {
    if (loading) return;
    stopVoice();
    setVoiceNote("");
    setInput("");
    const content = lang ? EN_TEXT.open(item) : `Dạ, em mở ${item.label} cho ${call.you} ngay ạ.`;
    setFresh(false);
    setShowNotes(false);
    setMessages([
      ...messages,
      { role: "user", content: asked || `Mở ${item.label}`, lang },
      { role: "assistant", content, lang, nav: { label: lang ? enName(item).replace(/^the /, "") : item.label, icon: item.icon, lang } },
    ]);
    if (speakable(lang) && (viaVoice || (asked && autoSpeak))) speakMsg(messages.length + 1, content);
    startOpening(() => router.push(item.href));
    if (center) leaveCenter(true);
  }

  // Khung ở giữa màn hình: Esc để đóng, Tab chạy vòng bên trong khung.
  const onCenterKey = useEffectEvent((e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      closePanel();
    } else if (e.key === "Tab") {
      const list = [...panelRef.current.querySelectorAll("button:not(:disabled), textarea")].filter((x) => x.offsetParent);
      const edge = e.shiftKey ? list[0] : list[list.length - 1];
      if (document.activeElement === edge || !list.includes(document.activeElement)) {
        e.preventDefault();
        (e.shiftKey ? list[list.length - 1] : list[0])?.focus();
      }
    }
  });
  useEffect(() => {
    if (!center) return;
    const onKey = (e) => onCenterKey(e);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [center]);

  function toggleAutoSpeak() {
    const next = !autoSpeak;
    setAutoSpeak(next);
    try {
      localStorage.setItem("gpChatAutoSpeak", next ? "1" : "0");
    } catch {}
    if (next) primeSpeech();
    else {
      stopSpeaking();
      setSpeakingIdx(null);
    }
  }

  function onKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSend();
    }
  }

  const waitingFirstToken = loading && messages[messages.length - 1]?.role !== "assistant";

  const lastAssistant = messages.map((m) => m.role).lastIndexOf("assistant");
  const state = listening ? "listening" : loading ? "thinking" : speakingIdx != null ? "speaking" : "ready";

  const composer = (
    <div className="cb-composer-wrap">
      <form className="cb-composer" onSubmit={handleSend}>
        <textarea
          ref={inputRef}
          rows={1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={listening ? VOICE_EN ? "Em đang nghe tiếng Anh…" : "Em đang nghe ạ…" : center && canListen() ? (VOICE_EN ? "Gõ chữ, hoặc nói tiếng Anh…" : "Gõ hoặc nói với Emma…") : "Nhắn cho Emma…"}
          className="cb-textarea"
          aria-label="Nội dung tin nhắn"
        />
        {canListen() && !loading && (
          <button
            type="button"
            className={`cb-mic-btn${listening ? " cb-mic-btn--on" : ""}`}
            onClick={toggleListen}
            aria-pressed={listening}
            aria-label={listening ? "Nói xong, gửi câu hỏi" : VOICE_EN ? "Nói tiếng Anh với Emma" : "Nói bằng giọng nói"}
            title={listening ? "Nói xong, gửi câu hỏi" : VOICE_EN ? "Nói tiếng Anh với Emma" : "Nói bằng giọng nói"}
          >
            {listening ? (
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3" /></svg>
            ) : (
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0M12 17v4M8 21h8" /></svg>
            )}
          </button>
        )}
        {loading ? (
          <button type="button" className="cb-send-btn cb-send-btn--stop" onClick={stop} aria-label="Dừng trả lời" title="Dừng">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="2" /></svg>
          </button>
        ) : (
          <button type="submit" className="cb-send-btn" disabled={!input.trim()} aria-label="Gửi" title="Gửi">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
          </button>
        )}
      </form>
      {(listening || voiceNote) && (
        <div className={`cb-voice-note${voiceNote ? " cb-voice-note--err" : ""}`} role="status">
          {listening ? (
            <>
              {VOICE_EN ? "Đang nghe tiếng Anh" : "Đang nghe"}… nói xong em tự gửi, hoặc bấm nút đỏ để gửi ngay
            </>
          ) : (
            voiceNote
          )}
        </div>
      )}
      <div className="cb-disclaimer">AI có thể nhầm lẫn, hãy đối chiếu số liệu quan trọng trên báo cáo.</div>
    </div>
  );

  return (
    <>
      {!open && (
        <button ref={launcherRef} className="cb-launcher" onClick={() => { if (isIOS()) primeSpeech(); setView("corner"); }} aria-label={`Mở ${EMMA}, ${EMMA_ROLE}`}>
          <EmmaRing size={48} />
          <span className="cb-launcher__text">
            <span className="cb-launcher__title">{EMMA}</span>
            <span className="cb-launcher__sub">{EMMA_ROLE}</span>
          </span>
        </button>
      )}

      {center && <div className="cb-backdrop" onClick={closePanel} />}
      {open && (
        <div
          ref={panelRef}
          className={`cb-panel${center ? " cb-panel--center" : expanded ? " cb-panel--expanded" : ""}${welcome ? " cb-panel--welcome" : ""}`}
          role="dialog"
          aria-modal={center || undefined}
          aria-label={`${EMMA}, ${EMMA_ROLE}`}
          tabIndex={-1}
        >
          <div className="cb-header">
            {!welcome && (
              <>
                <EmmaRing state={state} size={52} />
                <div className="cb-header__text">
                  <div className="cb-header__title">{EMMA}</div>
                  <div className="cb-header__status">
                    <span className="cb-header__role">{EMMA_ROLE}</span>
                    <span className="em-state" role="status">{EMMA_STATES[state]}</span>
                  </div>
                </div>
              </>
            )}
            <div className="cb-header__actions">
              {!welcome && canSpeak() && (
                <button
                  type="button"
                  className={`cb-icon-btn${autoSpeak ? " cb-icon-btn--on" : ""}`}
                  onClick={toggleAutoSpeak}
                  aria-pressed={autoSpeak}
                  aria-label={autoSpeak ? `Tắt tự đọc câu trả lời${EN_NOTE}` : `Bật tự đọc câu trả lời${EN_NOTE}`}
                  title={autoSpeak ? `Đang tự đọc câu trả lời${EN_NOTE}, bấm để tắt` : `Tự đọc câu trả lời${EN_NOTE}`}
                >
                  {autoSpeak ? (
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5Z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" /></svg>
                  ) : (
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5Z" /><path d="M22 9l-6 6M16 9l6 6" /></svg>
                  )}
                </button>
              )}
              {!welcome && (
                <button type="button" className={`cb-icon-btn${showNotes ? " cb-icon-btn--on" : ""}`} onClick={() => setShowNotes((v) => !v)} aria-pressed={showNotes} aria-label="Điều em đang nhớ" title="Điều em đang nhớ">
                  <PathIcon paths={["M6 3h12v18l-6-4-6 4z"]} />
                </button>
              )}
              {!welcome && (
                <button type="button" className="cb-icon-btn" onClick={newChat} aria-label="Cuộc trò chuyện mới" title="Cuộc trò chuyện mới, xóa cuộc cũ">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                  </svg>
                </button>
              )}
              {!center && (
                <button
                  type="button"
                  className="cb-icon-btn cb-expand-btn"
                  onClick={() => setExpanded((v) => !v)}
                  aria-label={expanded ? "Thu nhỏ" : "Phóng to"}
                  title={expanded ? "Thu nhỏ" : "Phóng to"}
                >
                  {expanded ? (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7" /></svg>
                  ) : (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" /></svg>
                  )}
                </button>
              )}
              <button type="button" className="cb-icon-btn" onClick={closePanel} aria-label="Đóng" title="Đóng">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            </div>
          </div>

          <div className="cb-body">
            {showNotes ? (
              <EmmaMemory
                notes={memory.notes}
                call={call}
                hasChat={messages.length > 0}
                onRemove={memory.removeNote}
                onClearChat={newChat}
                onBack={() => setShowNotes(false)}
              />
            ) : isEmpty ? (
              <EmmaHome
                user={user}
                sections={sections}
                questions={restricted ? [BOOK] : SUGGESTIONS}
                state={state}
                center={center}
                composer={center ? composer : null}
                onOpenPage={openPage}
                onAsk={(q) => handleSend(null, q)}
                onClose={closePanel}
                onResume={messages.length > 0 ? () => setFresh(false) : null}
                onNotes={memory.notes.length > 0 ? () => setShowNotes(true) : null}
              />
            ) : (
              <div className="cb-thread" aria-live="polite">
                {messages.map((msg, i) =>
                  msg.role === "user" ? (
                    <div key={i} className="cb-row cb-row--user">
                      <div className="cb-user-bubble">{msg.content}</div>
                    </div>
                  ) : (
                    <div key={i} className="cb-row">
                      <div className="cb-assistant">
                        <div className="cb-assistant__name">{EMMA}</div>
                        <div className="cb-assistant__body">
                          {msg.content ? renderMarkdown(msg.content) : <Thinking />}
                        </div>
                        {msg.nav && <NavLine nav={msg.nav} busy={opening && i === messages.length - 1} You={call.You} />}
                        {msg.cal && <CalendarButtons code={msg.cal} en={msg.lang === "en"} />}
                        {msg.map && (
                          <div className="em-options">
                            <a href={mapLink(msg.map)} target="_blank" rel="noreferrer">
                              <PathIcon paths={["M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z", "M12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z"]} size={16} />
                              {msg.lang === "en" ? "Open Google Maps" : msg.map.q ? "Xem trên Google Maps" : "Mở chỉ đường"}
                            </a>
                          </div>
                        )}
                        {msg.list && (
                          <div className="em-options">
                            <button type="button" onClick={() => setShowNotes(true)}>Xem và xóa điều đã nhớ</button>
                          </div>
                        )}
                        {msg.options && (
                          <div className="em-options">
                            {msg.options.map((it) => (
                              <button key={it.href} type="button" onClick={() => openPage(it)}>
                                <PathIcon paths={it.icon} size={16} />
                                {it.label}
                              </button>
                            ))}
                          </div>
                        )}
                        {msg.content && !msg.quiet && !msg.nav && !msg.options && !(loading && i === messages.length - 1) && (
                          <div className="cb-actions">
                            <CopyButton text={msg.content} />
                            {canSpeak() && speakable(msg.lang) && (
                              <button
                                type="button"
                                className={`cb-action-btn${speakingIdx === i ? " cb-action-btn--on" : ""}`}
                                onClick={() => {
                                  if (speakingIdx === i) {
                                    stopSpeaking();
                                    setSpeakingIdx(null);
                                  } else speakMsg(i, msg.content);
                                }}
                                aria-label={speakingIdx === i ? "Dừng đọc" : "Nghe câu trả lời"}
                              >
                                {speakingIdx === i ? (
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" /></svg>
                                ) : (
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5Z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" /></svg>
                                )}
                                <span>{speakingIdx === i ? "Dừng đọc" : "Nghe"}</span>
                              </button>
                            )}
                            {i === lastAssistant && (
                              <button type="button" className="cb-action-btn" onClick={regenerate} aria-label="Trả lời lại">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.6-6.4" /><path d="M21 3v6h-6" /></svg>
                                <span>Trả lời lại</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                )}
                {waitingFirstToken && (
                  <div className="cb-row">
                    <div className="cb-assistant">
                      <div className="cb-assistant__name">{EMMA}</div>
                      <Thinking />
                    </div>
                  </div>
                )}
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {!welcome && composer}
        </div>
      )}
    </>
  );
}

function CalendarButtons({ code, en }) {
  const ev = decodeEvent(code);
  if (!ev) return null;
  const google = <a key="g" href={googleLink(ev)} target="_blank" rel="noreferrer">{en ? "Add to Google Calendar" : "Thêm vào Google Calendar"}</a>;
  const apple = <a key="a" href={`/api/lich?d=${code}&ics=1`}>{en ? "Add to iPhone or Outlook" : "Thêm vào lịch iPhone, Outlook"}</a>;
  return <div className="em-options">{isIOS() ? [apple, google] : [google, apple]}</div>;
}

// Vòng sáng ở đầu khung đã chuyển động nên ở đây chỉ cần chữ.
function Thinking() {
  return <span className="cb-thinking">Em đang xử lý ạ…</span>;
}

// Dòng thao tác mở trang: "Đang mở KPI Khối" rồi "Đã mở KPI Khối".
function NavLine({ nav, busy, You }) {
  return (
    <>
      <div className={`em-nav${busy ? "" : " em-nav--done"}`} role="status">
        <PathIcon paths={nav.icon} />
        {nav.lang ? (busy ? "Opening" : "Opened") : busy ? "Đang mở" : "Đã mở"} {nav.label}
        {!busy && <PathIcon paths={["M20 6 9 17l-5-5"]} size={15} />}
      </div>
      {!busy && <div className="cb-assistant__body">{nav.lang ? "Would you like me to look up any figures on this page?" : `${You} cần em xem giúp số liệu nào ở trang này không ạ?`}</div>}
    </>
  );
}
