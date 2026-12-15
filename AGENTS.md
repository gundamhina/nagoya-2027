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
5. **打上 git tag**　在本機就 `git tag -a vX.Y -m "簡述"`，推送時加 `--follow-tags`。
   雲端的 AI session 推不了 tag（session 類型限制，`git push` 和 GitHub API 都回 403），不用白試，也不要謊報打好了：推上 `main` 之後 `.github/workflows/tag.yml` 會照 `assets/trip-data.js` 的 `ver` 自動補上，版號已存在就跳過。推完去 Actions 看一眼那個 run 成功沒有。

版號規則：平常只進位次版號；Notion 自動同步的 commit 不改版號。主版號只有使用者明講同意的大改版才進位（v3.0 是整站改成繪本風）。
次版號超過 9 就接著往下數（v2.9 → v2.10 → v2.11），**不要因此跳主版號**。
「行程內容整個重排」仍屬內容修正，不是大改版。
**發版前先確認 `git tag` 清單和遠端 CHANGELOG，該版號有沒有被別人用掉。**

**主版號只有人能決定。** 沒有拿到明確認可，不管改動多大都留在同一個主版號。版面重排、頁面拆併、檔案搬家、架構重整，全部算次版號。覺得這次夠格升主版號就先問，不要自己升。

## 二、內容原則

- 航班、票價、人數、分攤金額都是真實資料，**不要臆測或自行補值**。數字不確定就標「待確認」，不要填推估值而不註明。
- **公開內容在 `assets/trip-data.js`**：介面文字、組別、日期、封面與倒數、美食、行前、購物工具、緊急頁的公共電話與日文。repo 是公開的，這個檔和 repo 裡任何檔案都不放名字、地址、航班、住宿、行程細節。
- **家人才看得到的內容在 Notion「2027 名古屋 / 網站資料（家人登入才看得到）」，網站上要用家庭密碼登入。**
  - 每日行程、時間軸、門票、行前清單、地點、待購清單、店家七張表 → `assets/notion-data.js`，由 `functions/assets/notion-data.js.js` 即時讀（規則在 `lib/notion-data.mjs`、`lib/places.mjs`、`lib/shopping.mjs`）。「時間軸」的「連結」欄會變成行程項的 `url`，只收 http(s)。「時間軸」的「地點」欄（連到地點表）會變成行程項的 `at`（名稱、地圖搜尋、座標），行程頁當天有兩個以上的點就畫路線地圖（`render.js` 的 `droute`）。時間軸頁的表格一天一格，照「每日行程」的標題、組別、住宿和私人資料的航班自動排（`render.js` 的 `timeline`）：組別裡有就寫當天標題，在該組期間內但組別沒有就顯示未定，回程那天只放航班。行程頁最上面「匯出 PDF 行程表」選版型、內容、哪幾天後，在頁面最後組一份只在列印時出現的 `#pbook` 再叫瀏覽器列印；每天的 QR code 用 `assets/qrgen.js`（網站自己寫的產生器：位元組模式、M 級、版本 1–10，第一次匯出才載入），連到 `?d=3-15#itinerary`，打開直接切到那一天。
  - 「旅伴」「住處地址」「航班」「地面交通」四張表和「網站私人資料」頁的程式碼區塊（航班、地面交通表有資料就蓋過私人資料頁的 transport.flights、transport.ground；家人看的改法說明在 Notion「怎麼改網站」頁） → `assets/trip-private.js`，由 `functions/assets/trip-private.js.js` 即時讀（規則在 `lib/private.mjs`）。程式碼區塊第一行是「// 位置」（例如 `// stay`、`// stay.kanazawa.map`），下面是 JSON，`render.js` 把它蓋到 `trip-data.js` 的同一個位置。交通、住宿、租車、總覽人數、地圖都在那一頁改。
  - 兩個網址的結果在 Cloudflare 記 60 秒，Notion 改完重新整理就看得到。沒有定時同步，也不把 Notion 內容存進 repo；`assets/notion-data.js` 在 repo 裡只是空的備用檔。
  - 「帳目」表是分帳（`functions/api/ledger.js`、規則在 `lib/ledger.mjs`）：一筆＝誰付的、要哪幾家分、怎麼分（分人頭／不算小孩／小孩算0.5／一家一份／自訂比例），日圓和台幣分開結算，結算在 `render.js` 算。每家幾個大人、小孩照「旅伴」表的「大人數」「小孩數」。「明細」一行一樣「品名｜金額｜誰的｜JAN」（JAN 選填，收據辨識讀到才有，檢查碼要對），有明細時寫了家庭的行直接算那一家、「大家分」的照分攤方式分給「分攤家庭」，再照金額放大縮小；算下來只有付錢那一家的是「自己的」，結算不算。「固定金額」一行一家「家庭:金額」，是網站上手動改過金額的家庭，其他家照分攤方式（或自訂比例）分剩下的錢。照片分兩欄：「收據」（網站上可以按辨識，走 `/api/identify` 的 kind: receipt）和「商品照片」，都可以好幾張；修改時網頁送 keep 告訴後端原本的留哪幾張。明細的「大家分」在網站上顯示成「照上面比例分」，存進 Notion 還是「大家分」。
  - 「分攤」表（`SPLIT_DB`）是帳目的統計用副本：存檔時網頁把算好的各家應分（split）送給後端，後端把那一筆寫成一家一列（付了、應分、幣別，「差額」是公式），刪除時一起刪；付款家庭一定有一列。網站讀帳目時優先用分攤表的應分（記帳當下的數字，旅伴人數改了也不變），加起來跟金額對不上才重算。不要在 Notion 手動改分攤表；分攤表沒寫成功時帳目照樣存，網頁請他再存一次。「付款帳戶」表（`ACCOUNT_DB`）是各家的現金、IC 卡、信用卡：網站記帳頁「我家的帳戶」新增修改（後端只准改自己家的），帳目的「付款帳戶」欄連過去；每一家打開記帳頁時沒有「日幣現金」就自動建一個（`ensureCash`），日幣現金卡片會寫日圓結算還欠或被欠多少；帳戶的「尾數」只收剛好 4 碼（卡號最後 4 碼，掃收據時對卡；收據辨識也只回傳最後 4 碼），不存完整卡號；加值寫在帳戶的「加值」欄（一行「日期|金額|從哪個帳戶 id」）。剩多少在網頁算：初始＋加值進來－轉出去加值－花掉的（幣別不同時刷卡實付優先，不然用匯率估）。「還款」表（`REPAY_DB`）記結清：結算畫面按「結清」寫一列（從、給、金額、幣別、日期），結算時還錢的那家差額加回、收錢的那家扣掉，帳目和分攤表都不動；刪掉還款列就回到還錢之前。日圓的帳可以填「實付台幣」（刷卡實際扣的台幣；「實付預估」勾著表示還是刷卡當下的預估金額，入帳後要改），結算時那一筆用 實付 ÷ 日圓金額 換算，沒填才用花錢那天的匯率；這種帳在分攤表記換算後的台幣（後端 scaleTo），GET 時換回日圓給網站。結算日圓、台幣分開結；有填實付台幣的日圓帳算在台幣那邊。欠日圓用台幣還時，還款列記「實付台幣」「匯率」（兩家自己說好的，結算照日圓金額扣）。「記帳設定」表的日圓匯率（`SETTINGS_DB`，沒有就 0.2）只在抓不到每天匯率時用（「我家花的」換算台幣、帳戶估算、還款視窗的預設匯率），那時在「我家花的」那一行可以改。「旅伴」表的「銀行代碼」「收款帳號」「收款QR」由各家自己在網站「我家的收款方式」填（後端只准改自己家那一列；帳號只留數字和 -，QR 最多 3 張），GET /api/ledger 回傳 payees（QR 是 Notion 檔案網址，一小時後失效，所以不放 trip-private.js）。只有要付錢給那家的人在結算那一行看得到「複製帳號」「看收款碼」。上傳 QR 碼時網頁用 `assets/jsqr.js`（jsQR 1.4.0，第一次用到才載入）解讀，TWQR（`TWQRP://…?D5=銀行代碼&D6=帳號`）就自動填帳號。不要替任何人填帳號。記帳清單可以切「全部帳目／我家花的」（每一筆自己家分到的錢，不管誰付的；可以匯出）、照日期／照分類、分類統計圖（點一條篩選；這些選擇記在手機的 localStorage）；點一筆先開唯讀明細，按修改才編輯。記帳頁最下面可以匯出 CSV（帳目明細、結算），在網頁上產生，不經過後端。
  - 「地點」表的「店家」和「待購清單」的「店家」是同一份牌子名稱，網站照名字對：地點是那個牌子的分店，「我在店裡」用分店座標算距離，地圖泡泡顯示要在那個牌子買的東西。兩邊名稱要一模一樣。
  - 「店家」表的「退稅公司」（單選）對到 `trip-data.js` 的 `coupons.tax.fees` 裡 `co` 含那個名字的一組，有沒有 APP、怎麼登錄寫在那組的 `app`（`render.js` 的 `taxCo`）；多一家公司時兩邊都要加。
  - 匯率：`render.js` 的 `FX` 從 frankfurter.dev 抓每天的 1 日圓＝多少台幣（免費、不用金鑰，只送日期和幣別），存在手機的 `nagoya2027.fxdays`，3 小時內不重抓。日圓換算用最新一天，記帳用花錢那天；抓不到才用「記帳設定」的日圓匯率。
  - 「店家」表的「退稅手續費」「中部領現金」（可以／不行／空白）「退稅提醒」：首頁「我在這家店」（自動猜最近的店，`render.js` 的 `guess`）或「附近的店」選了店，跳窗換成那家店的畫面，上面是退稅小卡、下面是在那家要買的（`storeView`）。自動猜只在旅途中、手機已允許定位時跑（`?today=2027-03-18&at=緯度,經度` 可以測）。「介紹」和這三欄也用在逛街頁「店家」（`render.js` 的 `shopCards`；算距離的 `measure` 借用「我在店裡」那段的 `T.shopNear`）。逛街頁店家的地區、日期篩選和「順路」是 `tripOf` 算的：地點表的分店座標跟時間軸每天連到的地點比，直線 800 公尺內算順路，連到 3 天以上的地點當成住處，另外標「住處附近」、單獨一排篩選，不算進日期；店家的分類篩選用「店家」表的「類型」（多選）；要讓一家店判斷得出來，在地點表加分店並填座標和店家連結。購物頁的退稅公司表（手續費、能不能領現金）還是寫在 `trip-data.js`，沒有讀這三欄，改資料時兩邊都要改。
  - 「地點」表的「備選」勾選欄（有空再去、還沒排進行程）會變成地點的 `alt`：地點地圖的類型篩選最後多一顆「備選」，圖釘外圈虛線，清單和泡泡多一個「備選」小標。
  - 地點地圖的日期列（`render.js` 的 `pl-day`，按鈕屬性是 `data-pday`，因為 `data-day` 在 `app.js` 是跳到行程頁那天）：照「時間軸」的「地點」欄，哪天連到哪些地點那天就顯示哪些，用名稱對；「沒排」是沒有連到任何一天的。選日期城市回到「全部」，選城市日期回到「全部日期」；旅途中多一顆「今天」，打開地圖預設選它。
  - 行程頁同一天有路線地圖（時間軸連了 2 個以上地點）又有手繪示意圖（每日行程的 map 欄）時，合成一個 `.mapsw` 框，上面切換「路線｜逛街」，預設路線；`id="v2-map-…"` 在框上，從總表「地圖 ↓」或交通頁跳過來會先切到逛街。
  - 逛街地圖視窗下面列當天行程（`dayPlan`，跟首頁今天卡共用）：從今天卡打開某天的圖就列那天；跟著位置自動換圖時列今天，出發前列那張圖對應的那天。
  - 「時間軸」一列是一個地點或一段移動：有填「交通方式」的是移動（選項名稱要跟私人資料 `itinerary.ways` 的中文一樣），排在兩個地點中間，「公里」「分鐘」寫這段多遠多久；沒填的是地點，「地點」欄連到地點表（卡片上的「導航」照它開 Google 地圖，開車、步行、大眾運輸跟著上一段移動）。「順序」有小數的地點是順遊（虛線卡）；「備註」是卡片下面的小字；「時間」可以寫 07:30 或上午、下午、全天；同一天兩個方案就在「方案」填 A、B。每天細項、首頁今天卡、逛街地圖下的當天行程都用 `render.js` 的 `routeHtml` 畫。飛機那段自動帶出私人資料同一天的航班（班號、起降、飛行時間）。
  - 行程總表每天一行串起地點和移動（`chain`）：只放全團都去的主要地點，不放順遊；去了又回同一個地方寫成「A ⇄ B 單程…」；當天有開車或飛機時，走路那段縮成「·」。開車段超過一段就在後面加當天合計，表頭上面是全程開車合計（只算方案 A，文字在 `trip-data.js` 的 `itinerary.driveTotal`、`dayDrive`）。
  - 行前清單（v3.77）：Notion「行前清單」一張表放三段，「分類」是出發前確認（行程頁 `#todos`）、手續（行前頁 `#procs`，沒有 Notion 資料就整段不顯示）、行李（行前頁 `#packs`，照「小分類」分組，組的順序照第一次出現）。「全團一起」打勾的共用「已完成」，其他的勾記在「已完成的家庭」；「不需要的家庭」那一家的進度不算它。「看哪裡」寫頁面 id（`stay`）或頁面＃段落（`journey#v2-ground`），網站變成「看細節」連結。畫法和寫回都在 `render.js` 的「行前清單」那段，文字在 `trip-data.js` 的 `prep.list`。
  - 想逛的店（v3.89）：「店家」表的「想逛的家庭」（多選，選項是各家名字）是各家在逛街頁店家卡按「想逛」勾的，寫回走 `functions/api/shopping.js` 的 `shopwant`（只改這一欄，只准改自己家那一票），跟商品的「我要買」同一套。卡片上列出哪幾家想逛；沒選家庭或連不到後端時只顯示、不給按。文字在 `trip-data.js` 的 `coupons.shopping.byShop`（`go`、`goOn`、`goOf`）。
  - 店家 logo（v3.88）：「店家」表的「Logo」欄放圖片網址（https），店家卡右上角顯示；空白或載不到就放類型的圖示。圖連到官網或維基共享資源，不放進 repo。
  - 樂園頁（v3.87）：公開資料（票價、設施身高、走法）在 `trip-data.js` 的 `park`，哪天去照行程裡名稱有 `park.match` 的地點算（`parkDays`），不寫死日期；小孩的年齡、身高是「旅伴」表的「小孩年齡」「小孩身高」（`families` 的 `age`、`cm`），沒填的小孩沒有按鈕，可以自己輸入（記在 `nagoya2027.park`）。官網改票價、身高、開放設施時改 `park` 並更新 `checked`。v3.88 起分三個頁籤（`data-pk`／`data-pkp`）：樂高、`park.duo` 水族館＋磁浮鐵道館、`park.suzuka` 鈴鹿；後兩個共用 `place(k)` 畫，哪天去照 `venues[].match` 找，三月票價公布後要改 `suzuka` 的 `price`；人潮預測 `park.crowd.days` 是從 Queue-Times 的月曆手抄的，出發前要再更新一次。
  - 頁內跳轉列（v3.77）：行程、交通、樂園、行前、購物、緊急六頁，`render.js` 照頁面裡的 `.sec` 自動產生，段落少於 3 個的頁面不產生；沒顯示的段落標籤也藏起來。點了標籤會先固定亮那一顆，自己捲超過 30px 才改回照捲到哪亮哪（直接跳的時候瀏覽器有時不發 scroll 事件）。頁首高度變了（壓縮動畫）、手機分頁軌道左右滑了也會重算。首頁行前格子跳到段落標題（`td-sec`、`pk-sec`），不是跳到清單本身。頁首壓縮後的分頁列「總覽」固定在左邊，列往左滑過（`.tabs.is-slid`）就縮成圓圈，縮小時用 margin 補回原本寬度（`--home-w`），後面的分頁不位移；分頁列用 scroll-snap 對齊到圓圈右邊留邊外面（50px，留邊那段用 mask 淡出），最左邊另有一個對齊點（`.tabs::before`），固定住的總覽本身不能當對齊點。圓圈的元素本身是方形底色、圓圈畫在 `::before`，底下滑過的分頁才不會從四個角露出來；右邊還沒滑到底（沒有 `.at-end`）就用 mask 淡出。`app.js` 的 `syncTabs` 在頁首壓縮時（`cond` 變 true）會再對一次目前這頁，壓縮時對齊到留邊外面。往下捲時固定在頁首下面（`.jump-slot.is-fixed`）。頁面切換的 `page-in` 動畫用 `backwards` 不用 `both`：留著 transform 的話，裡面 `position:fixed` 的跳轉列會跟著頁面捲走。
  - 出發前（日本時間 3/14 以前）首頁那排快捷換成四格（`prepQuick`）：出發前確認、行李、還沒定的、待購，前三格有進度條。待購放 5 張我們家還沒選的商品照片，每次打開隨機換、盡量不同分類，點了跳到待購清單那一樣（`homeCell`）。「還沒定的」把地面交通、門票、要訂位的餐裡有「待確認」的列，加上「住宿未定」的晚數一起算（`openCount`），點了跳到交通頁地面交通。
  - 人數不要手打：從 Notion「旅伴」表算（`render.js` 合併資料後那段）。文字裡寫 `{人:春鄉}`、`{人大小:春鄉}`、`{大小:春鄉祈}`；每日行程「當晚」「住宿」只寫地名，人數照當天組別算（扣住宿未定、扣當天回台的組）；組別卡、租車卡的人數也是算的（一家拆兩台車時，在那台車寫 `"part": { "ying": [1, 1] }`，表示只坐那家 1 大 1 小）。租車分組顯示在交通頁。
  - 不放護照號碼、訂位代號、信用卡；名字、地址、金額可以放（家人共用一組密碼）。
- 登入在 `functions/_middleware.js`：訪客拿得到網頁、樣式、程式和 `trip-data.js`；`trip-private.js`、`notion-data.js` 和 `/api/` 要登入。`/api/login` 用家庭密碼 `FAMILY_PASS` 換一個 30 天的 HttpOnly cookie，`/api/logout` 清掉。`render.js` 沒拿到私人資料就是訪客（`T.guest`）：旅伴、時間軸、交通、地圖、住宿、行程、緊急和待購清單換成登入卡片，總覽只留封面、倒數和天氣。新增家人才看得到的頁面，要把它的 view 加進 `render.js` 訪客那一段。
- 後端只有 `functions/api/*.js`（Cloudflare Pages Functions），用來把網站上的寫入寫回 Notion：待購清單的「我要買」「已買」與推薦（含照片上傳到「圖片檔」）、新增地點（`shopping.js`、`places.js`），行前清單的打勾、不需要、新增、刪除（`prep.js`，Notion「行前清單」表，規則在 `lib/prep.mjs`）。`progress.js` 和 Notion「家庭進度」表 v3.77 起網站不再用（打包清單搬到行前清單；小孩集章 v3.75 就拿掉了），Notion 舊的「出發前確認」表也不再讀。金鑰 `NOTION_TOKEN`（讀取＋插入＋更新內容，只連「網站資料」頁）和家庭密碼 `FAMILY_PASS` 設在 Cloudflare Pages 專案的環境變數，不進 repo。後端只能新增或改這幾張表的指定欄位；唯一能刪的是行前清單裡自己家加的項目（移到 Notion 垃圾桶）；選項只接受 `lib/` 裡列的值。`functions/api/check.js` 只核對家庭密碼（不碰 Notion）：網站有後端時，選家庭要先輸入密碼，對了才記下家庭和密碼（`nagoya2027.pass`）；沒有後端就照舊直接選。
- `lib/` 是 Notion 資料列轉成網站形狀的規則，後端共用；`lib/server.mjs` 是後端的共用小工具。寫入時「哪一家」對照 Notion「旅伴」表的家庭名字（`lib/server.mjs` 的 `families`）。
- 沒有後端的地方（本機 `tools/serve.py`、離線第一次打開）照訪客顯示。本機要連後端一起測，用 `wrangler pages dev`（步驟在 README「本機預覽」），金鑰放在 `.dev.vars`，這個檔已列在 `.gitignore`，絕對不能進 repo。
- 排版分兩層：`assets/render.js` 產生各分頁內容，`assets/style.css` 管樣式。不要在 HTML 內嵌 `<style>`。
- 互動用 Alpine.js（`assets/alpine.min.js`，內嵌在 repo，不走 CDN）。狀態只有兩個，都在 `body` 的 `x-data="app"`：`page` 目前分頁、`cond` 頁首是否壓縮。改狀態只透過 `assets/app.js` 的 `go()` 與捲動監聽；畫面怎麼跟著變寫在 `index.html` 的 `:class`、`x-text`、`@click` 屬性上。
- 動態一律用 CSS：class 切換配 transition 或 keyframes。不要用 Web Animations API，不要用 setInterval 輪詢，不要在 JS 裡直接寫 style。例外只有改文字內容的：總覽的倒數（每秒）與日本時間（每分鐘），在 `assets/render.js`。行程頁的日期切換也是換 class（`TRIP.showDay`），彈跳動態在 CSS。手機左右滑切頁靠 `scroll-snap`，交給瀏覽器。
- 全站是單頁：`index.html` 一個外框，十四個 `<section>` 排在 `.pages` 軌道裡，用網址片段切換。順序（也是手機左右滑、各頁編號、首頁目次的順序）＝ `assets/app.js` 的 `PAGES`：常用的總覽、行程、地圖、待購、記帳（#split），再來是少用的旅伴、時間軸、交通、住宿、美食、樂園、行前、購物、緊急。導覽列常用的五頁一直都在；少用的九頁在寬螢幕（1000px 以上）和頁首縮成一條時攤開（`.tab-extra`），其他時候收進「更多」（`.tabs-more`，名單在 `app.js` 的 `more`）。新增分頁要同時加 `<section>`、導覽列（常用或 `.tab-extra`＋「更多」兩處）、總覽目次，以及 `app.js` 的 `PAGES`、`NAMES`（少用的還要加進 `more`），`render.js` 的 `ICONS` 也要加圖示；後面的編號（導覽列、目次、各頁 kicker）要跟著往後挪。
- 外部服務：Google Fonts 提供字型；Open-Meteo 提供封面插畫上的即時天氣與行前頁的未來一週預報（`render.js` 打開網頁時各查一次，查不到就不顯示）；OpenStreetMap 提供地圖頁的底圖（要標出處，用量很小）；Nominatim（OpenStreetMap 的地址查詢）在後端新增地點時用來補座標，首頁「我在店裡」按下時也會用手機位置查附近有沒有清單上的店（只查一次，不追蹤）；Cloudflare Pages 放網站與後端；Cloudflare Workers AI（Pages 專案的 AI 綁定）在推薦商品選了照片時看圖猜品名（`functions/api/identify.js`，沒有綁定就不辨識）；待購清單的商品圖片直接載入 Notion 裡填的圖片網址（不帶 Referer）；住宿頁的代表照片（私人資料 stay.kanazawa.photo、stay.nagoya.photo）直接載入房源網站上的圖（訂房平台、旅館官網，不帶 Referer），點了到房源相簿。其他地方不引入外部服務。
- 前端是純靜態檔案，不引入 npm、建置工具。網站放在 Cloudflare Pages（連 GitHub repo，推 `main` 自動部署，不需建置指令，輸出目錄是根目錄）。
- 繁體中文，金額以新台幣為單位並加千分位。
- 分組名稱固定為【春】悠旅、【鄉】小聚、【祈】相逢。改名改 `assets/trip-data.js` 的 `groups`，不使用舊名稱與內部代號。

## 三、檔案結構

| 檔案 | 內容 |
| --- | --- |
| `index.html` | 單頁外框：十四個分頁的 `<section>` 與導覽 |
| `assets/trip-data.js` | **全站唯一內容來源** |
| `assets/render.js` | 樣板：依 `data-v2` 佔位產生內容，加上倒數與打包清單 |
| `assets/app.js` | 互動層：分頁切換、頁首壓縮、區塊漸入（Alpine 元件） |
| `assets/alpine.min.js` | Alpine.js 3，內嵌 |
| `assets/leaflet/` | Leaflet 1.9.4（地點地圖，BSD-2，授權檔在同一個資料夾），地圖第一次出現在畫面上才由 `render.js` 載入，網址帶 `trip-data.js` 的 `ver` 當快取參數 |
| `assets/style.css` | 全站樣式。v3 起是日系繪本風：扁平粗線插畫、和紙白底、3px 墨灰粗框圓角卡片、膠囊按鈕、粉圓體（Huninn）；色票在檔案最上面。檔案前半是版面結構，後半「繪本風外觀」蓋上外框、底色、字體 |
| `assets/hero-pano.svg` | 首頁封面長卷（寬 2400）：金澤 0–800、高山 800–1600、名古屋 1600–2400。封面三格各內嵌一份、viewBox 各看一段，左右滑時接得起來；改圖時交界兩邊要接上。標題、標籤、倒數在 HTML，內容在 `trip-data.js` 的 `overview.hero`；預設看哪格、各查哪裡天氣在 `overview.hero.weather`；圖下面那條天氣（`.wx-now`）和行前頁「看未來一週預報」都打開未來一週預報的跳窗（`render.js` 的「未來一週預報（跳窗）」，有 `data-wk-open` 的按鈕都會開） |
| `assets/hero-art.svg` | 舊的單張封面插畫（合掌村、名古屋城、樂高積木、新幹線），現在只有 PDF 行程表的封面用 |
| `assets/cover-2027-wide.webp`、`assets/route-2027.png` | v2 的膠彩封面與動線圖，v3 起頁面不再使用。交通頁的動線圖改由 `render.js` 的 `route-art` 畫 |
| `assets/favicon.svg` | 瀏覽器分頁圖示 |
| `manifest.webmanifest`、`assets/icons/` | 加到主畫面用的名稱與圖示（192、512、iPhone 180）；主題色、背景色是米白 #fffcf6（試過改深色想讓 Android 主畫面 APP 的手勢列變深色，沒有效果，v3.43 改回）；圖示是山吹黃底墨灰「旅」，跟 favicon 同色 |
| `sw.js` | 離線快取：網頁先上網、assets 先用快取；安裝時讀 index.html 引用的檔案，版本號不用在這裡改。`assets/notion-data.js`、`assets/trip-private.js` 例外，跟網頁一樣先上網；登出時網頁會清掉整個快取 |
| `functions/_middleware.js` | 登入檢查：訪客拿不到 `trip-private.js`、`notion-data.js` 和 `/api/`；`/api/login`、`/api/logout` 也在這裡 |
| `functions/assets/trip-private.js.js`、`functions/assets/notion-data.js.js` | 登入後即時讀 Notion 產生這兩個網址（記 60 秒）；規則在 `lib/` |
| `assets/notion-data.js` | repo 裡只是空的備用檔（`window.TRIP_NOTION = null`），不要放內容 |
| `lib/notion-ids.mjs` | 網站用到的所有 Notion 表和頁的 ID，換一份 Notion 只改這裡 |

分頁片段：`#overview` 總覽、`#people` 旅伴、`#timeline` 時間軸、`#journey` 交通、`#map` 地圖、`#stay` 住宿資訊、`#itinerary` 行程、`#food` 美食、`#park` 樂園、`#prep` 行前、`#coupon` 購物（換算、退稅、優惠券）、`#shop` 逛街（預設店家，切換看待購清單；首頁「待購」連結帶 `data-spv="item"`，直接進待購清單）、`#emergency` 緊急。舊的 `#route`（動線）已併進交通，`app.js` 的 `ALIAS` 會把它轉到 `#journey`。`#map` 地圖頁剛好一個畫面高、不能上下捲，頁首固定用壓縮的那種（`app.js` 的 `$watch("page")`），手機上地點清單在底部抽屜、桌機是左邊可收起的側欄。

### 程式裡不寫這趟旅行的東西

地名、日期、組別、Notion ID 都不寫在 `render.js`、`lib/`、`functions/` 裡，要用就從資料拿：
- **組別**：Notion 上寫字（春、鄉、祈），對照只有 `trip-data.js` 的 `groups`（`tag` ↔ `id`）；後端照 Notion 原樣給，`render.js` 合併私人資料後換成代號。人數記號 `{人:…}` 認得的字也從 `groups` 來。
- **住宿**：私人資料 `stay` 底下有 `place` 的每一塊就是一間（代號＝那一塊的名字，照順序排成頁籤）。當晚住哪是拿「當晚」的地名對 `place`。「住處地址」表的「住宿頁」欄填代號；VJW 放在 `stay.vjw.stay` 那一間（沒寫就最後一間）；各家入住日期是旅伴表「入住日期」欄，放在第一間。
- **其他設定**：`trip-data.js` 的 `timelineOrder`（時間軸組別順序）、`transport.routeArt`（交通頁動線圖）、`placeUi.drive`（排路線用開車的城市）、`coupons.whereHead`（優惠券表頭）；私人資料的 `emergency.clinicsPlace`（診所在哪個城市，不去的組收起來）、`itinerary.walkMaps[].city`（那天地點地圖預設的城市）。
- **後端檢查**：日期只檢查「月/日」格式；新增地點的城市要是 Notion「地點」表「城市」欄現有的選項。
- **換下一趟旅行**：複製 Notion 的表和頁 → 改 `lib/notion-ids.mjs` → 改 `trip-data.js`（`groups`、封面、上面那些設定）→ 改 `index.html`、`manifest.webmanifest` 的標題和封面圖 → 私人資料頁重寫。網站本身的 localStorage 名稱（`nagoya2027.`）只是這個網站的存放名稱，換網址就不會互相影響，可以不改。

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

網站不顯示費用與分攤資訊。v3.70 起網站的人數都照 Notion「旅伴」表自動算，下面這段只是給人和 AI 看的對照，數字以 Notion 為準，不要反過來照這裡改資料。

行程 3/14–3/23。三組：【春】悠旅 11 人（7 大 4 小）全程；【鄉】小聚 3 人（2 大 1 小）3/14 與悠旅同班抵達小松、3/17 跟著到名古屋、3/20 下午返台；【祈】相逢 1 人（大人）3/16 台中飛名古屋，3/16、3/17 行程與住宿未定，3/18 起住名古屋、3/23 返台。

各晚人數：金澤 3/14、3/15、3/16 都是 14 人（9 大 5 小）；名古屋 3/17 14 人（9 大 5 小，相逢是否加入未定）、3/18 與 3/19 15 人（10 大 5 小）、3/20 到 3/22 12 人（8 大 4 小）。

【祈】相逢 3/16、3/17 不預設金澤同住或 3/17 一起包車；回程航班編號待確認（【鄉】小聚 3/20 那班時間先照虎航 IT207 填）。待確認事項不可自行補成已確認。
