/*
 * 分帳：Notion「帳目」表的資料列 → 網站要的形狀，以及寫入時用的欄位。
 * functions/api/ledger.js 用。一筆花費一列；日圓和台幣分開結算（結算在網頁上算）。
 */
export const LEDGER_DB = "429ec1d8dd448148a3ecc121515903b4";   // 網站資料／帳目
export const SPLIT_DB = "42aec1d8dd44811ca17cdf61f78e1fb0";    // 網站資料／分攤（帳目一筆拆成一家一列，存檔時寫入）
export const REPAY_DB = "42aec1d8dd4481cc9ccaf1e084a9603b";    // 網站資料／還款（結算按「結清」寫入，不改帳目）
export const SETTINGS_DB = "42aec1d8dd44817da1eaf17323ce864b"; // 網站資料／記帳設定（日圓匯率…，網站上改）
export const SLIP_DB = "42bec1d8dd448182924ef57726de828a";    // 網站資料／退稅單（機場退稅機的明細一張一列，連到填了實際退回的帳目）
export const ACCOUNT_DB = "42aec1d8dd4481978f40f01ae9db3703"; // 網站資料／付款帳戶（各家的現金、IC 卡、信用卡）
export const ACCOUNT_TYPES = ["現金", "IC卡", "電子支付", "信用卡", "其他"];
export const RATE_KEY = "日圓匯率", DEFAULT_RATE = 0.2;          // 1 日圓換多少台幣；結算時日圓換成台幣合併
export const FEE_KEY = "退稅手續費", DEFAULT_FEE = 0;            // 退稅的預設手續費（稅額的 %）：查到的唐吉訶德、Bic Camera 都是 0；高島屋 23 由收據辨識自動帶入（會退稅的帳照「金額 − 稅 ×(1 − 手續費)」分）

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
/* 「明細」：一行一樣「品名｜金額｜誰的｜JAN｜稅率」（誰的＝家庭名字或「大家分」；後面兩個選填：JAN 是收據上的商品條碼，
   稅率是退稅用的「8%」「10%」「不退稅」，沒寫就照比例分差額）→ [{ name, amount, who, jan, tax }]，tax 是 "8"、"10"、"0" 或 "" */
export const SHARED = "大家分";
const TAX_TEXT = { "8": "8%", "10": "10%", "0": "不退稅" };
export function parseLines(s) {
  return String(s || "").split("\n").map((line) => line.split(/[｜|]/).map((x) => x.trim())).filter((p) => p.length >= 3 && +p[1] > 0)
    .map((p) => {
      const l = { name: p[0], amount: +p[1], who: p[2], jan: "", tax: "" };
      p.slice(3).forEach((x) => { if (isJan(x)) l.jan = x; else for (const k in TAX_TEXT) if (TAX_TEXT[k] === x) l.tax = k; });
      return l;
    });
}
export function formatLines(lines) {
  return lines.map((l) => l.name + "｜" + l.amount + "｜" + l.who + (isJan(l.jan) ? "｜" + l.jan : "") + (TAX_TEXT[l.tax] ? "｜" + TAX_TEXT[l.tax] : "")).join("\n");
}
export function cleanTax(t) { return TAX_TEXT[String(t)] ? String(t) : ""; }
/* JAN（EAN）條碼：8 碼或 13 碼，最後一碼是檢查碼；對不上就是讀錯了，不收 */
export function isJan(s) {
  s = String(s || "");
  if (!/^(\d{8}|\d{13})$/.test(s)) return false;
  let sum = 0;
  for (let i = s.length - 2, w = 3; i >= 0; i--, w = 4 - w) sum += +s[i] * w;
  return (10 - (sum % 10)) % 10 === +s[s.length - 1];
}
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
    lines: parseLines(r["明細"]).map((l) => ({ name: esc(l.name), amount: l.amount, who: l.who, jan: l.jan, tax: l.tax })),
    shop: (r["待購商品"] || [])[0] || "", receipts: urls(r, "收據"), photos: urls(r, "商品照片"),
    twd: r["幣別"] === "日圓" && typeof r["實付台幣"] === "number" && r["實付台幣"] > 0 ? r["實付台幣"] : 0,
    acct: (r["付款帳戶"] || [])[0] || "",
    twdEst: r["幣別"] === "日圓" && typeof r["實付台幣"] === "number" && r["實付台幣"] > 0 && !!r["實付預估"],
    /* 退稅（2026/11 起先付稅、出境再退）：refund 勾了就照「金額 − 預估退回」分；refundFee 這筆的手續費 %（null＝用記帳設定的）；refundGot 實際退回（0＝還沒填） */
    refund: !!r["會退稅"], refundFee: typeof r["退稅手續費"] === "number" && r["退稅手續費"] >= 0 ? r["退稅手續費"] : null,
    refundGot: typeof r["實際退回"] === "number" && r["實際退回"] > 0 ? r["實際退回"] : 0,
    /* refundTwd：實際退回填的是台幣（信用卡帳單上的），只有日圓、有刷卡實付台幣的帳才算 */
    refundTwd: !!r["退回台幣"] && r["幣別"] === "日圓" && typeof r["實付台幣"] === "number" && r["實付台幣"] > 0
  };
}
/* 一列退稅單 → { id, title, fam, date, total, paid, photos, items }；items 是連到的帳目 id */
export function slipItem(r) {
  return {
    id: r._id || "", title: esc(r["名稱"]), fam: esc(r["家庭"]), date: r["日期"] || "",
    total: typeof r["合計"] === "number" ? r["合計"] : 0, paid: typeof r["實拿"] === "number" ? r["實拿"] : 0,
    photos: urls(r, "照片"), items: r["帳目"] || []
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
/* 分攤表的資料列 → { 帳目 id（沒有 -）: { cur: 幣別, owe: { 家庭: 應分 } } }；同一筆同一家重複的只算第一列 */
export function splitsOf(rows) {
  const out = {};
  rows.forEach((r) => {
    const id = String((r["帳目"] || [])[0] || "").replace(/-/g, ""), fam = r["家庭"];
    if (!id || !fam || typeof r["應分"] !== "number") return;
    const m = out[id] || (out[id] = { cur: r["幣別"] || "", owe: {} });
    if (!(fam in m.owe)) m.owe[fam] = r["應分"];
  });
  return out;
}
/* { 家庭: 金額 } 照比例換成另一個總額（例如日圓換成刷卡實付的台幣），算到小數點後兩位，零頭補在最多的那家，加起來剛好等於 to */
export function scaleTo(o, from, to) {
  const out = {}, keys = Object.keys(o);
  let sum = 0;
  keys.forEach((k) => { out[k] = Math.round(o[k] * to / from * 100) / 100; sum += out[k]; });
  const big = keys.sort((a, b) => out[b] - out[a])[0];
  if (big) out[big] = Math.round((out[big] + to - sum) * 100) / 100;
  return out;
}
/* 付款帳戶的「加值」：一行一筆「日期|金額|從哪個帳戶 id」→ [{ date, amount, from }] */
export function parseTopups(s) {
  return String(s || "").split("\n").map((x) => x.split("|").map((y) => y.trim())).filter((p) => p.length >= 2 && +p[1] > 0)
    .map((p) => ({ date: /^\d{4}-\d{2}-\d{2}$/.test(p[0]) ? p[0] : "", amount: +p[1], from: p[2] || "" }));
}
export function formatTopups(list) { return list.map((t) => (t.date || "") + "|" + t.amount + "|" + (t.from || "")).join("\n"); }
/* 付款帳戶表的一列 → { id, name, fam, type, cur, init, topups, off, last4 }（last4：卡號最後 4 碼，選填，掃收據時對卡用） */
export function accountItem(r) {
  return { id: r._id || "", name: esc(r["名稱"]), fam: r["家庭"] || "", type: ACCOUNT_TYPES.indexOf(r["類型"]) >= 0 ? r["類型"] : "其他",
    cur: CURS.indexOf(r["幣別"]) >= 0 ? r["幣別"] : "日圓", init: typeof r["初始金額"] === "number" ? r["初始金額"] : 0, topups: parseTopups(r["加值"]), off: !!r["停用"], last4: /^\d{4}$/.test(String(r["尾數"] || "")) ? r["尾數"] : "" };
}
/* 旅伴表的一列 → 收款方式 { fam, code, acct, qr: [網址…] }（結清時給要付錢的那家看；銀行代碼只留數字、帳號只留數字和 -） */
export function cleanAcct(s) { return String(s || "").replace(/[^\d-]/g, "").slice(0, 24); }
export function cleanBankCode(s) { return String(s || "").replace(/\D/g, "").slice(0, 7); }
export function payeeItem(r) {
  const acct = cleanAcct(r["收款帳號"]);
  return { fam: r["家庭"] || "", code: cleanBankCode(r["銀行代碼"]), acct: /\d{6,}/.test(acct.replace(/-/g, "")) ? acct : "",
    qr: ((r._files || {})["收款QR"] || []).filter((u) => /^https?:\/\//.test(u)) };
}
/* 還款表的一列 → { id, from, to, amount, cur, date, by, note, twd, rate }（結算時：from 的差額加回來、to 的差額扣掉）
   twd、rate：欠日圓用台幣還時，實際付的台幣和兩家說好的匯率（只是紀錄，結算照日圓金額扣） */
export function repayItem(r) {
  return { id: r._id || "", from: r["從"] || "", to: r["給"] || "", amount: typeof r["金額"] === "number" ? r["金額"] : 0,
    twd: typeof r["實付台幣"] === "number" && r["實付台幣"] > 0 ? r["實付台幣"] : 0, rate: typeof r["匯率"] === "number" ? r["匯率"] : 0,
    cur: CURS.indexOf(r["幣別"]) >= 0 ? r["幣別"] : "日圓", date: r["日期"] || "", by: esc(r["記帳人"]), note: esc(r["備註"]) };
}
export function repayItems(rows) { return rows.map(repayItem).filter((x) => x.from && x.to && x.amount > 0); }
export function ledgerItems(rows) {
  return rows.filter((r) => r["項目"] || r["金額"]).map(ledgerItem)
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
}
