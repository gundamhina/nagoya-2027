/*
 * 從 Notion「網站同步用（公開內容）」讀五張表，寫成 assets/notion-data.js（window.TRIP_NOTION）。
 * GitHub Actions 每 30 分鐘跑一次（.github/workflows/notion-sync.yml），也可以手動跑：
 *   NOTION_TOKEN=ntn_xxx node tools/notion-sync.mjs
 * 只用 Node 內建的 fetch，不需要 npm。
 *
 * 輸出只放文字，組別、交通方式維持 Notion 上的中文（春、飛機…），換成網站代號是 render.js 的事，
 * 對照表只有 trip-data.js 一份。文字一律跳脫成 HTML，換行變 <br>，空一行變新段落。
 * 內容沒變時輸出也一模一樣（沒有時間戳），git 就不會每次都多一個 commit。
 */
import { writeFileSync, readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const DB = {
  days: "428ec1d8dd4481388046fdbe18d6daef",     // 每日行程
  plan: "428ec1d8dd44813fb4aae7ef9d1aa4ec",     // 時間軸
  tickets: "428ec1d8dd4481c3a9bdfd098838129c",  // 門票
  todos: "428ec1d8dd4481539f01e1829db805d3",    // 出發前確認
  places: "428ec1d8dd448191b214d037940b388c"    // 地點
};
const OUT = fileURLToPath(new URL("../assets/notion-data.js", import.meta.url));

/* Notion 的屬性值轉成一般的值：文字、數字、單選、多選（陣列）、勾選 */
function val(p) {
  if (!p) return null;
  switch (p.type) {
    case "title": case "rich_text": return p[p.type].map((t) => t.plain_text).join("").trim();
    case "number": return p.number;
    case "select": return p.select ? p.select.name : null;
    case "multi_select": return p.multi_select.map((o) => o.name);
    case "checkbox": return p.checkbox;
    default: return null;
  }
}

async function query(id, token) {
  const rows = [];
  let cursor;
  do {
    const r = await fetch("https://api.notion.com/v1/databases/" + id + "/query", {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Notion-Version": "2022-06-28", "Content-Type": "application/json" },
      body: JSON.stringify({ page_size: 100, start_cursor: cursor })
    });
    if (!r.ok) throw new Error("Notion 回應 " + r.status + "：" + (await r.text()));
    const j = await r.json();
    j.results.forEach((page) => {
      const row = {};
      for (const k in page.properties) row[k] = val(page.properties[k]);
      rows.push(row);
    });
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

/* 四張表的資料列 → 網站要的形狀。拆出來是為了不連 Notion 也能測 */
export function build(t) {
  const plans = {};
  t.plan.filter((r) => r["行程項"] && r["日期"]).sort(byOrder).forEach((r) => {
    (plans[r["日期"]] = plans[r["日期"]] || []).push({
      t: r["時間"] || null, text: line(r["行程項"]), way: r["交通方式"] || null, must: !!r["必去"], who: list(r["組別"])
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
    /* q 是丟進 Google 地圖網址的字，不跳脫（網站端會 encodeURIComponent），沒填就用名稱 */
    places: (t.places || []).filter((r) => r["名稱"]).sort(byOrder).map((r) => ({
      name: line(r["名稱"]), city: r["城市"] || "", type: r["類型"] || "", q: r["地圖搜尋"] || r["名稱"], note: line(r["備註"]) || ""
    }))
  };
}

export function format(data) {
  return "/* 自動產生，不要手改。tools/notion-sync.mjs 從 Notion「網站同步用（公開內容）」讀出來的；要改內容請改 Notion。 */\n" +
    "window.TRIP_NOTION = " + JSON.stringify(data, null, 1) + ";\n";
}

async function main() {
  const token = process.env.NOTION_TOKEN;
  if (!token) { console.error("缺少 NOTION_TOKEN"); process.exit(1); }
  const t = {};
  for (const k in DB) t[k] = await query(DB[k], token);
  const out = format(build(t));
  const old = existsSync(OUT) ? readFileSync(OUT, "utf8") : "";
  if (out === old) { console.log("Notion 沒有變動"); return; }
  writeFileSync(OUT, out);
  console.log("已更新 assets/notion-data.js：" + t.days.length + " 天、" + t.plan.length + " 個時間軸項目、" + t.tickets.length + " 張門票、" + t.todos.length + " 件待確認、" + t.places.length + " 個地點");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main().catch((e) => { console.error(e.message); process.exit(1); });
