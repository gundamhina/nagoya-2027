/*
 * 地點地圖：Notion「地點」表的資料列 → 網站要的形狀。
 * functions/assets/notion-data.js.js 和 functions/api/places.js（Cloudflare 即時讀寫）共用。
 */
import { IDS } from "./notion-ids.mjs";
export const PLACE_DB = IDS.places;   // 網站資料／地點

/* 類型要跟 Notion 表上的一模一樣（後端只接受這些值）。城市不寫在這裡：後端照 Notion「城市」欄現有的選項檢查 */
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

function spotOf(s) {
  const m = String(s || "").trim().match(/^(.+?)\s+([\d.]+(?:,[\d.]+){3})$/);
  return m ? { f: esc(m[1]), r: m[2].split(",").map(Number) } : null;
}

/* q 是丟進 Google 地圖網址的字，不跳脫（網站端會 encodeURIComponent），沒填就用名稱；ll 是 [緯度, 經度]，沒有就是 null；
   shop 是「店家」：這個地點是哪個牌子的分店（跟待購清單的「店家」同名），不是店就是空字串；
   alt 是「備選」有沒有勾：有空再去、還沒排進行程的地點；
   mall 是開在哪個商場（「店家」總表的名字，路邊的店是空字串），floor 是在商場的哪裡（2F、南館 B1、站西口）；
   food 只有類型是「美食」的才有：{ id 那一列（按「想吃」寫回用）, want 想吃的家庭, dish 招牌菜, hours 營業時間, seat 訂位排隊, kids 帶小孩, img 照片, site 官網,
     eat 吃什麼（正餐、小吃，可兩個）, kinds 料理類型（可多個） }；
   spot 是在商場平面圖上的位置：「1F 46,31,8,7」→ { f: 哪一層, r: [左, 上, 寬, 高] }（百分比），沒填就是 null */
function web(u) { return /^https:\/\//.test(u || "") ? u : ""; }
export function placeItem(r) {
  return {
    name: line(r["名稱"]), city: r["城市"] || "", type: r["類型"] || "", q: r["地圖搜尋"] || r["名稱"],
    note: line(r["備註"]) || "", ll: r.ll || parseLL(r["座標"]) || null, shop: r["店家"] || "", alt: !!r["備選"],
    mall: r["商場"] || "", floor: line(r["樓層"]) || "", spot: spotOf(r["平面圖位置"]),
    ...(r["類型"] === "美食" ? { food: { id: r._id || "", want: (r["想吃的家庭"] || []).map(esc), dish: line(r["招牌菜"]), hours: line(r["營業時間"]),
      seat: line(r["訂位排隊"]), kids: line(r["帶小孩"]), img: web(r["照片"]), site: web(r["官網"]),
      eat: (r["吃什麼"] || []).map(esc), kinds: (r["料理類型"] || []).map(esc) } } : {})
  };
}
export function placeItems(rows) {
  return rows.filter((r) => r["名稱"])
    .sort((a, b) => (a["順序"] ?? 999) - (b["順序"] ?? 999))
    .map(placeItem);
}
