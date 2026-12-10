/*
 * 待購清單：Notion 資料列 → 網站要的形狀，以及 Notion 屬性的讀法。
 * 兩個地方共用：functions/assets/notion-data.js.js（網站載入時即時讀 Notion）
 * 和 functions/api/shopping.js（待購清單的讀寫）。改規則只改這一份。
 * 只用標準 JavaScript，Node 和 Cloudflare Workers 都能跑。
 */
import { IDS } from "./notion-ids.mjs";
export const NOTION_VERSION = "2022-06-28";
export const SHOP_DB = IDS.shopping;   // 網站資料／待購清單

/* 日期欄的值長這樣：3/14（月/日）。哪幾天由 Notion 決定，這裡只檢查格式 */
export function isDate(s) { return /^\d{1,2}\/\d{1,2}$/.test(String(s || "")); }

/* Notion 的屬性值轉成一般的值：文字、數字、單選、多選（陣列）、勾選、網址 */
export function val(p) {
  if (!p) return null;
  switch (p.type) {
    case "title": case "rich_text": return p[p.type].map((t) => t.plain_text).join("").trim();
    case "number": return p.number;
    case "select": return p.select ? p.select.name : null;
    case "multi_select": return p.multi_select.map((o) => o.name);
    case "checkbox": return p.checkbox;
    case "url": return p.url || null;
    case "date": return p.date ? p.date.start : null;
    case "relation": return p.relation.map((x) => x.id);
    /* 檔案欄：第一個檔案的網址（上傳到 Notion 的檔案網址約一小時後失效，網站每次都即時讀，所以拿到的都是新的） */
    case "files": { const f = p.files[0]; return f ? (f.file ? f.file.url : f.external ? f.external.url : null) : null; }
    default: return null;
  }
}
/* 一頁（一列）→ { 欄位名: 值, _id: 頁面 id, _created: 建立時間（ISO）, _cover: 頁面封面圖的網址, _files: { 檔案欄名: [網址…] } } */
export function rowOf(page) {
  const c = page.cover, row = { _id: page.id, _created: page.created_time || "", _cover: c ? (c.file ? c.file.url : c.external ? c.external.url : null) : null, _files: {} };
  for (const k in page.properties) {
    const p = page.properties[k];
    row[k] = val(p);
    if (p && p.type === "files") row._files[k] = p.files.map((f) => (f.file ? f.file.url : f.external ? f.external.url : "")).filter(Boolean);
  }
  return row;
}

function esc(s) { return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function line(s) { return esc(s).replace(/\n/g, "<br>"); }
function http(s) { return /^https?:\/\//i.test(s || "") ? s : ""; }

/* 一列待購 → 網站的一張卡。name、shop、note 是跳脫過的 HTML；ja 是純文字（網站放大給店員看時自己跳脫）；
   want 是要買的家庭、got 是已買的家庭（Notion「旅伴」表的家庭名字，後端寫入前會檢查）；shop 是店家（多選）的陣列；price 是參考價格（日圓）；圖片、連結只收 http(s)。
   圖片可以有好幾張：imgs 是 [{ url, from }]，from 是 "link"（「圖片」欄的網址）或 "file"（「圖片檔」第幾張，i 是第幾個）；
   兩個都沒有才用那一頁的封面（from "cover"，網站上不能刪）。img 是第一張，舊的程式照用；added 是加進清單的時間（ISO） */
function images(r) {
  const imgs = [];
  if (http(r["圖片"])) imgs.push({ url: r["圖片"], from: "link" });
  ((r._files || {})["圖片檔"] || (http(r["圖片檔"]) ? [r["圖片檔"]] : [])).forEach((u, i) => { if (http(u)) imgs.push({ url: u, from: "file", i }); });
  if (!imgs.length && http(r._cover)) imgs.push({ url: r._cover, from: "cover" });
  return { imgs, img: imgs.length ? imgs[0].url : "" };
}
export function shopItem(r) {
  return {
    id: r._id || "", name: line(r["品名"]), ja: String(r["日文名"] || ""), cat: r["分類"] || "其他",
    shop: (Array.isArray(r["店家"]) ? r["店家"] : r["店家"] ? [r["店家"]] : []).map(esc), date: r["日期"] || "",
    price: typeof r["參考價格"] === "number" && r["參考價格"] > 0 ? r["參考價格"] : null, got: (r["已買的家庭"] || []).map(esc), ...images(r), url: http(r["連結"]),
    note: line(r["備註"]), by: line(r["推薦人"]), want: (r["要買的家庭"] || []).map(esc), added: r._created || ""
  };
}
/* 最新加的排最上面（照 Notion 的建立時間） */
export function shopItems(rows) {
  return rows.filter((r) => r["品名"])
    .sort((a, b) => String(b._created || "").localeCompare(String(a._created || "")))
    .map(shopItem);
}
