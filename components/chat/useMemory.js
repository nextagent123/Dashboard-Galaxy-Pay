"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CHAT_LEN, CHAT_MAX } from "@/lib/emmaMemory";

async function api(method, body) {
  const res = await fetch("/api/emma", {
    method,
    cache: "no-store",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Em chưa lưu được, anh/chị thử lại giúp em.");
  return data;
}

const pack = (messages) =>
  messages.slice(-CHAT_MAX).map((m) => ({ role: m.role, content: m.content.slice(0, CHAT_LEN), lang: m.lang, cal: m.cal, map: m.map, quiet: !!(m.quiet || m.nav || m.options) }));

// Nạp trí nhớ khi mở trang và tự lưu cuộc trò chuyện sau mỗi lượt.
export default function useMemory({ messages, setMessages, busy }) {
  const [notes, setNotes] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const savedRef = useRef("[]");
  const queueRef = useRef(Promise.resolve());

  useEffect(() => {
    let off = false;
    api("GET")
      .then(({ chat, notes: list }) => {
        if (off) return;
        savedRef.current = JSON.stringify(pack(chat));
        setNotes(list);
        if (chat.length) setMessages((prev) => [...chat, ...prev]);
        setLoaded(true);
      })
      .catch(() => {}); // chưa đọc được thì không ghi đè phần đã lưu
    return () => {
      off = true;
    };
  }, [setMessages]);

  useEffect(() => {
    if (!loaded || busy) return;
    const chat = pack(messages);
    const text = JSON.stringify(chat);
    if (text === savedRef.current) return;
    const t = setTimeout(() => {
      savedRef.current = text;
      // Xếp hàng để lần lưu trước không đè lên lần sau.
      queueRef.current = queueRef.current.then(() => api("PUT", { chat })).catch(() => {
        savedRef.current = "";
      });
    }, 300);
    return () => clearTimeout(t);
  }, [messages, busy, loaded]);

  const change = useCallback(async (method, body) => {
    const { notes: list } = await api(method, body);
    setNotes(list);
    return list;
  }, []);

  // Đọc lại từ máy chủ, phòng khi vừa mở trang hoặc vừa dặn ở máy khác.
  const readNotes = useCallback(async () => {
    const { notes: list } = await api("GET");
    setNotes(list);
    return list;
  }, []);

  return {
    notes,
    readNotes,
    addNote: useCallback((text) => change("POST", { text }), [change]),
    removeNote: useCallback((id) => change("DELETE", { id }), [change]),
  };
}
