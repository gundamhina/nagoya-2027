/*
 * assets/trip-private.js：家人登入後才拿得到的資料（window.TRIP_PRIVATE），render.js 把它蓋到 trip-data.js 上。
 * 沒登入時 functions/_middleware.js 直接回 401，瀏覽器載不到這個檔，網站就照訪客顯示。
 *
 * 當場讀 Notion：「旅伴」表、「住處地址」表、「網站私人資料」頁的程式碼區塊（格式見 lib/private.mjs）。
 * 結果在這台 Cloudflare 機器上記 60 秒。Notion 讀不到時回 window.TRIP_PRIVATE_ERROR，網站會提示稍後再試。
 * 某一個程式碼區塊的 JSON 寫壞了，只略過那一塊（記在 Functions 日誌），其他照常。
 */
import { rowOf } from "../../lib/shopping.mjs";
import { PRIVATE_PAGE, FAMILY_DB, ADDRESS_DB, familyItems, addressItems, setPath, parseBlock } from "../../lib/private.mjs";
import { queryAll, blocksOf } from "../../lib/server.mjs";

const TTL = 60 * 1000;
let memo = null;   // { body, at }

function js(body) {
  return new Response(body, { headers: { "content-type": "application/javascript; charset=utf-8", "cache-control": "no-store" } });
}

async function build(env) {
  const [fam, addr, blocks] = await Promise.all([
    queryAll(env, FAMILY_DB, rowOf), queryAll(env, ADDRESS_DB, rowOf), blocksOf(env, PRIVATE_PAGE)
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
  return "window.TRIP_PRIVATE = " + JSON.stringify(out) + ";\n";
}

export async function onRequestGet({ env }) {
  if (memo && Date.now() - memo.at < TTL) return js(memo.body);
  try {
    const body = await build(env);
    memo = { body, at: Date.now() };
    return js(body);
  } catch (e) {
    console.error("trip_private_failed", e.message);
    return js('window.TRIP_PRIVATE_ERROR = "notion";\n');
  }
}
