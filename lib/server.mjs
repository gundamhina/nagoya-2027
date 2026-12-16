/*
 * Cloudflare Pages Functions（functions/api/*.js）共用的小工具：回 JSON、呼叫 Notion、檢查家庭密碼、整理輸入。
 * 只在後端用，網站前端不會載入這個檔。
 */
import { NOTION_VERSION, rowOf } from "./shopping.mjs";
import { FAMILY_DB, familyNames } from "./private.mjs";

const HEAD = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
export function json(o, status) { return new Response(JSON.stringify(o), { status: status || 200, headers: HEAD }); }

/* 問太快被 Notion 擋（429，那一次沒有執行）就照它說的秒數等一下，再試一次；最多等 2 秒 */
export async function notion(env, path, method, body) {
  const ask = () => fetch("https://api.notion.com/v1/" + path, {
    method: method,
    headers: { Authorization: "Bearer " + env.NOTION_TOKEN, "Notion-Version": NOTION_VERSION, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined
  });
  let r = await ask();
  if (r.status === 429) {
    await new Promise((ok) => setTimeout(ok, Math.min(+r.headers.get("retry-after") || 1, 2) * 1000));
    r = await ask();
  }
  if (!r.ok) throw new Error("Notion " + r.status);
  return r.json();
}
/* 一張表的全部資料列（一頁 100 筆，自動翻頁） */
export async function queryAll(env, db, rowOf) {
  const rows = [];
  let cursor;
  do {
    const j = await notion(env, "databases/" + db + "/query", "POST", { page_size: 100, start_cursor: cursor });
    j.results.forEach((p) => rows.push(rowOf(p)));
    cursor = j.has_more ? j.next_cursor : undefined;
  } while (cursor);
  return rows;
}

/* 上傳一個檔案到 Notion（單次上傳，20MB 以內），回傳 file_upload 的 id，放進檔案欄位時用 */
export async function uploadFile(env, name, type, bytes) {
  const up = await notion(env, "file_uploads", "POST", { filename: name, content_type: type });
  const form = new FormData();
  form.append("file", new Blob([bytes], { type }), name);
  const r = await fetch("https://api.notion.com/v1/file_uploads/" + up.id + "/send", {
    method: "POST", headers: { Authorization: "Bearer " + env.NOTION_TOKEN, "Notion-Version": NOTION_VERSION }, body: form
  });
  if (!r.ok) throw new Error("Notion upload " + r.status);
  return up.id;
}

/* 一頁底下的全部區塊（自動翻頁） */
export async function blocksOf(env, page) {
  const out = [];
  let cursor;
  do {
    const j = await notion(env, "blocks/" + page + "/children?page_size=100" + (cursor ? "&start_cursor=" + cursor : ""), "GET");
    out.push(...j.results);
    cursor = j.has_more ? j.next_cursor : undefined;
  } while (cursor);
  return out;
}

/* 家庭名字（Notion「旅伴」表），在這台 Cloudflare 機器上記 60 秒 */
let fams = null;
export async function families(env) {
  if (fams && Date.now() - fams.at < 60000) return fams.list;
  const list = familyNames(await queryAll(env, FAMILY_DB, rowOf));
  fams = { list, at: Date.now() };
  return list;
}

/* Notion 的 id 有沒有連字號都算同一個 */
export function bare(id) { return String(id || "").replace(/-/g, "").toLowerCase(); }
export function text(s, max) { return String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max); }
export function link(s) { const t = text(s, 500); return /^https?:\/\//i.test(t) ? t : ""; }
export function rich(s) { return s ? [{ type: "text", text: { content: s } }] : []; }

/* 寫入前的共同檢查：後端設定好了、JSON 讀得懂、密碼對、家庭在名單裡。回傳 { body } 或 { error: Response } */
export async function readWrite(request, env) {
  if (!env.NOTION_TOKEN || !env.FAMILY_PASS) return { error: json({ error: "not-configured" }, 503) };
  let b;
  try { b = await request.json(); } catch (e) { console.warn("bad_json", e.message); return { error: json({ error: "bad-request" }, 400) }; }
  if (!b || b.pass !== env.FAMILY_PASS) return { error: json({ error: "wrong-pass" }, 401) };
  let names;
  try { names = await families(env); } catch (e) { console.error("families_failed", e.message); return { error: json({ error: "notion" }, 502) }; }
  if (names.indexOf(b.family) < 0) return { error: json({ error: "bad-family" }, 400) };
  return { body: b };
}
