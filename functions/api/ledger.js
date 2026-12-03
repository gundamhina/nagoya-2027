/*
 * 分帳的後端（網址 /api/ledger），讀寫 Notion「帳目」表。
 *
 *   GET  /api/ledger                                        回傳 { items: [...] }（形狀見 lib/ledger.mjs）
 *   POST /api/ledger  { action: "add",  pass, family, item }        新增一筆
 *   POST /api/ledger  { action: "edit", pass, family, id, item }    修改一筆（整筆換成 item 的內容）
 *   POST /api/ledger  { action: "delete", pass, family, id }        刪除一筆（移到 Notion 的垃圾桶，30 天內可以救回）
 *   POST /api/ledger  { action: "repay", pass, family, repay: { from, to, amount, cur, date, note, twd } }   記一筆還款（寫進「還款」表，不改帳目）；
 *     欠日圓用台幣還時 twd 是實際付的台幣，匯率＝twd ÷ amount 一起存（結算還是照日圓金額扣）
 *   POST /api/ledger  { action: "repay-delete", pass, family, id }  刪掉一筆還款（結算回到還錢之前）
 *   POST /api/ledger  { action: "account-save", pass, family, account: { id?, name, type, cur, init, off, last4 } }   新增／修改自己家的付款帳戶
 *   POST /api/ledger  { action: "account-topup", pass, family, id, topup: { amount, from, date } }   IC 卡、電子支付加值（from 是自己家的另一個帳戶，例如現金）
 *   POST /api/ledger  { action: "account-untopup", pass, family, id, n }   刪掉第 n 筆加值
 *   付款帳戶只能改自己家的；item.acct 是這筆用哪個帳戶付（付款帳戶表的 id，選填）。GET 多回傳 accounts（全部家庭的帳戶）。
 *   POST /api/ledger  { action: "payee-save", pass, family, payee: { code, acct, qr: [{ type, data }], keep: [第幾張…] } }   自己家的收款方式（旅伴表）；GET 多回傳 payees
 *   POST /api/ledger  { action: "rate", pass, family, rate }         改參考匯率（「記帳設定」表，大家共用；只用來估「我家花的」換成台幣、還款時的預設匯率）；沒設過就是 0.2
 *   POST /api/ledger  { action: "slip", pass, family, slip: { lines: [{ date, shop, amount }], total, paid, items: [帳目 id…] }, photo }
 *                                                                    存一張退稅單（「退稅單」表一列，照片只存一份，連到填了實際退回的帳目）；GET 多回傳 slips
 *   POST /api/ledger  { action: "fee", pass, family, fee }           改退稅的預設手續費 %（「記帳設定」表「退稅手續費」那一列，大家共用）；沒設過就是 2。GET 多回傳 fee
 *
 * item：title、amount（大於 0）、cur（日圓／台幣）、date（YYYY-MM-DD）、cat、payer、method、among（家庭名字陣列）、
 *       ratio（{ 家庭名字: 比例 }，舊的自訂分攤用）、fixed（{ 家庭名字: 金額 }，手動改過金額的家庭）、note、shop（待購清單那一列的 id，選填）、
 *       receipts、photos（新加的收據、商品照片，網頁縮好的 [{ type, data: base64 }]，各存進「收據」「商品照片」，每欄最多 6 張）、
 *       keep（修改時：{ receipts: [第幾張…], photos: [第幾張…] } 原本的照片留哪幾張；沒給 keep 就全部留著）、
 *       lines（明細 [{ name, amount, who, jan }]，who 是家庭名字或「大家分」，jan 是收據上的商品條碼（選填，存在明細裡查商品用），tax 是退稅稅率 "8"／"10"／"0"（不退稅），選填；有明細時 among 是「大家分」那幾行由哪幾家分，可以空著）。
 *       split（{ 家庭: 應分金額 }，網頁照上面的規則算好的，加起來要等於金額）、
 *       twd（日圓的帳刷卡實付的台幣，選填，存進「實付台幣」；台幣的帳不存）、twdEst（true＝還是刷卡當下的預估金額，存進「實付預估」）、
 *       refund（true＝會退稅，存進「會退稅」）、refundFee（這筆的手續費，稅額的 %，選填）、refundGot（實際退回，選填）、refundTwd（true＝實際退回填的是台幣，存進「退回台幣」）、
 *       net（會退稅時大家要分的金額＝金額 − 退回，網頁算好的；這時 split 加起來等於 net，分攤表「付了」也記 net，因為退回的錢歸付款家庭）。
 * 存檔後把 split 寫進「分攤」表（一家一列：付了、應分，記帳當下的數字），Notion 上可以照家庭加總；刪除時一起刪。
 * 日圓的帳有填實付台幣時，分攤表記換算後的台幣（照實付 ÷ 日圓金額的比例），讀回來時再換回日圓。
 * 分攤表沒寫成功時帳目還是存了，回傳 warn: "split"（網頁請他再存一次）。GET 的每一筆帶 split（分攤表裡的應分），沒有就沒有這個欄位。
 * 家庭名字只接受 Notion「旅伴」表裡有的。修改、刪除之前先確認那一頁真的在「帳目」表裡。
 */
import { rowOf } from "../../lib/shopping.mjs";
import { payeeItem, cleanAcct, cleanBankCode, ACCOUNT_DB, ACCOUNT_TYPES, accountItem, formatTopups, isJan, cleanTax, scaleTo, LEDGER_DB, SPLIT_DB, REPAY_DB, SETTINGS_DB, SLIP_DB, slipItem, RATE_KEY, DEFAULT_RATE, FEE_KEY, DEFAULT_FEE, repayItem, repayItems, cleanSplit, splitWant, splitsOf, CURS, METHODS, LEDGER_CATS, SHARED, ledgerItem, ledgerItems, formatRatio, formatLines, formatAmounts } from "../../lib/ledger.mjs";
import { chunks, FAMILY_DB } from "../../lib/private.mjs";
import { json, notion, queryAll, bare, text, rich, readWrite, families, uploadFile } from "../../lib/server.mjs";

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const COLS = { receipts: "收據", photos: "商品照片" };

/* 一欄照片：原本留下的（照 Notion 回傳的樣子送回去）接上新上傳的。沒有要改就回傳 null（不動那一欄） */
async function filesOf(env, it, key, page0) {
  const news = (Array.isArray(it[key]) ? it[key] : []).filter((x) => x && x.data).slice(0, 6);
  const keepIdx = it.keep && Array.isArray(it.keep[key]) ? it.keep[key].map(Number) : null;
  const uploaded = [];
  for (const ph of news) {
    if (PHOTO_TYPES.indexOf(ph.type) < 0) throw Object.assign(new Error("bad-photo"), { user: true });
    const bytes = Uint8Array.from(atob(String(ph.data)), (c) => c.charCodeAt(0));
    if (bytes.length > 5 * 1024 * 1024) throw Object.assign(new Error("photo-too-big"), { user: true });
    uploaded.push({ type: "file_upload", file_upload: { id: await uploadFile(env, key + ".jpg", ph.type, bytes) }, name: key + ".jpg" });
  }
  if (!page0) return uploaded.length ? { kept: [], files: uploaded } : null;
  if (!keepIdx && !uploaded.length) return null;
  const old = (page0.properties[COLS[key]] || {}).files || [];
  const kept = keepIdx ? old.filter((f, i) => keepIdx.indexOf(i) >= 0) : old;
  return { kept, files: kept.concat(uploaded).slice(0, 12), uploaded };
}
/* Notion 不收原樣送回的舊檔案時：把要留的舊檔案重新下載、再上傳一次 */
async function reupload(env, kept) {
  const again = [];
  for (const f of kept) {
    if (f.external) { again.push(f); continue; }
    const r = await fetch(f.file ? f.file.url : "");
    if (!r.ok) continue;
    const bytes = new Uint8Array(await r.arrayBuffer());
    again.push({ type: "file_upload", file_upload: { id: await uploadFile(env, f.name || "photo.jpg", r.headers.get("content-type") || "image/jpeg", bytes) }, name: f.name || "photo.jpg" });
  }
  return again;
}

const ID = /^[0-9a-f-]{32,36}$/i;

export async function onRequestGet({ env }) {
  if (!env.NOTION_TOKEN) return json({ error: "not-configured" }, 503);
  try {
    const [rows, splits, repays, rate, accounts, payees, fee, slips] = await Promise.all([
      queryAll(env, LEDGER_DB, rowOf),
      queryAll(env, SPLIT_DB, rowOf).then(splitsOf, (e) => { console.warn("ledger_split_read_failed", e.message); return {}; }),
      queryAll(env, REPAY_DB, rowOf).then(repayItems, (e) => { console.warn("ledger_repay_read_failed", e.message); return []; }),
      rateRow(env).then((r) => (r && r["數值"] > 0 ? r["數值"] : DEFAULT_RATE), (e) => { console.warn("ledger_rate_read_failed", e.message); return DEFAULT_RATE; }),
      queryAll(env, ACCOUNT_DB, rowOf).then((rs) => rs.map(accountItem).filter((a) => a.name && a.fam), (e) => { console.warn("ledger_account_read_failed", e.message); return []; }),
      queryAll(env, FAMILY_DB, rowOf).then((rs) => rs.filter((r) => r["家庭"] && r["代號"]).map(payeeItem).filter((p) => p.acct || p.qr.length), (e) => { console.warn("ledger_payee_read_failed", e.message); return []; }),
      rateRow(env, FEE_KEY).then((r) => (r && r["數值"] >= 0 && r["數值"] < 100 ? r["數值"] : DEFAULT_FEE), (e) => { console.warn("ledger_fee_read_failed", e.message); return DEFAULT_FEE; }),
      queryAll(env, SLIP_DB, rowOf).then((rs) => rs.map(slipItem), (e) => { console.warn("ledger_slip_read_failed", e.message); return []; })
    ]);
    /* split 一律給日圓帳的日圓金額：刷卡實付的帳在分攤表記的是台幣，換回日圓（會退稅的帳加起來是退稅後的金額，照比例換回） */
    return json({ items: ledgerItems(rows).map((it) => {
      const s = splits[it.id.replace(/-/g, "")];
      if (s) {
        const sum = Object.keys(s.owe).reduce((t, k) => t + s.owe[k], 0);
        it.split = it.cur === "日圓" && s.cur === "台幣" && it.twd > 0 ? scaleTo(s.owe, it.twd, it.refund ? Math.round(sum * it.amount / it.twd * 100) / 100 : it.amount) : s.owe;
      }
      return it;
    }), repays, rate, accounts, payees, fee, slips });
  }
  catch (e) { console.error("ledger_list_failed", e.message); return json({ error: "notion" }, 502); }
}

/* 存一張退稅單：明細一行「購買日｜店名｜金額」，照片上傳一次，連到配對過的帳目 */
async function slipSave(env, b) {
  const s = b.slip || {}, num = (v) => { const n = Math.round(Number(v) * 100) / 100; return n > 0 ? n : null; };
  const lines = (Array.isArray(s.lines) ? s.lines : []).slice(0, 40).map((l) => ({
    date: /^\d{4}-\d{2}-\d{2}$/.test(String(l && l.date || "")) ? String(l.date) : "", shop: text(String(l && l.shop || "").replace(/[｜|]/g, " "), 40), amount: num(l && l.amount)
  })).filter((l) => l.amount);
  if (!lines.length) return json({ error: "bad-slip" }, 400);
  const ids = (Array.isArray(s.items) ? s.items : []).filter((x) => ID.test(String(x))).slice(0, 40);
  const date = lines.map((l) => l.date).filter(Boolean).sort().pop() || new Date().toISOString().slice(0, 10);
  const props = {
    "名稱": { title: rich(date.slice(5).replace("-", "/") + " 退稅單") }, "家庭": { rich_text: rich(b.family) }, "記帳人": { rich_text: rich(b.family) },
    "日期": { date: { start: date } }, "合計": { number: num(s.total) || lines.reduce((t, l) => t + l.amount, 0) }, "實拿": { number: num(s.paid) },
    "明細": { rich_text: rich(lines.map((l) => (l.date || "—") + "｜" + (l.shop || "—") + "｜" + l.amount).join("\n")) },
    "帳目": { relation: ids.map((id) => ({ id })) }
  };
  const ph = b.photo;
  if (ph && ph.data) {
    if (PHOTO_TYPES.indexOf(ph.type) < 0) return json({ error: "bad-photo" }, 400);
    const bytes = Uint8Array.from(atob(String(ph.data)), (c) => c.charCodeAt(0));
    if (bytes.length > 5 * 1024 * 1024) return json({ error: "photo-too-big" }, 400);
    props["照片"] = { files: [{ type: "file_upload", file_upload: { id: await uploadFile(env, "refund.jpg", ph.type, bytes) }, name: "refund.jpg" }] };
  }
  const page = await notion(env, "pages", "POST", { parent: { database_id: SLIP_DB }, properties: props });
  return json({ slip: slipItem(rowOf(page)) });
}
function refundTwd(it) { return !!it.refundTwd && it.cur === "日圓" && Number(it.twd) > 0; }
/* 記帳設定表裡某一列（預設「日圓匯率」；沒有就是 null） */
async function rateRow(env, key) {
  const j = await notion(env, "databases/" + SETTINGS_DB + "/query", "POST", { page_size: 1, filter: { property: "名稱", title: { equals: key || RATE_KEY } } });
  return j.results[0] ? rowOf(j.results[0]) : null;
}
/* 分攤表裡某一筆帳目的列 */
async function splitRows(env, id) {
  const j = await notion(env, "databases/" + SPLIT_DB + "/query", "POST", { page_size: 100, filter: { property: "帳目", relation: { contains: id } } });
  return j.results.map(rowOf);
}
/* 把一筆帳目的分攤寫成 want（{ 家庭: { paid, owe } }）：一樣的不動、有變的改、多的刪、少的補。want 是 null 就全部刪掉 */
async function syncSplit(env, id, title, cur, want) {
  const seen = {};
  for (const r of await splitRows(env, id)) {
    const fam = r["家庭"];
    if (want && want[fam] && !seen[fam]) seen[fam] = r;
    else await notion(env, "pages/" + r._id, "PATCH", { archived: true });
  }
  for (const fam in want || {}) {
    const w = want[fam], r = seen[fam];
    if (r && r["付了"] === w.paid && r["應分"] === w.owe && r["幣別"] === cur && r["項目"] === title) continue;
    const props = { "項目": { title: rich(title) }, "帳目": { relation: [{ id }] }, "家庭": { select: { name: fam } }, "幣別": { select: { name: cur } },
      "付了": { number: w.paid }, "應分": { number: w.owe } };
    if (r) await notion(env, "pages/" + r._id, "PATCH", { properties: props });
    else await notion(env, "pages", "POST", { parent: { database_id: SPLIT_DB }, properties: props });
  }
}
/* 付款帳戶：只能新增、修改自己家的（b.family）。加值寫在那個帳戶的「加值」欄，一行一筆 */
async function ownAccount(env, id, family) {
  if (!ID.test(String(id || ""))) return null;
  const page = await notion(env, "pages/" + id, "GET");
  if (!page.parent || bare(page.parent.database_id) !== ACCOUNT_DB || page.archived) return null;
  const a = accountItem(rowOf(page));
  return a.fam === family ? a : null;
}
async function accountAction(env, b) {
  if (b.action === "account-save") {
    const x = b.account || {}, name = text(x.name, 40), init = Math.round(Number(x.init || 0) * 100) / 100;
    if (!name) return json({ error: "no-title" }, 400);
    if (!(init >= 0 && init < 1e9)) return json({ error: "bad-amount" }, 400);
    const props = { "名稱": { title: rich(name) }, "家庭": { select: { name: b.family } }, "類型": { select: { name: ACCOUNT_TYPES.indexOf(x.type) >= 0 ? x.type : "其他" } },
      "幣別": { select: { name: CURS.indexOf(x.cur) >= 0 ? x.cur : "日圓" } }, "初始金額": { number: init }, "停用": { checkbox: !!x.off },
      "尾數": { rich_text: rich(/^\d{4}$/.test(String(x.last4 || "")) ? String(x.last4) : "") } };   /* 只收剛好 4 碼數字，不存完整卡號 */
    if (x.id) {
      if (!(await ownAccount(env, x.id, b.family))) return json({ error: "not-found" }, 404);
      return json({ account: accountItem(rowOf(await notion(env, "pages/" + x.id, "PATCH", { properties: props }))) });
    }
    return json({ account: accountItem(rowOf(await notion(env, "pages", "POST", { parent: { database_id: ACCOUNT_DB }, properties: props }))) });
  }
  const a = await ownAccount(env, b.id, b.family);
  if (!a) return json({ error: "not-found" }, 404);
  let list = a.topups.slice();
  if (b.action === "account-topup") {
    const t = b.topup || {}, amount = Math.round(Number(t.amount) * 100) / 100;
    if (!(amount > 0 && amount < 1e9)) return json({ error: "bad-amount" }, 400);
    if (t.from && !(await ownAccount(env, t.from, b.family))) return json({ error: "not-found" }, 404);
    list.push({ date: /^\d{4}-\d{2}-\d{2}$/.test(String(t.date || "")) ? t.date : "", amount, from: ID.test(String(t.from || "")) ? t.from : "" });
  } else list = list.filter((t, i) => i !== Number(b.n));
  const page = await notion(env, "pages/" + b.id, "PATCH", { properties: { "加值": { rich_text: rich(formatTopups(list)) } } });
  return json({ account: accountItem(rowOf(page)) });
}
/* 自己家的收款方式：銀行代碼、帳號、收款 QR（最多 3 張；keep 是原本的 QR 留哪幾張，qr 是新上傳的）。寫在旅伴表自己那一列 */
async function payeeSave(env, b) {
  const x = b.payee || {};
  const j = await notion(env, "databases/" + FAMILY_DB + "/query", "POST", { page_size: 1, filter: { property: "家庭", title: { equals: b.family } } });
  const page0 = j.results[0];
  if (!page0) return json({ error: "not-found" }, 404);
  const news = (Array.isArray(x.qr) ? x.qr : []).filter((q) => q && q.data).slice(0, 3), uploaded = [];
  for (const q of news) {
    if (PHOTO_TYPES.indexOf(q.type) < 0) return json({ error: "bad-photo" }, 400);
    const bytes = Uint8Array.from(atob(String(q.data)), (c) => c.charCodeAt(0));
    if (bytes.length > 5 * 1024 * 1024) return json({ error: "photo-too-big" }, 400);
    uploaded.push({ type: "file_upload", file_upload: { id: await uploadFile(env, "qr.jpg", q.type, bytes) }, name: "qr.jpg" });
  }
  const old = (page0.properties["收款QR"] || {}).files || [], keep = Array.isArray(x.keep) ? x.keep.map(Number) : old.map((f, i) => i);
  const kept = old.filter((f, i) => keep.indexOf(i) >= 0);
  const props = { "銀行代碼": { rich_text: rich(cleanBankCode(x.code)) }, "收款帳號": { rich_text: rich(cleanAcct(x.acct)) }, "收款QR": { files: kept.concat(uploaded).slice(0, 3) } };
  let done;
  try { done = await notion(env, "pages/" + page0.id, "PATCH", { properties: props }); }
  catch (e) {
    if (!kept.length) throw e;
    console.warn("payee_keep_files_retry", e.message);
    props["收款QR"] = { files: (await reupload(env, kept)).concat(uploaded).slice(0, 3) };
    done = await notion(env, "pages/" + page0.id, "PATCH", { properties: props });
  }
  return json({ payee: payeeItem(rowOf(done)) });
}
/* 存好帳目之後寫分攤表；失敗不影響帳目，回傳 false */
async function trySync(env, id, title, cur, want) {
  try { await syncSplit(env, id, title, cur, want); return true; }
  catch (e) { console.error("ledger_split_write_failed", e.message); return false; }
}

/* 網頁送來的 item → Notion 欄位；不合格回傳 { error } */
function props(it, names, by) {
  const amount = Math.round(Number(it.amount) * 100) / 100;
  if (!(amount > 0) || amount > 1e9) return { error: "bad-amount" };
  const title = text(it.title, 80);
  if (!title) return { error: "no-title" };
  if (names.indexOf(it.payer) < 0) return { error: "bad-payer" };
  const among = (Array.isArray(it.among) ? it.among : []).filter((f) => names.indexOf(f) >= 0);
  const lines = (Array.isArray(it.lines) ? it.lines : []).slice(0, 60).map((l) => ({
    name: text(String(l && l.name || "").replace(/[｜|]/g, " "), 60) || "—", amount: Math.round(Number(l && l.amount) * 100) / 100, who: String(l && l.who || ""), jan: isJan(l && l.jan) ? String(l.jan) : "", tax: cleanTax(l && l.tax)
  })).filter((l) => l.amount > 0 && (l.who === SHARED || names.indexOf(l.who) >= 0));
  if (lines.some((l) => l.who === SHARED) && !among.length) return { error: "no-among" };
  if (!lines.length && !among.length) return { error: "no-among" };
  const method = METHODS.indexOf(it.method) >= 0 ? it.method : "分人頭";
  const ratio = {};
  if (it.ratio && typeof it.ratio === "object") among.forEach((f) => { const w = Number(it.ratio[f]); if (w > 0 && w < 1000) ratio[f] = w; });
  if (method === "自訂" && !Object.keys(ratio).length) return { error: "no-ratio" };
  /* 固定金額：手動改過的家庭（要在分攤家庭裡），其他家照分攤方式分剩下的。加起來不能超過金額；全部都固定時要剛好等於金額 */
  const fixed = {};
  if (it.fixed && typeof it.fixed === "object") among.forEach((f) => { if (!(f in it.fixed)) return; const v = Math.round(Number(it.fixed[f]) * 100) / 100; if (v >= 0 && v < 1e8) fixed[f] = v; });
  const fixedSum = Object.keys(fixed).reduce((s, f) => s + fixed[f], 0);
  if (fixedSum > amount + 0.01) return { error: "fixed-over" };
  if (!lines.length && among.length && among.every((f) => f in fixed) && Math.abs(fixedSum - amount) > 0.01) return { error: "amount-mismatch" };
  const p = {
    "項目": { title: rich(title) },
    "金額": { number: amount },
    "幣別": { select: { name: CURS.indexOf(it.cur) >= 0 ? it.cur : "日圓" } },
    "分類": { select: { name: LEDGER_CATS.indexOf(it.cat) >= 0 ? it.cat : "其他" } },
    "付款家庭": { select: { name: it.payer } },
    "分攤方式": { select: { name: method } },
    "分攤家庭": { multi_select: among.map((n) => ({ name: n })) },
    "自訂比例": { rich_text: rich(method === "自訂" ? formatRatio(ratio) : "") },
    "固定金額": { rich_text: rich(formatAmounts(fixed)) },
    "明細": { rich_text: chunks(formatLines(lines)).filter(Boolean).map((c) => ({ type: "text", text: { content: c } })) },
    "備註": { rich_text: rich(text(it.note, 200)) },
    "實付台幣": { number: (() => { const t = Math.round(Number(it.twd) * 100) / 100; return it.cur === "日圓" && t > 0 && t < 1e9 ? t : null; })() },
    "實付預估": { checkbox: it.cur === "日圓" && Number(it.twd) > 0 && !!it.twdEst },
    "會退稅": { checkbox: !!it.refund },
    "退稅手續費": { number: (() => { if (!it.refund || it.refundFee === null || it.refundFee === "" || it.refundFee === undefined) return null; const f = Math.round(Number(it.refundFee) * 100) / 100; return f >= 0 && f < 100 ? f : null; })() },
    /* 實際退回：跟這筆同幣別；勾了退回台幣就是台幣（要小於刷卡實付台幣） */
    "實際退回": { number: (() => { const g = Math.round(Number(it.refundGot) * 100) / 100, lim = refundTwd(it) ? Number(it.twd) : amount; return it.refund && g > 0 && g < lim ? g : null; })() },
    "退回台幣": { checkbox: !!it.refund && refundTwd(it) },
    "記帳人": { rich_text: rich(by) },
    "日期": /^\d{4}-\d{2}-\d{2}$/.test(String(it.date || "")) ? { date: { start: it.date } } : { date: null }
  };
  if (ID.test(String(it.shop || ""))) p["待購商品"] = { relation: [{ id: it.shop }] };
  p["付款帳戶"] = { relation: ID.test(String(it.acct || "")) ? [{ id: it.acct }] : [] };
  return { props: p };
}

async function mine(env, id) {
  if (!ID.test(String(id || ""))) return null;
  const page = await notion(env, "pages/" + id, "GET");
  return page.parent && bare(page.parent.database_id) === LEDGER_DB && !page.archived ? page : null;
}

export async function onRequestPost({ request, env }) {
  const { body: b, error } = await readWrite(request, env);
  if (error) return error;
  try {
    if (b.action === "delete") {
      if (!(await mine(env, b.id))) return json({ error: "not-found" }, 404);
      await notion(env, "pages/" + b.id, "PATCH", { archived: true });
      const ok = await trySync(env, b.id, "", "", null);
      return json(ok ? { ok: true, id: b.id } : { ok: true, id: b.id, warn: "split" });
    }
    if (b.action === "repay") {
      const x = b.repay || {}, names = await families(env), amount = Math.round(Number(x.amount) * 100) / 100;
      if (names.indexOf(x.from) < 0 || names.indexOf(x.to) < 0 || x.from === x.to || !(amount > 0) || amount > 1e9) return json({ error: "bad-repay" }, 400);
      const cur = CURS.indexOf(x.cur) >= 0 ? x.cur : "日圓", twd = cur === "日圓" && Number(x.twd) > 0 && Number(x.twd) < 1e9 ? Math.round(Number(x.twd) * 100) / 100 : 0, date = /^\d{4}-\d{2}-\d{2}$/.test(String(x.date || "")) ? x.date : null;
      const page = await notion(env, "pages", "POST", { parent: { database_id: REPAY_DB }, properties: {
        "項目": { title: rich(x.from + " → " + x.to) }, "從": { select: { name: x.from } }, "給": { select: { name: x.to } }, "金額": { number: amount },
        "幣別": { select: { name: cur } }, "日期": { date: date ? { start: date } : null }, "記帳人": { rich_text: rich(b.family) }, "備註": { rich_text: rich(text(x.note, 100)) },
        "實付台幣": { number: twd || null }, "匯率": { number: twd ? Math.round(twd / amount * 10000) / 10000 : null }
      } });
      return json({ repay: repayItem(rowOf(page)) });
    }
    if (b.action === "account-save" || b.action === "account-topup" || b.action === "account-untopup") return await accountAction(env, b);
    if (b.action === "payee-save") return await payeeSave(env, b);
    if (b.action === "rate") {
      const rate = Math.round(Number(b.rate) * 10000) / 10000;
      if (!(rate > 0 && rate < 10)) return json({ error: "bad-rate" }, 400);
      const row = await rateRow(env), props = { "名稱": { title: rich(RATE_KEY) }, "數值": { number: rate }, "記帳人": { rich_text: rich(b.family) } };
      if (row) await notion(env, "pages/" + row._id, "PATCH", { properties: props });
      else await notion(env, "pages", "POST", { parent: { database_id: SETTINGS_DB }, properties: props });
      return json({ rate });
    }
    if (b.action === "slip") return slipSave(env, b);
    if (b.action === "fee") {
      const fee = Math.round(Number(b.fee) * 100) / 100;
      if (!(fee >= 0 && fee < 100)) return json({ error: "bad-fee" }, 400);
      const row = await rateRow(env, FEE_KEY), props = { "名稱": { title: rich(FEE_KEY) }, "數值": { number: fee }, "記帳人": { rich_text: rich(b.family) } };
      if (row) await notion(env, "pages/" + row._id, "PATCH", { properties: props });
      else await notion(env, "pages", "POST", { parent: { database_id: SETTINGS_DB }, properties: props });
      return json({ fee });
    }
    if (b.action === "repay-delete") {
      if (!ID.test(String(b.id || ""))) return json({ error: "not-found" }, 404);
      const page = await notion(env, "pages/" + b.id, "GET");
      if (!page.parent || bare(page.parent.database_id) !== REPAY_DB || page.archived) return json({ error: "not-found" }, 404);
      await notion(env, "pages/" + b.id, "PATCH", { archived: true });
      return json({ ok: true, id: b.id });
    }
    if (b.action !== "add" && b.action !== "edit") return json({ error: "bad-action" }, 400);
    const it = b.item || {};
    const names = await families(env);
    const p = props(it, names, b.family);
    if (p.error) return json({ error: p.error }, 400);
    const amount = p.props["金額"].number;
    /* 會退稅：大家分的是退稅後的金額 net（網頁算好送來，要在 0 和金額之間） */
    const net = it.refund && Number(it.net) > 0 && Number(it.net) <= amount ? Math.round(Number(it.net) * 100) / 100 : amount;
    const owe = it.split ? cleanSplit(it.split, names, net) : null;
    if (it.split && !owe) return json({ error: "bad-split" }, 400);
    /* 存好之後：分攤表一起更新，回傳的那一筆帶 split（舊版網頁沒送 split 就不動分攤表） */
    const finish = async (page) => {
      const item = ledgerItem(rowOf(page));
      if (!owe) return json({ item });
      /* 日圓的帳有填刷卡實付：分攤表記換算後的台幣（付款家庭付了＝實付台幣，各家照比例），Notion 的台幣加總才會包含刷卡的錢 */
      const twd = p.props["實付台幣"].number, twdNet = twd ? Math.round(twd * net / amount * 100) / 100 : 0;
      const ok = await trySync(env, page.id, p.props["項目"].title[0].text.content, twd ? "台幣" : p.props["幣別"].select.name,
        twd ? splitWant(it.payer, twdNet, scaleTo(owe, net, twdNet)) : splitWant(it.payer, net, owe));
      item.split = owe;
      return json(ok ? { item } : { item, warn: "split" });
    };
    const page0 = b.action === "edit" ? await mine(env, b.id) : null;
    if (b.action === "edit" && !page0) return json({ error: "not-found" }, 404);
    const cols = {};
    try {
      for (const key in COLS) { cols[key] = await filesOf(env, it, key, page0); if (cols[key]) p.props[COLS[key]] = { files: cols[key].files }; }
    } catch (e) { if (e.user) return json({ error: e.message }, 400); throw e; }
    if (b.action === "edit") {
      let done;
      try { done = await notion(env, "pages/" + b.id, "PATCH", { properties: p.props }); }
      catch (e) {
        const keys = Object.keys(cols).filter((k) => cols[k] && cols[k].kept.length);
        if (!keys.length) throw e;
        console.warn("ledger_keep_files_retry", e.message);
        for (const k of keys) p.props[COLS[k]] = { files: (await reupload(env, cols[k].kept)).concat(cols[k].uploaded) };
        done = await notion(env, "pages/" + b.id, "PATCH", { properties: p.props });
      }
      return finish(done);
    }
    return finish(await notion(env, "pages", "POST", { parent: { database_id: LEDGER_DB }, properties: p.props }));
  } catch (e) {
    console.error("ledger_write_failed", b.action, e.message);
    return json({ error: "notion" }, 502);
  }
}
