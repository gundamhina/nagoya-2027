/*
 * 從 Notion「網站同步用（公開內容）」讀六張表，寫成 assets/notion-data.js（window.TRIP_NOTION）。
 * GitHub Actions 每 10 分鐘跑一次（.github/workflows/notion-sync.yml），也可以手動跑：
 *   NOTION_TOKEN=ntn_xxx node tools/notion-sync.mjs
 * 只用 Node 內建的 fetch，不需要 npm。
 *
 * 輸出只放文字，組別、交通方式維持 Notion 上的中文（春、飛機…），換成網站代號是 render.js 的事，
 * 對照表只有 trip-data.js 一份。文字一律跳脫成 HTML，換行變 <br>，空一行變新段落。
 * 內容沒變時輸出也一模一樣（沒有時間戳），git 就不會每次都多一個 commit。
 */
import { writeFileSync, readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { rowOf, shopItems, SHOP_DB, NOTION_VERSION } from "../lib/shopping.mjs";
import { placeItems, parseLL, PLACE_DB } from "../lib/places.mjs";

const DB = {
  days: "428ec1d8dd4481388046fdbe18d6daef",     // 每日行程
  plan: "428ec1d8dd44813fb4aae7ef9d1aa4ec",     // 時間軸
  tickets: "428ec1d8dd4481c3a9bdfd098838129c",  // 門票
  todos: "428ec1d8dd4481539f01e1829db805d3",    // 出發前確認
  places: PLACE_DB,                             // 地點（轉換規則在 lib/places.mjs）
  shopping: SHOP_DB                             // 待購清單（轉換規則在 lib/shopping.mjs，跟 Cloudflare 後端共用）
};
const OUT = fileURLToPath(new URL("../assets/notion-data.js", import.meta.url));

async function query(id, token) {
  const rows = [];
  let cursor;
  do {
    const r = await fetch("https://api.notion.com/v1/databases/" + id + "/query", {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Notion-Version": NOTION_VERSION, "Content-Type": "application/json" },
      body: JSON.stringify({ page_size: 100, start_cursor: cursor })
    });
    if (!r.ok) throw new Error("Notion 回應 " + r.status + "：" + (await r.text()));
    const j = await r.json();
    j.results.forEach((page) => rows.push(rowOf(page)));
    cursor = j.has_more ? j.next_cursor : undefined;
  } while (cursor);
  return rows;
}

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

/* 「座標」欄：「緯度,經度」轉成數字；沒填就用地圖搜尋的字問 OpenStreetMap 的 Nominatim。
   查過的結果從上一份 notion-data.js 拿回來用（同一個搜尋字不再問第二次），Nominatim 規定一秒最多一次、要帶 User-Agent。 */
async function locate(rows, old) {
  const cache = {};
  try {
    const prev = JSON.parse(old.slice(old.indexOf("{"), old.lastIndexOf("}") + 1));
    (prev.places || []).forEach((p) => { if (p.ll) cache[p.q] = p.ll; });
  } catch (e) {}
  for (const r of rows) {
    const q = r["地圖搜尋"] || r["名稱"];
    r.ll = parseLL(r["座標"]) || parseLL(q) || cache[q] || null;
    if (r.ll || !q) continue;
    await new Promise((ok) => setTimeout(ok, 1100));
    try {
      const u = "https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=jp&q=" + encodeURIComponent(q);
      const res = await fetch(u, { headers: { "User-Agent": "nagoya-2027 trip site (https://github.com/gundamhina/nagoya-2027)", "Accept-Language": "ja" } });
      const hit = res.ok ? (await res.json())[0] : null;
      if (hit) r.ll = [+(+hit.lat).toFixed(5), +(+hit.lon).toFixed(5)];
      console.log((hit ? "查到座標：" : "查不到座標：") + q);
    } catch (e) { console.log("查座標失敗：" + q); }
  }
}

async function main() {
  const token = process.env.NOTION_TOKEN;
  if (!token) { console.error("缺少 NOTION_TOKEN"); process.exit(1); }
  const t = {};
  for (const k in DB) t[k] = await query(DB[k], token);
  const old = existsSync(OUT) ? readFileSync(OUT, "utf8") : "";
  await locate(t.places, old);
  const out = format(build(t));
  if (out === old) { console.log("Notion 沒有變動"); return; }
  writeFileSync(OUT, out);
  console.log("已更新 assets/notion-data.js：" + t.days.length + " 天、" + t.plan.length + " 個時間軸項目、" + t.tickets.length + " 張門票、" + t.todos.length + " 件待確認、" + t.places.length + " 個地點、" + t.shopping.length + " 樣待購");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main().catch((e) => { console.error(e.message); process.exit(1); });
