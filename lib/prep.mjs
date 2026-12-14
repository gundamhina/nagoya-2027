/*
 * Notion「行前清單」表 → 網站的清單項目。lib/notion-data.mjs（即時的 notion-data.js）和 functions/api/prep.js 共用。
 *
 * 一列一項。分類決定出現在哪一段：出發前確認（行程頁）、手續、行李（行前頁）。
 * 全團一起的項目看「已完成」一個勾；其他每一家各自完成，記在「已完成的家庭」。
 * 「不需要的家庭」是標了「我們家不需要」的家庭，那一家的進度不算這一項。
 */
import { IDS } from "./notion-ids.mjs";

export const PREP_DB = IDS.prep;
export const KINDS = ["出發前確認", "手續", "行李"];

function esc(s) { return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

/* id 是 Notion 頁面 id；text、group 是跳脫過的 HTML；see 是「看哪裡」（分頁代號，可以接 #段落 id），只收英數、連字號、#；
   doneBy、skipBy 是家庭名字的陣列；by 是誰加的（網站上只有那一家能刪） */
export function prepItem(r) {
  const see = String(r["看哪裡"] || "").trim();
  return {
    id: r._id || "", kind: r["分類"], group: esc(r["小分類"]), text: esc(r["項目"]).replace(/\n/g, "<br>"),
    order: typeof r["順序"] === "number" ? r["順序"] : 999, team: !!r["全團一起"], done: !!r["已完成"],
    doneBy: r["已完成的家庭"] || [], skipBy: r["不需要的家庭"] || [], by: r["誰加的"] || "",
    see: /^[a-z]+(#[\w-]+)?$/i.test(see) ? see : ""
  };
}
export function prepItems(rows) {
  return rows.filter((r) => r["項目"] && KINDS.indexOf(r["分類"]) >= 0).map(prepItem).sort((a, b) => a.order - b.order);
}
