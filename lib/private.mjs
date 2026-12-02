/*
 * 家人登入後才拿得到的資料（window.TRIP_PRIVATE）：從 Notion 讀，蓋到 trip-data.js 上。
 * functions/assets/trip-private.js.js 用它產生內容。
 *
 * Notion「網站資料」頁底下：
 *   旅伴（表）       → people.families
 *   住處地址（表）   → emergency.addresses
 *   網站私人資料（頁）→ 其他：每個程式碼區塊第一行是「// 位置」（例如 // stay、// stay.kanazawa.map），下面是 JSON
 * repo 是公開的，這些內容不要寫進任何 repo 裡的檔案。
 */
export const PRIVATE_PAGE = "429ec1d8dd4481b59569c656d091dd3e";   // 網站私人資料
export const FAMILY_DB = "429ec1d8dd4481138e1df36025e0f0eb";      // 旅伴
export const ADDRESS_DB = "429ec1d8dd4481269fbbd3ce74a1e1f1";     // 住處地址

const GROUP = { "春": "spring", "鄉": "village", "祈": "meet" };
function esc(s) { return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function byOrder(a, b) { return (a["順序"] ?? 999) - (b["順序"] ?? 999); }

/* 旅伴表的一列 → trip-data 的 families 形狀。adults 也是「我要買」「推薦人」用的家庭名字 */
export function familyItems(rows) {
  return rows.filter((r) => r["家庭"] && r["代號"]).sort(byOrder).map((r) => ({
    id: String(r["代號"]).trim(), adults: esc(r["家庭"]), kids: esc(r["小孩"]), n: r["人數"] || 0,
    group: GROUP[r["組別"]] || "", kanazawa: esc(r["金澤住宿"]), ...(r["未定"] ? { pending: true } : {}),
    /* 分帳用：大人、小孩各幾個（沒填就從名字數：頓號分開的人數） */
    na: typeof r["大人數"] === "number" ? r["大人數"] : String(r["家庭"]).split("、").filter(Boolean).length,
    nk: typeof r["小孩數"] === "number" ? r["小孩數"] : String(r["小孩"] || "").split("、").filter(Boolean).length,
    /* 結清時給別家複製的收款帳號（各家自己在 Notion 填；只留數字和 -） */
    ...bankOf(r)
  }));
}
function bankOf(r) {
  const acct = String(r["收款帳號"] || "").replace(/[^\d-]/g, "").slice(0, 24), code = String(r["銀行代碼"] || "").replace(/\D/g, "").slice(0, 7);
  return /\d{6,}/.test(acct.replace(/-/g, "")) ? { bank: { code, acct } } : {};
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
