/*
 * 地點地圖的後端（Cloudflare Pages Functions，網址 /api/places）。
 *
 *   GET  /api/places                                   即時讀 Notion「地點」，回傳 { items: [...], shops: [...] }
 *                                                      （items 形狀同 notion-data.js 的 places；shops 是「店家」總表的店名，給新增表單選）
 *   POST /api/places  { action: "add", pass, family, item }   新增一個地點
 *   POST /api/places  { action: "eat", pass, family, id, on } 勾或取消「想吃」（改那一列的「想吃的家庭」），回 { item }
 *
 * item：name（必填）、city（只接受 Notion「城市」欄現有的選項）、type（只接受 lib/places.mjs 的選項）、q（地圖搜尋：日文店名或地址）、
 *       ll（「緯度,經度」或含座標的 Google 地圖網址，選填）、note、shop（哪個牌子的分店，選填；寫進「店家連結」，店家總表沒有就新增一列）。
 * 沒給座標就用地圖搜尋的字問 OpenStreetMap 的 Nominatim 查一次（跟同步程式同一個服務、同一個 User-Agent）；
 * 查不到就留空，之後的定時同步會再試，查到才出現在地圖上。
 * 環境變數同 /api/shopping（NOTION_TOKEN、FAMILY_PASS）。只能新增和改「想吃的家庭」，不能改地點的其他欄位或刪除。
 */
import { rowOf } from "../../lib/shopping.mjs";
import { PLACE_DB, TYPES, parseLL, placeItem, placeItems } from "../../lib/places.mjs";
import { json, notion, queryAll, bare, text, rich, readWrite } from "../../lib/server.mjs";
import { loadStores, linkStores, storeIds } from "../../lib/stores.mjs";

/* 「地點」表「城市」欄現有的選項（換一趟旅行改 Notion 的選項就好） */
async function cities(env) {
  const db = await notion(env, "databases/" + PLACE_DB, "GET");
  return ((db.properties["城市"] || {}).select || { options: [] }).options.map((o) => o.name);
}

async function geocode(q) {
  try {
    const r = await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=jp&q=" + encodeURIComponent(q), {
      headers: { "User-Agent": "nagoya-2027 trip site (https://github.com/gundamhina/nagoya-2027)", "Accept-Language": "ja" }
    });
    const hit = r.ok ? (await r.json())[0] : null;
    return hit ? [+(+hit.lat).toFixed(5), +(+hit.lon).toFixed(5)] : null;
  } catch (e) {
    console.warn("geocode_failed", q, e.message);
    return null;
  }
}

export async function onRequestGet({ env }) {
  if (!env.NOTION_TOKEN) return json({ error: "not-configured" }, 503);
  try {
    const [rows, stores] = await Promise.all([queryAll(env, PLACE_DB, rowOf), loadStores(env)]);
    return json({ items: placeItems(linkStores(rows, stores, false)), shops: stores.map((s) => s.name) });
  }
  catch (e) { console.error("places_list_failed", e.message); return json({ error: "notion" }, 502); }
}

export async function onRequestPost({ request, env }) {
  const { body: b, error } = await readWrite(request, env);
  if (error) return error;
  /* 美食頁的「想吃」：一家一票，跟逛街頁的「想逛」同一套 */
  if (b.action === "eat") {
    if (!/^[0-9a-f-]{32,36}$/i.test(String(b.id || ""))) return json({ error: "bad-id" }, 400);
    try {
      const page = await notion(env, "pages/" + b.id, "GET");
      if (!page.parent || bare(page.parent.database_id) !== PLACE_DB || page.archived) return json({ error: "not-found" }, 404);
      const now = rowOf(page)["想吃的家庭"] || [];
      const next = b.on ? (now.indexOf(b.family) >= 0 ? now : now.concat(b.family)) : now.filter((f) => f !== b.family);
      const done = await notion(env, "pages/" + b.id, "PATCH", { properties: { "想吃的家庭": { multi_select: next.map((n) => ({ name: n })) } } });
      return json({ item: placeItem(rowOf(done)) });
    } catch (e) { console.error("places_eat_failed", e.message); return json({ error: "notion" }, 502); }
  }
  if (b.action !== "add") return json({ error: "bad-action" }, 400);
  const it = b.item || {}, name = text(it.name, 40);
  if (!name) return json({ error: "no-name" }, 400);
  let okCity;
  try { okCity = (await cities(env)).indexOf(it.city) >= 0; } catch (e) { console.error("places_cities_failed", e.message); return json({ error: "notion" }, 502); }
  if (!okCity) return json({ error: "bad-city" }, 400);
  const q = text(it.q, 100) || name, type = TYPES.indexOf(it.type) >= 0 ? it.type : "景點";
  const ll = parseLL(it.ll) || parseLL(q) || await geocode(q);
  try {
    const props = {
      "名稱": { title: rich(name) },
      "城市": { select: { name: it.city } },
      "類型": { select: { name: type } },
      "地圖搜尋": { rich_text: rich(q) },
      "備註": { rich_text: rich(text(it.note, 60)) }
    };
    if (ll) props["座標"] = { rich_text: rich(ll.join(",")) };
    const shop = text(String(it.shop || "").replace(/[,，]/g, " "), 30);
    const stores = shop ? await loadStores(env) : [];
    if (shop) props["店家連結"] = { relation: await storeIds(env, [shop], stores) };
    const page = await notion(env, "pages", "POST", { parent: { database_id: PLACE_DB }, properties: props });
    return json({ item: placeItem(linkStores([rowOf(page)], stores, false)[0]) });
  } catch (e) {
    console.error("places_add_failed", e.message);
    return json({ error: "notion" }, 502);
  }
}
