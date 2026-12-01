/*
 * 舊網址（GitHub Pages）用的 service worker：網站搬到 Cloudflare Pages 之後，
 * 把以前在舊網址裝的離線快取全部清掉、解除註冊，再重新載入已開著的頁面，讓它們走到轉址頁。
 * 手機在打開舊網址時會檢查 sw.js 有沒有變，看到這份就會換上它。
 */
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys()
    .then(function (keys) { return Promise.all(keys.map(function (k) { return caches.delete(k); })); })
    .then(function () { return self.registration.unregister(); })
    .then(function () { return self.clients.matchAll({ type: "window" }); })
    .then(function (list) { list.forEach(function (c) { c.navigate(c.url); }); }));
});
