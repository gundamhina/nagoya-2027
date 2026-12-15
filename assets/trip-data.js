/*
 * 名古屋・北陸 2027 — 公開的內容（沒登入也看得到）
 *
 * repo 是公開的：名字、地址、航班、住宿、行程細節不寫在這裡，放在 Notion「網站資料」，
 * 家人登入後由 assets/trip-private.js、assets/notion-data.js 蓋到這份同樣的位置上（見 AGENTS.md）。
 * 字串可含簡單 HTML（<b>、<br>、<p>、<h3>、<ul><li>）。未確認的資訊照寫「待確認／未定」，不要補值。
 */
window.TRIP = {
  start: "2027-03-14",
  /* 載入 Leaflet 時加在網址後面的快取參數，改版號時跟 index.html 一起改 */
  ver: "v3.86",
  /* 網站自己的確認視窗上的按鈕（刪除、清空前會先問） */
  ask: { del: "刪除", reset: "清空", cancel: "取消", ok: "知道了" },
  /* 手機上的「加到桌面」提示卡（總覽最上面）。已經從桌面圖示打開、或按過「之後別再出現」就不出現 */
  install: {
    title: "把旅帖加到手機桌面",
    lead: "之後點桌面圖示就能打開，像 App 一樣全螢幕；在日本沒網路也看得到行程和緊急電話。",
    btn: "加到桌面",
    later: "之後別再出現",
    ios: "點瀏覽器的「分享」按鈕（方框加向上箭頭，Safari 在畫面下方），往下滑選「加入主畫面」，再按「新增」。",
    android: "點瀏覽器右上角的「⋮」選單，選「加到主畫面」或「安裝應用程式」。",
    line: "在 LINE 裡打開的網頁不能加到桌面。按下面的「用瀏覽器打開」，再從瀏覽器加到桌面。",
    inapp: "在 Facebook、Instagram 裡打開的網頁不能加到桌面。點選單「⋯」（在右上或右下角），選「用瀏覽器開啟」，再從瀏覽器加到桌面。",
    ext: "用瀏覽器打開"
  },

  /* 測試面板「位置」的選項（測首頁「我在店裡」用）：都是公開的店家或車站座標 */
  /* 測試面板的「位置」：照城市分組，座標取自地點表（只放公開的景點、車站，不放住處） */
  debugPlaces: [
    { city: "名古屋", list: [
      { name: "名古屋站", ll: "35.17275,136.88207" },
      { name: "榮・唐吉軻德門口", ll: "35.16472,136.90700" },
      { name: "榮・松本清門口", ll: "35.16900,136.91133" },
      { name: "綠洲 21", ll: "35.17097,136.90950" },
      { name: "名古屋城（附近沒有清單上的店）", ll: "35.18557,136.89993" },
      { name: "水族館", ll: "35.09097,136.87803" },
      { name: "樂高樂園", ll: "35.05059,136.84369" }
    ] },
    { city: "金澤", list: [
      { name: "金澤站", ll: "36.57850,136.64946" },
      { name: "近江町市場", ll: "36.57173,136.65599" },
      { name: "兼六園", ll: "36.56243,136.66235" },
      { name: "東茶屋街", ll: "36.57256,136.66668" }
    ] },
    { city: "合掌村", list: [
      { name: "巴士站", ll: "36.26202,136.90687" },
      { name: "城跡展望台", ll: "36.26295,136.90796" },
      { name: "和田家", ll: "36.25992,136.90763" }
    ] },
    { city: "高山", list: [
      { name: "高山站", ll: "36.14100,137.25130" },
      { name: "三町老街", ll: "36.14169,137.25951" },
      { name: "宮川朝市", ll: "36.14469,137.25785" }
    ] }
  ],

  /* 分帳頁（帳目在 Notion「帳目」）。methods 的鍵要跟 Notion「分攤方式」的選項一樣 */
  ledger: {
    lead: "誰先付了錢就記一筆，網站幫你算每家該分多少、最後誰要給誰。日圓和台幣分開算；點一筆看明細，要改再按修改。",
    loading: "讀取帳目中…", loadFail: "帳目讀不到，請稍後再重新整理。", staleAt: "沒有網路，顯示的是這支手機 {t} 存的帳目。", waitFresh: "還在抓最新的帳目（或現在沒有網路），抓到才能記帳或修改，免得蓋掉別人剛記的。", add: "＋ 記一筆", settleTitle: "結算", listTitle: "帳目", empty: "還沒有帳目。按「＋ 記一筆」開始。",
    fam: "家庭", paid: "付了", owe: "該分", net: "差額",
    editBtn: "✏️ 修改", close: "關閉", byWho: "{f} 記的",
    storeItems: "{n} 樣", viewAll: "我家相關", onlyRefund: "只看退稅", othersShow: "還有 {n} 筆是別家自己的帳，按這裡列出來", othersHide: "收起別家自己的 {n} 筆", viewMine: "我家花的", byDay: "照日期", byCat: "照分類", chartTitle: "分類統計", chartTotal: "合計", showAll: "只看「{c}」中，按這裡看全部", mineTotal: "我家總共花了", mineCat: "我家在「{c}」花了", mineShared: "照比例分的部分", mineSharedTag: "大家分",
    minePaid: "我家付的", paidFor: "先墊", expMine: "⬇ 匯出我家花的",
    mineEmpty: "這個分類我家還沒有花錢。", catEmpty: "這個分類還沒有帳。",
    rateDay: "照花錢那天的匯率（{d} 是 {r}）", rateLabel: "參考匯率 1 日圓 =", rateUnit: "台幣", rateSaved: "參考匯率改成 {r} 了",
    refundTag: "含稅 {a}・未稅 {b}", refundEstTag: "退稅預估",
    scanBtn: "掃描", scanSub: "收據、退稅單", scanBusy: "辨識中…", scanOther: "看不出是收據還是退稅單，整張拍清楚再試一次。", slipLabel: "退稅單",
    slipBtn: "📷 讀退稅單，自動填實際退回", slipBusy: "讀取中…", slipFail: "讀不出來，整張拍清楚再試一次", slipNone: "沒讀到退稅的行，整張拍清楚再試一次",
    slipTitle: "核對退稅單", slipHead: "讀到 {n} 行，合計 {t}", slipPaid: "，實拿 {p}（領現金去掉的零頭 {d} 算付錢的人，不分攤）",
    slipTip: "每一行配到哪一筆帳、金額對不對，核對完按「填入實際退回」。配錯就改選；沒有對應的帳選「不填」。", slipPick: "配到哪一筆帳", slipAmt: "退回金額",
    slipSkip: "（不填）", slipOpt: "{d} {t}・預估 {e}", slipGotOpt: "・已填 {g}", slipSave: "填入實際退回",
    slipDup: "「{t}」被選了兩次，一筆帳只能配一行", slipDone: "填好 {n} 筆實際退回", slipErr: "有 {n} 筆沒存成功，再按一次「填入實際退回」", refundMin: "未稅 {u}，還沒到 ¥5,000：同一天同一家店的收據可以合計，合計也不到就不能退稅",
    aiTaxFree: "收據有免稅標示，已勾會退稅。", aiTaxEx: "收據是未稅價，明細已換成含稅價。", aiFee: "手續費照{s}填 {f}%。",
    feeShops: [["ドン・?キホーテ|ドンキ|唐吉訶德|唐吉軻德|驚安|MEGA", 0, "唐吉訶德"], ["ビックカメラ|bic ?camera", 0, "Bic Camera（退信用卡）"], ["高島屋|takashimaya", 23, "高島屋"]], refundTodo: "有 {n} 筆退稅還是預估：退款入帳後點進去按修改，填實際退回", refundEst: "預估退回 {r}（稅 {t}，手續費扣稅額的 {f}%）", refundGot: "實際退回 {r}", refundSplit: "，大家照 {n} 分：",
    refundView: "會退稅：含稅 {g}・未稅 {x}，{back}，大家照 {n} 分（退回的錢歸付錢的人）", refundHowEst: "預估退回 {r}（手續費扣稅額的 {f}%，退款入帳後填實際退回）", refundHowGot: "實際退回 {r}",
    feeLabel: "退稅手續費（稅額的）", feeNote: "各店不同：唐吉訶德、Bic Camera（退到信用卡）0，高島屋 23。沒填手續費的帳照這個估（全團共用）；退款入帳後在那筆填「實際退回」最準。", feeSaved: "退稅手續費改成稅額的 {f}% 了",
    repayUseTwd: "用台幣還", repayRate: "匯率（兩家說好的，1 日圓換多少台幣）", repayTwd: "實際付多少台幣", repayTwdDay: "先帶 {d} 的匯率，可以改。", repayTwdTip: "結算照上面的日圓金額扣，台幣和匯率只是記下來。", repayTwdTag: "付台幣 {a}（匯率 {r}）", approxTwd: "（全部換成台幣約 {a}）",
    acctTitle: "我家的帳戶", acctLead: "記帳時選「用什麼付」，這裡就算得出每個帳戶花了多少；現金、IC 卡會算剩多少。只看得到自己家的。",
    acctNone: "（不記）", payMatched: "付款方式「{p}」→ 選了 {a}。", payUnmatched: "付款方式「{p}」，請自己選用什麼付。", twdPhCard: "{a} 扣台幣：填刷卡通知的金額", cashName: "日幣現金", cashOwe: "日圓結算還欠別人 {a}", cashOwed: "日圓結算別人還欠我們 {a}", cashLeft: "，還完剩 {b} 能花", cashGot: "，收回後有 {b}", cashShort: "，手上的日幣不夠還，還差 {b}", cashUnset: "（先按「修改」填出發帶了多少日幣，才算得出還完剩多少）", acctEmpty: "（{f}還沒有帳戶，先到上面「我家的帳戶」新增）", acctAdd: "＋ 新增帳戶", acctEdit: "修改", acctTopup: "＋ 加值", acctLeft: "剩", acctSpent: "刷了", approx: "約 ",
    acctInitT: "初始 {a}", acctInT: "加值 +{a}", acctOutT: "轉去加值 −{a}", acctSpentT: "花了 {a}", acctOff: "停用", acctOffLabel: "停用（記帳時不列出來）", acctBy: "用 {a} 付",
    acctName: "帳戶名稱", acctNamePh: "例如：日幣現金、Suica、台新信用卡（不要寫卡號）", acctType: "類型", acctTypes: ["現金", "IC卡", "電子支付", "信用卡", "其他"],
    acctInit: "初始金額（現金、IC 卡出發時有多少）", acctLast4: "卡號最後 4 碼（選填，掃收據時用來分出是哪一張；不要填完整卡號）", acctAddTitle: "新增帳戶", acctEditTitle: "修改帳戶", acctTopups: "加值紀錄", acctFrom: "從 {a}",
    acctUntopAsk: "刪掉這筆加值？", acctTopTitle: "{a} 加值", acctTopAmt: "加了多少（{c}）", acctTopFrom: "錢從哪裡來", acctTopNoFrom: "（不從其他帳戶扣）",
    estTag: "（預估）", estNote: "有 {n} 筆刷卡金額還是預估，帳單入帳後記得回去改",
    twdPaid: "刷卡付台幣", twdRate: "匯率 {r}",
    netLeft: "還差", settled: "大家都結清了。", settleBtn: "結清", stOpen: "未付清", stDone: "已付清", repayAsk: "{a} 還給 {b}", repayAmt: "這次還了多少（{c}）", repaySave: "記下來",
    repayList: "已付清（記錯可以按 ✕ 刪掉）", repayDel: "刪掉這筆還款", repayDelAsk: "刪掉這筆還款？結算會回到還這筆之前。",
    showQr: "看收款碼", payeeBtn: "我家的收款方式", payeeTitle: "我家的收款方式", payeeCode: "銀行代碼（例如 812）", payeeAcct: "收款帳號",
    payeeQr: "收款 QR 碼（銀行收款碼、LINE Pay、街口…，最多 3 張）", payeeQrAdd: "📷 加 QR 碼截圖", qrReading: "讀取 QR 碼中…", qrRead: "從 QR 碼讀到銀行代碼 {c}、帳號 …{a}，已經填好，請確認。",
    qrOther: "讀到 QR 碼，但裡面沒有銀行帳號（可能是 LINE Pay、街口），圖會照樣存起來，帳號要自己填。", qrNone: "這張圖讀不到 QR 碼，換一張清楚一點的截圖，或自己填帳號。", payeeTip: "要付錢給你家的人，結清時看得到帳號（只顯示後四碼）、可以複製，也可以點開 QR 碼掃。有家庭密碼的人都看得到。",
    payeeNow: "收款方式：帳號 {a}，QR 碼 {q} 張", payeeNoAcct: "沒填", payeeNone: "還沒填收款方式，別家還你錢時只能複製金額。",
    copyAcct: "複製帳號", copyAmt: "複製金額", copiedAcct: "已複製帳號，到銀行 APP 貼上", copiedAmt: "已複製金額", bankOf: "{f} 的帳號",
    expItems: "⬇ 匯出帳目", expSettle: "⬇ 匯出結算", splitWarn: "帳目存好了，但 Notion「分攤」表沒更新成功。請打開這筆再存一次。",
    csv: { date: "日期", title: "項目", cat: "分類", cur: "幣別", amount: "金額", payer: "付款家庭", method: "怎麼分", self: "自己的", note: "備註", from: "誰", to: "給誰", twd: "刷卡實付台幣", itemsFile: "帳目", settleFile: "結算", mineFile: "{f}花的", mine: "我家花的", from2: "哪一筆" }, paidBy: "付", give: "給", even: "大家都打平了。",
    f: { photo: "收據或照片", title: "項目", amount: "金額", amountIn: "金額（含稅）", amountEx: "未稅金額", cur: "幣別", acct: "用什麼付", twd: "刷卡實付（台幣，選填）", twdPh: "例如刷卡通知的金額", twdEst: "預估金額（帳單入帳後再改成確定的）", refund: "會退稅（大家照退完稅的價格分，退回的錢歸付錢的人）", refundFee: "手續費（稅額的 %）", refundGotCur: "退回幣別", refundGotTwd: "台幣（刷卡帳單）", refundFeeTip: "手續費各店不同：唐吉訶德、Bic Camera（退到信用卡）填 0，高島屋填 23；沒填照全團預設", refundGot: "實際退回（選填）", refundGotPh: "退款入帳後填",  date: "日期", cat: "分類", payer: "誰付的", method: "怎麼分", among: "哪幾家分", ratio: "比例", note: "備註" },
    ph: { receipts: { label: "收據", tip: "拍收據或發票，在那張縮圖上按「🔍 辨識」，會讀出店名、總金額、日期和每一行，填錯可以再改。可以放好幾張。", add: "🧾 加收據" },
      photos: { label: "商品照片", tip: "買的東西拍一張留著，之後好認是哪一筆。可以放好幾張，不會送去辨識。", add: "📷 加商品照片" } },
    photoDel: "刪掉這張照片", delNewAsk: "不要這張照片？", hasItemPhoto: "有商品照片", noDate: "沒有日期", hasPhoto: "有收據",
    selfBtn: "自己家（不分帳）", allFams: "全部", selfTag: "自己的", selfSum: "各家自己花的（不分帳）",
    linesTitle: "明細（選填）", sharedLabel: "照上面比例分", linesTip: "一張發票好幾樣東西時，一行一樣、選是誰的。「照上面比例分」的那幾行照上面的方式分給勾的那幾家；明細照收據填，上面的金額填實際刷的；差額（折扣、零頭）會照比例攤到每一行。",
    addLine: "＋ 加一行", amtLeft: "每家加起來還差 {a}。", amtOver: "每家加起來多了 {a}。", rmLine: "刪掉這一行", lineName: "品名", linesTag: "明細", taxLabel: "退稅稅率", lhead: ["品名", "含稅", "未稅", "誰的", "稅率"], taxOpts: [["", "10%"], ["8", "8%（食品）"]], taxShort: { "8": "8%", "10": "10%", "0": "不退稅" },
    taxTip: "含稅、未稅填哪一格都可以，另一格自動算（收據印未稅價就填未稅）。稅率：一般商品 10%、食品飲料 8%。同一張收據的東西要全部帶到機場，少一樣整張不退。",
    linesAdj: "收據原價合計 {a}，照實付 {b} 調整（→ 後面是實際算的金額）", linesAdjTwd: "收據原價合計 {a}，實付 {b}，刷卡扣了 {c}（→ 後面是每樣實際花的台幣）", linesSum: "明細合計", linesDiff: "跟金額 {a} 不一樣（折扣、零頭），每一行照比例調整", linesAdjRfd: "收據原價合計 {a}，照實付 {b} 調整後的含稅、未稅",
    aiBusy: "🔍 正在讀收據…", aiDone: "已自動填好，請確認金額再存檔。", aiLines: "讀好了，明細加了 {n} 行，請對一下金額。", aiDup: "（{n} 行跟前一張照片重複，沒有再加）", aiAllDup: "這張讀到的 {n} 行都跟前面的照片重複，明細沒有變。", aiNone: "讀不出收據內容，請自己填。", aiBtn: "🔍 辨識", aiOff: "網站還沒開 AI 辨識，請自己填。", aiFail: "辨識失敗，等一下再按一次。",
    methods: { "分人頭": "分人頭（小孩也算 1 人）", "不算小孩": "不算小孩（只算大人）", "小孩算0.5": "小孩算 0.5 人", "一家一份": "一家一份（不管幾個人）", "自訂": "自訂比例" }, mbtns: ["分人頭", "不算小孩", "小孩算0.5", "一家一份"], clr: "清掉手動填的", tipBtn: "說明",
    methodTip: "按一下就照這個方式，把人數填進每家的比例格、算好金額。比例和金額都可以直接改，改過的格子會變黃：改金額的那家固定，剩下的錢照比例分給其他家；把金額清空就回到照比例分。",
    cats: ["住宿", "交通", "餐飲", "門票", "購物", "其他"],
    newTitle: "記一筆", editTitle: "修改帳目", fromShop: "記帳：", shopHint: "填金額再按存檔。有幫別家一起買，勾那一家、填幾份，存檔時也會幫他們勾已買。", wantTag: "要買",
    forWho: "幫哪幾家買（比例｜金額）", save: "存檔", del: "刪除", cancel: "取消",
    delAsk: "確定刪除這筆？（會移到 Notion 的垃圾桶，30 天內可以救回）", delPhotoAsk: "刪掉這張照片？（存檔後才會真的刪）", delLineAsk: "刪掉這一行明細？", fail: "沒有存成功，請稍後再試。",
    errors: { "bad-rate": "匯率要填大於 0 的數字，例如 0.2。", "bad-fee": "手續費要填 0 到 99 之間的數字。", "bad-repay": "金額要大於 0，請重新填一次。", "bad-photo": "照片格式不對，換一張再試。", "photo-too-big": "照片太大，換一張再試。", "bad-amount": "金額要大於 0。", "no-title": "項目要填。", "no-among": "至少勾一家來分。", "no-ratio": "自訂比例至少要有一家大於 0。", "bad-payer": "付錢的家庭不在名單裡。", "amount-mismatch": "每家的金額加起來要等於總金額。", "fixed-over": "固定的金額加起來超過總金額。" }
  },

  /* 地圖頁「＋ 新增地點」的「在地圖上點位置」（地點的其他文字在私人資料裡） */
  /* 地點地圖的清單：跟著地圖範圍、照距離排、分店併成一組 */
  placeUi: { drive: ["名古屋"], inView: "畫面內 {a} 個，共 {b} 個", all: "顯示全部", near: "📍 照距離排", nearOn: "📍 已照距離排", nearBusy: "抓位置中…",
    nearFail: "抓不到位置，打開手機定位再試一次。", nearFar: "離這些地點太遠，先照原本順序。", branches: "{n} 家", alt: "備選", today: "今天", allDays: "全部日期", noDay: "沒排" },
  mapPick: { btn: "📍 在地圖上點位置", hint: "點地圖上的位置（再按一次按鈕取消）", done: "已選：", noMap: "地圖還沒載入，等一下再按。",
             shopLabel: "店家（哪個牌子的分店）", shopNone: "不是店", shopGo: "🛒 待購", shopMine: "我們家", shopAll: "共" },

  /* 登入：家人才看得到的頁面換成登入卡片；頁首按鈕沒登入時是「登入」，登入後在選家庭的視窗裡可以登出 */
  login: {
    title: "這頁要家人登入才看得到", text: "輸入家庭密碼（在 LINE 群組問），輸入一次會記住 30 天。", btn: "登入", head: "登入",
    pass: "家庭密碼", send: "登入", cancel: "取消", wrong: "密碼不對，再輸入一次。", fail: "現在連不上，請稍後再試。",
    logout: "登出", logoutHint: "登出會清掉這支手機上記的密碼和離線資料，要再輸入密碼才看得到行程。",
    errTitle: "暫時讀不到行程資料", errText: "Notion 暫時連不上，過一分鐘再重新整理。"
  },

  /* 時間軸表格由上到下的組別順序（待最久的那組擺中間，三組怎麼重疊都併得起來）；沒寫就照 groups 的順序 */
  timelineOrder: ["village", "spring", "meet"],

  /* ---------- 三組旅伴 ---------- */
  groups: [
    { id: "spring",  places: ["金澤", "高山", "合掌村", "名古屋"], tag: "春", name: "悠旅", label: "【春】悠旅", count: "11 人 · 7 大 4 小", people: "11 人",
      period: "3/14–3/23", range: "3/14–3/23 · 北陸＋名古屋", brief: "11 人 · 北陸＋名古屋" },
    { id: "village", places: ["金澤", "高山", "合掌村", "名古屋"], tag: "鄉", name: "小聚", label: "【鄉】小聚", count: "3 人 · 2 大 1 小", people: "3 人",
      period: "3/14–3/20", range: "3/14–3/20 · 北陸＋名古屋", brief: "3 人 · 北陸＋名古屋" },
    { id: "meet",    places: ["名古屋"], tag: "祈", name: "相逢", label: "【祈】相逢", count: "1 人 · 1 大 0 小", people: "1 人",
      period: "3/16–3/23", range: "3/16–3/23 · 名古屋", brief: "1 人 · 名古屋" }
  ],

  overview: {
    /* 首頁航班、動線的一行摘要 */
    /* 出發前首頁那排四格（render.js 的 prepQuick） */
    prepQuick: { todo: "出發前確認", todoLeft: "還有 {n} 項沒確認", todoDone: "都確認了", todoNone: "清單還是空的", pack: "行李", packOf: "已打包 {n} / {t}",
      open: "還沒定的", openOf: "交通、門票、訂位、住宿 {n} 項", openNone: "都定了",
      shop: "待購", shopAsk: "待購・你想買什麼？", shopOf: "大家推薦 {n} 樣", shopMine: "・我們家選了 {n} 樣", shopPics: "家人推薦的，我們家還沒選：", shopPicsAll: "家人推薦的：", shopGo: "看看有沒有想要的 →", shopNone: "清單還是空的，來推薦一樣" },
    brief: { flights: "航班", route: "動線", people: "旅伴", mine: "你們這組 {v}（{n}）", more: "看詳細 ›", noTeam: "選了家庭就顯示你們這組的航班" },
    /* 封面圖上疊的字。圖本身沒有文字，日期改了改這裡就好 */
    /* 封面卡：標籤（c 是顏色：salmon、green、sky）、標題、日期；倒數算到 countFrom 的時間（第一班飛機） */
    hero: { allPeople: "全團 {n} 人 · {a} 大 {k} 小", allPeopleToday: "今天全團 {n} 人 · {a} 大 {k} 小", title: "北陸・名古屋", dates: "2027.03.14（日）— 03.23（二）", line: "從金澤的町家，到名古屋的街角。",
            
            countFrom: { time: "12:00", note: "距離 3/14 悠旅＋小聚 12:00 桃園起飛" },
            /* 封面長卷三格（金澤、高山、名古屋，在 index.html 的 .hero-slide）各查哪裡的天氣。
               plan 是哪個時間（日本時間）起預設看哪張，出發前看第一格：3/15 白天在高山；3/17 中午在白川鄉，算高山那一帶，傍晚到名古屋。
               team 是選了組別時固定預設哪格：相逢只在名古屋。手機允許過定位就改成看最近的那格 */
            weather: { places: [{ name: "金澤", ll: [36.578, 136.648] }, { name: "高山", ll: [36.146, 137.252] }, { name: "名古屋", ll: [35.17, 136.882] }],
                       plan: [["2027-03-15 07:00", "高山"], ["2027-03-15 17:30", "金澤"], ["2027-03-17 11:00", "高山"], ["2027-03-17 16:00", "名古屋"]],
                       team: { meet: "名古屋" } } },
    lead: "",
  },

  people: { families: [] },

  /* 逛街地圖：自動打開所在的示意地圖、紅點跟著走、標出要買的店 */
  shopMap: { btn: "逛街地圖", plan: "當天行程", lead: "自動打開你在的那張圖，紅點跟著走、標出要買的店", locating: "找位置中…", none: "這附近沒有逛街地圖（只有金澤、名古屋、榮、高山、白川鄉）。可以改看「附近有什麼」。",
    buy: "要買 {n} 樣", all: "共 {n} 樣", close: "關閉", me: "◎ 回到我",
    nav: "🗺 走路導航（Google 地圖）", list: "🛍 看這家店的購物清單", noList: "待購清單裡沒有這家店要買的。", cancel: "取消", finding: "正在找附近的分店…（{i}/{n}）" },
  /* 示意地圖上的「我在哪」 */
  mapMe: { btn: "📍 我在哪", here: "你在這", busy: "找位置中…", out: "你不在這張圖的範圍，離圖的中心大約 {d}", noLoc: "抓不到位置，打開手機定位再試一次" },
  /* 右下角浮動按鈕 */
  jump: { label: "這頁有哪些段落" },
  fab: { label: "快捷：逛街地圖、我在這家店、附近有什麼、附近的店、掃描、計算機、日文", calc: "計算機", say: "日文", scanTitle: "掃描收據或退稅單", camera: "📷 拍照", album: "🖼 從相簿選", cancel: "取消", desc: { near: "自己挑是哪一家", calc: "換台幣、退稅", say: "念出來、給店員看" } },

  transport: {
    /* 交通頁最上面的動線示意圖（不照比例，畫布 800×300）：points 是點的位置、圖示（plane、lantern、street、gassho、castle）、名字 n、日期 s，
       有 r 的名字和日期改用 overview.route 的第 r 個；lines 是 [起點, 終點, 彎度, "route" 實線或 "link" 虛線]；bg 是背景的海和山，seas 是海的名字。
       換一趟旅行整塊重寫，刪掉就不畫 */
    routeArt: {
      label: "動線示意圖：小松機場、金澤、高山、合掌村、名古屋、中部機場",
      points: [
        { x: 82,  y: 168, ic: "plane",   n: "小松機場", s: "3/14 抵達" },
        { x: 235, y: 92,  ic: "lantern", r: 0 },
        { x: 478, y: 60,  ic: "street",  r: 1 },
        { x: 398, y: 186, ic: "gassho",  r: 2 },
        { x: 585, y: 218, ic: "castle",  r: 3 },
        { x: 722, y: 142, ic: "plane",   n: "中部機場", s: "3/23 回台" }
      ],
      lines: [[0, 1, -24, "route"], [1, 3, 34, "route"], [3, 4, 30, "route"], [4, 5, 30, "route"], [1, 2, -40, "link"]],
      bg: [{ cls: "cm-area-sea", d: "M0 0 H300 Q230 70 130 78 Q50 86 0 150 Z" }, { cls: "cm-area-sea", d: "M800 300 H640 Q660 262 716 262 Q770 262 800 214 Z" },
        { cls: "ic cm-f-hill", d: "M300 150 q26 -44 52 0 M338 150 q20 -32 40 0 M500 150 q26 -44 52 0 M540 150 q18 -30 36 0" }],
      seas: [{ x: 74, y: 48, size: 18, t: "日本海" }, { x: 742, y: 288, size: 15, t: "伊勢灣" }],
      caption: "不照比例。實線是移動，虛線是 3/15 高山一日往返。"
    },
    places: { list: [],
    /* 首頁「附近有什麼」：地點表裡有座標的地點照距離排 */
    around: { btn: "附近有什麼", lead: "排過的地點", title: "附近有什麼", hint: "地點表排過的地方，照距離排；點一下用 Google 地圖走過去。",
      locating: "正在抓位置…", noLoc: "抓不到位置，打開手機定位再試一次。", none: "3 公里內沒有排過的地點。", walk: "走路約 {m} 分", cancel: "關閉" } } },

  stay: {},

  /* ---------- 行程 ---------- */
  itinerary: {
    lead: "從行程總表掌握三組動線，再展開每天細項。",
    legend: "小標籤表示同行組別：春＝悠旅、鄉＝小聚、祈＝相逢。",
    tableHint: "僅另外標示分流與未定事項；點日期展開當天細項。",
    driveTotal: "全程開車約 {km} km、{t}（Google 地圖一般路況，不含停車、塞車和下雪）",
    dayDrive: "當天開車 {km} km · {t}",
    oneWay: "單程 ",
    navLabel: "導航",
    altLabel: "方案 {x}",
    /* 每天的 plan 是時間軸：t 時間（沒確定就不寫）、text、way 交通方式（下面 ways 的代號）、must 標「必去」、
       who 是哪幾組的事（groups 的 id；沒寫就是當天 crew 那幾組）。選了組別之後，別組的項目會變淡。
       只放已經確定或行程裡寫明的內容，沒有的時間不要補 */
    ways: { fly: "飛機", bus: "包車", car: "開車", walk: "步行" },
    mustLabel: "必去",
    /* 旅途中首頁最上面的「今天」卡 */
    todayCard: { today: "今天", tomorrow: "明天", yesterday: "昨天", back: "回今天", now: "現在", next: "下一個",
                 night: "今晚住", nightOf: "當晚住", map: "今天的地圖", mapOf: "這天的地圖", full: "看今天完整行程", fullOf: "看這天完整行程", route: "地點地圖", sos: "緊急電話",
                 off: "今天不在你們這組的行程裡", taxi: "給司機看的地址" },
    planNote: "時間軸只列已經確定的時間；沒寫時間的還沒定。",
    /* 當天路線地圖：時間軸「地點」欄有連到兩個以上的點才出現。{n} 換成數字 */
    /* 匯出 PDF 行程表（行程頁最上面的按鈕） */
    pdf: { btn: "🖨 匯出 PDF 行程表", title: "匯出 PDF 行程表", layout: "版型", one: "每天一頁", compact: "接著排（省紙）", parts: "要印哪些",
           cover: "封面插畫", summary: "行程總表", plan: "時間軸", route: "當天路線", detail: "每天的說明", qr: "每天附 QR code（掃了直接開那一天）",
           range: "哪幾天", mine: "只有我們這組的日子", all: "全部的日子", go: "產生 PDF", cancel: "取消", stay: "當晚", qrNote: "掃描看當天最新行程",
           hint: "按「產生 PDF」會跳出列印視窗，目的地選「另存為 PDF」。iPhone：分享 → 列印 → 再按一次分享存檔；Android：列印 → 儲存為 PDF。" },
    route: { title: "當天路線地圖", tabRoute: "路線", tabWalk: "逛街", walk: "步行約 {n} 分", far: "直線約 {n} 公里", note: "時間、距離用直線估算，實際以導航為準。", nav: "用 Google 地圖看路線" },
    /* 選家庭：第一次進站會問，之後記在手機上。選了哪一家，就知道是哪一組（people.families 的 group）、坐哪台車（people.cars 的 families） */
    team: { title: "你是哪一家？", text: "選了之後，倒數和行程會以你們那一組為主，名古屋的租車也會標出你們那台；別組的行程會變淡，還是看得到。之後可以從頁首換。",
            all: "先看全部", allShort: "全部", mine: "你們這組", myFam: "你們家", myCar: "你們這台", others: "不是你們這組的", whole: "全團", off: "這天不在你們這組的行程裡",
            /* 網站在 Cloudflare 上（有後端）時，選家庭要輸入家庭密碼；密碼跟待購清單、新增地點共用 */
            passFor: "輸入家庭密碼", back: "← 換一家" },
    /* 每天的內容在家人登入後才載入（Notion 與私人資料）；這裡只有日期，給倒數和沒登入時用 */
    days: [{ date: "3/14", wd: "日", crew: [], plan: [] }, { date: "3/15", wd: "一", crew: [], plan: [] }, { date: "3/16", wd: "二", crew: [], plan: [] }, { date: "3/17", wd: "三", crew: [], plan: [] }, { date: "3/18", wd: "四", crew: [], plan: [] }, { date: "3/19", wd: "五", crew: [], plan: [] }, { date: "3/20", wd: "六", crew: [], plan: [] }, { date: "3/21", wd: "日", crew: [], plan: [] }, { date: "3/22", wd: "一", crew: [], plan: [] }, { date: "3/23", wd: "二", crew: [], plan: [] }],
    ticketsTitle: "門票",
    remindersTitle: "出發前一起確認"
  },

  /* ---------- 美食 ----------
   * dishes：各地名物，kind 地點、when 日文名、title 中文名、text 說明
   * bookings：要訂位的餐，todo 是待確認事項。還沒排的餐不要先填
   */
  food: {
    lead: "三個地方各自的名物，和要先訂位的餐。人多的團體座位多半要預約，訂好了寫在這裡。",
    dishesTitle: "吃什麼",
    dishes: [
      { kind: "金澤", when: "かいせんどん", title: "海鮮丼", text: "近江町市場裡很多家，早一點去比較不用排。" },
      { kind: "金澤", when: "金沢おでん", title: "金澤關東煮", text: "一年四季都吃得到，車麩是招牌。" },
      { kind: "金澤", when: "じぶに", title: "治部煮", text: "鴨肉和麩一起燉，加賀料理的代表。" },
      { kind: "金澤", when: "金箔ソフト", title: "金箔霜淇淋", text: "東茶屋街一帶，拍照用。" },
      { kind: "高山", when: "飛騨牛にぎり", title: "飛驒牛握壽司", text: "三町老街邊走邊吃，很多店放在仙貝上給你拿著。" },
      { kind: "高山", when: "高山ラーメン", title: "高山拉麵", text: "細捲麵、醬油清湯，口味清淡，小孩也吃得來。" },
      { kind: "高山", when: "みだらし団子", title: "御手洗糰子", text: "高山版只沾醬油烤，不是甜的。" },
      { kind: "名古屋", when: "みそかつ", title: "味噌豬排", text: "炸豬排淋八丁味噌醬汁，名古屋最有名的一道。" },
      { kind: "名古屋", when: "ひつまぶし", title: "鰻魚飯三吃", text: "一碗分三次吃：原味、加蔥和山葵、倒高湯做茶泡飯。" },
      { kind: "名古屋", when: "手羽先", title: "手羽先", text: "甜辣醬烤雞翅，有些店偏辣，給小孩前先試一口。" },
      { kind: "名古屋", when: "きしめん", title: "基子麵", text: "又扁又寬的烏龍麵，名古屋站月台上就有。" },
      { kind: "名古屋", when: "天むす", title: "炸蝦飯糰", text: "小小一顆，適合當車上零食。" },
      { kind: "名古屋", when: "小倉トースト", title: "紅豆吐司", text: "咖啡店早餐（モーニング）常見，點飲料就附。" }
    ],
    bookingsTitle: "要訂位的餐",
    bookings: [
      { kind: "訂位", when: "3/15 午", title: "高山 · 飛驒牛午餐", who: ["spring", "village"],
        text: "{人大小:春鄉}，行程排 11:30–13:00，接在宮川朝市後面。",
        todo: "餐廳、{人:春鄉}團體座位、兒童餐點" }
    ],
    bookingsNote: "其他餐還沒排。決定要訂的餐廳加在這裡，寫人數、時間和訂位狀態。",
    comboTitle: "超商美食",
    comboLead: "民宿有廚房，但帶著小孩有些晚餐會懶得煮。LAWSON 的人氣單品和自組吃法各一張，點開放大看。",
    combos: [
      {
        img: "assets/food/lawson-top20.jpg",
        cap: "LAWSON 必吃單品 TOP20",
        picks: [
          "炸雞君（からあげクン）：榜首，一盒 5 塊，小孩一人一盒剛好。",
          "玉子燒三明治、水果三明治：移動日的早餐，不用加熱。",
          "惡魔飯糰：天婦羅花加醬汁拌飯，鹹香，大人當宵夜。",
          "生乳捲、巴斯克起司蛋糕：冰櫃裡的甜點，回民宿再吃。",
          "半熟蛋烏龍麵、天下一品拉麵：3 月北陸晚上冷，請店員加熱。"
        ]
      },
      {
        img: "assets/food/lawson-combos.jpg",
        cap: "LAWSON 超商神級組合 TOP20",
        picks: [
          "L 炸雞 ＋ 漢堡麵包 ＋ 起司片 → 炸雞漢堡。最好做，小孩接受度高。",
          "鹽飯糰 ＋ L 炸雞 ＋ 海苔片 → 炸雞飯糰。當隔天移動日的早餐或車上點心。",
          "銅鑼燒 ＋ 香草冰淇淋 → 冰淇淋銅鑼燒。孩子的甜點，不用加熱。",
          "烏龍麵 ＋ 關東煮料 ＋ 關東煮湯汁 → 關東煮烏龍麵。3 月北陸晚上冷，這個暖。",
          "炸雞塊杯 ＋ 白飯 ＋ 溫泉蛋 → 炸雞塊親子丼。一個人一份，分量夠。"
        ]
      }
    ],
    comboNote: "兩張都不是 LAWSON 官方排名，是網路整理的 2026 年版本，商品依店鋪與季節而異，到 2027 年 3 月不一定還買得到。加熱前確認包裝上的標示；有過敏的照包裝成分為準。需要噴槍的那幾組不要在民宿做。想把哪一樣帶回台灣，自己加進待購清單。"
  },

  /* ---------- 緊急 ----------
   * 只放公共電話與流程。這個網站是公開的，旅伴的手機、保單號碼不要放上來
   */
  emergency: {
    lead: "出事的時候打開這頁。電話都是公共號碼，點一下就能撥；旅伴的手機和各家的保險電話請自己存在手機裡。",
    callsTitle: "電話",
    calls: [
      { kind: "救護", when: "119", tel: "119", title: "救護車・火災",
        text: "日本免費。接通後先說「救急です」（要救護車），再說地址。地址見下方。" },
      { kind: "報警", when: "110", tel: "110", title: "警察",
        text: "車禍、被偷、護照遺失都打這支。" },
      { kind: "兒童", when: "#8000", tel: "#8000", title: "兒童夜間急診諮詢",
        text: "小孩半夜發燒、不知道要不要掛急診時打。只有日語，各縣開放時段不同。" },
      { kind: "旅客", when: "24 小時", tel: "050-3816-2787", title: "日本觀光局旅客熱線 050-3816-2787",
        text: "中文可以通，24 小時。生病、受傷、天災時問醫院和怎麼辦。" },
      { kind: "台灣", when: "急難", tel: "090-8794-4568", title: "台北駐大阪經濟文化辦事處 090-8794-4568",
        text: "愛知（名古屋）、石川（金澤）、岐阜（高山）都歸大阪辦事處管。這支只接急難，護照一般業務打上班時間的辦公室電話。" },
      { kind: "台灣", when: "24 小時", tel: "+886-800-085-095", title: "外交部緊急聯絡中心 +886-800-085-095",
        text: "辦事處聯絡不上時打這支，台灣的家人也可以代打國內的 0800-085-095。" }
    ],
    addressTitle: "給救護車、計程車看的地址",
    taxi: { pre: "この住所までお願いします。", hint: "點一下放大，給司機看" },
    clinicsTitle: "名古屋住處附近的小兒科",
    passportTitle: "護照遺失",
    passport: [
      "打 110 或到最近的警察局報遺失，拿到「受理番号」。沒有這個號碼，辦事處不能補發。",
      "打大阪辦事處急難電話，說明回台日期。趕不及補發護照時，改申請「入國證明書」，憑它搭機回台。",
      "準備兩吋照片、身分證或護照影本；出發前把護照資料頁拍照存在手機裡，會快很多。"
    ],
    /* 不能帶回台灣的東西。依據：防檢署「入境旅客攜帶常見動植物或其產品檢疫規定參考表」（2022/7/27 版）、關務署旅客須知（2026/12 更新） */
    ban: {
      title: "🚫 不能帶回台灣的東西",
      groups: [
        { t: "❌ 不能帶", list: [
          ["肉", "肉乾、香腸、火腿、肉鬆、含肉餡的餅和三明治", "真空包裝、煮熟的也不行。罰 1 萬到 100 萬元。"],
          ["蛋奶", "生蛋、半熟蛋、鮮奶"],
          ["水果", "所有新鮮水果"],
          ["植物", "種子、球根、鮮花、盆栽、新鮮蔬菜和菇", "要有日本的檢疫證明才行；帶土的一律不行。"],
          ["寵物", "含肉的貓狗飼料、零食"],
          ["菸", "電子煙、沒通過台灣審查的加熱菸", "罰 5 萬到 500 萬元。"]
        ] },
        { t: "⚠️ 有限量（每人）", list: [
          ["藥", "成藥每種 12 瓶（盒），合計 36", "錠狀、膠囊保健品另外算，一樣每種 12、合計 36。"],
          ["米茶", "米、茶葉各 1 公斤", "米要到檢疫櫃檯申報。"],
          ["酒菸", "酒 1.5 公升、捲菸 200 支", "酒滿 18 歲、菸滿 20 歲才能帶。"],
          ["眼鏡", "隱形眼鏡每種度數 60 片", "一個品牌、兩種度數為限。"]
        ] },
        { t: "✅ 可以帶", list: [
          ["吃的", "泡麵、起司、奶粉、不含肉的餅乾蛋糕、全熟蛋"],
          ["乾貨", "水果乾、炒過的堅果、乾海鮮、咖啡豆"]
        ] }
      ],
      note: "不確定就走紅線，到檢疫櫃檯問。出發前再看一次官網。",
      links: [
        { text: "防檢署旅客專區 ↗", href: "https://www.aphia.gov.tw/ws.php?id=10719" },
        { text: "關務署旅客須知 ↗", href: "https://web.customs.gov.tw/taichung/singlehtml/3148" }
      ]
    },
    phrasesTitle: "看病用的日文",
    phrasesNote: "點一句會放大，直接拿給對方看。",
    phrases: [
      ["救急車をお願いします。", "請幫我叫救護車。", "きゅうきゅうしゃをおねがいします。"],
      ["近くの病院を教えてください。", "請告訴我附近的醫院。", "ちかくのびょういんをおしえてください。"],
      ["子どもが熱を出しました。", "小孩發燒了。", "こどもがねつをだしました。"],
      ["小児科はありますか。", "有小兒科嗎？", "しょうにかはありますか。"],
      ["この子は＿＿にアレルギーがあります。", "這個孩子對＿＿過敏。", "このこは＿＿にアレルギーがあります。"],
      ["パスポートをなくしました。", "我的護照不見了。"]
    ],
    phraseGroupsTitle: "旅途常用日文",
    phraseGroupsNote: "點一句會放大，拿給店員看；按 🔊 念出來，按 ☆ 收藏。＿＿的地方用手指著食物或寫給對方看。",
    sayFav: "★ 收藏", sayFavNone: "按句子右邊的 ☆，常用的會收在這裡（記在這支手機上）。", saySpeak: "念出來", sayStar: "收藏這句",
    phraseGroups: [
      { t: "點餐", list: [
        ["メニューをください。", "請給我菜單。"],
        ["子ども用の椅子はありますか。", "有兒童椅嗎？", "こどもようのいすはありますか。"],
        ["取り皿をください。", "請給我小碟子。", "とりざらをください。"],
        ["これをください。", "我要這個。"],
        ["お会計をお願いします。", "麻煩結帳。", "おかいけいをおねがいします。"]
      ] },
      { t: "過敏・口味", list: [
        ["＿＿のアレルギーがあります。", "我對＿＿過敏。"],
        ["＿＿は入っていますか。", "裡面有＿＿嗎？", "＿＿ははいっていますか。"],
        ["辛くないですか。", "會辣嗎？", "からくないですか。"]
      ] },
      { t: "購物・退稅", list: [
        ["免税でお願いします。", "我要辦免稅。", "めんぜいでおねがいします。"],
        ["クーポンを使えますか。", "可以用優惠券嗎？", "クーポンをつかえますか。"],
        ["袋をください。", "請給我袋子。", "ふくろをください。"],
        ["カードは使えますか。", "可以刷卡嗎？", "カードはつかえますか。"]
      ] },
      { t: "問路", list: [
        ["トイレはどこですか。", "廁所在哪裡？"],
        ["駅はどちらですか。", "車站往哪邊走？", "えきはどちらですか。"],
        ["ここに行きたいです。", "我想去這裡。（同時給對方看地圖）", "ここにいきたいです。"]
      ] },
      { t: "帶小孩", list: [
        ["授乳室はありますか。", "有哺乳室嗎？", "じゅにゅうしつはありますか。"],
        ["おむつを替える場所はありますか。", "有換尿布的地方嗎？", "おむつをかえるばしょはありますか。"],
        ["ベビーカーで入れますか。", "推嬰兒車可以進去嗎？", "ベビーカーではいれますか。"]
      ] }
    ],
    links: [
      { text: "外交部領事事務局：旅外急難救助 ↗", href: "https://www.boca.gov.tw/np-49-1.html" },
      { text: "台北駐大阪經濟文化辦事處 ↗", href: "https://www.roc-taiwan.org/jposa/post/13.html" },
      { text: "日本觀光局旅客熱線 ↗", href: "https://www.japan.travel/en/plan/hotline/" }
    ]
  },

  /* ---------- 購物頁（網址仍是 #coupon）：加總換算、退稅、優惠券 ---------- */
  coupons: {
    lead: "結帳前用得到的都在這頁：商品加總換成台幣、看能不能退稅、給店員看的日文，還有各店給外國旅客的優惠券（可以跟退稅疊加）。",
    fx: { title: "日圓換算", rate: 0.21,
          live: "{d} 的匯率，自動更新", liveNone: "抓不到今天的匯率，先用 {r}", liveOwn: "這是你自己改的。", liveBack: "改回 {d} 的 {r}",
          note: "匯率是市場中間價，一天更新一次；刷卡或換現鈔會貴一點，可以改成自己的匯率（記在這支手機上）。退稅門檻是同一天同一家店未稅 5,000 日圓，見下面「退稅」。" },
    /* 退稅（2026/11/1 起的新制）。依據：觀光廳「旅行者向けよくある質問（リファンド方式）」、Cash Japan 中部機場據點頁（2026/12 查）；退到哪張卡：林氏璧 Threads 整理（2026/12） */
    /* 待購清單：內容在 Notion「待購清單」表（同步進 notion-data.js，網站在 Cloudflare 上時再用 /api/shopping 即時讀寫）。
       這裡只放文字；list 是還沒同步過時的備用，空的就好 */
    shopping: {
      lead: "店家：介紹、退稅、哪天順路。待購清單：大家想買的東西，按「我要買」湊團購，按「給店員看」放大日文和圖片。",
      empty: "還沒有東西。按下面的「推薦一樣商品」，或在 Notion「待購清單」加一列。",
      all: "全部", mine: "我們家要買的", hideMine: "隱藏我們家要買的", hideBought: "隱藏已買",
      /* 逛街頁店家（render.js 的 shopCards）：店家介紹、退稅讀 Notion「店家」表 */
      byShop: { item: "待購清單", shop: "店家", buy: "大家推薦 {n} 樣", mine: "・我們家選了 {n} 樣", buyNone: "還沒有人推薦", noTax: "退稅還沒查到，結帳時問店員", cashYes: "中部可領現金", cashNo: "中部領不到現金", noShop: "還沒填店家", noStore: "沒有符合篩選的店家。", noStoreDay: "這天白天的行程附近（800 公尺內）沒有清單上的店，住處旁邊的看「🏨 住處附近」。",
        /* 行程有沒有排到（render.js 的 tripOf）：地點表的分店離當天行程的點直線 800 公尺內算順路，離住處 800 公尺內算住處附近 */
        areaLabel: "地區", areaNone: "沒登錄", dayLabel: "日期", homeLabel: "🏨 住處附近",
        kindIcon: { "藥妝": "💊", "服飾": "👕", "內衣": "👙", "雜貨": "🧺", "廚房": "🍳", "家電": "🔌", "母嬰": "🍼", "玩具": "🧸", "百貨・商圈": "🏬", "伴手禮": "🎁" },
        tripOn: "行程有排", tripNear: "{b}・<span>離{n} {d}</span>", tripIn: "{b}・<span>就在 {n}</span>", tripSame: "同一間", tripMap: "地圖：{n}", tripNo: "還沒排進行程", tripUnknown: "沒登錄分店，不知道順不順路",
        dist: "📍 算離我多遠（照距離排）", far: "約 {d}", missed: "2 公里內沒有", map: "🗺 地圖", mapMore: "🗺 找其他分店", distBusy: "查第 {i} / {n} 家的分店…", locating: "抓位置中…", noLoc: "抓不到位置，到設定允許這個網站使用定位再試一次" }, hideNobody: "隱藏沒人要買的", morePics: "共 {n} 張\n點開看", none: "沒有符合篩選的商品。", catLabel: "分類", shopLabel: "店家",
      /* 首頁「我在店裡」：q 是店家在日本的搜尋名稱（查附近有沒有分店用），左邊的店家名稱跟 Notion「店家」欄一樣；沒列的直接用店家名稱查 */
      near: {
        btn: "附近的店", lead: "選店家，直接列出大家推薦在這家買的東西", title: "你在哪一家店？", hint: "點一下看這家店的退稅和大家推薦的東西。",
        /* 我在這家店：直接猜最近的一家（render.js 的 guess），按鈕上寫店名、距離、要買幾樣、退稅 */
        hereBtn: "我在這家店", hereIdle: "點一下找你在哪家店",
        hereState: { idle: "點一下找你在哪家店", busy: "找你在哪家店…", none: "300 公尺內沒有清單上的店，點一下自己選", noloc: "抓不到位置，點一下自己選" },
        hereFar: "約 {d}", hereBuy: "大家推薦 {n} 樣", hereMine: "・我們家選了 {n} 樣", hereFee: "退稅手續費 {f}", hereCashYes: "中部可領現金", hereCashNo: "中部領不到現金",
        locating: "正在找附近的店…", here: "你附近", noLoc: "抓不到位置，直接選吧。", noMatch: "附近 300 公尺內沒有清單上的店，直接選吧。", busy: "查附近店家的服務暫時很忙，直接選吧。",
        none: "待購清單裡還沒有填店家的商品。", zero: "還沒有人推薦", cancel: "取消", skip: ["待確認", "其他"], missed: "2 公里內沒查到", mine: "我們家", all: "共",
        /* 選了店之後的畫面（render.js 的 storeView）：退稅內容在 Notion「店家」表 */
        tax: { title: "退稅", co: "退稅公司", coNone: "還沒查到，看收據上印哪一家", coHow: "怎麼登錄", fee: "手續費", feeNone: "還沒查到，結帳時問店員", cash: "中部領現金", cashYes: "✓ 機場 Cash Japan 領得到（扣約 10%）", cashNo: "✕ 領不到，只能退到卡",
          tip: "提醒", gate: "門檻", gateText: "同一天未稅 ¥5,000，帶護照", more: "退稅細節 →", notThis: "不是這家？換一家店",
          items: "大家推薦在這家買的（{n} 樣）", noItems: "還沒有人推薦在這家買的東西。", mine: "我們家要", who: "{n} 家要", open: "看完整待購清單 →", back: "← 換一家店" },
        q: { "唐吉軻德": "ドン・キホーテ", "松本清": "マツモトキヨシ", "大國": "ダイコクドラッグ", "無印良品": "無印良品",
          "bic camera": "ビックカメラ", "UNIQLO": "ユニクロ", "GU": "ジーユー", "西松屋": "西松屋", "玩具反斗城": "トイザらス",
          "Outlet 長島": "ジャズドリーム長島", "3COINS": "スリーコインズ", "大須商店街": "大須商店街" }
      }, price: "參考價", addPhoto: "照片上傳中…", photoPick: "📷 拍照或選照片", photoAgain: "📷 換一張", photoDrop: "不要照片", photoMore: "📷 再加照片", photoDel: "刪掉這張照片", delItem: "刪除這樣商品", delItemAsk: "確定刪除這樣商品？（會移到 Notion 的垃圾桶，30 天內可以救回）", delPhotoAsk: "確定刪掉這張照片？（存檔後才會真的刪）", delNewAsk: "不要這張照片？", editBtn: "✏️ 編輯", recBtn: "💴 記帳", editTitle: "修改商品", editSave: "存檔", editCancel: "取消", aiTip: "先拍照：會自動看包裝，幫你填好品名、日文名和分類，填錯可以再改。", aiBusy: "🔍 正在看照片，自動填品名…", aiDone: "已自動填好，請確認一下再送出。", aiNone: "看不出是什麼商品，請自己填。", photoFail: "照片讀不出來，換一張再試。",
      wantBtn: "我要買", wantOf: "要買：", wantNone: "還沒有人要買", fams: "家",
      staff: "給店員看", staffPre: "こちらの商品を探しています。", bought: "已買", by: "推薦", added: "新增",
      pickFam: "要按「我要買」或推薦商品，先在右上角選你們家。",
      pass: "家庭密碼", passHint: "家庭密碼在 LINE 群組問，輸入一次就會記在這支手機上。", passOk: "確定", passWrong: "密碼不對，再輸入一次。",
      fail: "沒有存成功，請稍後再試。",
      offline: "現在顯示的是上次同步的內容（沒有網路）。連上網就能按「我要買」和推薦。",
      staleAt: "沒有網路，顯示的是這支手機 {t} 存的清單。",
      waitFresh: "還在抓最新的清單（或現在沒有網路），抓到才能修改，免得蓋掉別人剛改的。",
      add: "＋ 推薦一樣商品（拍照會自動辨識）", addSend: "送出", addAlso: "我們家也要買", addDone: "已加進清單。",
      f: { name: "品名（必填）", ja: "日文名（給店員看）", cat: "分類（選一個）", shop: "哪裡買（可複選）", shopNew: "其他店家：打字新增", catNew: "其他分類：打字新增", date: "預計哪天", price: "參考價格（日圓）", photo: "商品照片", url: "商品頁網址", note: "備註" },
      cats: ["藥妝", "服飾", "內衣", "雜貨", "廚房", "家電", "母嬰", "玩具", "伴手禮", "其他"],
      list: []
    },
    tax: {
      title: "退稅（2026/11 起新制）",
      lead: "先付含稅價，回程在機場確認東西有帶走，再退消費稅（一般 10%、食品 8%）。",
      /* 資訊圖卡排法：三步流程、門檻、手續費、退到哪張卡、別踩雷 */
      flow: [
        { icon: "🛍️", when: "在店裡", title: "付含稅價、給護照", text: "護照或 VJW 免稅 QR 都行，照店員說的登錄退款" },
        { icon: "🛂", when: "回程機場", title: "托運前先掃護照", text: "手續機綠燈就完成，紅燈給海關看東西" },
        { icon: "💴", when: "之後", title: "等退款", text: "退到信用卡，或在機場 Cash Japan 領日圓" }
      ],
      gate: { k: "退稅門檻", big: "¥5,000", unit: "未稅", rows: ["同一天・同一家店・同一本護照", "含稅約 ¥5,500・食品 ¥5,400", "百貨有統一免稅櫃檯：不同店可以合計"] },
      feeTitle: "🧾 退稅公司：要不要裝 APP、手續費、領現金",
      /* 中部機場領現金：只有 Cash Japan（官網據點頁），收 J-TaxRefund、JPrefund、Global Blue，不收 PIE VAT（官網合作名單） */
      cashLines: [["中部機場領現金", "只有 Cash Japan 機台，約扣退稅金額的 10%。"], ["順序", "托運前先掃護照 → 過出境 → 去機台領。"], ["哪一家", "通常一家店只用一家，店家決定；商場裡的店可能不同，看收據上印的。"]],
      cashMark: { y: "💴 可領現金", n: "✕ 只能退到卡", q: "領現金還沒查到" },
      /* 手續費依據：Threads 網友整理的「日本五大退稅系統手續費」圖（2026/12，圖上標 AI 內容）。圖上是未稅價的 %，這裡乘 10 換成稅額的 %，跟記帳頁的手續費欄同一個算法。
         領現金依據：Threads 網友整理的「日本退稅現金機台樹狀圖」（2026/12，圖上標 AI 內容）；圖上寫 AEON Mall 中部領不到，但 Cash Japan 官網有收 JPrefund，所以列還沒查到 */
      /* rows：[店家, 手續費, 領現金 y／n／q, logo 檔名, 沒 logo 的日文字樣, 字樣顏色] */
      /* app：tag 有沒有 APP、how 怎麼登錄、warn 提醒、cash 領現金要注意什麼、官網。依據（2026/12 查）：PIE VAT、J-TaxRefund 官網；JPrefund、Global Blue 和期限是 jptaxrefund.com、林氏璧整理的 */
      fees: [
        { co: "J-TaxRefund", sub: "服飾、藥妝、電器",
          app: { tag: "🌐 沒有 APP，用網頁", how: "買完掃收據或店裡的 QR，登錄護照和退到哪張卡；買的隔天起 180 天內要登錄完。", warn: "App Store 那個「J-Tax Refund」是別家公司的，不要裝。", href: "https://j-taxrefund.com/", link: "J-TaxRefund" },
          rows: [["唐吉訶德", "0", "y", "Don quijote logo.svg"], ["Bic Camera", "0", "y", "BICCAMERA logo.svg"], ["大國藥妝", "0", "y", "Daikoku Drug Logo.png"], ["鶴羽", "0", "y", "Tsuruha Drug Logo.png"],
            ["Sun Drug", "0", "y", "", "サンドラッグ", "#e60012"], ["松本清", "約 3.3%", "y", "", "マツキヨ", "#1d50a2"], ["Cocokara", "約 3.3%", "y", "", "ココカラ", "#e4007f"],
            ["UNIQLO", "約 10%", "q", "UNIQLO logo (Japanese).svg"], ["GU", "約 10%", "q", "GU logo.svg"], ["無印良品", "約 13%", "q", "MUJI logo.svg"], ["寶可夢中心", "約 15%", "q", "", "ポケセン", "#d7332a"]] },
        { co: "Smart Detax／JPrefund", sub: "雜貨、服飾、保養品",
          app: { tag: "🌐 沒有 APP，用網頁", how: "買完掃店家給的 QR，登錄護照、自拍、選退到哪張卡；200 天內要登錄完。", cash: "要領現金：掃護照前先上網選「機場領現金」，掃完就不能改。", href: "https://jprefund.com/", link: "JPrefund" },
          rows: [["3COINS", "每張 ¥320", "n", "", "3COINS", "#3e3a39"], ["阿卡將本舖", "約 12%", "q", "Akachan Honpo Logo.png"], ["思夢樂", "10–35%", "q", "Shimamura logo.svg"], ["FANCL", "10–35%", "q", "FANCL Corporation logo.svg"],
            ["MURASAKI SPORTS", "10–35%", "q", "", "ムラサキ", "#5b3a8c"], ["PARCO", "還沒查到", "n", "Parco logo.svg"], ["AEON Mall", "還沒查到", "q", "AEON MALL logo.svg"]] },
        { co: "PIE VAT", sub: "Outlet、戶外用品、購物中心",
          app: { tag: "📱 要裝 APP", how: "出發前先裝「PIE VAT」，傳護照、自拍、綁卡；買的當天在店裡掃 QR（或輸入 6 位數字）、拍收據。", href: "https://pievat.com/tourists/how-to", link: "下載 PIE VAT" },
          rows: [["LaLaport", "約 15%", "n", "ららぽーと.svg"], ["長島 Outlet", "約 15%", "n", "Mitsui outlet park.svg"], ["mont-bell", "20–30%", "n", "Mont-bell company logo.svg"]], note: "另外加提領費，合計約 18–34%" },
        { co: "Global Blue", sub: "百貨、精品、電器",
          app: { tag: "📱 有 APP，不一定要裝", how: "在退稅櫃檯照店員說的辦；想自己綁卡、查進度，裝「Global Blue – Shop Tax Free」或用官網。", href: "https://www.globalblue.com/en/shoppers", link: "Global Blue" },
          rows: [["高島屋", "約 23%", "y", "Takashimaya-Logo.svg"], ["大丸松坂屋", "最多約 23%", "y", "Daimaru Logo full.svg"], ["三越伊勢丹", "沒公開", "y", "Isetan Mitsukoshi Holdings logo.svg"], ["阪急", "還沒查到", "y", "", "阪急百貨店", "#2f6b4f"],
            ["Yodobashi", "沒公布", "y", "ヨドバシカメラ.svg"], ["杉藥局", "看店家公告", "y", "Sugi Pharmacy Logo.png"]] }
      ],
      feeNote: "百分比是從退的稅裡扣多少。手續費是 0 的店，退到卡比領現金划算。網友整理的參考值（2026/12），實際以結帳時店員說的和機台為準。",
      payTitle: "退到哪張卡",
      pay: [
        ["good", "日幣雙幣卡", "拿回全額日幣，最划算"],
        ["bad", "Global Blue → 一定退 JCB", "退 VISA／Master 會用很差的匯率換台幣，少約 10%（高島屋、大丸常用）"],
        ["bad", "雙幣卡退 Global Blue 也可能被扣", "網友實測永豐、中信少約 5%，兆豐拿回全額（案例還不多）"],
        ["bad", "退 VISA 未滿 ¥2,000", "J-TaxRefund 會扣約 ¥110；唐吉訶德目前幫你吸收"],
        ["tip", "專門一張卡退稅", "額度低、平常不用，各家都綁它；綁完可以關海外交易。網友實測關了還退得進來：玉山、富邦、台新、永豐、國泰世華、星展"],
        ["tip", "推薦的退稅卡", "玉山熊本熊卡、玉山 JCB 雙幣卡（又是 JCB 又是雙幣）"]
      ],
      payNote: "付現金、交通卡、PayPay 都能退到卡上；付的卡跟退的卡可以不同，但都要是護照本人的。綁卡大多要輸入卡片背面 3 碼，不用的有：Global Blue、Ocean、Smaregi。",
      warnTitle: "別踩雷",
      warns: [
        ["🍬", "免稅品不能先吃、先用", "少一件，整張收據不退"],
        ["🧾", "會用的跟帶回家的分開結帳", "零食、藥妝另外一張"],
        ["🧴", "大瓶液體先掃再托運", "托運後就不能辦"],
        ["👨‍👩‍👧", "家人的可以用一本護照結", "東西由那個人帶出境"],
        ["📅", "買完 90 天內出境", "出境那天辦確認"],
        ["⏰", "回程提早到機場", "買的東西放身邊，別先托運"],
        ["📱", "用 VJW 查免稅紀錄", "Visit Japan Web「退稅」頁隨時看"],
        ["🛃", "海關抽查機率不大", "但東西要拿得出來給看"]
      ],
      /* 日圓換算下面的退稅試算：rate 是消費稅率；門檻是未稅 5,000，所以含稅門檻＝5,000×(1+稅率) */
      calc: {
        hint: "一件商品一格，照標價填。標的是未稅價，點那格的「含稅」切成「未稅」；食品飲料點「一般 10%」切成「食品 8%」。合計會一起看能不能退稅",
        tag: [
          ["含稅", "標價旁寫「税込」「税込価格」"],
          ["未稅", "寫「税抜」「本体価格」「免税価格」或「＋税」，填完點那格的「含稅」切成「未稅」"],
          ["兩個都有", "看你填的那個數字旁邊寫哪個；沒寫的通常是含稅（日本規定標價要標含稅）"]
        ],
        short: "未稅合計 ¥{u}，還差 ¥{n} 才到退稅門檻（同一天同一家店可以合計）",
        fee: 0,
        ok: "未稅合計 ¥{u}，最多退 ¥{b}（NT$ {t}）",
        cash: "手續費各店不同：唐吉訶德、Bic Camera（退信用卡）不扣，高島屋扣稅額的 23%"
      },
      phrasesTitle: "給店員看的日文",
      phrasesNote: "點一句會放大，直接拿給店員看。",
      phrases: [
        ["免税でお願いします。", "我要辦免稅。（同時拿出護照）", "めんぜいでおねがいします。"],
        ["消耗品は別にお会計をお願いします。", "消耗品（零食、藥妝）請分開結帳。", "しょうもうひんはべつにおかいけいをおねがいします。"],
        ["クレジットカードへの返金はできますか。", "可以退到信用卡嗎？", "クレジットカードへのへんきんはできますか。"],
        ["空港で現金で受け取れますか。", "可以在機場領現金嗎？", "くうこうでげんきんでうけとれますか。"]
      ],
      /* 中部機場這樣走：依據中部機場官網「退稅制度」頁（2026/11/1 修訂）。pic 是 render.js 畫的插圖（照官網照片畫的）；
         photos 是官網上的實拍照片，只用連結開新分頁（官網使用須知：可以連結，不能轉載或內嵌顯示） */
      airTitle: "中部機場這樣走",
      airNote: "插圖照著中部機場官網的照片畫；按「📷 實拍」看官網照片。每個航廈的路線圖在官網，第幾航廈看機票。", airPhoto: "📷 實拍：",
      airLink: { t: "中部機場官網：實拍照片、路線圖", href: "https://www.centrair.jp/tzh/taxrefund/" },
      air: [
        { pic: "kiosk", photos: [["自助機", "https://www.centrair.jp/assets/img/taxrefund/img-photo-01.png"]], where: "出發大廳・報到前", title: "海關自助機掃護照", lines: [["找", "藍白色直立機台，柱子上寫 TAX REFUND"], ["第 1 航廈", "國際線報到櫃檯前方"], ["第 2 航廈", "報到櫃檯旁的 CIQ 資訊區"], ["人多", "也可以用 VJW 在手機上辦"]] },
        { pic: "judge", photos: [["判定畫面", "https://www.centrair.jp/assets/img/taxrefund/img-photo-02.png"], ["海關確認", "https://www.centrair.jp/assets/img/taxrefund/img-photo-03.png"]], where: "機台上", title: "看判定：GREEN 或 RED", lines: [["GREEN", "完成，直接去報到"], ["RED", "到旁邊的海關確認區，給人員看護照和買的東西"]] },
        { pic: "counter", where: "報到櫃檯", title: "報到、托運行李", lines: [["順序", "確認完才托運；托運了就不能辦"], ["行李", "確認過的東西可以放進托運"]] },
        { pic: "cash", photos: [["退稅機", "https://www.centrair.jp/assets/img/taxrefund/img-photo-04.png"]], where: "過出境審查後", title: "Cash Japan 領現金", lines: [["找", "白色機台、藍色螢幕寫 CASH JAPAN"], ["第 1 航廈", "免稅店區：自助機在出境審查出來附近，人工櫃檯在 20 號登機口附近"], ["第 2 航廈", "出境審查出口（只有自助機）"], ["只給", "日圓；選退到信用卡的不用來"]] },
        { pic: "qr", where: "領完現金", title: "沒退到的、剩下的日幣", lines: [["拍照", "機器上的免稅表單，看哪幾筆沒退到"], ["沒退到", "掃收據上的 QR code，上網退到信用卡"], ["剩日幣", "在免稅店區花掉"]] }
      ],
      checkTitle: "回程那天的退稅清單",
      checkNote: "回程那天，首頁的今天卡也會出現這份清單；打勾記在這支手機上。也可以用 Visit Japan Web 在出發大廳線上辦，要先登錄好護照。",
      check: [
        "收據、護照、免稅買的東西放手提行李",
        "到機場先別托運，先去出發大廳的海關自助機（KIOSK）",
        "掃護照：GREEN 完成；RED 到旁邊的海關確認區給人員看東西",
        "確認完才去報到、托運行李（過了出境就不能回來補辦）",
        "要領現金：過出境審查後找 Cash Japan 退稅機",
        "免稅表單拍照；沒退到現金的，掃收據 QR code 上網退到信用卡"
      ],
      cashTitle: "機場領現金（Cash Japan）",
      cash: [
        { kind: "第 1 航廈", when: "過出境後", title: "Cash Japan 自助機＋人工櫃檯", text: "在免稅店區：自助機在出境審查出來附近，人工櫃檯在 20 號登機口附近。自助機一次最多 10 萬日圓，超過找櫃檯。" },
        { kind: "第 2 航廈", when: "過出境後", title: "Cash Japan 自助機", text: "出境審查出口，只有自助機，一次最多 10 萬日圓。" }
      ],
      cashNote: "只收 Global Blue、J&J Tax Free、JPrefund 這幾家退稅業者經手的單據（買的時候店員會說是哪家）。現金只給日圓，可能會扣手續費；不想被扣，就在店裡選退到信用卡。中部機場的領現金機器在過了出境審查之後（中部機場官網寫的）；開放時間看航班。",
      links: [
        { t: "觀光廳：旅客常見問題（日文）", href: "https://www.mlit.go.jp/kankocho/tax-free/page01_000001_00023.html" },
        { t: "中部機場：退稅手續（英文）", href: "https://www.centrair.jp/en/taxrefund/index.html" },
        { t: "Cash Japan：機場現金退稅", href: "https://www.cashjapan.com/zh-tw/get-your-refund/" }
      ]
    },
    howTitle: "怎麼用優惠券",
    how: [
      "結帳前先跟店員說要用優惠券。等他開始刷商品才拿出來，多半就來不及了。",
      "現場用手機開官網頁面，不要用截圖。條碼是動態的，截圖通常不被接受。",
      "唐吉訶德的券要用日本網路掃 QR，依消費金額選 5% 或 7% 產生動態條碼，連同護照給店員掃。用過一次之後可能打不開，換一個瀏覽器再開。",
      "EDION 的券有兩個條碼，結帳時兩個都要掃才算。",
      "優惠券折扣不影響退稅，兩者可以疊加。但一張券只能用一種折扣，不能再和店內特價並用。",
      "酒類、菸、遊戲主機、Apple 商品、單品 10 萬日圓以上的商品，多半不在折扣範圍。"
    ],
    listTitle: "各店優惠券", whereHead: "名古屋在哪",
    list: [
      { shop: "唐吉訶德", off: "免稅 ＋ 滿 1 萬日圓 5%、滿 3 萬日圓 7%", where: "榮、名古屋站周邊",
        url: "https://livejapan.com/public/operation/coupon/donki/en.html",
        img: "assets/coupons/donki-steps.jpg", imgLabel: "取得步驟",
        note: "券要用日本網路掃 QR 產生動態條碼；用過一次可能打不開，換瀏覽器再開。" },
      { shop: "愛電王 EDION", off: "免稅 ＋ 家電相機手錶 7%、藥妝食品 5%", where: "市區各處",
        url: "https://livejapan.com/public/operation/coupon/edion/en.html",
        img: "assets/coupons/edion.jpg", imgLabel: "券圖 · 有效至 2027/12/31",
        note: "結帳要掃兩個條碼：①カウントJAN 與 ②値引JAN，缺一不算。" },
      { shop: "松坂屋・大丸", off: "滿 3,000 日圓 5%，食品、餐廳、咖啡廳除外", where: "松坂屋名古屋店（榮）",
        url: "https://dmdepart.jp/fl/coupon/j/",
        img: "assets/coupons/daimaru-matsuzakaya.jpg", imgLabel: "券圖 · 有效至 2027/8/31",
        note: "購物與退稅時都要出示，並帶本人護照。" },
      { shop: "Alpen 運動用品", off: "免稅 ＋ 5%", where: "Alpen NAGOYA（榮）",
        url: "",
        img: "assets/coupons/alpen.jpg", imgLabel: "券圖 · 有效至 2027/6/30",
        note: "官方券頁失效，改用這張。促銷編號 20000682，日本籍人士不適用。" },
      { shop: "BicCamera", off: "免稅 ＋ 3～7%", where: "名古屋站西口",
        url: "https://livejapan.com/public/operation/coupon/biccamera/en.html",
        img: "", note: "手上那張紙本效期到 2026/12/31，出發時已過期，用官方券頁。" },
      { shop: "Sundrug", off: "免稅 ＋ 3～7%", where: "市區各處",
        url: "https://livejapan.com/public/operation/coupon/sundrug/en.html",
        img: "", note: "同上，紙本效期到 2026/12/31，用官方券頁。" },
      { shop: "近鐵百貨", off: "5%", where: "名古屋站（近鐵百貨）",
        url: "https://livejapan.com/public/operation/coupon/kintetsudepartmentstore/en.html",
        img: "", note: "" }
    ],
    listNote: "官方券頁是店家即時維護的，不會過期失效；券圖存在站內，離線也打得開，點開可放大。兩者都在的店家，現場先試官方券頁，打不開再用圖。折扣級距與適用店鋪以各官網當下顯示為準，出發前一週再確認一次。另外常見的 LAOX 券只限秋葉原總店、ANA 免稅店券只限羽田與成田，這趟走中部機場與小松，兩種都用不到，所以沒收進來。",
    whenTitle: "哪幾天用得到",
    when: [
      "3/19 榮商圈：松坂屋名古屋店、Alpen NAGOYA、唐吉訶德都在這一區。",
      "3/21 商場日：LaLaport 或 AEON 裡的家電與藥妝櫃位可留意 EDION、Sundrug。",
      "3/22 輕鬆採買：名古屋站的近鐵百貨與 BicCamera 名古屋站西店。"
    ]
  },

  /* ---------- 行前 ---------- */
  prep: {
    lead: "三月的北陸還在冬天的尾巴。先看氣溫決定行李，再把清單一項一項打勾。",
    source: "気象庁 平年值 1991–2020",
    weather: [
      { place: "金澤",   ll: [36.578, 136.648], tag: "3/14 — 3/17", fc: "https://www.jma.go.jp/bosai/forecast/#area_type=class10s&area_code=170010", hi: "11.6°", lo: "3.4°",  note: "月均溫 7.3℃ · 月降水約 120mm。雨雪都多，旬間由 5℃ 升到 9℃。" },
      { place: "高山",   ll: [36.146, 137.252], tag: "3/15 一日遊",  fc: "https://www.jma.go.jp/bosai/forecast/#area_type=class10s&area_code=210020", hi: "9.8°",  lo: "−1.6°", note: "月均溫 3.4℃ · 月降雪約 29cm，最深積雪約 18cm。當冬天準備。" },
      { place: "名古屋", ll: [35.17, 136.882], tag: "3/17 — 3/23", fc: "https://www.jma.go.jp/bosai/forecast/#area_type=class10s&area_code=230010", hi: "14.5°", lo: "4.6°",  note: "月均溫 9.2℃ · 月降水約 116mm。全程最暖的一段。" }
    ],
    forecastNote: "上面是 30 年平均。出發前一週點各地的「氣象廳預報」看實際天氣，日本氣象廳的週間預報最多看到 7 天。",
    /* 未來一週預報：打開網頁時向 Open-Meteo 查，查不到整區不顯示。經緯度在上面 weather 的 ll */
    weekTitle: "未來一週", weekSource: "Open-Meteo", weekOpen: "看未來一週預報", weekClose: "關閉", weekLoading: "查詢中…", weekFail: "現在查不到預報，稍後再試。",
    weekNote: "從今天起七天的當地預報。預報最多只看得到未來 16 天，所以要到 3 月初才會出現旅行那幾天；落在旅行期間的日子會加黃框。",
    clothingTitle: "穿衣建議",
    clothing: "日夜溫差約 8℃，用可疊穿的方式處理：發熱衣＋薄毛衣或刷毛＋防風外套，白天熱了脫一件就好。3/15 高山一日遊要當冬天準備 — 高山三月平均最低 −1.6℃，月降雪約 29cm，最深積雪約 18cm，圍巾手套毛帽和防水鞋帶上，小孩再多一組替換衣物與暖暖包。北陸三月雨雪都多（金澤月降水約 120mm、名古屋約 116mm），輕便雨衣比傘好用，尤其小孩。名古屋比金澤暖約 2℃，最後幾天可以少穿一層。",
    resetAsk: "確定把打包清單全部清掉重來？",
    /* 行前清單（出發前確認、出發手續、打包清單共用）：項目在 Notion「行前清單」，網站上可以加 */
    list: { confirmed: "已確認 {n} / {t}", doneOf: "已完成 {n} / {t}", skipped: "（{n} 項不需要）", team: "全團一起", each: "各家自己勾", by: "{f} 加的", see: "看細節",
            skip: "不需要", unskip: "改回需要", del: "刪除", delAsk: "確定刪掉這一項？全團都會看不到。", addPh: "加一項…", group: "放在哪一組", add: "加",
            teamAsk: "全團一起（一個人做完就算）", fail: "沒加成功，稍後再試" },
    packingNote: "登入並選了家庭後，打勾會同步給同一家的手機，每一項可以標「不需要」，最下面可以加項目，全團都看得到；沒登入時只記在這支手機上。加到主畫面：iPhone 用 Safari 按「分享」→「加入主畫面」；Android 用 Chrome 按右上角選單 →「加到主畫面」。",
    packing: [
      ["01", "證件・手續", ["護照（效期六個月以上）", "Visit Japan Web 入境與報稅 QR", "機票訂位編號與航班資料", "住宿確認信（金澤、名古屋）", "台灣駕照正本＋日文譯本＋護照，三樣一起帶（名古屋租車；台灣的國際駕照在日本不能用，譯本向監理站申請）", "海外旅遊保險"]],
      ["02", "衣物 · 三月北陸", ["防風防水外套", "發熱衣與可疊穿的薄毛衣或刷毛", "圍巾、手套、毛帽", "防水好走的鞋", "輕便雨衣（比傘好用，尤其小孩）", "暖暖包"]],
      ["03", "小孩", ["替換衣物多一組（高山那天）", "兒童安全座椅需求先跟租車確認", "常備藥與健保卡影本", "水壺與車上零食", "樂高樂園票券與入園資料"]],
      ["04", "電子・電源", ["日本插座轉接頭", "行動電源每人最多 2 個，隨身不可托運；機上不能用也不能充（2026 年 4 月起新規）", "充電線與多孔充電器", "車用充電器（插點菸座）＋充電線，每台車一組", "網卡或漫遊方案", "相機與記憶卡"]],
      ["05", "其他", ["常備藥品", "日圓現金", "交通 IC 卡", "輕便購物袋", "行李秤（回程採買）", "出發前用手機打開網站一次，加到主畫面（之後沒網路也能看）"]]
    ]
  }
};
