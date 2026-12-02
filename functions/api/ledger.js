/*
 * 分帳的後端（網址 /api/ledger），讀寫 Notion「帳目」表。
 *
 *   GET  /api/ledger                                        回傳 { items: [...] }（形狀見 lib/ledger.mjs）
 *   POST /api/ledger  { action: "add",  pass, family, item }        新增一筆
 *   POST /api/ledger  { action: "edit", pass, family, id, item }    修改一筆（整筆換成 item 的內容）
 *   POST /api/ledger  { action: "delete", pass, family, id }        刪除一筆（移到 Notion 的垃圾桶，30 天內可以救回）
 *
 * item：title、amount（大於 0）、cur（日圓／台幣）、date（YYYY-MM-DD）、cat、payer、method、among（家庭名字陣列）、
 *       ratio（{ 家庭名字: 比例 }，舊的自訂分攤用）、fixed（{ 家庭名字: 金額 }，手動改過金額的家庭）、note、shop（待購清單那一列的 id，選填）、
 *       receipts、photos（新加的收據、商品照片，網頁縮好的 [{ type, data: base64 }]，各存進「收據」「商品照片」，每欄最多 6 張）、
 *       keep（修改時：{ receipts: [第幾張…], photos: [第幾張…] } 原本的照片留哪幾張；沒給 keep 就全部留著）、
 *       lines（明細 [{ name, amount, who }]，who 是家庭名字或「大家分」；有明細時 among 是「大家分」那幾行由哪幾家分，可以空著）。
 * 家庭名字只接受 Notion「旅伴」表裡有的。修改、刪除之前先確認那一頁真的在「帳目」表裡。
 */
import { rowOf } from "../../lib/shopping.mjs";
import { LEDGER_DB, CURS, METHODS, LEDGER_CATS, SHARED, ledgerItem, ledgerItems, formatRatio, formatLines, formatAmounts } from "../../lib/ledger.mjs";
import { chunks } from "../../lib/private.mjs";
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
  try { return json({ items: ledgerItems(await queryAll(env, LEDGER_DB, rowOf)) }); }
  catch (e) { console.error("ledger_list_failed", e.message); return json({ error: "notion" }, 502); }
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
    name: text(String(l && l.name || "").replace(/[｜|]/g, " "), 60) || "—", amount: Math.round(Number(l && l.amount) * 100) / 100, who: String(l && l.who || "")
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
    "記帳人": { rich_text: rich(by) },
    "日期": /^\d{4}-\d{2}-\d{2}$/.test(String(it.date || "")) ? { date: { start: it.date } } : { date: null }
  };
  if (ID.test(String(it.shop || ""))) p["待購商品"] = { relation: [{ id: it.shop }] };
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
      return json({ ok: true, id: b.id });
    }
    if (b.action !== "add" && b.action !== "edit") return json({ error: "bad-action" }, 400);
    const it = b.item || {};
    const p = props(it, await families(env), b.family);
    if (p.error) return json({ error: p.error }, 400);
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
      return json({ item: ledgerItem(rowOf(done)) });
    }
    const page = await notion(env, "pages", "POST", { parent: { database_id: LEDGER_DB }, properties: p.props });
    return json({ item: ledgerItem(rowOf(page)) });
  } catch (e) {
    console.error("ledger_write_failed", b.action, e.message);
    return json({ error: "notion" }, 502);
  }
}
