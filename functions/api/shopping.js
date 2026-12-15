/*
 * 待購清單的後端（Cloudflare Pages Functions，網址 /api/shopping）。
 *
 *   GET  /api/shopping                                              即時讀 Notion「待購清單」，回傳 { items: [...], shops: [...], cats: [...] }
 *                                                                   （items 形狀同 notion-data.js 的 shopping；shops 是「店家」總表的店名、cats 是「分類」欄的選項，給新增表單選）
 * 店家：「店家連結」（連到店家總表）；寫入時店名換成總表的那一列（總表沒有就新增）
 *   POST /api/shopping  { action: "want", pass, family, id, on }    勾或取消「我要買」（改那一列的「要買的家庭」）
 *   POST /api/shopping  { action: "shopwant", pass, family, id, on } 勾或取消「想逛」（id 是「店家」表那一列，改它的「想逛的家庭」），回 { store }
 *   POST /api/shopping  { action: "got",  pass, family, id, on }    勾或取消「已買」（改那一列的「已買的家庭」）
 *   POST /api/shopping  { action: "add",  pass, family, item }      新增一樣推薦商品（item.photo 是縮好的照片 { name, type, data: base64 }，存進「圖片檔」）
 *   POST /api/shopping  { action: "edit", pass, family, id, item }  修改一樣商品（品名、日文名、分類、店家、日期、參考價格、備註、連結）；
 *        照片：item.keep = { link: 留不留「圖片」網址, files: [要留下的「圖片檔」是第幾張] }，item.photos 是新加的照片（最多 6 張）；
 *                                                                   要買的家庭、已買的家庭、推薦人不動
 *   POST /api/shopping  { action: "delete", pass, family, id }      刪除一樣商品（移到 Notion 的垃圾桶，30 天內可以救回）
 *
 * 環境變數（Cloudflare Pages 專案 → Settings → Variables and Secrets，類型選 Secret）：
 *   NOTION_TOKEN  Notion 連線金鑰（讀取＋插入＋更新內容），只連到「網站資料」那一頁
 *   FAMILY_PASS   家庭密碼，網站第一次寫入時會問，記在各自的手機上
 *
 * 只能改「待購清單」這張表：改之前先確認那一頁的上層是這張表。不能刪除，也不能改其他欄位；
 * 家庭只接受 Notion「旅伴」表的家庭、日期只接受 lib/shopping.mjs 列的那些；分類、店家可以新增。
 */
import { SHOP_DB, isDate, rowOf, shopItem, shopItems } from "../../lib/shopping.mjs";
import { json, notion, queryAll, bare, text, link, rich, readWrite, uploadFile, families } from "../../lib/server.mjs";
import { loadStores, linkStores, storeIds, STORE_DB, storeItem } from "../../lib/stores.mjs";
/* 一列（或剛寫完的那一頁）→ 網站的形狀，店名照店家總表 */
function itemOf(row, stores) { return shopItem(linkStores([row], stores, true)[0]); }

const COL = { want: "要買的家庭", got: "已買的家庭" };
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

export async function onRequestGet({ env }) {
  if (!env.NOTION_TOKEN) return json({ error: "not-configured" }, 503);
  try {
    const [rows, db, stores] = await Promise.all([queryAll(env, SHOP_DB, rowOf), notion(env, "databases/" + SHOP_DB, "GET"), loadStores(env)]);
    const p = db.properties || {};
    const shops = stores.map((s) => s.name);
    const cats = p["分類"] && p["分類"].select ? p["分類"].select.options.map((o) => o.name) : [];
    return json({ items: shopItems(linkStores(rows, stores, true)), shops, cats });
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
      /* 代購：記帳時幫別家勾「已買」，who 是那一家（要在旅伴名單裡）；沒給就是自己家 */
      const who = b.who || b.family;
      if ((await families(env)).indexOf(who) < 0) return json({ error: "bad-family" }, 400);
      if (!/^[0-9a-f-]{32,36}$/i.test(String(b.id || ""))) return json({ error: "bad-id" }, 400);
      const page = await notion(env, "pages/" + b.id, "GET");
      if (!page.parent || bare(page.parent.database_id) !== SHOP_DB || page.archived) return json({ error: "not-found" }, 404);
      const now = rowOf(page)[col] || [];
      const next = b.on ? (now.indexOf(who) >= 0 ? now : now.concat(who)) : now.filter((f) => f !== who);
      const done = await notion(env, "pages/" + b.id, "PATCH", { properties: { [col]: { multi_select: next.map((n) => ({ name: n })) } } });
      return json({ item: itemOf(rowOf(done), await loadStores(env)) });
    }
    /* 勾或取消「想逛」：改「店家」表那一列的「想逛的家庭」，跟商品的「我要買」同一套 */
    if (b.action === "shopwant") {
      if ((await families(env)).indexOf(b.family) < 0) return json({ error: "bad-family" }, 400);
      if (!/^[0-9a-f-]{32,36}$/i.test(String(b.id || ""))) return json({ error: "bad-id" }, 400);
      const page = await notion(env, "pages/" + b.id, "GET");
      if (!page.parent || bare(page.parent.database_id) !== STORE_DB || page.archived) return json({ error: "not-found" }, 404);
      const now = rowOf(page)["想逛的家庭"] || [];
      const next = b.on ? (now.indexOf(b.family) >= 0 ? now : now.concat(b.family)) : now.filter((f) => f !== b.family);
      const done = await notion(env, "pages/" + b.id, "PATCH", { properties: { "想逛的家庭": { multi_select: next.map((n) => ({ name: n })) } } });
      return json({ store: storeItem(rowOf(done)) });
    }
    if (b.action === "delete") {
      if (!/^[0-9a-f-]{32,36}$/i.test(String(b.id || ""))) return json({ error: "bad-id" }, 400);
      const p0 = await notion(env, "pages/" + b.id, "GET");
      if (!p0.parent || bare(p0.parent.database_id) !== SHOP_DB || p0.archived) return json({ error: "not-found" }, 404);
      await notion(env, "pages/" + b.id, "PATCH", { archived: true });
      return json({ ok: true, id: b.id });
    }
    /* 新增推薦：品名必填；推薦人＝自己家；勾了「我們家也要買」就順便加進要買的家庭。修改：先確認那一頁在待購清單裡 */
    if (b.action === "add" || b.action === "edit") {
      const edit = b.action === "edit";
      let page0 = null;
      if (edit) {
        if (!/^[0-9a-f-]{32,36}$/i.test(String(b.id || ""))) return json({ error: "bad-id" }, 400);
        page0 = await notion(env, "pages/" + b.id, "GET");
        if (!page0.parent || bare(page0.parent.database_id) !== SHOP_DB || page0.archived) return json({ error: "not-found" }, 404);
      }
      const it = b.item || {}, name = text(it.name, 60);
      if (!name) return json({ error: "no-name" }, 400);
      /* 店家：用頓號、逗號或斜線分開，最多 5 家（Notion 的選項名稱不能有逗號）；換成店家總表的那幾列 */
      const shopNames = String(it.shop || "").split(/[、,，\/]/).map((s) => text(s, 30)).filter(Boolean).slice(0, 5);
      const stores = await loadStores(env);
      const props = {
        "品名": { title: rich(name) },
        "日文名": { rich_text: rich(text(it.ja, 80)) },
        "店家連結": { relation: await storeIds(env, shopNames, stores) },
        "備註": { rich_text: rich(text(it.note, 100)) },
        "推薦人": { rich_text: rich(b.family) },
        /* 分類：選現有的或新增；Notion 遇到沒有的名稱會自動加成新選項（名稱不能有逗號） */
        "分類": { select: { name: text(String(it.cat || "").replace(/[,，]/g, " "), 20) || "其他" } },
        "要買的家庭": { multi_select: it.want ? [{ name: b.family }] : [] }
      };
      if (edit) { delete props["推薦人"]; delete props["要買的家庭"]; }
      if (isDate(it.date)) props["日期"] = { select: { name: it.date } }; else if (edit) props["日期"] = { select: null };
      if (link(it.img)) props["圖片"] = { url: link(it.img) };
      if (link(it.url)) props["連結"] = { url: link(it.url) }; else if (edit) props["連結"] = { url: null };
      const price = Math.round(Number(it.price));
      if (price > 0 && price < 10000000) props["參考價格"] = { number: price }; else if (edit) props["參考價格"] = { number: null };
      /* 照片：網頁已經縮成 JPEG；這裡再檢查一次類型和大小（每張 5MB 以內），上傳到 Notion 後放進「圖片檔」 */
      const photos = (Array.isArray(it.photos) ? it.photos : it.photo ? [it.photo] : []).filter((x) => x && x.data).slice(0, 6);
      const uploaded = [];
      for (const ph of photos) {
        if (PHOTO_TYPES.indexOf(ph.type) < 0) return json({ error: "bad-photo" }, 400);
        const bytes = Uint8Array.from(atob(String(ph.data)), (c) => c.charCodeAt(0));
        if (bytes.length > 5 * 1024 * 1024) return json({ error: "photo-too-big" }, 400);
        uploaded.push({ type: "file_upload", file_upload: { id: await uploadFile(env, "photo.jpg", ph.type, bytes) }, name: "photo.jpg" });
      }
      let kept = [];
      if (edit && it.keep && typeof it.keep === "object") {
        /* 修改：原本的圖片檔留下勾選的那幾張（照 Notion 回傳的樣子送回去），再接上新加的；「圖片」網址沒留就清掉 */
        const idx = Array.isArray(it.keep.files) ? it.keep.files.map(Number) : [];
        kept = ((page0.properties["圖片檔"] || {}).files || []).filter((f, i) => idx.indexOf(i) >= 0);
        props["圖片檔"] = { files: kept.concat(uploaded) };
        if (!it.keep.link) props["圖片"] = { url: null };
      } else if (uploaded.length) props["圖片檔"] = { files: uploaded };
      let page;
      if (!edit) page = await notion(env, "pages", "POST", { parent: { database_id: SHOP_DB }, properties: props });
      else {
        try { page = await notion(env, "pages/" + b.id, "PATCH", { properties: props }); }
        catch (e) {
          /* Notion 不收原樣送回的舊檔案時：把要留的舊圖重新下載、再上傳一次 */
          if (!kept.length) throw e;
          console.warn("shopping_keep_files_retry", e.message);
          const again = [];
          for (const f of kept) {
            const url = f.file ? f.file.url : f.external ? f.external.url : "";
            if (f.external) { again.push(f); continue; }
            const r = await fetch(url);
            if (!r.ok) continue;
            const bytes = new Uint8Array(await r.arrayBuffer());
            again.push({ type: "file_upload", file_upload: { id: await uploadFile(env, f.name || "photo.jpg", r.headers.get("content-type") || "image/jpeg", bytes) }, name: f.name || "photo.jpg" });
          }
          props["圖片檔"] = { files: again.concat(uploaded) };
          page = await notion(env, "pages/" + b.id, "PATCH", { properties: props });
        }
      }
      return json({ item: itemOf(rowOf(page), stores) });
    }
    return json({ error: "bad-action" }, 400);
  } catch (e) {
    /* 錯誤記在 Cloudflare 的 Functions 日誌（Pages 專案 → Functions → Real-time logs） */
    console.error("shopping_write_failed", b.action, e.message);
    return json({ error: "notion" }, 502);
  }
}
