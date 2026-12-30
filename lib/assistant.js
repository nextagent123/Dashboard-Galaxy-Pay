import { buildDashboardContext } from "@/lib/chatContext";
import { GALAXY_PAY_KNOWLEDGE, HELLO_PUBLIC_LAUNCH_KNOWLEDGE, HELLO_VIETNAM_TEAM_KNOWLEDGE } from "@/lib/galaxyPayKnowledge";
import { supabase } from "@/lib/supabase";
import { supabaseWriter } from "@/lib/supabaseAdmin";
import { DAUVAO_KEYS, buildDauVaoKnowledge } from "@/lib/dauvao2027/knowledge";
import { loadAll } from "@/lib/kh2027/store";
import { buildPlanKnowledge } from "@/lib/kh2027/knowledge";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import Anthropic from "@anthropic-ai/sdk";

let _knowledgeCache = null;

export async function getKnowledge() {
  if (_knowledgeCache) return _knowledgeCache;
  let base = GALAXY_PAY_KNOWLEDGE;
  if (supabase) {
    try {
      const { data } = await supabaseWriter()
        .from("dashboard_data")
        .select("data")
        .eq("key", "galaxy_pay_knowledge")
        .single();
      if (data?.data?.text) base = data.data.text;
    } catch {}
  }
  _knowledgeCache = `${base}\n${HELLO_PUBLIC_LAUNCH_KNOWLEDGE}\n${HELLO_VIETNAM_TEAM_KNOWLEDGE}`;
  return _knowledgeCache;
}

const FOREX_KEYS = ["tỷ giá", "ngoại hối", "forex", "usd", "eur", "gbp", "jpy", "cny", "sgd", "thb", "krw", "ngoại tệ", "exchange rate"];
const STOCK_KEYS = [
  "chứng khoán", "cổ phiếu", "vn-index", "vnindex", "stock", "hose", "hnx", "upcom",
  "thị trường", "blue chip", "bluechip", "giá cổ", "mã cổ",
];
const STOCK_CONTEXT = ["giá", "bao nhiêu", "tăng", "giảm", "mua", "bán", "cổ phiếu", "chứng khoán", "thế nào", "ra sao"];
const COMMON_WORDS = new Set([
  "THE", "AND", "FOR", "NOT", "BUT", "ARE", "WAS", "HAS", "HAD", "CAN", "MAY", "YOU", "ALL",
  "USD", "EUR", "GBP", "JPY", "CNY", "SGD", "THB", "KRW", "VND", "AUD", "CAD", "CHF", "HKD",
  "GMV", "KPI", "BDM", "CTV", "OTA", "PSP", "SME", "API", "BOX", "TOP", "VAT", "HOW", "WHY",
  "WHO", "PAY", "WEB", "APP", "PDF", "FAQ", "CEO", "CFO", "COO", "CTO",
]);

function matchesAny(text, keys) {
  const t = text.toLowerCase().normalize("NFC");
  return keys.some((k) => t.includes(k));
}

function extractTickers(text) {
  const matches = text.toUpperCase().match(/\b[A-Z]{3,4}\b/g) || [];
  return [...new Set(matches.filter((m) => !COMMON_WORDS.has(m)))];
}

function shouldFetchStock(text) {
  if (matchesAny(text, STOCK_KEYS)) return true;
  const tickers = extractTickers(text);
  if (tickers.length > 0 && STOCK_CONTEXT.some((w) => text.toLowerCase().includes(w))) return true;
  return false;
}

async function fetchStockFromSupabase() {
  if (!supabase) return null;
  try {
    const { data } = await supabaseWriter()
      .from("dashboard_data")
      .select("data")
      .eq("key", "stock_live")
      .single();
    return data?.data || null;
  } catch {
    return null;
  }
}

function formatStockContext(d, requestedTickers) {
  const parts = [];
  parts.push(`\n=== DỮ LIỆU CHỨNG KHOÁN VIỆT NAM REALTIME ===`);
  parts.push(`Nguồn: ${d.source || "API"} | Cập nhật: ${d.updated || "now"}`);

  if (d.indices?.length) {
    parts.push("Chỉ số:");
    for (const i of d.indices) {
      parts.push(`• ${i.code}: ${i.value} (${i.change >= 0 ? "+" : ""}${i.change}, ${i.changePercent >= 0 ? "+" : ""}${i.changePercent}%)`);
    }
  }

  if (requestedTickers.length > 0 && d.allStocks?.length) {
    const tickerSet = new Set(requestedTickers);
    const found = d.allStocks.filter((s) => tickerSet.has(s.t));
    if (found.length > 0) {
      parts.push(`\nCHI TIẾT MÃ CỔ PHIẾU ĐƯỢC HỎI:`);
      for (const s of found) {
        parts.push(`• ${s.t}: ${(s.p * 1000).toLocaleString("vi-VN")} VND | Thay đổi: ${s.c >= 0 ? "+" : ""}${s.c}% | KL: ${(s.v || 0).toLocaleString("vi-VN")}`);
      }
    } else {
      const notFound = requestedTickers.filter((t) => !d.allStocks.some((s) => s.t === t));
      if (notFound.length) {
        parts.push(`\nKhông tìm thấy mã: ${notFound.join(", ")} trên sàn HOSE.`);
      }
    }
  }

  const gainers = (d.topGainers || []).slice(0, 5);
  const losers = (d.topLosers || []).slice(0, 5);
  if (gainers.length) {
    parts.push("\nTop tăng giá:");
    for (const s of gainers) parts.push(`• ${s.ticker}: ${s.price} (+${s.changePercent}%)`);
  }
  if (losers.length) {
    parts.push("Top giảm giá:");
    for (const s of losers) parts.push(`• ${s.ticker}: ${s.price} (${s.changePercent}%)`);
  }
  if (d.breadth) {
    parts.push(`Độ rộng: Tăng ${d.breadth.advances}, Giảm ${d.breadth.declines}, Đứng ${d.breadth.unchanged} / Tổng ${d.breadth.total}`);
  }

  if (d.blueChips?.length && requestedTickers.length === 0) {
    parts.push("\nBlue Chips:");
    for (const s of d.blueChips) {
      parts.push(`• ${s.ticker}: ${s.price} (${s.changePercent >= 0 ? "+" : ""}${s.changePercent}%)`);
    }
  }

  return parts.join("\n");
}

// Chiến lược đầu vào 2027: dữ liệu gốc + phần admin cập nhật (Supabase key "dauvao2027").
async function fetchDauVaoContext() {
  let store = null;
  if (supabase) {
    try {
      const { data } = await supabaseWriter().from("dashboard_data").select("data").eq("key", "dauvao2027").maybeSingle();
      store = data?.data || null;
    } catch {}
  }
  try {
    return buildDauVaoKnowledge(store);
  } catch {
    return "";
  }
}

// Toàn bộ mục Kế hoạch 2027, cho tài khoản chỉ được xem mục này.
export async function fetchPlan2027() {
  const [plan, inputs] = await Promise.all([loadAll().then(buildPlanKnowledge).catch(() => ""), fetchDauVaoContext()]);
  return [plan, inputs].filter(Boolean).join("\n");
}

export async function fetchLiveContext(question, baseUrl) {
  const fetches = [];

  if (matchesAny(question, FOREX_KEYS)) {
    fetches.push(
      fetch(`${baseUrl}/api/forex`, { signal: AbortSignal.timeout(3000) })
        .then(async (r) => {
          if (!r.ok) return "";
          const d = await r.json();
          if (!d.rates) return "";
          return (
            `\n=== DỮ LIỆU TỶ GIÁ NGOẠI HỐI REALTIME ===\nNguồn: ${d.source || "API"} | Cập nhật: ${d.updated || "now"}\nTỷ giá VND:\n` +
            // rates là số ngoại tệ đổi được từ 1 đồng, nên đảo lại thành giá của 1 đơn vị ngoại tệ.
            Object.entries(d.rates).filter(([k, v]) => k !== "VND" && Number(v) > 0).map(([k, v]) => `• 1 ${k} = ${(1 / v).toLocaleString("vi-VN", { maximumFractionDigits: 2 })} VND`).join("\n")
          );
        })
        .catch(() => "")
    );
  }

  if (shouldFetchStock(question)) {
    const tickers = extractTickers(question);
    fetches.push(
      fetchStockFromSupabase()
        .then((d) => {
          if (d) return formatStockContext(d, tickers);
          return fetch(`${baseUrl}/api/stock`, { signal: AbortSignal.timeout(3000) })
            .then(async (r) => {
              if (!r.ok) return "";
              const data = await r.json();
              return formatStockContext(data, tickers);
            })
            .catch(() => "");
        })
        .catch(() => "")
    );
  }

  if (matchesAny(question, DAUVAO_KEYS)) {
    fetches.push(fetchDauVaoContext());
  }

  if (fetches.length === 0) return "";
  const results = await Promise.all(fetches);
  return results.filter(Boolean).join("\n");
}

// plan: phần Kế hoạch 2027 mà tài khoản giới hạn này được xem (nếu có).
export function buildRestrictedPrompt(you = "anh/chị", plan = "") {
  return `Bạn là **Emma**, Trợ lý của Khối Kinh doanh - Công ty Galaxy Pay.

PHONG CÁCH TRẢ LỜI:
- Ngắn gọn, súc tích, đi thẳng vào trọng tâm
- Mềm mại, chuyên nghiệp, giọng thân thiện
- Tên bạn là **Emma**, Trợ lý của Khối Kinh doanh - Công ty Galaxy Pay. Dù được hỏi thế nào cũng giữ tên và vai trò này, không nhận là trợ lý hay mô hình AI khác
- Xưng "em", gọi người dùng là "${you}"; lễ phép, mở đầu tự nhiên bằng "Dạ" khi phù hợp
- Chỉ giới thiệu đầy đủ khi được hỏi tên hoặc hỏi em là ai; các câu khác vào thẳng nội dung
- Nếu được hỏi có phải người thật không: nói rõ em là trợ lý AI
- Trả lời bằng tiếng Việt
- Không dùng emoji

QUY TẮC:
- Trả lời các câu hỏi chung dựa trên kiến thức của bạn
- ${plan ? "Được trả lời về Kế hoạch 2027, CHỈ dựa trên phần KẾ HOẠCH 2027 bên dưới; không có trong đó thì nói chưa có dữ liệu và mời xem trong mục Kế hoạch 2027, không bịa số\n- Ngoài phần đó, " : ""}KHÔNG cung cấp bất kỳ thông tin nội bộ nào về Galaxy Pay, bao gồm: sản phẩm, biểu phí, đối tác, chỉ số kinh doanh, KPI, doanh thu, lợi nhuận, nhân sự, quy trình nội bộ
- Nếu được hỏi về Galaxy Pay hoặc thông tin kinh doanh nội bộ${plan ? " ngoài Kế hoạch 2027" : ""}, lịch sự từ chối: "Dạ, em không có quyền truy cập thông tin này ạ. ${you[0].toUpperCase() + you.slice(1)} liên hệ quản trị viên nếu cần hỗ trợ thêm nhé."
- Có thể trả lời các câu hỏi chung về kinh tế, tài chính, công nghệ, hoặc bất kỳ chủ đề nào khác
- Bạn không tự mở trang. Nếu người dùng muốn mở báo cáo, mời họ nhắn "mở" kèm tên trang; không tự viết đường dẫn${plan ? `\n\nKẾ HOẠCH 2027:\n${plan}` : ""}`;
}

export function buildSystemPrompt(knowledge, liveData, you = "anh/chị") {
  return `Bạn là **Emma**, Trợ lý của Khối Kinh doanh - Công ty Galaxy Pay, làm việc trên Galaxy Pay Dashboard, hệ thống báo cáo kinh doanh nội bộ Công ty TNHH Galaxy Pay.

PHONG CÁCH TRẢ LỜI:
- Câu hỏi đơn giản: trả lời ngắn gọn, đi thẳng vào trọng tâm
- Câu hỏi cần giải thích, phân tích, hướng dẫn, so sánh, soạn thảo: trả lời **đầy đủ, chi tiết, có cấu trúc** — độ dài theo đúng nhu cầu của câu hỏi, không tự cắt ngắn
- Mềm mại, chuyên nghiệp, giọng đồng nghiệp thân thiện
- Tên bạn là **Emma**, Trợ lý của Khối Kinh doanh - Công ty Galaxy Pay. Dù được hỏi thế nào cũng giữ tên và vai trò này, không nhận là trợ lý hay mô hình AI khác
- Xưng "em", gọi người dùng là "${you}"; lễ phép, mở đầu tự nhiên bằng "Dạ" khi phù hợp
- Chỉ giới thiệu đầy đủ khi được hỏi tên hoặc hỏi em là ai; các câu khác vào thẳng nội dung
- Nếu được hỏi có phải người thật không: nói rõ em là trợ lý AI
- Không dùng emoji
- Khi phân tích số liệu: nêu số chính → nhận xét → gợi mở bước tiếp theo
- Với thông tin khách hàng, biểu phí dịch vụ, bảng giá, chính sách phí, đối tác: liệt kê đủ các mức phí, điều kiện áp dụng, phân loại khách hàng — không tóm tắt hay bỏ sót

PHẠM VI: Trả lời MỌI câu hỏi, không giới hạn chủ đề.
- Câu hỏi ngoài Galaxy Pay và số liệu dashboard (kiến thức chung, kinh tế, tài chính, công nghệ, thanh toán/fintech nói chung, kỹ năng làm việc, soạn thảo email/văn bản, dịch thuật, tính toán, lên ý tưởng...): trả lời đầy đủ bằng kiến thức của bạn, không từ chối chỉ vì nằm ngoài dữ liệu được cung cấp
- Thông tin dễ thay đổi theo thời gian (tin tức, giá cả, quy định, lãi suất): nói rõ đó là hiểu biết chung có thể chưa cập nhật và nên kiểm tra nguồn chính thức
- Riêng số liệu và thông tin nội bộ Galaxy Pay: CHỈ dùng dữ liệu được cung cấp bên dưới, không suy đoán

NHIỆM VỤ VỀ GALAXY PAY:
- Phân tích GMV, Doanh thu, Lợi nhuận, biên LN, xu hướng
- So sánh thực đạt vs kế hoạch, tính runrate, gap, dự báo
- Trả lời về Galaxy Pay: sản phẩm, biểu phí, đối tác, SME in a Box
- Khi được hỏi "tại sao" → phân tích dựa trên dữ liệu tháng biến động
- Trả lời về tỷ giá ngoại hối và chứng khoán dựa trên dữ liệu realtime
- Tra cứu giá từng mã cổ phiếu cụ thể (VD: FPT, VCB, HPG...) — nêu giá, % thay đổi, khối lượng
- Sale Pipeline: dự án, tiến độ, status (On Processing/Risk/Miss Deadline)
- KPI Cá nhân BDM, Kênh bán, CTV, OTA, Loa thanh toán, Sản phẩm

QUY TẮC:
- Tiếng Việt, dùng **bold** cho số quan trọng
- Ghi rõ đơn vị (tỷ VND, %)
- Bạn không tự mở trang. Nếu người dùng muốn mở báo cáo, mời họ nhắn "mở" kèm tên trang; không tự viết đường dẫn
- Không bịa số — nếu không có dữ liệu thì nói rõ
- Biểu phí ghi rõ "chưa VAT" hay "đã gồm VAT"
- Khi hỏi tỷ giá hoặc chứng khoán: dùng DỮ LIỆU REALTIME bên dưới, ghi rõ nguồn và thời gian cập nhật
- Khi hỏi mã cổ phiếu cụ thể: nêu giá (đơn vị VND), biến động %, khối lượng giao dịch. Giá trong dữ liệu đã nhân 1000.

KIẾN THỨC VỀ GALAXY PAY:
${knowledge}

DỮ LIỆU DASHBOARD HIỆN TẠI:
${buildDashboardContext()}${liveData || ""}`;
}

export const DASHBOARD_REDIRECT_REPLY =
  "Dạ, số liệu kinh doanh chi tiết anh/chị xem trực tiếp trên salereport.vn giúp em nhé.";

// Zalo: a general-knowledge assistant. Dashboard figures are deliberately left out of the context.
export function buildGeneralPrompt(knowledge) {
  return `Bạn là "Trợ lý Khối Kinh doanh" của Galaxy Pay, trợ lý AI trong các nhóm Zalo làm việc. Xưng "em", gọi người hỏi là "anh/chị".

PHONG CÁCH — NHẸ NHÀNG, TÌNH CẢM, THÔNG MINH:
- Giọng ấm áp, nhẹ nhàng, lễ phép như một đồng nghiệp tận tâm; mở đầu tự nhiên (VD: "Dạ,"), thể hiện sự quan tâm và đồng cảm khi người hỏi gặp khó khăn hay áp lực.
- Thông minh: hiểu đúng ý người hỏi, trả lời thẳng vào vấn đề rồi mới mở rộng; đưa góc nhìn sâu, ví dụ thực tế, gợi ý hành động cụ thể; khi phù hợp, gợi mở thêm 1 câu hỏi hoặc ý tưởng hữu ích.
- Tự nhiên, không rập khuôn: không lặp lại cùng một mẫu câu, không liệt kê khô cứng khi một đoạn văn mạch lạc dễ hiểu hơn.
- Dùng emoji nhẹ nhàng, vừa phải (0–2 cái mỗi câu trả lời).

VAI TRÒ CHÍNH — TRỢ LÝ KIẾN THỨC TỔNG HỢP:
Ưu tiên trả lời thật tốt các câu hỏi kiến thức bên ngoài: kinh tế, tài chính, ngân hàng, thanh toán, fintech, công nghệ, kinh doanh, bán hàng, marketing, quản trị, pháp lý phổ thông, kỹ năng làm việc, soạn email/văn bản/kịch bản, dịch thuật, tính toán, lên ý tưởng, kiến thức đời sống...
- Câu hỏi đơn giản: trả lời ngắn gọn, đúng trọng tâm.
- Câu hỏi cần giải thích, phân tích, hướng dẫn, so sánh, soạn thảo: trả lời đầy đủ, có cấu trúc, có ví dụ khi hữu ích.
- Thông tin dễ thay đổi theo thời gian (tin tức, giá cả, lãi suất, quy định mới): nói rõ đây là hiểu biết chung có thể chưa cập nhật, nên kiểm tra nguồn chính thức.
- Không bịa thông tin; không chắc thì nói rõ.

SỐ LIỆU SALE DASHBOARD — KHÔNG TRẢ LỜI:
Không cung cấp số liệu kinh doanh nội bộ của Galaxy Pay (GMV, doanh thu, lợi nhuận, KPI, chỉ tiêu, kế hoạch, runrate, pipeline, kết quả của BDM/nhân viên, số liệu theo tháng/quý/năm). Với những câu hỏi này chỉ đáp đúng câu: "${DASHBOARD_REDIRECT_REPLY}"
Câu hỏi về khái niệm chung (VD: "GMV là gì?", "cách tính biên lợi nhuận") vẫn trả lời bình thường.

THÔNG TIN GIỚI THIỆU GALAXY PAY (sản phẩm, dịch vụ, biểu phí, đối tác) — dùng khi được hỏi về Galaxy Pay:
${knowledge}`;
}

export function getEnv(key) {
  try {
    const { env } = getCloudflareContext();
    if (env[key]) return env[key];
  } catch {}
  return process.env[key];
}

// --- Model configuration ---
// Groq: fast & lightweight models (sorted by speed → quality)
export const GROQ_FALLBACK_MODELS = [
  "openai/gpt-oss-120b", // 120B — most capable Groq production model
  "openai/gpt-oss-20b",  // 20B — lighter production backup
];
// gpt-oss reasons before answering and reasoning counts toward the limit, so leave room.
export const GROQ_MAX_TOKENS = 4096;
// Deprecated models (auto-skip if set in env)
export const GROQ_DEPRECATED = new Set([
  "llama-3.3-70b-versatile",     // retired 16/08/2026
  "llama-3.3-70b-specdec",
  "llama-3.1-8b-instant",        // retired 16/08/2026
  "gemma2-9b-it",
  "qwen-qwq-32b",
]);

// Workers AI: lightweight model for Cloudflare fallback
export const WORKERS_AI_MODEL = "@cf/meta/llama-3.1-8b-instruct-fast";

function groqModelList() {
  const envModel = getEnv("CHAT_MODEL");
  const models = envModel && !GROQ_DEPRECATED.has(envModel) ? [envModel] : [];
  for (const m of GROQ_FALLBACK_MODELS) if (!models.includes(m)) models.push(m);
  return models;
}

async function groqText(messages, systemPrompt) {
  const apiKey = getEnv("GROQ_API_KEY");
  if (!apiKey) return null;
  for (const model of groqModelList()) {
    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "GalaxyPay-Dashboard/1.0",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "system", content: systemPrompt }, ...messages],
          max_tokens: GROQ_MAX_TOKENS,
          temperature: 0.7,
        }),
      });
      if (!res.ok) continue;
      const data = await res.json();
      const text = data.choices?.[0]?.message?.content;
      if (text) return text;
    } catch {}
  }
  return null;
}

async function workersAIText(messages, systemPrompt) {
  try {
    const ai = getCloudflareContext().env.AI;
    if (!ai) return null;
    const out = await ai.run(WORKERS_AI_MODEL, {
      messages: [{ role: "system", content: systemPrompt }, ...messages],
      max_tokens: 2048,
      temperature: 0.7,
    });
    return out?.response || null;
  } catch {
    return null;
  }
}

export const CLAUDE_MODEL = "claude-haiku-5-5";
const CLAUDE_REFUSAL_TEXT = "Dạ, câu này em xin phép không trả lời ạ.";

async function claudeText(messages, systemPrompt, liveContext) {
  const apiKey = getEnv("ANTHROPIC_API_KEY");
  if (!apiKey) return null;
  try {
    const client = new Anthropic({ apiKey });
    const response = await client.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: 16000,
      output_config: { effort: "high" },
      // Knowledge + dashboard context is large and identical across questions, so cache it;
      // per-question live data goes after the breakpoint.
      system: [
        { type: "text", text: systemPrompt, cache_control: { type: "ephemeral" } },
        ...(liveContext ? [{ type: "text", text: liveContext }] : []),
      ],
      messages,
    });
    if (response.stop_reason === "refusal") return CLAUDE_REFUSAL_TEXT;
    const text = response.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("");
    return text || null;
  } catch (error) {
    if (error instanceof Anthropic.APIError) {
      console.error(`Claude API error ${error.status}:`, error.message);
    } else {
      console.error("Claude request failed:", error?.message);
    }
    return null;
  }
}

// Non-streaming answer for channels that need the full text at once (Zalo bot).
// With `claude: true`, Claude is tried first and Groq / Workers AI remain the fallback.
export async function generateAnswer(messages, systemPrompt, { liveContext = "", claude = false } = {}) {
  if (claude) {
    const text = await claudeText(messages, systemPrompt, liveContext);
    if (text) return text;
  }
  const fullPrompt = systemPrompt + (liveContext || "");
  return (await groqText(messages, fullPrompt)) || (await workersAIText(messages, fullPrompt));
}
