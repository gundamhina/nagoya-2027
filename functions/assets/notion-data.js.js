/*
 * 即時版的 assets/notion-data.js（window.TRIP_NOTION）：家人登入後，網站載入這個網址時當場讀 Notion 七張表
 * （每日行程、時間軸、門票、行前清單、地點、待購清單、店家），轉換規則在 lib/notion-data.mjs。
 * 沒登入時 functions/_middleware.js 直接回 401。
 *
 * 讀到的結果在這台 Cloudflare 機器上記 60 秒，這段時間內打開的人不再問 Notion（快、也不會超過 Notion 的次數限制）。
 * 沒設定金鑰、Notion 3 秒內沒回應或出錯，就改給 repo 裡那個空的備用檔（window.TRIP_NOTION = null），網站照樣打得開。
 * 地點要有「座標」才會出現在地圖上（從網站新增地點時會自動查；直接在 Notion 加的要自己填）。
 */
import { rowOf } from "../../lib/shopping.mjs";
import { DB, build, format } from "../../lib/notion-data.mjs";
import { queryAll } from "../../lib/server.mjs";

const TTL = 60 * 1000, WAIT = 3000;
let memo = null;   // { body, at }

function js(body, from) {
  return new Response(body, { headers: { "content-type": "application/javascript; charset=utf-8", "cache-control": "no-store", "x-notion-data": from } });
}

async function live(env) {
  const t = {};
  /* 店家總表讀不到（例如連線金鑰還沒開這張表的權限）就當作沒有，其他表照常；其他表讀不到才整份改用備用檔 */
  await Promise.all(Object.keys(DB).map(async (k) => {
    t[k] = await queryAll(env, DB[k], rowOf).catch((e) => { if (k !== "stores") throw e; console.warn("notion_stores_read_failed", e.message); return []; });
  }));
  return format(build(t));
}

export async function onRequestGet({ request, env }) {
  if (memo && Date.now() - memo.at < TTL) return js(memo.body, "live-cached");
  if (!env.NOTION_TOKEN) return env.ASSETS.fetch(request);
  try {
    const body = await Promise.race([
      live(env),
      new Promise((_, no) => setTimeout(() => no(new Error("timeout")), WAIT))
    ]);
    memo = { body, at: Date.now() };
    return js(body, "live");
  } catch (e) {
    console.error("notion_data_live_failed", e.message);
    return env.ASSETS.fetch(request);
  }
}
