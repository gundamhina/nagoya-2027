# 協作規範

這個 repo 是一份給 15 位旅伴看的靜態行程頁，多人與多個 AI 工具會同時改動。動手前先讀完這份。

## 零、先在本地跑，沒說發不要推

任何改動先在本地做完、開起來看過，再回報。**沒有拿到明確的「發」「上版」「push」，不 commit、不 tag、不 push。**「本地測完就發」這種預告不算授權，要等到那一句真的出現。

**推之前一定先拉。**這個 repo 不只一個地方在推。開始改之前先 `git pull --rebase`；拿到「發」之後、決定版號和打 tag 之前再拉一次。遠端已經用掉的版號不能重用，接在遠端最新號之後升次版號。遇到衝突只合併，不改別人的內容，不 force push。

本地伺服器在 repo 根目錄開：

```
python tools/serve.py
```

開 `http://localhost:8777/index.html`。伺服器用 `python tools/serve.py`（同 `http.server`，多送 `Cache-Control: no-store`），改檔案後重整就是新的。用 `python -m http.server` 也行，但手機瀏覽器會把 `assets/` 下同一個 `?vX.Y` 的檔案快取起來，改了 app.js、style.css 重整仍是舊的，看起來像沒修好；網址加 `?r=1` 只繞過 index.html，繞不過 assets。

`sw.js` 在 localhost 不會啟用，免得改了檔案還看到快取裡的舊版；要測離線就在網址加 `?sw=1`。網址加 `?today=2027-03-15` 可以模擬旅途中的某一天，看首頁的今天卡（模擬時把現在當作中午 12 點，`&now=08:00` 可以改時間）。也可以連點頁尾版號五下打開測試面板，用選的。加 `?wx=rain`、`?wx=snow` 或 `?wx=cloud` 可以模擬封面插畫的下雨、下雪、陰天。加 `?install=ios`、`android`、`line` 或 `inapp`（Facebook）可以在桌機看手機上的「加到桌面」提示卡；它每次打開都出現，按過「之後別再出現」就不再出現，記在 localStorage 的 `nagoya2027.install`（清掉就會再出現）。選家庭記在 localStorage 的 `nagoya2027.family`（`people.families` 的 `id`，或 `all`）；清掉這個鍵再重新整理，就會再跳出選擇畫面。

手機連不到 localhost。需要手機實測的改動，先講清楚這個限制，問維護者要不要先發一版上去測，等他答應再推。不要替他決定。

改版時建議附上檢查結果：主控台有沒有錯誤、桌機與手機各切幾頁、頁首壓縮與展開、時間軸表格能不能自己捲。

## 一、每次改版必做五件事

1. **先拉最新版**　`git pull --rebase`。這個 repo 有多方同時推送，直接推很容易撞號或被拒。
2. **更新版本號**　以下必須一致（另外 `assets/trip-data.js` 開頭的 `ver` 也要改，載入 Leaflet 用）：`index.html` 頁首的 `.ver`、頁尾的 `.foot .v`，以及 `assets/style.css?vX.Y`、`assets/trip-data.js?vX.Y`、`assets/render.js?vX.Y`、`assets/app.js?vX.Y`、`assets/alpine.min.js?vX.Y` 的快取參數，共七處。漏掉快取參數，團員的瀏覽器會繼續用舊內容或舊樣式。
3. **更新 CHANGELOG.md**　最上方新增 `## vX.Y — YYYY-MM-DD`，條列這次改了什麼。
4. **更新 README.md**　開頭那行「目前版本」同步。
5. **打上 git tag**　`git tag -a vX.Y -m "簡述"`，推送時加 `--follow-tags`。

版號規則：平常只進位次版號；Notion 自動同步的 commit 不改版號。主版號只有使用者明講同意的大改版才進位（v3.0 是整站改成繪本風）。
次版號超過 9 就接著往下數（v2.9 → v2.10 → v2.11），**不要因此跳主版號**。
「行程內容整個重排」仍屬內容修正，不是大改版。
**發版前先確認 `git tag` 清單和遠端 CHANGELOG，該版號有沒有被別人用掉。**

**主版號只有人能決定。** 沒有拿到明確認可，不管改動多大都留在同一個主版號。版面重排、頁面拆併、檔案搬家、架構重整，全部算次版號。覺得這次夠格升主版號就先問，不要自己升。

## 二、內容原則

- 航班、票價、人數、分攤金額都是真實資料，**不要臆測或自行補值**。數字不確定就標「待確認」，不要填推估值而不註明。
- **內容只有一份：`assets/trip-data.js`。** 行程、人數、航班、住宿、提醒、氣溫、打包清單都在這裡。改內容只改這個檔案，**不要把文字直接寫進 HTML 或樣板**。
- **例外：每天的行程、時間軸、門票、出發前確認、地點清單改在 Notion 維護。** 在 Notion「2027 名古屋」底下的「網站同步用（公開內容）」那六張表改，不要改 `trip-data.js` 裡的同一塊。`tools/notion-sync.mjs` 每 10 分鐘（GitHub Actions `notion-sync.yml`）把它寫成 `assets/notion-data.js`，`render.js` 用它蓋掉 `trip-data.js` 的同一塊；`trip-data.js` 那份只在還沒同步過或載入失敗時當備用。那一頁是公開內容，不要放金額、訂位代號、護照姓名、電話。地圖（每天的 `map`）、集章、組別對照這些 Notion 沒有的欄位仍在 `trip-data.js`。「時間軸」表的「連結」欄（網址）會變成行程項的 `url`，今天卡和行程頁在那一項後面顯示 ↗；同步程式和 `render.js` 都只接受 http(s) 網址。
- 排版分兩層：`assets/render.js` 產生各分頁內容，`assets/style.css` 管樣式。不要在 HTML 內嵌 `<style>`。
- 互動用 Alpine.js（`assets/alpine.min.js`，內嵌在 repo，不走 CDN）。狀態只有兩個，都在 `body` 的 `x-data="app"`：`page` 目前分頁、`cond` 頁首是否壓縮。改狀態只透過 `assets/app.js` 的 `go()` 與捲動監聽；畫面怎麼跟著變寫在 `index.html` 的 `:class`、`x-text`、`@click` 屬性上。
- 動態一律用 CSS：class 切換配 transition 或 keyframes。不要用 Web Animations API，不要用 setInterval 輪詢，不要在 JS 裡直接寫 style。例外只有改文字內容的：總覽的倒數（每秒）與日本時間（每分鐘），在 `assets/render.js`。行程頁的日期切換也是換 class（`TRIP.showDay`），彈跳動態在 CSS。手機左右滑切頁靠 `scroll-snap`，交給瀏覽器。
- 全站是單頁：`index.html` 一個外框，十一個 `<section>` 排在 `.pages` 軌道裡，用網址片段切換。新增分頁要同時加 `<section>`、導覽列項目、總覽目次，以及 `assets/app.js` 的 `PAGES` 與 `NAMES`，`render.js` 的 `ICONS` 也要加圖示；後面分頁的編號（導覽列、目次、各頁 kicker）要跟著往後挪。
- 外部服務：Google Fonts 提供字型；Open-Meteo 提供封面插畫上的即時天氣與行前頁的未來一週預報（`render.js` 打開網頁時各查一次，查不到就不顯示）；國土地理院（地理院タイル：淡色、標準、空照，免費不用金鑰）與 OpenStreetMap 提供地圖頁的底圖，右上角選單切換、預設淡色（都要標出處，用量很小）；Nominatim（OpenStreetMap 的地址查詢）在 Notion 同步和後端新增地點時用來補座標，網站前端不呼叫；Cloudflare Pages 放網站與後端；待購清單的商品圖片直接載入 Notion 裡填的圖片網址（不帶 Referer）。其他地方不引入外部服務。
- 前端是純靜態檔案，不引入 npm、建置工具。網站放在 Cloudflare Pages（連 GitHub repo，推 `main` 自動部署，不需建置指令，輸出目錄是根目錄）。
- 後端只有 `functions/api/*.js`（Cloudflare Pages Functions），用來把網站上的寫入（待購清單的「我要買」與推薦、新增地點）寫回 Notion，也讓網站即時讀這兩張表。金鑰 `NOTION_TOKEN`（讀取＋插入＋更新內容，只連網站同步頁）和家庭密碼 `FAMILY_PASS` 設在 Cloudflare Pages 專案的環境變數，不進 repo。後端只能新增或改那兩張表的指定欄位，不能刪除；選項只接受 `lib/` 裡列的值。`functions/api/check.js` 只核對家庭密碼（不碰 Notion）：網站有後端時，選家庭要先輸入密碼，對了才記下家庭和密碼（`nagoya2027.pass`）；沒有後端就照舊直接選。
- `lib/shopping.mjs`、`lib/places.mjs` 是 Notion 資料列轉成網站形狀的規則，同步程式和後端共用；`lib/server.mjs` 是後端的共用小工具。改欄位要兩邊一起看。
- 網站在沒有後端的地方（本機、GitHub Pages、離線）照樣能看，只是不能寫入：待購清單和地點用 `notion-data.js` 的內容，「我要買」改成打開 Notion 那一列。
- 網站在 Cloudflare 上時，`assets/notion-data.js` 這個網址由 `functions/assets/notion-data.js.js` 即時產生：當場讀 Notion 六張表，結果在 Cloudflare 記 60 秒；沒金鑰、Notion 3 秒沒回應或出錯就改給 repo 裡的那份檔案。所以 Notion 改完重新整理就看得到。轉換規則在 `lib/notion-data.mjs`，跟同步程式共用，兩邊輸出要一模一樣。
- Notion 同步仍是 GitHub Actions 上的 Node 腳本（只用內建 fetch），寫 `assets/notion-data.js` 當離線與後備用的備份；地點的座標也只在這裡用 Nominatim 查，即時版用這份檔案查過的座標補。
- 繁體中文，金額以新台幣為單位並加千分位。
- 分組名稱固定為【春】悠旅、【鄉】小聚、【祈】相逢。改名改 `assets/trip-data.js` 的 `groups`，不使用舊名稱與內部代號。

## 三、檔案結構

| 檔案 | 內容 |
| --- | --- |
| `index.html` | 單頁外框：十一個分頁的 `<section>` 與導覽 |
| `assets/trip-data.js` | **全站唯一內容來源** |
| `assets/render.js` | 樣板：依 `data-v2` 佔位產生內容，加上倒數與打包清單 |
| `assets/app.js` | 互動層：分頁切換、頁首壓縮、區塊漸入（Alpine 元件） |
| `assets/alpine.min.js` | Alpine.js 3，內嵌 |
| `assets/leaflet/` | Leaflet 1.9.4（地點地圖，BSD-2，授權檔在同一個資料夾），地圖第一次出現在畫面上才由 `render.js` 載入，網址帶 `trip-data.js` 的 `ver` 當快取參數 |
| `assets/style.css` | 全站樣式。v3 起是日系繪本風：扁平粗線插畫、和紙白底、3px 墨灰粗框圓角卡片、膠囊按鈕、粉圓體（Huninn）；色票在檔案最上面。檔案前半是版面結構，後半「繪本風外觀」蓋上外框、底色、字體 |
| `assets/hero-art.svg` | 首頁封面插畫（合掌村、名古屋城、樂高積木、新幹線）；標題、標籤、倒數在 HTML，內容在 `trip-data.js` 的 `overview.hero` |
| `assets/cover-2027-wide.webp`、`assets/route-2027.png` | v2 的膠彩封面與動線圖，v3 起頁面不再使用。交通頁的動線圖改由 `render.js` 的 `route-art` 畫 |
| `assets/favicon.svg` | 瀏覽器分頁圖示 |
| `manifest.webmanifest`、`assets/icons/` | 加到主畫面用的名稱與圖示（192、512、iPhone 180）；圖示是山吹黃底墨灰「旅」，跟 favicon 同色 |
| `sw.js` | 離線快取：網頁先上網、assets 先用快取；安裝時讀 index.html 引用的檔案，版本號不用在這裡改。`assets/notion-data.js` 例外，跟網頁一樣先上網 |
| `tools/notion-sync.mjs` | 讀 Notion 五張表（每日行程、時間軸、門票、出發前確認、地點）、寫成 `assets/notion-data.js`。手動跑：`NOTION_TOKEN=... node tools/notion-sync.mjs` |
| `assets/notion-data.js` | 自動產生，不要手改。沒有版本號參數，同步更新時不改版號、不寫 CHANGELOG |
| `.github/workflows/notion-sync.yml` | 每 10 分鐘同步一次（GitHub 排程常晚幾分鐘，最慢約 20 分鐘），有變才 commit（作者 notion-sync）並觸發部署；密鑰在 repo Secrets 的 `NOTION_TOKEN`，Actions 頁可以手動 Run workflow |

分頁片段：`#overview` 總覽、`#people` 旅伴、`#timeline` 時間軸、`#journey` 交通、`#map` 地圖、`#stay` 住宿資訊、`#itinerary` 行程、`#food` 美食、`#prep` 行前、`#coupon` 購物（換算、退稅、優惠券）、`#emergency` 緊急。舊的 `#route`（動線）已併進交通，`app.js` 的 `ALIAS` 會把它轉到 `#journey`。`#map` 地圖頁剛好一個畫面高、不能上下捲，頁首固定用壓縮的那種（`app.js` 的 `$watch("page")`），手機上地點清單在底部抽屜、桌機是左邊可收起的側欄。

## 四、舊網址轉址

v2.5 之前是多頁版與 `v2/` 單頁版並行。現在只維護單頁版，舊網址全部保留成轉址頁，指向對應的分頁片段。

| 舊網址 | 轉到 |
| --- | --- |
| `people.html` | `index.html#people` |
| `timeline.html` | `index.html#timeline` |
| `journey.html` | `index.html#journey` |
| `route.html` | `index.html#journey` |
| `stay.html` | `index.html#stay` |
| `itinerary.html` | `index.html#itinerary` |
| `prep.html` | `index.html#prep` |
| `reminders.html` | `index.html#itinerary` |
| `v2/index.html` | `index.html#overview` |
| `v2/map.html` | `index.html#journey` |

這些檔案只有 meta refresh、JS 轉址與一行備援連結，不放內容也不需要樣式。旅伴的書籤和舊訊息裡的連結都還會通，不要刪。

部署：Cloudflare Pages 連 `main` 自動部署，推送後約一分鐘生效，網址 https://nagoya-2027-6op.pages.dev/ 。GitHub Pages 由 `pages.yml` 部署，只放 `tools/gh-pages-redirect/` 的轉址頁（同時當 404.html，舊網址的路徑、#分頁原樣帶到新網址）和清掉舊離線快取的 `sw.js`；網站內容不要再放到 GitHub Pages。

## 現行人數

網站不顯示費用與分攤資訊。金澤 3/14、3/15 為 14 人（9 大 5 小），3/16 先以 14 人（9 大 5 小）安排，相逢是否同住未定；名古屋 3/17 悠旅 11 人，相逢是否加入未定，3/18 起原安排為 12 人（8 大 4 小）。【鄉】小聚 3/13 另外住宿，3/17 回台；【祈】相逢 3/16、3/17 行程與住宿未定，僅班機時間確定，不預設金澤同住或 3/17 一起包車。待確認事項不可自行補成已確認。
