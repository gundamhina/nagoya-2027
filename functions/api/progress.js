/*
 * 每一家的打包清單和小孩集章（Notion「家庭進度」表，一家一列），同一家的手機會同步。
 *
 *   GET  /api/progress?family=家庭名字                        回傳 { packing: [...], stamps: [...] }
 *   POST /api/progress  { pass, family, kind, key, on }       kind 是 "packing"（key 是打包項目）或 "stamps"（key 是日期）
 *   POST /api/progress  { pass, family, kind: "packing", reset: true }   打包清單全部清掉
 *
 * 那一家還沒有列就新增一列。打包存在「打包」欄，一行一項；集章存在「集章」多選欄。
 */
import { IDS } from "../../lib/notion-ids.mjs";
import { rowOf, isDate } from "../../lib/shopping.mjs";
import { json, notion, text, rich, readWrite, families } from "../../lib/server.mjs";

const PROGRESS_DB = IDS.progress;   // 網站資料／家庭進度

async function rowFor(env, family) {
  const j = await notion(env, "databases/" + PROGRESS_DB + "/query", "POST", { filter: { property: "家庭", title: { equals: family } }, page_size: 1 });
  return j.results[0] || null;
}
function stateOf(page) {
  const r = page ? rowOf(page) : {};
  return { packing: String(r["打包"] || "").split("\n").filter(Boolean), stamps: r["集章"] || [] };
}

export async function onRequestGet({ request, env }) {
  if (!env.NOTION_TOKEN) return json({ error: "not-configured" }, 503);
  const family = new URL(request.url).searchParams.get("family") || "";
  try {
    if ((await families(env)).indexOf(family) < 0) return json({ error: "bad-family" }, 400);
    return json(stateOf(await rowFor(env, family)));
  } catch (e) { console.error("progress_read_failed", e.message); return json({ error: "notion" }, 502); }
}

export async function onRequestPost({ request, env }) {
  const { body: b, error } = await readWrite(request, env);
  if (error) return error;
  if (b.kind !== "packing" && b.kind !== "stamps") return json({ error: "bad-kind" }, 400);
  const key = text(b.key, 200);
  if (!b.reset && !key) return json({ error: "no-key" }, 400);
  if (b.kind === "stamps" && !b.reset && !isDate(key)) return json({ error: "bad-date" }, 400);
  try {
    const page = await rowFor(env, b.family), now = stateOf(page);
    const list = b.reset ? [] : (b.kind === "packing" ? now.packing : now.stamps).filter((k) => k !== key).concat(b.on ? [key] : []);
    const props = b.kind === "packing" ? { "打包": { rich_text: rich(list.join("\n").slice(0, 2000)) } } : { "集章": { multi_select: list.map((n) => ({ name: n })) } };
    const done = page
      ? await notion(env, "pages/" + page.id, "PATCH", { properties: props })
      : await notion(env, "pages", "POST", { parent: { database_id: PROGRESS_DB }, properties: { "家庭": { title: rich(b.family) }, ...props } });
    return json(stateOf(done));
  } catch (e) {
    console.error("progress_write_failed", b.kind, e.message);
    return json({ error: "notion" }, 502);
  }
}
