// Phiên đăng nhập: cookie HttpOnly có chữ ký của máy chủ, trình duyệt không đọc
// và không tự tạo được. Chữ ký gắn với mật khẩu hiện tại, nên đổi mật khẩu
// hoặc xóa tài khoản là mọi phiên cũ hết hiệu lực.
import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { PASS_COOKIE, PASS_DAYS, makePass } from "@/lib/pass.mjs";
import { env } from "@/lib/supabaseAdmin";

const COOKIE = "gp_session";
const DAYS = 30;

// Khóa ký: SESSION_SECRET nếu có, không thì suy ra từ khóa ghi Supabase vốn chỉ
// máy chủ biết. Đổi khóa này thì mọi người phải đăng nhập lại, và các mật khẩu
// đã đổi (dạng "v2:") phải đặt lại.
function secretKey() {
  const secret = env("SESSION_SECRET") || env("SUPABASE_SERVICE_ROLE_KEY");
  if (!secret) throw new Error("Máy chủ chưa có khóa đăng nhập. Admin cần thêm SESSION_SECRET trong Cloudflare.");
  return secret;
}

function sign(purpose, text) {
  return createHmac("sha256", secretKey()).update(`${purpose}\n${text}`).digest("hex");
}

function same(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

const sha256 = (s) => createHash("sha256").update(s).digest("hex");

// Mật khẩu mới lưu kèm khóa máy chủ, nên có đọc được cơ sở dữ liệu cũng không dò ra.
export function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  return `v2:${salt}:${sign("password", salt + sha256(password))}`;
}

export function checkPassword(password, stored) {
  if (!stored) return false;
  if (stored.startsWith("v2:")) {
    const [, salt, mac] = stored.split(":");
    return same(sign("password", salt + sha256(password)), mac);
  }
  return same(sha256(password), stored);
}

function makeToken(user) {
  const body = Buffer.from(JSON.stringify({ u: user.u, exp: Date.now() + DAYS * 864e5 })).toString("base64url");
  return `${body}.${sign("session", `${body}.${user.h}`)}`;
}

// Tên tài khoản ghi trong phiếu, CHƯA kiểm chữ ký.
export function readToken(request) {
  const raw = (request.headers.get("cookie") || "").split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`));
  const [body, mac] = (raw || "").slice(COOKIE.length + 1).split(".");
  if (!body || !mac) return null;
  try {
    const { u, exp } = JSON.parse(Buffer.from(body, "base64url").toString());
    return typeof u === "string" && exp > Date.now() ? { u, body, mac } : null;
  } catch {
    return null;
  }
}

export const tokenValid = (t, user) => same(sign("session", `${t.body}.${user.h}`), t.mac);

// Chữ ký cho đường dẫn thêm lịch gửi qua Zalo, để không ai tự tạo được lịch giả.
export const signLink = (code) => sign("lich", code).slice(0, 32);
export const linkSigned = (code, sig) => same(signLink(code), sig);

// Cookie phiên và thẻ qua cửa đi cùng nhau; user = null là đăng xuất.
export function sessionHeaders(request, user) {
  const secure = new URL(request.url).protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";
  const headers = new Headers();
  const put = (name, value, days) =>
    headers.append("Set-Cookie", `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${value ? days * 86400 : 0}${secure ? "; Secure" : ""}`);
  put(COOKIE, user ? makeToken(user) : "", DAYS);
  put(PASS_COOKIE, user ? makePass(secretKey()) : "", PASS_DAYS);
  return headers;
}
