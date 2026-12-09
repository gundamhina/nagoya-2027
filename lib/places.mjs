/*
 * 地點地圖：Notion「地點」表的資料列 → 網站要的形狀。
 * functions/assets/notion-data.js.js 和 functions/api/places.js（Cloudflare 即時讀寫）共用。
 */
export const PLACE_DB = "428ec1d8dd448191b214d037940b388c";   // 網站資料／地點

/* 選項要跟 Notion 表上的一模一樣（後端只接受這些值） */
export const CITIES = ["金澤", "高山", "合掌村", "名古屋"];
export const TYPES = ["景點", "購物", "美食", "住宿", "車站", "停車"];

function esc(s) { return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function line(s) { return esc(s).replace(/\n/g, "<br>"); }

/* 「緯度,經度」或含座標的 Google 地圖網址（…/@35.17,136.88,…）→ [緯度, 經度]；日本附近才算數 */
export function parseLL(s) {
  const m = String(s || "").match(/(-?\d{1,2}\.\d+)\s*,\s*(-?\d{2,3}\.\d+)/);
  if (!m) return null;
  const ll = [+(+m[1]).toFixed(5), +(+m[2]).toFixed(5)];
  return ll[0] > 20 && ll[0] < 50 && ll[1] > 120 && ll[1] < 155 ? ll : null;
}

/* q 是丟進 Google 地圖網址的字，不跳脫（網站端會 encodeURIComponent），沒填就用名稱；ll 是 [緯度, 經度]，沒有就是 null；
   shop 是「店家」：這個地點是哪個牌子的分店（跟待購清單的「店家」同名），不是店就是空字串；
   alt 是「備選」有沒有勾：有空再去、還沒排進行程的地點 */
export function placeItem(r) {
  return {
    name: line(r["名稱"]), city: r["城市"] || "", type: r["類型"] || "", q: r["地圖搜尋"] || r["名稱"],
    note: line(r["備註"]) || "", ll: r.ll || parseLL(r["座標"]) || null, shop: r["店家"] || "", alt: !!r["備選"]
  };
}
export function placeItems(rows) {
  return rows.filter((r) => r["名稱"])
    .sort((a, b) => (a["順序"] ?? 999) - (b["順序"] ?? 999))
    .map(placeItem);
}
