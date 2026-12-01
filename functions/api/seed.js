/*
 * 一次性搬家用（v3.18）：把原本寫在 trip-data.js 的私人資料寫進 Notion「網站私人資料」頁，變成一個個程式碼區塊。
 *
 *   POST /api/seed   內容是 [{ path, value, compact }] 的 JSON
 *
 * 不用登入，但內容的 SHA-256 要跟 SEED 一模一樣才會寫，所以只有手上有那份原始資料的人能用，
 * 也只能寫進那份資料；網址公開沒關係。那一頁已經有程式碼區塊就不寫（不會重複）。
 * 搬完之後下一版就刪掉這個檔。
 */
import { PRIVATE_PAGE, chunks } from "../../lib/private.mjs";
import { json, notion, blocksOf } from "../../lib/server.mjs";

const SEED = "47c657bde6469f4365311f7956f9fdbbda58ed23245c8398bac62d2557630396";

async function sha256(text) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function onRequestPost({ request, env }) {
  if (!env.NOTION_TOKEN) return json({ error: "not-configured" }, 503);
  const text = await request.text();
  if ((await sha256(text)) !== SEED) return json({ error: "forbidden" }, 403);
  try {
    if ((await blocksOf(env, PRIVATE_PAGE)).some((b) => b.type === "code")) return json({ error: "already-seeded" }, 409);
    const items = JSON.parse(text);
    for (const it of items) {
      const body = "// " + it.path + "\n" + (it.compact ? JSON.stringify(it.value) : JSON.stringify(it.value, null, 2));
      const rich = chunks(body).map((c) => ({ type: "text", text: { content: c } }));
      if (rich.length > 100) return json({ error: "too-big", path: it.path }, 400);
      await notion(env, "blocks/" + PRIVATE_PAGE + "/children", "PATCH", { children: [{ object: "block", type: "code", code: { language: "json", rich_text: rich } }] });
    }
    return json({ ok: true, blocks: items.length });
  } catch (e) {
    console.error("seed_failed", e.message);
    return json({ error: "notion" }, 502);
  }
}
