/*
 * 網站同步用的六張 Notion 表 → window.TRIP_NOTION（assets/notion-data.js 的內容）。
 * tools/notion-sync.mjs（GitHub Actions 定時寫成檔案，當離線備份）和
 * functions/assets/notion-data.js.js（Cloudflare 即時產生同一個網址）共用，兩邊輸出一模一樣。
 *
 * 輸出只放文字，組別、交通方式維持 Notion 上的中文（春、飛機…），換成網站代號是 render.js 的事，
 * 對照表只有 trip-data.js 一份。文字一律跳脫成 HTML，換行變 <br>，空一行變新段落。
 */
import { shopItems, SHOP_DB } from "./shopping.mjs";
import { placeItems, PLACE_DB } from "./places.mjs";

export const DB = {
  days: "428ec1d8dd4481388046fdbe18d6daef",     // 每日行程
  plan: "428ec1d8dd44813fb4aae7ef9d1aa4ec",     // 時間軸
  tickets: "428ec1d8dd4481c3a9bdfd098838129c",  // 門票
  todos: "428ec1d8dd4481539f01e1829db805d3",    // 出發前確認
  places: PLACE_DB,                             // 地點（轉換規則在 lib/places.mjs）
  shopping: SHOP_DB                             // 待購清單（轉換規則在 lib/shopping.mjs，跟 Cloudflare 後端共用）
};

function esc(s) { return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function line(s) { return esc(s).replace(/\n/g, "<br>") || null; }
function paras(s) {
  const t = String(s || "").trim();
  return t ? t.split(/\n\s*\n/).map((p) => "<p>" + line(p.trim()) + "</p>").join("") : "";
}
function byOrder(a, b) { return (a["順序"] ?? 999) - (b["順序"] ?? 999); }
function list(v) { return Array.isArray(v) && v.length ? v : null; }

/* 六張表的資料列 → 網站要的形狀。拆出來是為了不連 Notion 也能測。時間軸的「連結」欄（網址）變成行程項的 url */
export function build(t) {
  const plans = {};
  t.plan.filter((r) => r["行程項"] && r["日期"]).sort(byOrder).forEach((r) => {
    (plans[r["日期"]] = plans[r["日期"]] || []).push({
      t: r["時間"] || null, text: line(r["行程項"]), way: r["交通方式"] || null, must: !!r["必去"], who: list(r["組別"]),
      /* 連結只收 http(s)，別的（例如 javascript:）一律丟掉；沒填就不放這個欄位，輸出才不會每一項都多一行 */
      ...(/^https?:\/\//i.test(r["連結"] || "") ? { url: r["連結"] } : {})
    });
  });
  return {
    days: t.days.filter((r) => r["日期"]).sort(byOrder).map((r) => ({
      date: r["日期"], wd: r["星期"] || "", title: line(r["標題"]) || "", choice: line(r["二擇一"]),
      crew: r["組別"] || [], detail: paras(r["說明"]), night: line(r["當晚"]) || "", stay: line(r["住宿"]),
      note: line(r["總表備註"]), pending: r["住宿未定"] || null, extra: line(r["補充標籤"]), plan: plans[r["日期"]] || []
    })),
    tickets: t.tickets.filter((r) => r["項目"]).sort(byOrder).map((r) => ({
      kind: line(r["類別"]) || "", when: line(r["日期"]) || "", title: line(r["項目"]), text: line(r["說明"]) || "", todo: line(r["待確認"]), who: list(r["組別"])
    })),
    reminders: t.todos.filter((r) => r["事項"]).sort(byOrder).map((r) => ({ text: line(r["事項"]), done: !!r["已完成"] })),
    places: placeItems(t.places || []),
    /* 待購清單：id 是 Notion 頁面 id，網站上按「我要買」時後端用它改那一列 */
    shopping: shopItems(t.shopping || [])
  };
}

export function format(data) {
  return "/* 自動產生，不要手改。tools/notion-sync.mjs 從 Notion「網站同步用（公開內容）」讀出來的；要改內容請改 Notion。 */\n" +
    "window.TRIP_NOTION = " + JSON.stringify(data, null, 1) + ";\n";
}

/* 上一份 notion-data.js 裡查過的座標：地圖搜尋字 → [緯度, 經度]。同一個搜尋字不必再查一次 */
export function knownLL(old) {
  const cache = {};
  try {
    const prev = JSON.parse(old.slice(old.indexOf("{"), old.lastIndexOf("}") + 1));
    (prev.places || []).forEach((p) => { if (p.ll) cache[p.q] = p.ll; });
  } catch (e) {}
  return cache;
}
