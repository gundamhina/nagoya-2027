/*
 * 即時版的 assets/notion-data.js（Cloudflare Pages Functions 接手這個網址）。
 *
 * 網站打開時載入 assets/notion-data.js，這裡當場讀 Notion 六張表，產生跟 tools/notion-sync.mjs 一模一樣的內容，
 * 所以 Notion 改完、網頁重新整理就看得到，不用等每 10 分鐘的同步和部署。網頁程式不用改。
 *
 * 讀到的結果在這台 Cloudflare 機器上記 60 秒，這段時間內打開的人不再問 Notion（快、也不會超過 Notion 的次數限制）。
 * 沒設定金鑰、Notion 3 秒內沒回應或出錯，就改給 repo 裡同步好的那份檔案（離線備份），網站照樣打得開。
 * 地點沒填「座標」的，用那份檔案裡查過的座標補（查座標只在定時同步做）。
 */
import { rowOf } from "../../lib/shopping.mjs";
import { DB, build, format, knownLL } from "../../lib/notion-data.mjs";
import { queryAll } from "../../lib/server.mjs";

const TTL = 60 * 1000, WAIT = 3000;
let memo = null;   // { body, at }

function js(body, from) {
  return new Response(body, { headers: { "content-type": "application/javascript; charset=utf-8", "cache-control": "no-cache", "x-notion-data": from } });
}

async function live(env, backup) {
  const t = {};
  await Promise.all(Object.keys(DB).map(async (k) => { t[k] = await queryAll(env, DB[k], rowOf); }));
  const ll = knownLL(backup);
  t.places.forEach((r) => { r.ll = r.ll || ll[r["地圖搜尋"] || r["名稱"]] || null; });
  return format(build(t));
}

export async function onRequestGet({ request, env }) {
  if (memo && Date.now() - memo.at < TTL) return js(memo.body, "live-cached");
  const file = await env.ASSETS.fetch(request);
  if (!env.NOTION_TOKEN) return file;
  const backup = await file.clone().text();
  try {
    const body = await Promise.race([
      live(env, backup),
      new Promise((_, no) => setTimeout(() => no(new Error("timeout")), WAIT))
    ]);
    memo = { body, at: Date.now() };
    return js(body, "live");
  } catch (e) {
    console.error("notion_data_live_failed", e.message);
    return file;
  }
}
