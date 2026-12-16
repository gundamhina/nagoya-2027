/*
 * 網站用到的 Notion 表和頁，全部集中在這裡。換一趟旅行（換一份 Notion）只改這個檔。
 * 值是 Notion 網址裡那 32 個字的 ID（表的話是「資料庫」的 ID，不是某一個檢視）。
 * Notion 連線（NOTION_TOKEN 那個整合）要開放給這些表和頁，網站才讀得到。
 */
export const IDS = {
  days: "428ec1d8dd4481388046fdbe18d6daef",      // 每日行程
  plan: "428ec1d8dd44813fb4aae7ef9d1aa4ec",      // 時間軸
  tickets: "428ec1d8dd4481c3a9bdfd098838129c",   // 門票
  todos: "428ec1d8dd4481539f01e1829db805d3",     // 出發前確認（舊表，已經搬到行前清單，網站不再讀）
  places: "428ec1d8dd448191b214d037940b388c",    // 地點
  meals: "438ec1d8dd4481b8a19bc369f44e9ce3",     // 用餐（一列一餐，「餐廳」連到地點表）
  shopping: "429ec1d8dd4481e1960fee91e0aabbf2",  // 待購清單
  stores: "42cec1d8dd44810d9bc3f35f1ea0266e",    // 店家
  prep: "436ec1d8dd4481e9b9cedbbe1443028a",      // 行前清單（出發前確認、出發手續、打包清單，網站上可以新增）
  progress: "429ec1d8dd4481f2b429eea5f48e9b9f",  // 家庭進度（以前的打包清單、集章；網站已經不用）
  privatePage: "429ec1d8dd4481b59569c656d091dd3e", // 網站私人資料（頁）
  families: "429ec1d8dd4481138e1df36025e0f0eb",  // 旅伴
  addresses: "429ec1d8dd4481269fbbd3ce74a1e1f1", // 住處地址
  flights: "432ec1d8dd44819c8394f6a855298bba",   // 航班
  ground: "432ec1d8dd448156a909de6cbed20ca8",    // 地面交通
  ledger: "429ec1d8dd448148a3ecc121515903b4",    // 帳目
  split: "42aec1d8dd44811ca17cdf61f78e1fb0",     // 分攤（帳目一筆拆成一家一列，存檔時寫入）
  repay: "42aec1d8dd4481cc9ccaf1e084a9603b",     // 還款（結算按「結清」寫入，不改帳目）
  settings: "42aec1d8dd44817da1eaf17323ce864b",  // 記帳設定（日圓匯率…，網站上改）
  slips: "42bec1d8dd448182924ef57726de828a",     // 退稅單（機場退稅機的明細一張一列，連到填了實際退回的帳目）
  accounts: "42aec1d8dd4481978f40f01ae9db3703"   // 付款帳戶（各家的現金、IC 卡、信用卡）
};
