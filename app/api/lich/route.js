import { verifyUser } from "@/lib/userStore";
import { linkSigned } from "@/lib/session";
import { decodeEvent, googleLink, icsFile, whenText } from "@/lib/lich";

export const dynamic = "force-dynamic";

const esc = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const SAFE = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer" };

function page(title, body, status = 200) {
  const html = `<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<style>body{margin:0;background:#f3f6fb;color:#13203a;font:16px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}main{max-width:420px;margin:0 auto;padding:max(40px,env(safe-area-inset-top)) 20px 40px}h1{margin:0 0 6px;font-size:24px;line-height:1.3;overflow-wrap:anywhere}p{margin:0 0 24px;color:#4a5875}a{display:block;margin:0 0 12px;padding:14px 18px;border-radius:14px;background:#1f5fe0;color:#fff;font-weight:600;text-align:center;text-decoration:none}a+a{background:#fff;color:#13203a;box-shadow:inset 0 0 0 1px #cdd7e8}a:focus-visible{outline:3px solid #7fb0ff;outline-offset:2px}small{display:block;margin-top:18px;color:#5b6884;font-size:14px}</style><main>${body}</main></html>`;
  return new Response(html, { status, headers: { ...SAFE, "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" } });
}

// Thêm lịch vào điện thoại. Mở được khi đường dẫn có chữ ký của máy chủ (gửi qua Zalo)
// hoặc người mở đã đăng nhập (nút trên web).
export async function GET(request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("d") || "";
  const sig = url.searchParams.get("s") || "";
  try {
    const ev = decodeEvent(code);
    const allowed = ev && (linkSigned(code, sig) || (await verifyUser(request)));
    if (!allowed) return page("Không mở được lịch", "<h1>Đường dẫn chưa đúng</h1><p>Anh/chị nhờ Emma gửi lại lịch giúp em nhé.</p>", 403);
    if (url.searchParams.has("ics")) {
      return new Response(icsFile(ev, `${ev.s}-${code.slice(-12)}`), {
        headers: { ...SAFE, "Content-Type": "text/calendar; charset=utf-8; method=PUBLISH", "Content-Disposition": 'inline; filename="lich-emma.ics"' },
      });
    }
    const ics = `/api/lich?${new URLSearchParams({ d: code, ...(sig && { s: sig }), ics: "1" })}`;
    const iphone = `<a href="${esc(ics)}">Thêm vào lịch iPhone, Outlook</a>`;
    const google = `<a href="${esc(googleLink(ev))}" rel="noreferrer">Thêm vào Google Calendar</a>`;
    const first = /iPhone|iPad|Macintosh/.test(request.headers.get("user-agent") || "") ? iphone + google : google + iphone;
    return page(ev.t, `<h1>${esc(ev.t)}</h1><p>${esc(whenText(ev))}</p>${first}<small>Bấm chưa được trong Zalo thì chọn dấu ba chấm ở góc rồi mở bằng trình duyệt giúp em nhé.</small>`);
  } catch {
    return page("Chưa mở được lịch", "<h1>Chưa mở được lịch</h1><p>Anh/chị thử lại sau ít phút giúp em nhé.</p>", 503);
  }
}
