/*
 * 家人登入後才拿得到的資料（window.TRIP_PRIVATE）：從 Notion 讀，蓋到 trip-data.js 上。
 * functions/assets/trip-private.js.js 用它產生內容。
 *
 * Notion「網站資料」頁底下：
 *   旅伴（表）       → people.families
 *   住處地址（表）   → emergency.addresses
 *   航班（表）       → transport.flights（表裡有資料就蓋過私人資料頁的 // transport.flights）
 *   地面交通（表）   → transport.ground（同上）
 *   網站私人資料（頁）→ 其他：每個程式碼區塊第一行是「// 位置」（例如 // stay、// stay.kanazawa.map），下面是 JSON
 * repo 是公開的，這些內容不要寫進任何 repo 裡的檔案。
 */
import { IDS } from "./notion-ids.mjs";
export const PRIVATE_PAGE = IDS.privatePage;   // 網站私人資料（ID 都在 lib/notion-ids.mjs）
export const FAMILY_DB = IDS.families;         // 旅伴
export const ADDRESS_DB = IDS.addresses;       // 住處地址
export const FLIGHT_DB = IDS.flights;          // 航班
export const GROUND_DB = IDS.ground;           // 地面交通

function esc(s) { return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function byOrder(a, b) { return (a["順序"] ?? 999) - (b["順序"] ?? 999); }

/* 旅伴表的一列 → trip-data 的 families 形狀。adults 也是「我要買」「推薦人」用的家庭名字。
   組別照 Notion 上的字（春、鄉…）給，換成網站代號是 render.js 的事（對照只有 trip-data.js 的 groups）；
   checkin 是「入住日期」欄（住宿頁第一間下面的各家入住日期） */
export function familyItems(rows) {
  return rows.filter((r) => r["家庭"] && r["代號"]).sort(byOrder).map((r) => ({
    id: String(r["代號"]).trim(), adults: esc(r["家庭"]), kids: esc(r["小孩"]), n: r["人數"] || 0,
    group: r["組別"] || "", checkin: esc(r["入住日期"]), ...(r["未定"] ? { pending: true } : {}),
    /* 分帳用：大人、小孩各幾個（沒填就從名字數：頓號分開的人數） */
    na: typeof r["大人數"] === "number" ? r["大人數"] : String(r["家庭"]).split("、").filter(Boolean).length,
    nk: typeof r["小孩數"] === "number" ? r["小孩數"] : String(r["小孩"] || "").split("、").filter(Boolean).length,
    /* 樂園頁用：小孩出發時滿幾歲、身高幾公分（沒填就不給） */
    ...(r["小孩年齡"] > 0 ? { age: r["小孩年齡"] } : {}), ...(r["小孩身高"] > 0 ? { cm: r["小孩身高"] } : {})
  }));
}
/* Notion 文字欄 → HTML：跳脫、粗體變 <b>、換行變 <br>（網站上的說明可以分行、加粗） */
export function richHtml(p) {
  if (!p || !p[p.type] || !Array.isArray(p[p.type])) return "";
  return p[p.type].map((t) => { const x = esc(t.plain_text); return t.annotations && t.annotations.bold ? "<b>" + x + "</b>" : x; }).join("").trim().replace(/\n/g, "<br>");
}

/* 航班表 → { 組別（Notion 上的字）: [ { label, v2label, dir, date, from: [地名, 機場, 時間], to: [...], note } ] }，照「順序」排 */
export function flightItems(rows) {
  const out = {};
  rows.filter((r) => r["航班"] && r["組別"]).sort(byOrder).forEach((r) => {
    const g = r["組別"];
    (out[g] = out[g] || []).push({
      label: esc(r["航班"]), ...(r["全名"] ? { v2label: esc(r["全名"]) } : {}), dir: r["去回"] || "去程", date: esc(r["日期"]),
      from: [esc(r["出發地"]), esc(r["出發機場"]), esc(r["起飛"])], to: [esc(r["抵達地"]), esc(r["抵達機場"]), esc(r["抵達"])],
      ...(r["備註"] ? { note: esc(r["備註"]) } : {})
    });
  });
  return out;
}

/* 地面交通表 → [ { kind, when, title, text, todo, who } ]；text 是 richHtml 轉好的（rowOf 之外另外放在 _html） */
export function groundItems(rows) {
  return rows.filter((r) => r["標題"]).sort(byOrder).map((r) => ({
    kind: esc(r["類別"]), when: esc(r["日期"]), title: esc(r["標題"]), text: r._html || esc(r["說明"]),
    ...(r["待確認"] ? { todo: esc(r["待確認"]) } : {}),
    ...((r["組別"] || []).length ? { who: r["組別"] } : {})
  }));
}

/* 家庭名字清單（後端檢查「哪一家」用，不跳脫，跟 Notion 上一模一樣） */
export function familyNames(rows) { return rows.filter((r) => r["家庭"] && r["代號"]).map((r) => r["家庭"]); }

export function addressItems(rows) {
  return rows.filter((r) => r["地點"]).sort(byOrder).map((r) => ({
    place: esc(r["地點"]), ja: esc(r["日文地址"]), ...(r["名稱"] ? { name: esc(r["名稱"]) } : {}), ...(r["住宿頁"] ? { stay: r["住宿頁"] } : {})
  }));
}

/* obj 的 a.b.c 位置設成 v（中間沒有的物件自動補上） */
export function setPath(obj, path, v) {
  const keys = path.split(".");
  let o = obj;
  keys.slice(0, -1).forEach((k) => { if (!o[k] || typeof o[k] !== "object") o[k] = {}; o = o[k]; });
  o[keys[keys.length - 1]] = v;
}

/* 程式碼區塊的文字 → { path, value }；格式不對回傳 null（那一塊就略過，記在日誌） */
export function parseBlock(text) {
  const m = String(text).match(/^\s*\/\/\s*([\w.]+)\s*\n([\s\S]*)$/);
  if (!m) return null;
  try { return { path: m[1], value: JSON.parse(m[2]) }; } catch (e) { return { path: m[1], error: e.message }; }
}

/* 一段文字切成 Notion rich_text 允許的長度（一段最多 2000 字） */
export function chunks(s, n) {
  const out = [];
  for (let i = 0; i < s.length; i += n || 2000) out.push(s.slice(i, i + (n || 2000)));
  return out;
}
