/*
 * assets/trip-private.js：家人登入後才拿得到的資料（window.TRIP_PRIVATE），render.js 把它蓋到 trip-data.js 上。
 * 沒登入時 functions/_middleware.js 直接回 401，瀏覽器載不到這個檔，網站就照訪客顯示。
 *
 * 當場讀 Notion：「旅伴」「住處地址」「航班」「地面交通」四張表、「網站私人資料」頁的程式碼區塊（格式見 lib/private.mjs）。
 * 結果在這台 Cloudflare 機器上記 60 秒。Notion 讀不到時給上一份；沒有上一份就回 window.TRIP_PRIVATE_ERROR（標頭 x-notion-data: none，
 * 手機的 sw.js 會改用手機上存的那份），手機也沒有存，網站才提示稍後再試。
 * 某一個程式碼區塊的 JSON 寫壞了，只略過那一塊（記在 Functions 日誌），其他照常。
 */
import { rowOf } from "../../lib/shopping.mjs";
import { PRIVATE_PAGE, FAMILY_DB, ADDRESS_DB, FLIGHT_DB, GROUND_DB, familyItems, addressItems, flightItems, groundItems, richHtml, setPath, parseBlock } from "../../lib/private.mjs";
import { queryAll, blocksOf } from "../../lib/server.mjs";

const TTL = 60 * 1000;
let memo = null;   // { body, at }

function js(body, from) {
  return new Response(body, { headers: { "content-type": "application/javascript; charset=utf-8", "cache-control": "no-store", "x-notion-data": from } });
}

/* 航班、地面交通表讀不到（例如 Notion 連線沒開放給這張表）就當作空的，網站沿用私人資料頁的那一塊 */
function optional(p, name) { return p.catch((e) => { console.error("private_table_failed", name, e.message); return []; }); }

async function build(env) {
  const [fam, addr, fl, gr, blocks] = await Promise.all([
    queryAll(env, FAMILY_DB, rowOf), queryAll(env, ADDRESS_DB, rowOf), optional(queryAll(env, FLIGHT_DB, rowOf), "flights"),
    optional(queryAll(env, GROUND_DB, (p) => Object.assign(rowOf(p), { _html: richHtml(p.properties["說明"]) })), "ground"), blocksOf(env, PRIVATE_PAGE)
  ]);
  const out = {};
  blocks.filter((b) => b.type === "code").forEach((b) => {
    const p = parseBlock(b.code.rich_text.map((t) => t.plain_text).join(""));
    if (!p) return;
    if (p.error) { console.error("private_block_bad_json", p.path, p.error); return; }
    setPath(out, p.path, p.value);
  });
  setPath(out, "people.families", familyItems(fam));
  setPath(out, "emergency.addresses", addressItems(addr));
  const flights = flightItems(fl), ground = groundItems(gr);
  if (Object.keys(flights).length) setPath(out, "transport.flights", flights);
  if (ground.length) setPath(out, "transport.ground", ground);
  return "window.TRIP_PRIVATE = " + JSON.stringify(out) + ";\n";
}

export async function onRequestGet({ env }) {
  if (memo && Date.now() - memo.at < TTL) return js(memo.body, "live-cached");
  try {
    const body = await build(env);
    memo = { body, at: Date.now() };
    return js(body, "live");
  } catch (e) {
    console.error("trip_private_failed", e.message);
    return memo ? js(memo.body, "stale") : js('window.TRIP_PRIVATE_ERROR = "notion";\n', "none");
  }
}
