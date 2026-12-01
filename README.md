# 名古屋・北陸 2027

目前版本：**v3.15**（2026-12-01）

靜態旅遊資訊統整頁：[開啟網站](https://nagoya-2027-6op.pages.dev/)（舊網址 gundamhina.github.io/nagoya-2027 會自動轉過來）

## 結構

單頁站台。`index.html` 一個外框，十一個分頁用網址片段切換：總覽、旅伴、時間軸、交通、地圖、住宿資訊、行程、美食、行前、購物、緊急。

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

網站不顯示費用與分攤資訊。未確認交通、住宿及航班編號不自行推測。不需建置工具；推送 `main` 後由 Cloudflare Pages 自動部署；GitHub Pages 只剩轉址頁（`tools/gh-pages-redirect/`），舊網址連同 #分頁 轉到新網址。

## 後端（Cloudflare Pages Functions）

`functions/api/shopping.js`（待購清單：讀、我要買、推薦）和 `functions/api/places.js`（地點：讀、新增）把網站上的寫入存回 Notion。網站本身沒有金鑰，金鑰只在 Cloudflare。

第一次設定（帳號與金鑰都由本人操作）：

1. **Cloudflare Pages**：Cloudflare 後台 → Workers & Pages → Create → Pages → Connect to Git，選 `gundamhina/nagoya-2027`。Framework preset 選 None，Build command 留空，Build output directory 填 `/`，按 Save and Deploy。
2. **Notion 寫入用的連線**：[Notion 連線設定](https://www.notion.so/profile/integrations) → New integration，名稱例如「旅帖網站寫入」，權限只勾 Read content、Update content、Insert content；Access 只選「網站同步用（公開內容）」那一頁。複製金鑰。
3. **環境變數**：Cloudflare 的 Pages 專案 → Settings → Variables and Secrets，新增兩個 Secret：`NOTION_TOKEN`（上一步的金鑰）、`FAMILY_PASS`（家庭密碼，在 LINE 群組告訴家人）。存好後到 Deployments 對最新一次按 Retry deployment，新的變數才會生效。
4. **確認**：打開 `https://<專案名稱>.pages.dev/api/shopping`，看到 `{"items":[...]}` 就是接上了。
