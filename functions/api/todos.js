/*
 * 出發前一起確認：勾或取消 Notion「出發前確認」表的「已完成」，全團共用。
 *
 *   POST /api/todos  { pass, family, id, on }   回傳 { id, done }
 *
 * 只改那張表的「已完成」：改之前先確認那一頁的上層是這張表。
 */
import { DB } from "../../lib/notion-data.mjs";
import { json, notion, bare, readWrite } from "../../lib/server.mjs";

export async function onRequestPost({ request, env }) {
  const { body: b, error } = await readWrite(request, env);
  if (error) return error;
  if (!/^[0-9a-f-]{32,36}$/i.test(String(b.id || ""))) return json({ error: "bad-id" }, 400);
  try {
    const page = await notion(env, "pages/" + b.id, "GET");
    if (!page.parent || bare(page.parent.database_id) !== DB.todos || page.archived) return json({ error: "not-found" }, 404);
    const done = await notion(env, "pages/" + b.id, "PATCH", { properties: { "已完成": { checkbox: !!b.on } } });
    return json({ id: done.id, done: !!(done.properties["已完成"] || {}).checkbox });
  } catch (e) {
    console.error("todo_write_failed", e.message);
    return json({ error: "notion" }, 502);
  }
}
