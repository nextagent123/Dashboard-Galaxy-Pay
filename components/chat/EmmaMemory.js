"use client";

import { useState } from "react";
import { PathIcon } from "./EmmaHome";

// Những điều Emma đang nhớ cho riêng tài khoản này: xem, xóa từng điều hoặc xóa hết.
export default function EmmaMemory({ notes, call, hasChat, onRemove, onClearChat, onBack }) {
  const [sure, setSure] = useState("");
  const [error, setError] = useState("");
  const { you, You } = call;

  const run = async (fn) => {
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    }
  };
  // Xóa hết thì phải bấm hai lần.
  const twice = (key, fn) => () => {
    if (sure !== key) return setSure(key);
    setSure("");
    run(fn);
  };

  return (
    <section className="em-mem" aria-label="Điều em đang nhớ">
      <button type="button" className="em-link" onClick={onBack}>
        <PathIcon paths={["M15 6l-6 6 6 6"]} />
        Quay lại
      </button>
      <h2>Điều em đang nhớ cho {you}</h2>
      <p>Tài khoản khác không thấy phần này. Muốn thêm, {you} nhắn “Nhớ giúp {you.split("/")[0]}: …”.</p>
      {notes.length ? (
        <ul>
          {notes.map((n) => (
            <li key={n.id}>
              <span>
                {n.text}
                <small>{new Date(n.at).toLocaleDateString("vi-VN")}</small>
              </span>
              <button type="button" className="cb-icon-btn" onClick={() => run(() => onRemove(n.id))} aria-label={`Quên: ${n.text}`} title="Quên điều này">
                <PathIcon paths={["M4 7h16", "M9 7V4h6v3", "M6 7l1 13h10l1-13"]} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="em-mem__empty">{You} chưa dặn em nhớ điều gì ạ.</p>
      )}
      {error && <p className="em-mem__err" role="alert">{error}</p>}
      <div className="em-mem__foot">
        {notes.length > 1 && (
          <button type="button" className="em-link" onClick={twice("notes", () => onRemove("all"))}>
            {sure === "notes" ? "Bấm lần nữa để quên hết" : "Quên hết"}
          </button>
        )}
        {hasChat && (
          <button type="button" className="em-link" onClick={twice("chat", onClearChat)}>
            {sure === "chat" ? "Bấm lần nữa để xóa" : "Xóa cuộc trò chuyện"}
          </button>
        )}
      </div>
    </section>
  );
}
