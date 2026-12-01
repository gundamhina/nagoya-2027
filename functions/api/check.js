/*
 * 家庭密碼核對（Cloudflare Pages Functions，網址 /api/check）。選家庭時網站先問這裡，密碼對才記在手機上。
 *
 *   GET  /api/check                     後端設定好了回 { ok: true }；沒設定回 503，網站就不問密碼
 *   POST /api/check  { pass, family }   密碼對、家庭在名單裡回 { ok: true }；密碼錯 401
 *
 * 環境變數同 /api/shopping（NOTION_TOKEN、FAMILY_PASS）。不讀也不寫 Notion。
 */
import { json, readWrite } from "../../lib/server.mjs";

export function onRequestGet({ env }) {
  return env.NOTION_TOKEN && env.FAMILY_PASS ? json({ ok: true }) : json({ error: "not-configured" }, 503);
}

export async function onRequestPost({ request, env }) {
  const { error } = await readWrite(request, env);
  return error || json({ ok: true });
}
