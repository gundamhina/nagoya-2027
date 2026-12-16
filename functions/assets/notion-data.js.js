/*
 * 即時版的 assets/notion-data.js（window.TRIP_NOTION）：家人登入後，網站載入這個網址時當場讀 Notion 七張表
 * （每日行程、時間軸、門票、行前清單、地點、待購清單、店家），轉換規則在 lib/notion-data.mjs。
 * 沒登入時 functions/_middleware.js 直接回 401。
 *
 * 讀到的結果在這台 Cloudflare 機器上記 60 秒，這段時間內打開的人不再問 Notion（快、也不會超過 Notion 的次數限制）。
 * Notion 3 秒內沒回應或出錯：這台機器有上一份就給上一份；沒有（或沒設定金鑰）就給 repo 裡那個空的備用檔（window.TRIP_NOTION = null），
 * 標頭 x-notion-data 寫 none，手機的 sw.js 看到就改用手機上存的那份，不會被空的蓋掉。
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
  /* 店家總表、用餐讀不到（例如連線金鑰還沒開這張表的權限）就當作沒有，其他表照常；其他表讀不到才整份改用備用檔 */
  await Promise.all(Object.keys(DB).map(async (k) => {
    t[k] = await queryAll(env, DB[k], rowOf).catch((e) => { if (k !== "stores" && k !== "meals") throw e; console.warn("notion_" + k + "_read_failed", e.message); return []; });
  }));
  return format(build(t));
}

async function empty(request, env) {
  const r = await env.ASSETS.fetch(request), out = new Response(r.body, r);
  out.headers.set("x-notion-data", "none");
  return out;
}

export async function onRequestGet({ request, env, waitUntil }) {
  if (memo && Date.now() - memo.at < TTL) return js(memo.body, "live-cached");
  if (!env.NOTION_TOKEN) return empty(request, env);
  const read = live(env).then((body) => { memo = { body, at: Date.now() }; return body; });
  waitUntil(read.catch(() => {}));   // 超過 3 秒也讓它讀完，下一個打開的人就有
  try {
    return js(await Promise.race([read, new Promise((_, no) => setTimeout(() => no(new Error("timeout")), WAIT))]), "live");
  } catch (e) {
    console.error("notion_data_live_failed", e.message);
    return memo ? js(memo.body, "stale") : empty(request, env);
  }
}
