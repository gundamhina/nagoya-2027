/*
 * 待購清單的後端（Cloudflare Pages Functions，網址 /api/shopping）。
 *
 *   GET  /api/shopping                                              即時讀 Notion「待購清單」，回傳 { items: [...], shops: [...], cats: [...] }
 *                                                                   （items 形狀同 notion-data.js 的 shopping；shops、cats 是「店家」「分類」欄的全部選項，給新增表單選）
 *   POST /api/shopping  { action: "want", pass, family, id, on }    勾或取消「我要買」（改那一列的「要買的家庭」）
 *   POST /api/shopping  { action: "got",  pass, family, id, on }    勾或取消「已買」（改那一列的「已買的家庭」）
 *   POST /api/shopping  { action: "add",  pass, family, item }      新增一樣推薦商品（item.photo 是縮好的照片 { name, type, data: base64 }，存進「圖片檔」）
 *
 * 環境變數（Cloudflare Pages 專案 → Settings → Variables and Secrets，類型選 Secret）：
 *   NOTION_TOKEN  Notion 連線金鑰（讀取＋插入＋更新內容），只連到「網站資料」那一頁
 *   FAMILY_PASS   家庭密碼，網站第一次寫入時會問，記在各自的手機上
 *
 * 只能改「待購清單」這張表：改之前先確認那一頁的上層是這張表。不能刪除，也不能改其他欄位；
 * 家庭只接受 Notion「旅伴」表的家庭、日期只接受 lib/shopping.mjs 列的那些；分類、店家可以新增。
 */
import { SHOP_DB, DATES, rowOf, shopItem, shopItems } from "../../lib/shopping.mjs";
import { json, notion, queryAll, bare, text, link, rich, readWrite, uploadFile } from "../../lib/server.mjs";

const COL = { want: "要買的家庭", got: "已買的家庭" };
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

export async function onRequestGet({ env }) {
  if (!env.NOTION_TOKEN) return json({ error: "not-configured" }, 503);
  try {
    const [rows, db] = await Promise.all([queryAll(env, SHOP_DB, rowOf), notion(env, "databases/" + SHOP_DB, "GET")]);
    const p = db.properties || {};
    const shops = p["店家"] && p["店家"].multi_select ? p["店家"].multi_select.options.map((o) => o.name) : [];
    const cats = p["分類"] && p["分類"].select ? p["分類"].select.options.map((o) => o.name) : [];
    return json({ items: shopItems(rows), shops, cats });
  }
  catch (e) { console.error("shopping_list_failed", e.message); return json({ error: "notion" }, 502); }
}

export async function onRequestPost({ request, env }) {
  const { body: b, error } = await readWrite(request, env);
  if (error) return error;
  try {
    /* 勾或取消「我要買」「已買」：先讀那一列目前的家庭，加上或拿掉自己家再寫回去 */
    if (COL[b.action]) {
      const col = COL[b.action];
      if (!/^[0-9a-f-]{32,36}$/i.test(String(b.id || ""))) return json({ error: "bad-id" }, 400);
      const page = await notion(env, "pages/" + b.id, "GET");
      if (!page.parent || bare(page.parent.database_id) !== SHOP_DB || page.archived) return json({ error: "not-found" }, 404);
      const now = rowOf(page)[col] || [];
      const next = b.on ? (now.indexOf(b.family) >= 0 ? now : now.concat(b.family)) : now.filter((f) => f !== b.family);
      const done = await notion(env, "pages/" + b.id, "PATCH", { properties: { [col]: { multi_select: next.map((n) => ({ name: n })) } } });
      return json({ item: shopItem(rowOf(done)) });
    }
    /* 新增推薦：品名必填；推薦人＝自己家；勾了「我們家也要買」就順便加進要買的家庭 */
    if (b.action === "add") {
      const it = b.item || {}, name = text(it.name, 60);
      if (!name) return json({ error: "no-name" }, 400);
      const props = {
        "品名": { title: rich(name) },
        "日文名": { rich_text: rich(text(it.ja, 80)) },
        /* 店家是多選：用頓號、逗號或斜線分開，最多 5 家（Notion 的選項名稱不能有逗號） */
        "店家": { multi_select: String(it.shop || "").split(/[、,，\/]/).map((s) => text(s, 30)).filter(Boolean).slice(0, 5).map((n) => ({ name: n })) },
        "備註": { rich_text: rich(text(it.note, 100)) },
        "推薦人": { rich_text: rich(b.family) },
        /* 分類：選現有的或新增；Notion 遇到沒有的名稱會自動加成新選項（名稱不能有逗號） */
        "分類": { select: { name: text(String(it.cat || "").replace(/[,，]/g, " "), 20) || "其他" } },
        "要買的家庭": { multi_select: it.want ? [{ name: b.family }] : [] }
      };
      if (DATES.indexOf(it.date) >= 0) props["日期"] = { select: { name: it.date } };
      if (link(it.img)) props["圖片"] = { url: link(it.img) };
      if (link(it.url)) props["連結"] = { url: link(it.url) };
      const price = Math.round(Number(it.price));
      if (price > 0 && price < 10000000) props["參考價格"] = { number: price };
      /* 照片：網頁已經縮成 JPEG；這裡再檢查一次類型和大小（5MB 以內），上傳到 Notion 後放進「圖片檔」 */
      if (it.photo && it.photo.data) {
        if (PHOTO_TYPES.indexOf(it.photo.type) < 0) return json({ error: "bad-photo" }, 400);
        const bytes = Uint8Array.from(atob(String(it.photo.data)), (c) => c.charCodeAt(0));
        if (bytes.length > 5 * 1024 * 1024) return json({ error: "photo-too-big" }, 400);
        const id = await uploadFile(env, "photo.jpg", it.photo.type, bytes);
        props["圖片檔"] = { files: [{ type: "file_upload", file_upload: { id }, name: "photo.jpg" }] };
      }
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
