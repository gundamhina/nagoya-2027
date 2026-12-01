/*
 * 待購清單：Notion 資料列 → 網站要的形狀，以及 Notion 屬性的讀法。
 * 兩個地方共用：tools/notion-sync.mjs（GitHub Actions 定時同步，寫進 assets/notion-data.js）
 * 和 functions/api/shopping.js（Cloudflare Pages Functions，網站即時讀寫）。改規則只改這一份。
 * 只用標準 JavaScript，Node 和 Cloudflare Workers 都能跑。
 */
export const NOTION_VERSION = "2022-06-28";
export const SHOP_DB = "429ec1d8dd4481e1960fee91e0aabbf2";   // 網站同步用（公開內容）／待購清單

/* 選項要跟 Notion 表上的一模一樣（後端只接受這些值，不讓網站新增選項） */
export const FAMILIES = ["劭、雯", "軒、Tina", "Allen、Mica", "宛瑩", "穎、儒", "祈絜"];
export const CATS = ["藥妝", "零食伴手禮", "玩具", "3C 家電", "衣服鞋子", "其他"];
export const DATES = ["3/13", "3/14", "3/15", "3/16", "3/17", "3/18", "3/19", "3/20", "3/21", "3/22", "3/23"];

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
    default: return null;
  }
}
/* 一頁（一列）→ { 欄位名: 值, _id: 頁面 id } */
export function rowOf(page) {
  const row = { _id: page.id };
  for (const k in page.properties) row[k] = val(page.properties[k]);
  return row;
}

function esc(s) { return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function line(s) { return esc(s).replace(/\n/g, "<br>"); }
function http(s) { return /^https?:\/\//i.test(s || "") ? s : ""; }

/* 一列待購 → 網站的一張卡。name、shop、note 是跳脫過的 HTML；ja 是純文字（網站放大給店員看時自己跳脫）；
   want 是要買的家庭（FAMILIES 裡的名字）；圖片、連結只收 http(s) */
export function shopItem(r) {
  return {
    id: r._id || "", name: line(r["品名"]), ja: String(r["日文名"] || ""), cat: r["分類"] || "其他",
    shop: line(r["店家"]), date: r["日期"] || "", img: http(r["圖片"]), url: http(r["連結"]),
    note: line(r["備註"]), by: line(r["推薦人"]), want: (r["要買的家庭"] || []).filter((f) => FAMILIES.indexOf(f) >= 0)
  };
}
export function shopItems(rows) {
  return rows.filter((r) => r["品名"])
    .sort((a, b) => (a["順序"] ?? 999) - (b["順序"] ?? 999))
    .map(shopItem);
}
