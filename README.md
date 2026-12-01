# 名古屋・北陸 2027

目前版本：**v3.10**（2026-11-30）

靜態旅遊資訊統整頁：[開啟網站](https://gundamhina.github.io/nagoya-2027/)

## 結構

單頁站台。`index.html` 一個外框，十一個分頁用網址片段切換：總覽、旅伴、時間軸、交通、地圖、住宿資訊、行程、美食、行前、優惠券、緊急。

- `assets/trip-data.js`：內容來源。每天的行程、時間軸、門票、出發前確認、地點清單改在 Notion 維護，由 `tools/notion-sync.mjs` 定時寫成 `assets/notion-data.js`。
- `assets/render.js`：樣板。
- `assets/app.js`：互動層（Alpine 元件）。
- `assets/alpine.min.js`：Alpine.js 3，內嵌。
- `assets/style.css`：樣式。
- `assets/hero-art.svg`：首頁封面插畫。
- `assets/cover-2027-wide.webp`、`assets/route-2027.png`：v2 的膠彩封面與動線圖，v3 起頁面不再使用。

v2.5 之前的多頁網址與 `v2/` 網址都保留成轉址頁，對照表在 [AGENTS.md](AGENTS.md)。

## 同行安排

【春】悠旅 11 人（7 大 4 小）；【鄉】小聚 3 人（2 大 1 小）；【祈】相逢 1 人（1 大）。小聚 3/13 另外住宿，3/14 起同住金澤，3/17 回台。祈絜 3/16、3/17 行程與住宿未定，僅班機時間確定。金澤先以 14 人（9 大 5 小）安排；名古屋 3/17 悠旅 11 人，祈絜是否加入未定；3/18 起原安排為 12 人（8 大 4 小）。

網站不顯示費用與分攤資訊。未確認交通、住宿及航班編號不自行推測。不需建置工具；推送 `main` 後由 GitHub Actions 部署 Pages。
