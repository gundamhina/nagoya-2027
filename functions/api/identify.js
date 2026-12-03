/*
 * 待購清單的自動辨識：網頁把縮好的商品照片傳上來，用 Cloudflare Workers AI 的看圖模型猜品名、日文名、分類。
 *
 *   POST /api/identify  { pass, family, photo: { type, data: base64 }, cats: [...] }
 *   → { name, ja, cat }（猜不出來的欄位是空字串）
 *   POST /api/identify  { kind: "receipt", pass, family, photo, cats: [...] }   讀收據、發票（分帳記一筆用）
 *   POST /api/identify  { kind: "kind", pass, family, photo }   首頁「掃描」先分類：{ type: "receipt" | "refund" | "other" }
 *   POST /api/identify  { kind: "refund", pass, family, photo }   讀機場退稅機印的退稅明細（每一行：購買日、店名或業者、退回金額），用來批次填「實際退回」
 *   → { title, amount, cur, date, cat }
 *
 * 要在 Cloudflare Pages 專案加 Workers AI 綁定，變數名稱 AI（Settings → Bindings → Add → Workers AI），加完重新部署；
 * 沒有綁定時回 503，網頁就不顯示辨識結果。
 * 先用 Llama 4 Scout（訊息裡放圖片）；不行再用 Llama 3.2 Vision（第一次要先送 "agree" 同意 Meta 的授權）。
 * 用量算在 Workers AI 的免費額度（每天 10,000 Neurons）裡。
 */
import { json, text, readWrite } from "../../lib/server.mjs";
import { isJan } from "../../lib/ledger.mjs";

const SCOUT = "@cf/meta/llama-4-scout-17b-16e-instruct", VISION = "@cf/meta/llama-3.2-11b-vision-instruct";
const TYPES = ["image/jpeg", "image/png", "image/webp"];

function prompt(cats) {
  return "這是在日本店裡拍的一樣商品。請看包裝，只回答一段 JSON，不要其他文字：" +
    '{"name":"台灣常用的繁體中文商品名稱，短一點","ja":"包裝上印的日文商品名稱（照抄，看不清楚就空字串）","cat":"分類"}。' +
    "分類從這些選一個最接近的：" + cats.join("、") + "。看不出是什麼商品就全部填空字串。";
}
function receiptPrompt(cats) {
  return "這是一張收據或發票的照片（多半在日本，也可能在台灣）。請只回答一段 JSON，不要其他文字：" +
    '{"title":"店名，用台灣常用的繁體中文或照抄店名","amount":總金額的數字（含稅的合計，沒有逗號）,"cur":"日圓或台幣","date":"YYYY-MM-DD","cat":"分類","pay":"付款方式，照收據上印的抄（例如 現金、クレジット、VISA、JCB、PayPay、交通系IC、Suica），不要抄卡號或任何數字，看不到就空字串","last4":"收據上印的卡號（信用卡或 IC 卡，例如 ************1234、JE****1234）最後 4 碼，沒印就空字串","taxFree":收據上有「免税」「TAX FREE」「Tax-Free」或退稅業者名稱（Global Blue、JTC、Planet、J&J…）填 true，沒有填 false,"taxIn":商品價格含稅填 true（印「税込」「内税」「内消費税」），不含稅填 false（印「税抜」「外税」「本体価格」，合計前另外加一行消費税），看不出來填 true,' +
    '"items":[{"ja":"商品名稱，照收據上印的原文抄；前面的商品編號、後面的「軽」「※」這類稅率記號不要抄","zh":"中文名稱（規則見下面）","price":這樣商品最後實際的金額,"jan":"商品名稱下面印的 JAN 條碼數字（13 碼或 8 碼，例如 4902750650060），沒有就空字串","rate":稅率數字，品名旁有「軽」「※」「*」這類輕減稅率記號或收據說是 8% 對象的填 8，其他填 10}]}。items 照收據上的順序，最多 60 行，不要放小計、合計、稅、找零、點數。' +
    "price 要用那樣商品最右邊的小計（單價×數量、扣掉折扣或免稅之後），不要用「本体」「単価」「@」後面的單價，也不要用「値引」「免税額」那幾行的數字；一樣商品只算一行。" +
    "照片可能只拍到收據的一段（沒有店名或合計），那就只讀拍到的商品，其他欄位填空字串、金額 0。" +
    "zh 不要逐字翻譯、不要音譯：先判斷那是什麼東西（看店名和品名猜是甜點、麵包、飲料、藥妝、衣服…），寫台灣人一看就懂的常見叫法，6 個字以內。" +
    "例如：スイートポテト→地瓜燒、ティグレ→巧克力費南雪、どら焼き→銅鑼燒、カフェラテ→拿鐵、ロキソニン→止痛藥。" +
    "只認得出種類就寫種類（例如「甜點」「麵包」「零食」），完全猜不出來就空字串，不要硬翻。" +
    "分類從這些選一個：" + cats.join("、") + "。看不清楚的欄位填空字串，金額看不清楚填 0。不是收據就全部填空字串、金額 0。";
}
function refundPrompt() {
  return "這是日本機場退稅機（Self Tax Refund）印的退稅明細。請只回答一段 JSON，不要其他文字：" +
    '{"lines":[{"date":"這一行的購買日 YYYY-MM-DD","shop":"這一行印的店名或公司名，照抄；沒印店名就抄退稅業者名稱（例如 J&J）","amount":這一行退回的金額數字}],"total":"Total" 的數字,"paid":"Refund Amount"（實際拿到的）數字}。' +
    "lines 照單子上的順序，一筆購買一行；TxID、護照號碼、機器編號都不要抄。看不清楚的金額填 0。不是退稅明細就回答 {\"lines\":[]}。";
}
/* 收據一行的品名：原文（中文翻譯），方便對照收據；翻不出來或跟原文一樣就只放原文。舊格式只給 name 也收 */
function lineName(x) {
  /* 模型有時還是會把商品編號、稅率記號抄進來：拿掉開頭的數字、「8%」「☆」「($)」，結尾的「軽」「※」「*」 */
  const ja = text(x.ja || x.name, 60).replace(/^[\d０-９]{3,}\s*/, "").replace(/^(?:[☆★・\s]|[(（]\$[)）]|(?:8|10)[%％])+/, "").replace(/[\s　]*[軽※*＊]+$/, "").trim().slice(0, 40), zh = text(x.zh, 20);
  return text(ja && zh && zh !== ja ? ja + "（" + zh + "）" : ja || zh, 60);
}
function reply(r) { return r && typeof r.response === "string" ? r.response : JSON.stringify((r && r.response) || ""); }

async function ask(env, p, b64, bytes, tokens) {
  try {
    return reply(await env.AI.run(SCOUT, {
      messages: [{ role: "user", content: [{ type: "text", text: p }, { type: "image_url", image_url: { url: "data:image/jpeg;base64," + b64 } }] }],
      max_tokens: tokens
    }));
  } catch (e) { console.warn("identify_scout_failed", e.message); }
  const run = () => env.AI.run(VISION, { prompt: p, image: [...bytes], max_tokens: tokens });
  try { return reply(await run()); } catch (e) {
    if (!/agree/i.test(e.message)) throw e;
    await env.AI.run(VISION, { prompt: "agree" });
    return reply(await run());
  }
}

export async function onRequestPost({ request, env }) {
  const { body: b, error } = await readWrite(request, env);
  if (error) return error;
  if (!env.AI) return json({ error: "no-ai" }, 503);
  const ph = b.photo || {};
  if (TYPES.indexOf(ph.type) < 0 || !ph.data) return json({ error: "bad-photo" }, 400);
  const bytes = Uint8Array.from(atob(String(ph.data)), (c) => c.charCodeAt(0));
  if (bytes.length > 5 * 1024 * 1024) return json({ error: "photo-too-big" }, 400);
  const cats = (Array.isArray(b.cats) ? b.cats : []).map((c) => text(c, 20)).filter(Boolean).slice(0, 30);
  try {
    if (b.kind === "kind") {
      const out = await ask(env, "這張照片是哪一種？只回答一段 JSON：{\"type\":\"receipt\"} 店家的收據、發票；{\"type\":\"refund\"} 機場退稅機印的退稅明細（有 Tax Refund、RefundID、Refund Amount、Tax Refund Operator 這類字）；{\"type\":\"other\"} 都不是。", String(ph.data), bytes, 60);
      const t = (out.match(/receipt|refund|other/) || ["other"])[0];
      return json({ type: t });
    }
    if (b.kind === "refund") {
      const out = await ask(env, refundPrompt(), String(ph.data), bytes, 1500);
      const m = out.match(/\{[\s\S]*\}/), j = m ? JSON.parse(m[0]) : {};
      const num = (v) => { const n = Number(String(v == null ? "" : v).replace(/[^\d.]/g, "")); return n > 0 ? n : 0; };
      const lines = (Array.isArray(j.lines) ? j.lines : []).slice(0, 40).map((x) => ({
        date: /^\d{4}-\d{2}-\d{2}$/.test(String(x && x.date || "")) ? String(x.date) : "", shop: text(x && x.shop, 40), amount: num(x && x.amount)
      })).filter((x) => x.amount > 0);
      return json({ lines, total: num(j.total), paid: num(j.paid) });
    }
    const receipt = b.kind === "receipt";
    const out = await ask(env, (receipt ? receiptPrompt : prompt)(cats.length ? cats : ["其他"]), String(ph.data), bytes, receipt ? 3000 : 900);   /* 長收據幾十行，回答比較長 */
    const m = out.match(/\{[\s\S]*\}/);
    const j = m ? JSON.parse(m[0]) : {};
    if (receipt) {
      const amount = Number(String(j.amount || "").replace(/[^\d.]/g, ""));
      const cat = text(j.cat, 20), date = String(j.date || "");
      const items = (Array.isArray(j.items) ? j.items : []).slice(0, 60).map((x) => ({ name: lineName(x || {}), price: Number(String(x && x.price || "").replace(/[^\d.]/g, "")), jan: (() => { const j = String(x && x.jan || "").replace(/\D/g, ""); return isJan(j) ? j : ""; })() }))
        .map((x, i) => ({ ...x, rate: Number(j.items[i] && j.items[i].rate) === 8 ? 8 : 10 }))
        .filter((x) => x.name && x.price > 0);
      return json({ title: text(j.title, 60), amount: amount > 0 ? amount : 0, cur: j.cur === "台幣" ? "台幣" : j.cur === "日圓" ? "日圓" : "",
        date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : "", cat: cats.indexOf(cat) >= 0 ? cat : "", items, taxIn: j.taxIn !== false && j.taxIn !== "false", taxFree: j.taxFree === true || j.taxFree === "true",   /* false＝收據商品價是未稅價 */
        last4: (() => { const d = String(j.last4 || "").replace(/\D/g, ""); return d.length >= 4 ? d.slice(-4) : ""; })(),   /* 只回傳最後 4 碼 */
        pay: text(String(j.pay || "").replace(/[\d*＊#×xX-]{3,}/g, "").replace(/\d/g, ""), 20) });   /* 付款方式：數字一律拿掉，不留卡號 */
    }
    const cat = text(j.cat, 20);
    return json({ name: text(j.name, 60), ja: text(j.ja, 80), cat: cats.indexOf(cat) >= 0 ? cat : "" });
  } catch (e) {
    console.error("identify_failed", e.message);
    return json({ error: "ai" }, 502);
  }
}
