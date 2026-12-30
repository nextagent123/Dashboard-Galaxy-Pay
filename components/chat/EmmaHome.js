"use client";

import { useState } from "react";
import EmmaRing, { EMMA_STATES } from "./EmmaRing";
import { EMMA, callOf, topPages } from "@/lib/emma";

export function PathIcon({ paths, size = 17 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths.map((d) => <path key={d} d={d} />)}
    </svg>
  );
}

// Màn hình mở đầu của Emma: dùng cho cả khung chào giữa màn hình và khung chat còn trống.
export default function EmmaHome({ user, sections, questions, state, center, composer, onOpenPage, onAsk, onClose, onResume, onNotes }) {
  const [all, setAll] = useState(false);
  const { you, You, name } = callOf(user);

  return (
    <div className="em-home">
      <div className="em-hello">
        <div className="em-hello__photo">
          <EmmaRing state={state} size={center ? 144 : 72} />
          {center && <span className="em-state" role="status">{EMMA_STATES[state]}</span>}
        </div>
        <div>
          <h2 id="emma-hello">Dạ, em chào {you}{name ? ` ${name}` : ""}.</h2>
          <p>
            Em là {EMMA}, Trợ lý của Khối Kinh doanh - Công ty Galaxy Pay ạ. {You} muốn em hỗ trợ gì hôm nay ạ?
          </p>
        </div>
      </div>

      {composer}

      {all ? (
        <nav className="em-all" aria-label="Tất cả báo cáo">
          {sections.map((s) => (
            <section key={s.header}>
              <h3>{s.header}</h3>
              {s.items.map((it) => (
                <button key={it.href} type="button" onClick={() => onOpenPage(it)}>
                  <PathIcon paths={it.icon} size={16} />
                  {it.label}
                </button>
              ))}
            </section>
          ))}
        </nav>
      ) : (
        <>
          <div className="em-pages" role="group" aria-label="Trang hay dùng">
            {topPages(sections).map((it) => (
              <button key={it.href} type="button" className="em-page" onClick={() => onOpenPage(it)}>
                <PathIcon paths={it.icon} size={20} />
                <span>{it.label}</span>
              </button>
            ))}
          </div>
          {questions.length > 0 && (
            <div className="em-asks" role="group" aria-label="Câu hỏi gợi ý">
              {questions.map((q) => (
                <button key={q.title} type="button" title={q.sub} onClick={() => onAsk(q.prompt)}>{q.title}</button>
              ))}
            </div>
          )}
        </>
      )}

      {(onResume || onNotes) && (
        <div className="em-asks">
          {onResume && <button type="button" onClick={onResume}>Xem cuộc trò chuyện trước</button>}
          {onNotes && <button type="button" onClick={onNotes}>Điều em đang nhớ</button>}
        </div>
      )}

      <div className="em-foot">
        <button type="button" className="em-link" aria-expanded={all} onClick={() => setAll((v) => !v)}>
          <PathIcon paths={all ? ["M15 6l-6 6 6 6"] : ["M4 5h7v6H4z", "M13 5h7v6h-7z", "M4 13h7v6H4z", "M13 13h7v6h-7z"]} />
          {all ? "Quay lại gợi ý" : "Xem tất cả báo cáo"}
        </button>
        {center && <button type="button" className="em-link em-link--quiet" onClick={onClose}>Để tôi tự xem</button>}
      </div>
    </div>
  );
}
