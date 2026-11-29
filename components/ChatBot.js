"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useAuth } from "./AuthProvider";

const SUGGESTIONS = [
  { title: "Tổng quan kinh doanh", sub: "Lũy kế năm nay đến đâu?", prompt: "Tổng quan kinh doanh", icon: ["M3 3v18h18", "M7 15l4-4 3 3 5-6"] },
  { title: "Tiến độ KPI", sub: "GMV, doanh thu, lợi nhuận", prompt: "Tiến độ KPI", icon: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z", "M12 12h.01"] },
  { title: "Biểu phí dịch vụ", sub: "Các dịch vụ của Galaxy Pay", prompt: "Biểu phí dịch vụ", icon: ["M6 3h12v18l-3-2-3 2-3-2-3 2V3Z", "M9 8h6M9 12h6"] },
  { title: "SoftPOS là gì?", sub: "Khác POS truyền thống ra sao", prompt: "SoftPOS là gì?", icon: ["M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z", "M11 18h2"] },
];

const AVATAR = "/chatbot-ai.jpg";

function PathIcon({ paths, size = 17 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths.map((d) => <path key={d} d={d} />)}
    </svg>
  );
}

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

function SparkleIcon({ size = 14, className }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2l1.9 5.6L19.5 9.5l-5.6 1.9L12 17l-1.9-5.6L4.5 9.5l5.6-1.9L12 2z" />
      <path d="M19 15l.9 2.6 2.6.9-2.6.9L19 22l-.9-2.6-2.6-.9 2.6-.9L19 15z" opacity="0.7" />
    </svg>
  );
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

export default function ChatBot() {
  const { allowedRoutes } = useAuth();
  const restricted = !!allowedRoutes;
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const abortRef = useRef(null);

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 160) + "px";
  }, [input]);

  const isEmpty = messages.length === 0;

  function newChat() {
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
    setMessages(history);
    setLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;
    let assistantText = "";

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history, restricted }),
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
          next[next.length - 1] = { role: "assistant", content: snapshot };
          return next;
        });
      };

      setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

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
    } catch (err) {
      if (err.name === "AbortError") {
        if (!assistantText) {
          setMessages((prev) => (prev[prev.length - 1]?.role === "assistant" ? prev.slice(0, -1) : prev));
        }
      } else {
        setMessages((prev) => [
          ...prev.filter((m, i) => !(i === prev.length - 1 && m.role === "assistant" && !m.content)),
          { role: "assistant", content: `Xin lỗi, đã có lỗi xảy ra: ${err.message}` },
        ]);
      }
    } finally {
      abortRef.current = null;
      setLoading(false);
    }
  }

  function handleSend(e, overrideText) {
    e?.preventDefault();
    const text = (overrideText || input).trim();
    if (!text || loading) return;
    setInput("");
    send([...messages, { role: "user", content: text }]);
  }

  function regenerate() {
    if (loading) return;
    const lastUser = messages.map((m) => m.role).lastIndexOf("user");
    if (lastUser < 0) return;
    send(messages.slice(0, lastUser + 1));
  }

  function onKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSend();
    }
  }

  const waitingFirstToken = loading && messages[messages.length - 1]?.role !== "assistant";

  const lastAssistant = messages.map((m) => m.role).lastIndexOf("assistant");

  return (
    <>
      {!open && (
        <button className="cb-launcher" onClick={() => setOpen(true)} aria-label="Mở Trợ lý AI">
          <span className="cb-launcher__avatar">
            <img src={AVATAR} alt="" width="40" height="40" />
          </span>
          <span className="cb-launcher__text">
            <span className="cb-launcher__title">
              Trợ lý AI <SparkleIcon size={12} className="cb-launcher__spark" />
            </span>
            <span className="cb-launcher__sub">Hỏi số liệu & kiến thức</span>
          </span>
        </button>
      )}

      {open && (
        <div className={`cb-panel${expanded ? " cb-panel--expanded" : ""}`} role="dialog" aria-label="Trợ lý Khối Kinh doanh">
          <div className="cb-header">
            <span className="cb-avatar">
              <img src={AVATAR} alt="" width="36" height="36" />
            </span>
            <div className="cb-header__text">
              <div className="cb-header__title">Trợ lý Khối Kinh doanh</div>
              <div className="cb-header__status">
                <span className="live-dot" /> {loading ? "Đang trả lời…" : "Trực tuyến · AI"}
              </div>
            </div>
            <div className="cb-header__actions">
              <button type="button" className="cb-icon-btn" onClick={newChat} aria-label="Cuộc trò chuyện mới" title="Cuộc trò chuyện mới">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                </svg>
              </button>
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
              <button type="button" className="cb-icon-btn" onClick={() => setOpen(false)} aria-label="Đóng" title="Đóng">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            </div>
          </div>

          <div className="cb-body">
            {isEmpty ? (
              <div>
                <div className="cb-hero">
                  <span className="cb-hero__avatar">
                    <img src={AVATAR} alt="" width="46" height="46" />
                  </span>
                  <div className="cb-hero__title">
                    Xin chào anh/chị!<br />
                    <span>Em có thể giúp gì hôm nay?</span>
                  </div>
                  <div className="cb-hero__sub">
                    Hỏi em về số liệu kinh doanh, KPI, sản phẩm Galaxy Pay hay bất kỳ chủ đề nào anh/chị cần.
                  </div>
                </div>
                {!restricted && (
                  <div className="cb-suggestions">
                    {SUGGESTIONS.map((s) => (
                      <button key={s.title} type="button" className="cb-suggestion" onClick={() => handleSend(null, s.prompt)}>
                        <span className="cb-suggestion__icon"><PathIcon paths={s.icon} /></span>
                        <span className="cb-suggestion__text">
                          <span className="cb-suggestion__title">{s.title}</span>
                          <span className="cb-suggestion__sub">{s.sub}</span>
                        </span>
                        <svg className="cb-suggestion__arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="cb-thread" aria-live="polite">
                {messages.map((msg, i) =>
                  msg.role === "user" ? (
                    <div key={i} className="cb-row cb-row--user">
                      <div className="cb-user-bubble">{msg.content}</div>
                    </div>
                  ) : (
                    <div key={i} className="cb-row">
                      <span className="cb-avatar cb-avatar--sm"><img src={AVATAR} alt="" width="28" height="28" /></span>
                      <div className="cb-assistant">
                        <div className="cb-assistant__name">Trợ lý AI</div>
                        <div className="cb-assistant__body">
                          {msg.content ? renderMarkdown(msg.content) : <TypingDots />}
                        </div>
                        {msg.content && !(loading && i === messages.length - 1) && (
                          <div className="cb-actions">
                            <CopyButton text={msg.content} />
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
                    <span className="cb-avatar cb-avatar--sm"><img src={AVATAR} alt="" width="28" height="28" /></span>
                    <div className="cb-assistant">
                      <div className="cb-assistant__name">Trợ lý AI</div>
                      <TypingDots />
                    </div>
                  </div>
                )}
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="cb-composer-wrap">
            <form className="cb-composer" onSubmit={handleSend}>
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Hỏi trợ lý AI…"
                className="cb-textarea"
                aria-label="Nội dung tin nhắn"
              />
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
            <div className="cb-disclaimer">AI có thể nhầm lẫn, hãy đối chiếu số liệu quan trọng trên báo cáo.</div>
          </div>
        </div>
      )}
    </>
  );
}

function TypingDots() {
  return (
    <span className="cb-typing" role="status" aria-label="Đang trả lời">
      <span /><span /><span />
    </span>
  );
}
