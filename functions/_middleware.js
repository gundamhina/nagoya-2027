/*
 * 登入檢查（Cloudflare Pages Functions 的 middleware，每個網址都先經過這裡）。
 *
 * 訪客（沒登入）：網頁、樣式、程式、trip-data.js 這些公開的照常給；
 *   家人才看得到的資料（assets/trip-private.js、assets/notion-data.js）和 /api/ 回 401。
 * 登入：POST /api/login { pass }，密碼是家庭密碼 FAMILY_PASS。對了發一個 HttpOnly cookie，30 天有效，打開網頁時自動延長。
 * 登出：POST /api/logout，清掉 cookie（網頁那邊另外清掉手機上記的密碼和離線快取）。
 *
 * cookie 的值是用 FAMILY_PASS 算出來的簽章，不是密碼本身；換家庭密碼，所有人都要重新登入。
 * /api/seed 是一次性搬家用，自己檢查內容，不用登入。
 */
const COOKIE = "n27auth", AGE = 60 * 60 * 24 * 30;
const LOCKED = /^\/(assets\/trip-private\.js|assets\/notion-data\.js|api\/.*)$/;
const OPEN_API = /^\/api\/(login|logout|seed)$/;

async function sign(pass) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(pass), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, enc.encode("nagoya2027-login-v1"));
  return [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function cookieOf(request) {
  const m = (request.headers.get("cookie") || "").match(new RegExp("(?:^|;\\s*)" + COOKIE + "=([0-9a-f]+)"));
  return m ? m[1] : "";
}
function setCookie(value, age) {
  return COOKIE + "=" + value + "; Path=/; Max-Age=" + age + "; HttpOnly; Secure; SameSite=Lax";
}
function json(o, status, extra) {
  return new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...(extra || {}) } });
}

export async function onRequest({ request, env, next }) {
  const url = new URL(request.url), path = url.pathname;
  if (OPEN_API.test(path) && path !== "/api/login" && path !== "/api/logout") return next();
  if (path === "/api/logout" && request.method === "POST") return json({ ok: true }, 200, { "set-cookie": setCookie("", 0) });
  if (!env.FAMILY_PASS) return LOCKED.test(path) ? json({ error: "not-configured" }, 503) : next();
  const good = await sign(env.FAMILY_PASS);

  if (path === "/api/login" && request.method === "POST") {
    let pass = "";
    try { pass = String((await request.json()).pass || ""); } catch (e) { return json({ error: "bad-request" }, 400); }
    if ((await sign(pass)) !== good) {
      await new Promise((ok) => setTimeout(ok, 1000));   // 猜密碼慢一點
      return json({ error: "wrong-pass" }, 401);
    }
    return json({ ok: true }, 200, { "set-cookie": setCookie(good, AGE) });
  }

  const ok = cookieOf(request) === good;
  if (LOCKED.test(path) && !ok) return json({ error: "login" }, 401);
  const res = await next();
  /* 已登入的人打開網頁時延長 30 天 */
  if (!ok || request.method !== "GET" || !(/\/$|\.html$/.test(path))) return res;
  const out = new Response(res.body, res);
  out.headers.append("set-cookie", setCookie(good, AGE));
  return out;
}
