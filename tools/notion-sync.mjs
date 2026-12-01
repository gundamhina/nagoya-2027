/*
 * 從 Notion「網站同步用（公開內容）」讀六張表，寫成 assets/notion-data.js（window.TRIP_NOTION）。
 * GitHub Actions 每 10 分鐘跑一次（.github/workflows/notion-sync.yml），也可以手動跑：
 *   NOTION_TOKEN=ntn_xxx node tools/notion-sync.mjs
 * 只用 Node 內建的 fetch，不需要 npm。表的 id 和轉換規則在 lib/notion-data.mjs（Cloudflare 即時產生同一份內容時共用）。
 * 網站在 Cloudflare 上時，這個檔案主要是離線和後端連不上 Notion 時的備份。
 * 內容沒變時輸出也一模一樣（沒有時間戳），git 就不會每次都多一個 commit。
 */
import { writeFileSync, readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { rowOf, NOTION_VERSION } from "../lib/shopping.mjs";
import { parseLL } from "../lib/places.mjs";
import { DB, build, format, knownLL } from "../lib/notion-data.mjs";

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

/* 「座標」欄：「緯度,經度」轉成數字；沒填就用地圖搜尋的字問 OpenStreetMap 的 Nominatim。
   查過的結果從上一份 notion-data.js 拿回來用（同一個搜尋字不再問第二次），Nominatim 規定一秒最多一次、要帶 User-Agent。 */
async function locate(rows, old) {
  const cache = knownLL(old);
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
