/*
 * 分帳的後端（網址 /api/ledger），讀寫 Notion「帳目」表。
 *
 *   GET  /api/ledger                                        回傳 { items: [...] }（形狀見 lib/ledger.mjs）
 *   POST /api/ledger  { action: "add",  pass, family, item }        新增一筆
 *   POST /api/ledger  { action: "edit", pass, family, id, item }    修改一筆（整筆換成 item 的內容）
 *   POST /api/ledger  { action: "delete", pass, family, id }        刪除一筆（移到 Notion 的垃圾桶，30 天內可以救回）
 *
 * item：title、amount（大於 0）、cur（日圓／台幣）、date（YYYY-MM-DD）、cat、payer、method、among（家庭名字陣列）、
 *       ratio（{ 家庭名字: 比例 }，自訂分攤或代購份數用）、note、shop（待購清單那一列的 id，選填）、
 *       photo（收據或照片，網頁縮好的 { type, data: base64 }，存進「收據」；修改時沒給就保留原本的）、
 *       lines（明細 [{ name, amount, who }]，who 是家庭名字或「大家分」；有明細時 among 是「大家分」那幾行由哪幾家分，可以空著）。
 * 家庭名字只接受 Notion「旅伴」表裡有的。修改、刪除之前先確認那一頁真的在「帳目」表裡。
 */
import { rowOf } from "../../lib/shopping.mjs";
import { LEDGER_DB, CURS, METHODS, LEDGER_CATS, SHARED, ledgerItem, ledgerItems, formatRatio, formatLines } from "../../lib/ledger.mjs";
import { chunks } from "../../lib/private.mjs";
import { json, notion, queryAll, bare, text, rich, readWrite, families, uploadFile } from "../../lib/server.mjs";

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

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
  const p = {
    "項目": { title: rich(title) },
    "金額": { number: amount },
    "幣別": { select: { name: CURS.indexOf(it.cur) >= 0 ? it.cur : "日圓" } },
    "分類": { select: { name: LEDGER_CATS.indexOf(it.cat) >= 0 ? it.cat : "其他" } },
    "付款家庭": { select: { name: it.payer } },
    "分攤方式": { select: { name: method } },
    "分攤家庭": { multi_select: among.map((n) => ({ name: n })) },
    "自訂比例": { rich_text: rich(method === "自訂" ? formatRatio(ratio) : "") },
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
    const p = props(b.item || {}, await families(env), b.family);
    if (p.error) return json({ error: p.error }, 400);
    const ph = (b.item || {}).photo;
    if (ph && ph.data) {
      if (PHOTO_TYPES.indexOf(ph.type) < 0) return json({ error: "bad-photo" }, 400);
      const bytes = Uint8Array.from(atob(String(ph.data)), (c) => c.charCodeAt(0));
      if (bytes.length > 5 * 1024 * 1024) return json({ error: "photo-too-big" }, 400);
      p.props["收據"] = { files: [{ type: "file_upload", file_upload: { id: await uploadFile(env, "receipt.jpg", ph.type, bytes) }, name: "receipt.jpg" }] };
    }
    if (b.action === "edit") {
      if (!(await mine(env, b.id))) return json({ error: "not-found" }, 404);
      const done = await notion(env, "pages/" + b.id, "PATCH", { properties: p.props });
      return json({ item: ledgerItem(rowOf(done)) });
    }
    const page = await notion(env, "pages", "POST", { parent: { database_id: LEDGER_DB }, properties: p.props });
    return json({ item: ledgerItem(rowOf(page)) });
  } catch (e) {
    console.error("ledger_write_failed", b.action, e.message);
    return json({ error: "notion" }, 502);
  }
}
