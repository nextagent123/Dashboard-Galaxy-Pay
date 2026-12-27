const AVATAR = "/chatbot-ai.jpg";
const BARS = Array.from({ length: 48 }, (_, i) => i);

export const EMMA_STATES = {
  ready: "Sẵn sàng",
  listening: "Đang nghe",
  thinking: "Đang xử lý",
  speaking: "Đang đọc",
};

// Ảnh Emma và vòng sáng. Vòng luôn phản ánh trạng thái thật của khung chat.
export default function EmmaRing({ state = "ready", size = 36 }) {
  const small = size < 64;
  return (
    <span className={`em-ring em-ring--${state}${small ? " em-ring--sm" : ""}`} style={{ width: size, height: size }} aria-hidden="true">
      <span className="em-ring__photo">
        <img src={AVATAR} alt="" />
      </span>
      <svg className="em-ring__svg" viewBox="0 0 160 160" fill="none">
        <circle className="em-ring__base" cx="80" cy="80" r="61" />
        {state === "listening" &&
          BARS.filter((i) => !small || i % 3 === 0).map((i) => (
            <g key={i} transform={`rotate(${i * 7.5} 80 80)`}>
              <rect className="em-ring__bar" x={small ? 77 : 78.75} y={small ? 2 : 3} width={small ? 6 : 2.5} height="13" rx={small ? 3 : 1.25} style={{ animationDelay: `${-((i * 7) % 12) * 0.09}s` }} />
            </g>
          ))}
        {state === "thinking" && (
          <g className="em-ring__arc">
            <path d="M80 11a69 69 0 0 1 69 69" />
            <path d="M80 11a69 69 0 0 0-48.8 20.2" opacity=".35" />
          </g>
        )}
        {state === "speaking" && (
          <>
            <circle className="em-ring__pulse" cx="80" cy="80" r="68" />
            <circle className="em-ring__pulse em-ring__pulse--2" cx="80" cy="80" r="74" />
          </>
        )}
      </svg>
    </span>
  );
}
