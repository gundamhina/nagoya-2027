/*
 * 分帳：Notion「帳目」表的資料列 → 網站要的形狀，以及寫入時用的欄位。
 * functions/api/ledger.js 用。一筆花費一列；日圓和台幣分開結算（結算在網頁上算）。
 */
export const LEDGER_DB = "429ec1d8dd448148a3ecc121515903b4";   // 網站資料／帳目
export const SPLIT_DB = "42aec1d8dd44811ca17cdf61f78e1fb0";    // 網站資料／分攤（帳目一筆拆成一家一列，存檔時寫入）
export const REPAY_DB = "42aec1d8dd4481cc9ccaf1e084a9603b";    // 網站資料／還款（結算按「結清」寫入，不改帳目）
export const SETTINGS_DB = "42aec1d8dd44817da1eaf17323ce864b"; // 網站資料／記帳設定（日圓匯率…，網站上改）
export const RATE_KEY = "日圓匯率", DEFAULT_RATE = 0.2;          // 1 日圓換多少台幣；結算時日圓換成台幣合併

export const CURS = ["日圓", "台幣"];
/* 自訂＝照「自訂比例」分（舊的帳目；網站現在改用「固定金額」直接填某幾家的金額） */
export const METHODS = ["分人頭", "不算小孩", "小孩算0.5", "一家一份", "自訂"];
export const LEDGER_CATS = ["住宿", "交通", "餐飲", "門票", "購物", "其他"];

function esc(s) { return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

/* 「自訂比例」：一家一行「家庭名字:比例」→ { 家庭名字: 比例 } */
export function parseRatio(s) {
  const out = {};
  String(s || "").split(/\n|；|;/).forEach((line) => {
    const m = line.match(/^\s*(.+?)\s*[:：]\s*([\d.]+)\s*$/);
    if (m && +m[2] > 0) out[m[1]] = +m[2];
  });
  return out;
}
/* 「明細」：一行一樣「品名｜金額｜誰的」（誰的＝家庭名字或「大家分」）→ [{ name, amount, who }] */
export const SHARED = "大家分";
export function parseLines(s) {
  return String(s || "").split("\n").map((line) => line.split(/[｜|]/).map((x) => x.trim())).filter((p) => p.length >= 3 && +p[1] > 0)
    .map((p) => ({ name: p[0], amount: +p[1], who: p[2] }));
}
export function formatLines(lines) { return lines.map((l) => l.name + "｜" + l.amount + "｜" + l.who).join("\n"); }
/* 「固定金額」：手動改過金額的家庭，一家一行「家庭名字:金額」（可以是 0）→ { 家庭名字: 金額 } */
export function parseAmounts(s) {
  const out = {};
  String(s || "").split(/\n|；|;/).forEach((line) => {
    const m = line.match(/^\s*(.+?)\s*[:：]\s*([\d.]+)\s*$/);
    if (m && +m[2] >= 0) out[m[1]] = +m[2];
  });
  return out;
}
export function formatAmounts(o) { return Object.keys(o).map((k) => k + ":" + o[k]).join("\n"); }
export function formatRatio(o) { return Object.keys(o).filter((k) => o[k] > 0).map((k) => k + ":" + o[k]).join("\n"); }

/* 一列帳目 → { id, title, amount, cur, date, cat, payer, method, among, ratio, fixed, note, by, lines, shop, receipts, photos, twd }
   twd：日圓的帳刷卡付台幣時，卡片實際扣的台幣（沒填是 0；結算換成台幣時這一筆用它換算）
   receipts、photos 是「收據」「商品照片」每一張的網址（Notion 上傳的檔案網址約一小時後失效，網站每次都即時讀） */
function urls(r, col) { return ((r._files || {})[col] || []).filter((u) => /^https?:\/\//.test(u)); }
export function ledgerItem(r) {
  return {
    id: r._id || "", title: esc(r["項目"]), amount: typeof r["金額"] === "number" ? r["金額"] : 0,
    cur: CURS.indexOf(r["幣別"]) >= 0 ? r["幣別"] : "日圓", date: r["日期"] || "", cat: r["分類"] || "其他",
    payer: r["付款家庭"] || "", method: METHODS.indexOf(r["分攤方式"]) >= 0 ? r["分攤方式"] : "分人頭",
    among: r["分攤家庭"] || [], ratio: parseRatio(r["自訂比例"]), fixed: parseAmounts(r["固定金額"]), note: esc(r["備註"]), by: esc(r["記帳人"]),
    lines: parseLines(r["明細"]).map((l) => ({ name: esc(l.name), amount: l.amount, who: l.who })),
    shop: (r["待購商品"] || [])[0] || "", receipts: urls(r, "收據"), photos: urls(r, "商品照片"),
    twd: r["幣別"] === "日圓" && typeof r["實付台幣"] === "number" && r["實付台幣"] > 0 ? r["實付台幣"] : 0
  };
}
/* 網頁送來的各家應分 { 家庭: 金額 } → 檢查過的版本（家庭要在旅伴表裡、不能是負的、加起來要等於金額）；不合格回傳 null */
export function cleanSplit(s, names, amount) {
  if (!s || typeof s !== "object") return null;
  const out = {};
  let sum = 0;
  for (const k in s) {
    const v = Math.round(Number(s[k]) * 100) / 100;
    if (names.indexOf(k) < 0 || !(v >= 0) || v > 1e9) return null;
    if (v > 0) { out[k] = v; sum += v; }
  }
  return Math.abs(sum - amount) <= Math.max(0.05, Object.keys(out).length * 0.01) ? out : null;
}
/* 分攤表要有的列：應分大於 0 的家庭各一列，付款家庭一定有一列（付了＝全額） → { 家庭: { paid, owe } } */
export function splitWant(payer, amount, owe) {
  const want = {};
  for (const k in owe) want[k] = { paid: 0, owe: owe[k] };
  want[payer] = { paid: amount, owe: owe[payer] || 0 };
  return want;
}
/* 分攤表的資料列 → { 帳目 id（沒有 -）: { 家庭: 應分 } }；同一筆同一家重複的只算第一列 */
export function splitsOf(rows) {
  const out = {};
  rows.forEach((r) => {
    const id = String((r["帳目"] || [])[0] || "").replace(/-/g, ""), fam = r["家庭"];
    if (!id || !fam || typeof r["應分"] !== "number") return;
    const m = out[id] || (out[id] = {});
    if (!(fam in m)) m[fam] = r["應分"];
  });
  return out;
}
/* 還款表的一列 → { id, from, to, amount, cur, date, by, note }（結算時：from 的差額加回來、to 的差額扣掉） */
export function repayItem(r) {
  return { id: r._id || "", from: r["從"] || "", to: r["給"] || "", amount: typeof r["金額"] === "number" ? r["金額"] : 0,
    cur: CURS.indexOf(r["幣別"]) >= 0 ? r["幣別"] : "日圓", date: r["日期"] || "", by: esc(r["記帳人"]), note: esc(r["備註"]) };
}
export function repayItems(rows) { return rows.map(repayItem).filter((x) => x.from && x.to && x.amount > 0); }
export function ledgerItems(rows) {
  return rows.filter((r) => r["項目"] || r["金額"]).map(ledgerItem)
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
}
