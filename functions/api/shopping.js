/*
 * 待購清單的後端（Cloudflare Pages Functions，網址 /api/shopping）。
 *
 *   GET  /api/shopping                                              即時讀 Notion「待購清單」，回傳 { items: [...] }（形狀同 notion-data.js 的 shopping）
 *   POST /api/shopping  { action: "want", pass, family, id, on }    勾或取消「我要買」（改那一列的「要買的家庭」）
 *   POST /api/shopping  { action: "add",  pass, family, item }      新增一樣推薦商品
 *
 * 環境變數（Cloudflare Pages 專案 → Settings → Variables and Secrets，類型選 Secret）：
 *   NOTION_TOKEN  Notion 連線金鑰（讀取＋插入＋更新內容），只連到「網站同步用（公開內容）」那一頁
 *   FAMILY_PASS   家庭密碼，網站第一次寫入時會問，記在各自的手機上
 *
 * 只能改「待購清單」這張表：改之前先確認那一頁的上層是這張表。不能刪除，也不能改其他欄位；
 * 選項（家庭、分類、日期）只接受 lib/shopping.mjs 列的那些。
 */
import { SHOP_DB, CATS, DATES, rowOf, shopItem, shopItems } from "../../lib/shopping.mjs";
import { json, notion, queryAll, bare, text, link, rich, readWrite } from "../../lib/server.mjs";

export async function onRequestGet({ env }) {
  if (!env.NOTION_TOKEN) return json({ error: "not-configured" }, 503);
  try { return json({ items: shopItems(await queryAll(env, SHOP_DB, rowOf)) }); }
  catch (e) { console.error("shopping_list_failed", e.message); return json({ error: "notion" }, 502); }
}

export async function onRequestPost({ request, env }) {
  const { body: b, error } = await readWrite(request, env);
  if (error) return error;
  try {
    /* 勾或取消「我要買」：先讀那一列目前的「要買的家庭」，加上或拿掉自己家再寫回去 */
    if (b.action === "want") {
      if (!/^[0-9a-f-]{32,36}$/i.test(String(b.id || ""))) return json({ error: "bad-id" }, 400);
      const page = await notion(env, "pages/" + b.id, "GET");
      if (!page.parent || bare(page.parent.database_id) !== SHOP_DB || page.archived) return json({ error: "not-found" }, 404);
      const now = rowOf(page)["要買的家庭"] || [];
      const want = b.on ? (now.indexOf(b.family) >= 0 ? now : now.concat(b.family)) : now.filter((f) => f !== b.family);
      const done = await notion(env, "pages/" + b.id, "PATCH", { properties: { "要買的家庭": { multi_select: want.map((n) => ({ name: n })) } } });
      return json({ item: shopItem(rowOf(done)) });
    }
    /* 新增推薦：品名必填；推薦人＝自己家；勾了「我們家也要買」就順便加進要買的家庭 */
    if (b.action === "add") {
      const it = b.item || {}, name = text(it.name, 60);
      if (!name) return json({ error: "no-name" }, 400);
      const props = {
        "品名": { title: rich(name) },
        "日文名": { rich_text: rich(text(it.ja, 80)) },
        "店家": { rich_text: rich(text(it.shop, 40)) },
        "備註": { rich_text: rich(text(it.note, 100)) },
        "推薦人": { rich_text: rich(b.family) },
        "分類": { select: { name: CATS.indexOf(it.cat) >= 0 ? it.cat : "其他" } },
        "要買的家庭": { multi_select: it.want ? [{ name: b.family }] : [] }
      };
      if (DATES.indexOf(it.date) >= 0) props["日期"] = { select: { name: it.date } };
      if (link(it.img)) props["圖片"] = { url: link(it.img) };
      if (link(it.url)) props["連結"] = { url: link(it.url) };
      const page = await notion(env, "pages", "POST", { parent: { database_id: SHOP_DB }, properties: props });
      return json({ item: shopItem(rowOf(page)) });
    }
    return json({ error: "bad-action" }, 400);
  } catch (e) {
    /* 錯誤記在 Cloudflare 的 Functions 日誌（Pages 專案 → Functions → Real-time logs） */
    console.error("shopping_write_failed", b.action, e.message);
    return json({ error: "notion" }, 502);
  }
}
