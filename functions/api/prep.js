/*
 * 行前清單（Notion「行前清單」表）：出發前確認、出發手續、打包清單三段共用。
 *
 *   GET  /api/prep                                                      回傳 { items: [...] }（形狀見 lib/prep.mjs）
 *   POST /api/prep  { action: "done", pass, family, id, on }            打勾或取消：全團一起的改「已完成」，其他的改「已完成的家庭」裡的自己家
 *   POST /api/prep  { action: "skip", pass, family, id, on }            標或取消「我們家不需要」（「不需要的家庭」裡的自己家）
 *   POST /api/prep  { action: "add",  pass, family, kind, text, group, team }   新增一項，排在那一段最後；team 是全團一起（只有出發前確認可以選）
 *   POST /api/prep  { action: "delete", pass, family, id }              刪除自己家加的項目（移到 Notion 的垃圾桶，30 天內可以救回）
 *   POST /api/prep  { action: "reset", pass, family, kind }             把自己家在那一段的勾全部拿掉（打包清單的「全部清除」）
 * 寫入後都回傳整份 { items }，網站直接用它重畫。
 *
 * 只改這張表：改之前先確認那一頁的上層是這張表。
 */
import { PREP_DB, KINDS, prepItems } from "../../lib/prep.mjs";
import { rowOf } from "../../lib/shopping.mjs";
import { json, notion, queryAll, bare, text, rich, readWrite } from "../../lib/server.mjs";

async function all(env) { return prepItems(await queryAll(env, PREP_DB, rowOf)); }
async function pageOf(env, id) {
  if (!/^[0-9a-f-]{32,36}$/i.test(String(id || ""))) return null;
  const page = await notion(env, "pages/" + id, "GET");
  return page.parent && bare(page.parent.database_id) === PREP_DB && !page.archived ? page : null;
}
/* 多選欄加上或拿掉一家 */
function toggled(list, fam, on) { return on ? (list.indexOf(fam) >= 0 ? list : list.concat(fam)) : list.filter((f) => f !== fam); }
function ms(list) { return { multi_select: list.map((n) => ({ name: n })) }; }

export async function onRequestGet({ env }) {
  if (!env.NOTION_TOKEN) return json({ error: "not-configured" }, 503);
  try { return json({ items: await all(env) }); }
  catch (e) { console.error("prep_list_failed", e.message); return json({ error: "notion" }, 502); }
}

export async function onRequestPost({ request, env }) {
  const { body: b, error } = await readWrite(request, env);
  if (error) return error;
  const fam = b.family;
  try {
    if (b.action === "done" || b.action === "skip") {
      const page = await pageOf(env, b.id);
      if (!page) return json({ error: "not-found" }, 404);
      const r = rowOf(page), props = {};
      if (b.action === "done" && r["全團一起"]) props["已完成"] = { checkbox: !!b.on };
      else if (b.action === "done") props["已完成的家庭"] = ms(toggled(r["已完成的家庭"] || [], fam, !!b.on));
      else props["不需要的家庭"] = ms(toggled(r["不需要的家庭"] || [], fam, !!b.on));
      await notion(env, "pages/" + page.id, "PATCH", { properties: props });
      return json({ items: await all(env) });
    }
    if (b.action === "add") {
      const kind = KINDS.indexOf(b.kind) >= 0 ? b.kind : "", t = text(b.text, 300);
      if (!kind) return json({ error: "bad-kind" }, 400);
      if (!t) return json({ error: "no-text" }, 400);
      const items = await all(env), last = items.filter((x) => x.kind === kind).reduce((m, x) => Math.max(m, x.order < 999 ? x.order : 0), 0);
      await notion(env, "pages", "POST", { parent: { database_id: PREP_DB }, properties: {
        "項目": { title: rich(t) }, "分類": { select: { name: kind } }, "順序": { number: last + 1 },
        "小分類": { rich_text: rich(kind === "行李" ? text(b.group, 40) : "") },
        "全團一起": { checkbox: kind === "出發前確認" && !!b.team }, "誰加的": { rich_text: rich(fam) }
      } });
      return json({ items: await all(env) });
    }
    if (b.action === "delete") {
      const page = await pageOf(env, b.id);
      if (!page) return json({ error: "not-found" }, 404);
      if (rowOf(page)["誰加的"] !== fam) return json({ error: "not-yours" }, 403);
      await notion(env, "pages/" + page.id, "PATCH", { archived: true });
      return json({ items: await all(env) });
    }
    if (b.action === "reset") {
      if (KINDS.indexOf(b.kind) < 0) return json({ error: "bad-kind" }, 400);
      /* 一項一項改（Notion 一次只能改一頁）；只改真的有勾自己家的，打包清單大約三十項以內 */
      const mine = (await queryAll(env, PREP_DB, rowOf)).filter((r) => r["分類"] === b.kind && (r["已完成的家庭"] || []).indexOf(fam) >= 0);
      for (const r of mine) await notion(env, "pages/" + r._id, "PATCH", { properties: { "已完成的家庭": ms(toggled(r["已完成的家庭"], fam, false)) } });
      return json({ items: await all(env) });
    }
    return json({ error: "bad-action" }, 400);
  } catch (e) {
    console.error("prep_write_failed", b.action, e.message);
    return json({ error: "notion" }, 502);
  }
}
