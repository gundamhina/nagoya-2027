/*
 * 待購清單的自動辨識：網頁把縮好的商品照片傳上來，用 Cloudflare Workers AI 的看圖模型猜品名、日文名、分類。
 *
 *   POST /api/identify  { pass, family, photo: { type, data: base64 }, cats: [...] }
 *   → { name, ja, cat }（猜不出來的欄位是空字串）
 *
 * 要在 Cloudflare Pages 專案加 Workers AI 綁定，變數名稱 AI（Settings → Bindings → Add → Workers AI），加完重新部署；
 * 沒有綁定時回 503，網頁就不顯示辨識結果。
 * 先用 Llama 4 Scout（訊息裡放圖片）；不行再用 Llama 3.2 Vision（第一次要先送 "agree" 同意 Meta 的授權）。
 * 用量算在 Workers AI 的免費額度（每天 10,000 Neurons）裡。
 */
import { json, text, readWrite } from "../../lib/server.mjs";

const SCOUT = "@cf/meta/llama-4-scout-17b-16e-instruct", VISION = "@cf/meta/llama-3.2-11b-vision-instruct";
const TYPES = ["image/jpeg", "image/png", "image/webp"];

function prompt(cats) {
  return "這是在日本店裡拍的一樣商品。請看包裝，只回答一段 JSON，不要其他文字：" +
    '{"name":"台灣常用的繁體中文商品名稱，短一點","ja":"包裝上印的日文商品名稱（照抄，看不清楚就空字串）","cat":"分類"}。' +
    "分類從這些選一個最接近的：" + cats.join("、") + "。看不出是什麼商品就全部填空字串。";
}
function reply(r) { return r && typeof r.response === "string" ? r.response : JSON.stringify((r && r.response) || ""); }

async function ask(env, p, b64, bytes) {
  try {
    return reply(await env.AI.run(SCOUT, {
      messages: [{ role: "user", content: [{ type: "text", text: p }, { type: "image_url", image_url: { url: "data:image/jpeg;base64," + b64 } }] }],
      max_tokens: 300
    }));
  } catch (e) { console.warn("identify_scout_failed", e.message); }
  const run = () => env.AI.run(VISION, { prompt: p, image: [...bytes], max_tokens: 300 });
  try { return reply(await run()); } catch (e) {
    if (!/agree/i.test(e.message)) throw e;
    await env.AI.run(VISION, { prompt: "agree" });
    return reply(await run());
  }
}

export async function onRequestPost({ request, env }) {
  const { body: b, error } = await readWrite(request, env);
  if (error) return error;
  if (!env.AI) return json({ error: "no-ai" }, 503);
  const ph = b.photo || {};
  if (TYPES.indexOf(ph.type) < 0 || !ph.data) return json({ error: "bad-photo" }, 400);
  const bytes = Uint8Array.from(atob(String(ph.data)), (c) => c.charCodeAt(0));
  if (bytes.length > 5 * 1024 * 1024) return json({ error: "photo-too-big" }, 400);
  const cats = (Array.isArray(b.cats) ? b.cats : []).map((c) => text(c, 20)).filter(Boolean).slice(0, 30);
  try {
    const out = await ask(env, prompt(cats.length ? cats : ["其他"]), String(ph.data), bytes);
    const m = out.match(/\{[\s\S]*\}/);
    const j = m ? JSON.parse(m[0]) : {};
    const cat = text(j.cat, 20);
    return json({ name: text(j.name, 60), ja: text(j.ja, 80), cat: cats.indexOf(cat) >= 0 ? cat : "" });
  } catch (e) {
    console.error("identify_failed", e.message);
    return json({ error: "ai" }, 502);
  }
}
