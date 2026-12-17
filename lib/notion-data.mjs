/*
 * Notion「網站資料」頁的七張表 → window.TRIP_NOTION（assets/notion-data.js 的內容）。
 * functions/assets/notion-data.js.js（家人登入後 Cloudflare 即時產生這個網址）用。
 *
 * 輸出只放文字，組別、交通方式維持 Notion 上的中文（春、飛機…），換成網站代號是 render.js 的事，
 * 對照表只有 trip-data.js 一份。文字一律跳脫成 HTML，換行變 <br>，空一行變新段落。
 */
import { IDS } from "./notion-ids.mjs";
import { shopItems, SHOP_DB } from "./shopping.mjs";
import { placeItem, placeItems, PLACE_DB } from "./places.mjs";
import { bare } from "./server.mjs";
import { STORE_DB, storeItems, linkStores } from "./stores.mjs";
import { PREP_DB, prepItems } from "./prep.mjs";

export const DB = {
  days: IDS.days,                               // 每日行程（ID 都在 lib/notion-ids.mjs）
  plan: IDS.plan,                               // 時間軸
  tickets: IDS.tickets,                         // 門票
  prep: PREP_DB,                                // 行前清單：出發前確認、出發手續、打包清單（轉換規則在 lib/prep.mjs）
  places: PLACE_DB,                             // 地點（轉換規則在 lib/places.mjs）
  meals: IDS.meals,                             // 用餐：一列一餐
  shopping: SHOP_DB,                            // 待購清單（轉換規則在 lib/shopping.mjs，跟 Cloudflare 後端共用）
  stores: STORE_DB                              // 店家總表（lib/stores.mjs）：待購清單、地點表用「店家連結」連過來
};

function esc(s) { return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function line(s) { return esc(s).replace(/\n/g, "<br>") || null; }
function paras(s) {
  const t = String(s || "").trim();
  return t ? t.split(/\n\s*\n/).map((p) => "<p>" + line(p.trim()) + "</p>").join("") : "";
}
function byOrder(a, b) { return (a["順序"] ?? 999) - (b["順序"] ?? 999); }
function list(v) { return Array.isArray(v) && v.length ? v : null; }
function num(v) { return typeof v === "number" && v > 0 ? v : null; }

/* 七張表的資料列 → 網站要的形狀。拆出來是為了不連 Notion 也能測。時間軸的「連結」欄（網址）變成行程項的 url */
export function build(t) {
  const plans = {}, stores = storeItems(t.stores || []);
  /* 時間軸的「地點」欄（連到地點表）→ at: [{ n 名稱, q 地圖搜尋, ll [緯度, 經度] }]，行程頁當天的路線地圖用；沒座標的地點不放。
     連到類型「停車」的不算一站，放進 park: [{ n, q, note }]，網站在那一段下面放停車場導航 */
  const spot = {}, lot = {};
  (t.places || []).forEach((r) => { const p = r["名稱"] && placeItem(r); if (p && p.type === "停車") lot[bare(r._id)] = { n: p.name, q: p.q, note: p.note }; else if (p && p.ll) spot[bare(r._id)] = { n: p.name, q: p.q, ll: p.ll }; });
  t.plan.filter((r) => r["行程項"] && r["日期"]).sort(byOrder).forEach((r) => {
    const ids = (Array.isArray(r["地點"]) ? r["地點"] : []).map(bare), at = ids.map((id) => spot[id]).filter(Boolean), park = ids.map((id) => lot[id]).filter(Boolean);
    (plans[r["日期"]] = plans[r["日期"]] || []).push({
      t: r["時間"] || null, text: line(r["行程項"]), way: r["交通方式"] || null, must: !!r["必去"], who: list(r["組別"]),
      /* 有交通方式的是「移動」：km 公里、min 分鐘（網站加總成每天和全程的開車量）。note 備註是卡片下面那行小字；
         alt 方案（A、B）同一天分方案時各走各的；順序有小數的地點是順遊（sub），總表那一串不放 */
      ...(num(r["公里"]) ? { km: r["公里"] } : {}), ...(num(r["分鐘"]) ? { min: r["分鐘"] } : {}),
      ...(line(r["備註"]) ? { note: line(r["備註"]) } : {}), ...(r["方案"] ? { alt: r["方案"] } : {}),
      ...(!r["交通方式"] && r["順序"] % 1 ? { sub: true } : {}),
      /* 連結只收 http(s)，別的（例如 javascript:）一律丟掉；沒填就不放這個欄位，輸出才不會每一項都多一行 */
      ...(/^https?:\/\//i.test(r["連結"] || "") ? { url: r["連結"] } : {}),
      ...(at.length ? { at } : {}), ...(park.length ? { park } : {})
    });
  });
  /* 用餐：一餐一列。at 是決定吃的餐廳（連到地點表，可以不只一家），空的就是還沒定；book 是「要訂位」「已訂位」「不用訂」 */
  const where = {};
  (t.places || []).forEach((r) => { if (r["名稱"]) { const p = placeItem(r); where[bare(r._id)] = { id: r._id, n: p.name, q: p.q }; } });
  const meals = (t.meals || []).filter((r) => r["日期"] && r["餐"]).sort(byOrder).map((r) => ({
    date: r["日期"], meal: r["餐"], book: r["訂位"] || "", note: line(r["備註"]) || "",
    at: (Array.isArray(r["餐廳"]) ? r["餐廳"] : []).map((id) => where[bare(id)]).filter(Boolean)
  }));
  return {
    meals,
    days: t.days.filter((r) => r["日期"]).sort(byOrder).map((r) => ({
      date: r["日期"], wd: r["星期"] || "", title: line(r["標題"]) || "", choice: line(r["二擇一"]),
      crew: r["組別"] || [], detail: paras(r["說明"]), night: line(r["當晚"]) || "", stay: line(r["住宿"]),
      note: line(r["總表備註"]), pending: r["住宿未定"] || null, extra: line(r["補充標籤"]), plan: plans[r["日期"]] || []
    })),
    tickets: t.tickets.filter((r) => r["項目"]).sort(byOrder).map((r) => ({
      kind: line(r["類別"]) || "", when: line(r["日期"]) || "", title: line(r["項目"]), text: line(r["說明"]) || "", todo: line(r["待確認"]), who: list(r["組別"])
    })),
    /* 行前清單：三段清單的項目，打勾、不需要、新增都走 /api/prep */
    prep: prepItems(t.prep || []),
    places: placeItems(linkStores(t.places || [], stores, false)),
    /* 待購清單：id 是 Notion 頁面 id，網站上按「我要買」時後端用它改那一列 */
    shopping: shopItems(linkStores(t.shopping || [], stores, true)),
    /* 店家總表：{ id, name, ja, map（逛街地圖）, near（我在店裡）, auto（自動找分店）, note, want（想逛的家庭） }，網站用來決定哪裡要列出這家店；
       id 是給逛街頁按「想逛」寫回 Notion 用的（這個網址本來就要登入才拿得到） */
    stores: stores.map((s) => ({ id: s.id, name: s.name, ja: s.ja, map: s.map, near: s.near, auto: s.auto, note: s.note, fee: s.fee, cash: s.cash, taxTip: s.taxTip, co: s.co, intro: s.intro, kinds: s.kinds, logo: s.logo, fmap: s.fmap, plans: s.plans, want: s.want, rate: s.rate, price: s.price, spend: s.spend }))
  };
}

export function format(data) {
  return "/* Cloudflare 即時從 Notion「網站資料」讀出來的；要改內容請改 Notion。 */\n" +
    "window.TRIP_NOTION = " + JSON.stringify(data, null, 1) + ";\n";
}
