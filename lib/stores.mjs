/*
 * 店家總表（Notion「店家」）：一列是一個牌子或一個逛街地點，待購清單的商品、地點表的分店都用「店家連結」連到這裡。
 * 勾選決定網站哪裡用得到：逛街地圖（地圖上標出來）、我在店裡（店家清單列出來）、自動找分店（地點表沒有分店時上網找）。
 * 舊的「店家」單選／多選欄已經刪掉，只用「店家連結」。
 */
import { IDS } from "./notion-ids.mjs";
import { rowOf } from "./shopping.mjs";
import { queryAll, notion, rich, text } from "./server.mjs";

export const STORE_DB = IDS.stores;   // 網站資料／店家

function bare(id) { return String(id || "").replace(/-/g, "").toLowerCase(); }
function esc(s) { return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

/* 「平面圖」一行一層：「本館 1F https://…/1f_map.jpg 0,16,100,68」→ { f, src, c }；c 是要顯示的範圍 [左, 上, 寬, 高]（百分比），沒寫就整張 */
function plansOf(s) {
  return String(s || "").split("\n").map((l) => {
    const m = l.trim().match(/^(.+?)\s+(https:\/\/\S+)(?:\s+([\d.,]+))?$/), c = m && m[3] ? m[3].split(",").map(Number) : [];
    return m && { f: esc(m[1]), src: m[2], c: c.length === 4 && c[2] > 0 && c[3] > 0 ? c : [0, 0, 100, 100] };
  }).filter(Boolean);
}

/* 一列店家 → { id, name, ja, map, near, auto, order, note, fee, cash, taxTip, co, intro, kinds, logo, want, rate, price, spend }；name 是純文字（跟待購清單、地點表的店名比對用）。
   intro 是一兩句店家介紹（逛街頁「店家」顯示）；kinds 是店家的類型（藥妝、服飾…，可多個，逛街頁「店家」的分類篩選）；fee、cash、taxTip 是退稅：手續費、中部機場能不能領現金（可以／不行／空白）、提醒，待購清單篩到這家店時顯示；logo 是圖片網址（只收 https），空白就用類型的圖示；fmap 是商場官方樓層圖的網址（只收 https），plans 是每一層的平面圖；
   want 是想逛的家庭（Notion「旅伴」表的家庭名字，後端寫入前會檢查），跟待購清單的「要買的家庭」同一套做法；
   rate 是評分（0–5，網路上查的，空白就不顯示）、price 是價位（便宜／中等／貴）、spend 是大概多少（一句話，例如「上衣 ¥1,500 上下」） */
export function storeItem(r) {
  return { id: r._id || "", name: String(r["名稱"] || ""), ja: String(r["日文名"] || ""), map: !!r["逛街地圖"], near: !!r["我在店裡"], auto: !!r["自動找分店"],
    order: typeof r["順序"] === "number" ? r["順序"] : 999, note: esc(r["備註"]), want: (r["想逛的家庭"] || []).map(esc),
    fee: esc(r["退稅手續費"]), cash: String(r["中部領現金"] || ""), taxTip: esc(r["退稅提醒"]), co: String(r["退稅公司"] || ""), intro: esc(r["介紹"]), kinds: (Array.isArray(r["類型"]) ? r["類型"] : []).map(esc),
    rate: typeof r["評分"] === "number" && r["評分"] > 0 ? Math.round(r["評分"] * 10) / 10 : 0, price: String(r["價位"] || ""), spend: esc(r["大概多少"]),
    logo: /^https:\/\//.test(r["Logo"] || "") ? r["Logo"] : "", fmap: /^https:\/\//.test(r["樓層圖"] || "") ? r["樓層圖"] : "", plans: plansOf(r["平面圖"]) };
}
export function storeItems(rows) {
  return rows.filter((r) => r["名稱"]).map(storeItem).sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}
/* 資料列的「店家連結」換成店名，放進「店家」（many：待購清單是陣列，地點表是一個字串），網站其他地方照讀 r["店家"]；
   地點表的「在哪個商場」也換成店名，放進「商場」 */
export function linkStores(rows, stores, many) {
  const byId = {};
  stores.forEach((s) => { byId[bare(s.id)] = s.name; });
  return rows.map((r) => {
    const ids = Array.isArray(r["店家連結"]) ? r["店家連結"] : [];
    const names = ids.map((id) => byId[bare(id)]).filter(Boolean);
    const mall = (Array.isArray(r["在哪個商場"]) ? r["在哪個商場"] : []).map((id) => byId[bare(id)]).filter(Boolean)[0];
    if (!names.length && !mall) return r;
    const o = Object.assign({}, r);
    if (names.length) o["店家"] = many ? names : names[0];
    if (mall) o["商場"] = mall;
    return o;
  });
}
/* 讀不到店家總表就當作沒有（待購清單、地點照舊讀寫，只是少了店家的開關） */
export async function loadStores(env) {
  try { return storeItems(await queryAll(env, STORE_DB, rowOf)); }
  catch (e) { console.warn("stores_read_failed", e.message); return []; }
}
/* 店名 → 店家總表的 id；總表沒有的就新增一列（預設三個開關都勾，網站上新增的店照樣會出現在地圖和我在店裡） */
export async function storeIds(env, names, stores) {
  const ids = [];
  for (const n0 of names) {
    const n = text(n0, 30);
    if (!n) continue;
    let s = stores.filter((x) => x.name === n)[0];
    if (!s) {
      /* 新增失敗（例如沒有權限）就跳過這家的連結，舊的「店家」欄照樣有寫，商品不會存不進去 */
      try {
        const page = await notion(env, "pages", "POST", { parent: { database_id: STORE_DB }, properties: {
          "名稱": { title: rich(n) }, "逛街地圖": { checkbox: true }, "我在店裡": { checkbox: true }, "自動找分店": { checkbox: true }, "順序": { number: 500 } } });
        s = { id: page.id, name: n }; stores.push(s);
      } catch (e) { console.warn("store_add_failed", n, e.message); continue; }
    }
    ids.push({ id: s.id });
  }
  return ids;
}
