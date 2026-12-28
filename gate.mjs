// Cửa vào của máy chủ Cloudflare, đứng trước ứng dụng. Chưa đăng nhập thì chỉ
// tải được trang đăng nhập và biểu mẫu merchant; trang báo cáo và các tệp mã
// (có số liệu bên trong) đều bị chặn. Các đường /api tự kiểm tra quyền.
import app from "./.open-next/worker.js";
import { checkPass } from "./lib/pass.mjs";

const OPEN_PAGES = ["/login", "/merchant-form"];
const CHUNKS = "/_next/static/chunks/";
let openChunks = null;

// Các tệp mã mà hai trang mở cần, đọc từ chính HTML của chúng.
async function loadOpenChunks(origin, env, ctx) {
  if (openChunks) return openChunks;
  const found = new Set();
  for (const path of OPEN_PAGES) {
    const res = await app.fetch(new Request(origin + path), env, ctx);
    if (!res.ok) return found;
    for (const [, name] of (await res.text()).matchAll(/static\/chunks\/([\w.~/-]+\.js)/g)) found.add(name);
  }
  return (openChunks = found);
}

const gate = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    const passed = () => checkPass(env.SESSION_SECRET || env.SUPABASE_SERVICE_ROLE_KEY, request.headers.get("cookie"));

    if (path.startsWith(CHUNKS)) {
      const open = !path.endsWith(".js") && !path.endsWith(".map");
      if (!open && !passed()) {
        let name = "";
        try {
          name = decodeURIComponent(path.slice(CHUNKS.length));
        } catch {}
        if (!(await loadOpenChunks(url.origin, env, ctx)).has(name))
          return new Response("Vui lòng đăng nhập.", { status: 401, headers: { "Cache-Control": "no-store" } });
      }
      const res = await env.ASSETS.fetch(request);
      if (!res.ok) return res;
      const out = new Response(res.body, res);
      out.headers.set("Cache-Control", "private, max-age=31536000, immutable");
      return out;
    }

    const isOpen = path.startsWith("/api/") || path.startsWith("/_next/") || OPEN_PAGES.includes(path);
    if (!isOpen && !passed()) {
      const to = new URL("/login", url.origin);
      url.searchParams.delete("_rsc");
      if (path !== "/") to.searchParams.set("next", path + url.search);
      return new Response(null, { status: 302, headers: { Location: to.toString(), "Cache-Control": "no-store" } });
    }
    // Tài liệu Hello Vietnam trong thư mục public.
    if (path.startsWith("/hello-vietnam/")) {
      const file = await env.ASSETS.fetch(request.clone());
      if (file.status !== 404) {
        const out = new Response(file.body, file);
        out.headers.set("Cache-Control", "private, no-cache");
        return out;
      }
    }
    return app.fetch(request, env, ctx);
  },
};

export default gate;
