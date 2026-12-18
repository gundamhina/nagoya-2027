/*
 * 旅帖樣板：讀 assets/trip-data.js 產生各分頁內容，加上倒數與打包清單。
 * 這裡只管排版；內容請改 assets/trip-data.js。分頁切換與頁首在 assets/app.js。
 */
(function (T) {
  function attr(s) { return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"); }
  /* 自己畫的圖示：地圖、購物袋、對話框、餐盤、床、印表機、照片。不用 🗺 🛍 🗣 🍽 🛏 🖨 🖼 這幾個字，有些裝置會畫成一塊白色；放不進 SVG 的地方（圖上的字、data-k 這種屬性，塞進去引號會把標籤切斷）用加了 U+FE0F 的 🛍️ */
  var MAPIC = '<svg class="ic-d" viewBox="0 0 24 24" aria-hidden="true"><path fill="#cfe6b8" d="M2 8.5 8.5 6v13.5L2 22Z"/><path fill="#fffdf7" d="M8.5 6 15 8.5V22L8.5 19.5Z"/><path fill="#f6dc94" d="M15 8.5 22 6v13.5L15 22Z"/><path class="w" d="M3.3 16.5c2.5-2.5 4 .8 6.200-.6s2.400-1 4.300.6"/><path fill="#ea7f6c" d="M15.5 14.5C12.200 10.800 11 9 11 6.600a4.5 4.5 0 0 1 9 0c0 2.400-1.200 4.200-4.5 7.900Z"/><circle cx="15.5" cy="6.5" r="1.5" fill="#fffdf7" stroke="none"/></svg>';
  var BAGIC = '<svg class="ic-d" viewBox="0 0 24 24" aria-hidden="true"><path fill="#f2c95f" d="M13 11.5h7.500l1.200 10H12Z"/><path d="M15.300 13.300v-2.500a2 2 0 0 1 4 0v2.500"/><path fill="#ea9a88" d="M3.200 7.500h10.600L15.200 21.500H1.800Z"/><path d="M5.700 10.500V6a2.800 2.800 0 0 1 5.600 0v4.500"/></svg>';
  var EATIC = '<svg class="ic-d" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12.500" r="6.500" fill="#fffdf7"/><circle cx="12" cy="12.500" r="3.300" fill="#f6dc94"/><path d="M1.700 3v4a1.600 1.600 0 0 0 3.200 0V3M3.300 3v18.500"/><path fill="#cfe6b8" d="M20.700 21.500V3c1.300 1 1.900 3.600 1.900 6.500s-.6 4-1.900 4"/></svg>';
  var BEDIC = '<svg class="ic-d" viewBox="0 0 24 24" aria-hidden="true"><path fill="#b9d8ee" d="M2 13.500h20v5H2Z"/><path fill="#fffdf7" d="M4.500 13.500V11A1.800 1.800 0 0 1 6.300 9.200h3A1.800 1.800 0 0 1 11.100 11v2.500Z"/><path fill="#ea9a88" d="M11.100 13.500V11.800a2 2 0 0 1 2-2H19a3 3 0 0 1 3 3v.7Z"/><path d="M2 5v16.500M22 18.500v3"/></svg>';
  var PRTIC = '<svg class="ic-d" viewBox="0 0 24 24" aria-hidden="true"><path fill="#fffdf7" d="M6.500 2.500h11V9h-11Z"/><path fill="#b9d8ee" d="M4 8.500h16a2 2 0 0 1 2 2V17H2v-6.500a2 2 0 0 1 2-2Z"/><path fill="#fffdf7" d="M6 14h12v7.500H6Z"/><path d="M9 17h6M9 19.300h4"/><circle cx="18.800" cy="11.300" r="1" fill="#ea7f6c" stroke="none"/></svg>';
  var PICIC = '<svg class="ic-d" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="3.500" width="20" height="17" rx="2.500" fill="#cfe5f3"/><circle cx="8" cy="8.700" r="2" fill="#f2c95f"/><path fill="#a9cf8e" d="M2.500 18 8.500 12.500l4 3.800 3.500-3.500 5.500 5v.5a2 2 0 0 1-2 2.200h-15a2 2 0 0 1-2-2.500Z"/></svg>';
  var SAYIC = '<svg class="ic-d" viewBox="0 0 24 24" aria-hidden="true"><path fill="#b9d8ee" d="M4.200 2.500h15.600A2.200 2.200 0 0 1 22 4.700v10.100a2.200 2.200 0 0 1-2.200 2.200H11l-5 4.700V17H4.200A2.200 2.200 0 0 1 2 14.800V4.700A2.200 2.200 0 0 1 4.200 2.500Z"/><text x="12" y="14" text-anchor="middle">あ</text></svg>';
  function each(list, fn) { return list.map(fn).join(""); }
  function group(id) { return T.groups.filter(function (g) { return g.id === id; })[0]; }
  function dash(s) { return s.replace("–", " — "); }
  /* 開車分鐘 → 「3 小時 21 分」 */
  function hm(m) { m = Math.round(m); return m < 60 ? m + " 分" : Math.floor(m / 60) + " 小時" + (m % 60 ? " " + (m % 60) + " 分" : ""); }
  /* 日圓匯率：一天一筆的市場中間價（frankfurter.dev，免費、不用金鑰，只送日期和幣別），存在手機，離線就用上次抓到的。
     need(從哪天, 抓到新的要做什麼)、on(日期)＝那天的匯率（還沒到、沒有的日期用前面最近的一天）、last()＝最新一筆 */
  var FX = (function () {
    var KEY = "nagoya2027.fxdays", c = { from: "", at: 0, r: {} };
    try { c = JSON.parse(localStorage.getItem(KEY)) || c; } catch (e) {}
    function days() { return Object.keys(c.r).sort(); }
    function pick(d) { return d ? { date: d, rate: c.r[d], md: +d.slice(5, 7) + "/" + +d.slice(8) } : null; }
    function last() { return pick(days().pop()); }
    function on(date) { var l = days(); return pick(l.filter(function (d) { return d <= date; }).pop() || l[0]); }
    function need(from, cb) {
      var week = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
      if (!/^20\d\d-\d\d-\d\d$/.test(from) || from > week) from = week;
      var had = c.from && c.from <= from;
      if (had && Date.now() - c.at < 3 * 36e5) return;
      fetch("https://api.frankfurter.dev/v2/rates?base=JPY&quotes=TWD&from=" + (had ? last().date : from), { referrerPolicy: "no-referrer", credentials: "omit" })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (l) {
          l.forEach(function (x) { if (x.rate > 0) c.r[x.date] = Math.round(x.rate * 1e4) / 1e4; });
          if (!last()) return;
          if (!c.from || from < c.from) c.from = from;
          c.at = Date.now();
          try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {}
          cb();
        }).catch(function (x) { console.warn("fx_failed", x.message); });
    }
    return { need: need, on: on, last: last };
  })();
  /* 店家的退稅公司（Notion「店家」表）→ 購物頁手續費表裡那一組（有沒有 APP、怎麼登錄寫在那裡） */
  function taxCo(st) { return st.co ? (T.coupons.tax.fees || []).filter(function (g) { return g.co.indexOf(st.co) >= 0; })[0] || null : null; }
  /* 退稅公司的顏色（style.css 的 .co-*） */
  function coCls(co) { return /J-TaxRefund/.test(co) ? "co-jtr" : /JPrefund/.test(co) ? "co-jpr" : /PIE VAT/.test(co) ? "co-pie" : /Global Blue/.test(co) ? "co-gb" : ""; }
  function taxCoRows(st, X) {
    var g = taxCo(st);
    return g ? [[X.co, st.co + "・" + g.app.tag], [X.coHow, g.app.how]] : [[X.co, X.coNone]];
  }
  /* 店家的退稅小卡：收起來只寫退稅公司和手續費，點開看全部，商品才不會被擠到下面（「我在這家店」和逛街頁店家卡共用） */
  function taxFold(st, X, rows, link) {
    return '<details class="sn-tax"><summary><b>🧾 ' + X.title + "</b><small>" + (taxCo(st) ? st.co : X.foldNone) + (st.fee ? "・" + X.fee + " " + st.fee.replace(/（.*?）/g, "") : "") + "</small></summary>" +
      taxRows(rows) + link + "</details>";
  }
  function taxRows(rows) { return each(rows, function (r) { return "<p><b>" + r[0] + "</b>" + r[1] + "</p>"; }); }
  /* 時間軸一列有交通方式就是「移動」，沒有就是「地點」。移動寫公里與時間；開車量只算第一個方案（沒分方案的都算） */
  function legKm(p) { return [p.km ? Math.round(p.km) + " km" : "", p.min ? hm(p.min) : ""].filter(Boolean).join(" · "); }
  /* 飛機那一段的班機：從交通頁的航班（transport.flights）找當天、這一段那幾組的班機，同一班只列一次 */
  function legFlights(p, d) {
    var out = [], seen = {};
    (p.who || d.crew).forEach(function (g) {
      ((T.transport.flights || {})[g] || []).forEach(function (f) {
        var k = f.label + f.from[2];
        if (f.date === d.date && !seen[k]) { seen[k] = 1; out.push(f); }
      });
    });
    return out;
  }
  function fMins(x) { var p = x.split(":"); return +p[0] * 60 + +p[1]; }
  /* 飛行時間：起降都是當地時間，日本比台灣快 1 小時 */
  function fDur(f) {
    var m = fMins(f.to[2]) - fMins(f.from[2]) + (f.dir === "去程" ? -60 : 60);
    if (m < 0) m += 1440;
    return hm(m);
  }
  /* 移動那一段的數字：飛機寫班機與起降時間，其他寫公里與時間 */
  function legInfo(p, d) {
    if (p.way !== "fly") return legKm(p);
    return legFlights(p, d).map(function (f) { return (f.v2label || f.label) + "　" + f.from[0] + " " + f.from[2] + " → " + f.to[0] + " " + f.to[2] + "（" + fDur(f) + "）"; }).join("、");
  }
  function legShort(p, d) {
    if (p.way !== "fly") return p.min ? hm(p.min) : "";
    return legFlights(p, d).map(function (f) { return f.label + " " + f.from[2] + "–" + f.to[2]; }).join("、");
  }
  function alts(rows) { var a = []; rows.forEach(function (p) { if (p.alt && a.indexOf(p.alt) < 0) a.push(p.alt); }); return a; }
  function drive(d) {
    var first = alts(d.plan || [])[0];
    return (d.plan || []).reduce(function (a, p) {
      if (p.way === "car" && (!p.alt || p.alt === first)) { a.km += p.km || 0; a.min += p.min || 0; a.n++; }
      return a;
    }, { km: 0, min: 0, n: 0 });
  }
  /* 行程總表那一串「地點 → 移動 → 地點」，當天開車超過一段才在最後補當天合計：只放主線，分組自己的和順遊不放；同一天有一組自己去別的地方時（有寫組別的列分成不同組），人多的那邊算主線；分方案的一個方案一行。PDF 用純文字版 */
  function mainRows(d) {
    return (d.plan || []).filter(function (p) { return !p.sub && (!p.who || isMain(p, d)); });
  }
  /* 這一列是不是主線：當天的人都去，或是沒去的那幾組當天有自己的地點、而且人數比較少 */
  function isMain(p, d) {
    var out = d.crew.filter(function (c) { return p.who.indexOf(c) < 0; });
    function n(ids) { return (T.people.families || []).reduce(function (a, f) { return a + (ids.indexOf(f.group) >= 0 ? f.na + f.nk : 0); }, 0); }
    return !out.length || (n(p.who) > n(out) && out.every(function (c) {
      return d.plan.some(function (x) { return !x.way && x.at && x.who && x.who.indexOf(c) >= 0 && !x.who.some(function (w) { return p.who.indexOf(w) >= 0; }); });
    }));
  }
  function lines(d) {
    var rows = mainRows(d), a = alts(rows);
    return (a.length ? a : [null]).map(function (x) { return { alt: x, rows: rows.filter(function (p) { return !p.alt || p.alt === x; }) }; });
  }
  /* 一行拆成一串小片段：stop 地點、leg 移動、dot「·」、rt 來回。精簡規則：
     出發和回來同一個地方、中間只去一個地方，寫成「A ⇄ B」＋單程時間；
     當天有開車、搭車這種寫得出時間的移動時，步行和沒時間的短程改用「·」接起來 */
  function chainBits(d, rows) {
    var stops = rows.filter(function (p) { return !p.way; }), legs = rows.filter(function (p) { return p.way; });
    if (stops.length === 3 && legs.length === 2 && stops[0].text === stops[2].text) return [{ k: "stop", p: stops[0] }, { k: "rt" }, { k: "stop", p: stops[1] }, { k: "leg", p: legs[0], one: true }];
    var major = legs.filter(function (p) { return p.way !== "walk" && legShort(p, d); }), out = [];
    rows.forEach(function (p) {
      var last = out[out.length - 1];
      if (p.way && major.length && major.indexOf(p) < 0) { if (last && last.k === "stop") out.push({ k: "dot" }); return; }
      if (!p.way && last && last.k === "stop") out.push({ k: "dot" });
      out.push({ k: p.way ? "leg" : "stop", p: p });
    });
    return out;
  }
  function chain(d) {
    var it = T.itinerary, k = drive(d);
    return lines(d).map(function (l, i) {
      var bits = chainBits(d, l.rows);
      return '<div class="chain">' + (l.alt ? '<span class="ch-alt">' + it.altLabel.replace("{x}", l.alt) + "</span>" : "") + each(bits, function (b, j) {
        if (b.k === "stop") return '<span class="ch-stop">' + b.p.text + "</span>";
        if (b.k === "dot") return '<span class="ar">·</span>';
        if (b.k === "rt") return '<span class="ar">⇄</span>';
        var s = legShort(b.p, d), leg = '<span class="ch-leg"><span class="ptag way-' + b.p.way + '">' + it.ways[b.p.way] + "</span>" + (s ? (b.one ? it.oneWay : "") + s : "") + "</span>";
        return b.one ? leg : (j ? '<span class="ar">→</span>' : "") + leg + (j < bits.length - 1 ? '<span class="ar">→</span>' : "");
      }) + (i === 0 && k.n > 1 ? '<span class="ch-km">' + it.dayDrive.replace("{km}", Math.round(k.km)).replace("{t}", hm(k.min)) + "</span>" : "") + "</div>";
    }).join("");
  }
  function chainText(d) {
    var it = T.itinerary;
    return lines(d).map(function (l) {
      return (l.alt ? l.alt + "：" : "") + chainBits(d, l.rows).map(function (b) {
        if (b.k === "stop") return b.p.text;
        if (b.k === "dot") return "·";
        if (b.k === "rt") return "⇄";
        var s = legShort(b.p, d);
        return "（" + it.ways[b.p.way] + (s ? " " + (b.one ? it.oneWay : "") + s : "") + "）";
      }).join(" ");
    }).join("／") || "—";
  }
  /* 出發日之前（日本時間）首頁那排快捷換成行前要看的四格，出發當天起換回店裡快捷 */
  function beforeTrip() {
    var d = NOW.getFullYear() + "-" + ("0" + (NOW.getMonth() + 1)).slice(-2) + "-" + ("0" + NOW.getDate()).slice(-2);
    return d < T.start;
  }
  /* 首頁行前四格：出發前確認、行李、還沒定的（有進度條）、待購（航班首頁下面本來就有摘要，不重複）。數字一開始是空的，
     清單畫好後由 setProg 填進來（data-prog 對到同一個 key，清單一打勾這裡跟著變） */
  function prepQuick() {
    var Q = T.overview.prepQuick, o = openCount();
    /* bar：有進度條；pct 是一開始的寬度（還沒定的直接算好，其他等清單畫好再填） */
    var cell = function (ic, t, n, bar, pct) {
      return '<span class="qi">' + ic + '</span><span class="qt">' + t + '</span><span class="qn pt">' + n + "</span>" + (bar ? '<span class="pbar"><i' + (pct ? ' style="width:' + pct + '%"' : "") + "></i></span>" : "");
    };
    /* 逛街地圖行前也放（旅途中那顆在 shopnear）：先看圖熟悉路線 */
    return '<div class="qrow qm"><button type="button" class="qb qb-wide shopmap-go"><span class="qi">' + MAPIC + '</span><span class="qt">' + T.shopMap.btn + '</span><span class="qn">' + T.shopMap.leadPre + "</span></button></div>" + '<div class="qrow qp">' +
      '<a class="qb" href="#itinerary" data-jump="td-sec" data-prog="todo">' + cell("📝", Q.todo, "", true) + "</a>" +
      '<a class="qb" href="#prep" data-jump="pk-sec" data-prog="pack">' + cell("🧳", Q.pack, "", true) + "</a>" +
      '<a class="qb" href="#journey" data-jump="v2-ground">' + cell("📌", Q.open, o.left ? Q.openOf.replace("{n}", o.left) : Q.openNone, true, o.total ? Math.round((o.total - o.left) / o.total * 100) : 0) + "</a>" +
      /* 待購：大格，放商品照片吸引大家點進去選（照片和數字由待購清單的 homeCell 填） */
      '<a class="qb qb-shop" href="#shop" data-spv="item" data-prog="shop">' + cell(BAGIC, Q.shopAsk, "") + '<span class="qb-pics" hidden></span><span class="qb-go">' + Q.shopGo + "</span></a>" +
      /* 想逛的店：直接在這裡勾（內容由 homeStores 填，連得到後端才出現） */
      '<div class="qb qb-stores" hidden></div>' +
      /* 想吃的餐廳：直接在這裡勾（內容由美食頁的 homeEats 填） */
      '<div class="qb qb-eats" hidden></div></div>';
  }
  /* 還沒定的：地面交通、門票、要訂位的餐裡標了「待確認」的列，加上「住宿未定」的晚數。全團一起算，不分組 */
  function openCount() {
    var rows = [].concat(T.transport.ground || [], T.itinerary.tickets || [], (T.meals || []).filter(function (m) { return m.book === "要訂位" || m.book === "已訂位"; }).map(function (m) { return { todo: m.book === "要訂位" }; })), days = T.itinerary.days;
    var left = rows.filter(function (r) { return r.todo; }).length + days.filter(function (d) { return d.pending; }).length;
    return { left: left, total: rows.length + days.length };
  }
  /* 進度：首頁快捷格和清單標題旁的進度條一起更新。text 是快捷格那行小字 */
  function setProg(key, done, total, text) {
    document.querySelectorAll('[data-prog="' + key + '"]').forEach(function (el) {
      var t = el.querySelector(".pt"), b = el.querySelector(".pbar i");
      if (t && text != null) t.textContent = text;
      if (b) b.style.width = (total ? Math.round(done / total * 100) : 0) + "%";
    });
  }
  /* 點一下全螢幕放大的按鈕屬性：ja 主文、pre 上面一行小字、sub 下面一行、map 有的話放大卡下面多一個 Google 地圖連結（丟給地圖搜尋的字） */
  function big(ja, pre, sub, map) {
    return ' data-big="' + attr(ja) + '"' + (pre ? ' data-big-pre="' + attr(pre) + '"' : "") + (sub ? ' data-big-sub="' + attr(sub) + '"' : "") + (map ? ' data-big-map="' + attr(map) + '"' : "");
  }
  /* 給司機看的地址：只有標了 stay 的完整地址才有 */
  function taxi(key) { return T.emergency.addresses.filter(function (a) { return a.stay === key; })[0]; }
  /* 住宿：T.stay 底下有 place 的每一塊就是一間（照私人資料裡的順序，代號就是那一塊的名字，住處地址表的「住宿頁」欄填這個代號）。
     stayOf(當晚) → 當晚那個地名（「 · 」前面）對到的那一間的代號，對不到是 null */
  function stays() { var s = T.stay || {}, out = []; for (var k in s) if (s[k] && typeof s[k] === "object" && s[k].place) out.push(k); return out; }
  function stayOf(night) { var p = String(night || "").split(" · ")[0].trim(); return stays().filter(function (k) { return T.stay[k].place === p; })[0] || null; }
  /* 住宿頁那間的「<b>門鎖</b>　…」那一行（在 blocks 的 html 裡或 paragraphs 裡），沒有就是 null */
  function doorLine(key) {
    var s = T.stay && T.stay[key], lines = [];
    if (!s) return null;
    (s.blocks || []).forEach(function (b) { lines = lines.concat(b.html.match(/<p>[\s\S]*?<\/p>/g) || []); });
    lines = lines.concat(s.paragraphs || []);
    for (var i = 0; i < lines.length; i++) {
      var m = /^(?:<p>)?<b>門鎖<\/b>[\s\u3000]*([\s\S]*?)(?:<\/p>)?$/.exec(lines[i].trim());
      if (m) return m[1];
    }
    return null;
  }
  /* 地點地圖清單的一列（第 i 個地點） */
  function placeRow(p, i) {
    return '<div class="pl-row" data-i="' + i + '"><button type="button" class="pl-pick" data-i="' + i + '" aria-pressed="false"><span class="no" aria-hidden="true"></span>' +
      '<span class="nm">' + p.name + '</span><span class="ty">' + p.type + (p.alt ? ' <i class="alt">' + T.placeUi.alt + "</i>" : "") + "</span>" + (p.note ? '<span class="nt">' + p.note + "</span>" : "") + "</button>" +
      '<span class="pl-ds"></span><a class="pl-go" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.q) + '" target="_blank" rel="noopener noreferrer" aria-label="在 Google 地圖看' + attr(p.name) + '">↗</a></div>';
  }
  /* 清單：同一城市、同一個牌子有兩家以上分店的併成一組（按標題展開），其他照原本一列一個 */
  function brandKey(p) { return p && p.shop ? p.city + "|" + p.shop : ""; }
  function brandCount(list) { var n = {}; list.forEach(function (p) { var k = brandKey(p); if (k) n[k] = (n[k] || 0) + 1; }); return n; }
  function placeList(list) {
    var n = brandCount(list), done = {};
    return each(list, function (p, i) {
      var k = brandKey(p);
      if (!k || n[k] < 2) return placeRow(p, i);
      if (done[k]) return "";
      done[k] = 1;
      var mem = [];
      list.forEach(function (q, j) { if (brandKey(q) === k) mem.push(j); });
      return '<details class="pl-grp" data-k="' + attr(k) + '"><summary><span class="gi" aria-hidden="true">' + BAGIC + '</span><span class="nm">' + p.shop + '</span><span class="gn"></span><span class="pl-ds"></span></summary>' +
        each(mem, function (j) { return placeRow(list[j], j); }) + "</details>";
    });
  }
  /* 回程那天的退稅清單：購物頁和今天卡共用，打勾狀態記在這支手機上（nagoya2027.taxck），點擊在下面的互動區塊處理 */
  function taxCheck() {
    var t = T.coupons.tax, done = {};
    try { done = JSON.parse(localStorage.getItem("nagoya2027.taxck")) || {}; } catch (e) {}
    return '<div class="pack taxck">' + each(t.check, function (x, i) {
      var on = !!done[i];
      return '<button class="item" type="button" aria-pressed="' + on + '" data-tk="' + i + '"><span class="box" aria-hidden="true">' + (on ? "✓" : "") + '</span><span class="tx">' + x + "</span></button>";
    }) + "</div>";
  }
  /* 行程項後面的 ↗：時間軸的「連結」欄。只接受 http(s) 網址 */
  function plink(p) {
    return p.url && /^https?:\/\//i.test(p.url) ? ' <a class="plink" href="' + attr(p.url) + '" target="_blank" rel="noopener noreferrer" aria-label="開啟參考連結">↗</a>' : "";
  }
  /* 行程頁當天的路線：時間軸各項「地點」欄連到的點照順序排，連續同一個點只算一次 */
  function dstops(d) {
    var out = [];
    (d.plan || []).forEach(function (p) {
      (p.at || []).forEach(function (s) { if (!out.length || out[out.length - 1].n !== s.n) out.push(s); });
    });
    return out;
  }
  function km(a, b) {
    var r = Math.PI / 180, x = (b[1] - a[1]) * r * Math.cos((a[0] + b[0]) / 2 * r), y = (b[0] - a[0]) * r;
    return Math.sqrt(x * x + y * y) * 6371;
  }
  /* 站與站之間用直線距離估：1.5 公里內當作走路（繞路算 1.3 倍、每分鐘 80 公尺），再遠只寫公里數。
     地圖本身等那一天出現在畫面上才畫（下面「當天路線地圖」） */
  function droute(d) {
    /* 有一組自己去別的地方的那天：選了家庭就畫自己那組的，沒選就畫主線 */
    var s = dstops({ plan: (d.plan || []).filter(function (p) { return !p.who || (T.team ? p.who.indexOf(T.team) >= 0 : isMain(p, d)); }) }), R = T.itinerary.route, walk = true;
    if (s.length < 2) return "";
    var rows = each(s, function (x, i) {
      var leg = "";
      if (i) {
        var k = km(s[i - 1].ll, x.ll);
        if (k > 1.5) walk = false;
        leg = '<span class="dr-leg">' + (k <= 1.5 ? R.walk.replace("{n}", Math.max(1, Math.round(k * 1300 / 80))) : R.far.replace("{n}", k < 10 ? k.toFixed(1) : Math.round(k))) + "</span>";
      }
      return "<li>" + leg + '<span class="dr-n"><b>' + (i + 1) + "</b>" + x.n + "</span></li>";
    });
    var q = s.map(function (x) { return encodeURIComponent(x.q); });
    var url = "https://www.google.com/maps/dir/?api=1&travelmode=" + (walk ? "walking" : "driving") + "&origin=" + q[0] + "&destination=" + q[q.length - 1] +
      (q.length > 2 ? "&waypoints=" + q.slice(1, -1).join("%7C") : "");
    return '<div class="droute"><div class="droute-map" data-ll="' + attr(JSON.stringify(s.map(function (x) { return x.ll; }))) + '" role="img" aria-label="' + attr(R.title) + '"></div>' +
      '<ol class="dr-list">' + rows + '</ol><p class="fine">' + R.note + ' <a class="inline-link" href="' + attr(url) + '" target="_blank" rel="noopener noreferrer">' + R.nav + " ↗</a></p></div>";
  }
  /* Leaflet 只載一次：地點地圖和行程頁的路線地圖共用，載好之後依序跑排隊的 cb */
  var leafQ = null;
  function leaflet(cb) {
    if (window.L) return cb();
    if (leafQ) return leafQ.push(cb);
    leafQ = [cb];
    var css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "assets/leaflet/leaflet.css?" + T.ver;
    document.head.appendChild(css);
    var js = document.createElement("script");
    js.src = "assets/leaflet/leaflet.js?" + T.ver;
    js.onload = function () { leafQ.forEach(function (f) { f(); }); };
    document.body.appendChild(js);
  }
  /* 一句日文一列（[日文, 中文, 平假名讀音]）：點句子放大，🔊 用手機內建語音念，☆ 收藏（記在這支手機上，nagoya2027.saystar） */
  function sayStars() {
    try { return JSON.parse(localStorage.getItem("nagoya2027.saystar")) || []; } catch (e) { return []; }
  }
  function say(p) {
    var E = T.emergency, on = sayStars().indexOf(p[0]) >= 0;
    return '<div class="row say-row"><button type="button" class="row-say"' + big(p[0], "", p[1]) + '><span class="cell-t"><b lang="ja">' + p[0] + "</b><br>" +
      (p[2] && p[2] !== p[0] ? '<span class="say-kana" lang="ja">' + p[2] + "</span>" : "") + "<span>" + p[1] + "</span></span></button>" +
      ("speechSynthesis" in window ? '<button type="button" class="say-b" data-tts="' + attr(p[0]) + '" aria-label="' + attr(E.saySpeak) + '">🔊</button>' : "") +
      '<button type="button" class="say-b say-star" data-star="' + attr(p[0]) + '" aria-pressed="' + on + '" aria-label="' + attr(E.sayStar) + '">' + (on ? "★" : "☆") + "</button></div>";
  }
  /* 收藏的句子：照收藏的順序，從緊急頁、購物頁所有句子裡找 */
  function sayFav() {
    var E = T.emergency, all = {};
    [E.phrases, (T.coupons.tax || {}).phrases].concat((E.phraseGroups || []).map(function (g) { return g.list; })).forEach(function (l) {
      (l || []).forEach(function (p) { if (!all[p[0]]) all[p[0]] = p; });
    });
    var list = sayStars().map(function (j) { return all[j]; }).filter(Boolean);
    return list.length ? each(list, say) : '<p class="fine say-none">' + E.sayFavNone + "</p>";
  }
  /* 待購、帳目的即時資料：先拿手機上存的那份馬上畫（onData(j, 存的時間)），同時上網抓最新的，抓到就存起來再畫一次（onData(j, 0)）。
     抓不到時 onFail(錯誤, 有沒有存的那份)。存在跟 sw.js 同一個快取（nagoya2027），登出時會一起清掉 */
  function liveData(url, onData, onFail) {
    var fresh = false, had = false, CN = "nagoya2027";
    var saved = window.caches ? caches.open(CN).then(function (c) { return c.match(url); }).then(function (r) { return r ? r.json() : null; }).catch(function () { return null; }) : Promise.resolve(null);
    saved.then(function (j) { if (j && !fresh) { had = true; onData(j, j._at || 1); } });
    fetch(url, { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("status " + r.status); return r.json(); })
      .then(function (j) {
        fresh = true;
        j._at = Date.now();
        if (window.caches) caches.open(CN).then(function (c) { return c.put(url, new Response(JSON.stringify(j), { headers: { "Content-Type": "application/json" } })); }).catch(function () {});
        onData(j, 0);
      })
      .catch(function (e) { saved.then(function () { onFail(e, had); }); });
  }
  /* 網站自己的確認視窗（取代瀏覽器內建、很醜的 confirm／alert）。回傳 Promise：按確定是 true，取消、按外面、按 Esc 是 false。
     沒給 cancel 就只有一顆按鈕，當提示用。在別的視窗（記帳、編輯商品）上面打開也會疊在最上層 */
  function askBox(text, ok, cancel, danger) {
    return new Promise(function (done) {
      var d = document.createElement("dialog");
      d.className = "teampick askdlg";
      d.innerHTML = '<form method="dialog"><p class="ask-t"></p><div class="dbg-b ask-b">' +
        (cancel ? '<button value="no" class="ask-no">' + cancel + "</button>" : "") +
        '<button value="yes" class="ask-yes' + (danger ? " is-danger" : "") + '">' + ok + "</button></div></form>";
      d.querySelector(".ask-t").textContent = text;
      d.addEventListener("close", function () { var yes = d.returnValue === "yes"; d.remove(); done(yes); });
      d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
      document.body.appendChild(d);
      if (!d.showModal) { d.remove(); done(cancel ? window.confirm(text) : (window.alert(text), true)); return; }
      d.showModal();
      /* 刪除時游標先停在「取消」，手滑按 Enter 也不會刪 */
      d.querySelector(cancel ? ".ask-no" : ".ask-yes").focus();
    });
  }
  function askDel(text) { return askBox(text, T.ask.del, T.ask.cancel, true); }
  function tell(text) { return askBox(text, T.ask.ok); }
  function savedTime(at) { var d = new Date(at); return (d.getMonth() + 1) + "/" + d.getDate() + " " + d.getHours() + ":" + ("0" + d.getMinutes()).slice(-2); }
  /* 上傳前把照片縮到長邊 max 像素、轉成 JPEG，回傳 { name, type, data: base64 }；沒選照片回傳 null。待購和記帳都用 */
  function shrinkPhoto(file, max) {
    if (!file) return Promise.resolve(null);
    return new Promise(function (ok, no) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
        c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        ok({ name: "photo.jpg", type: "image/jpeg", data: c.toDataURL("image/jpeg", 0.82).split(",")[1] });
      };
      img.onerror = function () { URL.revokeObjectURL(url); no(new Error("image decode")); };
      img.src = url;
    });
  }
  /* 登入卡片：訪客點到家人才看得到的頁面時顯示；登入了但讀不到資料時改成提示稍後再試 */
  function lockCard() {
    var L = T.login, err = T.privateError;
    return '<div class="lockcard"><p class="lc-t">' + (err ? L.errTitle : L.title) + "</p><p>" + (err ? L.errText : L.text) + "</p>" +
      (err ? "" : '<button type="button" class="lc-go" data-login>' + L.btn + "</button>") + "</div>";
  }
  /* 行程裡哪幾天去：那天的地點（不是移動）名稱有 match（沒給就是 park.match 樂高）；alt 是方案 A、B，mine 是自己這組那天會不會去 */
  function parkDays(match) {
    return T.itinerary.days.map(function (d, i) {
      var p = (d.plan || []).filter(function (x) { return !x.way && x.text.indexOf(match || T.park.match) >= 0; })[0];
      return p ? { date: d.date, wd: d.wd, alt: p.alt, mine: mineDay(i) && mineItem(p, d) } : null;
    }).filter(Boolean);
  }
  /* 今天是不是其中一天（樂園頁：當天把走法排到最前面） */
  function isToday(l) { return l.some(function (d) { return d.date === NOW.getMonth() + 1 + "/" + NOW.getDate(); }); }
  function sec(t, n, style, id) {
    return '<div class="sec"' + (id ? ' id="' + id + '"' : "") + (style ? ' style="' + style + '"' : "") + '><span class="sec-t">' + t + "</span>" +
      (n ? '<span class="sec-n">' + n + "</span>" : "") + '<span class="bar"></span></div>';
  }
  /* 選了組別時，自己那組的卡片加底色和「你們這組」 */
  function mineCls(g) { return T.team === g.id ? " is-mine" : T.team ? " is-off" : ""; }
  function mineTag(g) { return T.team === g.id ? '<span class="minetag">' + T.itinerary.team.mine + "</span>" : ""; }
  /* 旅伴統計卡（同行人數、金澤／名古屋同住、日期）：放在旅伴頁最上面 */
  function statsHtml() {
    return '<div class="stats">' + each(T.overview.stats, function (s) {
        /* 選了家庭時，標了 mine 的統計換成自己那組的數字，全團的縮成下面一行小字 */
        var v = s.v, n = s.n, c = ME && s.mine ? ME.count.split(" · ") : null;
        if (c && s.mine === "people") { v = c[0]; n = c[1] + " · " + T.itinerary.team.whole + " " + s.v; }
        if (c && s.mine === "period") { v = ME.period; n = T.itinerary.team.whole + " " + s.v; }
        return '<div class="stat' + offCls(myPlace(s.place)) + '"><span class="k">' + s.k + '</span><span class="v' + (v.replace(/<[^>]+>/g, "").length > 6 ? " is-long" : "") + '">' + v + '</span><span class="n">' + n + "</span></div>";
      }) + "</div>";
  }
  function groupsHtml(style) {
    return '<div class="groups"' + (style ? ' style="' + style + '"' : "") + ">" + each(T.groups, function (g) {
      return '<div class="group' + mineCls(g) + '"><span class="kanji g-' + g.id + '">' + g.tag + '</span><div class="body"><span class="nm">' + g.name + mineTag(g) +
        '</span><span class="ct">' + g.count + '</span><span class="rg">' + g.range + "</span></div></div>";
    }) + "</div>";
  }
  /* 地面交通、門票、美食、緊急電話共用：左欄類別與日期，右欄標題、說明與待確認事項（沒有就不顯示） */
  function todoRow(x) {
    return '<div class="ground"><div class="side"><span class="no">' + x.kind + '</span><span class="wh">' + x.when + '</span></div><div class="body"><span class="ti">' +
      x.title + "</span>" + (x.text ? "<p>" + x.text + "</p>" : "") + (x.todo ? '<span class="todo">待確認：' + x.todo + "</span>" : "") + "</div></div>";
  }
  /* 城市地圖：用經緯度算位置畫成 SVG，扁平粗線的繪本風。
   * 線條一筆畫完、不抖動。水是一條淡藍色帶；地點是白底粗框圓圈裡放小插圖，旁邊圓體字。
   * 樹和色塊的位置用固定種子的亂數，每次打開長得一樣。 */
  function cityMap(m) {
    var s = m.bbox[0], w = m.bbox[1], n = m.bbox[2], e = m.bbox[3];
    var cos = Math.cos((s + n) / 2 * Math.PI / 180), W = m.w || 600, IS = m.icon || 1.25, Q = IS / 1.25, K = W / ((e - w) * cos), H = Math.round((n - s) * K);
    var seed = m.id.length * 9301 + 49297;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    function xy(ll) { return [(ll[1] - w) * cos * K, (n - ll[0]) * K]; }
    function f(v) { return v.toFixed(1); }
    /* Catmull-Rom 轉成三次貝茲，讓折線變成手畫的弧線 */
    function curve(p) {
      var d = "M" + f(p[0][0]) + " " + f(p[0][1]);
      for (var i = 0; i < p.length - 1; i++) {
        var a = p[i - 1] || p[i], b = p[i], c = p[i + 1], q = p[i + 2] || c;
        d += "C" + f(b[0] + (c[0] - a[0]) / 6) + " " + f(b[1] + (c[1] - a[1]) / 6) + " " + f(c[0] - (q[0] - b[0]) / 6) + " " + f(c[1] - (q[1] - b[1]) / 6) + " " + f(c[0]) + " " + f(c[1]);
      }
      return d;
    }
    function sketch(p, cls) { return '<path class="' + cls + '" d="' + curve(p) + '"/>'; }
    function blob(x, y, r, cls) {
      var p = [], a0 = rnd() * 6.28, k = 12;
      for (var i = 0; i <= k; i++) { var a = a0 + i / k * 6.28, rr = r * (0.82 + rnd() * 0.3); p.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
      return '<path class="' + cls + '" d="' + curve(p) + 'Z"/>';
    }
    function byName(nm) { return m.points.filter(function (p) { return p.n === nm; })[0]; }

    /* 色塊：公園綠、山丘綠加小山、海藍，形狀不規則；公園和山丘上撒小樹 */
    var areas = "", trees = "", alabels = "";
    function tree(x, y, big) {
      var r = big ? 7 : 5;
      return '<path class="ic cm-f-tree" d="M' + f(x) + " " + f(y - r * 2.2) + "c" + r + " 0 " + r * 1.3 + " " + r * 1.6 + " " + r * 0.2 + " " + r * 2 + "c-" + r * 1.6 + " 0.4 -" + r * 1.8 + " -" + r * 1.6 + " -" + r * 0.2 + " -" + r * 2 + 'Z"/><path class="ic" d="M' + f(x) + " " + f(y - r * 0.2) + "v" + r + '"/>';
    }
    (m.areas || []).filter(function (a) { return a.k !== "band"; }).forEach(function (a) {
      var c = xy(a.ll), r = a.r * K / 111320;
      areas += blob(c[0], c[1], r, "cm-area-" + a.k) + blob(c[0] + r * 0.12, c[1] - r * 0.1, r * 0.75, "cm-area-" + a.k);
      if (a.k === "village") for (var v = 0; v < 9; v++) {
        var va = rnd() * 6.28, vd = Math.sqrt(rnd()) * r * 0.75, vx = c[0] + Math.cos(va) * vd, vy = c[1] + Math.sin(va) * vd;
        trees += '<path class="ic cm-f-thatch" d="M' + f(vx) + " " + f(vy - 11) + "l7 13h-14z" + '"/>';
      }
      /* 小公園（半徑 60 m 以下）只畫色塊不撒樹，免得蓋到旁邊的地點 */
      if (a.k === "park" && a.r > 60) for (var i = 0; i < 7; i++) { var ang = rnd() * 6.28, d = rnd() * r * 0.7; trees += tree(c[0] + Math.cos(ang) * d, c[1] + Math.sin(ang) * d, rnd() > 0.5); }
      if (a.k === "hill") {
        for (var j = 0; j < 3; j++) {
          var hx = c[0] - r * 0.5 + j * r * 0.45, hy = c[1] + (j % 2 ? -r * 0.15 : r * 0.1), hw = r * 0.42;
          trees += '<path class="ic cm-f-hill" d="M' + f(hx - hw) + " " + f(hy) + "Q" + f(hx) + " " + f(hy - hw * 1.3) + " " + f(hx + hw) + " " + f(hy) + '"/>';
        }
        for (var k2 = 0; k2 < 4; k2++) trees += tree(c[0] - r * 0.6 + rnd() * r * 1.2, c[1] + r * 0.2 + rnd() * r * 0.3, false);
      }
      if (a.t) alabels += '<text class="cm-at" x="' + f(c[0]) + '" y="' + f(c[1] + r * 0.55 + 18) + '" text-anchor="middle">' + a.t + "</text>";
    });
    (m.areas || []).filter(function (a) { return a.k === "band"; }).forEach(function (a) {
      var p1 = xy(a.a), p2 = xy(a.b), bw = a.w * K / 111320;
      areas += '<path class="cm-band" stroke-width="' + f(bw) + '" d="' + curve([p1, p2]) + '"/>';
      for (var i = 0; i < 9; i++) { var t = 0.06 + i * 0.11; trees += tree(p1[0] + (p2[0] - p1[0]) * t + (rnd() - 0.5) * bw * 0.5, p1[1] + (p2[1] - p1[1]) * t, rnd() > 0.5); }
      if (a.t) alabels += '<text class="cm-at" transform="rotate(90 ' + f(p1[0] + bw * 0.9) + " " + f((p1[1] + p2[1]) / 2) + ')" x="' + f(p1[0] + bw * 0.9) + '" y="' + f((p1[1] + p2[1]) / 2) + '" text-anchor="middle">' + a.t + "</text>";
    });
    /* 鐵路：一條線加枕木短橫；大路：淡色雙線 */
    var roads = "", rails = "";
    (m.lines || []).forEach(function (l) {
      var p = l.p.map(xy);
      if (l.k === "road") { roads += sketch(p, "cm-road"); return; }
      if (l.k === "street") { roads += '<path class="cm-street" d="' + curve(p) + '"/>'; return; }
      if (l.k === "path") { roads += '<path class="cm-path" d="' + curve(p) + '"/>'; return; }
      rails += sketch(p, "cm-rail");
      for (var i = 0; i < p.length - 1; i++) {
        var a = p[i], b = p[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
        for (var t = 6; t < len; t += 11) {
          var x = a[0] + ux * t, y = a[1] + uy * t;
          rails += '<path class="cm-tie" d="M' + f(x - uy * 4) + " " + f(y + ux * 4) + "L" + f(x + uy * 4) + " " + f(y - ux * 4) + '"/>';
        }
      }
    });
    /* 左上角標題與日期 */
    var head = m.heading ? '<text class="cm-h" x="26" y="52">' + m.heading + '</text><text class="cm-hd" x="28" y="78">' + (m.dates || "") + "</text>" : "";
    var wash = "", lines = "";
    m.water.forEach(function (l) {
      var p = l.p.map(xy);
      if (l.k === "river") wash += '<path class="cm-wash" d="' + curve(p) + '"' + (l.w ? ' style="stroke-width:' + l.w + 'px"' : "") + "/>";
      lines += sketch(p, l.k === "river" ? "cm-river" : "cm-coast");
    });
    var waves = each((m.sea && m.sea.waves) || [], function (ll) {
      var c = xy(ll), x = c[0], y = c[1];
      return '<path class="cm-wave" d="M' + f(x - 16) + " " + f(y) + "q8 -7 16 0t16 0" + '"/>';
    });
    var seen = {}, rivers = "";
    m.water.slice().sort(function (a, b) { return b.p.length - a.p.length; }).forEach(function (l) {
      if (!l.n || seen[l.n] || l.k !== "river") return;
      seen[l.n] = 1;
      var c = xy(l.p[Math.floor((l.p.length - 1) * (l.at || 0.5))]);
      /* 寬的河（有給 w）字放在河的左側，不要蓋進聚落 */
      rivers += l.w ? '<text class="cm-rv" x="' + f(c[0] - l.w / 2 - 6) + '" y="' + f(c[1]) + '" text-anchor="end">' + l.n + "</text>"
        : '<text class="cm-rv" x="' + f(c[0] + 10) + '" y="' + f(c[1] - 8) + '">' + l.n + "</text>";
    });
    var links = each(m.links || [], function (k) {
      var a = xy(byName(k.a).ll), b = xy(byName(k.b).ll), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, bend = 18;
      var cx = mx - dy / len * bend, cy = my + dx / len * bend;
      return '<path class="cm-link" d="M' + f(a[0]) + " " + f(a[1]) + "Q" + f(cx) + " " + f(cy) + " " + f(b[0]) + " " + f(b[1]) + '"/>' +
        (k.lab === "mid" ? '<text class="cm-lt" x="' + f(mx - 14) + '" y="' + f(my + 6) + '" text-anchor="end">' + k.t + "</text>"
          : '<text class="cm-lt" x="' + f(b[0]) + '" y="' + f(b[1] + 46) + '" text-anchor="middle">' + k.t + "</text>");
    });
    /* 距離圈：以住處為圓心的虛線圓，圓頂標距離 */
    var rings = "", home = m.points.filter(function (p) { return p.kind === "stay"; })[0];
    if (m.rings && home) {
      var hc = xy(home.ll);
      m.rings.forEach(function (g) {
        var rr = g.r * K / 111320, pts = [];
        for (var i = 0; i <= 28; i++) { var a = i / 28 * 6.283; pts.push([hc[0] + Math.cos(a) * rr, hc[1] + Math.sin(a) * rr]); }
        rings += '<path class="cm-ring" d="' + curve(pts) + '"/><text class="cm-ring-t" x="' + f(hc[0] + rr * 0.77 + 6) + '" y="' + f(hc[1] + rr * 0.64 + 4) + '">' + g.t + "</text>";
      });
    }
    /* 路線：依 route 順序把地點連成紅色虛線；steps 有對到地點的，在地點左上角標號碼 */
    var route = "", badges = {};
    if (m.route && m.route.length > 1) route = '<path class="cm-route" d="' + curve(m.route.map(function (nm) { return xy(byName(nm).ll); })) + '"/>';
    var no = 0;
    (m.steps || []).forEach(function (st) { no++; if (st.n) badges[st.n] = (badges[st.n] ? badges[st.n] + "・" : "") + no; });
    var marks = each(m.points, function (p) {
      var c = xy(p.ll), x = c[0], y = c[1];
      /* 框外的地點：在邊框內側畫一個指向它的箭頭，旁邊寫名稱 */
      var mg = 26;
      if (x < mg || x > W - mg || y < mg || y > H - mg) {
        var ex = Math.max(mg, Math.min(W - mg, x)), ey = Math.max(mg, Math.min(H - mg, y));
        var ang = Math.atan2(y - ey || 0.001, x - ex || 0.001) * 180 / Math.PI;
        var right = ex > W / 2, lx = ex + (right ? -18 : 18), anchor = right ? "end" : "start";
        var href0 = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(p.q || p.n);
        return '<a' + (p.cat ? ' class="cm-c-' + p.cat + '"' : "") + ' href="' + attr(href0) + '" target="_blank" rel="noopener noreferrer"><title>' + p.n + "：開 Google 地圖</title>" +
          '<path class="cm-edge" transform="translate(' + f(ex) + " " + f(ey) + ") rotate(" + f(ang) + ')" d="M10 0 L-6 -7 L-3 0 L-6 7 Z"/>' +
          '<text class="cm-n cm-n-edge" x="' + f(lx) + '" y="' + f(ey + 2) + '" text-anchor="' + anchor + '">' + p.n + "</text>" +
          (p.sub ? '<text class="cm-s" x="' + f(lx) + '" y="' + f(ey + 19) + '" text-anchor="' + anchor + '">' + p.sub + "</text>" : "") + "</a>";
      }
      var tone = p.kind === "stay" ? "cm-blob-stay" : p.icon === "garden" || p.icon === "castle" ? "cm-blob-green" : "cm-blob";
      /* 標籤放上方時，名稱再往上推一行，小註寫在名稱和圖示之間，才不會壓到圖示 */
      var pos = { r: [30 * Q, 8, "start"], l: [-30 * Q, 8, "end"], t: [0, (p.sub ? -52 : -32) * Q, "middle"], b: [0, 44 * Q, "middle"] }[p.pos || "r"];
      var tx = x + pos[0], ty = y + pos[1];
      var label = '<g><text class="cm-n' + (p.kind === "stay" ? " cm-n-stay" : "") + '" x="' + f(tx) + '" y="' + f(ty) + '" text-anchor="' + pos[2] + '">' + p.n + "</text>" +
        (p.sub ? '<text class="cm-s" x="' + f(tx) + '" y="' + f(ty + 20 * Q) + '" text-anchor="' + pos[2] + '">' + p.sub + "</text>" : "") + "</g>";
      var href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(p.q || p.n);
      return '<a' + (p.cat ? ' class="cm-c-' + p.cat + '"' : "") + ' href="' + attr(href) + '" data-icon="' + attr(p.icon || "") + '" data-n="' + attr(p.n) + '" data-q="' + attr(p.q || p.n) + '" data-sub="' + attr(p.sub || "") + '" target="_blank" rel="noopener noreferrer"><title>' + p.n + "：開 Google 地圖</title>" +
        '<circle class="cm-dot ' + tone + '" cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(24 * Q) + '"/>' + '<g class="cm-ic" transform="translate(' + f(x) + " " + f(y) + ') scale(' + IS + ')">' + (ICON[p.icon] || ICON.dot) + "</g>" + label +
        (badges[p.n] ? '<circle class="cm-no" cx="' + f(x - 22) + '" cy="' + f(y - 22) + '" r="12"/><text class="cm-no-t" x="' + f(x - 22) + '" y="' + f(y - 17) + '" text-anchor="middle">' + badges[p.n] + "</text>" : "") + "</a>";
    });
    var bar = m.scale * K / 111320, bx = 30, by = H - 34;
    var scale = sketch([[bx, by], [bx + bar, by]], "cm-bar") + '<path class="cm-bar" d="M' + bx + " " + (by - 7) + "v7M" + f(bx + bar) + " " + (by - 7) + 'v7"/>' +
      '<text class="cm-s" x="' + bx + '" y="' + (by - 12) + '">' + (m.scale >= 1000 ? m.scale / 1000 + " km" : m.scale + " m") + "</text>";
    var north = '<g class="cm-north" transform="translate(' + (W - 44) + "," + (H - 60) + ')"><path class="cm-ink" d="M0 -20 L6 4 L0 0 L-6 4 Z"/><path class="ic" d="M0 0 L6 4 L0 22 L-6 4"/><text y="-26" text-anchor="middle">N</text></g>';
    var sea = m.sea ? (function (c) { return '<text class="cm-sea" x="' + f(c[0]) + '" y="' + f(c[1]) + '" text-anchor="middle">' + m.sea.t + "</text>"; })(xy(m.sea.ll)) : "";
    var steps = m.steps ? (m.steps.length ? '<ol class="cm-steps">' + each(m.steps, function (st) {
      return "<li>" + (st.t ? '<span class="tm">' + st.t + "</span>" : "") + "<span>" + st.text + "</span></li>";
    }) + "</ol>" : "") + (m.stepsNote ? '<p class="fine" style="margin:6px 0 0">' + m.stepsNote + "</p>" : "") : "";
    /* 分類按鈕：一組 radio，選到哪一類就只顯示那一類的地點（CSS :has 判斷，不用 JS） */
    var filters = m.filters ? '<div class="cm-filter" role="radiogroup" aria-label="篩選地點">' + each(m.filters, function (fl, i) {
      return '<label><input type="radio" name="cmf-' + m.id + '" value="' + fl.v + '"' + (i ? "" : " checked") + ">" + fl.t + "</label>";
    }) + "</div>" : "";
    /* data-bb、data-wh：「我在哪」把手機定位換算成圖上的點（跟 xy() 同一套算法） */
    return '<figure class="citymap' + (m.kind ? " cm-" + m.kind : "") + (m.dense ? " cm-dense" : "") + '" data-bb="' + [s, w, n, e].join(",") + '" data-wh="' + W + "," + H + '">' + filters + '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + attr(m.title + "示意地圖") + '">' +
      areas + wash + roads + lines + waves + rails + trees +
      head + alabels + rings + route + links + rivers + sea + scale + north +
      '<g class="cm-marks">' + marks + "</g></svg>" +
      '<figcaption><span class="mf-t">' + m.title + '<button type="button" class="cm-locate">' + T.mapMe.btn + '</button></span><span class="fine cm-me-st" hidden></span>' + steps + "</figcaption></figure>";
  }
  /* 地點小插圖：以 (0,0) 為中心、約 32px 大。ic＝墨線，其餘 class 是填色 */
  var ICON = {
    dot: '<circle class="cm-ink" r="5"/>',
    plane: '<path class="ic cm-f-mark" d="M-3 1 L-9 -10 H-4 L5 -2 Z M-2 6 L-6 13 H-1 L6 4 Z"/><path class="ic cm-f-paper" d="M-15 4 L10 -5 Q17 -6 15 -1 Q14 2 9 3 L-8 9 Q-13 10 -15 4 Z"/>',
    stay: '<path class="ic cm-f-mark" d="M-15 -1 L0 -15 L15 -1 Z"/><path class="ic cm-f-paper" d="M-11 -1 V13 H11 V-1"/><path class="ic" d="M-3 13 V5 H3 V13"/>',
    station: '<rect class="ic cm-f-paper" x="-11" y="-14" width="22" height="23" rx="6"/><rect class="ic" x="-7" y="-10" width="14" height="7" rx="2"/><circle class="cm-ink" cx="-5.5" cy="3" r="1.8"/><circle class="cm-ink" cx="5.5" cy="3" r="1.8"/><path class="ic" d="M-7 9 L-11 15 M7 9 L11 15"/>',
    market: '<path class="ic cm-f-mark" d="M-14 -9 H14 L12 -3 H-12 Z"/><path class="ic" d="M-7 -9 L-6 -3 M0 -9 V-3 M7 -9 L6 -3"/><path class="ic cm-f-paper" d="M-11 -3 V12 H11 V-3"/><path class="ic cm-f-water" d="M-7 5 Q-1 0 5 5 Q-1 10 -7 5 Z M5 5 L9 2 V8 Z"/>',
    lantern: '<path class="ic" d="M0 -18 V-13"/><path class="ic" d="M-4 -13 H4 M-4 13 H4"/><ellipse class="ic cm-f-lan" rx="8" ry="11"/><path class="ic" d="M-8 -3 H8 M-7 4 H7"/>',
    garden: '<path class="ic cm-f-green" d="M-14 -6 Q0 -13 14 -6 L11 -4 H-11 Z"/><path class="ic cm-f-paper" d="M-5 -4 V2 H5 V-4"/><path class="ic" d="M-3 2 L-9 14 M3 2 L5 14"/><path class="ic cm-w" d="M-15 15 Q-5 12 15 15"/>',
    shop: '<path class="ic cm-f-gold" d="M-10 -5 H10 L12 13 H-12 Z"/><path class="ic" d="M-5 -5 Q-5 -13 0 -13 Q5 -13 5 -5"/>',
    castle: '<path class="ic cm-f-green" d="M-8 -12 Q0 -18 8 -12 L6 -10 H-6 Z"/><path class="ic cm-f-paper" d="M-5 -10 V-5 H5 V-10"/><path class="ic cm-f-green" d="M-12 -5 Q0 -11 12 -5 L10 -3 H-10 Z"/><path class="ic cm-f-paper" d="M-8 -3 V3 H8 V-3"/><path class="ic cm-f-green" d="M-15 3 Q0 -2 15 3 L13 5 H-13 Z"/><path class="ic cm-f-stone" d="M-12 5 L-15 15 H15 L12 5 Z"/><circle class="cm-f-gold" cx="-7" cy="-13" r="1.8"/><circle class="cm-f-gold" cx="7" cy="-13" r="1.8"/>',
    fish: '<path class="ic cm-f-water" d="M-13 0 Q-3 -10 8 0 Q-3 10 -13 0 Z M8 0 L15 -6 V6 Z"/><circle class="cm-ink" cx="-7" cy="-1.5" r="1.4"/><circle class="ic" cx="10" cy="-12" r="2"/><circle class="ic" cx="4" cy="-16" r="1.4"/>',
    lego: '<rect class="ic cm-f-mark" x="-13" y="-1" width="26" height="12" rx="1.5"/><rect class="ic cm-f-mark" x="-9" y="-4" width="5" height="3"/><rect class="ic cm-f-mark" x="4" y="-4" width="5" height="3"/><rect class="ic cm-f-gold" x="-9" y="-13" width="15" height="9" rx="1.5"/><rect class="ic cm-f-gold" x="-6" y="-16" width="4" height="3"/><rect class="ic cm-f-gold" x="1" y="-16" width="4" height="3"/>',
    bath: '<path class="ic cm-f-water" d="M-13 3 Q0 15 13 3 Z"/><path class="ic" d="M-6 0 q-3 -4 0 -8 t0 -8 M0 0 q-3 -4 0 -8 t0 -8 M6 0 q-3 -4 0 -8 t0 -8"/>',
    conbini: '<rect class="ic cm-f-paper" x="-12" y="-5" width="24" height="17"/><path class="ic cm-f-mark" d="M-13 -5 H13 L11 -11 H-11 Z"/><path class="ic" d="M-4 12 V4 H4 V12"/>',
    cart: '<path class="ic" d="M-15 -10 H-10 L-6 6 H10 L13 -5 H-8"/><path class="ic cm-f-gold" d="M-7 -3 H11 L9 3 H-5 Z"/><circle class="cm-ink" cx="-3" cy="11" r="2"/><circle class="cm-ink" cx="8" cy="11" r="2"/>',
    pharmacy: '<rect class="ic cm-f-paper" x="-11" y="-11" width="22" height="22" rx="4"/><path class="ic cm-f-mark" d="M-3 -7 H3 V-3 H7 V3 H3 V7 H-3 V3 H-7 V-3 H-3 Z"/>',
    laundry: '<rect class="ic cm-f-paper" x="-11" y="-13" width="22" height="26" rx="3"/><circle class="ic cm-f-water" cy="2" r="7"/><path class="ic" d="M-7 -9 H-2"/>',
    fuel: '<rect class="ic cm-f-mark" x="-10" y="-13" width="14" height="26" rx="2"/><rect class="ic cm-f-paper" x="-7" y="-9" width="8" height="6"/><path class="ic" d="M4 -6 L9 -2 V8 Q9 11 6 11"/>',
    clinic: '<circle class="ic cm-f-paper" r="12"/><path class="ic cm-f-green" d="M-3 -8 H3 V-3 H8 V3 H3 V8 H-3 V3 H-8 V-3 H-3 Z"/>',
    parking: '<rect class="ic cm-f-water" x="-11" y="-12" width="22" height="22" rx="4"/><path class="ic" d="M-4 6 V-6 H1.5 Q6 -6 6 -1.5 Q6 3 1.5 3 H-4"/>',
    temple: '<path class="ic cm-f-stone" d="M-15 -2 Q0 -14 15 -2 L12 0 H-12 Z"/><path class="ic cm-f-paper" d="M-9 0 V12 H9 V0"/><path class="ic" d="M-3 12 V5 H3 V12"/>',
    gassho: '<path class="ic cm-f-thatch" d="M0 -17 L13 8 H-13 Z"/><path class="ic cm-f-snow" d="M0 -17 L5 -7.5 H-5 Z"/><path class="ic cm-f-paper" d="M-10 8 V13 H10 V8"/><path class="ic" d="M-4 -2 H4 M-7 3 H7"/>',
    view: '<rect class="ic cm-f-paper" x="-12" y="-7" width="24" height="16" rx="3"/><circle class="ic cm-f-water" cy="1" r="5"/><path class="ic" d="M-5 -7 L-3 -11 H3 L5 -7"/>',
    street: '<path class="ic cm-f-paper" d="M-14 12 V-2 L-7 -8 L0 -2 L7 -8 L14 -2 V12 Z"/><path class="ic" d="M-10 12 V4 H-4 V12 M3 2 H10 V7 H3 Z"/><path class="ic cm-f-lan" d="M-1 -1 h3 v5 h-3 Z"/>',
    bridge: '<path class="ic cm-f-mark" d="M-15 3 Q0 -11 15 3 L15 7 Q0 -6 -15 7 Z"/><path class="ic" d="M-11 1 V-4 M11 1 V-4 M-11 -4 Q0 -14 11 -4"/><path class="ic cm-w" d="M-16 13 Q-6 9 4 13 T16 13"/>',
    tower: '<path class="ic" d="M-6 15 L-2 -12 H2 L6 15 M-4.6 5 H4.6 M-3.4 -3 H3.4 M-5.5 11 L3 5 M5.5 11 L-3 5"/><path class="ic cm-f-mark" d="M-3 -12 L0 -18 L3 -12 Z"/>',
    oasis: '<ellipse class="ic cm-f-water" cy="-5" rx="14" ry="4.5"/><path class="ic" d="M-7 -1 L-9 13 M7 -1 L9 13 M-12 13 H12"/>',
    train: '<path class="ic cm-f-paper" d="M-16 7 H9 Q18 7 17 1 Q13 -7 -16 -7 Z"/><path class="ic" d="M-12 -3 H8"/><path class="ic cm-f-water" d="M9 -5 Q14 -3 15 0 H9 Z"/><path class="ic" d="M-18 12 H18"/><circle class="cm-ink" cx="-10" cy="9" r="1.8"/><circle class="cm-ink" cx="4" cy="9" r="1.8"/>'
  };
  /* 航班卡片：每組一段、可以收折，去程粉紅、回程水色。首頁與交通頁共用。
     飛行時間用起降的當地時間算：日本比台灣快 1 小時，去程扣 1 小時、回程加 1 小時 */
  function flightCards() {
    function end(a, right) {
      return '<span class="c' + (right ? " r" : "") + '"><span class="tm">' + a[2] + '</span><span class="ap"><b>' + a[1] + "</b> " + a[0] + "</span></span>";
    }
    var plane = '<svg class="tic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 13.5 20 6.5c1.2-.4 2 .8 1 1.7L7.5 17.5 3 13.5zM9 11 6 5.5 8.5 5l5 4.5M11 15l-1 5 2-.5 3-6"/></svg>';
    var gs = T.groups.slice().sort(function (a, b) { return (b.id === T.team) - (a.id === T.team); });
    return '<div class="fgroups">' + each(gs, function (g) {
      /* 每組可以收折（details）。選了家庭時，別組預設收起來、標題變淡；沒選就全部展開 */
      var off = T.team && T.team !== g.id;
      return '<details class="fgroup' + (off ? " is-off" : "") + '"' + (off ? "" : " open") + '><summary class="flight-h"><span class="kanji g-' + g.id + '">' + g.tag + '</span><span class="nm">' + g.name + '</span><span class="ct">' + g.people + "</span>" + mineTag(g) + '</summary><div class="fpair">' +
        each(T.transport.flights[g.id], function (f) {
          return '<div class="fcard ' + (f.dir === "去程" ? "fc-out" : "fc-back") + '"><div class="fc-h"><span class="fc-dir">' + plane + f.dir + '</span><span class="fc-date">' + f.date + "</span></div>" +
            '<div class="fc-t">' + end(f.from) + '<span class="mid">' + plane + "<span>" + fDur(f) + "</span></span>" + end(f.to, true) + "</div>" +
            '<span class="fc-n">' + (f.v2label || f.label) + (f.note ? "，" + f.note : "") + "</span></div>";
        }) + "</div></details>";
    }) + "</div>";
  }

  /* 每天細項的小標題與清單，在 v2 版面改成段落內換行 */
  function flatten(html) {
    return html.replace(/<h3>(.*?)<\/h3><ul>(.*?)<\/ul>/g, function (m, h, ul) {
      return "<p>" + h + "<br>" + ul.replace(/<li>(.*?)<\/li>/g, "$1<br>").replace(/<br>$/, "") + "</p>";
    });
  }

  /* 家人登入後才拿得到的資料（assets/trip-private.js → window.TRIP_PRIVATE，內容在 Notion），蓋到 trip-data.js 上。
     沒登入時載不到，T.guest 是 true：要登入的頁面換成登入卡片，總覽只留封面、倒數和天氣。
     登入了但 Notion 暫時讀不到（TRIP_PRIVATE_ERROR）也當訪客畫，卡片改成提示稍後再試。 */
  T.guest = !window.TRIP_PRIVATE;
  T.privateError = !!window.TRIP_PRIVATE_ERROR;
  (function merge(a, b) {
    for (var k in b) {
      var x = b[k];
      if (x && typeof x === "object" && !Array.isArray(x) && a[k] && typeof a[k] === "object" && !Array.isArray(a[k])) merge(a[k], x);
      else a[k] = x;
    }
  })(T, window.TRIP_PRIVATE || {});
  document.documentElement.classList.toggle("is-guest", T.guest);
  /* 私人資料裡的組別（旅伴、航班、地面交通三張表）是 Notion 上的字（春、鄉、祈），換成網站的代號；
     對照只有 trip-data.js 的 groups 一份。已經是代號的（舊的私人資料頁區塊）照舊 */
  (function () {
    function gid(t) { var g = T.groups.filter(function (x) { return x.tag === t || x.id === t; })[0]; return g ? g.id : t; }
    ((T.people || {}).families || []).forEach(function (f) { f.group = gid(f.group); });
    var tr = T.transport || {};
    if (tr.flights) { var fl = {}; for (var k in tr.flights) fl[gid(k)] = tr.flights[k]; tr.flights = fl; }
    (tr.ground || []).forEach(function (g) { if (g.who) g.who = g.who.map(gid); });
  })();

  /* 行程、時間軸、門票、出發前確認、地點、待購清單在 Notion 維護。assets/notion-data.js（window.TRIP_NOTION）由 Cloudflare
     即時讀 Notion 產生（家人登入才拿得到）；有就蓋掉 trip-data.js 和私人資料裡的同一塊。
     Notion 上的組別、交通方式是中文（春、飛機），在這裡換成網站的代號；地圖（map）這些 Notion 沒有的欄位照 trip-data.js 同一天的。 */
  (function (N) {
    if (!N) return;
    var it = T.itinerary, way = {};
    for (var k in it.ways) way[it.ways[k]] = k;
    function gid(tag) { var g = T.groups.filter(function (x) { return x.tag === tag; })[0]; return g ? g.id : null; }
    function gids(a) { return a ? a.map(gid).filter(Boolean) : null; }
    if (N.days && N.days.length) it.days = N.days.map(function (d) {
      var base = it.days.filter(function (x) { return x.date === d.date; })[0] || {}, out = {};
      for (var b in base) out[b] = base[b];
      for (var n in d) out[n] = d[n];
      out.crew = gids(d.crew) || [];
      out.pending = d.pending ? gid(d.pending) : null;
      out.plan = d.plan.map(function (p) {
        return { t: p.t, text: p.text, way: way[p.way] || null, must: p.must, who: gids(p.who), url: p.url || null, at: p.at || null, park: p.park || null,
          km: p.km || 0, min: p.min || 0, note: p.note || "", alt: p.alt || null, sub: !!p.sub };
      });
      return out;
    });
    if (N.tickets) it.tickets = N.tickets.map(function (t) { var o = {}; for (var x in t) o[x] = t[x]; o.who = gids(t.who); return o; });
    if (N.places && N.places.length) T.transport.places.list = N.places;
    if (N.meals) T.meals = N.meals;      /* 用餐：一餐一列，at 是決定吃的餐廳（空的就是還沒定） */
    if (N.stores) T.stores = N.stores;   /* 店家總表：哪些店要出現在逛街地圖、我在店裡，上網找分店用的日文名 */
    if (N.shopping) T.coupons.shopping.list = N.shopping;
    if (N.prep) T.prepList = N.prep;   /* 行前清單：出發前確認、出發手續、打包清單（畫法在下面「行前清單」那段） */
  })(window.TRIP_NOTION);

  /* 人數一律從「旅伴」表算（people.families 每家的組別、大人數、小孩數），不手打：
     - 文字裡寫 {人:春鄉} → 「14 人」、{人大小:春鄉} → 「14 人（9 大 5 小）」、{大小:春鄉} → 「9 大 5 小」，組別用春、鄉、祈的字。
     - 組別卡的「11 人 · 7 大 4 小」照這一組算；租車卡的「6 人（4 大 2 小）」照那台車的 families 算。
     - 每天「當晚」「住宿」只要寫地名（例如「名古屋」），後面的人數照當天組別算：扣掉住宿未定的組、扣掉當天回台的組（期間最後一天）。
     沒登入（沒有旅伴表）時照 trip-data.js 組別卡原本寫的人數 */
  (function () {
    var fams = T.people.families || [];
    function heads(ids) {
      var a = 0, k = 0;
      ids.forEach(function (id) {
        var g = group(id), f = fams.filter(function (x) { return x.group === id; });
        if (fams.length) f.forEach(function (x) { a += x.na; k += x.nk; });
        else if (g) { var m = /(\d+) 大 (\d+) 小/.exec(g.count || ""); if (m) { a += +m[1]; k += +m[2]; } }
      });
      return { n: a + k, a: a, k: k };
    }
    function ids(tags) { return T.groups.filter(function (g) { return tags.indexOf(g.tag) >= 0; }).map(function (g) { return g.id; }); }
    function say(h, kind) { return kind === "大小" ? h.a + " 大 " + h.k + " 小" : h.n + " 人" + (kind === "人大小" ? "（" + h.a + " 大 " + h.k + " 小）" : ""); }
    if (fams.length) T.groups.forEach(function (g) {
      var h = heads([g.id]), re = /^\d+ 人( · \d+ 大 \d+ 小)?/;
      g.count = g.count.replace(re, h.n + " 人 · " + h.a + " 大 " + h.k + " 小");
      ["people", "brief"].forEach(function (x) { if (g[x]) g[x] = g[x].replace(re, h.n + " 人"); });
    });
    if (fams.length) (T.people.cars || []).forEach(function (c) {
      var a = 0, k = 0;
      /* 一家拆兩台車時，用 part 寫這台坐了那家的幾大幾小，例如 "part": { "ying": [1, 1] } */
      fams.forEach(function (f) {
        if ((c.families || []).indexOf(f.id) < 0) return;
        var p = (c.part || {})[f.id];
        a += p ? p[0] : f.na; k += p ? p[1] : f.nk;
      });
      if (c.title && a + k) c.title = c.title.replace(/\d+ 人（\d+ 大 \d+ 小）/, say({ n: a + k, a: a, k: k }, "人大小"));
    });
    var TOKEN = new RegExp("\\{(人大小|人|大小):([" + T.groups.map(function (g) { return g.tag; }).join("") + "]+)\\}", "g");
    (function walk(o) {
      for (var x in o) {
        var v = o[x];
        if (typeof v === "string") { if (v.indexOf("{") >= 0) o[x] = v.replace(TOKEN, function (m, kind, tags) { return say(heads(ids(tags)), kind); }); }
        else if (v && typeof v === "object") walk(v);
      }
    })(T);
    T.itinerary.days.forEach(function (d) {
      var place = (d.night || "").split(" · ")[0].trim();
      if (!place || place === "返台") return;
      var who = (d.crew || []).filter(function (id) { var g = group(id); return id !== d.pending && !(g && g.period && g.period.split("–")[1] === d.date); });
      if (!who.length) return;
      var h = heads(who);
      d.night = place + " · " + say(h, "人大小");
      if (d.stay) d.stay = d.stay.split(" · ")[0].trim() + " · " + say(h);
    });
  })();

  /* 現在的日期。網址加 ?today=2027-03-15 可以模擬旅途中的某一天（測試用） */
  var NOW = (function () {
    var q = /[?&]today=(\d{4})-(\d{2})-(\d{2})/.exec(location.search);
    return q ? new Date(+q[1], q[2] - 1, +q[3], 12) : new Date();
  })();
  /* 用哪一家的角度看：people.families 的其中一家，或沒選（null，看全部）。記在這支手機上。
     選了家庭就知道組別（T.team）和坐哪台車。換的時候整頁重新載入，樣板照新的選擇重畫，不另外寫一套即時切換。 */
  var FAM_KEY = "nagoya2027.family", famSaved = null;
  try { famSaved = localStorage.getItem(FAM_KEY); } catch (e) {}
  var FAM = T.people.families.filter(function (f) { return f.id === famSaved; })[0] || null;
  T.team = FAM ? FAM.group : null;
  var ME = T.team ? group(T.team) : null;
  function famName(f) { return f.adults + (f.kids ? "、" + f.kids : ""); }
  function myFam(f) { return FAM && FAM.id === f.id; }
  /* 這一組在行程裡的第幾天到第幾天（groups 的 period，例如 3/14–3/23）；沒選組就是整趟 */
  var span = (function () {
    var d = T.itinerary.days, p = ME ? ME.period.split("–") : [d[0].date, d[d.length - 1].date], a = 0, b = d.length - 1;
    d.forEach(function (x, i) { if (x.date === p[0]) a = i; if (x.date === p[1]) b = i; });
    return [a, b];
  })();
  function mineDay(i) { return i >= span[0] && i <= span[1]; }
  function mineItem(p, d) { return !ME || (p.who || d.crew).indexOf(T.team) >= 0; }
  /* 第幾天：選了組別就從那一組的第一天算起，不在那一組行程裡的日子沒有編號 */
  function dayNo(i) { return mineDay(i) ? i - span[0] + 1 : 0; }

  /* 選了家庭之後，跟自己這組無關的內容要變淡、收起來。判斷方式兩種：
     地點（groups 的 places：這一組會到哪些地方）、組別（資料上的 who：哪幾組的事）。沒標的就是大家都有關。 */
  function myPlace(p) { return !ME || !p || ME.places.indexOf(p) >= 0; }
  function myWho(w) { return !ME || !w || w.indexOf(T.team) >= 0; }
  function offCls(mine) { return mine ? "" : " is-off"; }
  /* 清單：自己這組的照常列，別組的收進一個預設收起來的區塊（open、close 是包住每一段的外框） */
  function fold(list, mine, row, open, close) {
    if (!ME) return open + each(list, row) + close;
    var a = list.filter(mine), b = list.filter(function (x) { return !mine(x); });
    return (a.length ? open + each(a, row) + close : "") +
      (b.length ? '<details class="fold"><summary>' + T.itinerary.team.others + "（" + b.length + "）</summary>" + open + each(b, row) + close + "</details>" : "");
  }
  /* 一整段（例如金澤住宿）：不是自己這組會到的地方就整段收起來 */
  /* 住宿頁現在看哪一間（kanazawa／nagoya），null 是還沒點過，照日期和組別決定 */
  var stayPick = null;
  function foldSec(place, label, html) {
    return myPlace(place) ? html : '<details class="fold"><summary>' + label + "（" + T.itinerary.team.others + "）</summary>" + html + "</details>";
  }

  /* WMO 天氣代碼轉成中文，以及歸成四類（給圖示和封面的雨雪效果用） */
  function wxLabel(c) {
    if (c === 0) return "晴";
    if (c <= 2) return "多雲";
    if (c === 3) return "陰";
    if (c <= 48) return "霧";
    if (c <= 57) return "毛毛雨";
    if (c <= 67) return c === 61 ? "小雨" : c === 65 ? "大雨" : "雨";
    if (c <= 77) return c === 71 ? "小雪" : c === 75 ? "大雪" : "雪";
    if (c <= 82) return "陣雨";
    if (c <= 86) return "陣雪";
    return "雷雨";
  }
  function wxKind(c) { return (c >= 71 && c <= 77) || c === 85 || c === 86 ? "snow" : c >= 51 ? "rain" : c >= 2 ? "cloud" : "sun"; }

  /* 旅途中的今天：對到行程的哪一天，寫進 T.today 給 app.js 自動跳過去 */
  (function () {
    var y = +T.start.slice(0, 4);
    if (NOW.getFullYear() !== y) return;
    var key = (NOW.getMonth() + 1) + "/" + NOW.getDate();
    T.itinerary.days.forEach(function (d, i) { if (d.date === key) T.today = { date: d.date, wd: d.wd, title: d.title, n: dayNo(i), id: "v2-day-" + d.date.replace("/", "-") }; });
  })();

  /* 某一天的行程清單（今天卡、逛街地圖共用）。today 為真（真的今天）才照日本現在的時間標「現在」「下一個」，過去的變淡
     （模擬時用網址的 now，沒帶就當作中午）。選了家庭時只列自己這組的項目，一項都沒有就回空字串 */
  var planHint = null;   /* 剛畫的那天「現在」或「下一個」是哪一項，今天卡收起來時寫成一行 */
  function dayPlan(d, today) {
    var c = T.itinerary.todayCard, it = T.itinerary;
    /* 日本現在幾分（從 0 點算）；不是今天就不標 */
    var mins = -1;
    if (today) {
      var q = new URLSearchParams(location.search), simNow = /^(\d{1,2}):(\d{2})$/.exec(q.get("now") || "");
      mins = 720;
      if (simNow) mins = +simNow[1] * 60 + +simNow[2];
      else if (!q.get("today")) {
        try { var hm = new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Tokyo", hour: "2-digit", minute: "2-digit", hour12: false }).split(":"); mins = +hm[0] * 60 + +hm[1]; } catch (e) {}
      }
    }
    function span(p) {
      var m = p.t && p.t.match(/(\d{1,2}):(\d{2})(?:\s*[–-]\s*(\d{1,2}):(\d{2}))?/);
      if (!m) return null;
      var a = +m[1] * 60 + +m[2];
      return [a, m[3] ? +m[3] * 60 + +m[4] : a];
    }
    var items = (d.plan || []).filter(function (p) { return mineItem(p, d); });
    var now = -1, next = -1;
    if (mins >= 0) items.forEach(function (p, k) {
      var r = span(p);
      if (!r) return;
      if (r[0] <= mins && mins <= r[1]) now = k;
      if (next < 0 && r[0] > mins) next = k;
    });
    function st(p, k) {
      var r = span(p);
      return k === now ? "now" : k === next ? "next" : mins >= 0 && r && r[1] < mins ? "done" : "";
    }
    planHint = now >= 0 ? ["now", items[now]] : next >= 0 ? ["next", items[next]] : null;
    /* 今天卡看「重點」時：from 之前是已經過了的（藏起來），from 到 to 是現在和下一個（連同去下一個的那段路，說明全留），後面的只留時間和地點。
       不是今天就整天都只留時間和地點 */
    var from = 0, to = -1;
    if (mins >= 0 && items.some(function (p) { return span(p); })) {
      from = now >= 0 ? now : next >= 0 ? next : items.length - 1;
      while (from && items[from - 1].way && !st(items[from - 1], from - 1)) from--;
      to = next >= 0 ? next : items.length - 1;
      if (items[to].way && to < items.length - 1) to++;
    }
    return items.length ? routeHtml(d, items, st, function (k) { return k < from ? " rt-past" : k > to ? " rt-brief" : ""; }) : "";
  }
  /* 一天的行程：地點是卡片，移動夾在兩張卡片中間（交通標籤、做什麼、公里與時間或班機）。分方案的前面加一行「方案 A」。
     每天細項和今天卡共用；今天卡多傳 stOf(p, k)，回傳 now／next／done 標出現在、下一個、已經過了 */
  /* 地點卡片的「導航」：開 Google 地圖導航到這張卡片連到的第一個地點；交通方式照前一段移動（開車、搭車、走路），沒有就讓 Google 決定 */
  function navUrl(p, prev) {
    var m = { car: "driving", bus: "driving", walk: "walking", train: "transit", coach: "transit" }[prev && prev.way];
    return "https://www.google.com/maps/dir/?api=1" + (m ? "&travelmode=" + m : "") + "&destination=" + encodeURIComponent(p.at[0].q);
  }
  /* 停車場：時間軸那一列的「地點」連到類型「停車」的地點，點了開車導航過去 */
  function parkHtml(p) {
    return each(p.park || [], function (x) {
      return '<span class="rt-park"><a class="rt-nav" href="' + attr("https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=" + encodeURIComponent(x.q)) + '" target="_blank" rel="noopener noreferrer">🅿️ ' + x.n + " ↗</a>" + (x.note ? '<span class="nt">' + x.note.replace(/(^|<br>)([^：<]{1,4}：)/g, "$1<b>$2</b>") + "</span>" : "") + "</span>";
    });
  }
  /* 開車回住處那一段：跟停車場同一種樣子，導航到住處，有完整地址就多一顆「給司機看的地址」 */
  function homeHtml(p, next, d) {
    var at = p.way === "car" && next && next.at && next.at[0], key = stayOf(d.night), a = key && taxi(key);
    return at && T.transport.places.list.some(function (x) { return x.name === at.n && x.type === "住宿"; }) ? '<span class="rt-park rt-home"><a class="rt-nav" href="' + attr(navUrl(next, p)) + '" target="_blank" rel="noopener noreferrer">🏠 ' + at.n + " ↗</a>" + (a ? taxiBtn(a, "rt-nav") : "") + "</span>" : "";
  }
  function taxiBtn(a, cls) { return '<button type="button" class="' + cls + '"' + big(a.ja, T.emergency.taxi.pre, a.name, a.ja) + ">" + T.itinerary.todayCard.taxi + " ⤢</button>"; }
  function routeHtml(d, rows, stOf, foldOf) {
    var it = T.itinerary, c = it.todayCard, alt = null;
    return '<ol class="route">' + each(rows, function (p, k) {
      var st = stOf ? stOf(p, k) : "", head = "", cls = (mineItem(p, d) ? "" : " is-off") + (st ? " is-" + st : "") + (foldOf ? foldOf(k) : ""), tm = '<span class="tm">' + (p.t || "") + "</span>";
      var mark = st === "now" || st === "next" ? '<span class="st">' + c[st] + "</span>" : "", info = legInfo(p, d);
      var who = p.who && !d.crew.every(function (g) { return p.who.indexOf(g) >= 0; }) ? '<span class="crew">' + each(p.who, function (g) { return '<span class="g-' + g + '">' + group(g).tag + "</span>"; }) + "</span>" : "";
      var note = p.note ? '<span class="nt">' + p.note + "</span>" : "";
      if (p.alt && p.alt !== alt) { alt = p.alt; head = '<li class="rt-alt"><span class="tm"></span><span>' + it.altLabel.replace("{x}", p.alt) + "</span></li>"; }
      /* 班機那段字長，拆成「航空公司＋班號」「起降時間」兩塊，窄的時候從中間換行 */
      if (p.way === "fly") info = each(legFlights(p, d), function (f) {
        return '<b class="km fl"><span>' + (f.v2label || f.label) + "</span> <span>" + f.from[0] + " " + f.from[2] + " → " + f.to[0] + " " + f.to[2] + "（" + fDur(f) + "）</span></b>";
      });
      else if (info) info = '<b class="km">' + info + "</b>";
      if (p.way) return head + '<li class="rt-leg' + cls + '">' + tm + '<span class="tx">' + mark + '<span class="ptag way-' + p.way + '">' + it.ways[p.way] + "</span>" + p.text +
        info + who + note + homeHtml(p, rows[k + 1], d) + parkHtml(p) + "</span></li>";
      return head + '<li class="rt-stop' + (p.sub ? " is-sub" : "") + cls + '">' + tm + '<div class="card">' + mark + '<b class="nm">' + p.text + plink(p) + "</b>" +
        (p.must ? '<span class="ptag must">' + it.mustLabel + "</span>" : "") + who +
        (p.at && p.at.length ? '<a class="rt-nav" href="' + attr(navUrl(p, rows[k - 1])) + '" target="_blank" rel="noopener noreferrer" aria-label="' + attr(it.navLabel + " " + p.at[0].n) + '">' + it.navLabel + "</a>" : "") + marketBtn(p.at) + parkMapBtn(p) + note + parkHtml(p) + "</div></li>";
    }) + "</ol>" + mealLine(d);
  }
  /* 樂園地圖、攻略：行程（今天卡也是）裡去樂園的那張卡片旁邊放按鈕。地圖按了跳窗（openMap、openVenue，在樂園頁那段）；
     「攻略」跳到樂園頁那一邊的「當天怎麼走」 */
  function parkMapBtn(p) {
    function hit(x) { return p.text.indexOf(x.match) >= 0; }
    var v = T.park.duo.venues.concat(T.park.suzuka.venues).filter(hit)[0], k = v ? (T.park.duo.venues.some(hit) ? "duo" : "suzuka") : "park";
    var guide = '<a class="rt-nav pk-go" href="#park" data-jump="' + k + '-route">📖 ' + T.park.guide + "</a>";
    if (v) return guide + each(Object.keys(T.venueMaps).filter(function (id) { return T.venueMaps[id].href === v.maps[0].href; }), function (id) { return '<button type="button" class="rt-nav pk-go" data-vmgo="' + id + '">' + MAPIC + " " + T.venueMaps[id].tab + T.park.mapOwn + "</button>"; });
    return hit(T.park) ? guide + '<button type="button" class="rt-nav pk-go" data-pkm="">' + MAPIC + ' ' + T.park.route.map.btn + "</button>" : "";
  }
  /* 近江町市場小地圖：行程和每一餐裡有排市場，就在旁邊放按鈕，按了跳窗（圖在 T.market） */
  function marketBtn(at) {
    return (at || []).some(function (p) { return p.n === T.market.place; }) ? '<button type="button" class="rt-nav mk-go">' + MAPIC + ' ' + T.market.btn + "</button>" : "";
  }
  /* 圖上的店：Notion「地點」表的美食，「平面圖位置」寫了這個市場的那些；正餐排前面 */
  function marketShops() {
    function meal(p) { return p.food.eat.indexOf("正餐") >= 0 ? 0 : 1; }
    return T.transport.places.list.filter(function (p) { return p.food && p.spot && p.spot.f === T.market.place; })
      .sort(function (a, b) { return meal(a) - meal(b); });
  }
  function marketSvg(shops) {
    var M = T.market;
    function road(d) { return '<path class="mk-e" d="' + d + '"/>'; }
    function road2(d) { return '<path class="mk-r" d="' + d + '"/>'; }
    function tx(c, x, y, t, a, rot) { return '<text class="' + c + '" x="' + x + '" y="' + y + '" text-anchor="' + (a || "middle") + '"' + (rot ? ' transform="rotate(' + rot + " " + x + " " + y + ')"' : "") + ">" + t + "</text>"; }
    var st = ["M441 40V826", "M176 0L220 369Q262 402 300 418L435 459H730", "M182 440Q240 486 292 506L435 550H730", "M160 545L270 616Q300 630 340 632H435", "M44 628L160 500Q212 444 220 369", "M441 232H730"];
    return '<svg class="mk-svg" viewBox="-60 -50 860 950" role="img" aria-label="' + attr(M.title) + '">' +
      '<path class="mk-big" d="M-26 -60V690Q-20 730 40 752L420 876L560 910M758 -60V910"/>' +
      '<path class="mk-b" d="M196 0H426V226H223Z"/><path class="mk-b" d="M46 400L137 416L258 490L426 560V800L284 768L105 704L56 650Z"/>' +
      each(st, road) + each(st, road2) +
      tx("mk-bn", 330, 60, "ふれあい館") + tx("mk-bn", 262, 712, "いちば館") +
      tx("mk-s", 510, 496, "上通り") + tx("mk-s", 510, 530, "中通り") + tx("mk-s", 158, 230, "下近江町通り", "middle", 83) +
      tx("mk-in", 441, 24, "鮮魚通り口") + tx("mk-in", -40, 672, "むさし口", "start") + tx("mk-in", 456, 850, "エムザ口", "start") + tx("mk-in", 746, 498, "パーキング口", "end") + tx("mk-in", 746, 590, "十間町口", "end") + tx("mk-in", 746, 208, "買物通り口", "end") +
      tx("mk-d", -44, -18, "↑ 東茶屋街", "start") + tx("mk-d", 786, -18, "兼六園 →", "end") + tx("mk-d", -44, 850, "↙ 金澤站", "start") + tx("mk-d", -44, 330, "← 北", "start") +
      each(M.marks, function (m) { return '<text class="mk-ic" x="' + m[1] + '" y="' + m[2] + '" text-anchor="middle">' + m[0] + "</text>"; }) +
      each(shops, function (p, i) {
        var x = -60 + p.spot.r[0] * 8.6, y = -50 + p.spot.r[1] * 9.5;
        return '<circle class="mk-p' + (p.food.eat.indexOf("正餐") >= 0 ? " is-best" : "") + '" cx="' + x + '" cy="' + y + '" r="22"/>' + tx("mk-n", x, y + 10, i + 1);
      }) + "</svg>";
  }
  /* 所有地圖共用的切換列：街上的示意地圖、市場、樂園、水族館、磁浮鐵道館、鈴鹿。on 是現在這張。
     T.openMap 的代號：@ 開頭的各自開跳窗，其他在逛街地圖裡換圖 */
  /* 用 id 找我們畫的示意地圖：行程每天的、交通頁的城市圖、住處附近的 */
  function drawn(id) {
    return (T.itinerary.walkMaps || []).concat(T.transport.cityMaps || [], Object.keys(T.stay).map(function (k) { return T.stay[k] && T.stay[k].map; })).filter(function (m) { return m && m.bbox && m.id === id; })[0];
  }
  function mapTabs(on) {
    return '<div class="mt-row" role="group" aria-label="' + attr(T.shopMap.btn) + '">' + each(T.shopMap.tabs.filter(function (t) { return t[0][0] === "@" || drawn(t[0]); }), function (t) { return '<button type="button" data-mt="' + t[0] + '" aria-pressed="' + (t[0] === on) + '">' + t[1] + "</button>"; }) + "</div>";
  }
  /* 街上、市場、樂園、各館的視窗同一個樣子：標題列（返回、－ ＋）、切換列、地圖、說明、底列。按鈕都由 mapKeys 處理，處理了回傳 true */
  function mapTop() { return '<div class="mt-top"><button type="button" class="fp-x mt-back">‹ ' + T.shopMap.back + "</button><h2>" + T.shopMap.btn + '</h2><button type="button" class="mt-z" data-zm="0.625" aria-label="' + T.shopMap.zoomOut + '">－</button><button type="button" class="mt-z" data-zm="1.6" aria-label="' + T.shopMap.zoomIn + '">＋</button></div>'; }
  /* 地圖下方的拉條：位置那行和兩顆按鈕浮在它上面；內容放 .sm-pl */
  function mapFoot(head, body) {
    return '<section class="sm-plan"><div class="sm-fl"><p class="fine sm-st"></p><div class="lg-b"><button type="button" class="sm-around">📍 ' + T.transport.places.around.btn + '</button><button type="button" class="sm-me">' + T.shopMap.me + "</button></div></div>" +
      '<button type="button" class="sm-grab" aria-label="' + T.shopMap.grab + '"><i></i><b class="sm-h">' + head + "</b></button>" + body + "</section>";
  }
  /* 拉條有三段：只剩標題、一半、拉到頂。拖標題那一條，或點一下開關。地圖鋪在底下，露出來的部分才算可以看的範圍（zoomMap 的 _inset）。
     內容換過要呼叫 dlg._sheet()。寬螢幕是固定在右邊的一欄，不能拉 */
  function mapSheet(dlg) {
    var room = dlg.querySelector(".sm-room"), box = room.querySelector(".sm-plan"), grab = box.querySelector(".sm-grab"), at = 1, s = [0, 0, 0], d = null, moved = false;
    function put(h) { box.style.height = h + "px"; }
    function snap(i) {
      var H = room.clientHeight, row = room.querySelector(".fp-tabs,.pl-city,.cm-filter"), wide = matchMedia("(min-width:900px)").matches;
      if (!H) return;
      at = i;
      box.style.height = "auto";
      var all = box.offsetHeight, head = grab.offsetHeight;
      s = [head, Math.max(head, Math.min(all, H * 0.37)), 0]; s[2] = Math.max(s[1], Math.min(all, H - 56));
      if (wide) box.style.height = ""; else put(s[at]);
      grab.setAttribute("aria-expanded", at > 0);
      [].forEach.call(room.querySelectorAll(".citymap"), function (f) { if (f._inset) f._inset(row ? row.offsetHeight + 14 : 0, (wide ? 0 : Math.min(s[at], s[1])) + 54); });   /* 54：浮著的兩顆按鈕 */
    }
    dlg._sheet = function () { snap(at); };
    grab.addEventListener("pointerdown", function (e) { d = { y: e.clientY, h: box.offsetHeight, t: e.timeStamp }; moved = false; grab.setPointerCapture(e.pointerId); box.classList.add("is-drag"); });
    grab.addEventListener("pointermove", function (e) {
      if (!d || (!moved && Math.abs(e.clientY - d.y) < 5)) return;
      moved = true; put(Math.max(s[0], Math.min(s[2], d.h + d.y - e.clientY)));
    });
    function end(e) {
      if (!d) return;
      box.classList.remove("is-drag");
      if (moved) {
        /* 甩一下就往那個方向走一段，慢慢放就停在最近的那一段 */
        var up = d.y - e.clientY, h = d.h + up, i = at;
        if (e.timeStamp - d.t < 250) i = Math.max(0, Math.min(2, at + (up > 0 ? 1 : -1)));
        else s.forEach(function (x, k) { if (Math.abs(x - h) < Math.abs(s[i] - h)) i = k; });
        snap(i);
      }
      d = null;
    }
    grab.addEventListener("pointerup", end); grab.addEventListener("pointercancel", end);
    grab.addEventListener("click", function () { if (!moved) snap(at ? 0 : 1); moved = false; });
    if (window.ResizeObserver) new ResizeObserver(function () { snap(at); }).observe(room);
    /* 位置那行出現 4 秒就淡掉，不擋地圖；字換了再出現一次 */
    var st = room.querySelector(".sm-st"), last = st.textContent;
    new MutationObserver(function () {
      if (st.textContent === last) return;
      last = st.textContent; st.style.animation = "none"; st.getBoundingClientRect(); st.style.animation = "";
    }).observe(st, { childList: true });
    snap(1);
  }
  function mapKeys(e, dlg) {
    var fig = dlg.querySelector(".sm-map:not([hidden]) .citymap"), z = e.target.closest("[data-zm]");
    if (e.target === dlg || e.target.closest(".mt-back")) dlg.close();
    else if (z) { if (fig) fig._by(+z.getAttribute("data-zm")); }
    else if (e.target.closest(".sm-me")) { if (fig) fig._me(true); }
    else if (e.target.closest(".sm-around")) { dlg.close(); var a = document.getElementById("shoparound"); if (a) a.click(); }
    else return false;
    return true;
  }
  /* 手繪地圖的拖曳、縮放，街上、市場、樂園、市場的官方地圖都用這一套：一指移動、兩指或 － ＋ 縮放（電腦用滾輪），最多 5 倍。
     改的是 SVG 的 viewBox，長寬比跟著畫面，圖不會留黑邊；字和圖示放大時跟著縮小，不會互擋。拖過的那一下不算點擊。
     抓到位置就放大 2 倍、以你為中心，之後跟著走；自己拖過、縮放過、點過設施就不再自動置中，按「◎ 回到我」才回來（_me）。
     圖上的東西重畫過要呼叫 _zoom()；_full 是整張圖的範圍、_k 是圖示縮小的比例，給 mark() 用 */
  function zoomMap(fig, most) {
    var b = fig.querySelector("svg").viewBox.baseVal, F = { x: b.x, y: b.y, w: b.width, h: b.height }, v = null, start = 0, pts = {}, from = null, gap = 0, moved = false, auto = true, top = 0, low = 0, home = null;
    fig._full = F; fig._k = 1;
    function axis(p, s, f0, f) { return s >= f ? f0 + (f - s) / 2 : Math.max(f0 - s * 0.3, Math.min(f0 + f - s * 0.7, p)); }
    function set() {
      var s = fig.querySelector("svg"), r = s.getBoundingClientRect(), me = s.querySelector(".cm-me");
      if (!r.width || r.height <= top + low) return;
      /* v 是沒被按鈕和拉條蓋住、看得到的那一塊 */
      var q = (r.height - top - low) / r.width, all = Math.max(F.w, F.h / q);
      /* 一打開看得到整張；整張放進來字會太小的（most：1px 最多放幾單位），就放大到看得清楚為止 */
      if (!v) { start = most ? Math.min(all, r.width * most) : all; v = { w: start, x: F.x + (F.w - start) / 2, y: F.y + (F.h - start * q) / 2 }; }
      v.w = Math.max(F.w / 5, Math.min(all, v.w)); v.h = v.w * q;
      v.x = axis(v.x, v.w, F.x, F.w); v.y = axis(v.y, v.h, F.y, F.h);
      s.setAttribute("viewBox", [v.x, v.y - top * v.w / r.width, v.w, v.w * r.height / r.width].map(function (n) { return n.toFixed(1); }).join(" "));
      /* 圖示在螢幕上的大小差不多固定，以手機（地圖寬 351px、看得到整個寬度）為準 */
      var u = v.w / F.w * 351 / r.width, k = fig._k = Math.max(0.42, Math.min(Math.max(1, u), 1.3 * u));
      [].forEach.call(s.querySelectorAll(".cm-marks > a,.cm-shop,.pm-p,.pm-wc,.pm-zn,.mk-ic,.mk-p,.mk-n,.mk-in,.mk-s,.mk-bn"), function (g) {
        var d = g.querySelector(".cm-dot"), c = d || g;
        if (!d && g.matches("a")) return;
        var x = +(c.getAttribute("cx") || c.getAttribute("x") || 0), y = +(c.getAttribute("cy") || c.getAttribute("y") || 0);
        if (g.classList.contains("mk-n")) y -= 10;   /* 圓圈裡的數字以圓心縮，不是以字的底線 */
        if (g._t === undefined) g._t = g.getAttribute("transform") || "";
        g.setAttribute("transform", g._t + " translate(" + x + " " + y + ") scale(" + k.toFixed(3) + ") translate(" + -x + " " + -y + ")");
      });
      if (me) me.setAttribute("transform", me.getAttribute("transform").replace(/ scale.*/, "") + " scale(" + (F.w / 600 * k).toFixed(2) + ")");
    }
    function zoom(k, cx, cy) {
      var r = fig.querySelector("svg").getBoundingClientRect(), fx = (cx - r.left) / r.width, fy = (cy - r.top - top) / (r.height - top - low), w = Math.max(F.w / 5, Math.min(Math.max(F.w, F.h * r.width / (r.height - top - low)), v.w / k)), f = w / v.w;
      v.x += fx * (v.w - w); v.y += fy * v.h * (1 - f); v.w = w; set();
    }
    function pan(dx, dy) { var k = v.w / fig.querySelector("svg").getBoundingClientRect().width; v.x -= dx * k; v.y -= dy * k; set(); }
    fig._zoom = set;
    fig._by = function (k) { var r = fig.querySelector("svg").getBoundingClientRect(); auto = false; zoom(k, r.left + r.width / 2, r.top + (top + r.height - low) / 2); };
    /* 上面的按鈕、下面的拉條蓋住幾 px；還沒自己動過地圖就重新算一次打開的樣子 */
    fig._inset = function (a, b) {
      if (a === top && b === low) return;
      top = a; low = b;
      if (auto) { v = null; set(); if (home) fig._see(home[0], home[1], true); fig._me(); } else set();
    };
    /* 把某一點移到中間；keep：自動移的，不露出圖外面的空白，之後抓到位置還是可以自動置中 */
    fig._see = function (x, y, keep) { if (!v) set(); if (!v) return; if (keep) home = [x, y]; else auto = false; v.x = x - v.w / 2; v.y = y - v.h / 2; if (keep) { v.x = Math.max(F.x, Math.min(F.x + F.w - v.w, v.x)); v.y = Math.max(F.y, Math.min(F.y + F.h - v.h, v.y)); } set(); };
    /* 從清單點過來：沒放大過的先放大，才看得出移到哪 */
    fig._go = function (x, y, w) { v.w = Math.min(v.w, w || F.w * 0.6); set(); fig._see(x, y); };
    fig._me = function (back) {
      var g = fig.querySelector(".cm-me"), m = g && /translate\(([-\d.]+) ([-\d.]+)\)/.exec(g.getAttribute("transform"));
      if (!v) set();
      if (!v || !m || !(auto || back)) { set(); return; }
      if (back || v.w > start * 0.99) { v.w = F.w / 2; set(); }
      fig._see(+m[1], +m[2], true); auto = true;
    };
    fig.addEventListener("pointerdown", function (e) {
      if (!e.target.closest("svg")) return;
      if (e.isPrimary) { pts = {}; from = [e.clientX, e.clientY]; moved = false; }
      pts[e.pointerId] = [e.clientX, e.clientY]; gap = 0;
    });
    fig.addEventListener("pointermove", function (e) {
      var p = pts[e.pointerId], ids = Object.keys(pts);
      if (!p || !v) return;
      if (ids.length === 1) {
        if (!moved && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 5) return;
        pts[e.pointerId] = [e.clientX, e.clientY]; moved = true; auto = false; pan(e.clientX - p[0], e.clientY - p[1]);
      } else if (ids.length === 2) {
        pts[e.pointerId] = [e.clientX, e.clientY];
        var a = pts[ids[0]], c = pts[ids[1]], d = Math.hypot(a[0] - c[0], a[1] - c[1]);
        pan((e.clientX - p[0]) / 2, (e.clientY - p[1]) / 2);
        if (gap) zoom(d / gap, (a[0] + c[0]) / 2, (a[1] + c[1]) / 2);
        gap = d; moved = true; auto = false;
      }
    });
    function up(e) { delete pts[e.pointerId]; gap = 0; }
    fig.addEventListener("pointerup", up); fig.addEventListener("pointercancel", up); fig.addEventListener("pointerleave", up);
    fig.addEventListener("wheel", function (e) { if (!v || !e.target.closest("svg")) return; e.preventDefault(); auto = false; zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX, e.clientY); }, { passive: false });
    fig.addEventListener("click", function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    if (window.ResizeObserver) new ResizeObserver(set).observe(fig);
    set();
  }
  T.openMap = {};
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-mt]");
    if (!b || b.getAttribute("aria-pressed") === "true") return;
    var id = b.getAttribute("data-mt"), d = b.closest("dialog");
    if (id[0] === "@" || d.classList.contains("maproom")) d.close();
    (T.openMap[id] || T.openMap.walk)(id);
  });
  /* 切換列捲到現在這張 */
  function tabsIn(dlg) { var b = dlg.querySelector('.mt-row [aria-pressed="true"]'); if (b) b.parentNode.scrollLeft = b.offsetLeft - b.parentNode.offsetLeft - 60; }
  document.addEventListener("click", function (e) {
    if (!e.target.closest(".mk-go")) return;
    e.preventDefault();
    T.openMap["@market"]();
  });
  T.openMap["@market"] = function () {
    var M = T.market, shops = marketShops(), dlg = document.createElement("dialog");
    dlg.className = "teampick shopmap maproom";
    dlg.innerHTML = '<div class="tp-in">' + mapTop() + '<div class="sm-tabs">' + mapTabs("@market") + '</div><div class="sm-room"><div class="fp-tabs">' + each(M.tabs, function (t, i) { return '<button type="button" class="fp-tab" data-mkt="' + i + '" aria-pressed="' + !i + '">' + t + "</button>"; }) + "</div>" +
      '<div class="sm-map" data-mkp="0"><figure class="citymap mk-fig" data-bb="' + M.bb.join(",") + '" data-aff="' + M.aff.join(",") + '">' + marketSvg(shops) + '<figcaption><span class="cm-me-st" hidden></span></figcaption></figure></div>' +
      '<div class="sm-map" data-mkp="1" hidden><figure class="citymap mk-img"><svg viewBox="0 0 1819 2560" role="img" aria-label="' + attr(M.tabs[1]) + '"></svg></figure></div>' +
      mapFoot(M.shopsT, '<div class="sm-pl mk-pl" data-mkp="0"><p class="mk-k">' + each(M.keys, function (k) { return "<span>" + k[0] + " " + k[1] + "</span>"; }) + "</p>" + (shops.length ? '<ol class="mk-l">' +
      each(shops, function (p) {
        return '<li><a href="' + attr("https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(p.q)) + '" target="_blank" rel="noopener noreferrer">' + p.name + " ↗</a>" + each(p.food.eat, function (t) { return "<b>" + t + "</b>"; }) +
          each(T.food.rows, function (r) { return p.food[r[0]] ? "<span><strong>" + r[1] + "</strong>　" + p.food[r[0]] + "</span>" : ""; }) + "</li>";
      }) + "</ol>" : "") + '<p class="fine">' + M.tip + M.note + '</p></div><div class="sm-pl mk-pl" data-mkp="1" hidden><p class="fine">' + M.official.tip + M.official.src + '</p><p class="mk-of">' +
      each(M.official.links, function (o) { return '<a class="rt-nav" href="' + attr(o[1]) + '" target="_blank" rel="noopener noreferrer">' + o[0] + " ↗</a>"; }) + "</p></div>") + "</div></div>";
    dlg.addEventListener("click", function (ev) {
      var t = ev.target.closest("[data-mkt]"), im = dlg.querySelector(".mk-img");
      if (mapKeys(ev, dlg) || !t) return;
      [].forEach.call(dlg.querySelectorAll("[data-mkt]"), function (b) { b.setAttribute("aria-pressed", b === t); });
      [].forEach.call(dlg.querySelectorAll("[data-mkp]"), function (p) { p.hidden = p.getAttribute("data-mkp") !== t.getAttribute("data-mkt"); });
      /* 官方地圖點開才載圖；圖上沒有紅點，「回到我」收起來 */
      dlg.querySelector(".sm-me").hidden = !im.parentNode.hidden;
      if (!im.parentNode.hidden && !im._by) { im.firstChild.innerHTML = '<image href="' + attr(M.official.img) + '" width="1819" height="2560"/>'; zoomMap(im); }
      dlg.querySelector(".sm-h").textContent = im.parentNode.hidden ? M.shopsT : M.tabs[1];
      dlg._sheet();
    });
    dlg.addEventListener("close", function () { dlg.remove(); });
    document.body.appendChild(dlg);
    dlg.showModal();
    tabsIn(dlg);
    zoomMap(dlg.querySelector(".mk-fig"));
    mapSheet(dlg);
    T.mapFollow(dlg, dlg.querySelector(".mk-fig"));
  };
  /* 店家小卡：超商的多一個連結，跳到美食頁那一家的招牌 */
  function comboLink(st, cls) {
    var i = T.food.combos.map(function (c) { return c.store; }).indexOf((st || {}).name);
    return i < 0 ? "" : '<a class="sp-map ' + (cls || "") + '" href="#food" data-jump="combo-' + i + '">' + T.food.comboSee + "</a>";
  }
  /* 行程下面一行：這天的午餐、晚餐定了沒、吃哪家，點了到美食頁那一天 */
  function mealLine(d) {
    var ms = (T.meals || []).filter(function (m) { return m.date === d.date; });
    return ms.length ? '<a class="rt-meals" href="#food" data-jump="meal-' + d.date.replace("/", "-") + '">' + EATIC + ' ' + each(ms, function (m) {
      return "<span><b>" + m.meal + "</b>" + (m.at.length ? m.at.map(function (p) { return p.n; }).join("、") : m.note || T.food.open) + "</span>";
    }) + "</a>" : "";
  }

  /* 今天卡的內容：第 i 天。旅途中放在首頁最上面，打開網站一個畫面看完當天要的東西；左右箭頭、日期選單可以切到明天或任何一天。
     行程清單見 dayPlan。那天不在自己這組行程裡就只留一行說明。 */
  /* 今天卡看多少：0 收起（日期、標題、現在或下一個一行）、1 重點、2 全部；換日期時維持 */
  var tcLevel = 0, TC_CLS = ["is-min", "is-fold", "is-full"];
  function todayCard(i) {
    var c = T.itinerary.todayCard, it = T.itinerary, d = it.days[i], ti = it.days.map(function (x) { return x.date; }).indexOf(T.today.date), rel = i - ti;
    var n = dayNo(i), id = "v2-day-" + d.date.replace("/", "-");
    var label = rel === 0 ? c.today : rel === 1 ? c.tomorrow : rel === -1 ? c.yesterday : d.date + "（" + d.wd + "）";
    var head = '<div class="tc-h"><button type="button" class="tc-nav" data-tc="' + (i - 1) + '"' + (i ? "" : " disabled") + ' aria-label="前一天">‹</button>' +
      '<select class="tc-pick" aria-label="選日期">' + each(it.days, function (x, k) { return '<option value="' + k + '"' + (k === i ? " selected" : "") + ">" + x.date + "（" + x.wd + "）</option>"; }) + "</select>" +
      '<button type="button" class="tc-nav" data-tc="' + (i + 1) + '"' + (i < it.days.length - 1 ? "" : " disabled") + ' aria-label="後一天">›</button>' +
      '<span class="k' + (rel ? " is-other" : "") + '">' + label + (n ? " · " + n + "日目" : "") + "</span>" +
      (rel ? '<button type="button" class="tc-back" data-tc="' + ti + '">' + c.back + "</button>" : "") + '<button type="button" class="tc-up" data-lv="next">' + each(c.levels, function (t, k) { return '<span class="s' + k + '">' + t + '<i class="cv' + (k === 2 ? " is-up" : "") + '"></i></span>'; }) + "</button></div>" +
      /* 標題不做成連結：整塊都能點，太容易誤觸跳走；完整行程用下面的按鈕 */
      '<p class="tc-t">' + d.title + (d.choice ? " " + d.choice : "") + "</p>";
    if (ME && !n) return '<div class="tc-in is-off">' + head + '<p class="tc-off">' + c.off + "</p></div>";
    var list = dayPlan(d, !rel), past = (list.match(/class="rt-stop[^"]* rt-past/g) || []).length;
    list = (planHint ? '<p class="tc-hint"><span class="st">' + c[planHint[0]] + "</span>" + (planHint[1].t ? "<b>" + planHint[1].t + "</b>" : "") + "<span>" + planHint[1].text + "</span></p>" : "") +
      (past ? '<button type="button" class="tc-past" data-lv="2"><i class="cv"></i>' + c.past.replace("{n}", past) + "</button>" : "") + list;
    /* 卡片底邊的收折列：收起時「展開行程」，重點時「收起」「展開全部」，全部時「收起」（哪幾顆出現由 CSS 看 TC_CLS） */
    var bar = '<div class="tc-bar"><button type="button" class="b0" data-lv="0"><i class="cv is-up"></i>' + c.close + '</button><button type="button" class="b1" data-lv="1"><i class="cv"></i>' + c.open + "</button>" +
      (/ rt-past| rt-brief/.test(list) ? '<button type="button" class="b2" data-lv="2"><i class="cv"></i>' + c.openAll + "</button>" : "") + "</div>";
    /* 當晚住哪：對到住宿的地址，有完整地址就給「給司機看的地址」；那天有開車回住處就放在那一段（homeHtml），這裡不重複 */
    var stayKey = stayOf(d.night), a = stayKey && taxi(stayKey);
    var night = d.night ? '<div class="tc-night"><span class="k">' + (rel ? c.nightOf : c.night) + '</span><span class="v">' + d.night + "</span>" +
      (a && list.indexOf("rt-home") < 0 ? taxiBtn(a, "tc-btn") : "") + "</div>" : "";
    /* 當晚住處的門鎖密碼：數字放大，點了全螢幕；還沒拿到就用紅字寫那一行說明 */
    var door = stayKey && doorLine(stayKey);
    if (door) {
      var dt = door.replace(/<[^>]+>/g, ""), pin = /\d{3,8}/.exec(dt);
      night += pin ? '<button type="button" class="tc-pin"' + big(pin[0], "門鎖密碼", d.night) + '><span class="k">門鎖密碼 ⤢</span><b>' + pin[0] + "</b></button>"
        : '<div class="tc-pin"><span class="k">門鎖密碼</span><span class="n miss">' + door + "</span></div>";
    }
    /* 「今天的地圖」打開逛街地圖、停在這天那張圖（有紅點、可以縮放）；行程頁裡的地圖維持原樣 */
    var links = '<div class="tc-links">' + (d.map ? '<button type="button" class="tc-btn shopmap-go" data-map="' + attr(d.map) + '">' + (rel ? c.mapOf : c.map) + "</button>" : "") +
      '<a class="tc-btn" href="#itinerary" data-jump="' + id + '">' + (rel ? c.fullOf : c.full) + '</a><a class="tc-btn" href="#map">' + c.route + '</a><a class="tc-btn tc-sos" href="#emergency">' + c.sos + "</a></div>";
    /* 這一組的最後一天 */
    var tax = mineDay(i) && !mineDay(i + 1) ? '<div class="tc-tax"><a class="k" href="#coupon">' + T.coupons.tax.checkTitle + " →</a>" + taxCheck() + "</div>" : "";
    return '<div class="tc-in' + (rel ? " is-other" : "") + " " + TC_CLS[tcLevel] + '">' + head + list + tax + night + links + bar + "</div>";
  }

  var views = {
    "overview-lead": function () { return T.overview.lead; },
    "hero-line": function () { return T.overview.heroLine; },
    /* 今天卡（內容在上面的 todayCard），只在旅途中出現；換日期在下面的互動區塊 */
    today: function () {
      if (!T.today) return "";
      return '<div class="tcard" id="tcard">' + todayCard(T.itinerary.days.map(function (x) { return x.date; }).indexOf(T.today.date)) + "</div>";
    },
    /* 加到桌面提示卡：先放一個藏起來的殼，要不要出現、顯示哪種說明由下面的互動區塊決定 */
    /* 首頁的店裡快捷：沒登入只有一顆「計算機」；登入的家人是 2×2 四格（圖示、名稱、一行說明：附近、店裡、掃描、計算機），
       右下角的浮動按鈕每一頁都有（首頁兩個都在）。附近、店裡按了等於按浮動按鈕裡同一顆 */
    shopnear: function () {
      if (beforeTrip() && !T.guest) return prepQuick();
      var calc = T.coupons.fx ? '<a class="shopcalc" href="#coupon"><span class="sn-t">計算機</span><span class="sn-n">換台幣、退稅</span></a>' : "";
      if (T.guest || !FAM || !T.coupons.shopping) return calc ? '<div class="shoprow">' + calc + "</div>" : "";
      var Q = T.fab.desc, A = T.transport.places.around, N = T.coupons.shopping.near;
      var cell = function (ic, t, n) { return '<span class="qi">' + ic + '</span><span class="qt">' + t + '</span><span class="qn">' + n + "</span>"; };
      return '<div class="qrow"><button type="button" class="qb qb-wide shopmap-go">' + cell(MAPIC, T.shopMap.btn, T.shopMap.lead) + "</button>" +
        /* 我在這家店：打開網頁就猜你在哪家店（render.js 的「我在店裡」那段會改按鈕上的字） */
        '<button type="button" class="qb qb-wide qb-here here-go"><span class="qi">🏬</span><span class="qt here-t">' + N.hereBtn + '</span><span class="qn here-n">' + N.hereIdle + "</span></button>" +
        '<button type="button" class="qb" data-q="shoparound">' + cell("📍", A.btn, A.lead) + "</button>" +
        '<button type="button" class="qb" data-q="shopnear">' + cell("🛒", N.btn, Q.near) + "</button>" +
        '<a class="qb" href="#shop" data-spv="item" data-prog="shop">' + cell(BAGIC, T.overview.prepQuick.shop, '<span class="pt"></span>') + "</a>" +
        '<button type="button" class="qb scan-go">' + cell("📷", T.ledger.scanBtn, T.ledger.scanSub) + "</button>" +
        (T.coupons.fx ? '<a class="qb" href="#coupon">' + cell("🧮", T.fab.calc, Q.calc) + "</a>" : "") +
        '<a class="qb" href="#emergency" data-jump="v2-say">' + cell(SAYIC, T.fab.say, Q.say) + "</a></div>";
    },
    install: function () {
      var I = T.install;
      return '<div class="inst" id="inst" hidden><img class="ic" src="assets/icons/icon-192.png" alt="" width="48" height="48">' +
        '<div class="tx"><p class="h">' + I.title + '</p><p class="ld">' + I.lead + '</p><p class="how"></p>' +
        '<div class="bt"><button type="button" class="go" hidden>' + I.btn + '</button><a class="go ext" hidden>' + I.ext + '</a><button type="button" class="no">' + I.later + "</button></div></div></div>";
    },

    "hero-tags": function () {
      var n = span[1] - span[0] + 1;
      /* 全團人數從旅伴表加總（沒有旅伴表就不顯示）。旅途中只算今天在日本的組（groups 的 period 包含今天，
         例如 3/14、3/15 相逢還沒會合、3/21 起小聚已經回台）；出發前、回來後算全部 */
      var H = T.overview.hero, md = T.today && T.today.date, a = 0, k = 0;
      function mdNum(s) { var p = s.split("/"); return +p[0] * 100 + +p[1]; }
      var here = T.groups.filter(function (g) { var p = g.period.split("–"); return !md || (mdNum(md) >= mdNum(p[0]) && mdNum(md) <= mdNum(p[1])); }).map(function (g) { return g.id; });
      (T.people.families || []).forEach(function (f) { if (here.indexOf(f.group) >= 0) { a += f.na; k += f.nk; } });
      var all = a + k ? [{ t: (md ? H.allPeopleToday : H.allPeople).replace("{n}", a + k).replace("{a}", a).replace("{k}", k), c: "green" }] : [];
      var tags = ME ? [{ t: ME.label, c: "salmon" }, { t: ME.count, c: "green" }].concat(all, [{ t: n + " 天 " + (n - 1) + " 夜", c: "sky" }]) : T.overview.hero.tags || [];
      return '<div class="tags">' + each(tags, function (t) { return '<span class="tag tag-' + t.c + '">' + t.t + "</span>"; }) + "</div>";
    },
    /* 首頁的航班、動線：只留一行摘要，詳細在交通頁（航班只列自己這組；沒選家庭就請他選） */
    flights: function () {
      var B = T.overview.brief, fs = T.team && T.transport.flights[T.team];
      return '<p class="ov-brief"><span class="ob-h"><b>' + B.flights + '</b><a href="#journey">' + B.more + "</a></span>" +
        (fs ? each(fs, function (f) { return "<span>" + f.dir + " " + f.date + " " + f.from[2] + " " + f.from[0] + " → " + f.to[0] + "・" + (f.v2label || f.label) + "</span>"; }) : "<span>" + B.noTeam + "</span>") + "</p>";
    },
    "hero-countnote": function () {
      if (!ME) return (T.overview.hero.countFrom || {}).note || "";
      var f = T.transport.flights[T.team][0];
      return "距離 " + f.date + " " + ME.name + " " + f.from[2] + " " + f.from[0] + "起飛";
    },
    "hero-title": function () { return T.overview.hero.title; },
    "hero-dates": function () {
      if (!ME) return T.overview.hero.dates;
      function f(d) { var p = d.date.split("/"); return (p[0] < 10 ? "0" : "") + p[0] + "." + (p[1] < 10 ? "0" : "") + p[1] + "（" + d.wd + "）"; }
      return T.start.slice(0, 4) + "." + f(T.itinerary.days[span[0]]) + " — " + f(T.itinerary.days[span[1]]);
    },
    "hero-tagline": function () { return T.overview.hero.line; },
    "people-lead": function () { return T.people.lead; },
    "journey-lead": function () { return T.transport.lead; },
    "timeline-lead": function () { return T.transport.timelineCaption; },
    "stay-lead": function () { return T.stay.lead; },
    "itinerary-lead": function () { return T.itinerary.lead + T.itinerary.legend; },
    "prep-lead": function () { return T.prep.lead; },
    "coupon-lead": function () { return T.coupons.lead; },
    "packing-note": function () { return T.prep.packingNote; },
    "map-lead": function () { return T.overview.mapLead; },
    "map-note": function () { return T.overview.mapNote; },
    legend: function () {
      return '<div class="legend">' + each(T.overview.route, function (r, i) {
        return '<div><span class="k">0' + (i + 1) + " " + r.place + '</span><span class="v">' + r.when + '</span><span class="n">' + r.mapNote + "</span></div>";
      }) + "</div>";
    },

    route: function () {
      var B = T.overview.brief;
      return '<p class="ov-brief"><span class="ob-h"><b>' + B.route + '</b><a href="#journey">' + B.more + "</a></span><span>" +
        T.overview.route.filter(function (r) { return myPlace(r.place); }).map(function (r) { return r.place; }).join(" → ") + "</span></p>";
    },

    /* 首頁只留一行旅伴摘要（自己這組幾人、全團幾人）；統計卡（同住人數、日期）和三組卡片都在旅伴頁 */
    overview: function () {
      var B = T.overview.brief, s = T.overview.stats.filter(function (x) { return x.mine === "people"; })[0] || { v: "", n: "" }, c = ME ? ME.count.split(" · ") : null;
      return '<p class="ov-brief"><span class="ob-h"><b>' + B.people + '</b><a href="#people">' + B.more + "</a></span><span>" +
        (c ? B.mine.replace("{v}", c[0]).replace("{n}", c[1]) + "・" + T.itinerary.team.whole + " " + s.v : s.v + "（" + s.n + "）") + "</span></p>";
    },

    people: function () {
      var p = T.people;
      return statsHtml() + groupsHtml() + sec("旅伴名單") + '<div class="ledger" id="v2-people-list">' +
        '<div class="row row-people row-head"><span class="cell-w">家庭</span><span class="cell-w">大人</span><span class="cell-w">小孩</span><span class="cell-w">人數</span><span class="cell-w g-col">同行組別</span></div>' +
        each(p.families, function (f, i) {
        return '<div class="row row-people' + (myFam(f) ? " is-mine" : "") + offCls(!T.team || f.group === T.team) + '"><span class="no-m">' + (i + 1) + '</span><span class="cell">' + f.adults +
          (myFam(f) ? '<span class="minetag">' + T.itinerary.team.myFam + "</span>" : "") + '</span><span class="cell-s">' +
          (f.kids || "—") + '</span><span class="num">' + f.n + '</span><span class="cell-s g-col">' + group(f.group).label + "</span></div>";
      }) + '</div><div class="prose plain" style="margin-top:clamp(28px,3.4vw,40px)"><div class="blk"><h3>在哪裡一起旅行？</h3><p>' + p.together + "</p></div></div>";
    },

    timeline: function () {
      var t = T.transport;
      function tlFlight(f) {
        return '<div class="tl-flight"><span class="k">' + f.date + " " + f.label + '</span><span class="rt">' + f.from[0] + " " + f.from[1] + " → " + f.to[0] + " " + f.to[1] +
          '</span><span class="tm"><span>' + f.from[2] + '</span><span>→ ' + f.to[2] + "</span></span>" + (f.note ? '<span class="nt">' + f.note + "</span>" : "") + "</div>";
      }
      /* 一天一格，內容照每日行程：組別裡有這一組就寫當天標題和住哪；在這一組的期間內、組別裡沒有，就是未定。
         當天有這一組的航班就放航班卡，回程那天只放航班。
         相鄰兩組當天內容一樣（標題、住宿、航班名稱、起訖和時間）就上下併成一格，用中性底色、上面標組別；
         由上到下照 trip-data.js 的 timelineOrder 排（待最久的那組擺中間，三組怎麼重疊都併得起來） */
      var days = T.itinerary.days, rg = (T.timelineOrder || T.groups.map(function (g) { return g.id; })).map(group).filter(Boolean);
      function at(date) { for (var i = 0; i < days.length; i++) if (days[i].date === date) return i; return -1; }
      function cell(g, d, i) {
        var p = g.period.split("–");
        if (i < at(p[0]) || i > at(p[1])) return { empty: true };
        var fl = (t.flights[g.id] || []).filter(function (f) { return f.date === d.date; }), back = fl.some(function (f) { return f.dir === "回程"; }),
          fk = fl.map(function (f) { return f.label + f.from.join() + ">" + f.to.join(); }).join("|");
        if (d.crew.indexOf(g.id) < 0) return { cls: fl.length ? "tl-" + g.id : "tl-pending", key: "?" + fk, fl: fl, tbd: true };
        return { cls: "tl-" + g.id, key: fk + "#" + (back ? "" : [d.title, d.choice, d.stay].join("|")), fl: fl, back: back, d: d };
      }
      /* 併起來的格子不放航班備註（例如「跟悠旅同一班」），各組自己的格子才放 */
      function body(c, note) {
        var html = each(c.fl, function (f) { var o = {}; for (var k in f) o[k] = f[k]; if (!note) o.note = ""; return tlFlight(o); }), d = c.d,
          tbd = "<b>未定</b><small>行程／住宿未定</small>";
        if (c.tbd) return c.fl.length ? html + '<div class="tl-unknown">' + tbd + "</div>" : tbd;
        return html + (c.back ? "" : "<b>" + d.title + "</b>" + (d.choice ? "<small>" + d.choice + "</small>" : "") + (d.stay ? "<small>住 " + d.stay.split(" · ")[0] + "</small>" : ""));
      }
      var grid = rg.map(function (g) { return days.map(function (d, i) { return cell(g, d, i); }); });
      days.forEach(function (d, i) {
        for (var r = 0, n; r < grid.length; r += n) {
          n = 1;
          if (!grid[r][i].empty) while (r + n < grid.length && !grid[r + n][i].empty && grid[r + n][i].key === grid[r][i].key) n++;
          grid[r][i].span = n; grid[r][i].who = rg.slice(r, r + n);
          for (var k = 1; k < n; k++) grid[r + k][i].span = 0;
        }
      });
      function td(c) {
        if (!c.span) return "";
        var multi = c.span > 1, off = T.team && !c.who.some(function (g) { return g.id === T.team; }) ? " is-off" : "";
        if (c.empty) return '<td class="tl-empty' + off + '" aria-label="非旅行區間"></td>';
        return "<td" + (multi ? ' rowspan="' + c.span + '"' : "") + ' class="' + (multi && c.cls !== "tl-pending" ? "tl-multi" : c.cls) + off + '">' +
          (multi ? '<span class="tl-who">' + each(c.who, function (g) { return '<span class="kanji g-' + g.id + '">' + g.tag + "</span>"; }) + "</span>" : "") + body(c, !multi) + "</td>";
      }
      var rows = each(rg, function (g, r) {
        return '<tr><th scope="row"' + (T.team && T.team !== g.id ? ' class="is-off"' : "") + '><span class="kanji g-' + g.id + '">' + g.tag + '</span><span class="nm">' + g.name + '</span><span class="rg">' + g.period + "<br>" + g.count + "</span></th>" +
          each(grid[r], td) + "</tr>";
      });
      return sec(t.timelineTitle, "", "margin-top:0") + '<p class="fine tl-intro">' + t.timelineIntro + "</p>" +
        '<div class="tl-legend">' + each(rg, function (g) { return '<span><i class="tl-' + g.id + '"></i>' + g.label + "</span>"; }) +
        '<span><i class="tl-multi"></i>幾組同行</span>' +
        '<span><i class="tl-pending"></i>' + t.pendingLegend + "</span></div>" +
        '<div class="tl-scroll" tabindex="0" role="region" aria-label="三組旅伴的日期、交通與旅行地點"><table class="tl"><thead><tr><th scope="col">旅伴</th>' + each(days, function (d) { return '<th scope="col">' + d.date + "（" + d.wd + "）</th>"; }) +
        "</tr></thead><tbody>" + rows + '</tbody></table></div><p class="fine">' + t.airportNote + ' <a class="inline-link" href="#journey" data-jump="v2-cars">查看租車分組</a></p>';
    },

    journey: function () {
      /* 名古屋租車分組（people.cars）：放在交通頁地面交通下面 */
      function carsHtml() {
        var p = T.people;
        if (!p.cars || !p.cars.length) return "";
        return sec(p.carsTitle, p.carsCount).replace('<div class="sec"', '<div class="sec" id="v2-cars"') +
          '<div class="groups" style="margin-top:clamp(20px,2.4vw,28px);grid-template-columns:repeat(auto-fit,minmax(250px,1fr))">' + each(p.cars, function (c) {
            var mine = FAM && (c.families || []).indexOf(FAM.id) >= 0;
            return '<div class="group' + (mine ? " is-mine" : FAM ? " is-off" : "") + '"><div class="body"><span class="k lab">' + c.title + (mine ? '<span class="minetag">' + T.itinerary.team.myCar + "</span>" : "") + '</span><span class="nm" style="font-size:19px;line-height:1.8">' + c.lines.join("<br>") + "</span></div></div>";
          }) + '</div><p class="note">' + p.carsNote + "</p>";
      }
      var t = T.transport;
      return sec("航班") + flightCards() + '<p class="fine">' + t.flightTimeNote + "</p>" +
        sec("地面交通").replace('<div class="sec"', '<div class="sec" id="v2-ground"') + fold(t.ground, function (g) { return myWho(g.who); }, todoRow, '<div class="ledger">', "</div>") + carsHtml() +
        sec(t.mapsTitle) + fold(t.maps, function (m) { return myPlace(m.place); }, function (m) {
          return '<figure class="map-fig"><a href="' + attr(m.src) + '" target="_blank" rel="noopener noreferrer">' +
            '<img src="' + attr(m.src) + '" alt="' + attr(m.file) + '路線圖" loading="lazy" decoding="async"></a>' +
            '<figcaption><span class="mf-t">' + m.file + '</span><span class="mf-n">' + m.note + "</span></figcaption></figure>";
        }, '<div class="maps">', "</div>") + '<p class="fine">' + t.mapsNote + "</p>";
    },

    stay: function () {
      var s = T.stay, v = s.vjw, keys = stays();
      var ext = ' target="_blank" rel="noopener noreferrer"';
      /* 上面每一間一顆切換鈕，一次只顯示一間。預設：旅途中看今晚住哪（這一組會住的才算）；不然看這一組會住的第一間；都沒有就第一間 */
      var today = T.today && T.itinerary.days.filter(function (d) { return d.date === T.today.date; })[0], tk = today && stayOf(today.night);
      var mine = keys.filter(function (key) { return myPlace(s[key].place); });
      var cur = (keys.indexOf(stayPick) >= 0 && stayPick) || (mine.indexOf(tk) >= 0 && tk) || mine[0] || keys[0];
      var tabs = '<div class="pl-city stay-tabs" role="tablist" aria-label="選住宿">' + each(keys, function (key) {
        var o = s[key];
        return '<button type="button" role="tab" data-stay="' + key + '" aria-selected="' + (key === cur) + '"' + (myPlace(o.place) ? "" : ' class="is-off"') + ">" +
          o.place + "<small>" + dash(o.period || "") + "</small></button>";
      }) + "</div>";
      function taxiBtn(key) {
        var a = taxi(key);
        return a ? '<button type="button" class="linkline big-btn"' + big(a.ja, T.emergency.taxi.pre, a.name, a.ja) + ">給司機看的地址 ⤢</button>" : "";
      }
      /* 住處照片：照片一排、平面圖一排（直接載入房源網站上的圖，不存進網站），點圖放大可以左右切換；下面一行連到房源相簿看更多。
         p = { imgs: [{ src, alt, plan }], href, text }，plan: true 的是平面圖（整張縮進框裡，不裁切）；舊格式 { src, alt } 也收 */
      function stayPhoto(p) {
        var imgs = p ? (p.imgs || (p.src ? [{ src: p.src, alt: p.alt }] : [])) : [];
        if (!imgs.length) return "";
        var list = JSON.stringify(imgs.map(function (x) { return x.src; }));
        var row = function (xs, cls) {
          return xs.length ? '<div class="stay-imgs' + cls + '">' + each(xs, function (x) {
            return '<figure><img src="' + attr(x.src) + '" alt="' + attr(x.alt || "") + '" loading="lazy" referrerpolicy="no-referrer" data-zoom="' + attr(x.src) + '" data-zoom-list="' + attr(list) + '">' +
              (x.plan && x.alt ? "<figcaption>" + x.alt + "</figcaption>" : "") + "</figure>";
          }) + "</div>" : "";
        };
        return '<div class="stay-photo">' + row(imgs.filter(function (x) { return !x.plan; }), "") + row(imgs.filter(function (x) { return x.plan; }), " is-plan") +
          (p.href ? '<a href="' + attr(p.href) + '"' + ext + ">" + (p.text || "看更多照片 ↗") + "</a>" : "") + "</div>";
      }
      /* 「<b>標籤</b>　內容」一行一行的，排成兩欄表格（左邊標籤、右邊內容）；不是這種格式的照原樣當段落 */
      function kv(lines) {
        var html = "", rows = "";
        function flush() { if (rows) html += '<div class="ledger thin stay-kv">' + rows + "</div>"; rows = ""; }
        lines.forEach(function (x) {
          var m = /^<b>([^<]{1,8})<\/b>[\s\u3000]*([\s\S]*)$/.exec(x.trim());
          if (m) rows += '<div class="row row-kv"><span class="cell-w">' + m[1] + '</span><span class="cell-b">' + m[2] + "</span></div>";
          else { flush(); html += "<p>" + x + "</p>"; }
        });
        flush();
        return html;
      }
      function paras(h) { return (h.match(/<p>[\s\S]*?<\/p>/g) || [h]).map(function (p) { return p.replace(/^<p>|<\/p>$/g, ""); }); }
      /* 住處附近：手繪地圖＋清單（超市、錢湯、公園等），標題連到 Google 地圖 */
      function nearby(o) {
        if (!o.nearby) return "";
        return sec(o.nearbyTitle) + (o.map ? '<div class="stay-map">' + cityMap(o.map) + "</div>" : "") + '<div class="ledger">' + each(o.nearby, function (c) {
          return todoRow({ kind: c.kind, when: c.when, text: c.text, title: '<a href="' + attr(c.href) + '"' + ext + ">" + c.title + " ↗</a>" });
        }) + '</div><p class="fine">' + (o.nearbyNote || "") + "</p>";
      }
      /* 各家入住日期（旅伴表的「入住日期」欄）：有人填才顯示，放在第一間 */
      function checkins() {
        var fs = T.people.families || [];
        if (!fs.some(function (f) { return f.checkin; })) return "";
        return '<div class="ledger thin" style="margin-top:clamp(28px,3.4vw,40px)">' +
          '<div class="row row-stay row-head"><span class="cell-w">家庭／旅伴</span><span class="cell-w">人數</span><span class="cell-w">入住日期</span></div>' +
          each(fs, function (f) {
            return '<div class="row row-stay' + (myFam(f) ? " is-mine" : "") + offCls(!T.team || f.group === T.team) + '"><span class="cell">' + famName(f) + '</span><span class="num">' + f.n + '</span><span class="cell-s' +
              (f.pending ? " warnc" : "") + '">' + (f.checkin || "") + "</span></div>";
          }) + "</div>";
      }
      /* Visit Japan Web 要填的住址：放在 vjw.stay 那一間（沒寫就最後一間），不住那一間的組收起來 */
      function vjw(o) {
        return foldSec(o.place, v.title, '<div class="prose plain" style="margin-top:clamp(40px,5vw,64px)"><div class="blk"><h3>' + v.title + "</h3><p>" + v.ja + "<br>" + v.en + "</p></div>" +
          '<div class="ledger thin" style="margin-top:0">' + each(v.fields, function (f) {
            return '<div class="row row-vjw"><span class="cell-w">' + f[0] + '</span><span class="cell-b">' + f[1] + "</span></div>";
          }) + '</div><p class="fine" style="margin-top:0">' + v.note + '</p><div class="links">' +
          each(v.links, function (l) { return '<a href="' + attr(l.href) + '"' + ext + ">" + l.text + "</a>"; }) + "</div></div>");
      }
      /* 一間住宿：照片、房源連結、給司機看的地址、說明（blocks 是有小標的幾段，paragraphs 是一行一行），附近、備案、房間分配 */
      function pane(key) {
        var o = s[key];
        return '<div class="stay-pane" data-stay-pane="' + key + '"' + (key === cur ? "" : " hidden") + ">" +
          foldSec(o.place, o.place + "住宿", sec(o.place, dash(o.period || "")) + '<div class="prose">' + stayPhoto(o.photo) +
          (o.house ? '<a class="linkline" href="' + attr(o.house.href) + '"' + ext + ">" + o.house.text + "</a>" : "") + taxiBtn(key) +
          each(o.blocks || [], function (b) { return '<div class="blk"><h3>' + b.title + "</h3>" + kv(paras(b.html)) + "</div>"; }) +
          (o.paragraphs ? '<div class="blk">' + kv(o.paragraphs) + "</div>" : "") + "</div>" +
          nearby(o) +
          /* 備案住宿，標題連到房源頁 */
          (o.candidates ? sec(o.candidatesTitle || "備案") + '<div class="ledger">' + each(o.candidates, function (c) {
            return todoRow({ kind: c.kind, when: c.when, text: c.text, todo: c.todo,
              title: '<a href="' + attr(c.href) + '"' + ext + ">" + c.title + " ↗</a>" });
          }) + "</div>" : "") +
          (o.rooms ? '<div class="ledger thin" style="margin-top:clamp(28px,3.4vw,40px)">' +
          '<div class="row row-room row-head"><span class="cell-w">臥室</span><span class="cell-w">床位</span><span class="cell-w">入住分配</span></div>' +
          each(o.rooms, function (r, i) {
            return '<div class="row row-room"><span class="no-m">' + (i + 1) + '</span><span class="cell">' + r[0] + '</span><span class="cell-s">' + r[1] + "</span></div>";
          }) + "</div>" : "") +
          (key === keys[0] ? checkins() : "")) +
          (v && key === (keys.indexOf(v.stay) >= 0 ? v.stay : keys[keys.length - 1]) ? vjw(o) : "") + "</div>";
      }
      return tabs + each(keys, function (key) { return pane(key); }) +
        '<div class="note" style="margin-top:clamp(36px,4.6vw,58px)"><h3>' + s.checklist.title + "</h3>" + s.checklist.text + "</div>" +
        /* 最下面：連到 Notion 房源原始資料 */
        '<div class="hub" style="margin-top:clamp(28px,3.4vw,42px)"><div class="l"><span class="t">' + s.notion.title + '</span><span class="n">' + s.notion.text + '</span></div><a class="cta" href="' +
        attr(s.notion.href) + '"' + ext + ">" + s.notion.cta + "</a></div>";
    },

    itinerary: function () {
      var it = T.itinerary;
      /* 上面一排日期按鈕，一次只顯示一天。預設是今天（旅途中），否則是這一組的第一天 */
      var first = T.today ? T.today.date : it.days[span[0]].date;
      var picker = '<div class="daypick" id="daypick" role="tablist" aria-label="選日期">' + each(it.days, function (d, i) {
        return '<button type="button" class="dchip' + (T.today && T.today.date === d.date ? " is-today" : "") + (mineDay(i) ? "" : " is-off") + '" role="tab" aria-selected="' + (d.date === first) + '" data-pick="v2-day-' + d.date.replace("/", "-") + '">' +
          '<span class="w">' + d.wd + '</span><span class="d">' + d.date.split("/")[1] + '</span><span class="n">' + (dayNo(i) ? dayNo(i) + "日目" : "—") + "</span></button>";
      }) + "</div>";
      /* 旅途中，日期那排右邊多一顆「今天」：看了別天之後一下跳回來（日期很多，今天那顆可能捲到看不見） */
      if (T.today) picker = '<div class="daypick-row">' + picker + '<button type="button" class="dtoday" data-pick="v2-day-' + T.today.date.replace("/", "-") + '">' + it.todayCard.today + "</button></div>";
      function plan(d) { return d.plan && d.plan.length ? routeHtml(d, d.plan) : ""; }
      var days = each(it.days, function (d, i) {
        var chips = [];
        if (d.choice) chips.push("二擇一");
        if (d.extra) chips.push(d.extra);
        if (d.pending) chips.push(group(d.pending).tag + " 住宿未定");
        /* 同一天有路線地圖又有手繪示意圖：合成一個地圖框，上面切換「路線｜逛街」，預設路線；只有一種就照舊 */
        var route = droute(d), walk = d.map ? cityMap(it.walkMaps.filter(function (w) { return w.id === d.map; })[0]) : "", both = route;
        if (route && walk) both = '<div class="mapsw" id="v2-map-' + d.map + '"><div class="pl-city mapsw-tabs" role="tablist">' +
          '<button type="button" role="tab" aria-selected="true" data-msw="r">' + it.route.tabRoute + '</button><button type="button" role="tab" aria-selected="false" data-msw="w">' + it.route.tabWalk + "</button></div>" +
          '<div class="mapsw-p" data-p="r">' + route + '</div><div class="mapsw-p day-map" data-p="w" hidden>' + walk + "</div></div>";
        return '<div class="day' + (d.date === first ? " is-on" : "") + (T.today && T.today.date === d.date ? " is-today" : "") + '" id="v2-day-' + d.date.replace("/", "-") + '"><div class="side"><span class="d">' + d.date + '</span><span class="w">' + d.wd + '</span><span class="dn">' + (i + 1) + "日目</span></div>" +
          '<div class="body"><div class="day-h"><span class="t">' + d.title + (d.choice ? " " + d.choice : "") + '</span><span class="crew">' +
          each(d.crew, function (c) { return '<span class="g-' + c + '">' + group(c).tag + "</span>"; }) + "</span></div>" +
          (mineDay(i) ? "" : '<span class="offnote">' + it.team.off + "</span>") + plan(d) + both + flatten(d.detail) +
          '<div class="day-f"><span>當晚：' + d.night + "</span>" + each(chips, function (c) { return '<span class="warnc">' + c + "</span>"; }) + "</div></div>" +
          (walk && !both ? '<div class="day-map" id="v2-map-' + d.map + '">' + walk + "</div>" : "") + "</div>";
      });
      function crew(ids) { return '<span class="crew">' + each(ids, function (c) { return '<span class="g-' + c + '">' + group(c).tag + "</span>"; }) + "</span>"; }
      var periods = '<div class="groups" style="margin-top:0">' + each(T.groups, function (g) {
        return '<div class="group' + mineCls(g) + '"><span class="kanji g-' + g.id + '">' + g.tag + '</span><div class="body"><span class="nm">' + g.name + mineTag(g) + '</span><span class="ct">' + g.period +
          '</span><span class="rg">' + g.brief + "</span></div></div>";
      }) + "</div>";
      var total = it.days.reduce(function (a, d) { var k = drive(d); return { km: a.km + k.km, min: a.min + k.min }; }, { km: 0, min: 0 });
      var summary = sec("行程總表") + '<p class="fine tl-intro">' + it.tableHint + "</p>" +
        (total.km ? '<p class="sum-total"><span class="ptag way-car">' + it.ways.car + "</span>" + it.driveTotal.replace("{km}", Math.round(total.km)).replace("{t}", hm(total.min)) + "</p>" : "") +
        '<div class="ledger">' + each(it.days, function (d, i) {
          return '<div class="row row-sum' + (T.today && T.today.date === d.date ? " is-today" : "") + (mineDay(i) ? "" : " is-off") + '"><a class="sum-d" href="#itinerary" data-day="' + d.date + '"><span class="d">' + d.date + '</span><span class="w">' + d.wd + " ↓</span></a>" +
            '<div class="sum-p"><div class="day-h"><span class="t">' + d.title + (d.choice ? " " + d.choice : "") + "</span>" + crew(d.crew) +
            (d.map ? '<a class="mapchip" href="#itinerary" data-jump="v2-map-' + d.map + '">地圖 ↓</a>' : "") + "</div>" + chain(d) +
            (d.note ? '<span class="cell-s warnc">' + d.note + "</span>" : "") + "</div>" +
            '<div class="sum-s">' + (d.stay ? '<span class="cell">' + d.stay + "</span>" + crew(d.crew) +
              (d.pending ? '<span class="cell-s warnc">' + group(d.pending).tag + " 住宿未定</span>" : "") : "") + "</div></div>";
        }) + "</div>";
      return '<div class="pdf-row"><button type="button" class="pdf-open">' + it.pdf.btn.replace("🖨", PRTIC) + "</button></div>" + periods + summary + sec("每天細項") + picker + '<div class="ledger days" id="days">' + days + '</div><p class="fine" style="margin-top:12px">' + it.planNote + "</p>" +
        '<div class="prose plain" style="margin-top:clamp(30px,3.6vw,44px);gap:12px"><p style="margin:0;font-size:13px;line-height:2.05;color:var(--body)">' + T.people.carsSummary +
        '</p><a href="#journey" data-jump="v2-cars" style="font-size:12.5px;letter-spacing:.1em;color:var(--mark);border-bottom:1px solid var(--mark);padding-bottom:2px;width:max-content">查看車輛分組</a></div>' +
        sec(it.ticketsTitle) + fold(it.tickets, function (t) { return myWho(t.who); }, todoRow, '<div class="ledger">', "</div>") +
        sec(it.remindersTitle, '<span id="td-count"></span><span class="sec-prog" data-prog="todo"><span class="pbar"><i></i></span></span>', "", "td-sec") + '<div class="pack" id="todos"></div>';
    },

    /* 交通頁最上面的動線示意圖：不照比例，只表達先後順序與進出的機場。點的位置、背景、說明在 trip-data.js 的 transport.routeArt；
       點有 r 的，地名、日期取自 overview.route 的第 r 個。沒有 routeArt 就不畫 */
    "route-art": function () {
      var A = T.transport.routeArt, r = T.overview.route || [];
      if (!A || !A.points) return "";
      var P = A.points.map(function (p) { var o = {}; for (var k in p) o[k] = p[k]; if (p.r != null && r[p.r]) { o.n = r[p.r].place; o.s = r[p.r].when; } return o; });
      function arc(a, b, bend, cls) {
        var mx = (P[a].x + P[b].x) / 2, my = (P[a].y + P[b].y) / 2;
        return '<path class="' + cls + '" d="M' + P[a].x + " " + P[a].y + "Q" + mx + " " + (my + bend) + " " + P[b].x + " " + P[b].y + '"/>';
      }
      return '<figure class="citymap route-art"><svg viewBox="0 0 800 300" role="img" aria-label="' + attr(A.label || "") + '">' +
        each(A.bg || [], function (x) { return '<path class="' + x.cls + '" d="' + x.d + '"/>'; }) +
        each(A.seas || [], function (x) { return '<text class="cm-sea" x="' + x.x + '" y="' + x.y + '" text-anchor="middle" style="font-size:' + x.size + 'px">' + x.t + "</text>"; }) +
        each(A.lines || [], function (l) { return arc(l[0], l[1], l[2], "cm-" + l[3]); }) +
        each(P, function (p) {
          return '<circle class="cm-dot' + (p.ic === "plane" ? " cm-blob-stay" : "") + '" cx="' + p.x + '" cy="' + p.y + '" r="24"/><g transform="translate(' + p.x + " " + p.y + ')">' + ICON[p.ic] + "</g>" +
            '<text class="cm-n" x="' + p.x + '" y="' + (p.y + 48) + '" text-anchor="middle">' + p.n + '</text><text class="cm-s" x="' + p.x + '" y="' + (p.y + 67) + '" text-anchor="middle">' + p.s + "</text>";
        }) + '</svg><figcaption><span class="mf-t">動線</span><span class="mf-n">' + (A.caption || "") + "</span></figcaption></figure>";
    },

    /* 地點清單・排路線：城市頁籤＋清單。點的順序、底部的排路線列在下面的互動區塊處理 */
    /* 地點地圖（獨立一頁）：地圖填滿，底下是抽屜。抽屜頂端（收起時也看得到）是已選的順序、城市與類型；
       往上拉才看到說明和清單。地圖、點選、抽屜拖拉在下面的互動區塊處理 */
    places: function () {
      var P = T.transport.places, cities = [];
      P.list.forEach(function (p) { if (p.city && cities.indexOf(p.city) < 0) cities.push(p.city); });
      return '<div class="mp" id="v2-places"><div class="pl-map" id="pl-map" role="region" aria-label="' + P.title + '"></div>' +
        '<button type="button" class="mp-open">' + P.open + "</button>" +
        '<div class="mp-sheet" id="mp-sheet" data-s="peek"><div class="mp-head">' +
        '<button type="button" class="mp-fold" aria-label="' + P.fold + '" title="' + P.fold + '">‹</button>' +
        '<button type="button" class="mp-grip" aria-label="' + P.expand + '"><span></span></button>' +
        '<div class="pl-sel" id="pl-sel"><span class="cnt"></span><button type="button" class="clr" hidden>' + P.clear + '</button><a class="go" target="_blank" rel="noopener noreferrer" hidden>' + P.nav + "</a></div>" +
        '<div class="pl-city" role="tablist">' + each(["全部"].concat(cities), function (c) {
          return '<button type="button" role="tab" data-city="' + c + '"' + (c === "全部" || myPlace(c) ? "" : ' class="is-off"') + ">" + c + "</button>";
        }) + '</div><div class="pl-city pl-type" role="tablist" aria-label="類型"></div><div class="pl-city pl-day" role="tablist" aria-label="日期" hidden></div></div>' +
        '<div class="mp-body"><p class="fine mp-lead">' + P.lead + "</p>" +
        '<div class="pl-view"><span class="vt"></span><button type="button" class="all" hidden>' + T.placeUi.all + '</button><button type="button" class="near">' + T.placeUi.near + '</button><span class="ns"></span></div>' +
        '<div class="pl-list" id="pl-list">' + placeList(P.list) + '</div><p class="fine pl-nomap" hidden></p><p class="fine pl-off">' + P.offline + "</p>" +
        '<div class="pl-addbox" id="pl-addbox" hidden></div></div></div></div>';
    },

    citymaps: function () {
      var t = T.transport;
      /* 走路逛街的街道地圖放在行程頁當天，這裡列入口 */
      var walks = each(T.itinerary.walkMaps, function (w) {
        var day = T.itinerary.days.filter(function (d) { return d.map === w.id; })[0];
        return '<a class="linkline' + offCls(!day || mineDay(T.itinerary.days.indexOf(day))) + '" href="#itinerary" data-jump="v2-map-' + w.id + '">' + (day ? day.date + " " : "") + w.heading + "</a>";
      });
      return sec(t.cityMapsTitle, "", "margin-top:clamp(30px,4vw,48px)") + fold(t.cityMaps, function (m) { return myPlace(m.title); }, cityMap, '<div class="citymaps">', "</div>") + '<p class="fine">' + t.cityMapsNote + "</p>" +
        (walks ? '<div class="walklinks"><span class="k">走路逛街的街道地圖在行程頁當天</span>' + walks + "</div>" : "");
    },
    "food-lead": function () { return T.food.lead; },
    food: function () {
      var f = T.food;
      /* 段落標題放在這裡、不跟著篩選重畫，跳轉列才抓得到；內容由下面的美食區塊畫進 fd-meals、fd-cands */
      return '<div id="fd">' + (T.guest ? "" : ((T.meals || []).length ? sec(f.mealsTitle, " ", "margin-top:0", "fd-meals-t") + '<div id="fd-meals"></div>' : "") +
        sec(f.listTitle, " ", "", "fd-list") + '<div id="fd-cands"></div>') + "</div>" +
        sec(f.comboTitle) + '<p class="lead">' + f.comboLead + '</p>' +
        '<div class="maps">' + each(f.combos, function (c) {
          return '<figure class="map-fig" id="combo-' + f.combos.indexOf(c) + '">' + (c.img ? '<a href="' + attr(c.img) + '" target="_blank" rel="noopener noreferrer">' +
            '<img src="' + attr(c.img) + '" alt="' + attr(c.cap) + '" loading="lazy" decoding="async"></a>' : "") +
            '<figcaption><span class="mf-t">' + c.cap + '</span><ul class="combo-list">' +
            each(c.picks, function (p) { return "<li>" + p + "</li>"; }) +
            "</ul></figcaption></figure>";
        }) + "</div>" +
        '<p class="fine">' + f.comboNote + "</p>";
    },

    /* 樂園頁：買什麼照行程裡去樂園的那幾天列票價；小孩、走法兩段在下面的樂園區塊畫（選了小孩就重畫） */
    "park-lead": function () { return T.park.lead; },
    park: function () {
      var P = T.park, K = P.ticket, days = parkDays(), kids = FAM && FAM.nk, free = kids && FAM.age < 3;
      function yen(n) { return "¥" + n.toLocaleString("en-US"); }
      function links(l) { return '<p class="pk-links">' + each(l, function (x) { return '<a class="inline-link" href="' + attr(x.href) + '" target="_blank" rel="noopener noreferrer">' + x.t + " ↗</a>"; }) + "</p>"; }
      function card(c, mid) {
        return '<div class="pk-card"><h3><span class="pk-ic">' + c.icon + "</span>" + c.title + (c.sub ? "<small>" + c.sub + "</small>" : "") + "</h3>" + (mid || "") +
          "<ul>" + each(c.list, function (x) { return "<li>" + x + "</li>"; }) + "</ul>" + links(c.links) + "</div>";
      }
      var price = each(days, function (d) {
        var b = P.bands[P.cal[d.date]];
        if (!b) return "";
        return '<div class="pk-day"><b class="pk-d">' + d.date + "（" + d.wd + "）" + (d.alt ? "<small>" + P.route.alt.replace("{x}", d.alt) + "</small>" : "") + "</b>" +
          '<span class="pk-p"><i>' + K.adult + "</i><b>" + yen(b[0]) + "</b><small>" + K.day + " " + yen(b[1]) + "</small></span>" +
          '<span class="pk-p"><i>' + K.kid + "</i><b>" + yen(b[2]) + "</b><small>" + K.day + " " + yen(b[3]) + "</small></span>" +
          (FAM && d.mine ? '<span class="pk-sum">' + K.sum.replace("{who}", FAM.na + " 大" + (kids ? " " + kids + " 小" : "")).replace("{v}", "<b>" + yen(FAM.na * b[0] + (free ? 0 : kids * b[2])) + "</b>") +
            (free ? K.sumFree.replace("{n}", FAM.age) : kids && !FAM.age ? K.sumAsk : "") + "</span>" : "") + "</div>";
      });
      function dayTxt(l) { return l.map(function (d) { return d.date + (d.alt ? " " + P.route.alt.replace("{x}", d.alt) : ""); }).join("・"); }
      /* 人潮預測：一天一格，數字 0–100，顏色照 levels；去的那幾天加框 */
      var C = P.crowd, crowd = '<div class="pk-crowd">' + each(C.days, function (d) {
        var go = days.filter(function (x) { return x.date === d[0]; })[0], lv = C.levels.filter(function (l) { return d[2] < l[0]; })[0];
        return '<div class="pk-cd is-' + lv[1] + (go ? " is-go" : "") + '"><b>' + d[0] + "</b><small>" + d[1] + "</small><i>" + d[2] + "</i><em>" + lv[2] + "</em>" + (go ? "<u>" + (go.alt ? P.route.alt.replace("{x}", go.alt) : C.go) + "</u>" : "") + "</div>";
      }) + '</div><ul class="pk-ul">' + each(C.list, function (x) { return "<li>" + x + "</li>"; }) + "</ul>" + links(C.links);
      /* 樂高以外的地方（P.duo、P.suzuka），畫法一樣；小孩照 FAM.age 分免費、幼兒、小學；還沒排進行程的也算我們家要多少 */
      function place(k) {
        var U = P[k], before = sec(P.buyTitle, "", "", k + "-buy") + '<div class="pk-cards">' + each(U.venues, function (v) {
            var go = parkDays(v.match), who = FAM && (!go.length || go.some(function (d) { return d.mine; }));
            return card(v, each([].concat(v.price), function (p) {
              var each1 = !kids ? 0 : !FAM.age ? p.kid : FAM.age < p.from ? 0 : FAM.age < 7 ? p.kid : p.grade;
              return '<div class="pk-day is-3">' + (p.t ? '<b class="pk-d">' + p.t + "</b>" : "") + each([[K.adult, p.adult], [U.grade, p.grade], [U.kid.replace("{n}", p.from), p.kid]], function (x) { return '<span class="pk-p"><i>' + x[0] + "</i><b>" + yen(x[1]) + "</b></span>"; }) +
                (who ? '<span class="pk-sum">' + K.sum.replace("{who}", FAM.na + " 大" + (kids ? " " + kids + " 小" : "")).replace("{v}", "<b>" + yen(FAM.na * p.adult + (kids || 0) * each1) + "</b>") +
                  (kids && !FAM.age ? U.sumAsk : kids && !each1 ? K.sumFree.replace("{n}", FAM.age) : "") + "</span>" : "") + "</div>";
            }));
          }) + card(U.parking) + "</div>" +
          sec(U.crowd.title, "", "", k + "-crowd") + '<ul class="pk-ul">' + each(U.crowd.list, function (x) { return "<li>" + x + "</li>"; }) + "</ul>" + links(U.crowd.links) +
          (U.rides ? sec(U.rides.title, "", "", k + "-rides") + '<div class="pk-groups">' + each(U.rides.groups, function (g) {
            return '<div class="pk-g' + (g.cls ? " " + g.cls : "") + '"><h3>' + g.t + "<small>" + g.s + "</small></h3><ul>" + each(g.list, function (r) {
              return '<li><span class="pk-n">' + r[0] + "</span><small><i>" + r[1] + "</i>" + (r[2] ? "<em>" + r[2] + "</em>" : "") + "</small></li>";
            }) + "</ul></div>";
          }) + '</div><p class="fine">' + U.rides.note + "</p>" + links(U.rides.links) : "");
        var route = sec(P.route.title, "", "", k + "-route") + '<ol class="route pk-rt">' + each(U.steps, function (s) {
            return '<li class="rt-stop"><span class="tm">' + s.t + '</span><div class="card"><b class="nm">' + s.n + "</b>" + (s.d ? '<span class="nt">' + s.d + "</span>" : "") + "</div></li>";
          }) + "</ol>" +
          (U.bring ? '<div class="pk-card pk-bring"><h3>' + U.bringT + "</h3><ul>" + each(U.bring, function (x) { return "<li>" + x + "</li>"; }) + "</ul>" + links(U.bringLinks) + "</div>" : "");
        return '<div data-pkp="' + k + '" hidden><p class="pk-maps">' + each(U.venues, function (v) { return each(Object.keys(T.venueMaps).filter(function (id) { return T.venueMaps[id].href === v.maps[0].href; }), function (id) { return '<button type="button" class="pk-mapgo" data-vmgo="' + id + '">' + MAPIC + " " + T.venueMaps[id].tab + T.park.mapOwn + "</button>"; }) + each(v.maps, function (m) { return '<a class="pk-mapgo is-alt" href="' + attr(m.href) + '" target="_blank" rel="noopener noreferrer">' + m.t + " ↗</a>"; }); }) + "</p>" + (isToday(parkDays(U.venues[0].match)) ? route + before : before + route) +
          '<p class="fine">' + U.source.replace("{d}", U.checked) + "</p></div>";
      }
      function tab(k, t, l, s) { return '<button type="button" data-pk="' + k + '" data-short="' + attr(s) + '" aria-pressed="' + (k === "lego") + '">' + t + "<small>" + (dayTxt(l) || P.tabNone) + "</small></button>"; }
      var before = sec(P.buyTitle, "", "", "park-buy") + '<div class="pk-cards">' + card(K, price) + card(P.skip) + card(P.parking) + "</div>" +
        sec(C.title, "", "", "park-crowd") + crowd;
      var kid = sec(P.kid.title, "", "", "park-kid") + '<div id="pk-kid"></div><p class="fine">' + P.kid.note + "</p>" + links(P.kid.links);
      var route = sec(P.route.title, "", "", "park-route") + links(P.route.now) + '<button type="button" class="pk-mapgo" data-pkm="">' + MAPIC + ' ' + P.route.map.btn + '</button><div id="pk-route"></div>' +
        '<div class="pk-card pk-bring"><h3>' + P.route.bringT + "</h3><ul>" + each(P.route.bring, function (x) { return "<li>" + x + "</li>"; }) + "</ul>" + links(P.route.links) + "</div>";
      return '<div class="pk-tabs" role="group" aria-label="' + P.tabPick + '">' + tab("lego", P.tab, days, P.tabShort) + tab("duo", P.duo.tab, parkDays(P.duo.venues[0].match), P.duo.tabShort) + tab("suzuka", P.suzuka.tab, parkDays(P.suzuka.venues[0].match), P.suzuka.tabShort) + "</div>" +
        place("duo") + place("suzuka") + '<div data-pkp="lego"><p class="pk-maps"><button type="button" class="pk-mapgo" data-pkm="">' + MAPIC + ' ' + P.route.map.btn + '</button><a class="pk-mapgo is-alt" href="' + attr(P.route.map.href) + '" target="_blank" rel="noopener noreferrer">' + P.route.map.official + " ↗</a></p>" + (isToday(days) ? route + kid + before : before + kid + route) +
        '<p class="fine">' + P.source.replace("{d}", P.checked) + "</p></div>";
    },

    "emergency-lead": function () { return T.emergency.lead; },
    emergency: function () {
      var e = T.emergency;
      /* 電話的標題做成 tel: 連結，手機點一下就撥 */
      var calls = each(e.calls, function (c) {
        /* 號碼不從中間斷行 */
        function keep(s) { return s.replace(/[+0-9][0-9-]{8,}/g, '<span class="tel-n">$&</span>'); }
        return todoRow({ kind: c.kind, when: c.when, text: keep(c.text),
          title: '<a href="tel:' + attr(c.tel.replace(/[^0-9+#]/g, "").replace("#", "%23")) + '">' + keep(c.title) + "</a>" });
      });
      return sec(e.callsTitle, "", "margin-top:0") + '<div class="ledger">' + calls + "</div>" +
        sec(e.addressTitle) + fold(e.addresses, function (a) { return myPlace(a.place.split(" · ")[0]); }, function (a) {
          var p = a.place.split(" · ");
          var t = a.ja + (a.name ? "（" + a.name + "）" : "");
          if (a.stay) t = '<button type="button" class="big-addr"' + big(a.ja, e.taxi.pre, a.name, a.ja) + ">" + t + '<span class="hint">' + e.taxi.hint + " ⤢</span></button>";
          return todoRow({ kind: p[0], when: p[1] || "", title: t, text: "" });
        }, '<div class="ledger">', "</div>") +
        (e.clinics ? foldSec(e.clinicsPlace, e.clinicsTitle, sec(e.clinicsTitle) + '<div class="ledger">' + each(e.clinics, function (c) {
          return todoRow({ kind: c.kind, when: c.when, text: c.text, title: '<a href="' + attr(c.href) + '" target="_blank" rel="noopener noreferrer">' + c.title + " ↗</a>" });
        }) + '</div><p class="fine">' + (e.clinicsNote || "") + "</p>") : "") +
        sec(e.passportTitle) + '<div class="ledger">' + each(e.passport, function (x, i) {
          return '<div class="row row-rem"><span class="no-m" style="font-size:14px">0' + (i + 1) + '</span><span class="cell-t">' + x + "</span></div>";
        }) + "</div>" +
        /* 不能帶回台灣的東西：平常用不到，收起來，點了才展開 */
        '<details class="fold is-full" id="v2-ban"><summary>' + e.ban.title + "</summary>" + each(e.ban.groups, function (g) {
          return '<div class="say-k">' + g.t + '</div><div class="ledger">' + each(g.list, function (x) { return todoRow({ kind: x[0], when: "", title: x[1], text: x[2] || "" }); }) + "</div>";
        }) + '<p class="fine">' + e.ban.note + each(e.ban.links, function (l) {
          return ' <a href="' + attr(l.href) + '" target="_blank" rel="noopener noreferrer" style="margin-right:10px;border-bottom:1px solid var(--rule)">' + l.text + "</a>";
        }) + "</p></details>" +
        sec(e.phrasesTitle, e.phrasesNote) + '<div class="ledger">' + each(e.phrases, say) + "</div>" +
        (e.phraseGroups ? '<div id="v2-say">' + sec(e.phraseGroupsTitle, e.phraseGroupsNote) +
          '<div class="say-k">' + e.sayFav + '</div><div class="ledger thin" id="say-fav">' + sayFav() + "</div>" + each(e.phraseGroups, function (g) {
          return '<div class="say-k">' + g.t + '</div><div class="ledger thin">' + each(g.list, say) + "</div>";
        }) + "</div>" : "") + '<p class="fine">' + each(e.links, function (l) {
          return '<a href="' + attr(l.href) + '" target="_blank" rel="noopener noreferrer" style="margin-right:18px;border-bottom:1px solid var(--rule)">' + l.text + "</a>";
        }) + "</p>";
    },

    /* 逛街頁：店家和待購清單在下面的待購清單區塊畫 */
    "shop-lead": function () { return T.coupons.shopping.lead; },
    /* 分帳頁：內容在下面的分帳區塊畫 */
    "split-lead": function () { return T.ledger.lead; },
    split: function () { return '<div class="lg" id="lg"><p class="fine">' + T.ledger.loading + "</p></div>"; },
    shop: function () {
      return '<div class="sp" id="sp"></div>';
    },
    coupon: function () {
      /* 中部機場這樣走：每一步一張卡，左邊插圖（照中部機場官網的照片畫，顏色用 CSS 變數，深色模式跟著換），右邊短句 */
      var AIRPIC = {
        /* 海關自助機：藍色柱子寫 TAX REFUND、白色機頭斜螢幕、護照放在掃描台上 */
        kiosk: '<ellipse class="ap-sh" cx="60" cy="112" rx="34" ry="5"/><rect class="ap-o ap-w" x="40" y="104" width="40" height="8" rx="3"/>' +
          '<rect class="ap-o ap-b" x="48" y="58" width="24" height="48" rx="3"/><text class="ap-t ap-tk" transform="translate(63 105) rotate(-90)">TAX REFUND</text>' +
          '<rect class="ap-o ap-w" x="28" y="16" width="64" height="38" rx="5"/><rect class="ap-o ap-s" x="35" y="22" width="50" height="25" rx="3"/>' +
          '<rect class="ap-o ap-w" x="34" y="54" width="52" height="9" rx="3"/>' +
          '<g transform="rotate(-12 64 48)"><rect class="ap-o ap-p" x="54" y="38" width="20" height="26" rx="3"/><circle class="ap-g" cx="64" cy="49" r="4.5"/></g>',
        /* 判定畫面：左邊 GREEN 打勾，右邊 RED 驚嘆號 */
        judge: '<rect class="ap-o ap-w" x="6" y="26" width="50" height="50" rx="5"/><rect class="ap-gr" x="7.5" y="27.5" width="47" height="12" rx="3.5"/>' +
          '<path class="ap-o ap-n" d="M19 57l8 8 15-17"/><text class="ap-l ap-lo" x="31" y="94" text-anchor="middle">GREEN</text>' +
          '<rect class="ap-o ap-w" x="64" y="26" width="50" height="50" rx="5"/><rect class="ap-rd" x="65.5" y="27.5" width="47" height="12" rx="3.5"/>' +
          '<path class="ap-o ap-n" d="M89 47v13"/><circle class="ap-dot" cx="89" cy="67" r="2.6"/><text class="ap-l ap-lo" x="89" y="94" text-anchor="middle">RED</text>',
        /* 報到櫃檯：上面招牌、櫃檯、行李箱放上輸送帶 */
        counter: '<rect class="ap-o ap-sky" x="16" y="12" width="88" height="18" rx="4"/><text class="ap-l" x="60" y="25" text-anchor="middle">CHECK-IN</text>' +
          '<rect class="ap-o ap-m" x="10" y="60" width="58" height="46" rx="4"/><rect class="ap-o ap-w" x="22" y="48" width="24" height="12" rx="2"/>' +
          '<rect class="ap-o ap-w" x="68" y="98" width="44" height="9" rx="3"/>' +
          '<path class="ap-o ap-n" d="M84 56v-8h12v8"/><rect class="ap-o ap-sa" x="74" y="56" width="32" height="42" rx="6"/><path class="ap-o ap-n" d="M84 64v26M96 64v26"/>',
        /* Cash Japan 退稅機：特徵照實機畫的插圖，另存成圖檔（退稅樹狀圖也用這張） */
        cash: '<image href="assets/refund-cash.svg?' + T.ver + '" x="12" y="0" width="96" height="120"/>',
        /* 沒退到的：收據上的 QR code、手機上網退到信用卡 */
        qr: '<path class="ap-o ap-w" d="M12 12h46v84l-6-5-6 5-6-5-6 5-6-5-6 5-5-5-5 5z"/>' +
          '<path class="ap-o ap-n" d="M20 24h30M20 33h22"/><rect class="ap-o ap-w" x="22" y="46" width="26" height="26" rx="1"/>' +
          '<path class="ap-q" d="M26 50h7v7h-7zM37 50h7v7h-7zM26 61h7v7h-7zM37 61h3v3h-3zM41 65h3v3h-3z"/>' +
          '<rect class="ap-o ap-w" x="66" y="34" width="42" height="74" rx="7"/><rect class="ap-o ap-s" x="72" y="44" width="30" height="50" rx="3"/>' +
          '<rect class="ap-o ap-m" x="76" y="58" width="22" height="15" rx="2"/><path class="ap-o ap-n" d="M76 64h22"/>'
      };
      function airGuide(t) {
        if (!t.air) return "";
        return '<ol class="air">' + each(t.air, function (x, i) {
          return '<li class="air-c"><svg class="air-pic" viewBox="0 0 120 120" aria-hidden="true">' + (AIRPIC[x.pic] || "") + "</svg>" +
            '<div class="air-tx"><span class="air-no">' + (i + 1) + "・" + x.where + "</span><b>" + x.title + "</b>" +
            each(x.lines, function (l) { return "<p><b>" + l[0] + "</b>" + l[1] + "</p>"; }) +
            (x.photos ? '<span class="air-ph">' + each(x.photos, function (ph) {
              return '<a href="' + attr(ph[1]) + '" target="_blank" rel="noopener noreferrer">' + t.airPhoto + ph[0] + " ↗</a>";
            }) + "</span>" : "") + "</div></li>";
        }) + '</ol><p class="fine">' + t.airNote + ' <a class="inline-link" href="' + attr(t.airLink.href) + '" target="_blank" rel="noopener noreferrer">' + t.airLink.t + " ↗</a></p>";
      }
      /* 退稅的資訊圖卡：三步流程 → 門檻 → 各店手續費 → 退到哪張卡 → 別踩雷 */
      function taxBoard(t) {
        if (!t.flow) return "";
        var mark = { good: "✓", bad: "!", tip: "★" };
        return '<div class="tx-board"><ol class="tx-flow">' + each(t.flow, function (x, i) {
            return '<li class="tx-step"><span class="tx-ico" aria-hidden="true">' + x.icon + '</span><span class="tx-no">' + (i + 1) + "・" + x.when + "</span><b>" + x.title + "</b><small>" + x.text + "</small></li>";
          }) + "</ol>" +
          '<div class="tx-card tx-gate"><span class="tx-k">' + t.gate.k + '</span><span class="tx-big">' + t.gate.big + "<small>" + t.gate.unit + "</small></span>" +
          each(t.gate.rows, function (r) { return "<p>" + r + "</p>"; }) + "</div>" +
          /* 退稅樹狀圖：上面是機場的兩種退稅機台（中部沒有的變淡）和退到信用卡 → 線 → 店家。領得到現金的一家退稅公司一欄，領不到的一欄，還沒查到的放下面虛線框。
             一家店只出現一次，寫手續費；顏色是退稅公司，圖下面寫各公司要不要裝 APP、怎麼登錄。
             logo 是維基共享資源上的檔名，沒有就用日文字樣；載不到就只剩店名 */
          (function (k) {
            function pick(m) { return [].concat.apply([], t.fees.map(function (g) { return g.rows.filter(function (r) { return r[2] === m; }).map(function (r) { return [g, r]; }); })); }
            function shops(list, tag) {
              return '<ul class="tt-shops">' + each(list, function (x) {
                var r = x[1], pic = r[3] ? '<img src="https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(r[3]) + '?width=200" alt="" loading="lazy" onerror="this.remove()">' : r[4] ? '<span class="tx-word" style="color:' + r[5] + '">' + r[4] + "</span>" : "";
                return '<li class="' + coCls(x[0].co) + '"><span class="tx-logo">' + pic + "</span><b>" + r[0] + "</b>" + (tag ? '<span class="tt-co">' + x[0].s + "</span>" : "") +
                  '<small' + (r[1] === "0" ? ' class="is-zero"' : "") + ">" + k.fee + " " + r[1] + "</small></li>";
              }) + "</ul>";
            }
            var yes = t.fees.filter(function (g) { return g.rows.some(function (r) { return r[2] === "y"; }); }), n = yes.length;
            function mach(m) {
              return '<div class="tt-m' + (m.off ? " is-off" : "") + '"><img src="assets/' + m.pic + "?" + T.ver + '" alt="" width="96" height="120"><b>' + m.n + "</b><small>" + m.where + "</small></div>";
            }
            return '<div class="tx-card tx-fee"><p class="tx-h">' + t.feeTitle + '</p><p class="tt-head">' + k.head + "</p>" +
              '<div class="tt-tree"><div class="tt-row tt-top">' + each(k.machines, mach) +
              '<div class="tt-m tt-card"><span class="tt-ic" aria-hidden="true">💳</span><b>' + k.card[0] + "</b><small>" + k.card[1] + "</small></div></div>" +
              '<svg class="tt-lines" viewBox="0 0 ' + (n + 1) * 10 + ' 30" preserveAspectRatio="none" aria-hidden="true">' +
              each(k.machines, function (m, j) {
                return each(yes, function (g, i) { return m.to.indexOf(g.s) < 0 ? "" : '<path class="' + (m.off ? "is-off" : coCls(g.co)) + '" d="M' + (j * 10 + 5) + " 0V14H" + (i * 10 + 5) + 'V30"/>'; });
              }) + '<path class="tt-no" d="M' + (n * 10 + 5) + ' 0V30"/></svg>' +
              '<div class="tt-row">' + each(yes, function (g) {
                return '<div class="tt-col ' + coCls(g.co) + '"><p class="tt-t">' + g.s + "</p>" + shops(g.rows.filter(function (r) { return r[2] === "y"; }).map(function (r) { return [g, r]; })) + "</div>";
              }) + '<div class="tt-col tt-no"><p class="tt-t">' + k.no + "</p>" + shops(pick("n"), true) + "</div></div>" +
              '<div class="tt-ask"><p class="tt-t">' + k.ask + "</p>" + shops(pick("q"), true) + "</div></div>" +
              '<p class="tx-note">' + t.feeNote + "</p>" +
              '<p class="tx-h tt-h2">' + k.how + '</p><div class="tx-grps">' + each(t.fees, function (g) {
                return '<div class="tx-grp ' + coCls(g.co) + '"><p class="tx-co">' + g.co + "<small>" + g.sub + "</small></p>" +
                  '<p class="tx-app"><b>' + g.app.tag + "</b>" + g.app.how + (g.app.warn ? '<span class="tx-appw">' + g.app.warn + "</span>" : "") + (g.app.cash ? "<span>" + g.app.cash + "</span>" : "") + '<a class="inline-link" href="' + attr(g.app.href) + '" target="_blank" rel="noopener noreferrer">' + g.app.link + " ↗</a></p>" +
                  (g.note ? '<p class="tx-gn">' + g.note + "</p>" : "") + "</div>";
              }) + "</div></div>";
          })(t.tree) +
          '<div class="tx-card tx-pay"><p class="tx-h">💳 ' + t.payTitle + "</p><ul>" + each(t.pay, function (r) {
            return '<li class="tx-' + r[0] + '"><span class="tx-m" aria-hidden="true">' + mark[r[0]] + "</span><b>" + r[1] + '</b><span class="tx-d">' + r[2] + "</span></li>";
          }) + '</ul><p class="tx-note">' + t.payNote + "</p></div>" +
          '<div class="tx-card tx-warn"><p class="tx-h">⚠️ ' + t.warnTitle + "</p><ul>" + each(t.warns, function (r) {
            return '<li><span class="tx-ico" aria-hidden="true">' + r[0] + "</span><b>" + r[1] + "</b><small>" + r[2] + "</small></li>";
          }) + "</ul></div></div>";
      }
      var c = T.coupons, f = c.fx;
      var fx = f ? sec(f.title, "", "margin-top:0") + '<div class="fx" id="fx">' +
        /* 一件商品一格（下面的互動區塊產生），可以加、刪；合計換成台幣，也拿合計算退稅 */
        (c.tax ? '<div class="fine fx-tag">' + each(c.tax.calc.tag, function (l) { return "<p><b>" + l[0] + "</b>　" + l[1] + "</p>"; }) + "</div>" : "") +
        '<div class="fx-items" id="fx-items"></div><button type="button" class="fx-add">＋ 加一件</button>' +
        '<div class="fx-sum"><span class="fx-in"><span class="k">合計（日圓）</span><span class="v" id="fx-total">0</span></span>' +
        '<span class="fx-eq">≈</span><span class="fx-out"><span class="k">台幣</span><span class="v" id="fx-twd">—</span></span></div>' +
        '<label class="fx-rate"><span class="k">匯率</span><input type="number" inputmode="decimal" step="0.0001" min="0" id="fx-rate" enterkeyhint="done" value="' + f.rate + '"></label><p class="fx-live" id="fx-live"></p>' +
        '<div class="fx-q">' + each([1000, 3000, 5000, 10000, 30000], function (v) { return '<button type="button" data-jpy="' + v + '">' + v.toLocaleString("en-US") + "</button>"; }) + "</div>" +
        (c.tax ? '<div class="fx-tax"><span class="k">退稅</span><p class="v" id="fx-tax">' + c.tax.calc.hint + "</p></div>" : "") +
        '</div><p class="fine">' + f.note + "</p>" : "";
      /* 退稅：規則、回程那天在機場的順序、機場領現金、官方連結 */
      var t = c.tax, tax = t ? sec(t.title, "", "", "tax-sec") + '<p class="fine tl-intro">' + t.lead + "</p>" +
        taxBoard(t) +
        sec(t.phrasesTitle) + '<div class="ledger">' + each(t.phrases, say) + '</div><p class="fine">' + t.phrasesNote + "</p>" +
        (t.air ? sec(t.airTitle) + airGuide(t) : "") +
        sec(t.checkTitle) + taxCheck() + '<p class="fine">' + t.checkNote + "</p>" +
        sec(t.cashTitle) + '<div class="ledger">' + each(t.cash, todoRow) + '</div><p class="fine">' + t.cashNote + "</p>" +
        '<p class="fine tax-links">' + each(t.links, function (l) { return '<a class="inline-link" href="' + attr(l.href) + '" target="_blank" rel="noopener noreferrer">' + l.t + " ↗</a>"; }) + "</p>" : "";
      return fx + tax + sec(c.howTitle, "", f || t ? "" : "margin-top:0") + '<div class="ledger">' + each(c.how, function (x, i) {
          return '<div class="row row-rem"><span class="no-m" style="font-size:14px">0' + (i + 1) + '</span><span class="cell-t">' + x + "</span></div>";
        }) + "</div>" +
        sec(c.listTitle) +
        '<div class="ledger"><div class="row row-coupon row-head"><span class="cell-w">店家</span><span class="cell-w">折扣</span><span class="cell-w">' + (c.whereHead || "在哪") + '</span><span class="cell-w">券</span></div>' +
        each(c.list, function (x) {
          var links = "";
          if (x.url) links += '<a class="cpn" href="' + attr(x.url) + '" target="_blank" rel="noopener noreferrer">官方券頁 ↗</a>';
          else links += '<span class="muted-x">官方券頁失效</span>';
          if (x.img) links += '<a class="cpn cpn-img" href="' + attr(x.img) + '" target="_blank" rel="noopener noreferrer">' + (x.imgLabel || "券圖") + " ↗</a>";
          return '<div class="row row-coupon"><span class="cell">' + x.shop + '</span><span class="cell-t">' + x.off +
            (x.note ? '<span class="cpn-note">' + x.note + "</span>" : "") +
            '</span><span class="cell-s">' + x.where + '</span><span class="cell-s">' + links + "</span></div>";
        }) + "</div>" +
        '<p class="fine">' + c.listNote + "</p>" +
        sec(c.whenTitle) + '<div class="ledger">' + each(c.when, function (x) {
          return '<div class="row row-rem row-plain"><span class="cell-t">' + x + "</span></div>";
        }) + "</div>";
    },

    weather: function () {
      var p = T.prep;
      return '<div class="sec" style="margin-top:0"><span class="sec-t">三月氣溫</span><span class="sec-s">' + p.source + '</span><span class="bar"></span></div>' +
        fold(p.weather, function (w) { return myPlace(w.place); }, function (w) {
          return '<div class="wx-c"><div class="wx-h"><span class="pl">' + w.place + '</span><span class="tg">' + w.tag + '</span></div><div class="wx-t"><span class="c"><span class="hi">' +
            w.hi + '</span><span class="k">日最高</span></span><span class="c"><span class="lo">' + w.lo + '</span><span class="k">日最低</span></span></div><span class="n">' + w.note + "</span>" +
            (w.fc ? '<a class="wx-fc" href="' + attr(w.fc) + '" target="_blank" rel="noopener noreferrer">氣象廳預報 ↗</a>' : "") + "</div>";
        }, '<div class="wx">', "</div>") + (p.forecastNote ? '<p class="fine">' + p.forecastNote + "</p>" : "") +
        '<button type="button" class="reset wk-open" data-wk-open>' + p.weekOpen + "</button>" +
        '<div class="note" style="margin-top:clamp(28px,3.4vw,42px)"><h3>' + p.clothingTitle + "</h3>" + p.clothing + "</div>";
    }
  };

  /* 訪客：要登入的頁面換成登入卡片，總覽上跟行程有關的區塊拿掉 */
  if (T.guest) {
    ["people", "timeline", "journey", "stay", "itinerary", "places", "shop", "split", "park", "emergency"].forEach(function (k) { views[k] = lockCard; });
    ["today", "flights", "route", "overview", "hero-line", "route-art", "citymaps", "map-lead", "map-note", "legend",
      "people-lead", "journey-lead", "timeline-lead", "stay-lead", "itinerary-lead", "park-lead", "emergency-lead"].forEach(function (k) { views[k] = function () { return ""; }; });
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-v2]"), function (el) {
    var html = views[el.getAttribute("data-v2")]();
    if (el.tagName === "DIV") el.outerHTML = html; else { el.innerHTML = html; el.removeAttribute("data-v2"); }
  });

  /* 頁首分頁列往左滑過了，固定在左邊的「總覽」縮成圓圈（style.css 的 .tabs.is-slid）；滑到底了加 .at-end，右邊就不淡出。
     沒縮的時候記下它的寬度（--home-w），縮了用 margin 補回來，後面的分頁才不會位移 */
  (function () {
    var tabs = document.getElementById("tabs"), home = tabs && tabs.querySelector("a");
    if (!home) return;
    function width() { if (!tabs.classList.contains("is-slid")) tabs.style.setProperty("--home-w", home.offsetWidth + "px"); }
    function mark() {
      width();
      tabs.classList.toggle("is-slid", tabs.scrollLeft > 2);
      tabs.classList.toggle("at-end", tabs.scrollLeft + tabs.clientWidth >= tabs.scrollWidth - 2);
    }
    tabs.addEventListener("scroll", mark, { passive: true });
    window.addEventListener("resize", mark);
    if ("ResizeObserver" in window) new ResizeObserver(mark).observe(tabs);
    if ("ResizeObserver" in window) new ResizeObserver(width).observe(home);
    mark();
  })();

  /* ---------- 頁內跳轉列 ----------
     行程、交通、住宿、美食、樂園、行前、購物、緊急這幾頁很長：標題下面一排小標籤，列出這頁每一段（取 .sec 的標題，括號裡的字省略）。
     點了捲到那一段；捲到哪段，那段的標籤就亮。往下捲過標籤列時，固定在頁首下面（.is-fixed）。
     不用 position:sticky：手機的分頁軌道是橫向捲動的容器，sticky 黏不住。內容全部照常顯示，沒有收起來的段落。
     住宿、樂園一次只顯示一間（一個樂園）：標籤列放在那排大按鈕下面，固定時上面多一排小的切換鈕（.jump-tabs），按了等於按大按鈕，再捲到那一間的開頭。 */
  (function () {
    var bars = [];
    ["itinerary", "journey", "stay", "food", "park", "prep", "coupon", "emergency"].forEach(function (p) {
      var page = document.getElementById(p), head = page && page.querySelector(".head");
      if (!head) return;
      var secs = [].filter.call(page.querySelectorAll(".sec"), function (s) { return s.querySelector(".sec-t"); });
      if (secs.length < 3) return;
      var slot = document.createElement("div"), wrap = document.createElement("div"), nav = document.createElement("nav"), picks = page.querySelector(".stay-tabs, .pk-tabs"), tabs = null;
      slot.className = "jump-slot";
      wrap.className = "jump-in";
      nav.className = "jumpbar";
      nav.setAttribute("aria-label", T.jump.label);
      nav.innerHTML = secs.map(function (s, i) {
        if (!s.id) s.id = "jp-" + p + "-" + i;
        s.classList.add("jp-to");
        /* 住宿每一間的第一段標題就是地名，跟切換鈕重複，換成「房子」 */
        return '<button type="button" data-jp="' + s.id + '">' + (picks && s.parentNode.matches("[data-stay-pane]") && s === s.parentNode.querySelector(".sec") ? T.jump.house : s.querySelector(".sec-t").textContent.replace(/[（(][^）)]*[）)]/g, "").trim()) + "</button>";
      }).join("");
      if (picks && picks.children.length > 1) {
        tabs = document.createElement("div");
        tabs.className = "jumpbar jump-tabs";
        tabs.setAttribute("role", "group");
        tabs.setAttribute("aria-label", picks.getAttribute("aria-label"));
        tabs.innerHTML = [].map.call(picks.children, function (b, i) { return '<button type="button" data-jt="' + i + '">' + attr(b.getAttribute("data-short") || b.firstChild.textContent) + "</button>"; }).join("");
        wrap.appendChild(tabs);
        page.classList.add("has-jt");
      }
      wrap.appendChild(nav);
      slot.appendChild(wrap);
      if (picks) picks.parentNode.insertBefore(slot, picks.nextSibling); else head.parentNode.insertBefore(slot, head.nextSibling);
      bars.push({ page: page, slot: slot, wrap: wrap, nav: nav, picks: picks, tabs: tabs, secs: secs, btns: [].slice.call(nav.children), on: -1 });
    });
    if (!bars.length) return;
    function barTop() { return parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--bar-h")) || 0; }
    function tick() {
      var top = barTop();
      bars.forEach(function (b) {
        if (!b.page.classList.contains("is-active")) { b.slot.classList.remove("is-fixed"); return; }
        /* 有切換鈕的頁面：已經固定了就多留 24px 才放開，不然換一間時頁首高度剛好在變，會跳回沒固定的樣子 */
        var r = b.slot.getBoundingClientRect(), fixed = r.top < top + (b.tabs && b.slot.classList.contains("is-fixed") ? 24 : 0);
        b.slot.classList.toggle("is-fixed", fixed);
        b.slot.style.height = b.wrap.offsetHeight + "px";
        if (fixed) { b.wrap.style.left = r.left + "px"; b.wrap.style.width = r.width + "px"; } else { b.wrap.style.left = b.wrap.style.width = ""; }
        if (b.tabs) [].forEach.call(b.picks.children, function (x, i) {
          b.tabs.children[i].setAttribute("aria-pressed", x.getAttribute("aria-pressed") === "true" || x.getAttribute("aria-selected") === "true");
        });
        /* 沒顯示的段落（例如沒登入時的出發手續）標籤也藏起來 */
        b.btns.forEach(function (x, i) { x.hidden = !b.secs[i].offsetParent; });
        /* 亮哪一個：剛點過標籤、還沒自己捲超過 30px，就亮點的那個（捲到頁底時最後幾段捲不到上面）；
           不然亮標題已經捲到標籤列下面的最後一段；捲到底就亮最後一段 */
        var line = top + b.wrap.offsetHeight + 60, on = 0, end = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
        if (b.pin != null && Math.abs(window.scrollY - b.pinY) < 30) on = b.pin;
        else {
          b.pin = null;
          b.secs.forEach(function (s, i) { if (s.offsetParent && (end || s.getBoundingClientRect().top < line)) on = i; });
        }
        if (on === b.on) return;
        b.on = on;
        b.btns.forEach(function (x, i) { x.classList.toggle("on", i === on); });
        /* 亮的那個捲到標籤列中間（直接跳，不用平滑：剛載入時連續兩次平滑捲動，後一次會被吃掉） */
        var x = b.btns[on], xr = x.getBoundingClientRect(), nr = b.nav.getBoundingClientRect();
        b.nav.scrollLeft += xr.left - nr.left - (b.nav.clientWidth - xr.width) / 2;
      });
    }
    var queued = false;
    function soon() { if (queued) return; queued = true; requestAnimationFrame(function () { queued = false; tick(); }); }
    window.addEventListener("scroll", soon, { passive: true });
    window.addEventListener("resize", soon);
    /* 頁首壓縮有 0.3 秒動畫，手指停了高度還在變；手機左右滑換頁時軌道也還在對齊：這兩個也要重算，不然停在中途量到的位置 */
    var headBar = document.querySelector(".head-bar"), track = document.querySelector(".pages");
    if (headBar && "ResizeObserver" in window) new ResizeObserver(soon).observe(headBar);
    if (track) { track.addEventListener("scroll", soon, { passive: true }); track.addEventListener("scrollend", soon, { passive: true }); }
    /* 換頁（section 的 class 變了）也重算一次 */
    if ("MutationObserver" in window) bars.forEach(function (b) { new MutationObserver(soon).observe(b.page, { attributes: true, attributeFilter: ["class"] }); });
    document.addEventListener("click", function (e) {
      if (e.target.closest("[data-stay], [data-pk]")) soon();   /* 按大按鈕換一間：段落標籤跟著換 */
      var jt = e.target.closest("[data-jt]");
      if (jt) {
        bars.forEach(function (b) {
          if (b.tabs !== jt.parentNode) return;
          b.picks.children[+jt.getAttribute("data-jt")].click();
          b.pin = null;
          window.scrollBy({ top: b.slot.getBoundingClientRect().top - barTop() + 2, behavior: "instant" });
        });
        soon();
        return;
      }
      var x = e.target.closest("[data-jp]"), t = x && document.getElementById(x.getAttribute("data-jp"));
      if (!t) return;
      /* 直接跳過去：手機上手指一碰，app.js 會重量頁面高度，平滑捲動會被打斷停在原地 */
      t.scrollIntoView({ behavior: "instant" });
      /* 自己重算一次：直接跳的時候瀏覽器有時不發 scroll 事件，標籤列會停在上一個 */
      bars.forEach(function (b) {
        var i = b.btns.indexOf(x);
        if (i >= 0) { b.pin = i; b.pinY = window.scrollY; }
      });
      soon();
    });
    soon();
  })();

  /* ---------- 還沒定、缺的資訊標紅字：含「待確認、未定、待補…」的那一小句（前後到標點或括號為止）包成 .miss。
     按鈕、連結、輸入框裡的字不動（出發前確認的清單本來就全是待辦） ---------- */
  (function () {
    var KEY = /待確認|待補|未定|待安排|待討論|待定|尚待|還沒定|還沒排|待詢價/;
    var CLAUSE = /[^，。；！？\n（）()]*(?:待確認|待補|未定|待安排|待討論|待定|尚待|還沒定|還沒排|待詢價)[^，。；！？\n（）()]*/g;
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: function (n) {
      return KEY.test(n.nodeValue) && !n.parentNode.closest("script,style,title,button,a,input,textarea,select,.miss,.todo,[contenteditable]") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    } });
    var list = [];
    while (w.nextNode()) list.push(w.currentNode);
    list.forEach(function (n) {
      var s = n.nodeValue, frag = document.createDocumentFragment(), last = 0, m;
      CLAUSE.lastIndex = 0;
      while ((m = CLAUSE.exec(s))) {
        if (/標示|表示/.test(m[0])) continue;   /* 「灰色表示未定」這種說明文字不標 */
        var a = m.index + (m[0].length - m[0].replace(/^\s+/, "").length), b = m.index + m[0].replace(/\s+$/, "").length;
        if (a > last) frag.appendChild(document.createTextNode(s.slice(last, a)));
        var sp = document.createElement("span");
        sp.className = "miss"; sp.textContent = s.slice(a, b);
        frag.appendChild(sp);
        last = b;
      }
      if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
      n.parentNode.replaceChild(frag, n);
    });
  })();

  /* ---------- 分頁籤與目次前面的小圖示，依連結到的頁面對應 ---------- */
  var ICONS = {
    overview: '<path d="M4 11 12 4l8 7v9H4z"/><path d="M10 20v-6h4v6"/>',
    people: '<circle cx="9" cy="8" r="3"/><path d="M3.5 19c0-3.3 2.4-5 5.5-5s5.5 1.7 5.5 5"/><circle cx="17" cy="9" r="2.3"/><path d="M15.6 14.2c2.9-.3 4.9 1.2 4.9 4.6"/>',
    timeline: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    journey: '<rect x="6" y="3" width="12" height="13" rx="3"/><path d="M6 10h12M8.5 21l1.5-5M15.5 21 14 16"/><circle cx="9.5" cy="13" r=".6"/><circle cx="14.5" cy="13" r=".6"/>',
    map: '<path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
    stay: '<path d="M3 19V7M3 14h18v5M21 14v-2.5a2 2 0 0 0-2-2h-8V14"/><circle cx="7" cy="11" r="1.7"/>',
    itinerary: '<path d="M6 21V4M6 4h11l-2.5 4 2.5 4H6"/>',
    food: '<path d="M4 11h16c0 4.5-3.6 8-8 8s-8-3.5-8-8z"/><path d="M9 8c1-1.5 0-3 0-4M13 8c1-1.5 0-3 0-4"/>',
    park: '<rect x="3.5" y="9" width="17" height="10.5" rx="2"/><path d="M6.5 9V5.5h4V9M13.5 9V5.5h4V9"/>',   /* 樂園頁：積木 */
    prep: '<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 3h6v3H9zM8.5 12.5l2 2 4-4"/>',
    coupon: '<path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',   /* 購物頁：購物袋 */
    split: '<rect x="3.5" y="6" width="17" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/><path d="M7 9.5v5M17 9.5v5"/>',   /* 分帳頁：鈔票 */
    shop: '<path d="M8 6h12M8 12h12M8 18h12"/><path d="m3.5 6 1 1 1.8-2M3.5 12l1 1 1.8-2M3.5 18l1 1 1.8-2"/>',   /* 逛街頁：打勾清單 */
    emergency: '<path d="M12 4 21 19H3z"/><path d="M12 10v4"/><circle cx="12" cy="16.6" r=".6"/>'
  };
  Array.prototype.forEach.call(document.querySelectorAll(".tabs a"), function (a) {
    var d = ICONS[a.getAttribute("href").slice(1)];
    if (d) a.insertAdjacentHTML("afterbegin", '<svg class="tic" viewBox="0 0 24 24" aria-hidden="true">' + d + "</svg>");
  });

  /* ---------- 倒數：天、時、分、秒，算到第一班飛機起飛 ----------
     沒選組：整趟的第一班（overview.hero.countFrom）。選了組：那一組去程的起飛時間，出發後的「第幾天」也從那一組的第一天算 */
  var yr = +T.start.slice(0, 4), d0 = T.itinerary.days[span[0]].date.split("/"), tripLen = span[1] - span[0] + 1;
  var cft = (ME ? T.transport.flights[T.team][0].from[2] : (T.overview.hero.countFrom || { time: "00:00" }).time).split(":");
  var target = new Date(yr, d0[0] - 1, +d0[1], +cft[0], +cft[1]);
  /* 網址用 ?today= 模擬時，從那天中午開始往後走 */
  var loaded = Date.now();
  function nowMs() { return NOW.getTime() + (Date.now() - loaded); }
  function pad(x) { return (x < 10 ? "0" : "") + x; }
  var n = document.getElementById("cd-n"), u = document.getElementById("cd-u"), cd = n.closest(".cd");
  var cdH = document.getElementById("cd-h"), cdM = document.getElementById("cd-m"), cdS = document.getElementById("cd-s");
  var days, running = false, before = nowMs() < target;
  if (before) {
    days = Math.floor((target - nowMs()) / 864e5);
    u.textContent = "天";
  } else {
    /* 出發後：旅程第幾天，用今天零點算 */
    var diff = Math.round((new Date(yr, d0[0] - 1, +d0[1]) - new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate())) / 864e5);
    days = diff > -tripLen ? 1 - diff : 0;
    u.textContent = diff > -tripLen ? "旅程第幾天" : "旅程已結束";
    cd.classList.add("is-trip");
    /* 頁首壓縮列也改成「第 N 天」 */
    document.querySelector(".meta-mini .k").textContent = diff > -tripLen ? "第" : "旅程已結束";
    if (diff <= -tripLen) Array.prototype.forEach.call(document.querySelectorAll(".meta-mini .n, .meta-mini .u"), function (e) { e.hidden = true; });
  }
  /* 最終值另外記在 data-final：頁首壓縮列的倒數在 Alpine 初始化時讀一次，不能讀到跑動中的數字 */
  n.dataset.final = days ? String(days) : before ? "0" : "—";
  function tick() {
    var ms = Math.max(0, target - nowMs());
    cdH.textContent = pad(Math.floor(ms / 36e5) % 24);
    cdM.textContent = pad(Math.floor(ms / 6e4) % 60);
    cdS.textContent = pad(Math.floor(ms / 1e3) % 60);
    if (!running) n.textContent = String(Math.floor(ms / 864e5));
    if (ms > 0) setTimeout(tick, 1000 - (Date.now() % 1000));
  }
  /* 天數從 0 跑到目標，1.6 秒、五次方 ease-out，像里程表落定；時分秒照實際時間走。
     使用者關掉動態、或是數字是「—」，直接顯示。 */
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!days || still || document.hidden || !window.requestAnimationFrame) { n.textContent = n.dataset.final; }
  else {
    var t0 = null;
    running = true;
    requestAnimationFrame(function step(t) {
      if (!running) return;
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / 1600);
      n.textContent = String(Math.round(days * (1 - Math.pow(1 - p, 5))));
      if (p < 1) requestAnimationFrame(step); else { running = false; n.textContent = n.dataset.final; }
    });
    /* 分頁在背景時 requestAnimationFrame 不會跑，時間到直接落到最終值 */
    setTimeout(function () { running = false; n.textContent = n.dataset.final; }, 2200);
  }
  if (before) tick();

  /* ---------- 日本時間：每分鐘整點更新 ---------- */
  (function () {
    var el = document.getElementById("jst");
    if (!el) return;
    /* 測試面板模擬時間時，跟今天卡用同一個時間：有 now 就用它，只模擬日期就當作中午 */
    var q = new URLSearchParams(location.search), simNow = /^(\d{1,2}):(\d{2})$/.exec(q.get("now") || "");
    if (simNow || q.get("today")) { el.textContent = simNow ? ("0" + simNow[1]).slice(-2) + ":" + simNow[2] : "12:00"; return; }
    function upd() {
      try { el.textContent = new Date().toLocaleTimeString("zh-TW", { timeZone: "Asia/Tokyo", hour: "2-digit", minute: "2-digit", hour12: false }); } catch (e) { return; }
      setTimeout(upd, 60000 - (Date.now() % 60000));
    }
    upd();
  })();

  /* ---------- 封面長卷改成內嵌 SVG ----------
     hero-pano.svg 是金澤 → 高山 → 名古屋一整條（寬 2400），三格各放一份、viewBox 各看一段（每段 800），左右滑時接得起來。
     <img> 裡的 SVG 從網頁改不到，內嵌之後天氣不好時才能藏那一段的太陽、天空變灰（style.css 的 .hero-slide.is-bad）。
     抓不到檔案就留著原本的 <img>（用 object-position 看同一段），只是看不到天氣變化。 */
  (function () {
    var imgs = [].slice.call(document.querySelectorAll(".hero-slide img"));
    if (!imgs.length || !window.fetch) return;
    fetch(imgs[0].src).then(function (r) { return r.ok ? r.text() : ""; }).then(function (t) {
      imgs.forEach(function (img, i) {
        var box = document.createElement("div");
        box.innerHTML = t;
        var svg = box.querySelector("svg");
        if (!svg) return;
        svg.setAttribute("viewBox", i * 800 + " 0 800 400");
        svg.setAttribute("aria-label", img.alt);
        img.parentNode.replaceChild(svg, img);
      });
    }).catch(function () {});
  })();

  /* ---------- 封面：三個城市左右切，各有即時天氣 ----------
     預設看哪個城市：手機已經允許過定位，就選離現在位置最近的（80 km 內）；否則照日本時間對 trip-data.js 的 hero.weather.plan；
     選了相逢組固定名古屋。使用者自己滑過或點過，就不再自動換。
     天氣一次問 Open-Meteo 三個地方：圖下面那條寫目前這格的地點、天氣、氣溫，下雨下雪畫在那一格上（動態在 CSS）。
     查不到（沒網路、服務掛掉）就不顯示天氣。網址加 ?wx=rain、snow 或 cloud 可以模擬（三格一起）。 */
  (function () {
    var art = document.querySelector(".hero-art"), box = art && art.querySelector(".hero-slides"), cfg = T.overview.hero.weather;
    if (!box || !cfg) return;
    var slides = [].slice.call(box.querySelectorAll(".hero-slide")), pills = [].slice.call(art.querySelectorAll("[data-hs]"));
    var names = slides.map(function (s) { return s.getAttribute("data-city"); });
    var cur = -1, touched = false, chip = art.querySelector(".wx-now"), said = [];
    function mark(i) {
      cur = i;
      if (chip && said[i]) { chip.textContent = said[i]; chip.hidden = false; }
      pills.forEach(function (p, k) { p.classList.toggle("on", k === i); p.setAttribute("aria-pressed", k === i ? "true" : "false"); });
    }
    function go(i, smooth) {
      if (i < 0) return;
      mark(i);
      box.scrollTo({ left: i * box.clientWidth, behavior: smooth ? "smooth" : "instant" });
    }
    box.addEventListener("scroll", function () {
      var i = Math.round(box.scrollLeft / (box.clientWidth || 1));
      if (i !== cur) mark(i);
    }, { passive: true });
    box.addEventListener("pointerdown", function () { touched = true; }, { passive: true });
    box.addEventListener("wheel", function (e) { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) touched = true; }, { passive: true });
    pills.forEach(function (p, k) { p.addEventListener("click", function () { touched = true; go(k, true); }); });
    window.addEventListener("resize", function () { box.scrollLeft = cur * box.clientWidth; });

    /* 日本時間「2027-03-15 09:30」；測試面板模擬日期時用模擬的（只給日期就當中午） */
    var q = new URLSearchParams(location.search), stamp;
    if (q.get("today")) stamp = q.get("today") + " " + (/^\d{1,2}:\d{2}$/.test(q.get("now") || "") ? ("0" + q.get("now")).slice(-5) : "12:00");
    else try { stamp = new Date().toLocaleString("sv-SE", { timeZone: "Asia/Tokyo" }).slice(0, 16); } catch (e) { stamp = ""; }
    var fixed = cfg.team && cfg.team[T.team];
    var byTime = fixed || (cfg.plan || []).reduce(function (a, p) { return p[0] <= stamp ? p[1] : a; }, names[0]);
    go(names.indexOf(byTime), false);
    window.addEventListener("load", function () { if (!touched) go(cur, false); });

    /* 已經允許過定位才看位置，不跳出詢問 */
    var ll = {};
    cfg.places.forEach(function (p) { ll[p.name] = p.ll; });
    if (navigator.permissions && navigator.permissions.query && navigator.geolocation) navigator.permissions.query({ name: "geolocation" }).then(function (r) {
      if (r.state !== "granted") return;
      navigator.geolocation.getCurrentPosition(function (pos) {
        var best = -1, bestKm = 80;
        names.forEach(function (n, i) {
          var p = ll[n]; if (!p) return;
          var dy = (pos.coords.latitude - p[0]) * 111, dx = (pos.coords.longitude - p[1]) * 111 * Math.cos(p[0] * Math.PI / 180);
          var km = Math.sqrt(dx * dx + dy * dy);
          if (km < bestKm) { bestKm = km; best = i; }
        });
        if (best >= 0 && !touched && best !== cur) go(best, true);
      }, function () {}, { maximumAge: 600000, timeout: 8000 });
    }, function () {});

    function show(i, code, temp) {
      /* 下雨、下雪、陰天或霧：太陽藏起來、天空變灰（is-bad）；雨雪另外畫雨絲雪花 */
      var s = slides[i], kind = wxKind(code), gloomy = code === 3 || (code >= 45 && code <= 48);
      if (kind === "snow" || kind === "rain") s.classList.add("is-" + kind, "is-bad");
      else if (gloomy) s.classList.add("is-cloud", "is-bad");
      said[i] = names[i] + "現在 " + wxLabel(code) + (temp == null ? "" : " " + Math.round(temp) + "°");
      if (i === cur) mark(i);
    }
    var sim = /[?&]wx=(rain|snow|cloud)/.exec(location.search);
    if (sim) { names.forEach(function (n, i) { show(i, { rain: 63, snow: 73, cloud: 3 }[sim[1]], null); }); return; }
    var pts = names.map(function (n) { return ll[n]; });
    if (!window.fetch || pts.some(function (p) { return !p; })) return;
    fetch("https://api.open-meteo.com/v1/forecast?latitude=" + pts.map(function (p) { return p[0]; }).join(",") + "&longitude=" + pts.map(function (p) { return p[1]; }).join(",") + "&current=weather_code,temperature_2m")
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (!j) return;
        [].concat(j).forEach(function (x, i) { if (x && x.current) show(i, x.current.weather_code, x.current.temperature_2m); });
      })
      .catch(function () {});
  })();

  /* ---------- 未來一週預報（跳窗） ----------
     首頁封面下面那條天氣、行前頁「看未來一週預報」都打開同一個跳窗（有 data-wk-open 的按鈕）。
     跳窗放在 body 最後面：放在分頁裡的話，桌機那頁沒顯示時（display:none）跳窗也出不來。
     一次問完三個地方（Open-Meteo 可以一次給多組經緯度），打開網頁就先問；查不到就在跳窗裡寫查不到。點跳窗外面或「關閉」收起來。 */
  (function () {
    var P = T.prep, places = P.weather.filter(function (w) { return w.ll; });
    if (!places.length) return;
    var dlg = document.createElement("dialog");
    dlg.className = "teampick wkdlg";
    dlg.setAttribute("aria-label", P.weekTitle);
    dlg.innerHTML = '<div class="wkdlg-h"><b>' + P.weekTitle + '</b><span class="sec-s">' + P.weekSource + '</span><form method="dialog"><button class="reset">' + P.weekClose + "</button></form></div>" +
      '<p class="wk-msg">' + P.weekLoading + '</p><div class="wk" hidden>' + each(places, function (w) {
        return '<div class="wk-p" data-wk="' + w.ll.join(",") + '"><span class="pl">' + w.place + '</span><div class="wk-d"></div></div>';
      }) + '</div><p class="fine">' + P.weekNote + "</p>";
    document.body.appendChild(dlg);
    var box = dlg.querySelector(".wk"), msg = dlg.querySelector(".wk-msg");
    document.addEventListener("click", function (e) {
      if (!e.target.closest("[data-wk-open]")) return;
      e.preventDefault();
      if (!dlg.open) dlg.showModal();
    });
    /* 點到跳窗外面（點擊落在 dialog 本身、不是裡面的內容）就關 */
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    if (!window.fetch) { msg.textContent = P.weekFail; return; }
    var rows = Array.prototype.slice.call(box.querySelectorAll("[data-wk]"));
    var ICON = {
      sun: '<circle cx="12" cy="12" r="4.6" fill="var(--mustard)"/><path d="M12 2.6v2.6M12 18.8v2.6M2.6 12h2.6M18.8 12h2.6M5.4 5.4l1.8 1.8M16.8 16.8l1.8 1.8M5.4 18.6l1.8-1.8M16.8 7.2l1.8-1.8"/>',
      cloud: '<path d="M7 18h10.2a3.6 3.6 0 0 0 .5-7.2 5.2 5.2 0 0 0-9.9-1.4A4.3 4.3 0 0 0 7 18z" fill="var(--card)"/>',
      rain: '<path d="M7 14.5h10.2a3.6 3.6 0 0 0 .5-7.2 5.2 5.2 0 0 0-9.9-1.4A4.3 4.3 0 0 0 7 14.5z" fill="var(--card)"/><path d="M8.5 17.5l-1 3M12.5 17.5l-1 3M16.5 17.5l-1 3" stroke="var(--water)"/>',
      snow: '<path d="M7 14.5h10.2a3.6 3.6 0 0 0 .5-7.2 5.2 5.2 0 0 0-9.9-1.4A4.3 4.3 0 0 0 7 14.5z" fill="var(--card)"/><path d="M8 18.6h.01M12 20.4h.01M16 18.6h.01" stroke="var(--water)" stroke-width="2.6"/>'
    };
    var WD = "日一二三四五六", yr = T.start.slice(0, 4), d = T.itinerary.days;
    function inTrip(md) { return d.some(function (x) { return x.date === md; }); }
    var ll = rows.map(function (r) { return r.getAttribute("data-wk").split(","); });
    fetch("https://api.open-meteo.com/v1/forecast?latitude=" + ll.map(function (x) { return x[0]; }).join(",") + "&longitude=" + ll.map(function (x) { return x[1]; }).join(",") +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FTokyo&forecast_days=7")
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (!j) { msg.textContent = P.weekFail; return; }
        var list = Array.isArray(j) ? j : [j];
        rows.forEach(function (row, k) {
          var day = list[k] && list[k].daily;
          if (!day) return;
          row.querySelector(".wk-d").innerHTML = each(day.time, function (t, i) {
            var p = t.split("-"), md = +p[1] + "/" + +p[2], code = day.weather_code[i], pp = day.precipitation_probability_max[i];
            return '<div class="wk-c' + (i ? "" : " is-today") + (p[0] === yr && inTrip(md) ? " is-trip" : "") + '" title="' + wxLabel(code) + '"><span class="w">' + (i ? WD.charAt(new Date(+p[0], p[1] - 1, +p[2]).getDay()) : "今天") +
              '</span><span class="dt">' + md + '</span><svg class="tic" viewBox="0 0 24 24" role="img" aria-label="' + wxLabel(code) + '">' + ICON[wxKind(code)] + '</svg><span class="hi">' +
              Math.round(day.temperature_2m_max[i]) + '°</span><span class="lo">' + Math.round(day.temperature_2m_min[i]) + '°</span><span class="pp">' + (pp == null ? "" : pp + "%") + "</span></div>";
          });
          box.hidden = false;
          msg.hidden = true;
        });
        if (box.hidden) msg.textContent = P.weekFail;
      })
      .catch(function () { msg.textContent = P.weekFail; });
  })();

  /* ---------- 地點地圖 ----------
     Leaflet（assets/leaflet/，地圖第一次出現在畫面上才載入）＋ OpenStreetMap 底圖。切城市時地圖縮放到那個城市的地點。
     點地圖上的點跳出泡泡（名稱、類型、備註、加入／移出、Google 地圖）；清單裡點一下直接加入或移出。
     已選的照加入順序編號、用虛線連起來。類型篩選只列這個城市有的類型；篩掉的是沒選的地點，已選的一直留著。
     「用 Google 地圖導航」從現在的位置出發，照已選的順序走（placeUi.drive 裡的城市開車，其他走路）。
     手機上清單在底部抽屜：收起（只露出已選與篩選）、半開、全開三段，拖頂端或點那條橫槓切換。桌機是左邊固定的側欄。 */
  (function () {
    var list = document.getElementById("pl-list"), mapEl = document.getElementById("pl-map"), sheet = document.getElementById("mp-sheet");
    if (!list || !mapEl || !sheet) return;
    var P = T.transport.places, U = T.placeUi, picked = [], city, type = "", map = null, layer = null, line = null, marks = {}, loading = false;
    var viewB = null, me = null, meLayer = null, near = false;
    var vbox = sheet.querySelector(".pl-view"), vt = vbox.querySelector(".vt"), allB = vbox.querySelector(".all"), nearB = vbox.querySelector(".near"), ns = vbox.querySelector(".ns");
    var tabs = sheet.querySelector(".pl-city"), types = sheet.querySelector(".pl-type"), head = sheet.querySelector(".mp-head"), wrap = sheet.parentNode;
    var selBox = document.getElementById("pl-sel"), cnt = selBox.querySelector(".cnt"), go = selBox.querySelector(".go"), clr = selBox.querySelector(".clr");
    var phoneQ = window.matchMedia("(max-width:700px)");
    /* 預設城市：旅途中是今天在的地方，否則是自己這組第一個會去的地方，都沒有就看全部 */
    var cities = [].map.call(tabs.querySelectorAll("[data-city]"), function (b) { return b.getAttribute("data-city"); });
    if (T.today) {
      var d = T.itinerary.days.filter(function (x) { return x.date === T.today.date; })[0];
      var wm = (T.itinerary.walkMaps || []).filter(function (w) { return w.id === d.map; })[0], np = String(d.night || "").split(" · ")[0].trim();
      city = (wm && wm.city) || (cities.indexOf(np) >= 0 ? np : "全部");
    } else city = ME ? (ME.places.filter(function (p) { return cities.indexOf(p) >= 0; })[0] || "全部") : "全部";
    function plain(h) { return h.replace(/<[^>]+>/g, ""); }
    function inCity(i) { return city === "全部" || P.list[i].city === city; }
    /* 日期篩選：Notion 時間軸的「地點」欄連到哪幾個地點，那天就顯示那幾個（照名稱對）；"@none" 是還沒排進任何一天的。
       選了日期城市就回到「全部」（一天可能跨城市），選城市日期就回到全部日期。旅途中預設選今天 */
    var dayRow = sheet.querySelector(".pl-day"), byDay = {}, anyDay = {}, day = "";
    T.itinerary.days.forEach(function (d) {
      (d.plan || []).forEach(function (p) { (p.at || []).concat(p.park || []).forEach(function (a) { (byDay[d.date] = byDay[d.date] || {})[a.n] = 1; anyDay[a.n] = 1; }); });
    });
    if (Object.keys(anyDay).length) {
      dayRow.hidden = false;
      dayRow.innerHTML = each((T.today ? ["@today"] : []).concat([""], T.itinerary.days.map(function (d) { return d.date; }), ["@none"]), function (k, n) {
        var lab = k === "@today" ? U.today : k === "" ? U.allDays : k === "@none" ? U.noDay : k, i = T.itinerary.days.map(function (d) { return d.date; }).indexOf(k);
        return '<button type="button" role="tab" data-pday="' + k + '"' + (i >= 0 && !mineDay(i) ? ' class="is-off"' : "") + ">" + lab + "</button>";
      });
      if (T.today) { day = T.today.date; city = "全部"; }
    }
    function markDay() {
      var cur = T.today && day === T.today.date ? "@today" : day;
      [].forEach.call(dayRow.children, function (b) { b.setAttribute("aria-selected", b.getAttribute("data-pday") === cur); });
      seen(dayRow);
    }
    /* 手機上篩選列是一行左右划：選中的那顆捲到看得到（置中） */
    function seen(row) {
      var b = row.querySelector('[aria-selected="true"]');
      if (b && row.scrollWidth > row.clientWidth) row.scrollLeft = Math.max(0, b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2);
    }
    function onDay(i) { var n = P.list[i].name; return !day || (day === "@none" ? !anyDay[n] : !!(byDay[day] || {})[n]); }
    /* 類型篩選多一個「備選」（type 是 "@alt"）：只看 Notion 勾了「備選」的地點 */
    function shown(i) { var p = P.list[i]; return inCity(i) && ((onDay(i) && (!type || (type === "@alt" ? p.alt : p.type === type))) || picked.indexOf(i) >= 0); }
    function navUrl() {
      var q = picked.map(function (i) { return encodeURIComponent(P.list[i].q); });
      var u = "https://www.google.com/maps/dir/?api=1&travelmode=" + ((U.drive || []).indexOf(city) >= 0 ? "driving" : "walking") + "&destination=" + q.pop();
      return q.length ? u + "&waypoints=" + q.join("%7C") : u;
    }

    /* 抽屜：三段高度。收起＝頂端那塊的高度；半開＝地圖一半；全開＝留一點地圖在上面 */
    var state = "peek", drag = null;
    function heights() { var H = wrap.clientHeight; return { peek: head.offsetHeight, half: Math.round(H * 0.58), full: H - 56 }; }
    function setState(s) {
      state = s;
      sheet.setAttribute("data-s", s);
      sheet.querySelector(".mp-grip").setAttribute("aria-expanded", s !== "peek");
      /* 頁面還藏著（量不到高度）時先不設，等地圖出現在畫面上再設 */
      if (phoneQ.matches && head.offsetHeight) sheet.style.height = heights()[s] + "px"; else if (!phoneQ.matches) sheet.style.height = "";
      if (map) { calcView(); rows(); }
    }
    head.addEventListener("pointerdown", function (e) {
      if (!phoneQ.matches || e.button > 0 || e.target.closest(".pl-city,.clr,.go")) return;
      /* 抓住 pointer 之後 pointerup 的 target 會變成整塊頂端，所以按下時就記住是不是按在橫槓上 */
      drag = { y: e.clientY, h: sheet.offsetHeight, moved: false, grip: !!e.target.closest(".mp-grip") };
      head.setPointerCapture(e.pointerId);
      sheet.classList.add("is-drag");
    });
    head.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var dy = drag.y - e.clientY, hs = heights();
      if (Math.abs(dy) > 6) drag.moved = true;
      sheet.style.height = Math.max(hs.peek, Math.min(hs.full, drag.h + dy)) + "px";
    });
    function endDrag(e) {
      if (!drag) return;
      var dd = drag, hs = heights(), h = sheet.offsetHeight, order = ["peek", "half", "full"];
      drag = null;
      sheet.classList.remove("is-drag");
      if (!dd.moved) {
        /* 點一下橫槓：收起 → 半開 → 全開 → 收起 */
        if (e.type === "pointerup" && dd.grip) setState(order[(order.indexOf(state) + 1) % 3]); else setState(state);
        return;
      }
      /* 放手時：拉超過 40px 就往那個方向走一段，否則回到最近的一段 */
      var near = order.reduce(function (a, b) { return Math.abs(hs[b] - h) < Math.abs(hs[a] - h) ? b : a; });
      var moved = h - dd.h;
      if (Math.abs(moved) > 40 && near === state) near = order[Math.max(0, Math.min(2, order.indexOf(state) + (moved > 0 ? 1 : -1)))];
      setState(near);
    }
    head.addEventListener("pointerup", endDrag);
    head.addEventListener("pointercancel", endDrag);
    /* 鍵盤操作橫槓（Enter／空白鍵）沒有 pointer 事件，用 click 補上 */
    sheet.querySelector(".mp-grip").addEventListener("click", function (e) {
      if (e.detail === 0) setState({ peek: "half", half: "full", full: "peek" }[state]);
    });

    /* 地圖上的點與泡泡 */
    /* 點的樣子：照類型上色、放小圖示；同牌子有好幾家的分店畫成小灰點；排進路線的換成編號 */
    var TY = { "景點": ["sight", "🏯"], "購物": ["shop", "🛍️"], "美食": ["food", "🍜"], "住宿": ["stay", BEDIC], "車站": ["st", "🚉"], "停車": ["park", "🅿️"] };
    function ty(t) { return TY[t] || ["etc", "📍"]; }
    function isBranch(i, n) { var k = brandKey(P.list[i]); return !!k && (n || brandCount(P.list))[k] > 1; }
    function icon(i, n) {
      var k = picked.indexOf(i), t = ty(P.list[i].type);
      if (k >= 0) return window.L.divIcon({ className: "pm is-on", html: "<span>" + (k + 1) + "</span>", iconSize: [30, 30] });
      if (isBranch(i, n)) return window.L.divIcon({ className: "pm is-br", html: "<span></span>", iconSize: [12, 12] });
      return window.L.divIcon({ className: "pm t-" + t[0] + (P.list[i].alt ? " is-alt" : ""), html: "<span>" + t[1] + "</span>", iconSize: [24, 24] });
    }
    /* 分店：清單上要在這個牌子買的有幾樣（我們家要買、還沒買的另外算） */
    function shopCount(shop) {
      var L = T.shopList ? T.shopList() : null, n = 0, my = 0;
      if (!L || !shop) return null;
      L.items.forEach(function (x) { if ((x.shop || []).indexOf(shop) >= 0) { n++; if (x.want.indexOf(L.me) >= 0 && !L.isBought(x)) my++; } });
      return { n: n, my: my };
    }
    function bubble(i) {
      var p = P.list[i], on = picked.indexOf(i) >= 0, c = shopCount(p.shop), M = T.mapPick;
      return '<div class="pp"><b>' + p.name + '</b><span class="ty">' + p.city + " · " + p.type + (p.alt ? ' <i class="alt">' + U.alt + "</i>" : "") + "</span>" + (p.note ? '<span class="nt">' + p.note + "</span>" : "") +
        (c && c.n ? '<button type="button" class="pp-shop" data-shopgo="' + attr(p.shop) + '" data-my="' + c.my + '">' + M.shopGo + " " + (c.my ? M.shopMine + " " + c.my + " 樣 · " : "") + M.shopAll + " " + c.n + " 樣 →</button>" : "") +
        '<span class="pp-b"><button type="button" class="pp-add' + (on ? " is-on" : "") + '" data-i="' + i + '">' + (on ? P.remove : P.add) + "</button>" +
        '<a href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.q) + '" target="_blank" rel="noopener noreferrer">' + P.gmap + "</a></span></div>";
    }
    /* 縮放到地點時，避開抽屜（手機在下面、桌機在左邊） */
    function fitPad() {
      var r = { padding: [28, 28], maxZoom: 16 };
      /* 抽屜全開時只扣到半開的高度，不然地圖只剩一條、會拉得太遠 */
      if (phoneQ.matches) { r.paddingTopLeft = [28, 28]; r.paddingBottomRight = [28, 28 + Math.min(sheet.offsetHeight, heights().half)]; }
      else { r.paddingTopLeft = [wrap.classList.contains("is-fold") ? 28 : sheet.offsetWidth + 40, 28]; r.paddingBottomRight = [28, 28]; }
      return r;
    }
    function drawLine() {
      if (line) { layer.removeLayer(line); line = null; }
      var ll = picked.map(function (i) { return P.list[i].ll; }).filter(Boolean);
      if (ll.length > 1) { line = window.L.polyline(ll, { className: "pm-line", weight: 3, dashArray: "6 7", interactive: false }); layer.addLayer(line); }
    }
    function build(fit) {
      if (!map) return;
      var pts = [];
      P.list.forEach(function (p, i) { if (p.ll && shown(i)) pts.push(p.ll); });
      if (fit && pts.length) map.fitBounds(pts, fitPad());
      draw();
    }
    /* 畫點：拉遠時，畫面上靠得很近（28px 內）的點合成一顆數字，按了拉近散開；拉到 16 級以上、或排進路線的點不合併 */
    function draw() {
      if (!map) return;
      layer.clearLayers(); marks = {}; line = null;
      var n = brandCount(P.list), z = map.getZoom(), cells = [], R = 28;
      P.list.forEach(function (p, i) {
        if (!p.ll || !shown(i)) return;
        if (picked.indexOf(i) >= 0 || z >= 16) { addMark(i, n); return; }
        var pt = map.project(p.ll, z), c = null;
        for (var k = 0; k < cells.length && !c; k++) if (Math.abs(cells[k].x - pt.x) < R && Math.abs(cells[k].y - pt.y) < R) c = cells[k];
        if (c) c.m.push(i); else cells.push({ x: pt.x, y: pt.y, m: [i] });
      });
      cells.forEach(function (c) { if (c.m.length === 1) addMark(c.m[0], n); else addCluster(c.m); });
      drawLine();
    }
    function addMark(i, n) {
      var p = P.list[i], m = window.L.marker(p.ll, { icon: icon(i, n), keyboard: false, title: plain(p.name) });
      m.bindPopup(function () { return bubble(i); }, { closeButton: false, offset: [0, -4], autoPanPaddingTopLeft: [16, 16] });
      /* 抽屜拉開時點地圖上的點，先收起抽屜，泡泡才不會被擋住 */
      m.on("click", function () { if (phoneQ.matches && state !== "peek") setState("peek"); });
      layer.addLayer(m);
      marks[i] = m;
    }
    function addCluster(mem) {
      var lat = 0, lon = 0, t0 = ty(P.list[mem[0]].type)[0], same = true;
      mem.forEach(function (i) { lat += P.list[i].ll[0]; lon += P.list[i].ll[1]; if (ty(P.list[i].type)[0] !== t0) same = false; });
      var m = window.L.marker([lat / mem.length, lon / mem.length], { keyboard: false, title: mem.length + "",
        icon: window.L.divIcon({ className: "pm pm-c" + (same ? " t-" + t0 : ""), html: "<span>" + mem.length + "</span>", iconSize: [32, 32] }) });
      m.on("click", function () { var r = fitPad(); r.maxZoom = 17; map.fitBounds(mem.map(function (i) { return P.list[i].ll; }), r); });
      layer.addLayer(m);
    }
    /* 清單跟著地圖：只列畫面裡看得到的點（手機扣掉收起的抽屜、桌機扣掉側欄）；排進路線的一直列著。
       沒全列出來時頂端寫「畫面內幾個」，按「顯示全部」把地圖拉回看得到全部 */
    function calcView() {
      if (!map) { viewB = null; return; }
      var s = map.getSize(), x0 = 0, y1 = s.y;
      /* 手機扣掉抽屜蓋住的部分；全開時照半開算（拉上來之前看到的那塊） */
      if (phoneQ.matches) { var hs = heights(); y1 = s.y - Math.min(hs[state] || hs.peek, hs.half); }
      else if (!wrap.classList.contains("is-fold")) x0 = sheet.offsetWidth + 24;
      if (y1 < 60 || s.x - x0 < 60) { x0 = 0; y1 = s.y; }
      viewB = window.L.latLngBounds(map.containerPointToLatLng([x0, 0]), map.containerPointToLatLng([s.x, y1]));
    }
    function inView(i) { var ll = P.list[i].ll; return !viewB || !ll || viewB.contains(ll); }
    function rows() {
      var a = 0, b = 0;
      [].forEach.call(list.querySelectorAll(".pl-row"), function (r) {
        var i = +r.getAttribute("data-i"), s = shown(i), v = s && (picked.indexOf(i) >= 0 || inView(i));
        r.hidden = !v;
        if (s && P.list[i].ll) { b++; if (v) a++; }
      });
      [].forEach.call(list.querySelectorAll(".pl-grp"), function (g) {
        var c = g.querySelectorAll(".pl-row:not([hidden])").length;
        g.hidden = !c;
        g.querySelector(".gn").textContent = U.branches.replace("{n}", c);
        /* 畫面裡只剩一間：不收折，直接列那一間；之後變回兩間以上，回到原本開或關 */
        if ((c === 1) !== g.classList.contains("is-one")) {
          if (c === 1) { g.setAttribute("data-was", g.open ? "1" : ""); g.classList.add("is-one"); g.open = true; }
          else { g.classList.remove("is-one"); g.open = g.getAttribute("data-was") === "1"; }
        }
      });
      vt.textContent = a < b ? U.inView.replace("{a}", a).replace("{b}", b) : "";
      allB.hidden = a >= b;
      if (near) sortList();
    }
    /* 照距離排：手機已經允許定位（或測試網址 at=）就自動排，也可以按「照距離排」；位置只在這支手機上算 */
    function far(m) { return m < 1000 ? Math.round(m / 10) * 10 + " m" : (m / 1000).toFixed(m < 10000 ? 1 : 0) + " km"; }
    function dist(ll) { if (!me || !ll) return Infinity; var c = Math.cos(me[0] * Math.PI / 180), dx = (ll[1] - me[1]) * 111320 * c, dy = (ll[0] - me[0]) * 111320; return Math.sqrt(dx * dx + dy * dy); }
    function sortList() {
      if (!me) return;
      var d = {}, best = Infinity;
      P.list.forEach(function (p, i) { d[i] = dist(p.ll); if (inCity(i) && d[i] < best) best = d[i]; });
      /* 離這個城市的地點都超過 30 公里（例如還在台灣）就不排，照原本順序 */
      near = best < 30000;
      ns.textContent = near ? "" : U.nearFar;
      nearB.textContent = near ? U.nearOn : U.near;
      var key = function (el) {
        if (el.classList.contains("pl-row")) return d[+el.getAttribute("data-i")];
        /* 一組分店：照畫面裡最近的那間算（畫面裡沒有就照全部） */
        var rs = el.querySelectorAll(".pl-row:not([hidden])");
        return Math.min.apply(null, [].map.call(rs.length ? rs : el.querySelectorAll(".pl-row"), function (r) { return d[+r.getAttribute("data-i")]; }));
      };
      var setDs = function (el, v) { var s = el.querySelector(".pl-ds"); if (s) s.textContent = near && v < Infinity ? far(v) : ""; };
      var top = [].slice.call(list.children);
      top.forEach(function (el) {
        if (!el.classList.contains("pl-grp")) { setDs(el, key(el)); return; }
        setDs(el.querySelector("summary"), key(el));
        [].forEach.call(el.querySelectorAll(".pl-row"), function (r) { setDs(r, d[+r.getAttribute("data-i")]); });
      });
      if (!near) return;
      top.sort(function (a, b) { return key(a) - key(b); }).forEach(function (el) { list.appendChild(el); });
      [].forEach.call(list.querySelectorAll(".pl-grp"), function (g) {
        [].slice.call(g.querySelectorAll(".pl-row")).sort(function (a, b) { return d[+a.getAttribute("data-i")] - d[+b.getAttribute("data-i")]; }).forEach(function (r) { g.appendChild(r); });
      });
    }
    function meMark() {
      if (!map || !me) return;
      if (!meLayer) meLayer = window.L.layerGroup().addTo(map);
      meLayer.clearLayers();
      meLayer.addLayer(window.L.marker(me, { icon: window.L.divIcon({ className: "pm-me", html: "<span></span>", iconSize: [18, 18] }), interactive: false, keyboard: false, zIndexOffset: 1000 }));
    }
    function locate(ask) {
      if (!T.mapWhere) return;
      if (ask) ns.textContent = U.nearBusy;
      T.mapWhere(function (lat, lon) { me = [lat, lon]; ns.textContent = ""; meMark(); sortList(); },
        function () { if (ask) ns.textContent = U.nearFail; });
    }
    function autoLocate() {
      if (T.mapTestAt) { locate(false); return; }
      if (navigator.permissions && navigator.permissions.query) navigator.permissions.query({ name: "geolocation" }).then(function (r) { if (r.state === "granted") locate(false); }, function () {});
    }
    /* 已選有變：清單編號、抽屜頂端的順序、點的樣子、虛線、開著的泡泡 */
    function refresh() {
      rows();
      [].forEach.call(list.querySelectorAll(".pl-pick"), function (b) {
        var k = picked.indexOf(+b.getAttribute("data-i"));
        b.setAttribute("aria-pressed", k >= 0);
        b.querySelector(".no").textContent = k >= 0 ? k + 1 : "";
      });
      cnt.textContent = picked.length ? P.picked + " " + picked.length + "：" + picked.map(function (i) { return plain(P.list[i].name); }).join(" → ") : P.hint;
      selBox.classList.toggle("is-on", picked.length > 0);
      clr.hidden = go.hidden = !picked.length;
      if (picked.length) go.href = navUrl();
      if (map) {
        Object.keys(marks).forEach(function (i) {
          marks[i].setIcon(icon(+i));
          marks[i].setPopupContent(bubble(+i));
        });
        drawLine();
      }
      if (state === "peek") setState("peek");
    }
    function toggle(i) {
      var k = picked.indexOf(i);
      if (k >= 0) picked.splice(k, 1); else if (picked.length < 10) picked.push(i);
      /* 有類型篩選時，拿掉的點可能要從地圖上消失，整個重畫，再把剛才的泡泡打開 */
      if (map) { draw(); if (marks[i]) marks[i].openPopup(); }
      refresh();
    }
    function filter(fit) {
      [].forEach.call(types.children, function (b) { b.setAttribute("aria-selected", b.getAttribute("data-type") === type); });
      [tabs, types].forEach(seen);
      var miss = P.list.filter(function (p, i) { return shown(i) && !p.ll; }).map(function (p) { return p.name; });
      var note = sheet.querySelector(".pl-nomap");
      note.hidden = !miss.length;
      note.innerHTML = miss.length ? P.noMap + miss.join("、") : "";
      build(fit !== false);
      refresh();
    }
    function showCity(c, fit) {
      city = c;
      [].forEach.call(tabs.querySelectorAll("[data-city]"), function (b) { b.setAttribute("aria-selected", b.getAttribute("data-city") === c); });
      picked = picked.filter(inCity);
      var ts = [];
      P.list.forEach(function (p, i) { if (inCity(i) && p.type && ts.indexOf(p.type) < 0) ts.push(p.type); });
      /* 這個城市有勾備選的地點，最後多一顆「備選」 */
      if (P.list.some(function (p, i) { return inCity(i) && p.alt; })) ts.push("@alt");
      if (ts.indexOf(type) < 0) type = "";
      types.innerHTML = ts.length > 1 ? each([""].concat(ts), function (t) {
        var lab = t === "@alt" ? '<i class="pl-sw is-alt" aria-hidden="true">☆</i>' + U.alt : t ? '<i class="pl-sw t-' + ty(t)[0] + '" aria-hidden="true">' + ty(t)[1] + "</i>" + t : P.allTypes;
        return '<button type="button" role="tab" data-type="' + attr(t) + '">' + lab + "</button>";
      }) : "";
      filter(fit);
      sortList();
    }
    /* 從別頁的「我們的地圖」按鈕（data-mapgo 是地點名稱）過來：換到那個城市、清掉日期和類型，拉近到那個圖釘並打開泡泡。
       地圖要等這頁露出來才量得到大小，所以先記著，initMap 再做。手機上逛街頁就在地圖頁隔壁，
       IntersectionObserver 可能當它一直露著、不再通知，所以換頁後自己再做一次 */
    var want = "";
    document.addEventListener("click", function (e) { var a = e.target.closest("[data-mapgo]"); if (!a) return; want = a.getAttribute("data-mapgo"); setTimeout(function () { if (want && map) initMap(); }, 500); }, true);
    function goWant() {
      var i = P.list.map(function (p) { return plain(p.name); }).indexOf(want);
      want = "";
      if (i < 0 || !P.list[i].ll) return;
      day = ""; type = ""; markDay();
      if (phoneQ.matches) setState("peek");
      showCity(cities.indexOf(P.list[i].city) >= 0 ? P.list[i].city : "全部", false);
      var r = fitPad(); r.animate = false;
      map.fitBounds([P.list[i].ll], r);
      if (marks[i]) marks[i].openPopup();
    }
    /* 第一次載入 Leaflet 和它的樣式；已經載入過就重量大小 */
    /* 網址是 #map 時，瀏覽器會自己捲到 id="map" 那一段（頁首底下），而這頁鎖住不能捲，要捲回頂端 */
    function top0() { if (window.scrollY) window.scrollTo({ top: 0, left: 0, behavior: "instant" }); }
    function initMap() {
      setState(state);
      top0();
      if (map || loading) { if (map) { map.invalidateSize(); if (want) goWant(); } return; }
      loading = true;
      leaflet(function () {
        map = window.L.map(mapEl, { zoomControl: false, attributionControl: false, scrollWheelZoom: true });
        /* 出處和縮放鈕都放右上角：左上角會被桌機的側欄擋住，右下角會被手機的抽屜擋住 */
        window.L.control.attribution({ position: "topright", prefix: false }).addTo(map);
        /* 底圖：OpenStreetMap */
        var OSM = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>';
        window.L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: OSM }).addTo(map);
        /* 右上角由上往下：出處、縮放鈕 */
        window.L.control.zoom({ position: "topright" }).addTo(map);
        layer = window.L.layerGroup().addTo(map);
        map.setView([35.9, 136.9], 8);
        map.on("zoomend", draw);
        map.on("moveend", function () { calcView(); rows(); });
        filter(!want);
        if (want) goWant();
        top0();
        autoLocate();
      });
    }
    tabs.addEventListener("click", function (e) { var b = e.target.closest("[data-city]"); if (b) { day = ""; markDay(); showCity(b.getAttribute("data-city")); } });
    dayRow.addEventListener("click", function (e) {
      var b = e.target.closest("[data-pday]"); if (!b) return;
      var k = b.getAttribute("data-pday");
      day = k === "@today" ? T.today.date : k;
      markDay();
      if (day && city !== "全部") showCity("全部"); else filter();
    });
    types.addEventListener("click", function (e) { var b = e.target.closest("[data-type]"); if (b) { type = b.getAttribute("data-type"); filter(); } });
    list.addEventListener("click", function (e) { var b = e.target.closest(".pl-pick"); if (b) toggle(+b.getAttribute("data-i")); });
    mapEl.addEventListener("click", function (e) { var b = e.target.closest(".pp-add"); if (b) toggle(+b.getAttribute("data-i")); });
    clr.addEventListener("click", function () { picked = []; if (map) draw(); refresh(); });
    allB.addEventListener("click", function () { build(true); });
    nearB.addEventListener("click", function () { locate(true); });
    /* 展開一組分店：地圖拉到那幾家 */
    list.addEventListener("toggle", function (e) {
      var g = e.target;
      if (!map || !g.classList || !g.classList.contains("pl-grp") || !g.open || g.classList.contains("is-one")) return;
      var pts = [].map.call(g.querySelectorAll(".pl-row"), function (r) { return P.list[+r.getAttribute("data-i")].ll; }).filter(Boolean);
      if (pts.length) { var r = fitPad(); r.maxZoom = 16; map.fitBounds(pts, r); }
    }, true);
    /* 桌機：側欄可以收起來，地圖整個露出來；左上角留一顆「地點清單」打開 */
    sheet.querySelector(".mp-fold").addEventListener("click", function () { wrap.classList.add("is-fold"); });
    wrap.querySelector(".mp-open").addEventListener("click", function () { wrap.classList.remove("is-fold"); });
    window.addEventListener("resize", function () { setState(state); });
    /* 地圖真的出現在畫面上才載入：換頁用 pushState 不會觸發 hashchange，所以不看網址，直接看地圖框有沒有露出來。
       之後每次再露出來都重量一次大小（桌機換頁前是 display:none，手機是橫向軌道） */
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { if (es.some(function (x) { return x.isIntersecting; })) initMap(); }).observe(mapEl);
    } else initMap();
    showCity(city);
    markDay();

    /* 即時資料＋新增地點：只有網站在 Cloudflare 上（有 /api/places）才會出現。
       新增的地點寫進 Notion「地點」表，密碼跟待購清單共用（nagoya2027.pass）。 */
    var addBox = document.getElementById("pl-addbox"), placeShops = [];
    function relist(keepCity) {
      list.innerHTML = placeList(P.list);
      picked = [];
      showCity(keepCity);
    }
    function addForm(note) {
      var F = P.af, needPass = true;
      try { needPass = !localStorage.getItem("nagoya2027.pass"); } catch (e) {}
      addBox.hidden = false;
      if (!FAM) { addBox.innerHTML = '<p class="fine">' + P.addPickFam + "</p>"; return; }
      addBox.innerHTML = '<details class="sp-add"' + (note ? " open" : "") + "><summary>" + P.add + "</summary>" + (note ? '<p class="sp-msg">' + note + "</p>" : "") +
        '<form class="sp-form pl-form"><label>' + F.name + '<input name="name" maxlength="40" required></label>' +
        "<label>" + F.city + '<select name="city">' + each(P.cities, function (c) { return "<option" + (c === city ? " selected" : "") + ">" + c + "</option>"; }) + "</select></label>" +
        "<label>" + F.type + '<select name="type">' + each(P.types, function (t) { return "<option>" + t + "</option>"; }) + "</select></label>" +
        "<label>" + T.mapPick.shopLabel + '<select name="shop"><option value="">' + T.mapPick.shopNone + "</option>" + each(placeShops, function (s) { return '<option value="' + attr(s) + '">' + s + "</option>"; }) + "</select></label>" +
        "<label>" + F.q + '<input name="q" maxlength="100" lang="ja"></label>' +
        "<label>" + F.ll + '<input name="ll" maxlength="500" inputmode="url"></label>' +
        '<div class="pl-pickrow"><button type="button" class="pl-pickll">' + T.mapPick.btn + '</button><span class="fine pl-pickhint"></span></div>' +
        "<label>" + F.note + '<input name="note" maxlength="60"></label>' +
        (needPass ? "<label>" + F.pass + '<input name="pass" type="password" autocomplete="current-password" required></label>' : "") +
        '<button type="submit">' + P.addSend + "</button></form></details>";
    }
    /* 在地圖上點位置：按了之後下一次點地圖，就把那一點的座標填進「座標」欄，地圖上留一個小圓點 */
    var pickDot = null;
    addBox.addEventListener("click", function (e) {
      var b = e.target.closest(".pl-pickll");
      if (!b) return;
      var hint = addBox.querySelector(".pl-pickhint"), inp = addBox.querySelector("input[name=ll]");
      if (!map) { hint.textContent = T.mapPick.noMap; return; }
      if (mapEl.classList.contains("is-picking")) { mapEl.classList.remove("is-picking"); map.off("click", onPick); hint.textContent = ""; return; }
      mapEl.classList.add("is-picking");
      hint.textContent = T.mapPick.hint;
      if (phoneQ.matches) setState("peek");
      map.once("click", onPick);
      function onPick(ev) {
        mapEl.classList.remove("is-picking");
        var ll = ev.latlng.lat.toFixed(5) + "," + ev.latlng.lng.toFixed(5);
        inp.value = ll;
        if (pickDot) pickDot.remove();
        pickDot = window.L.circleMarker(ev.latlng, { radius: 8, color: "#3e3a39", weight: 3, fillColor: "#f2c86b", fillOpacity: 1 }).addTo(map);
        hint.textContent = T.mapPick.done + ll;
        if (phoneQ.matches) setState("half");
      }
    });
    addBox.addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target, el = function (n) { return f.elements.namedItem(n); }, pass = "";
      if (el("pass")) { try { localStorage.setItem("nagoya2027.pass", el("pass").value.trim()); } catch (x) {} }
      try { pass = localStorage.getItem("nagoya2027.pass") || ""; } catch (x) {}
      var item = { name: el("name").value, city: el("city").value, type: el("type").value, q: el("q").value, ll: el("ll").value, note: el("note").value, shop: el("shop").value };
      f.querySelector("button").disabled = true;
      fetch("api/places", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "add", pass: pass, family: FAM.adults, item: item }) })
        .then(function (r) { return r.json().then(function (j) { return { r: r, j: j }; }); })
        .then(function (x) {
          if (x.r.status === 401) { try { localStorage.removeItem("nagoya2027.pass"); } catch (y) {} addForm(T.coupons.shopping.passWrong); return; }
          if (!x.r.ok || !x.j.item) throw new Error(x.j.error || "fail");
          P.list.push(x.j.item);
          if (pickDot) { pickDot.remove(); pickDot = null; }
          relist(x.j.item.city);
          addForm(x.j.item.ll ? P.addDone : P.addNoLL);
          if (x.j.item.ll && map && marks[P.list.length - 1]) marks[P.list.length - 1].openPopup();
        })
        .catch(function (err) { console.error("place_add_failed", err.message); addForm(P.addFail); });
    });
    fetch("api/places", { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("status " + r.status); return r.json(); })
      .then(function (j) {
        if (!j.items || !j.items.length) throw new Error("no items");
        P.list = j.items;
        placeShops = j.shops || [];
        relist(city);
        addForm("");
      })
      .catch(function (e) { console.info("places_live_unavailable", e.message); });
  })();

  /* ---------- 今天卡換日期：左右箭頭、日期選單、回今天 ---------- */
  (function () {
    var box = document.getElementById("tcard");
    if (!box) return;
    function show(i) { if (i >= 0 && i < T.itinerary.days.length) box.innerHTML = todayCard(i); }
    box.addEventListener("click", function (e) {
      var b = e.target.closest("[data-tc]"), f = e.target.closest("[data-lv]");
      if (b && !b.disabled) show(+b.getAttribute("data-tc"));
      else if (f) {
        /* 右上角那顆寫著現在是哪一段，按了換下一段（全部之後回到精簡） */
        var lv = f.getAttribute("data-lv");
        tcLevel = lv === "next" ? (tcLevel + 1) % 3 : +lv;
        TC_CLS.forEach(function (c, k) { box.firstChild.classList.toggle(c, k === tcLevel); });
        /* 從底下收起來：卡片一下變短，捲回卡片開頭，不然會停在別的內容上 */
        if (!tcLevel && box.getBoundingClientRect().top < 0) box.scrollIntoView({ behavior: "instant" });
      }
      /* 收起來的一列：點了只展開那一列 */
      else if (!e.target.closest("a, button")) { var li = e.target.closest(".rt-brief"); if (li) li.classList.toggle("is-open"); }
    });
    box.addEventListener("change", function (e) { if (e.target.classList.contains("tc-pick")) show(+e.target.value); });
  })();

  /* ---------- 加到桌面 ----------
     只在手機上、而且不是從桌面圖示打開時出現。每次打開都出現，按「之後別再出現」就不再出現（記在這支手機上）。
     它是放在總覽最上面的一張卡，不是蓋住畫面的彈窗；Android Chrome 自己的安裝橫幅也一併擋掉，只留這張卡。
     Android Chrome 會發 beforeinstallprompt，收到就換成「加到桌面」按鈕叫出系統的安裝視窗；
     iPhone 沒有這個事件，只能教怎麼從分享選單加；LINE、Facebook 裡的瀏覽器不能加，要先用瀏覽器開。
     LINE 認得網址參數 openExternalBrowser=1，帶著它的連結會直接用手機的瀏覽器打開，所以給一顆按鈕；Facebook 沒有，只能教點選單。
     測試：網址加 install=ios、android、line 或 inapp，桌機也會照那種手機顯示（不管有沒有按過之後別再出現）。 */
  (function () {
    var box = document.getElementById("inst");
    if (!box) return;
    var KEY = "nagoya2027.install", I = T.install, ua = navigator.userAgent, force = new URLSearchParams(location.search).get("install");
    var how = box.querySelector(".how"), go = box.querySelector(".go"), ask = null;
    var standalone = navigator.standalone || (window.matchMedia && matchMedia("(display-mode: standalone)").matches);
    var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    var kind = force || (/Line\//i.test(ua) ? "line" : /FBAN|FBAV|Instagram|MicroMessenger/i.test(ua) ? "inapp" : ios ? "ios" : /Android/.test(ua) ? "android" : "");
    var dismissed = false;
    try { dismissed = localStorage.getItem(KEY) === "no"; } catch (e) {}
    function hide() { box.hidden = true; }
    function show() {
      how.textContent = I[kind];
      box.hidden = false;
      if (kind !== "line") return;
      var u = new URL(location.href);
      u.searchParams.delete("install");
      u.searchParams.set("openExternalBrowser", "1");
      var ext = box.querySelector(".ext");
      ext.href = u.toString();
      ext.hidden = false;
    }
    /* Android Chrome：擋掉它自己的安裝橫幅；卡片有出現時，說明文字換成直接叫出安裝視窗的按鈕 */
    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault();
      if (box.hidden) return;
      ask = e;
      how.textContent = "";
      go.hidden = false;
    });
    if (!force && (standalone || dismissed || !kind)) return;
    show();
    go.addEventListener("click", function () {
      if (!ask) return;
      ask.prompt();
      ask.userChoice.then(function (r) { if (r.outcome === "accepted") hide(); ask = null; go.hidden = true; how.textContent = I.android; });
    });
    window.addEventListener("appinstalled", hide);
    box.querySelector(".no").addEventListener("click", function () {
      try { localStorage.setItem(KEY, "no"); } catch (e) {}
      hide();
    });
  })();

  /* ---------- 測試面板：連點頁尾的版號五下打開或關掉 ----------
     選日期、時間、天氣，按「套用」就換成網址參數（today、now、wx）重新整理，其他程式照原本讀網址的方式運作。
     開著測試時左下角一直顯示目前模擬的狀態。開關記在這支手機上。 */
  (function () {
    var KEY = "nagoya2027.debug", v = document.querySelector(".foot .v"), on = false, taps = 0, timer;
    try { on = localStorage.getItem(KEY) === "1"; } catch (e) {}
    var qs = new URLSearchParams(location.search), sim = qs.get("today") || qs.get("now") || qs.get("wx") || qs.get("install") || qs.get("at");
    if (v) v.addEventListener("click", function () {
      taps += 1; clearTimeout(timer); timer = setTimeout(function () { taps = 0; }, 1500);
      if (taps < 5) return;
      taps = 0; on = !on;
      try { localStorage.setItem(KEY, on ? "1" : "0"); } catch (e) {}
      if (on) build(); else { var p = document.getElementById("dbg"); if (p) p.remove(); if (sim) location.search = ""; }
    });
    function build() {
      if (document.getElementById("dbg")) return;
      var y = T.start.slice(0, 4), days = T.itinerary.days;
      var box = document.createElement("div");
      box.id = "dbg";
      box.className = "dbg";
      box.innerHTML = '<button type="button" class="dbg-tab" aria-expanded="false">' + (sim ? "測試中 · " + [qs.get("today") ? qs.get("today").slice(5).replace("-", "/") : "", qs.get("now") || "", { cloud: "陰天", rain: "下雨", snow: "下雪" }[qs.get("wx")] || "", { ios: "iPhone", android: "Android", line: "LINE", inapp: "Facebook" }[qs.get("install")] || "", qs.get("at") ? "模擬位置" : ""].filter(Boolean).join(" · ") : "測試面板") + "</button>" +
        '<div class="dbg-in" hidden><label>日期<select class="d"><option value="">不模擬（今天）</option>' + days.map(function (d) {
          var p = d.date.split("/"), val = y + "-" + (p[0] < 10 ? "0" : "") + p[0] + "-" + (p[1] < 10 ? "0" : "") + p[1];
          return '<option value="' + val + '">' + d.date + "（" + d.wd + "）" + (d.title || "").slice(0, 10) + "</option>";
        }).join("") + '</select></label><label>時間<input class="t" type="time" step="900"></label>' +
        '<label>天氣<select class="w"><option value="">真實天氣</option><option value="cloud">陰天</option><option value="rain">下雨</option><option value="snow">下雪</option></select></label>' +
        '<label>加到桌面<select class="i"><option value="">照實際手機</option><option value="ios">iPhone</option><option value="android">Android</option><option value="line">LINE 裡打開</option><option value="inapp">Facebook 裡打開</option></select></label>' +
        '<label>位置（我在店裡、附近有什麼）<select class="loc"><option value="">真實位置</option>' + T.debugPlaces.map(function (g) {
          return '<optgroup label="' + g.city + '">' + g.list.map(function (p) { return '<option value="' + p.ll + '">' + p.name + "</option>"; }).join("") + "</optgroup>";
        }).join("") + '<option value="custom">自訂座標…</option></select></label><input class="loc2" placeholder="緯度,經度（例如 35.1647,136.9070）" hidden>' +
        '<button type="button" class="dbg-mappick">' + MAPIC + ' 在地圖上選位置</button>' +
        '<div class="dbg-b"><button type="button" class="apply">套用</button><button type="button" class="reset">清除</button><button type="button" class="off">關掉面板</button></div>' +
        '<p>時間只影響今天卡的「現在／下一個」，沒選就當作中午。要再打開，連點頁尾版號五下。</p></div>';
      document.body.appendChild(box);
      var d = box.querySelector(".d"), t = box.querySelector(".t"), w = box.querySelector(".w"), ins = box.querySelector(".i"), inn = box.querySelector(".dbg-in"), tab = box.querySelector(".dbg-tab");
      d.value = qs.get("today") || ""; t.value = qs.get("now") || ""; w.value = qs.get("wx") || ""; ins.value = qs.get("install") || "";
      var loc = box.querySelector(".loc"), loc2 = box.querySelector(".loc2"), at = qs.get("at") || "";
      loc.value = at; if (at && loc.value !== at) { loc.value = "custom"; loc2.hidden = false; loc2.value = at; }
      loc.addEventListener("change", function () { loc2.hidden = loc.value !== "custom"; });
      /* 在地圖上選位置：跳出一張地圖（跟地圖頁同一套 Leaflet 和 OpenStreetMap 底圖），點一下就把座標填進「自訂座標」 */
      box.querySelector(".dbg-mappick").addEventListener("click", function () {
        var dlg = document.createElement("dialog"), picked = null, mk = null;
        dlg.className = "teampick dbg-mapdlg";
        dlg.innerHTML = '<div class="tp-in"><h2>點地圖選位置</h2><div class="dbg-map"></div><p class="fine dbg-mapll">還沒選</p>' +
          '<div class="dbg-b"><button type="button" class="ok" disabled>用這個位置</button><button type="button" class="no">取消</button></div></div>';
        document.body.appendChild(dlg);
        dlg.showModal();
        function done() { dlg.close(); dlg.remove(); }
        dlg.querySelector(".no").addEventListener("click", done);
        dlg.querySelector(".ok").addEventListener("click", function () {
          loc.value = "custom"; loc2.hidden = false; loc2.value = picked;
          done();
        });
        function draw() {
          var c = (loc2.value || loc.value || "35.17089,136.88163").split(","), m = window.L.map(dlg.querySelector(".dbg-map"), { attributionControl: false }).setView([+c[0] || 35.17089, +c[1] || 136.88163], 15);
          window.L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19 }).addTo(m);
          m.on("click", function (e) {
            picked = e.latlng.lat.toFixed(5) + "," + e.latlng.lng.toFixed(5);
            if (mk) mk.setLatLng(e.latlng); else mk = window.L.circleMarker(e.latlng, { radius: 9, color: "#3e3a39", weight: 3, fillColor: "#f2c86b", fillOpacity: 1 }).addTo(m);
            dlg.querySelector(".dbg-mapll").textContent = "已選：" + picked;
            dlg.querySelector(".ok").disabled = false;
          });
        }
        if (window.L) { draw(); return; }
        var css = document.createElement("link"); css.rel = "stylesheet"; css.href = "assets/leaflet/leaflet.css?" + T.ver; document.head.appendChild(css);
        var js = document.createElement("script"); js.src = "assets/leaflet/leaflet.js?" + T.ver; js.onload = draw; document.head.appendChild(js);
      });
      tab.addEventListener("click", function () { inn.hidden = !inn.hidden; tab.setAttribute("aria-expanded", !inn.hidden); });
      box.querySelector(".apply").addEventListener("click", function () {
        var q = new URLSearchParams();
        if (d.value) q.set("today", d.value);
        if (t.value) q.set("now", t.value);
        if (w.value) q.set("wx", w.value);
        if (ins.value) q.set("install", ins.value);
        var ll = loc.value === "custom" ? loc2.value.replace(/\s/g, "") : loc.value;
        if (/^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/.test(ll)) q.set("at", ll);
        location.search = q.toString();
      });
      box.querySelector(".reset").addEventListener("click", function () { location.search = ""; });
      /* 地圖頁沒有頁尾，也要能關：直接在面板上關掉，記住不再自動打開 */
      box.querySelector(".off").addEventListener("click", function () {
        on = false;
        try { localStorage.setItem(KEY, "0"); } catch (e) {}
        box.remove();
        if (sim) location.search = "";
      });
    }
    if (on) build();
  })();

  /* ---------- 日圓換算：一件商品一格加總，換台幣、算退稅。匯率記在這支手機上 ----------
     每格可以按「食品」改用 8% 算（未稅＝含稅÷1.08，退稅＝含稅×8/108），其他是 10%。
     標價是未稅（税抜、本体価格、免税価格）的，按那格的「含稅」切成「未稅」：合計照含稅加上稅，門檻照未稅算。
     退稅門檻看未稅合計是否滿 5,000（同一天同一家店）；機場領現金的手續費用 10% 估。
     匯率自動帶最新一天的；自己改過就用改的（記在這支手機），按「改回」才換回自動。 */
  /* ---------- 樂園頁：選小孩（或輸入身高、年齡）→ 設施分三組；走法裡每個設施列出誰自己坐、誰要陪、誰不能坐 ----------
     小孩的按鈕來自旅伴表填了身高的；自己輸入的記在 nagoya2027.park，走法裡多列一個「幾公分」。走法預設選「今天去的是第幾次」，平常是第一個 */
  (function () {
    var kidBox = document.getElementById("pk-kid"), routeBox = document.getElementById("pk-route");
    if (!kidBox) return;
    var page = document.getElementById("park");
    page.addEventListener("click", function (e) {
      var b = e.target.closest("[data-pk]");
      if (!b) return;
      [].forEach.call(page.querySelectorAll("[data-pk]"), function (x) { x.setAttribute("aria-pressed", x === b); });
      [].forEach.call(page.querySelectorAll("[data-pkp]"), function (x) { x.hidden = x.getAttribute("data-pkp") !== b.getAttribute("data-pk"); });
    });
    /* 從行程的「攻略」跳過來：先切到那一邊，捲過去由 app.js 的 data-jump 做 */
    document.addEventListener("click", function (e) {
      var j = e.target.closest('a[href="#park"][data-jump]'), t = j && document.getElementById(j.getAttribute("data-jump"));
      if (t) page.querySelector('[data-pk="' + t.closest("[data-pkp]").getAttribute("data-pkp") + '"]').click();
    });
    var P = T.park, K = P.kid, R = P.route, KEY = "nagoya2027.park", days = parkDays(), all = T.people.families.filter(function (f) { return f.kids; }),
      kids = all.filter(function (f) { return f.cm; }), none = all.filter(function (f) { return !f.cm; }), cm = 0, age = 0, at = 0;
    try { var s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s) { cm = s.cm || 0; age = s.age || 0; } } catch (e) {}
    if (!cm && kids.length) { var k0 = FAM && FAM.cm ? FAM : kids[0]; cm = k0.cm; age = k0.age || 0; }
    days.forEach(function (d, i) { if (d.date === NOW.getMonth() + 1 + "/" + NOW.getDate()) at = Math.min(i, 1); });

    /* 一個設施對一個小孩：k 是 solo 自己坐、pair 大人陪、no 不行；say 是旁邊的小字；ask 是沒填年齡、還不知道；
       edge 是剛好過最低身高（再矮就完全不能坐）。只差在要不要陪的不算，不用提醒 */
    function judge(r, cm, age) {
      if (r.age) {
        var lim = K.needAge.replace("{a}", r.age[0]).replace("{b}", r.age[1]);
        return !age ? { k: "no", say: lim + "，" + K.ageAsk, ask: true } : { k: age >= r.age[0] && age < r.age[1] + 1 ? "solo" : "no", say: lim };
      }
      if (r.min && age && age < r.min) return { k: "no", say: K.minAge.replace("{n}", r.min) };
      var low = r.w == null ? r.a : r.w, solo = r.a && cm >= r.a, edge = low > 0 && cm < low + 2;
      if (cm < low) return { k: "no", say: K.need.replace("{n}", low) };
      return { k: solo ? "solo" : "pair", edge: edge, say: [edge ? K.edge : "", r.min && !age ? K.minAge.replace("{n}", r.min) : "", r.a ? "" : K.tba].filter(Boolean).join("；") };
    }
    function tags(r) { return each(r.tag || [], function (t) { return '<span class="pk-tag">' + t + "</span>"; }); }
    function drawKid() {
      var G = { solo: [], pair: [], no: [] };
      if (cm) for (var id in P.rides) { var j = judge(P.rides[id], cm, age); G[j.k].push([P.rides[id], j.say]); }
      kidBox.querySelector(".pk-ask").hidden = !!cm;
      kidBox.querySelector(".pk-groups").hidden = !cm;
      for (var g in G) {
        var box = kidBox.querySelector(".pk-g.is-" + g);
        box.querySelector("b").textContent = G[g].length;
        box.querySelector("ul").innerHTML = each(G[g], function (x) {
          return '<li><span class="pk-n">' + x[0].n + tags(x[0]) + '</span><small><i>' + x[0].z + "・" + x[0].ja + "</i>" + (x[1] ? "<em>" + x[1] + "</em>" : "") + "</small></li>";
        });
      }
      Array.prototype.forEach.call(kidBox.querySelectorAll("[data-kid]"), function (b) {
        var f = kids[b.getAttribute("data-kid")];
        b.setAttribute("aria-pressed", f.cm === cm && (f.age || 0) === age);
      });
    }
    /* 走法裡的一個設施：有身高的小孩每個都算，分成自己坐、要陪、不能坐（沒填年齡的另外列） */
    function who(r, l) {
      var G = { solo: [], pair: [], no: [], ask: [] };
      l.forEach(function (f) { var j = judge(r, f.cm, f.age || 0); G[j.ask ? "ask" : j.k].push(f.kids + (j.edge ? "（" + R.edge + "）" : "")); });
      return each(Object.keys(G), function (g) { return G[g].length ? '<span class="pk-w is-' + g + '"><i>' + R.who[g] + "</i>" + each(G[g], function (n, i) { return "<span>" + n + (i < G[g].length - 1 ? "、" : "") + "</span>"; }) + "</span>" : ""; });
    }
    /* 要算的小孩：有身高的每個都算，自己輸入的多列一個 */
    function riders() {
      var own = cm && !kids.some(function (f) { return f.cm === cm && (f.age || 0) === age; });
      return own ? kids.concat([{ kids: cm + " " + K.cmU, cm: cm, age: age }]) : kids;
    }
    function drawRoute() {
      var r = R.routes[at], l = riders();
      routeBox.innerHTML = '<div class="pl-city" role="group" aria-label="' + R.pick + '">' + each(R.routes, function (x, i) {
        var d = days[i];
        return '<button type="button" data-rt="' + i + '" aria-pressed="' + (i === at) + '">' + (d ? d.date + " " : "") + x.t + "<small>" + (d && d.alt ? R.alt.replace("{x}", d.alt) + "・" : "") + x.s + "</small></button>";
      }) + "</div>" + (none.length ? '<p class="fine pk-none">' + R.noCm.replace("{n}", none.map(function (f) { return f.kids; }).join("、")) + "</p>" : "") +
        '<ol class="route pk-rt">' + each(r.steps, function (s) {
        return '<li class="rt-stop"><span class="tm">' + s.t + '</span><div class="card"><b class="nm">' + s.n + "</b>" + (s.d ? '<span class="nt">' + s.d + "</span>" : "") +
          (s.r ? '<span class="pk-rs">' + each(s.r, function (id) {
            return '<span class="pk-r"><button type="button" data-pkm="' + id + '">' + P.rides[id].n + " 📍</button>" + who(P.rides[id], l) + "</span>";
          }) + "</span>" : "") + "</div></li>";
      }) + '</ol><p class="fine">' + R.note + "</p>";
    }
    /* 園區小地圖的圖示：畫法跟 ICON 一樣，以 (0,0) 為中心、約 32px 大；沒列的用 ICON 裡的 */
    var PM_IC = {
      gate: '<path class="ic cm-f-mark" d="M-15 12V-9H-7V12Z"/><path class="ic cm-f-water" d="M7 12V-9H15V12Z"/><path class="ic cm-f-gold" d="M-7 -6H7V1Q0 -4 -7 1Z"/><path class="ic" d="M-11 -9V-15L-5 -13L-11 -11M11 -9V-15L17 -13L11 -11"/>',
      info: '<circle class="ic cm-f-water" r="12"/><path class="ic" d="M0 -1V6M0 -6V-5.5"/>',
      mini: '<path class="ic cm-f-mark" d="M-15 -9Q0 -5 15 -9L13 -4H-13Z"/><path class="ic" d="M-9 -4V13M9 -4V13M-11 2H11"/>',
      burger: '<path class="ic cm-f-lan" d="M-13 -3Q-12 -13 0 -13Q12 -13 13 -3Z"/><path class="ic cm-f-green" d="M-14 0Q-10 4 -7 0T0 0T7 0T14 0"/><path class="ic cm-f-thatch" d="M-12 4H12V7H-12Z"/><path class="ic cm-f-lan" d="M-12 7H12Q12 12 7 12H-7Q-12 12 -12 7Z"/>',
      curry: '<path class="ic cm-f-paper" d="M-15 0H15Q12 12 4 12H-4Q-12 12 -15 0Z"/><path class="ic cm-f-gold" d="M-13 0Q-10 -8 0 -8T13 0Z"/><path class="ic" d="M-5 -12q-2 -2 0 -4M3 -12q-2 -2 0 -4"/>',
      nurse: '<path class="ic cm-f-paper" d="M-7 -5H7V10Q7 14 3 14H-3Q-7 14 -7 10Z"/><path class="ic cm-f-gold" d="M-8 -9H8V-5H-8Z"/><path class="ic cm-f-lan" d="M-4 -9Q-3 -13 -1 -15H1Q3 -13 4 -9Z"/><path class="ic" d="M-7 2H-2M-7 7H-2"/>',
      story: '<path class="ic cm-f-paper" d="M-15 -6H15V6H4L0 1L-4 6H-15Z"/><path class="ic cm-f-mark" d="M-12 -3H-4V3H-12Z"/><path class="ic cm-f-water" d="M4 -3H12V3H4Z"/>',
      star: '<path class="ic" d="M-15 12Q-9 -16 -2 -8T8 0T15 -10M-11 12V-2M-3 12V-8M6 12V0M14 12V-8"/><path class="ic cm-f-mark" d="M-9 -13L-2 -15L0 -9L-7 -7Z"/>',
      lloyd: '<circle class="ic cm-f-green" r="13"/><path class="ic" d="M0 0Q5 -4 2 -8T-8 -4T-4 8T9 4"/>',
      kai: '<path class="ic cm-f-mark" d="M-14 -3Q-13 -15 0 -15T14 -3Q10 -6 7 -3Q3 -6 0 -3Q-3 -6 -7 -3Q-10 -6 -14 -3Z"/><path class="ic" d="M-13 -3L-3 8M13 -3L3 8M0 -3V6"/><path class="ic cm-f-gold" d="M-4 7H4V13H-4Z"/>',
      fly: '<circle class="cm-ink" r="13"/><path class="ic cm-f-lan" d="M-11 -4H11V3Q0 6 -11 3Z"/><circle class="cm-ink" cx="-4" cy="0" r="1.6"/><circle class="cm-ink" cx="4" cy="0" r="1.6"/><path class="ic" d="M11 -8L17 -12M11 -7L17 -5"/>',
      jr: '<path class="ic cm-f-mark" d="M-15 6V0L-9 -2L-5 -9H6L10 -2L15 0V6Z"/><path class="ic cm-f-paper" d="M-5 -2L-3 -6H0V-2ZM3 -2V-6H5L7 -2Z"/><circle class="ic cm-f-paper" cx="-8" cy="7" r="3.5"/><circle class="ic cm-f-paper" cx="8" cy="7" r="3.5"/>',
      drive: '<path class="ic cm-f-water" d="M-15 7V-2H-11V-10H7L11 -2H15V7Z"/><path class="ic cm-f-paper" d="M-8 -2V-7H-3V-2ZM1 -2V-7H5L7 -2Z"/><circle class="ic cm-f-paper" cx="-8" cy="8" r="4"/><circle class="ic cm-f-paper" cx="8" cy="8" r="4"/>',
      coast: '<path class="ic cm-f-mark" d="M-15 1H15L10 9H-10Z"/><path class="ic cm-f-paper" d="M-6 1V-6H5L8 1Z"/><path class="ic" d="M-2 -6V-13L5 -10L-2 -8"/><path class="ic cm-w" d="M-16 13q4 -3 8 0t8 0t8 0t8 0"/>',
      rescue: '<path class="ic cm-f-mark" d="M-16 7V-4H4V-9H11L15 -2V7Z"/><path class="ic cm-f-paper" d="M7 -2V-6H10L12 -2Z"/><path class="ic" d="M-15 -8H1M-15 -11H1M-11 -11V-8M-6 -11V-8M-1 -11V-8"/><circle class="ic cm-f-paper" cx="-9" cy="8" r="3.5"/><circle class="ic cm-f-paper" cx="8" cy="8" r="3.5"/>',
      cinema: '<path class="ic cm-f-paper" d="M-13 -4H13V12H-13Z"/><path class="ic cm-f-gold" d="M-13 -4L-14 -9L12 -14L13 -9Z"/><path class="ic" d="M-7 -5L-4 -11M0 -6L3 -12M7 -7L9 -13M-2 1L5 4L-2 8Z"/>',
      sub: '<ellipse class="ic cm-f-gold" cx="-1" cy="3" rx="13" ry="8"/><path class="ic cm-f-gold" d="M-4 -5V-10H4V-5"/><path class="ic" d="M0 -10V-14H5M12 3L17 -2V8Z"/><circle class="ic cm-f-water" cx="-6" cy="3" r="2.6"/><circle class="ic cm-f-water" cx="2" cy="3" r="2.6"/>',
      lost: '<circle class="ic cm-f-paper" r="13"/><circle class="ic cm-f-mark" r="8"/><circle class="ic cm-f-paper" r="3.4"/><path class="ic" d="M0 0L13 -13M10 -14V-10H14"/>',
      cargo: '<path class="ic cm-f-gold" d="M-15 0Q-14 -5 -6 -5H6Q12 -5 14 0Q12 5 6 5H-9Z"/><path class="ic cm-f-mark" d="M-4 -9H8V-5H-4ZM-4 5H8V9H-4Z"/><path class="ic" d="M-15 0L-18 -6M16 -7V7"/>',
      beetle: '<ellipse class="ic cm-f-green" cy="3" rx="10" ry="11"/><path class="ic" d="M0 -5V14M-10 1L-15 -2M10 1L15 -2M-10 7L-15 10M10 7L15 10M-3 -12L-6 -16M3 -12L6 -16"/><circle class="cm-ink" cy="-9" r="4.5"/>',
      squid: '<path class="ic cm-f-mark" d="M-10 3Q-12 -14 0 -14T10 3Z"/><path class="ic" d="M-9 3Q-13 8 -9 12M-3 3Q-5 9 -2 13M3 3Q5 9 2 13M9 3Q13 8 9 12"/><circle class="cm-ink" cx="-4" cy="-4" r="1.7"/><circle class="cm-ink" cx="4" cy="-4" r="1.7"/>',
      party: '<path class="ic cm-f-mark" d="M0 -15L15 -5H-15Z"/><path class="ic cm-f-gold" d="M-13 10H13V14H-13Z"/><path class="ic" d="M-10 -5V10M10 -5V10M0 -5V10"/><path class="ic cm-f-paper" d="M-7 5Q-7 0 -2 1L2 -2L6 0L4 3L5 6H-6Z"/>',
      train: '<path class="ic cm-f-mark" d="M-13 6V-11H-3V-3H12V6Z"/><path class="ic cm-f-paper" d="M-10 -8H-6V-3H-10Z"/><path class="ic cm-f-gold" d="M5 -3V-10H10V-3"/><circle class="ic cm-f-water" cx="-8" cy="8" r="4"/><circle class="ic cm-f-water" cx="1" cy="9" r="3"/><circle class="ic cm-f-water" cx="9" cy="9" r="3"/>',
      live: '<path class="ic cm-f-gold" d="M-14 -11Q-7 -8 2 -11V0Q0 9 -6 10Q-13 8 -14 0Z"/><path class="ic cm-f-water" d="M2 -5Q8 -3 14 -6V4Q12 12 6 13Q1 12 -1 8"/><path class="ic" d="M-10 -4H-8M-4 -4H-2M-10 2Q-6 6 -2 2"/>',
      imagi: '<path class="ic cm-f-lan" d="M-12 -6H8V3Q8 11 1 11H-5Q-12 11 -12 3Z"/><path class="ic" d="M8 -3Q15 -4 14 1T8 5M-15 14H11M-5 -10q-2 -2 0 -5M1 -10q-2 -2 0 -5"/>',
      cat: '<path class="ic cm-f-gold" d="M-12 -3L-11 -14L-5 -9H5L11 -14L12 -3Q12 10 0 10T-12 -3Z"/><circle class="cm-ink" cx="-5" cy="-1" r="1.7"/><circle class="cm-ink" cx="5" cy="-1" r="1.7"/><path class="ic" d="M-3 4Q-1.500 6 0 4Q1.500 6 3 4M-16 2H-12M12 2H16"/>',
      appr: '<path class="ic cm-f-green" d="M-11 11Q-15 -2 -4 -5L-3 -12L3 -8Q13 -8 14 0Q10 3 3 2Q2 8 6 11Z"/><circle class="cm-ink" cx="4" cy="-4" r="1.6"/><path class="ic" d="M-6 11V6"/>',
      dragon: '<path class="ic cm-f-mark" d="M-4 2L-16 -11Q-6 -13 1 -4Z"/><path class="ic cm-f-green" d="M-15 11Q-8 12 -5 4Q-2 -3 5 -4L4 -12L9 -8Q16 -7 16 0L8 2Q7 12 -4 13Q-10 14 -15 11Z"/><circle class="cm-ink" cx="9" cy="-4" r="1.6"/>',
      flyer: '<path class="ic cm-f-mark" d="M0 -15Q11 -15 11 -5Q10 2 4 5H-4Q-10 2 -11 -5Q-11 -15 0 -15Z"/><path class="ic cm-f-gold" d="M-3 -15Q-6 -5 -2 5H2Q6 -5 3 -15"/><path class="ic cm-f-thatch" d="M-4 9H4V14H-4Z"/><path class="ic" d="M-4 5V9M4 5V9"/>',
      merlin: '<path class="ic cm-f-water" d="M-9 8L2 -16L9 8Z"/><path class="ic cm-f-water" d="M-15 8Q0 2 15 8Q0 15 -15 8Z"/><path class="cm-f-gold" d="M1 -6l1.500 3l3 .4l-2.300 2.200l.6 3.200l-2.800 -1.600l-2.800 1.600l.6 -3.200l-2.300 -2.200l3 -.4Z"/>',
      splash: '<path class="ic cm-f-water" d="M-5 -13Q4 -2 4 4A9 9 0 0 1 -14 4Q-14 -2 -5 -13Z"/><path class="ic cm-f-water" d="M9 -12Q14 -6 14 -3A5 5 0 0 1 4 -3Q4 -6 9 -12Z"/>',
      anchor: '<circle class="ic" cy="-11" r="3.500"/><path class="ic" d="M0 -7V13M-7 -3H7M-13 3Q-12 13 0 13T13 3M-16 6L-13 2L-9 6M9 6L13 2L16 6"/>'
    }, PM_AS = { tower: "tower", factory: "lego", airport: "plane", shop: "shop", aid: "pharmacy", nurse2: "nurse" };
    /* 園區小地圖：照散步地圖的畫法（.citymap）；點設施看中文名、誰能坐；選走法就沿著路照順序連起來，可以一站一站看。id 是打開時先選哪個設施 */
    function openMap(id) {
      var M = R.map, v = at, cur = id, dlg = document.createElement("dialog");
      function pin(k) { return M.pins[k] || M.places[k].pin; }
      function stops() {
        var l = [{ id: "gate", t: "" }];
        if (v >= 0) R.routes[v].steps.forEach(function (s) { (s.r || []).concat(s.at || []).forEach(function (k) { l.push({ id: k, t: s.t }); }); });
        return v < 0 ? [] : l;
      }
      function idx(l) { return l.map(function (s) { return s.id; }).indexOf(cur); }
      if (id && idx(stops()) < 0) v = -1;
      function rule(r) {
        if (r.age) return K.needAge.replace("{a}", r.age[0]).replace("{b}", r.age[1]);
        var low = r.w == null ? r.a : r.w;
        return [r.min ? K.minAge.replace("{n}", r.min) : "", low ? M.can.replace("{n}", low) : M.free, r.a ? (r.a > low ? M.solo.replace("{n}", r.a) : "") : K.tba].filter(Boolean).join("，");
      }
      function tx(c, x, y, t) { return '<text class="' + c + '" x="' + x + '" y="' + y + '">' + t + "</text>"; }
      var roads = M.paths.split(" ").map(function (e) { return e.split("-"); });
      function spot(k) { var q = M.nodes[k] || pin(k); return [q[0], q[1]]; }
      /* 兩站之間沿著園區的路走，回傳經過的點 */
      function walk(a, b) {
        var far = {}, via = {}, left = [a];
        far[a] = 0;
        while (left.length) {
          var k = left.shift();
          roads.forEach(function (e) {
            var o = e[0] === k ? e[1] : e[1] === k ? e[0] : "";
            if (!o) return;
            /* 路過別的設施算遠一點，走大路優先 */
            var x = spot(k), y = spot(o), d = far[k] + Math.hypot(x[0] - y[0], x[1] - y[1]) + (M.nodes[o] || o === b ? 0 : 40);
            if (!(o in far) || d < far[o]) { far[o] = d; via[o] = k; left.push(o); }
          });
        }
        for (var out = [b]; via[b] && b !== a; b = via[b]) out.unshift(via[b]);
        return out;
      }
      function line(c, l) {
        return '<path class="' + c + '" d="' + each(l.slice(1), function (s, i) { return "M" + walk(l[i].id, s.id).map(function (k) { return spot(k).join(" "); }).join("L"); }) + '"/>';
      }
      function ground() {
        var B = M.base;
        return each(["road", "plaza", "path", "green", "lawn", "build", "water"], function (k) { return '<path class="pm-g-' + k + '" d="' + B[k] + '"/>'; }) +
          '<path class="pm-g-track" d="' + B.track + '"/><path class="pm-g-lane" d="' + B.track + '"/><path class="pm-g-rail" d="' + B.rail + '"/><path class="pm-g-rail is-in" d="' + B.rail + '"/>' +
          each(B.trees, function (t) { return '<g transform="translate(' + t[0] + " " + t[1] + ')"><path class="ic cm-f-tree" d="M0 -13c6 0 8 8 1 11c-9 1 -10 -8 -1 -11Z"/><path class="ic" d="M0 -2v5"/></g>'; });
      }
      function svg(l) {
        function dot(k) {
          var q = pin(k), i = l.map(function (s) { return s.id; }).indexOf(k), r = P.rides[k], x = q[0], y = q[1];
          return '<g class="pm-p' + (r ? "" : " is-place") + (M.dash.indexOf(k) >= 0 ? " is-dash" : "") + (k === cur ? " is-on" : "") + (l.length && i < 0 ? " is-off" : "") + '" data-pm="' + k + '" role="button" tabindex="0" aria-label="' + attr((r || M.places[k]).n) + '">' +
            '<rect x="' + (x - 34) + '" y="' + (y - 28) + '" width="68" height="74"/><circle class="cm-dot' + (r ? "" : " cm-blob-green") + '" cx="' + x + '" cy="' + y + '" r="24"/><g transform="translate(' + x + " " + y + ') scale(1.05)">' + (PM_IC[k] || PM_IC[PM_AS[k]] || ICON[PM_AS[k]]) + "</g>" +
            tx("cm-n", x, y + 42, q[2]) + (i < 0 ? "" : '<circle class="cm-no" cx="' + (x + 20) + '" cy="' + (y - 20) + '" r="13"/>' + tx("cm-no-t", x + 20, y - 14.5, i || M.start)) + "</g>";
        }
        return '<svg class="pm-svg" viewBox="0 0 600 1010" role="group" aria-label="' + attr(M.title) + '">' + ground() +
          each(M.zones, function (z) { return tx("pm-zn is-" + z[0], z[2], z[3], z[1]); }) +
          each(M.wc, function (w) { return '<g class="pm-wc" transform="translate(' + w[0] + " " + w[1] + ')"><rect x="-14" y="-11" width="28" height="22" rx="6"/>' + tx("", 0, 5.5, "WC") + (w[2] ? tx("pm-k", 0, 26, M.keys[1][0]) : "") + "</g>"; }) +
          line("cm-route", l) + (idx(l) < 0 ? "" : line("cm-route is-next", l.slice(idx(l), idx(l) + 2))) +
          each(Object.keys(M.places).concat(Object.keys(M.pins)), dot) +
          '<g class="cm-north" transform="translate(40 60) rotate(90)"><path class="cm-ink" d="M0 -20L6 4L0 0L-6 4Z"/><path class="ic" d="M0 0L6 4L0 22L-6 4"/></g>' + tx("cm-s", 76, 65, "N") +
          '<path class="cm-bar" d="M24 984v7h114v-7"/>' + tx("cm-s", 81, 978, "50 m") + tx("cm-s", 524, 1000, "© OpenStreetMap") + "</svg>";
      }
      function info(l) {
        var r = P.rides[cur], o = r || M.places[cur], i = idx(l), no = r && M.pins[cur][4];
        if (!o) return "<p>" + M.tip + '</p><p class="mk-k">' + each(M.keys, function (k) { return "<span>" + k[0] + " " + k[1] + "</span>"; }) + '</p><p class="fine">' + M.note + ' <a class="inline-link" href="' + attr(M.href) + '" target="_blank" rel="noopener noreferrer">' + M.official + " ↗</a></p>";
        return (r ? '<p class="pm-h">' + tags(r) + "</p>" : "") + "<small>" + [r && r.z, o.ja, no && M.no.replace("{n}", no)].filter(Boolean).join("・") + "</small>" +
          "<p>" + (r ? rule(r) : o.d) + "</p>" + (r ? '<p class="pm-w">' + who(r, riders()) + (none.length ? '<span class="pk-w"><i>' + R.who.cm + "</i>" + none.map(function (f) { return f.kids; }).join("、") + "</span>" : "") + "</p>" : "") + (M.dash.indexOf(cur) >= 0 ? '<p class="fine">' + M.guess + "</p>" : "") +
          (i < 0 ? "" : '<div class="pm-go"><button type="button" data-pms="-1"' + (i ? "" : " disabled") + ">" + M.prev + "</button><span>" + (i ? M.stop.replace("{i}", i) : M.go).replace("{n}", l.length - 1) + (l[i].t ? "<br>" + l[i].t : "") + '</span><button type="button" data-pms="1"' + (i < l.length - 1 ? "" : " disabled") + ">" + M.next + "</button></div>");
      }
      function draw() {
        var l = stops();
        dlg.querySelector(".pl-city").innerHTML = each([{ t: M.all }].concat(R.routes), function (x, i) { return '<button type="button" data-pmv="' + (i - 1) + '" aria-pressed="' + (i - 1 === v) + '">' + x.t + "</button>"; });
        var box = dlg.querySelector(".pm-map"), me = box.querySelector(".cm-me");
        box.innerHTML = svg(l);
        if (me) box.firstChild.appendChild(me);
        if (fig._zoom) fig._zoom();
        dlg.querySelector(".pm-info").innerHTML = info(l);
        dlg.querySelector(".sm-h").textContent = cur ? pin(cur)[3] + " " + (P.rides[cur] || M.places[cur]).n : M.title;
        if (dlg._sheet) dlg._sheet();
      }
      dlg.className = "teampick shopmap maproom pm-dlg";
      dlg.innerHTML = '<div class="tp-in">' + mapTop() + '<div class="sm-tabs">' + mapTabs("@lego") + '</div><div class="sm-room"><div class="pl-city" role="group" aria-label="' + R.pick + '"></div>' +
        '<div class="sm-map"><figure class="citymap pm-fig" data-bb="' + M.bb.join(",") + '" data-aff="' + M.aff.join(",") + '"><div class="pm-map"></div><figcaption><span class="cm-me-st" hidden></span></figcaption></figure></div>' + mapFoot("", '<div class="sm-pl pm-info" aria-live="polite"></div>') + "</div></div>";
      var fig = dlg.querySelector(".pm-fig");
      function pick(k) { cur = k; draw(); fig._see(pin(k)[0], pin(k)[1]); dlg.querySelector('[data-pm="' + k + '"]').focus({ preventScroll: true }); }
      dlg.addEventListener("click", function (e) {
        var g = e.target.closest("[data-pm]"), w = e.target.closest("[data-pmv]"), s = e.target.closest("[data-pms]");
        if (mapKeys(e, dlg)) return;
        if (g) pick(g.getAttribute("data-pm"));
        else if (w) { v = +w.getAttribute("data-pmv"); cur = v < 0 ? "" : "gate"; draw(); if (cur) fig._see(pin(cur)[0], pin(cur)[1]); }
        else if (s) { var l = stops(); pick(l[idx(l) + +s.getAttribute("data-pms")].id); }
      });
      dlg.addEventListener("keydown", function (e) {
        var g = e.target.closest("[data-pm]");
        if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pick(g.getAttribute("data-pm")); }
      });
      dlg.addEventListener("close", function () { dlg.remove(); });
      if (!cur && v >= 0) cur = "gate";
      document.body.appendChild(dlg);
      draw();
      dlg.showModal();
      tabsIn(dlg);
      zoomMap(fig, 2.05);
      mapSheet(dlg);
      if (id) pick(id); else if (cur) fig._see(pin(cur)[0], pin(cur)[1], true);
      T.mapFollow(dlg, fig);
    }
    T.openMap["@lego"] = function () { openMap(""); };
    /* 水族館、磁浮鐵道館、鈴鹿的圖示：畫法跟 PM_IC 一樣，沒列的用 PM_IC、ICON 裡的 */
    var VM_IC = {
      dolphin: '<path class="ic cm-f-water" d="M-15 4Q-9 -9 4 -9Q3 -14 7 -15Q9 -11 9 -8Q14 -5 16 1Q10 2 6 1Q-2 2 -8 8L-9 13L-12 8L-17 8Z"/><circle class="cm-ink" cx="9" cy="-3" r="1.5"/>',
      orca: '<path class="ic cm-f-dark" d="M-15 5Q-9 -6 -1 -7Q0 -15 4 -16Q6 -10 7 -7Q15 -4 16 3Q8 8 -2 7Q-7 7 -10 12L-12 8L-17 8Z"/><path class="cm-f-white" d="M8 -3q4 -1 4 1q-3 2 -4 -1M15 4Q8 8 0 6Q8 3 15 4"/>',
      beluga: '<path class="ic cm-f-white" d="M-16 6Q-9 -3 -2 -6Q4 -13 11 -10Q16 -7 15 -1Q14 5 6 7Q-3 9 -9 7L-11 12L-13 8L-17 9Z"/><circle class="cm-ink" cx="10" cy="-4" r="1.6"/><path class="ic" d="M15 0Q12 2 9 1M2 7Q2 12 -2 12Q-3 9 -3 7"/>',
      whale: '<path class="ic cm-f-white" d="M-16 -3Q-6 -10 6 -8Q15 -7 16 -1L4 1Q-8 0 -16 -3Z"/><path class="ic" d="M-10 0Q-12 6 -9 9M-5 1Q-7 8 -4 11M0 1Q-1 8 2 11M5 1Q5 6 8 9M16 2L5 5"/><circle class="cm-ink" cx="8" cy="-4" r="1.6"/>',
      window: '<rect class="ic cm-f-water" x="-16" y="-12" width="32" height="17" rx="3"/><path class="ic cm-f-white" d="M-8 -3Q-3 -8 3 -5L7 -7L6 -3L7 0L3 -1Q-3 1 -8 -3Z"/><circle class="ic cm-f-lan" cx="-7" cy="10" r="4"/><circle class="ic cm-f-lan" cx="6" cy="10" r="4"/>',
      penguin: '<path class="ic cm-f-dark" d="M0 -16Q9 -16 9 -5Q12 2 9 12H-9Q-12 2 -9 -5Q-9 -16 0 -16Z"/><path class="cm-f-white" d="M0 -5Q6 -10 6 -3Q9 4 5 11H-5Q-9 4 -6 -3Q-6 -10 0 -5Z"/><circle class="cm-ink" cx="-3" cy="-6" r="1.4"/><circle class="cm-ink" cx="3" cy="-6" r="1.4"/><path class="ic cm-f-gold" d="M-2 -3H2L0 0ZM-7 13H-2M2 13H7"/>',
      turtle: '<path class="ic cm-f-green" d="M9 -3Q16 -8 17 -2Q16 2 10 3M-8 6L-14 12L-6 10M5 8L9 13L10 6M-11 0L-17 -1"/><path class="ic cm-f-thatch" d="M-12 4Q-10 -11 0 -11T11 4Q0 9 -12 4Z"/><path class="ic" d="M-4 -10L-5 5M4 -10L5 5M-11 -1H10"/><circle class="cm-ink" cx="13.5" cy="-3" r="1.3"/>',
      school: '<path class="ic cm-f-water" d="M-16 -6Q-11 -11 -5 -6L-1 -9V-3L-5 -6Q-11 -1 -16 -6ZM-2 2Q3 -3 9 2L13 -1V5L9 2Q3 7 -2 2ZM-14 9Q-9 4 -3 9L1 6V12L-3 9Q-9 14 -14 9ZM4 -10Q8 -14 13 -10L16 -12V-8L13 -10Q8 -6 4 -10Z"/>',
      deep: '<path class="ic cm-f-dark" d="M-13 2Q-9 -10 3 -9Q12 -7 12 2Q12 11 1 11Q-9 11 -13 2ZM12 2L17 -4V8Z"/><path class="ic" d="M-4 -9Q-8 -17 -14 -13"/><circle class="ic cm-f-gold" cx="-14" cy="-11" r="2.600"/><circle class="cm-f-white" cx="-4" cy="-2" r="2.600"/><path class="cm-f-white" d="M-12 4L-8 7L-6 4L-3 7L-1 4Z"/>',
      coral: '<path class="ic cm-f-mark" d="M-9 13Q-9 4 -14 1V-5M-9 6Q-4 3 -5 -7M6 13Q6 3 2 -1M6 8Q12 5 13 -3"/><path class="ic cm-f-gold" d="M-1 -10Q5 -15 11 -10L15 -13V-7L11 -10Q5 -5 -1 -10Z"/><path class="ic" d="M-15 14H15"/>',
      jelly: '<path class="ic cm-f-lilac" d="M-12 -1Q-12 -14 0 -14T12 -1Q9 2 6 -1Q3 2 0 -1Q-3 2 -6 -1Q-9 2 -12 -1Z"/><path class="ic" d="M-8 2Q-11 7 -8 13M-3 2Q0 7 -3 14M3 2Q0 7 3 14M8 2Q11 7 8 13"/>',
      star5: '<path class="ic cm-f-mark" d="M0 -15L4.500 -5L15 -4L7 3L9.500 13L0 8L-9.500 13L-7 3L-15 -4L-4.500 -5Z"/><circle class="cm-ink" cx="-3" cy="-1" r="1.400"/><circle class="cm-ink" cx="3" cy="-1" r="1.400"/><path class="ic" d="M-2 3Q0 5 2 3"/>',
      exit: '<path class="ic cm-f-paper" d="M-12 -14H4V14H-12Z"/><path class="ic cm-f-mark" d="M-3 -4H7V-10L17 0L7 10V4H-3Z"/>',
      n700: '<path class="ic cm-f-white" d="M-16 -8H-1Q12 -7 17 4Q17 8 12 8H-16Z"/><path class="ic" d="M-16 4H15"/><path class="ic cm-f-water" d="M-12 -4H-8V0H-12ZM-5 -4H-1V0H-5ZM3 -5Q8 -3 10 0H3Z"/>',
      s0: '<path class="ic cm-f-white" d="M-16 -9H2Q14 -8 16 2V8H-16Z"/><path class="cm-f-navy" d="M-16 -5H5Q10 -4 12 0H-16ZM-16 5H16V8H-16Z"/><circle class="ic cm-f-paper" cx="14" cy="2" r="2.400"/>',
      s100: '<path class="ic cm-f-white" d="M-16 -8H0L17 5V8H-16Z"/><path class="cm-f-navy" d="M-16 -4H1L7 0H-16ZM-16 4H16V6H-16Z"/>',
      yellow: '<path class="ic cm-f-gold" d="M-16 -8H-1Q12 -7 17 4Q17 8 12 8H-16Z"/><path class="cm-f-navy" d="M-16 3H15V5.500H-16Z"/><path class="ic cm-f-water" d="M-12 -4H-8V0H-12ZM-5 -4H-1V0H-5ZM3 -5Q8 -3 10 0H3Z"/>',
      maglev: '<path class="ic cm-f-white" d="M-16 -9H-6Q6 -8 17 5V8H-16Z"/><path class="cm-f-navy" d="M-16 -3H0Q5 -1 8 2H-16Z"/><path class="ic" d="M-16 13H16M-12 8V10M0 8V10M12 8V10"/>',
      steam: '<path class="ic cm-f-dark" d="M-16 -11H-6V-5H10Q14 -5 14 0V5H-16Z"/><path class="ic cm-f-dark" d="M5 -5V-12H10V-5"/><path class="ic" d="M8 -15q3 -2 6 0"/><circle class="ic cm-f-mark" cx="-10" cy="8" r="4.500"/><circle class="ic cm-f-mark" cx="0" cy="8" r="4.500"/><circle class="ic cm-f-mark" cx="10" cy="8" r="4.500"/><path class="cm-f-white" d="M-13 -8H-9V-4H-13Z"/>',
      oldcar: '<path class="ic cm-f-thatch" d="M-16 -8Q0 -14 16 -8V7H-16Z"/><path class="ic cm-f-paper" d="M-12 -5H-7V1H-12ZM-3 -5H3V1H-3ZM7 -5H12V1H7Z"/><circle class="ic cm-f-stone" cx="-9" cy="9" r="3.500"/><circle class="ic cm-f-stone" cx="9" cy="9" r="3.500"/><path class="ic" d="M-3 -11L3 -16"/>',
      ctrl: '<path class="ic cm-f-water" d="M-15 -14H15V0H-15Z"/><path class="ic" d="M-6 0L-2 -9H2L6 0M0 -8V-5M0 -3V0"/><path class="ic cm-f-stone" d="M-15 3H15V13H-15Z"/><circle class="ic cm-f-gold" cx="-7" cy="8" r="3"/><path class="ic" d="M6 10V4"/><circle class="ic cm-f-mark" cx="6" cy="4" r="2.400"/>',
      dio: '<path class="ic cm-f-green" d="M-16 10Q-8 -10 -1 2Q6 -8 16 10Z"/><path class="ic cm-f-mark" d="M-9 3H7V9H-9Z"/><path class="cm-f-white" d="M-6 5H-3V7H-6ZM0 5H3V7H0Z"/><path class="ic" d="M-16 12H16"/><circle class="ic cm-f-gold" cx="10" cy="-11" r="3"/>',
      gear: '<path class="ic cm-f-gold" d="M-3 -15H3L4 -10L9 -13L13 -9L10 -4L15 -3V3L10 4L13 9L9 13L4 10L3 15H-3L-4 10L-9 13L-13 9L-10 4L-15 3V-3L-10 -4L-13 -9L-9 -13L-4 -10Z"/><circle class="ic cm-f-paper" r="4.500"/>',
      kids: '<path class="ic cm-f-mark" d="M-14 1H0V13H-14Z"/><path class="ic cm-f-water" d="M1 1H14V13H1Z"/><path class="ic cm-f-gold" d="M0 -14L8 0H-8Z"/>',
      rest: '<path class="ic cm-f-thatch" d="M-15 -1H15V3H-15Z"/><path class="ic" d="M-10 3V13M10 3V13"/><path class="ic cm-f-mark" d="M-6 -12H4V-1H-6Z"/><path class="ic" d="M4 -9Q10 -9 9 -5T4 -3"/>',
      hist: '<path class="ic cm-f-paper" d="M-15 -9Q-7 -13 0 -8Q7 -13 15 -9V10Q7 6 0 11Q-7 6 -15 10Z"/><path class="ic" d="M0 -8V11M-11 -4Q-7 -6 -4 -4M-11 1Q-7 -1 -4 1M4 -4Q8 -6 11 -4M4 1Q8 -1 11 1"/>',
      bento: '<rect class="ic cm-f-dark" x="-15" y="-11" width="30" height="22" rx="3"/><path class="cm-f-white" d="M-12 -8H-1V8H-12Z"/><circle class="cm-f-mark" cx="-6.500" cy="0" r="2.600"/><path class="cm-f-gold" d="M2 -8H12V-1H2Z"/><path class="cm-f-green" d="M2 1H12V8H2Z"/>',
      bus: '<rect class="ic cm-f-mark" x="-15" y="-11" width="30" height="19" rx="4"/><path class="ic cm-f-paper" d="M-11 -7H-5V-1H-11ZM-2 -7H4V-1H-2ZM7 -7H12V-1H7Z"/><circle class="ic cm-f-stone" cx="-8" cy="9" r="4"/><circle class="ic cm-f-stone" cx="8" cy="9" r="4"/>',
      tram: '<rect class="ic cm-f-mark" x="-12" y="-9" width="24" height="18" rx="3"/><path class="ic cm-f-gold" d="M-14 -13H14V-9H-14Z"/><path class="ic cm-f-paper" d="M-8 -5H-2V1H-8ZM2 -5H8V1H2Z"/><circle class="ic cm-f-stone" cx="-6" cy="11" r="3"/><circle class="ic cm-f-stone" cx="6" cy="11" r="3"/>',
      police: '<path class="ic cm-f-white" d="M-16 6V0L-9 -2L-5 -9H6L10 -2L16 0V6Z"/><path class="cm-f-dark" d="M-16 1H16V6H-16Z"/><path class="ic cm-f-mark" d="M-3 -13H4V-9H-3Z"/><path class="ic cm-f-water" d="M-5 -2L-3 -6H0V-2ZM3 -2V-6H5L7 -2Z"/><circle class="ic cm-f-paper" cx="-8" cy="7" r="3.500"/><circle class="ic cm-f-paper" cx="8" cy="7" r="3.500"/>',
      digger: '<path class="ic cm-f-gold" d="M-14 5V-2H-10V-10H-1V-2H3V5Z"/><path class="ic" d="M1 -2L9 -14L14 -3"/><path class="ic cm-f-stone" d="M10 -4H17L15 4H11Z"/><rect class="ic cm-f-stone" x="-15" y="6" width="20" height="7" rx="3.500"/>',
      classic: '<path class="ic cm-f-mark" d="M-15 5Q-14 -2 -7 -2H4Q14 -2 15 5Z"/><path class="ic" d="M-7 -2V-11H5V-2"/><path class="ic cm-f-gold" d="M-9 -14H7V-10H-9Z"/><circle class="ic cm-f-paper" cx="-8" cy="7" r="4.500"/><circle class="ic cm-f-paper" cx="8" cy="7" r="4.500"/>',
      bee: '<path class="ic cm-f-white" d="M-4 -5Q-9 -16 -1 -14Q4 -12 1 -5ZM2 -5Q5 -14 10 -11Q13 -7 6 -4Z"/><ellipse class="ic cm-f-gold" cx="0" cy="3" rx="13" ry="9"/><path class="ic" d="M-5 -5V11M1 -6V12"/><circle class="cm-ink" cx="8" cy="1" r="1.600"/>',
      snail: '<path class="ic cm-f-lan" d="M-16 11H11Q15 6 14 -2L10 -2Q9 5 3 5H-13Z"/><circle class="ic cm-f-mark" cx="-3" cy="-1" r="10"/><path class="ic" d="M-3 -1Q0 -4 -3 -5T-8 0T-1 5M11 -2L9 -8M14 -2L16 -8"/>',
      wagon: '<path class="ic cm-f-lilac" d="M-13 -3Q-13 -14 0 -14T13 -3Z"/><path class="ic cm-f-paper" d="M-13 -3H13V5H-13Z"/><circle class="cm-f-mark" cx="-7" cy="1" r="2.400"/><circle class="cm-f-gold" cx="0" cy="1" r="2.400"/><circle class="cm-f-mark" cx="7" cy="1" r="2.400"/><circle class="ic cm-f-thatch" cx="-7" cy="9" r="4.500"/><circle class="ic cm-f-thatch" cx="7" cy="9" r="4.500"/>',
      berry: '<path class="ic cm-f-mark" d="M0 15Q-14 5 -12 -5Q-8 -11 0 -7Q8 -11 12 -5Q14 5 0 15Z"/><path class="ic cm-f-green" d="M0 -7L-8 -11L-2 -12L0 -16L2 -12L8 -11Z"/><path class="ic" d="M-6 0V1M0 0V1M6 0V1M-3 6V7M3 6V7"/>',
      jeep: '<path class="ic cm-f-green" d="M-15 6V-2H4L6 -2H15V6Z"/><path class="ic" d="M-13 -2V-12H5L8 -2M-4 -12V-2"/><circle class="ic cm-f-stone" cx="-8" cy="8" r="5"/><circle class="ic cm-f-stone" cx="8" cy="8" r="5"/>',
      eco: '<path class="ic cm-f-water" d="M-16 6Q-13 -7 2 -7Q13 -5 16 6Z"/><path class="ic cm-f-paper" d="M-6 -2Q-2 -5 3 -4L6 1H-7Z"/><path class="ic cm-f-gold" d="M1 -16L-4 -9H0L-2 -4L5 -11H1Z"/><circle class="ic cm-f-stone" cx="-8" cy="8" r="4"/><circle class="ic cm-f-stone" cx="8" cy="8" r="4"/>',
      kart: '<path class="ic cm-f-mark" d="M-15 6L-12 0H-2L0 3H9L16 6Z"/><circle class="ic cm-f-water" cx="-5" cy="-8" r="5"/><path class="ic" d="M-6 -3L-8 1M4 2L1 -4"/><circle class="ic cm-f-stone" cx="-9" cy="8" r="4.500"/><circle class="ic cm-f-stone" cx="9" cy="8" r="4.500"/>',
      moto: '<circle class="ic cm-f-stone" cx="-10" cy="6" r="6"/><circle class="ic cm-f-stone" cx="10" cy="6" r="6"/><path class="ic cm-f-mark" d="M-13 -5H-3Q1 -9 6 -6L8 -1L2 4H-5L-7 -1Z"/><path class="ic" d="M10 6L5 -11H10M-10 6L-5 2"/>',
      scooter: '<circle class="ic cm-f-stone" cx="-9" cy="8" r="4.500"/><circle class="ic cm-f-stone" cx="10" cy="8" r="4.500"/><path class="ic cm-f-lilac" d="M-14 5Q-14 -3 -6 -3H-2V4H6L8 -8H12L11 5H-4Z"/><path class="ic" d="M9 -8L6 -13H13M-12 -5H-3"/>',
      f1: '<path class="ic cm-f-mark" d="M-16 4V-3H-9L-7 0H-3L0 -4H5L7 0L17 3V5H-16Z"/><path class="ic" d="M-16 -7V-3M-19 -7H-11"/><circle class="cm-ink" cx="2" cy="-6" r="3"/><circle class="ic cm-f-stone" cx="-9" cy="6" r="5"/><circle class="ic cm-f-stone" cx="9" cy="6" r="5"/>',
      wheel: '<path class="ic" d="M0 -3L-8 14M0 -3L8 14M-11 14H11"/><circle class="ic" cx="0" cy="-3" r="11"/><path class="ic" d="M-11 -3H11M0 -14V8M-8 -11L8 5M8 -11L-8 5"/><g class="ic cm-f-mark"><circle cx="0" cy="-14" r="2.600"/><circle cx="0" cy="8" r="2.600"/><circle cx="-11" cy="-3" r="2.600"/><circle cx="11" cy="-3" r="2.600"/></g><g class="ic cm-f-gold"><circle cx="-8" cy="-11" r="2.600"/><circle cx="8" cy="-11" r="2.600"/><circle cx="-8" cy="5" r="2.600"/><circle cx="8" cy="5" r="2.600"/></g>',
      pancake: '<ellipse class="ic cm-f-paper" cy="9" rx="15" ry="4"/><path class="ic cm-f-thatch" d="M-11 6V2Q-11 0 -9 0H9Q11 0 11 2V6Q0 11 -11 6Z"/><path class="ic cm-f-lan" d="M-11 -1V-5Q0 -10 11 -5V-1Q0 4 -11 -1Z"/><path class="ic cm-f-gold" d="M-4 -10H4V-5H-4Z"/>',
      noodle: '<path class="ic cm-f-mark" d="M-15 -1H15Q13 12 5 12H-5Q-13 12 -15 -1Z"/><path class="ic cm-f-gold" d="M-12 -1Q-9 -7 -5 -3Q-1 -8 3 -3Q8 -7 12 -1Z"/><path class="ic" d="M2 -4L13 -15M6 -4L16 -12"/>'
    };
    /* 水族館、磁浮鐵道館、鈴鹿：資料在 trip-data.js 的 venueMaps，視窗跟樂高那張一樣。上面的按鈕：全部、建議順序，室內的切樓層，鈴鹿選年齡（玩不到的變淡） */
    function openVenue(id) {
      var M = T.venueMaps[id], W = T.venueUi, mode = "all", cur = "", dlg = document.createElement("dialog"), ages = {}, fig;
      /* 日文名對到 rides.groups：第幾組、中文名、條件 */
      if (M.rides) T.park[M.park].rides.groups.forEach(function (g, i) { g.list.forEach(function (r) { ages[r[1]] = { g: i + 1, t: g.t, s: g.s, r: r }; }); });
      function ride(k) { return M.rides && ages[M.rides[k]]; }
      function name(k) { var r = ride(k); return r ? r.r[0] : M.info[k][0]; }
      function tx(c, x, y, t) { return '<text class="' + c + '" x="' + x + '" y="' + y + '">' + t + "</text>"; }
      /* 這個年齡玩不玩得到：0、2、3 歲是累加的，看身高只列那一組 */
      function dim(k) {
        if (mode === "go") return M.order.indexOf(k) < 0;
        if (mode[0] !== "a" || mode === "all") return false;
        var n = +mode.slice(1), r = ride(k);
        return r ? (n === 4 ? r.g !== 4 : r.g > n) : true;
      }
      function svg() {
        var V = M.vb, at = M.order.indexOf(cur), go = mode === "go";
        function dot(k) {
          var q = M.pins[k], i = go ? M.order.indexOf(k) : -1, x = q[0], y = q[1], r = ride(k);
          return '<g class="pm-p' + (M.rides && !r ? " is-place" : "") + (M.guess && M.guess.indexOf(k) >= 0 ? " is-dash" : "") + (k === cur ? " is-on" : "") + (dim(k) ? " is-off" : "") + '" data-vp="' + k + '" role="button" tabindex="0" aria-label="' + attr(name(k)) + '">' +
            '<rect x="' + (x - 34) + '" y="' + (y - 28) + '" width="68" height="74"/><circle class="cm-dot' + (M.rides && !r ? " cm-blob-green" : "") + '" cx="' + x + '" cy="' + y + '" r="24"/><g transform="translate(' + x + " " + y + ') scale(1.05)">' + (VM_IC[q[3]] || PM_IC[q[3]] || ICON[q[3]]) + "</g>" +
            tx("cm-n", x, y + 42, q[2]) + (i < 0 ? "" : '<circle class="cm-no" cx="' + (x + 20) + '" cy="' + (y - 20) + '" r="13"/>' + tx("cm-no-t", x + 20, y - 14.5, i || R.map.start)) + "</g>";
        }
        return '<svg class="pm-svg vm-svg" viewBox="0 0 ' + V[0] + " " + V[1] + '" role="group" aria-label="' + attr(M.title) + '">' +
          each(M.art, function (a) { return '<path class="' + a[0] + '" d="' + a[1] + '"/>'; }) +
          each(M.fl, function (f) { return tx("vm-fl", f[1], f[2], f[0]); }) + each(M.zones, function (z) { return tx("pm-zn is-" + z[0], z[2], z[3], z[1]); }) +
          (go ? '<path class="cm-route" d="' + M.route.join("") + '"/>' + (at >= 0 && M.route[at] ? '<path class="cm-route is-next" d="' + M.route[at] + '"/>' : "") : "") +
          each(M.tags, function (t) { var w = t[2].length * (/[A-Z]/.test(t[2]) ? 11 : 15) + 10; return '<g class="pm-wc' + (t[3] ? " is-lift" : "") + '" transform="translate(' + t[0] + " " + t[1] + ')"><rect x="' + -w / 2 + '" y="-11" width="' + w + '" height="22" rx="6"/>' + tx("", 0, 5.5, t[2]) + "</g>"; }) +
          each(Object.keys(M.pins).filter(function (k) { return k !== cur; }).concat(cur ? [cur] : []), dot) +
          (M.north ? '<g class="cm-north" transform="translate(40 60) rotate(' + Math.round(Math.atan2(M.aff[2], -M.aff[5]) * 180 / Math.PI) + ')"><path class="cm-ink" d="M0 -20L6 4L0 0L-6 4Z"/><path class="ic" d="M0 0L6 4L0 22L-6 4"/></g>' + tx("cm-s", 76, 65, "N") : "") +
          (M.osm ? tx("cm-s", V[0] - 80, V[1] - 10, "© OpenStreetMap") : "") + "</svg>";
      }
      function info() {
        var r = cur && ride(cur), o = cur && M.info[cur], i = mode === "go" ? M.order.indexOf(cur) : -1;
        if (!cur) return "<p>" + M.tip + "</p>" + each(Object.keys(M.pins).filter(function (k) { return !dim(k); }), function (k) {
          var a = ride(k), t = M.info[k];
          return '<button type="button" class="sm-sp" data-vp="' + k + '"><b>' + name(k) + "</b><span>" + (a ? a.t + (a.r[2] ? "・" + a.r[2] : "") : t[2].replace(/<[^>]+>/g, "").split("。")[0]) + "</span></button>";
        }) + '<p class="fine">' + M.note + ' <a class="inline-link" href="' + attr(M.href) + '" target="_blank" rel="noopener noreferrer">' + M.official + " ↗</a></p>";
        return (r ? "<small>" + r.r[1] + "</small><p><b>" + r.t + "</b>" + [r.s, r.r[2]].filter(Boolean).map(function (t) { return "・" + t; }).join("") + "</p>" : (o[1] ? "<small>" + o[1] + "</small>" : "") + "<p>" + o[2] + "</p>") +
          (M.guess && M.guess.indexOf(cur) >= 0 ? '<p class="fine">' + W.guess + "</p>" : "") +
          (i < 0 ? "" : '<div class="pm-go"><button type="button" data-vs="-1"' + (i ? "" : " disabled") + ">" + R.map.prev + "</button><span>" + (i ? R.map.stop.replace("{i}", i) : R.map.go).replace("{n}", M.order.length - 1) + '</span><button type="button" data-vs="1"' + (i < M.order.length - 1 ? "" : " disabled") + ">" + R.map.next + "</button></div>");
      }
      function draw() {
        var box = dlg.querySelector(".pm-map"), me = box.querySelector(".cm-me");
        box.innerHTML = svg();
        if (me) box.firstChild.appendChild(me);
        if (fig._zoom) fig._zoom();
        [].forEach.call(dlg.querySelectorAll("[data-vm]"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-vm") === mode); });
        dlg.querySelector(".pm-info").innerHTML = info();
        dlg.querySelector(".sm-h").textContent = cur ? name(cur) : M.title;
        dlg.querySelector(".sm-pl").scrollTop = 0;
        if (dlg._sheet) dlg._sheet();
      }
      function pick(k) { cur = k; draw(); fig._see(M.pins[k][0], M.pins[k][1]); dlg.querySelector('[data-vp="' + k + '"]').focus({ preventScroll: true }); }
      dlg.className = "teampick shopmap maproom pm-dlg";
      dlg.innerHTML = '<div class="tp-in">' + mapTop() + '<div class="sm-tabs">' + mapTabs(id) + '</div><div class="sm-room"><div class="pl-city" role="group" aria-label="' + W.pick + '">' +
        each([["all", R.map.all], ["go", W.go]].concat(M.floors.map(function (f, i) { return ["f" + i, f[0]]; }), (M.ages || []).map(function (a) { return ["a" + a[1], a[0]]; })), function (b) { return '<button type="button" data-vm="' + b[0] + '">' + b[1] + "</button>"; }) + "</div>" +
        '<div class="sm-map"><figure class="citymap pm-fig" data-bb="' + M.bb.join(",") + '"' + (M.aff ? ' data-aff="' + M.aff.join(",") + '"' : "") + '><div class="pm-map"></div><figcaption><span class="cm-me-st" hidden></span></figcaption></figure></div>' + mapFoot("", '<div class="sm-pl pm-info" aria-live="polite"></div>') + "</div></div>";
      fig = dlg.querySelector(".pm-fig");
      dlg.addEventListener("click", function (e) {
        var p = e.target.closest("[data-vp]"), m = e.target.closest("[data-vm]"), s = e.target.closest("[data-vs]");
        if (mapKeys(e, dlg)) return;
        if (p) pick(p.getAttribute("data-vp"));
        else if (s) pick(M.order[M.order.indexOf(cur) + +s.getAttribute("data-vs")]);
        else if (m) {
          mode = m.getAttribute("data-vm"); cur = mode === "go" ? M.order[0] : ""; draw();
          if (cur) fig._see(M.pins[cur][0], M.pins[cur][1]);
          if (mode[0] === "f") { var f = M.floors[+mode.slice(1)]; fig._go(f[1], f[2], M.vb[0] * 1.06); }
        }
      });
      dlg.addEventListener("keydown", function (e) {
        var g = e.target.closest("g[data-vp]");
        if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pick(g.getAttribute("data-vp")); }
      });
      dlg.addEventListener("close", function () { dlg.remove(); });
      document.body.appendChild(dlg);
      draw();
      dlg.showModal();
      tabsIn(dlg);
      zoomMap(fig, 1.65);
      mapSheet(dlg);
      /* 看不到整張的，從入口看起 */
      fig._see(M.pins.gate[0], M.pins.gate[1], true);
      if (M.aff) T.mapFollow(dlg, fig);
      else { dlg.querySelector(".sm-me").hidden = true; dlg.querySelector(".sm-st").textContent = M.indoor; }
    }
    Object.keys(T.venueMaps).forEach(function (k) { T.openMap[k] = function () { openVenue(k); }; });
    document.addEventListener("click", function (e) {
      var b = e.target.closest("[data-vmgo]");
      if (b) openVenue(b.getAttribute("data-vmgo"));
    });
    document.addEventListener("click", function (e) {
      var b = e.target.closest("[data-pkm]");
      if (b) openMap(b.getAttribute("data-pkm"));
    });
    kidBox.innerHTML = (kids.length ? '<div class="pl-city" role="group" aria-label="' + K.title + '">' + each(kids, function (f, i) {
        return '<button type="button" data-kid="' + i + '">' + f.kids + "<small>" + f.cm + " " + K.cmU + (f.age ? "・" + f.age + " " + K.ageU : "") + "</small></button>";
      }) + "</div>" : "") +
      '<div class="pk-in"><label>' + K.cm + '<input type="number" inputmode="numeric" min="50" max="200" id="pk-cm" enterkeyhint="done" value="' + (cm || "") + '">' + K.cmU + "</label><label>" +
      K.age + '<input type="number" inputmode="numeric" min="0" max="18" id="pk-age" enterkeyhint="done" value="' + (age || "") + '">' + K.ageU + "</label></div>" +
      (none.length ? '<p class="fine pk-none">' + K.none.replace("{n}", none.map(function (f) { return f.kids; }).join("、")) + "</p>" : "") +
      '<p class="fine pk-ask">' + K.ask + '</p><div class="pk-groups">' + each(["no", "pair", "solo"], function (g) {
        return '<details class="pk-g is-' + g + '"' + (g === "no" ? " open" : "") + "><summary>" + K[g] + "<b></b></summary><ul></ul></details>";
      }) + '</div><p class="pk-free"><b>' + K.freeT + "</b>" + K.free.join("、") + "</p>";
    var inCm = document.getElementById("pk-cm"), inAge = document.getElementById("pk-age");
    kidBox.addEventListener("input", function () {
      cm = +inCm.value >= 50 ? +inCm.value : 0; age = +inAge.value || 0;
      try { localStorage.setItem(KEY, JSON.stringify({ cm: cm, age: age })); } catch (e) {}
      drawKid(); drawRoute();
    });
    kidBox.addEventListener("click", function (e) {
      var b = e.target.closest("[data-kid]"), f = b && kids[b.getAttribute("data-kid")];
      if (!f) return;
      cm = f.cm; age = f.age || 0; inCm.value = cm; inAge.value = age || "";
      try { localStorage.removeItem(KEY); } catch (x) {}
      drawKid(); drawRoute();
    });
    routeBox.addEventListener("click", function (e) {
      var b = e.target.closest("[data-rt]");
      if (b) { at = +b.getAttribute("data-rt"); drawRoute(); }
    });
    drawKid(); drawRoute();
  })();

  (function () {
    var box = document.getElementById("fx");
    if (!box) return;
    var KEY = "nagoya2027.fx", items = document.getElementById("fx-items"), rate = document.getElementById("fx-rate");
    var total = document.getElementById("fx-total"), out = document.getElementById("fx-twd"), taxOut = document.getElementById("fx-tax");
    var C = T.coupons.tax && T.coupons.tax.calc;
    var live = document.getElementById("fx-live"), F = T.coupons.fx, own = false;
    try { var saved = parseFloat(localStorage.getItem(KEY)); if (saved > 0) { rate.value = saved; own = true; } } catch (e) {}
    function showRate() {
      var l = FX.last();
      if (!own && l) rate.value = l.rate;
      live.innerHTML = !l ? (own ? "" : F.liveNone.replace("{r}", F.rate)) : own ? F.liveOwn + '<button type="button" class="fx-back">' + F.liveBack.replace("{d}", l.md).replace("{r}", l.rate) + "</button>" : F.live.replace("{d}", l.md);
    }
    function yen(n) { return Math.round(n).toLocaleString("en-US"); }
    function row(v) {
      var n = items.children.length + 1;
      var d = document.createElement("div");
      d.className = "fx-row";
      d.innerHTML = '<input type="number" inputmode="decimal" min="0" enterkeyhint="done" placeholder="第 ' + n + ' 件" aria-label="第 ' + n + ' 件的標價">' +
        '<button type="button" class="fx-ex" aria-pressed="false" aria-label="標價：點一下切換含稅或未稅">含稅</button><button type="button" class="fx-food" aria-pressed="false" aria-label="稅率：點一下切換一般商品或食品飲料">一般 10%</button><button type="button" class="fx-del" aria-label="刪掉這件">×</button>';
      if (v) d.querySelector("input").value = v;
      items.appendChild(d);
      return d;
    }
    function calc() {
      var sum = 0, net = 0, back = 0, r = parseFloat(rate.value), any = false;
      [].forEach.call(items.children, function (d) {
        var p = parseFloat(d.querySelector("input").value), t = d.querySelector(".fx-food").getAttribute("aria-pressed") === "true" ? 8 : 10;
        if (!(p > 0)) return;
        any = true;
        if (d.querySelector(".fx-ex").getAttribute("aria-pressed") === "true") p = p * (100 + t) / 100;   /* 未稅標價：結帳照付含稅 */
        sum += p; net += p * 100 / (100 + t); back += p * t / (100 + t);
      });
      total.textContent = yen(sum);
      out.textContent = sum > 0 && r > 0 ? "NT$ " + yen(sum * r) : "—";
      if (!taxOut) return;
      if (!any) { taxOut.textContent = C.hint; taxOut.className = "v"; return; }
      if (net < 5000) { taxOut.textContent = C.short.replace("{u}", yen(net)).replace("{n}", yen(Math.ceil((5000 - net) * 1.1))); taxOut.className = "v is-short"; return; }
      var got = back * (1 - C.fee / 100);   /* 預估實拿：稅扣掉手續費（稅額的 %，跟記帳預設一樣） */
      taxOut.innerHTML = C.ok.replace("{u}", yen(net)).replace("{r}", yen(back)).replace("{f}", C.fee).replace("{b}", yen(got)).replace("{t}", r > 0 ? yen(got * r) : "—") + '<span class="sub">' + C.cash + "</span>";
      taxOut.className = "v is-ok";
    }
    /* 刪掉一格後重新編號，至少留一格 */
    function renumber() {
      if (!items.children.length) row();
      [].forEach.call(items.children, function (d, i) {
        var inp = d.querySelector("input");
        inp.placeholder = "第 " + (i + 1) + " 件";
        inp.setAttribute("aria-label", "第 " + (i + 1) + " 件的標價");
      });
    }
    row();
    items.addEventListener("input", calc);
    box.addEventListener("click", function (e) {
      var t = e.target;
      if (t.closest(".fx-add")) { row().querySelector("input").focus(); return; }
      var del = t.closest(".fx-del");
      if (del) { del.parentNode.remove(); renumber(); calc(); return; }
      var ex = t.closest(".fx-ex");
      if (ex) {
        var isEx = ex.getAttribute("aria-pressed") !== "true";
        ex.setAttribute("aria-pressed", isEx);
        ex.textContent = isEx ? "未稅" : "含稅";
        calc();
        return;
      }
      var food = t.closest(".fx-food");
      if (food) {
        var isFood = food.getAttribute("aria-pressed") !== "true";
        food.setAttribute("aria-pressed", isFood);
        food.textContent = isFood ? "食品 8%" : "一般 10%";
        calc();
        return;
      }
      /* 快捷金額：填進最後一格；最後一格已經有數字就另外加一格 */
      var q = t.closest("[data-jpy]");
      if (q) {
        var last = items.lastElementChild, inp = last.querySelector("input");
        if (inp.value) inp = row().querySelector("input");
        inp.value = q.getAttribute("data-jpy");
        calc();
      }
    });
    rate.addEventListener("input", function () {
      if (parseFloat(rate.value) > 0) { own = true; try { localStorage.setItem(KEY, rate.value); } catch (e) {} showRate(); }
      calc();
    });
    live.addEventListener("click", function (e) {
      if (!e.target.closest(".fx-back")) return;
      own = false;
      try { localStorage.removeItem(KEY); } catch (x) {}
      showRate(); calc();
    });
    showRate();
    calc();
    FX.need("", function () { showRate(); calc(); });
  })();

  /* ---------- 示意地圖上的「我在哪」 ----------
     按地圖下面的「📍 我在哪」：問一次手機位置，換算成圖上的點，畫一個會閃的紅點寫「你在這」；
     不在這張圖的範圍就寫離圖中心大約多遠。手機之前已經允許過定位的，地圖捲進畫面時自動標（一分鐘最多一次；不在範圍就不寫字，按了才寫）。
     位置只在這支手機上算，不會送出去。測試可以用網址 at=緯度,經度 */
  (function () {
    var M = T.mapMe, testAt = (new URLSearchParams(location.search).get("at") || "").match(/^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/);
    function where(ok, bad) {
      if (testAt) { ok(+testAt[1], +testAt[2]); return; }
      if (!navigator.geolocation) { bad(); return; }
      navigator.geolocation.getCurrentPosition(function (p) { ok(p.coords.latitude, p.coords.longitude); }, bad, { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 });
    }
    function far(m) { return m < 1000 ? Math.round(m / 10) * 10 + " 公尺" : (m / 1000).toFixed(m < 10000 ? 1 : 0) + " 公里"; }
    function mark(fig, lat, lon) {
      var b = fig.getAttribute("data-bb").split(",").map(Number), svg = fig.querySelector("svg"), st = fig.querySelector(".cm-me-st"), old = svg.querySelector(".cm-me");
      var s = b[0], w = b[1], n = b[2], e = b[3], cos = Math.cos((s + n) / 2 * Math.PI / 180), af = fig.getAttribute("data-aff"), wh, x, y, x0 = 0, y0 = 0;
      if (af) {
        /* 不是正北朝上的圖（市場、樂園、鈴鹿）：x = (緯度差)×a2 + (經度差)×a3 + a4，y 同理用 a5–a7 */
        var a = af.split(",").map(Number), v = svg.viewBox.baseVal;
        x = (lat - a[0]) * a[2] + (lon - a[1]) * a[3] + a[4]; y = (lat - a[0]) * a[5] + (lon - a[1]) * a[6] + a[7];
        if (fig._full) v = { x: fig._full.x, y: fig._full.y, width: fig._full.w, height: fig._full.h };
        wh = [v.width, v.height]; x0 = v.x; y0 = v.y;
      } else {
        wh = fig.getAttribute("data-wh").split(",").map(Number);
        var K = wh[0] / ((e - w) * cos);
        x = (lon - w) * cos * K; y = (n - lat) * K;
      }
      if (old) old.remove();
      st.hidden = false;
      if (x < x0 || x > x0 + wh[0] || y < y0 || y > y0 + wh[1]) {
        var cl = (s + n) / 2, co = (w + e) / 2, dx = (lon - co) * 111320 * cos, dy = (lat - cl) * 111320;
        st.textContent = M.out.replace("{d}", far(Math.sqrt(dx * dx + dy * dy)));
        return;
      }
      st.textContent = "";
      st.hidden = true;
      var g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.setAttribute("class", "cm-me");
      g.setAttribute("transform", "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ")" + (af ? " scale(" + (wh[0] / 600 * (fig._k || 1)).toFixed(2) + ")" : ""));
      g.innerHTML = '<circle class="cm-me-pulse" r="16"/><circle class="cm-me-dot" r="11"/><text class="cm-me-t" y="-22" text-anchor="middle">' + M.here + "</text>";
      svg.appendChild(g);
    }
    function locate(fig) {
      var st = fig.querySelector(".cm-me-st");
      st.hidden = false; st.textContent = M.busy;
      /* 「找位置中」至少留 0.6 秒：手機有現成的位置時一下就好，結果又跟上次一樣，看起來會像沒反應 */
      var t0 = Date.now();
      function then(fn) { setTimeout(fn, Math.max(0, 600 - (Date.now() - t0))); }
      where(function (lat, lon) {
        fig._at = Date.now();
        then(function () {
          mark(fig, lat, lon);
          var me = fig.querySelector(".cm-me"), r = me && me.getBoundingClientRect();
          if (!me) return;
          st.hidden = false; st.textContent = M.found;
          if (r.top < 160 || r.bottom > innerHeight - 20) me.scrollIntoView({ block: "center", behavior: "smooth" });
        });
      }, function (x) { then(function () { st.textContent = x && x.code === 1 ? M.denied : M.noLoc; }); });
    }
    document.addEventListener("click", function (e) {
      var b = e.target.closest(".cm-locate");
      if (b) { e.preventDefault(); locate(b.closest(".citymap")); }
    });
    /* 已經允許過定位：地圖捲進畫面就自動標 */
    function auto() {
      if (!("IntersectionObserver" in window)) return;
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (en) { var f = en.target; if (en.isIntersecting && !(Date.now() - (f._at || 0) < 60000)) { f._at = Date.now(); where(function (lat, lon) { mark(f, lat, lon); if (!f.querySelector(".cm-me")) f.querySelector(".cm-me-st").hidden = true; }, function () {}); } });
      }, { threshold: 0.3 });
      [].forEach.call(document.querySelectorAll(".citymap[data-bb]"), function (f) { io.observe(f); });
    }
    if (testAt) auto();
    else if (navigator.permissions && navigator.permissions.query) navigator.permissions.query({ name: "geolocation" }).then(function (r) { if (r.state === "granted") auto(); }, function () {});
    /* 市場、樂園：打開就抓位置、紅點跟著走，關掉就停（跟街上的一樣） */
    function followIn(dlg, fig) {
      var id = null, st = dlg.querySelector(".sm-st"), out = fig.querySelector(".cm-me-st");
      function at(lat, lon) { if (!dlg.open) return; mark(fig, lat, lon); st.textContent = out.hidden ? "" : out.textContent; fig._me(); }
      function bad() { st.textContent = M.noLoc; }
      st.textContent = T.shopMap.locating;
      if (testAt || !navigator.geolocation) { where(at, bad); return; }
      id = navigator.geolocation.watchPosition(function (p) { at(p.coords.latitude, p.coords.longitude); }, bad, { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 });
      dlg.addEventListener("close", function () { navigator.geolocation.clearWatch(id); });
    }
    T.mapMark = mark; T.mapWhere = where; T.mapTestAt = testAt; T.mapFollow = followIn;
  })();

  /* ---------- 逛街地圖 ----------
     按「🗺 逛街地圖」：抓位置，自動打開你所在的那一張示意地圖（行程每天的地圖、交通頁的城市圖，有好幾張都包含你時選範圍最小、最詳細的），
     紅點跟著你走（watchPosition，關掉就停）；走出這張圖、進到另一張的範圍就自動換圖。
     待購清單裡有東西、地點表裡有座標的店，在圖上標「🛍 店名 要買 N 樣」（我們家要買、還沒買的；沒有就寫全部幾樣），點了跳到那家店的待購清單。
     附近沒有示意地圖就說一聲，給一顆「附近有什麼」 */
  (function () {
    var S = T.shopMap, dlg = null, watch = null, cur = null;
    function maps() { return (T.itinerary.walkMaps || []).concat(T.transport.cityMaps || []).filter(function (m) { return m && m.bbox; }); }
    /* 市場、樂園、各館有自己的跳窗，人在裡面就改開那張 */
    var ROOMS = [{ id: "@market", bbox: T.market.bb }, { id: "@lego", bbox: T.park.route.map.bb }].concat(Object.keys(T.venueMaps).map(function (k) { return { id: k, bbox: T.venueMaps[k].bb }; }));
    function inside(m, lat, lon) { return lat >= m.bbox[0] && lat <= m.bbox[2] && lon >= m.bbox[1] && lon <= m.bbox[3]; }
    function pick(lat, lon) {
      return maps().concat(ROOMS).filter(function (m) { return inside(m, lat, lon); })
        .sort(function (a, b) { return (a.bbox[2] - a.bbox[0]) * (a.bbox[3] - a.bbox[1]) - (b.bbox[2] - b.bbox[0]) * (b.bbox[3] - b.bbox[1]); })[0] || null;
    }
    /* 店家標籤：店家總表勾了「逛街地圖」的店都標（沒有總表時退回待購清單裡有東西的店）。
       位置先用地點表的分店；這張圖範圍內沒有分店、又勾了「自動找分店」的，一家一家問 OpenStreetMap（一秒一次，同一張圖查過就記住）。
       有要買的寫「要買 N 樣」（我們家要買、還沒買的標紅），沒有要買的只寫店名 */
    var osm = {};
    function shops(fig, m) {
      var L = T.shopList ? T.shopList() : null, all = {}, mine = {};
      if (L) L.items.forEach(function (x) {
        var my = x.want.indexOf(L.me) >= 0 && !L.isBought(x);
        (x.shop || []).forEach(function (s) { all[s] = (all[s] || 0) + 1; if (my) mine[s] = (mine[s] || 0) + 1; });
      });
      var list = T.stores && T.stores.length ? T.stores.filter(function (s) { return s.map; }) : Object.keys(all).map(function (n) { return { name: n, map: true }; });
      var b = fig.getAttribute("data-bb").split(",").map(Number), wh = fig.getAttribute("data-wh").split(",").map(Number);
      var cos = Math.cos((b[0] + b[2]) / 2 * Math.PI / 180), K = wh[0] / ((b[3] - b[1]) * cos), svg = fig.querySelector("svg");
      var g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      svg.appendChild(g);
      function put(name, q, lat, lon, auto) {
        var x = (lon - b[1]) * cos * K, y = (b[2] - lat) * K;
        if (x < 0 || x > wh[0] || y < 0 || y > wh[1]) return false;
        var t = "🛍️ " + name + (mine[name] ? " " + S.buy.replace("{n}", mine[name]) : all[name] ? " " + S.all.replace("{n}", all[name]) : "");
        g.insertAdjacentHTML("beforeend", '<g class="cm-shop' + (mine[name] ? " is-mine" : "") + (auto ? " is-auto" : "") + '" data-shop="' + attr(name) + '" data-mine="' + (mine[name] ? 1 : "") + '" data-q="' + attr(q) + '" data-xy="' + x.toFixed(1) + " " + y.toFixed(1) + '" transform="translate(' + x.toFixed(1) + " " + y.toFixed(1) + ')">' +
          '<circle r="9"/><text y="34" text-anchor="middle">' + attr(t) + "</text></g>");
        return true;
      }
      var todo = [];
      list.forEach(function (st) {
        var hit = false;
        (T.transport.places.list || []).forEach(function (p) { if (p.shop === st.name && p.ll && put(st.name, p.q || p.name.replace(/<[^>]+>/g, ""), p.ll[0], p.ll[1], false)) hit = true; });
        if (!hit && st.auto) todo.push(st);
      });
      if (!todo.length) return;
      var st0 = dlg.querySelector(".sm-st"), i = 0;
      (function next() {
        if (cur !== m || !dlg.open) return;
        if (i >= todo.length) { st0.textContent = ""; return; }
        var s = todo[i++], key = m.id + "|" + s.name;
        st0.textContent = S.finding.replace("{i}", i).replace("{n}", todo.length);
        var done = function (hits) { osm[key] = hits; hits.forEach(function (h) { put(s.name, h[0] + "," + h[1], h[0], h[1], true); }); fig._zoom(); };
        if (osm[key]) { done(osm[key]); next(); return; }
        /* 先用日文名找；找不到、而且日文名跟店名不一樣（例如 ジーユー／GU），隔一秒再用店名找一次 */
        var ask = function (q) {
          return fetch("https://nominatim.openstreetmap.org/search?format=json&countrycodes=jp&accept-language=ja&bounded=1&limit=6&viewbox=" + [b[1], b[2], b[3], b[0]].join(",") + "&q=" + encodeURIComponent(q))
            .then(function (r) { return r.ok ? r.json() : []; }, function () { return []; });
        };
        var got = function (j) {
          var hits = [];
          (j || []).forEach(function (h) { var a = +h.lat, o = +h.lon; if (!hits.some(function (p) { return Math.abs(p[0] - a) < 0.0004 && Math.abs(p[1] - o) < 0.0005; })) hits.push([a, o]); });
          return hits.slice(0, 5);
        };
        ask(s.ja || s.name).then(function (j) {
          var hits = got(j);
          if (hits.length || !s.ja || s.ja === s.name) { done(hits); setTimeout(next, 1100); return; }
          setTimeout(function () { ask(s.name).then(function (j2) { done(got(j2)); setTimeout(next, 1100); }); }, 1100);
        });
      })();
    }
    /* 地圖下面的當天行程：從今天卡或行程頁打開某天的圖（pinned），列那一天；跟著位置自動換圖時列今天
       （金澤抵達那張圖的範圍也包住金澤市區，3/16 在市區時不能列成 3/14）。都沒有就收掉 */
    function plan(m) {
      var days = T.itinerary.days, mapDay = days.filter(function (d) { return d.map === m.id; })[0],
        today = T.today && days.filter(function (d) { return d.date === T.today.date; })[0],
        d = pinned ? mapDay || today : today || mapDay, box = dlg.querySelector(".sm-plan"),
        html = d && !m.filters ? dayPlan(d, !!today && d === today) : "";
      box.classList.remove("is-empty");
      /* 沒有對到哪一天的圖（整個市區、住處附近）列圖上的地點，跟著分類按鈕變；點了移過去 */
      if (!html) {
        var on = [].filter.call(dlg.querySelectorAll(".cm-marks > a"), function (a) { return getComputedStyle(a).display !== "none"; });
        box.querySelector(".sm-h").textContent = S.spots.replace("{n}", on.length);
        box.querySelector(".sm-pl").innerHTML = each(on, function (a) {
          /* 超出範圍、畫成箭頭的地點沒有圓點，用字的位置 */
          var c = a.querySelector(".cm-dot"), t = a.querySelectorAll("text"), x = c ? "cx" : "x", y = c ? "cy" : "y";
          c = c || t[0];
          return '<button type="button" class="sm-sp" data-see="' + c.getAttribute(x) + " " + c.getAttribute(y) + '"><b>' + attr(t[0].textContent) + "</b><span>" + attr(t[1] && !t[1].matches(".cm-no-t") ? t[1].textContent : "") + "</span></button>";
        });
        return;
      }
      box.querySelector(".sm-h").textContent = S.plan + "・" + (d === today ? T.itinerary.todayCard.today + " " : "") + d.date + "（" + d.wd + "）" + d.title;
      box.querySelector(".sm-pl").innerHTML = html;
    }
    function tabs(id) { dlg.querySelector(".sm-tabs").innerHTML = mapTabs(id); tabsIn(dlg); }
    function show(m) {
      cur = m;
      tabs(m.id);
      /* 分類按鈕換個 name，免得跟頁面上同一張圖的按鈕變成同一組 */
      dlg.querySelector(".sm-map").innerHTML = cityMap(m).replace(/name="cmf-/g, 'name="smf-');
      var fig = dlg.querySelector(".citymap");
      plan(m);
      zoomMap(fig, 2.05);
      shops(fig, m);
      /* 看不到整張的，從住處那一帶看起 */
      var stay = fig.querySelector(".cm-blob-stay");
      if (stay) fig._see(+stay.getAttribute("cx"), +stay.getAttribute("cy"), true);
      if (dlg._sheet) dlg._sheet(); else mapSheet(dlg);
      fig._zoom();
      return fig;
    }
    var pinned = false;   /* 從今天卡打開時固定在那天的圖，不跟著位置換圖 */
    function update(lat, lon) {
      var st = dlg.querySelector(".sm-st");
      if (!dlg.open) return;
      if (pinned && cur) {
        var fig = dlg.querySelector(".citymap");
        T.mapMark(fig, lat, lon);
        var out = fig.querySelector(".cm-me-st");
        st.textContent = out && !out.hidden ? out.textContent : "";
        fig._me();
        return;
      }
      if (!cur || !inside(cur, lat, lon)) {
        var m = pick(lat, lon);
        if (!m && !cur) m = usual();
        if (!m && !cur) { st.textContent = S.none; return; }
        if (m && m.id[0] === "@") { dlg.close(); T.openMap[m.id](); return; }
        if (m) show(m);
      }
      st.textContent = inside(cur, lat, lon) ? "" : S.none;
      T.mapMark(dlg.querySelector(".citymap"), lat, lon);
      dlg.querySelector(".citymap")._me();
    }
    function stop() { if (watch !== null && navigator.geolocation) navigator.geolocation.clearWatch(watch); watch = null; }
    /* 點地圖上的地點：先出一張介紹卡（小註、地點表的類型和備註、這張圖行程裡寫的那一步），
       下面是走路導航（Google 地圖），商店再多一顆看這家店的購物清單（地圖上的店名跟待購清單的店家對得上才有） */
    var sheet = null;
    function shopOf(name) {
      var L = T.shopList ? T.shopList() : null, n = function (x) { return String(x).replace(/訶/g, "軻").replace(/\s/g, "").toLowerCase(); }, k = n(name), out = null;
      if (!L) return null;
      L.items.forEach(function (x) { (x.shop || []).forEach(function (s) { var t = n(s); if (!out && t && (k.indexOf(t) >= 0 || t.indexOf(k) >= 0)) out = s; }); });
      return out;
    }
    function ask(name, q, shop, sub, isShop) {
      shop = shop || (isShop ? shopOf(name) : null);
      var nn = function (x) { return String(x).replace(/<[^>]+>/g, "").replace(/訶/g, "軻").replace(/\s/g, "").toLowerCase(); }, key = nn(name);
      var pl = (T.transport.places.list || []).filter(function (p) { var t = nn(p.name); return t && (t === key || t.indexOf(key) >= 0 || key.indexOf(t) >= 0); })[0];
      var step = ((cur && cur.steps) || []).filter(function (st) { return st.n === name; }).map(function (st) { return st.text; })[0];
      var info = (sub ? '<p class="sm-sub">' + attr(sub) + "</p>" : "") + (pl && pl.type ? '<p class="fine">' + attr(pl.type) + (pl.city ? "・" + attr(pl.city) : "") + "</p>" : "") +
        (step ? '<p class="sm-note">' + step + "</p>" : "") +
        (pl && pl.note && [sub, step].map(nn).indexOf(nn(pl.note)) < 0 ? '<p class="sm-note">' + pl.note + "</p>" : "");   /* 備註跟小註、說明一樣就不重複 */
      var L = T.shopList ? T.shopList() : null, cnt = 0, mineN = 0;
      if (L && shop) L.items.forEach(function (x) { if ((x.shop || []).indexOf(shop) >= 0) { cnt++; if (x.want.indexOf(L.me) >= 0 && !L.isBought(x)) mineN++; } });
      if (!sheet) {
        sheet = document.createElement("dialog");
        sheet.className = "teampick smsheet";
        document.body.appendChild(sheet);
        sheet.addEventListener("click", function (e) {
          var go = e.target.closest("[data-go]");
          if (go && go.getAttribute("data-go") === "list") { sheet.close(); dlg.close(); location.hash = "#shop"; if (T.shopPick) T.shopPick(sheet._shop, sheet._mine); return; }
          if (go || e.target === sheet || e.target.closest(".sn-x")) sheet.close();
        });
      }
      sheet._shop = shop; sheet._mine = mineN > 0;
      var nav = "https://www.google.com/maps/dir/?api=1&travelmode=walking&destination=" + encodeURIComponent(q || name);
      sheet.innerHTML = '<div class="tp-in"><div class="tp-list"><h2>' + attr(name) + "</h2>" + info + '<div class="sn-list tp-list">' +
        '<a class="tp-b sn-b" data-go="nav" href="' + attr(nav) + '" target="_blank" rel="noopener"><span class="nm">' + S.nav.replace("🗺", MAPIC) + '</span></a>' +
        (shop && cnt ? '<button type="button" class="tp-b sn-b" data-go="list"><span class="nm">' + S.list.replace("🛍️", BAGIC) + '</span><span class="ct">' + (mineN ? S.buy.replace("{n}", mineN) : S.all.replace("{n}", cnt)) + "</span></button>"
          : isShop ? '<p class="fine">' + S.noList + "</p>" : "") +
        '</div><button type="button" class="tp-all sn-x">' + S.cancel + "</button></div></div>";
      if (sheet.showModal) sheet.showModal(); else sheet.setAttribute("open", "");
    }
    /* 不在任何一張圖的範圍、或抓不到位置：開今天的圖，今天沒有就開第一張，不要留空白 */
    function usual() {
      var day = T.today && T.itinerary.days.filter(function (d) { return d.date === T.today.date; })[0], l = maps();
      return l.filter(function (m) { return day && m.id === day.map; })[0] || l.filter(function (m) { return m.id === T.shopMap.tabs[0][0]; })[0] || l[0];
    }
    function open(mapId) {
      if (!dlg) {
        dlg = document.createElement("dialog");
        dlg.className = "teampick shopmap";
        dlg.innerHTML = '<div class="tp-in">' + mapTop() + '<div class="sm-tabs"></div><div class="sm-room"><div class="sm-map"></div>' + mapFoot("", '<div class="sm-pl"></div>') + "</div></div>";
        document.body.appendChild(dlg);
        dlg.addEventListener("close", stop);
        dlg.addEventListener("change", function () { if (cur) { plan(cur); dlg._sheet(); } });
        dlg.addEventListener("click", function (e) {
          var sh = e.target.closest(".cm-shop"), pt = !sh && e.target.closest(".cm-marks a[data-n]");
          if (sh || pt) { e.preventDefault(); ask(sh ? sh.getAttribute("data-shop") : pt.getAttribute("data-n"), (sh || pt).getAttribute("data-q"), sh ? sh.getAttribute("data-shop") : null, pt ? pt.getAttribute("data-sub") : "", !!sh || (pt && pt.getAttribute("data-icon") === "shop")); return; }
          var sp = e.target.closest("[data-see]"), xy = sp && sp.getAttribute("data-see").split(" ");
          if (sp) { dlg.querySelector(".citymap")._go(+xy[0], +xy[1]); return; }
          mapKeys(e, dlg);
        });
      }
      stop();
      cur = null;
      tabs("");
      dlg.querySelector(".sm-map").innerHTML = "";
      dlg.querySelector(".sm-plan").classList.add("is-empty");
      dlg.querySelector(".sm-st").textContent = S.locating;
      if (!dlg.open) dlg.showModal();
      /* 出發前人在台灣，沒有一張對得上，直接開第一張，不要留空白 */
      if (!mapId && beforeTrip()) mapId = T.shopMap.tabs.map(function (t) { return t[0]; }).filter(drawn)[0];
      var fixed = mapId ? drawn(mapId) : null;
      pinned = !!fixed;
      if (fixed) show(fixed);
      var bad = function () { var m = !cur && usual(); if (m) show(m); dlg.querySelector(".sm-st").textContent = T.mapMe.noLoc; };
      if (T.mapTestAt || !navigator.geolocation) { T.mapWhere(update, bad); return; }
      watch = navigator.geolocation.watchPosition(function (p) { update(p.coords.latitude, p.coords.longitude); }, bad, { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 });
    }
    document.addEventListener("click", function (e) { var b = e.target.closest(".shopmap-go"); if (b) open(b.getAttribute("data-map")); });
    T.openMap.walk = open;
  })();

  /* ---------- 右下角的浮動按鈕（登入的家人才有，每一頁都看得到） ----------
     按了往上展開：附近有什麼、我在店裡、掃描（收據、退稅單）、計算機；點選項、點外面或按 Esc 就收起來。
     選項沿用原本的 id／name（shoparound、shopnear、scanpick），下面各自的功能照舊接上 */
  (function () {
    if (T.guest || !FAM || !T.coupons.shopping) return;
    var Fb = T.fab, N = T.coupons.shopping.near, A = T.transport.places.around, Lg = T.ledger;
    var box = document.createElement("div");
    box.className = "fab";
    box.innerHTML = '<div class="fab-menu" id="fab-menu" hidden>' +
      '<button type="button" class="fab-i shopmap-go">' + MAPIC + ' ' + T.shopMap.btn + "</button>" +
      '<button type="button" class="fab-i" id="shoparound">📍 ' + A.btn + "</button>" +
      '<button type="button" class="fab-i here-go">🏬 <span class="here-t">' + N.hereBtn + "</span></button>" +
      '<button type="button" class="fab-i" id="shopnear">🛒 ' + N.btn + "</button>" +
      '<button type="button" class="fab-i scan-go">📷 ' + Lg.scanBtn + "<small>" + Lg.scanSub + "</small></button>" +
      (T.coupons.fx ? '<a class="fab-i" href="#coupon">🧮 ' + Fb.calc + "</a>" : "") +
      '<a class="fab-i" href="#emergency" data-jump="v2-say">' + SAYIC + ' ' + Fb.say + "</a></div>" +
      '<button type="button" class="fab-b" aria-expanded="false" aria-controls="fab-menu" aria-label="' + attr(Fb.label) + '"><span aria-hidden="true">＋</span></button>';
    document.body.appendChild(box);
    document.body.classList.add("has-fab");
    var menu = box.querySelector(".fab-menu"), b = box.querySelector(".fab-b");
    function set(on) { menu.hidden = !on; b.setAttribute("aria-expanded", on); box.classList.toggle("is-open", on); }
    b.addEventListener("click", function () { set(menu.hidden); });
    menu.addEventListener("click", function (e) { if (e.target.closest("button.fab-i, a.fab-i")) set(false); });
    menu.addEventListener("change", function () { set(false); });
    document.addEventListener("click", function (e) { if (!box.contains(e.target)) set(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") set(false); });
    /* 掃描：先問要拍照還是從相簿選（兩個都是 name="scanpick"，選好之後記帳那邊接手辨識） */
    var pick = null;
    document.addEventListener("click", function (e) {
      if (!e.target.closest(".scan-go")) return;
      if (!pick) {
        pick = document.createElement("dialog");
        pick.className = "teampick";
        pick.innerHTML = '<div class="tp-in"><div class="tp-list"><h2>' + Fb.scanTitle + '</h2><div class="sn-list tp-list">' +
          '<label class="tp-b sn-b"><span class="nm">' + Fb.camera + '</span><input type="file" name="scanpick" accept="image/*" capture="environment" hidden></label>' +
          '<label class="tp-b sn-b"><span class="nm">' + Fb.album.replace("🖼", PICIC) + '</span><input type="file" name="scanpick" accept="image/*" hidden></label></div>' +
          '<button type="button" class="tp-all sn-x">' + Fb.cancel + "</button></div></div>";
        document.body.appendChild(pick);
        pick.addEventListener("click", function (ev) { if (ev.target.closest(".sn-x") || ev.target === pick) pick.close(); });
        pick.addEventListener("change", function () { pick.close(); });
      }
      if (pick.showModal) pick.showModal(); else pick.setAttribute("open", "");
    });
    /* 首頁那排小按鈕的「附近」「店裡」：按浮動按鈕裡同一顆 */
    document.addEventListener("click", function (e) { var q = e.target.closest(".qb[data-q]"); if (q) document.getElementById(q.getAttribute("data-q")).click(); });
  })();

  /* ---------- 首頁「我在店裡」 ----------
     列出待購清單裡所有的店家（我們家要買、還沒買的幾樣／全部幾樣），點一下跳到逛街頁，篩好那家店：
     那家店有我們家要買的，就只列我們家要買、還沒買的；沒有就列那家店的全部。
     同時問一次手機的位置，用 OpenStreetMap 的 Nominatim 查清單上的每一家店在不在附近 300 公尺內（店名用 near.q 的日文），
     查到的排前面（近的先）、標「你附近 · 約幾公尺」。商店街、地下街裡定位常偏 100 公尺以上，所以範圍放寬一點。
     2 公里內查得到的店也標距離（不算附近）；near.skip 列的（例如「待確認」）不是店名，不查。
     地圖「地點」表裡標了「店家」的分店先算：直接用那些分店的座標，每個牌子取最近的一家，顯示分店名。
     地點表裡的分店都不在 300 公尺內時，再查 OpenStreetMap（可能走進了沒排的分店），兩邊取比較近的。Nominatim 規定一秒最多一次，所以一家一家查，查到就更新。
     位置只在按下按鈕時查一次，不會一直追蹤；查不到就照樣手動選。 */
  (function () {
    var btn = document.getElementById("shopnear");
    if (!btn) return;
    var N = T.coupons.shopping.near, V = T.coupons.shopping.byShop, dlg = null, nearby = [], dist = {}, missed = {}, branch = {}, inMall = {};
    var mine = {};
    function spots() { return (T.transport.places || {}).list || []; }
    function bare(t) { return String(t || "").replace(/<[^>]+>/g, ""); }
    /* 這間分店在哪個商場（「店家」表有勾「我在店裡」的商場才算），路邊的店是空字串 */
    function mallFor(pl) { var m = T.mallOf ? T.mallOf(pl) : ""; return m && (store(m) || {}).near ? m : ""; }
    /* 商場裡有哪些店（同一家只列一次），不是商場就是空的 */
    function inside(m) {
      var seen = {};
      return spots().filter(function (p) { return mallFor(p) === m && N.skip.indexOf(p.shop) < 0 && !seen[p.shop] && (seen[p.shop] = 1); });
    }
    /* 在這裡買得到的：商場連裡面每家店的都算，同一樣只算一次 */
    function itemsOf(s) {
      var L = T.shopList ? T.shopList() : null, names = [s].concat(inside(s).map(function (p) { return p.shop; }));
      return L ? L.items.filter(function (x) { return (x.shop || []).some(function (n) { return names.indexOf(n) >= 0; }); }) : [];
    }
    function goTxt(s) {
      var w = (store(s) || {}).want || [], L = T.shopList ? T.shopList() : null;
      return !w.length ? "" : " · " + (L && w.indexOf(L.me) >= 0 ? N.goMine : N.goN.replace("{n}", w.length));
    }
    function counts() {
      var L = T.shopList ? T.shopList() : null, c = {};
      mine = {};
      if (!L) return c;
      function add(x, s) { c[s] = (c[s] || 0) + 1; if (x.want.indexOf(L.me) >= 0 && !L.isBought(x)) mine[s] = (mine[s] || 0) + 1; }
      L.items.forEach(function (x) { (x.shop || []).forEach(function (s) { add(x, s); }); });
      (T.stores || []).forEach(function (s) {
        if (!inside(s.name).length) return;
        delete c[s.name]; delete mine[s.name];
        itemsOf(s.name).forEach(function (x) { add(x, s.name); });
      });
      /* 店家總表：勾了「我在店裡」的店都列（沒有要買的也列），沒勾的拿掉 */
      (T.stores || []).forEach(function (s) { if (!s.near) delete c[s.name]; else if (!(s.name in c)) c[s.name] = 0; });
      return c;
    }
    function store(s) { return (T.stores || []).filter(function (x) { return x.name === s; })[0] || null; }
    /* 選了店：跳窗換成這家店的畫面，上面退稅（Notion「店家」表的退稅手續費、中部領現金、退稅提醒），下面在這家要買的（沒買的，自己家要的排前面）。
       選了商場：上面先列裡面的店（有人要買或想逛的在前，其他的收起來），點店再看那家。mall 是從哪個商場點進來的，寫樓層、給平面圖 */
    function storeView(s, guessed, mall) {
      var st = store(s) || {}, X = N.tax, L = T.shopList ? T.shopList() : null;
      var rows = taxCoRows(st, X).concat([[X.fee, st.fee || X.feeNone]]);
      if (st.cash === "可以") rows.push([X.cash, X.cashYes]);
      else if (st.cash === "不行") rows.push([X.cash, X.cashNo]);
      if (st.taxTip) rows.push([X.tip, st.taxTip]);
      rows.push([X.gate, X.gateText]);
      var its = L ? L.items.filter(function (x) { return (x.shop || []).indexOf(s) >= 0 && !L.isBought(x); }) : [];
      function my(x) { return L && x.want.indexOf(L.me) >= 0; }
      its.sort(function (a, b) { return my(b) - my(a); });
      var br = inside(s), c = br.length ? counts() : {}, pl = mall && inside(mall).filter(function (p) { return p.shop === s; })[0];
      function hot(p) { return (mine[p.shop] || 0) * 1000 + (c[p.shop] || 0) * 10 + ((store(p.shop) || {}).want || []).length; }
      function shopB(p) {
        return '<button type="button" class="tp-b sn-b" data-shop="' + attr(p.shop) + '" data-inmall="' + attr(s) + '"><span class="nm">' + p.shop + '</span><span class="ct">' + (p.floor ? "📍 " + p.floor + " · " : "") +
          (mine[p.shop] ? N.mine + " " + mine[p.shop] + " 樣 · " : "") + (c[p.shop] ? N.all + " " + c[p.shop] + " 樣" : N.zero) + goTxt(p.shop) + "</span></button>";
      }
      br.sort(function (a, b) { return hot(b) - hot(a); });
      var on = br.filter(hot), off = br.filter(function (p) { return !hot(p); });
      function planB(m, shop) { var n = T.mallPlans ? T.mallPlans(m, shop) : 0; return n ? '<button type="button" class="sp-map fp-open" data-snplan="' + attr(m) + '" data-one="' + attr(shop || "") + '">' + (n > 1 ? V.planBtnN : V.planT) + "</button>" : ""; }
      var goes = (st.want || []).length ? '<p class="sp-shop-g">' + V.goOf + st.want.join("、") + "</p>" : "";
      dlg.querySelector(".sn-pick").hidden = true;
      var v = dlg.querySelector(".sn-store");
      v.hidden = false;
      v.innerHTML = "<h2>" + s + "</h2>" + goes + comboLink(st, "sn-x sn-combo") + (pl ? '<p class="sn-at">📍 ' + mall + " " + pl.floor + planB(mall, s) + "</p>" : "") +
        (br.length ? '<p class="sn-k">' + N.inT.replace("{n}", br.length) + planB(s) + '</p><div class="sn-list tp-list">' + each(on.length ? on : off, shopB) + "</div>" +
          (on.length && off.length ? '<details class="sp-rest"><summary>' + V.rest.replace("{n}", off.length) + '</summary><div class="tp-list">' + each(off, shopB) + "</div></details>" : "") : "") +
        taxFold(st, X, rows, '<a href="#coupon" data-jump="tax-sec" class="sn-x">' + X.more + "</a>") +
        (br.length && !its.length ? "" : '<p class="sn-k">' + (br.length ? V.mallDirect : X.items.replace("{n}", its.length)) + "</p>") +
        (its.length ? '<ul class="sn-items">' + each(its, function (x) {
          return "<li><b>" + x.name + "</b>" + (x.ja ? "<small>" + x.ja + "</small>" : "") + (my(x) ? '<span class="sn-mine">' + X.mine + "</span>" : x.want.length ? '<span class="sn-who">' + X.who.replace("{n}", x.want.length) + "</span>" : "") + "</li>";
        }) + "</ul>" : br.length ? "" : '<p class="fine">' + X.noItems + "</p>") +
        '<button type="button" class="tp-all sn-open" data-open="' + attr(s) + '"' + (br.length ? " data-mall" : "") + ">" + (br.length ? N.openMall : X.open) + "</button>" +
        (mall ? '<button type="button" class="tp-all" data-shop="' + attr(mall) + '">' + N.backMall.replace("{m}", mall) + "</button>" : "") +
        '<button type="button" class="tp-all sn-back">' + (guessed ? X.notThis : X.back) + "</button>";
      v.scrollIntoView({ block: "start" });
    }
    function draw(status) {
      var c = counts(), list = Object.keys(c).sort(function (a, b) {
        var na = nearby.indexOf(a) >= 0, nb = nearby.indexOf(b) >= 0;
        var da = a in dist ? dist[a] : 1e9, db = b in dist ? dist[b] : 1e9;
        return na !== nb ? (na ? -1 : 1) : na ? da - db : (mine[b] || 0) - (mine[a] || 0) || da - db || c[b] - c[a];
      });
      function row(s) {
        var near = nearby.indexOf(s) >= 0, n = inside(s).length;
        return '<button type="button" class="tp-b sn-b' + (near ? " is-mine" : "") + '" data-shop="' + attr(s) + '"><span class="nm">' + s + '</span><span class="ct">' + (n ? V.mallIn.replace("{n}", n) + " · " : "") +
          (mine[s] ? N.mine + " " + mine[s] + " 樣 · " : "") + (c[s] ? N.all + " " + c[s] + " 樣" : N.zero) + goTxt(s) + (near ? " · " + N.here : "") + (s in dist ? " · " + (branch[s] ? branch[s] + " " : "") + "約 " + far(dist[s]) : missed[s] && !folded(s) ? " · " + N.missed : "") + "</span></button>";
      }
      /* 人就在開了這家店的商場，或這家只開在商場裡：收到最下面，先選商場再選店，清單才不會被同一個商場的店排滿 */
      function folded(s) { return !(dist[s] <= 300) && (inMall[s] <= 300 || !(s in dist) && !!T.mallOnly && T.mallOnly(s)); }
      var ul = dlg.querySelector(".sn-list"), was = ul.querySelector(".sn-fold"), out = list.filter(function (s) { return !folded(s); }), fold = list.filter(folded);
      ul.innerHTML = list.length ? each(out, row) + (fold.length ? '<details class="sp-rest sn-fold"' + (was && was.open ? " open" : "") + "><summary>" + N.fold.replace("{n}", fold.length) + '</summary><div class="tp-list">' + each(fold, row) + "</div></details>" : "") : '<p class="fine">' + N.none + "</p>";
      dlg.querySelector(".sn-st").textContent = status || "";
    }
    /* 這一家店離 (lat, lon) 最近的分店幾公尺（約 2 公里的範圍框內沒有就是 null）。Nominatim 的範圍框太小常常查不到，所以先框大一點再自己算距離 */
    function far(m) { return m < 1000 ? Math.round(m / 10) * 10 + " 公尺" : (m / 1000).toFixed(1) + " 公里"; }
    function meters(a1, o1, a2, o2) {
      var r = Math.PI / 180, x = (o2 - o1) * r * Math.cos((a1 + a2) / 2 * r), y = (a2 - a1) * r;
      return Math.sqrt(x * x + y * y) * 6371000;
    }
    function near(shop, lat, lon) {
      var d = 0.018, box = [lon - d, lat + d, lon + d, lat - d].map(function (v) { return v.toFixed(5); }).join(",");
      /* 語言用網址參數，不要加 Accept-Language 標頭：加了瀏覽器會先送預檢請求，Nominatim 不回，整個查詢就失敗 */
      return fetch("https://nominatim.openstreetmap.org/search?format=json&countrycodes=jp&accept-language=ja&bounded=1&viewbox=" + box + "&limit=10&q=" + encodeURIComponent((store(shop) && store(shop).ja) || N.q[shop] || shop))
        .then(function (r) { if (!r.ok) throw new Error("status " + r.status); return r.json(); })
        .then(function (j) { var d = j.map(function (x) { return meters(lat, lon, +x.lat, +x.lon); }); return d.length ? Math.min.apply(null, d) : null; });
    }
    T.shopNear = near; T.shopMeters = meters;   /* 逛街頁「店家」算距離也用 */
    /* 測試面板的「位置」：網址有 at=緯度,經度 就用它，不問手機 */
    var testAt = (new URLSearchParams(location.search).get("at") || "").match(/^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/);
    function locate() {
      if (!testAt && !navigator.geolocation) { draw(N.noLoc); return; }
      draw(N.locating);
      var get = testAt ? function (ok) { ok({ coords: { latitude: +testAt[1], longitude: +testAt[2] } }); } : navigator.geolocation.getCurrentPosition.bind(navigator.geolocation);
      get(function (p) {
        /* 一家一家查；查失敗（Nominatim 太忙會擋）就隔 2 秒再試一次。全部都失敗時說「暫時很忙」，不要誤說附近沒有 */
        var lat = p.coords.latitude, lon = p.coords.longitude, failed = 0, all = Object.keys(counts());
        /* 先看地點表裡的分店；商場裡的店算成那個商場的距離 */
        spots().forEach(function (pl) {
          if (!pl.ll || all.indexOf(pl.shop) < 0) return;
          var m = meters(lat, lon, pl.ll[0], pl.ll[1]), mall = mallFor(pl), s = mall || pl.shop;
          if (mall && !(inMall[pl.shop] <= m)) inMall[pl.shop] = m;
          if (!(dist[s] <= m)) { dist[s] = m; branch[s] = inside(s).length ? "" : bare(pl.name); }
        });
        nearby = Object.keys(dist).filter(function (s) { return dist[s] <= 300; });
        var todo = all.filter(function (s) { return N.skip.indexOf(s) < 0 && !(store(s) && !store(s).auto) && !(dist[s] <= 300) && !(inMall[s] <= 300); });
        function found(s, m) {
          if (m !== null && m <= 2000 && !(m >= dist[s])) { dist[s] = m; delete branch[s]; }
          if (!(s in dist)) missed[s] = 1;
          if (dist[s] <= 300 && nearby.indexOf(s) < 0) nearby.push(s);
          draw(N.locating);
        }
        (function next(i) {
          if (i >= todo.length || !dlg.open) { if (dlg.open) draw(nearby.length ? "" : failed === todo.length ? N.busy : N.noMatch); return; }
          var s = todo[i];
          near(s, lat, lon).then(function (m) { found(s, m); }, function () {
            return new Promise(function (ok) { setTimeout(ok, 2000); }).then(function () { return near(s, lat, lon); })
              .then(function (m) { found(s, m); }, function (x) { failed++; console.warn("nominatim_failed", s, x.message); });
          }).then(function () { setTimeout(function () { next(i + 1); }, 1100); });
        })(0);
      }, function (x) { console.info("geolocation_failed", x.message); draw(N.noLoc); }, { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 });
    }
    function ensure() {
      if (!dlg) {
        dlg = document.createElement("dialog");
        dlg.className = "teampick";
        dlg.innerHTML = '<div class="tp-in"><div class="tp-list sn-pick"><h2>' + N.title + "</h2><p>" + N.hint + '</p><p class="fine sn-st"></p><div class="sn-list tp-list"></div>' +
          '<button type="button" class="tp-all sn-x">' + N.cancel + '</button></div><div class="tp-list sn-store" hidden></div></div>';
        document.body.appendChild(dlg);
        dlg.addEventListener("click", function (e) {
          if (e.target.closest(".sn-x")) { dlg.close(); return; }
          if (e.target.closest(".sn-back")) { backToList(); return; }
          var pb = e.target.closest("[data-snplan]");
          if (pb) { var pm = pb.getAttribute("data-snplan"); T.mallPlan(pm, pb.getAttribute("data-one"), function (s) { storeView(s, false, pm); }); return; }
          var o = e.target.closest("[data-open]");
          if (o) {
            dlg.close();
            location.hash = "#shop";
            if (o.hasAttribute("data-mall")) { T.shopMall(o.getAttribute("data-open")); return; }
            if (T.shopPick) T.shopPick(o.getAttribute("data-open"), !!mine[o.getAttribute("data-open")]);
            return;
          }
          var b = e.target.closest("[data-shop]");
          if (b) storeView(b.getAttribute("data-shop"), false, b.getAttribute("data-inmall") || "");
        });
      }
    }
    function show() { if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", ""); } }
    /* 附近的店：列店家、照距離排，自己挑 */
    function openList() {
      ensure();
      nearby = []; dist = {}; missed = {}; branch = {}; inMall = {};
      dlg.querySelector(".sn-store").hidden = true; dlg.querySelector(".sn-pick").hidden = false;
      show();
      draw("");
      locate();
    }
    btn.addEventListener("click", openList);
    /* 換一家店：店家清單還沒查過距離就查一次 */
    function backToList() {
      dlg.querySelector(".sn-store").hidden = true; dlg.querySelector(".sn-pick").hidden = false;
      if (!dlg.querySelector(".sn-list").children.length) { nearby = []; dist = {}; missed = {}; branch = {}; inMall = {}; draw(""); locate(); }
    }

    /* ---------- 我在這家店：直接猜最近的一家 ----------
       先用地點表的分店算距離，300 公尺內最近的那家就是；那家在商場裡、旁邊 60 公尺內還有同商場的店（定位分不出是哪一家）就當作在那個商場，列出裡面的店；地點表沒有，再一家一家問 OpenStreetMap（一秒一家），找到 100 公尺內的就停。
       旅途中的日子、手機已經允許定位時，打開網頁就先猜一次，按鈕上直接寫店名、距離、要買幾樣、退稅；猜的結果 1 分鐘內有效，過了再按就重猜。 */
    var here = null, hereAt = 0, guessing = false, wantOpen = false;
    function brief(h) {
      var st = store(h.name) || {}, L = T.shopList ? T.shopList() : null, n = 0, my = 0, out = [N.hereFar.replace("{d}", far(h.m))], br = inside(h.name).length;
      if (br) out.push(V.mallIn.replace("{n}", br));
      itemsOf(h.name).forEach(function (x) { if (!L.isBought(x)) { n++; if (x.want.indexOf(L.me) >= 0) my++; } });
      if (L) out.push((n ? N.hereBuy.replace("{n}", n) : N.zero) + (my ? N.hereMine.replace("{n}", my) : ""));
      if (st.fee) out.push(N.hereFee.replace("{f}", st.fee.replace(/（.*?）/g, "")));
      if (st.cash === "可以") out.push(N.hereCashYes); else if (st.cash === "不行") out.push(N.hereCashNo);
      return out.join("・");
    }
    function paint(state) {
      Array.prototype.forEach.call(document.querySelectorAll(".here-go"), function (b) {
        var t = b.querySelector(".here-t"), n = b.querySelector(".here-n");
        /* 分店名通常已經含牌子（唐吉軻德 榮店），含了就只寫分店名 */
        t.textContent = state === "found" ? (here.branch.indexOf(here.name) >= 0 ? here.branch : here.name + (here.branch ? " " + here.branch : "")) : N.hereBtn;
        if (n) n.textContent = state === "found" ? brief(here) : N.hereState[state];
        b.classList.toggle("is-found", state === "found");
      });
    }
    function cands() {
      var c = Object.keys(counts());
      (T.stores || []).forEach(function (s) { if (s.near && c.indexOf(s.name) < 0) c.push(s.name); });
      return c.filter(function (s) { return N.skip.indexOf(s) < 0; });
    }
    function getPos(ok, bad) {
      if (testAt) { ok(+testAt[1], +testAt[2]); return; }
      if (!navigator.geolocation) { bad(); return; }
      navigator.geolocation.getCurrentPosition(function (p) { ok(p.coords.latitude, p.coords.longitude); }, bad, { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 });
    }
    function settle() {
      guessing = false; hereAt = Date.now();
      paint(here ? "found" : "none");
      if (wantOpen) { wantOpen = false; if (here) { ensure(); storeView(here.name, true, here.mall); show(); } else openList(); }
    }
    function guess() {
      if (guessing) return;
      guessing = true; here = null; paint("busy");
      getPos(function (lat, lon) {
        var best = null, cs = cands();
        /* 超商到處都有，60 公尺內才算在那裡 */
        function cv(s) { return ((store(s) || {}).kinds || []).indexOf("超商") >= 0; }
        function take(s, m, br) { if (m !== null && m <= (cv(s) ? 60 : 300) && (!best || m < best.m)) best = { name: s, m: m, branch: br || "" }; }
        var mine = spots().filter(function (pl) { return pl.ll && cs.indexOf(pl.shop) >= 0; }), at = null;
        mine.forEach(function (pl) { var was = best; take(pl.shop, meters(lat, lon, pl.ll[0], pl.ll[1]), bare(pl.name)); if (best !== was) at = pl; });
        if (best) {
          var mall = mallFor(at);
          if (mall && mine.some(function (p) { return p.shop !== at.shop && (p.shop === mall || mallFor(p) === mall) && meters(at.ll[0], at.ll[1], p.ll[0], p.ll[1]) <= 60; })) best = { name: mall, m: best.m, branch: "" };
          else best.mall = mall;
          here = best; settle(); return;
        }
        var todo = cs.filter(function (s) { return !(store(s) && !store(s).auto); });
        (function next(i) {
          if (i >= todo.length || (best && best.m <= 100)) { here = best; settle(); return; }
          near(todo[i], lat, lon).then(function (m) { take(todo[i], m); }, function (x) { console.warn("nominatim_failed", todo[i], x.message); })
            .then(function () { setTimeout(function () { next(i + 1); }, 1100); });
        })(0);
      }, function () { guessing = false; paint("noloc"); if (wantOpen) { wantOpen = false; openList(); } });
    }
    document.addEventListener("click", function (e) {
      if (!e.target.closest(".here-go")) return;
      wantOpen = true;
      if (here && Date.now() - hereAt < 60000) { settle(); return; }
      guess();
    });
    paint("idle");
    /* 旅途中才自動猜（出發前在台灣猜不到，也不要每次打開都去問 OpenStreetMap）；網址有 at= 測試位置也會猜 */
    function auto() {
      if (!T.today && !testAt) return;
      if (testAt) { guess(); return; }
      if (navigator.permissions) navigator.permissions.query({ name: "geolocation" }).then(function (p) { if (p.state === "granted") guess(); }, function () {});
    }
    setTimeout(auto, 1500);
    document.addEventListener("visibilitychange", function () { if (!document.hidden && Date.now() - hereAt > 180000) auto(); });
  })();

  /* ---------- 首頁「附近有什麼」 ----------
     按下去問一次手機位置，把地圖「地點」表裡有座標的地點照直線距離排，列 3 公里內最近的 20 個：
     名稱、類型、走路約幾分（每分鐘 80 公尺）。同一個商場裡的店合成商場一筆，寫裡面有幾家。點一下開 Google 地圖走路導航。測試可以用網址 at=緯度,經度 */
  (function () {
    var btn = document.getElementById("shoparound");
    if (!btn) return;
    var A = T.transport.places.around, dlg = null;
    var testAt = (new URLSearchParams(location.search).get("at") || "").match(/^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/);
    function meters(a1, o1, a2, o2) {
      var r = Math.PI / 180, x = (o2 - o1) * r * Math.cos((a1 + a2) / 2 * r), y = (a2 - a1) * r;
      return Math.sqrt(x * x + y * y) * 6371000;
    }
    function far(m) { return m < 1000 ? Math.round(m / 10) * 10 + " 公尺" : (m / 1000).toFixed(1) + " 公里"; }
    function show(lat, lon) {
      var malls = {}, done = {};
      var list = (T.transport.places.list || []).filter(function (p) { return p.ll; })
        .map(function (p) { return { p: p, m: meters(lat, lon, p.ll[0], p.ll[1]) }; }).sort(function (a, b) { return a.m - b.m; });
      list.forEach(function (x) { var m = T.mallOf ? T.mallOf(x.p) : ""; if (m) { x.mall = m; (malls[m] = malls[m] || {})[x.p.shop] = 1; } });
      /* 商場自己有在地點表就用那一筆，沒有就用裡面最近的那家的距離 */
      list = list.filter(function (x) {
        if (!x.mall) return true;
        if (done[x.mall] || list.some(function (y) { return y.p.shop === x.mall; })) return false;
        done[x.mall] = 1;
        var st = (T.stores || []).filter(function (s) { return s.name === x.mall; })[0] || {};
        x.p = { name: x.mall, shop: x.mall, type: x.p.type, q: st.ja || x.mall };
        return true;
      })
        .filter(function (x) { return x.m <= 3000; }).sort(function (a, b) { return a.m - b.m; }).slice(0, 20);
      dlg.querySelector(".sn-st").textContent = list.length ? "" : A.none;
      dlg.querySelector(".sn-list").innerHTML = each(list, function (x) {
        var u = "https://www.google.com/maps/dir/?api=1&travelmode=walking&destination=" + encodeURIComponent(x.p.q || x.p.name.replace(/<[^>]+>/g, ""));
        return '<a class="tp-b sn-b" href="' + attr(u) + '" target="_blank" rel="noopener"><span class="nm">' + x.p.name + '</span><span class="ct">' +
          (x.p.type ? x.p.type + " · " : "") + (malls[x.p.shop] ? A.inMall.replace("{n}", Object.keys(malls[x.p.shop]).length) + " · " : "") + A.walk.replace("{m}", Math.max(1, Math.round(x.m / 80))) + "（" + far(x.m) + "）</span></a>";
      });
    }
    btn.addEventListener("click", function () {
      if (!dlg) {
        dlg = document.createElement("dialog");
        dlg.className = "teampick";
        dlg.innerHTML = '<div class="tp-in"><div class="tp-list"><h2>' + A.title + "</h2><p>" + A.hint + '</p><p class="fine sn-st"></p><div class="sn-list tp-list"></div>' +
          '<button type="button" class="tp-all sn-x">' + A.cancel + "</button></div></div>";
        document.body.appendChild(dlg);
        dlg.addEventListener("click", function (e) { if (e.target.closest(".sn-x") || e.target.closest("a.sn-b")) dlg.close(); });
      }
      dlg.querySelector(".sn-list").innerHTML = "";
      dlg.querySelector(".sn-st").textContent = A.locating;
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
      if (testAt) { show(+testAt[1], +testAt[2]); return; }
      if (!navigator.geolocation) { dlg.querySelector(".sn-st").textContent = A.noLoc; return; }
      navigator.geolocation.getCurrentPosition(function (p) { show(p.coords.latitude, p.coords.longitude); },
        function (x) { console.info("geolocation_failed", x.message); dlg.querySelector(".sn-st").textContent = A.noLoc; },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 });
    });
  })();

  /* ---------- 寫回 Notion（家人登入、選了家庭才有）：帶上手機上記的家庭密碼和家庭名字 ---------- */
  var SYNC = !T.guest && !!FAM;
  function syncPost(url, body) {
    var pass = "";
    try { pass = localStorage.getItem("nagoya2027.pass") || ""; } catch (x) {}
    body.pass = pass; body.family = FAM.adults;
    return fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { if (!r.ok) throw new Error("status " + r.status); return r.json(); });
  }
  /* ---------- 行前清單：出發前確認（行程頁）、出發手續、打包清單（行前頁） ----------
     登入、選了家庭：項目來自 Notion「行前清單」（T.prepList）。打勾、「我們家不需要」、新增、刪除都寫回去（/api/prep），全團看得到。
     全團一起的項目全團共用一個勾；其他每一家各自勾。標了不需要的變淡、排到那一組最後，那一家的進度不算它。
     登入了還沒選家庭：照樣顯示 Notion 的項目，全團一起的只能看，其他的勾記在這支手機上。
     沒登入：只有打包清單（trip-data.js 的 prep.packing），勾的記在這支手機上（跟舊版同一個儲存鍵）。 */
  (function () {
    var C = T.prep.list, Q = T.overview.prepQuick, live = SYNC && !!T.prepList, me = FAM ? FAM.adults : "";
    var items = T.prepList || [], PK = "nagoya2027.packing", local = {};
    try { local = JSON.parse(localStorage.getItem(PK)) || {}; } catch (e) { local = {}; }
    if (!T.prepList) {
      T.prep.packing.forEach(function (g) { g[2].forEach(function (t) { items.push({ id: g[0] + "-" + t, kind: "行李", group: g[1], text: t, team: false, doneBy: [], skipBy: [], by: "", see: "" }); }); });
    }
    var LISTS = [
      { kind: "出發前確認", box: "todos", count: "td-count", label: C.confirmed, prog: "todo", team: true },
      { kind: "手續", box: "procs", count: "pc-count", label: C.doneOf, prog: "proc", sec: "pc-sec" },
      { kind: "行李", box: "packs", count: "pk-count", label: C.doneOf, prog: "pack", groups: true }
    ];
    function isDone(x) { return x.team ? x.done : live ? x.doneBy.indexOf(me) >= 0 : !!local[x.id]; }
    function isSkip(x) { return live && !x.team && x.skipBy.indexOf(me) >= 0; }
    function flip(list, on) { list = list.filter(function (f) { return f !== me; }); return on ? list.concat(me) : list; }
    /* 標籤只標跟同一段其他項不一樣的：出發前確認大多全團一起，標的是各家自己勾的；手續、行李反過來 */
    function row(x, L) {
      var on = isDone(x), skip = isSkip(x), mine = live && x.by === me, at = x.see.split("#");
      var see = x.see ? '<a class="ck-see" href="#' + at[0] + '" data-jump="' + (at[1] || at[0]) + '">' + C.see + "</a>" : "";
      var acts = see + (live && !x.team ? '<button type="button" class="ck-skip" data-skip="' + attr(x.id) + '" aria-pressed="' + skip + '">' + (skip ? C.unskip : C.skip) + "</button>" : "") +
        (mine ? '<button type="button" class="ck-del" data-del="' + attr(x.id) + '">' + C.del + "</button>" : "");
      return '<div class="ck' + (skip ? " is-skip" : "") + '"><button class="item" type="button" aria-pressed="' + on + '" data-ck="' + attr(x.id) + '"' + (skip || (x.team && !live) ? " disabled" : "") + '>' +
        '<span class="box" aria-hidden="true">' + (on ? "✓" : "") + '</span><span class="tx">' + x.text +
        (x.team !== !!L.team ? '<span class="ck-tag">' + (x.team ? C.team : C.each) + "</span>" : "") + (x.by ? '<span class="ck-by">' + C.by.replace("{f}", attr(x.by)) + "</span>" : "") + "</span></button>" +
        (acts ? '<span class="ck-act">' + acts + "</span>" : "") + "</div>";
    }
    /* 同一組裡：需要的照順序在前，標了不需要的排最後 */
    function rows(list, L) { return each(list.filter(function (x) { return !isSkip(x); }).concat(list.filter(isSkip)), function (x) { return row(x, L); }); }
    function addForm(L, groups) {
      if (!live) return "";
      return '<form class="ck-add" data-kind="' + L.kind + '"><input name="t" maxlength="300" required placeholder="' + C.addPh + '" aria-label="' + C.addPh + '">' +
        (groups.length ? '<select name="g" aria-label="' + C.group + '">' + each(groups, function (g) { return "<option>" + g + "</option>"; }) + "</select>" : "") +
        (L.kind === "出發前確認" ? '<label class="ck-team"><input type="checkbox" name="team" checked>' + C.teamAsk + "</label>" : "") +
        '<button type="submit">' + C.add + '</button><span class="ck-err" hidden>' + C.fail + "</span></form>";
    }
    function paint() {
      LISTS.forEach(function (L) {
        var box = document.getElementById(L.box);
        if (!box) return;
        var mine = items.filter(function (x) { return x.kind === L.kind; });
        /* 出發手續只有登入後才有（項目在 Notion），沒登入整段不顯示 */
        if (L.sec) [document.getElementById(L.sec), box].forEach(function (el) { if (el) el.style.display = T.prepList ? "" : "none"; });
        if (L.groups) {
          var groups = [];
          mine.forEach(function (x) { if (groups.indexOf(x.group) < 0) groups.push(x.group); });
          box.innerHTML = each(groups, function (g, i) {
            return '<div class="pack"><div class="pack-h"><span class="no">' + ("0" + (i + 1)).slice(-2) + '</span><span class="t">' + g + "</span></div>" +
              rows(mine.filter(function (x) { return x.group === g; }), L) + "</div>";
          }) + (live ? '<div class="pack">' + addForm(L, groups) + "</div>" : "");
        } else box.innerHTML = rows(mine, L) + addForm(L, []);
        var need = mine.filter(function (x) { return !isSkip(x); }), n = need.filter(isDone).length, tot = need.length, sk = mine.length - tot;
        var cnt = document.getElementById(L.count);
        if (cnt) cnt.textContent = L.label.replace("{n}", n).replace("{t}", tot) + (sk ? C.skipped.replace("{n}", sk) : "");
        setProg(L.prog, n, tot, L.prog === "todo" ? (!tot ? Q.todoNone : n < tot ? Q.todoLeft.replace("{n}", tot - n) : Q.todoDone) :
          L.prog === "pack" ? Q.packOf.replace("{n}", n).replace("{t}", tot) : null);
      });
    }
    /* 寫回 Notion：後端回整份清單就照它重畫；失敗就退回改之前的樣子 */
    function send(body, before) {
      return syncPost("api/prep", body).then(function (r) { items = T.prepList = r.items; paint(); })
        .catch(function (x) { console.error("prep_sync_failed", body.action, x.message); if (before) { items = T.prepList = JSON.parse(before); paint(); } throw x; });
    }
    document.addEventListener("click", function (e) {
      var b = e.target.closest(".ck [data-ck], .ck [data-skip], .ck [data-del]");
      if (!b) return;
      var id = b.getAttribute("data-ck") || b.getAttribute("data-skip") || b.getAttribute("data-del");
      var x = items.filter(function (i) { return i.id === id; })[0], before = JSON.stringify(items);
      if (!x) return;
      if (b.hasAttribute("data-del")) {
        askBox(C.delAsk, C.del, T.ask.cancel, true).then(function (yes) { if (yes) send({ action: "delete", id: id }).catch(function () {}); });
        return;
      }
      if (b.hasAttribute("data-skip")) {
        var sk = !isSkip(x);
        x.skipBy = flip(x.skipBy, sk); paint();
        send({ action: "skip", id: id, on: sk }, before).catch(function () {});
        return;
      }
      var on = !isDone(x);
      if (x.team && !live) return;
      if (!live) {
        if (on) local[id] = 1; else delete local[id];
        try { localStorage.setItem(PK, JSON.stringify(local)); } catch (y) {}
        paint(); return;
      }
      if (x.team) x.done = on; else x.doneBy = flip(x.doneBy, on);
      paint();
      send({ action: "done", id: id, on: on }, before).catch(function () {});
    });
    document.addEventListener("submit", function (e) {
      var f = e.target.closest(".ck-add");
      if (!f) return;
      e.preventDefault();
      var t = f.elements.namedItem("t").value.trim(), g = f.elements.namedItem("g"), tm = f.elements.namedItem("team"), btn = f.querySelector("button");
      if (!t) return;
      btn.disabled = true; f.querySelector(".ck-err").hidden = true;
      send({ action: "add", kind: f.getAttribute("data-kind"), text: t, group: g ? g.value : "", team: tm ? tm.checked : false })
        .catch(function () { btn.disabled = false; f.querySelector(".ck-err").hidden = false; });
    });
    document.getElementById("pk-reset").addEventListener("click", function () {
      askBox(T.prep.resetAsk, T.ask.reset, T.ask.cancel, true).then(function (yes) {
        if (!yes) return;
        if (!live) { local = {}; try { localStorage.setItem(PK, "{}"); } catch (y) {} paint(); return; }
        var before = JSON.stringify(items);
        items.forEach(function (x) { if (x.kind === "行李") x.doneBy = flip(x.doneBy, false); });
        paint();
        send({ action: "reset", kind: "行李" }, before).catch(function () {});
      });
    });
    paint();
  })();

  /* ---------- 選家庭：第一次進站跳出來問；頁首的按鈕可以再叫出來。選了就記下來、重新載入 ----------
     網站有後端（/api/check 回 ok）時，選家庭要輸入家庭密碼，後端核對對了才記下家庭和密碼（nagoya2027.pass）。
     已經選過家庭、但手機上還沒有密碼的，打開網站會直接問那一家的密碼。「先看全部」不用密碼。
     沒有後端（GitHub Pages、本機、離線）或核對時連不上後端，就跟以前一樣直接選。 */
  /* ---------- 登入、登出 ----------
     登入：POST /api/login，對了後端發 cookie（30 天），這裡另外把密碼記在手機上（寫入待購清單、新增地點用），再重新載入。
     登出：POST /api/logout，清掉手機上記的密碼、家庭和離線快取，再重新載入。 */
  var loginDlg = null;
  function openLogin() {
    var L = T.login;
    if (!loginDlg) {
      loginDlg = document.createElement("dialog");
      loginDlg.className = "teampick";
      loginDlg.innerHTML = '<div class="tp-in"><form class="tp-pass sp-form"><h2>' + L.title + "</h2><p>" + L.text + "</p><label>" + L.pass +
        '<input name="pass" type="password" autocomplete="current-password" required></label><p class="sp-msg tp-err" hidden></p>' +
        '<button type="submit">' + L.send + '</button><button type="button" class="tp-back">' + L.cancel + "</button></form></div>";
      document.body.appendChild(loginDlg);
      var f = loginDlg.querySelector("form"), err = loginDlg.querySelector(".tp-err");
      loginDlg.querySelector(".tp-back").addEventListener("click", function () { loginDlg.close(); });
      f.addEventListener("submit", function (e) {
        e.preventDefault();
        var pass = f.elements.namedItem("pass").value.trim(), b = f.querySelector("button[type=submit]");
        b.disabled = true; err.hidden = true;
        fetch("api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pass: pass }) })
          .then(function (r) {
            if (r.ok) { try { localStorage.setItem("nagoya2027.pass", pass); } catch (x) {} location.reload(); return; }
            err.textContent = r.status === 401 ? L.wrong : L.fail; err.hidden = false; b.disabled = false;
          })
          .catch(function (x) { console.warn("login_failed", x.message); err.textContent = L.fail; err.hidden = false; b.disabled = false; });
      });
    }
    if (loginDlg.showModal) loginDlg.showModal(); else loginDlg.setAttribute("open", "");
    loginDlg.querySelector("input").focus();
  }
  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-login]")) openLogin();
    var g = e.target.closest("[data-shopgo]");
    if (g) { location.hash = "#shop"; if (T.shopPick) T.shopPick(g.getAttribute("data-shopgo"), g.getAttribute("data-my") !== "0"); }
  });
  function logout() {
    fetch("api/logout", { method: "POST" }).catch(function (x) { console.warn("logout_failed", x.message); }).then(function () {
      try { localStorage.removeItem("nagoya2027.pass"); localStorage.removeItem(FAM_KEY); } catch (x) {}
      return window.caches ? caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }).catch(function () {}) : null;
    }).then(function () { location.reload(); });
  }

  (function () {
    var btn = document.getElementById("teambtn"), c = T.itinerary.team, S = T.coupons.shopping, PK = "nagoya2027.pass", live = false, stored = "", pending = null;
    try { stored = localStorage.getItem(PK) || ""; } catch (x) {}
    if (!btn) return;
    /* 訪客：頁首按鈕變成「登入」 */
    if (T.guest) {
      btn.innerHTML = '<span class="nm">' + T.login.head + "</span>";
      btn.setAttribute("aria-label", T.login.head);
      btn.addEventListener("click", openLogin);
      return;
    }
    btn.innerHTML = FAM ? '<span class="kanji g-' + ME.id + '">' + ME.tag + '</span><span class="nm">' + FAM.adults + "</span>" : '<span class="nm">' + c.allShort + "</span>";
    btn.setAttribute("aria-label", "現在看的是：" + (FAM ? famName(FAM) : c.allShort) + "。點一下換");
    var dlg = document.createElement("dialog");
    dlg.className = "teampick";
    dlg.innerHTML = '<div class="tp-in"><div class="tp-list"><h2>' + c.title + "</h2><p>" + c.text + "</p>" + each(T.people.families, function (f) {
      var g = group(f.group);
      return '<button type="button" class="tp-b' + (myFam(f) ? " is-mine" : "") + '" data-fam="' + f.id + '"><span class="kanji g-' + g.id + '">' + g.tag + '</span><span class="nm">' + famName(f) +
        '</span><span class="ct">' + g.label + " · " + f.n + " 人</span></button>";
    }) + '<button type="button" class="tp-all" data-fam="all">' + c.all + "</button>" +
      '<button type="button" class="tp-out">' + T.login.logout + '</button><p class="fine">' + T.login.logoutHint + "</p></div>" +
      '<form class="tp-pass sp-form" hidden><h2 class="tp-who"></h2><label>' + S.pass + '<input name="pass" type="password" autocomplete="current-password" required></label>' +
      '<p class="fine">' + S.passHint + '</p><p class="sp-msg tp-err" hidden>' + S.passWrong + '</p><button type="submit">' + S.passOk + '</button>' +
      '<button type="button" class="tp-back">' + c.back + "</button></form></div>";
    document.body.appendChild(dlg);
    var list = dlg.querySelector(".tp-list"), form = dlg.querySelector(".tp-pass"), err = dlg.querySelector(".tp-err");
    function open() { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", ""); }
    function choose(id) {
      try { localStorage.setItem(FAM_KEY, id); } catch (x) {}
      location.reload();
    }
    function askPass(f) {
      pending = f;
      form.querySelector(".tp-who").textContent = famName(f) + "：" + c.passFor;
      err.hidden = true;
      list.hidden = true; form.hidden = false;
      open();
      form.elements.namedItem("pass").focus();
    }
    btn.addEventListener("click", function () { list.hidden = false; form.hidden = true; open(); });
    dlg.addEventListener("click", function (e) {
      if (e.target.closest(".tp-back")) { list.hidden = false; form.hidden = true; return; }
      if (e.target.closest(".tp-out")) { logout(); return; }
      var b = e.target.closest("[data-fam]");
      if (!b) return;
      var id = b.getAttribute("data-fam"), f = T.people.families.filter(function (x) { return x.id === id; })[0];
      if (!f || !live || stored) choose(id); else askPass(f);
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var pass = form.elements.namedItem("pass").value.trim(), sendBtn = form.querySelector("button[type=submit]");
      sendBtn.disabled = true;
      fetch("api/check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pass: pass, family: pending.adults }) })
        .then(function (r) {
          if (r.status === 401) { err.hidden = false; sendBtn.disabled = false; return; }
          if (r.ok) { try { localStorage.setItem(PK, pass); } catch (x) {} }
          else console.warn("pass_check_status", r.status);
          choose(pending.id);
        })
        .catch(function (x) { console.warn("pass_check_failed", x.message); choose(pending.id); });
    });
    /* 從來沒選過（連「先看全部」都沒按過）才主動問 */
    if (famSaved === null) open();
    fetch("api/check", { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("status " + r.status); return r.json(); })
      .then(function (j) {
        live = !!j.ok;
        if (live && FAM && !stored) askPass(FAM);
      })
      .catch(function (x) { console.info("pass_check_unavailable", x.message); });
  })();

  /* ---------- 住宿頁：點上面的地名切換顯示哪一間（重畫頁面時記得剛剛選的） ---------- */
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-stay]");
    if (!b) return;
    stayPick = b.getAttribute("data-stay");
    Array.prototype.forEach.call(document.querySelectorAll("[data-stay]"), function (x) { x.setAttribute("aria-selected", x.getAttribute("data-stay") === stayPick); });
    Array.prototype.forEach.call(document.querySelectorAll("[data-stay-pane]"), function (p) { p.hidden = p.getAttribute("data-stay-pane") !== stayPick; });
  });

  /* ---------- 行程頁：點日期切到那一天。換 class，彈一下的動態在 CSS ---------- */
  (function () {
    var pick = document.getElementById("daypick"), box = document.getElementById("days");
    if (!pick || !box) return;
    T.showDay = function (id) {
      Array.prototype.forEach.call(box.children, function (el) { el.classList.toggle("is-on", el.id === id); });
      Array.prototype.forEach.call(pick.children, function (b) {
        var on = b.getAttribute("data-pick") === id;
        b.setAttribute("aria-selected", on);
        /* 選到的日期按鈕捲進看得到的地方；只動這一排，不用 scrollIntoView 以免整頁跟著捲 */
        if (on) pick.scrollLeft = b.offsetLeft - pick.offsetLeft - (pick.clientWidth - b.offsetWidth) / 2;
      });
    };
    pick.parentNode.addEventListener("click", function (e) {
      var b = e.target.closest("[data-pick]");
      if (b) T.showDay(b.getAttribute("data-pick"));
    });
    /* 網址帶 ?d=3-15 就直接切到那一天（PDF 行程表上的 QR code 用） */
    var qd = new URLSearchParams(location.search).get("d");
    if (qd && document.getElementById("v2-day-" + qd)) T.showDay("v2-day-" + qd);
  })();

  /* ---------- 行程頁：當天路線地圖 ----------
     那一天第一次出現在畫面上才載入 Leaflet 畫：照順序編號、虛線連起來，縮放到剛好看得到全部的點。
     手機上單指拖不動地圖（免得捲頁面時被地圖吃掉），兩指縮放或按右上角＋－ */
  (function () {
    var els = document.querySelectorAll(".droute-map");
    if (!els.length || !("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        leaflet(function () { draw(e.target); });
      });
    });
    [].forEach.call(els, function (el) { io.observe(el); });
    function draw(el) {
      var L = window.L, ll = JSON.parse(el.getAttribute("data-ll")), coarse = window.matchMedia("(pointer:coarse)").matches;
      var m = L.map(el, { zoomControl: false, attributionControl: false, scrollWheelZoom: false, dragging: !coarse, tap: false });
      L.control.attribution({ position: "bottomright", prefix: false }).addTo(m);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>' }).addTo(m);
      L.control.zoom({ position: "topright" }).addTo(m);
      L.polyline(ll, { className: "pm-line", weight: 3, dashArray: "6 7", interactive: false }).addTo(m);
      /* 右邊多留 64px 給右上角的＋－，圖釘才不會被蓋住；左邊留給錯開的圖釘、下面留給 OpenStreetMap 字樣 */
      m.fitBounds(ll, { paddingTopLeft: [44, 30], paddingBottomRight: [64, 36], maxZoom: 16 });
      /* 畫面上跟前面某一站的圖釘距離不到 24px（例如 PARCO 跟寶可夢中心同一棟）就往左下錯開，不然數字疊在一起看不到 */
      var px = ll.map(function (p) { return m.latLngToContainerPoint(p); });
      ll.forEach(function (p, i) {
        var near = px.slice(0, i).some(function (q) { return q.distanceTo(px[i]) < 24; });
        L.marker(p, { icon: L.divIcon({ className: "pm is-on", html: "<span>" + (i + 1) + "</span>", iconSize: [28, 28], iconAnchor: near ? [36, 2] : [14, 14] }), keyboard: false, interactive: false }).addTo(m);
      });
    }
  })();

  /* 行程頁的地圖框切換「路線｜逛街」。從別處跳到這張示意圖（data-jump="v2-map-…"）就先切到逛街 */
  (function () {
    function pick(box, k) {
      [].forEach.call(box.querySelectorAll("[data-msw]"), function (b) { b.setAttribute("aria-selected", String(b.getAttribute("data-msw") === k)); });
      [].forEach.call(box.querySelectorAll(".mapsw-p"), function (p) { p.hidden = p.getAttribute("data-p") !== k; });
    }
    document.addEventListener("click", function (e) {
      var b = e.target.closest("[data-msw]");
      if (b) return pick(b.closest(".mapsw"), b.getAttribute("data-msw"));
      var j = e.target.closest('[data-jump^="v2-map-"]'), box = j && document.getElementById(j.getAttribute("data-jump"));
      if (box && box.classList.contains("mapsw")) pick(box, "w");
    }, true);
  })();

  /* ---------- 行程頁：匯出 PDF 行程表 ----------
     「🖨 匯出 PDF 行程表」開一個小視窗選版型、要印哪些、哪幾天；按「產生 PDF」在頁面最後面組一份只在列印時出現的 #pbook，
     叫出瀏覽器的列印（目的地選「另存為 PDF」）。每天的 QR code 用 assets/qrgen.js（第一次才載入），網址 ?d=3-15#itinerary 打開就是那一天。 */
  (function () {
    var btn = document.querySelector(".pdf-open");
    if (!btn) return;
    var it = T.itinerary, L = it.pdf, dlg = null;
    function opt(name, val, label, on, type) {
      return '<label class="pdf-o"><input type="' + (type || "checkbox") + '" name="' + name + '" value="' + val + '"' + (on ? " checked" : "") + "> " + label + "</label>";
    }
    function open() {
      if (!dlg) {
        dlg = document.createElement("dialog");
        dlg.className = "pdfdlg";
        dlg.innerHTML = '<form method="dialog"><h3>' + L.title + "</h3>" +
          "<fieldset><legend>" + L.layout + "</legend>" + opt("lay", "one", L.one, true, "radio") + opt("lay", "compact", L.compact, false, "radio") + "</fieldset>" +
          "<fieldset><legend>" + L.parts + "</legend>" + ["cover", "summary", "plan", "route", "detail", "qr"].map(function (k) { return opt("part", k, L[k], true); }).join("") + "</fieldset>" +
          (ME ? "<fieldset><legend>" + L.range + "</legend>" + opt("range", "mine", L.mine, true, "radio") + opt("range", "all", L.all, false, "radio") + "</fieldset>" : "") +
          '<p class="fine">' + L.hint + '</p><div class="pdf-b"><button value="cancel" class="pdf-x">' + L.cancel + '</button><button value="go" class="pdf-go">' + L.go + "</button></div></form>";
        document.body.appendChild(dlg);
        dlg.addEventListener("close", function () { if (dlg.returnValue === "go") make(); });
      }
      dlg.returnValue = "";
      dlg.showModal();
    }
    function make() {
      var f = dlg.querySelector("form"), parts = {};
      [].forEach.call(f.querySelectorAll('[name="part"]:checked'), function (x) { parts[x.value] = true; });
      var lay = f.querySelector('[name="lay"]:checked').value, mine = !!f.querySelector('[name="range"][value="mine"]:checked');
      function go() { build(lay, parts, mine); }
      if (parts.qr && !window.qrSvg) {
        var s = document.createElement("script");
        s.src = "assets/qrgen.js?" + T.ver;
        s.onload = go;
        s.onerror = function () { parts.qr = false; go(); };
        document.body.appendChild(s);
      } else go();
    }
    function build(lay, parts, mine) {
      var H = T.overview.hero, base = location.origin + location.pathname;
      var days = it.days.map(function (d, i) { return { d: d, i: i }; }).filter(function (x) { return !mine || mineDay(x.i); });
      var html = (parts.cover ? '<section class="pb-cover"><img src="assets/hero-art.svg" alt=""><h1>' + H.title + '</h1><p class="pb-dates">' + H.dates + "</p><p>" + H.line + "</p>" +
          (ME ? '<p class="pb-team">' + ME.name + "</p>" : "") + "</section>" : "") +
        (parts.summary ? '<section class="pb-sum"><h2>' + L.summary + "</h2><table><tbody>" + each(days, function (x) {
          var d = x.d;
          return "<tr><th>" + d.date + "（" + d.wd + "）</th><td>" + d.title + (d.choice ? " " + d.choice : "") + "</td><td>" + chainText(d) + "</td><td>" + (d.stay || "—") + "</td></tr>";
        }) + "</tbody></table></section>" : "") +
        each(days, function (x) {
          var d = x.d, s = dstops(d);
          return '<section class="pb-day"><header><span class="pb-d">' + d.date + "（" + d.wd + "）・" + (x.i + 1) + "日目</span><h2>" + d.title + (d.choice ? " " + d.choice : "") + "</h2>" +
            '<span class="pb-crew">' + d.crew.map(function (c) { return group(c).tag; }).join("・") + "</span></header>" +
            '<div class="pb-body"><div class="pb-main">' +
            (parts.plan && d.plan && d.plan.length ? '<ol class="pb-plan">' + each(d.plan, function (p) {
              return "<li" + (mineItem(p, d) ? "" : ' class="is-off"') + '><span class="pb-t">' + (p.t || "") + "</span><span>" + (p.way ? it.ways[p.way] + "：" : "") + p.text + (legInfo(p, d) ? "（" + legInfo(p, d) + "）" : "") + (p.note ? "，" + p.note : "") + "</span></li>";
            }) + "</ol>" : "") +
            (parts.route && s.length > 1 ? '<p class="pb-route"><b>' + it.route.title + "</b>" + each(s, function (y, k) { return (k ? " → " : "　") + (k + 1) + ". " + y.n; }) + "</p>" : "") +
            (parts.detail && d.detail ? '<div class="pb-detail">' + d.detail + "</div>" : "") +
            '<p class="pb-night">' + L.stay + "：" + d.night + "</p></div>" +
            (parts.qr && window.qrSvg ? '<figure class="pb-qr">' + window.qrSvg(base + "?d=" + d.date.replace("/", "-") + "#itinerary") + "<figcaption>" + L.qrNote + "</figcaption></figure>" : "") +
            "</div></section>";
        });
      var box = document.getElementById("pbook");
      if (!box) { box = document.createElement("div"); box.id = "pbook"; document.body.appendChild(box); }
      box.className = lay === "one" ? "is-one" : "is-compact";
      box.innerHTML = html;
      document.body.classList.add("is-pbook");
      /* 封面插畫載好再叫列印，不然 PDF 裡會是空白 */
      var img = box.querySelector("img");
      if (img && !img.complete) img.onload = img.onerror = function () { window.print(); }; else window.print();
    }
    window.addEventListener("afterprint", function () { document.body.classList.remove("is-pbook"); });
    btn.addEventListener("click", function () { document.body.classList.remove("is-pbook"); open(); });
  })();

  /* ---------- 首頁「想逛／想吃」點卡片跳出的小卡 ----------
     把美食頁、逛街頁上那家的卡複製一份放進來（手機從下面滑出），內容跟那頁一模一樣，不用另外維護。
     小卡裡的按鈕（想吃、想逛、我要買、商場子頁）是幫忙按原本那張卡的同一顆；那頁重畫了，小卡跟著換新。
     find：每次都重新找原本那張卡；root：那頁的外框，看它有沒有重畫；href、jump、after：「到那頁看」怎麼去 */
  function cardPop(find, root, href, jump, label, after) {
    var Q = T.overview.prepQuick, dlg = cardPop.dlg, wait = 0;
    if (!dlg) {
      dlg = cardPop.dlg = document.createElement("dialog");
      dlg.className = "teampick qpop";
      dlg.innerHTML = '<div class="tp-in"><div class="qp-card"></div><div class="qp-acts"><a class="sp-go qp-page"></a><button type="button" class="tp-all qp-x">' + Q.popX + "</button></div></div>";
      document.body.appendChild(dlg);
      /* 原本那張卡裡同一個位置的東西 */
      dlg._orig = function (el) {
        var path = [], o;
        for (o = el; o && o !== dlg._copy; o = o.parentNode) path.unshift([].indexOf.call(o.parentNode.children, o));
        if (!o) return null;
        o = dlg._src;
        path.forEach(function (i) { o = o && o.children[i]; });
        return o;
      };
      dlg.addEventListener("click", function (e) {
        var t = e.target, b, o, pw = "";
        if (t === dlg || t.closest(".qp-x")) { dlg.close(); return; }
        if (t.closest(".qp-page")) { dlg.close(); if (dlg._after) setTimeout(dlg._after, 350); return; }
        /* 頁內連結（我們的地圖、退稅說明）：關掉小卡讓它換頁；開新分頁的照常 */
        if (t.closest("a[href]")) { if (!t.closest('a[target="_blank"]')) dlg.close(); return; }
        b = t.closest("button");
        if (!b || !dlg._copy || !dlg._copy.contains(b)) {
          /* 小卡本身是收合卡的話，點標題不要收起來 */
          if ((o = t.closest("summary")) && o.parentNode === dlg._copy) e.preventDefault();
          return;
        }
        e.preventDefault();
        o = dlg._orig(b);
        if (!o) return;
        /* 還沒選家庭、沒有密碼：到那頁，那裡會請他選或輸入 */
        try { pw = localStorage.getItem("nagoya2027.pass") || ""; } catch (x) {}
        /* 會寫回 Notion 的（想吃、想逛、我要買、買了）才要密碼 */
        if (b.matches(".sp-go,.sp-bought")) { if (!FAM || !pw) { dlg.close(); location.hash = dlg._href; } else b.disabled = true; }
        o.click();
      });
      /* 小卡裡打開、收起裡面的卡：原本那張也跟著，重畫時不會跳回去 */
      dlg.addEventListener("toggle", function (e) {
        var o = e.target !== dlg._copy && dlg._orig(e.target);
        if (o && o.open !== e.target.open) o.open = e.target.open;
      }, true);
      dlg.addEventListener("close", function () { if (dlg._ob) dlg._ob.disconnect(); });
    }
    function fill() {
      var s = find(), k, top = dlg.scrollTop;
      dlg._src = s;
      if (!s) { dlg.close(); return; }
      k = s.cloneNode(true);
      k.removeAttribute("id");
      [].forEach.call(k.querySelectorAll("[id]"), function (x) { x.removeAttribute("id"); });
      k.classList.remove("is-new");
      if (k.tagName === "DETAILS") k.open = true;
      dlg.querySelector(".qp-card").innerHTML = "";
      dlg.querySelector(".qp-card").appendChild(k);
      dlg._copy = k;
      dlg.scrollTop = top;
    }
    var a = dlg.querySelector(".qp-page");
    a.setAttribute("href", href);
    if (jump) a.setAttribute("data-jump", jump); else a.removeAttribute("data-jump");
    a.textContent = label;
    dlg._href = href; dlg._after = after;
    if (dlg._ob) dlg._ob.disconnect();
    fill();
    if (!dlg._src) { location.hash = href; return; }
    dlg._ob = new MutationObserver(function () { clearTimeout(wait); wait = setTimeout(fill, 30); });
    dlg._ob.observe(root, { childList: true, subtree: true });
    if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", ""); }
    dlg.scrollTop = 0;
  }

  /* ---------- 美食：每一餐＋候選餐廳 ----------
     餐在 Notion「用餐」表，候選餐廳是「地點」表類型「美食」的那些；「想吃」一家一票，寫回地點表（/api/places 的 eat），密碼跟購物頁同一組。
     附近候選：午餐看當天走的地方（不算住處），晚餐看當天最後待的那個城市（含住處），3 公里內的；有人想吃的在前，再照距離排 */
  (function () {
    var box = document.getElementById("fd");
    if (!box) return;
    if (T.guest) { box.innerHTML = lockCard(); return; }
    var F = T.food, S = T.coupons.shopping, me = FAM ? FAM.adults : null, PK = "nagoya2027.pass", city = "", date = "", eat = "", kind = "", mine = false, msg = "", pending = null, openM = {};
    function all() { return T.transport.places.list.filter(function (p) { return p.food; }); }
    function info(n) { return T.transport.places.list.filter(function (p) { return p.name === n; })[0] || {}; }
    function wants(p) { return p.food.want.indexOf(me) >= 0; }
    function far(k) { return k < 1 ? Math.max(10, Math.round(k * 100) * 10) + " 公尺" : k.toFixed(1) + " 公里"; }
    function day(m) { return T.itinerary.days.filter(function (d) { return d.date === m.date; })[0] || {}; }
    function near(m) {
      var ps = dstops(day(m)), last = ps.length ? info(ps[ps.length - 1].n).city : "";
      ps = ps.filter(function (s) { var i = info(s.n); return m.meal === "晚餐" ? i.city === last : i.type !== "住宿"; });
      return all().filter(function (p) { return p.ll; }).map(function (p) {
        var o = { p: p, k: Infinity };
        ps.forEach(function (s) { var k = km(s.ll, p.ll); if (k < o.k) { o.k = k; o.s = s.n; } });
        return o;
      }).filter(function (o) { return o.k <= 3; }).sort(function (a, b) { return b.p.food.want.length - a.p.food.want.length || a.k - b.k; });
    }
    /* 連續的日期寫成一段：3/17–3/22 */
    function spans(l) {
      var ds = T.itinerary.days.map(function (d) { return d.date; }), out = [];
      l.forEach(function (x) { var o = out[out.length - 1], i = ds.indexOf(x); if (o && i === o[1] + 1) o[1] = i; else out.push([i, i]); });
      return out.map(function (o) { return ds[o[0]] + (o[1] > o[0] ? "–" + ds[o[1]] : ""); }).join("、");
    }
    function mealRow(m) {
      var key = m.date + m.meal, ns = m.at.length || m.note ? [] : near(m);
      return '<div class="fd-m' + (m.at.length ? " is-set" : "") + '"><b class="fd-k">' + m.meal + '</b><div class="fd-v">' +
        (m.at.length ? each(m.at, function (p) {
          return '<span class="fd-n">' + (all().some(function (x) { return x.food.id === p.id; }) ? '<a href="#food" data-jump="fd-' + attr(p.id) + '">' + p.n + "</a>" : p.n) +
            '<a class="sp-tmap" href="' + attr("https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(p.q)) + '" target="_blank" rel="noopener noreferrer">' + F.nav + "</a>" + marketBtn([p]) + "</span>";
        }) : m.note ? "" : '<span class="fd-open">' + F.open + "</span>") +
        (m.book ? '<span class="fd-bk' + (m.book === "要訂位" ? " is-todo" : "") + '">' + (F.book[m.book] || m.book) + "</span>" : "") + (m.note ? '<span class="fd-nt">' + m.note + "</span>" : "") +
        (m.at.length || m.note ? "" : !ns.length ? '<span class="fd-nt">' + F.nearNone + "</span>" :
          '<details data-meal="' + attr(key) + '"' + (openM[key] ? " open" : "") + "><summary>" + F.near.replace("{n}", ns.length) + "</summary><ul>" + each(ns, function (o) {
            var w = o.p.food.want.length;
            return '<li><a href="#food" data-jump="fd-' + attr(o.p.food.id) + '">' + o.p.name + "</a><small>" + (w ? "<b>" + F.wantN.replace("{n}", w) + "</b>・" : "") + F.from.replace("{n}", o.s).replace("{d}", far(o.k)) + "</small></li>";
          }) + "</ul></details>") + "</div></div>";
    }
    function card(p, way) {
      var f = p.food, id = attr(f.id), q = p.q || p.name, on = wants(p);
      var set = (T.meals || []).filter(function (m) { return m.at.some(function (x) { return x.id === f.id; }); }).map(function (m) { return m.date + " " + m.meal; });
      return '<div class="fd-c' + (on ? " is-mine" : "") + '" id="fd-' + id + '"><span class="fd-ph">' + (f.img ? '<img src="' + attr(f.img) + '" alt="" loading="lazy" referrerpolicy="no-referrer" data-zoom="" onerror="this.remove()">' : "") + "</span>" +
        '<div class="fd-b"><p class="sp-name">' + p.name + '<span class="sp-cat">' + p.city + "</span>" + each(f.kinds || [], function (k) { return '<span class="sp-cat">' + icon(k) + "</span>"; }) + "</p>" +
        '<dl class="fd-dl">' + each(F.rows, function (r) { return f[r[0]] ? "<div><dt>" + r[1] + "</dt><dd>" + f[r[0]] + "</dd></div>" : ""; }) + "</dl>" +
        (p.note ? '<p class="fd-nt">' + p.note + "</p>" : "") +
        (set.length ? '<p class="fd-way is-set">✓ ' + F.picked.replace("{d}", set.join("、")) + "</p>" : way ? '<p class="fd-way">📅 ' + F.way.replace("{d}", spans(way)) + "</p>" : "") +
        (f.want.length ? '<p class="sp-wants">' + F.wantOf + f.want.join("、") + "</p>" : "") +
        '<div class="sp-acts">' + (me ? '<button type="button" class="sp-go" data-eat="' + id + '" aria-pressed="' + on + '">' + (on ? F.wantOn : F.want) + "</button>" : "") +
        (p.ll ? '<a class="sp-map" href="#map" data-mapgo="' + attr(p.name.replace(/<[^>]+>/g, "")) + '">' + F.tripMap + "</a>" : "") +
        '<a class="sp-map" href="https://www.google.com/maps/search/?api=1&amp;query=' + encodeURIComponent(q) + '" target="_blank" rel="noopener noreferrer">' + F.map + "</a>" +
        (f.site ? '<a class="sp-map" href="' + attr(f.site) + '" target="_blank" rel="noopener noreferrer">' + F.site + " ↗</a>" : "") + "</div></div></div>";
    }
    /* 按鈕前面的圖示（trip-data.js 的 food.icon）；Notion 新加的類型沒有圖示就只有字 */
    function icon(k) { return (F.icon[k] ? F.icon[k] + " " : "") + k; }
    function row(lab, key, cur, opts) {
      return '<div class="pl-city sp-filter"><span class="sp-flab">' + lab + "</span>" + each([["", F.all]].concat(opts), function (o) {
        return '<button type="button" data-' + key + '="' + attr(o[0]) + '" aria-pressed="' + (o[0] === cur) + '"' + (o[2] ? ' class="is-off"' : "") + ">" + o[1] + "</button>";
      }) + "</div>";
    }
    /* 篩選跟逛街頁的店家一樣：地區、日期選了一個另一個就回到全部；正餐／小吃、類型可以再疊上去。
       日期＝那天順路（附近候選有它）或已經排在那天的；沒有店的那天顏色淡一點，"@none" 是哪天都不順路的 */
    function draw() {
      var ms = T.meals || [], days = [], way = {}, cs = [], es = [], ks = [], on = {}, list = all();
      ms.forEach(function (m) {
        if (days.indexOf(m.date) < 0) days.push(m.date);
        near(m).forEach(function (o) { var w = way[o.p.food.id] = way[o.p.food.id] || []; if (w.indexOf(m.date) < 0) w.push(m.date); });
      });
      list.forEach(function (p) {
        function put(l, v) { if (l.indexOf(v) < 0) l.push(v); }
        put(cs, p.city);
        (p.food.eat || []).forEach(function (v) { put(es, v); });
        (p.food.kinds || []).forEach(function (v) { put(ks, v); });
        var ds = on[p.food.id] = (way[p.food.id] || []).slice();
        ms.forEach(function (m) { if (m.at.some(function (x) { return x.id === p.food.id; })) put(ds, m.date); });
      });
      es.sort(function (a, b) { return Object.keys(F.icon).indexOf(a) - Object.keys(F.icon).indexOf(b); });
      function fits(p) {
        var f = p.food, ds = on[f.id];
        return (!city || p.city === city) && (!date || (date === "@none" ? !ds.length : ds.indexOf(date) >= 0)) &&
          (!eat || (f.eat || []).indexOf(eat) >= 0) && (!kind || (f.kinds || []).indexOf(kind) >= 0) && (!mine || wants(p));
      }
      var left = ms.filter(function (m) { return !m.at.length && !m.note; }).length;
      var shown = list.filter(fits).map(function (p, i) { return { p: p, i: i }; })
        .sort(function (a, b) { return b.p.food.want.length - a.p.food.want.length || a.i - b.i; });
      if (ms.length) {
        box.querySelector("#fd-meals-t .sec-n").textContent = left ? F.mealsLeft.replace("{n}", left) : F.mealsDone;
        box.querySelector("#fd-meals").innerHTML = '<div class="fd-days">' + each(days, function (dt) {
        var d = day({ date: dt });
        return '<div class="fd-d' + offCls(mineDay(T.itinerary.days.indexOf(d))) + '" id="meal-' + dt.replace("/", "-") + '"><p class="fd-h"><b>' + dt + (d.wd ? "（" + d.wd + "）" : "") + "</b><span>" + (d.title || "") + "</span></p>" +
          each(ms.filter(function (m) { return m.date === dt; }), mealRow) + "</div>";
        }) + "</div>";
      }
      box.querySelector("#fd-list .sec-n").textContent = (shown.length < list.length ? shown.length + "／" : "") + F.listN.replace("{n}", list.length);
      box.querySelector("#fd-cands").innerHTML = (msg ? '<p class="sp-msg">' + msg + "</p>" : "") +
        (pending ? '<form class="sp-pass"><label>' + S.pass + '<input name="p" type="password" autocomplete="current-password"></label><button type="submit">' + S.passOk + '</button><p class="fine">' + S.passHint + "</p></form>" : "") +
        (me ? '<div class="sp-toggles"><label class="sp-hide"><input type="checkbox" data-eatmine' + (mine ? " checked" : "") + "> " + F.mine + "</label></div>" : '<p class="fine">' + F.pickFam + "</p>") +
        row(F.areaLabel, "eatcity", city, cs.map(function (c) { return [c, c]; })) +
        (ms.length ? row(F.dayLabel, "eatday", date, T.itinerary.days.map(function (d) {
          return [d.date, T.today && T.today.date === d.date ? T.placeUi.today + " " + d.date : d.date, !list.some(function (p) { return on[p.food.id].indexOf(d.date) >= 0; })];
        }).concat([["@none", F.dayNone]])) : "") +
        (es.length ? row(F.eatLabel, "eattype", eat, es.map(function (k) { return [k, icon(k)]; })) : "") +
        (ks.length ? row(F.kindLabel, "eatkind", kind, ks.map(function (k) { return [k, icon(k)]; })) : "") +
        (shown.length ? '<div class="fd-list">' + each(shown, function (o) { return card(o.p, way[o.p.food.id]); }) + "</div>" : '<p class="fine">' + (mine ? F.noneMine : F.none) + "</p>");
      homeEats();
    }
    /* 首頁（行前）「想吃哪幾家」：從我們家還沒勾的餐廳隨機挑 8 家，先一種類型一家；這次打開裡固定同一批，跟美食頁的「想吃」是同一票 */
    var eatPick = null;
    function homeEats() {
      var Q = T.overview.prepQuick, el = document.querySelector(".qb-eats"), list = all();
      if (!el) return;
      el.hidden = !list.length;
      if (el.hidden) return;
      if (!eatPick) {
        var one = [], more = [], seen = {};
        list.filter(function (p) { return !wants(p); }).map(function (p) { return { p: p, r: Math.random() }; }).sort(function (a, b) { return a.r - b.r; })
          .forEach(function (x) { var k = (x.p.food.kinds || [])[0] || ""; (seen[k] ? more : one).push(x.p.food.id); seen[k] = 1; });
        eatPick = one.concat(more).slice(0, 8);
      }
      el.innerHTML = '<span class="qi">' + EATIC + '</span><span class="qt">' + Q.eatAsk + '</span><span class="qn">' + Q.eatOf.replace("{n}", list.filter(function (p) { return p.food.want.length; }).length) + (me ? Q.eatMine.replace("{n}", list.filter(wants).length) : "") + "</span>" +
        '<span class="qb-chips">' + each(list.filter(function (p) { return eatPick.indexOf(p.food.id) >= 0; }), function (p) {
          var f = p.food, w = f.want.length, on = wants(p);
          /* 點卡片是跳出那家的小卡；只有右上角的＋才是「想吃」 */
          return '<span class="qb-chip' + (on ? " is-on" : "") + '"><a class="sp-go" href="#food" data-eatpop="fd-' + attr(f.id) + '"><span class="qb-ph" data-k="' + (F.icon[(f.kinds || [])[0]] || "🍽️") + '">' + (f.img ? '<img src="' + attr(f.img) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : "") + "</span><b>" + p.name + "</b><small>" + p.city + (w ? "・" + Q.eatN.replace("{n}", w) : "") + "</small></a>" +
            '<button type="button" class="qb-add" data-homeeat="' + attr(f.id) + '" aria-pressed="' + on + '" aria-label="' + Q.eatAdd + '">' + (on ? "✓" : "＋") + "</button></span>";
        }) + "</span>" + (msg ? '<span class="qb-msg">' + msg + "</span>" : "") + '<a class="qb-go" href="#food" data-jump="fd-list">' + Q.eatAll.replace("{n}", list.length) + "</a>";
    }
    document.addEventListener("click", function (e) {
      var b = e.target.closest("[data-homeeat]"), pw = "";
      if (!b) return;
      try { pw = localStorage.getItem(PK) || ""; } catch (x) {}
      /* 還沒選家庭、沒有密碼：到美食頁，那裡會請他選或輸入 */
      if (!me || !pw) location.hash = "#food";
      if (!me) return;
      b.disabled = true;
      send(b.getAttribute("data-homeeat"), b.getAttribute("aria-pressed") !== "true");
    });
    /* 首頁「想吃」點餐廳：跳出那家的小卡（跟美食頁那張一樣）。那家被美食頁的篩選擋掉的話先清掉，小卡和「到美食頁看」才找得到 */
    document.addEventListener("click", function (e) {
      var a = e.target.closest("[data-eatpop]"), id;
      if (!a) return;
      e.preventDefault();
      if (city || date || eat || kind || mine) { city = date = eat = kind = ""; mine = false; draw(); }
      id = a.getAttribute("data-eatpop");
      cardPop(function () { return document.getElementById(id); }, box, "#food", id, T.overview.prepQuick.popFood, function () {
        var c = document.getElementById(id);
        if (c) { c.classList.add("is-new"); setTimeout(function () { c.classList.remove("is-new"); }, 3500); }
      });
    });
    function send(id, on) {
      var pass = "";
      try { pass = localStorage.getItem(PK) || ""; } catch (e) {}
      if (!pass) { pending = [id, on]; draw(); box.querySelector(".sp-pass").scrollIntoView({ block: "center" }); return; }
      fetch("api/places", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "eat", id: id, on: on, pass: pass, family: me }) })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }); })
        .then(function (r) {
          if (r.status === 401) { try { localStorage.removeItem(PK); } catch (e) {} pending = [id, on]; msg = S.passWrong; draw(); box.querySelector(".sp-pass").scrollIntoView({ block: "center" }); return; }
          if (!r.ok || !r.j.item) throw new Error(r.j.error || "fail");
          all().forEach(function (p) { if (p.food.id === id) p.food.want = r.j.item.food.want; });
          msg = ""; draw();
        })
        .catch(function (e) { console.error("eat_send_failed", e.message); msg = F.fail; draw(); if (box.offsetParent && location.hash === "#food") box.querySelector(".sp-msg").scrollIntoView({ block: "center" }); });
    }
    box.addEventListener("click", function (e) {
      var b;
      if ((b = e.target.closest("[data-eat]"))) { b.disabled = true; send(b.getAttribute("data-eat"), b.getAttribute("aria-pressed") !== "true"); return; }
      if ((b = e.target.closest("[data-eatcity]"))) { city = b.getAttribute("data-eatcity"); date = ""; draw(); return; }
      if ((b = e.target.closest("[data-eatday]"))) { date = b.getAttribute("data-eatday"); city = ""; draw(); return; }
      if ((b = e.target.closest("[data-eattype]"))) { eat = b.getAttribute("data-eattype"); draw(); return; }
      if ((b = e.target.closest("[data-eatkind]"))) { kind = b.getAttribute("data-eatkind"); draw(); return; }
      /* 從每一餐點餐廳：卡片被篩選擋掉的話先清掉篩選，捲過去由 app.js 的 data-jump 做 */
      if (e.target.closest('[data-jump^="fd-"]') && (city || date || eat || kind || mine)) { city = date = eat = kind = ""; mine = false; draw(); }
    });
    box.addEventListener("change", function (e) { if (e.target.hasAttribute("data-eatmine")) { mine = e.target.checked; draw(); } });
    box.addEventListener("toggle", function (e) { var k = e.target.getAttribute("data-meal"); if (k) openM[k] = e.target.open; }, true);
    box.addEventListener("submit", function (e) {
      e.preventDefault();
      var p = e.target.elements.namedItem("p").value.trim(), job = pending;
      if (!p) return;
      try { localStorage.setItem(PK, p); } catch (x) {}
      pending = null; msg = "";
      if (job) send(job[0], job[1]);
    });
    draw();
  })();

  /* ---------- 待購清單 ----------
     先畫 notion-data.js 裡的內容（離線也看得到），再問 /api/shopping 拿即時的；問得到才出現「我要買」與推薦表單。
     「我要買」和推薦會寫回 Notion（Cloudflare 後端用它保管的金鑰寫，網站本身沒有金鑰），要家庭密碼，密碼記在這支手機上。
     「已買」只記在這支手機上（nagoya2027.bought），不共用。網站還在 GitHub Pages 時沒有後端，「我要買」改成打開 Notion 那一列。 */
  (function () {
    var box = document.getElementById("sp");
    if (!box) return;
    if (T.guest) { box.innerHTML = lockCard(); return; }
    /* 篩選：分類、店家各自可以多選（都沒選＝全部）；「我們家要買的」「隱藏已買」各自獨立，跟分類一起套用。
       這些只管待購清單；看店家時另外一組（goOnly 我們家想逛的、buyOnly 有我們家要買的、hideNoGo 隱藏沒人想逛的），篩的是店，不是卡片裡的商品 */
    var S = T.coupons.shopping, items = S.list.slice(), live = false, planData = {}, planDlg = null, mallTab = {}, cats = [], shops = [], shopOpts = [], catOpts = [], mineOnly = false, hideMine = false, hideBought = false, hideNobody = false, goOnly = false, buyOnly = false, hideNoGo = false, byShop = true, openShops = {}, dist = {}, distBr = {}, distMiss = {}, distMsg = "", area = "", day = "", home = "", kind = "", pending = null, msg = "", savedAt = 0, stale = false;
    var me = FAM ? FAM.adults : null, BK = "nagoya2027.bought", PK = "nagoya2027.pass", bought = {};
    try { bought = JSON.parse(localStorage.getItem(BK)) || {}; } catch (e) {}
    /* 「照商場分」關掉：商場不包著店家，全部排成一排。記在這支手機 */
    var UK = "nagoya2027.shopflat", flat = false;
    try { flat = localStorage.getItem(UK) === "1"; } catch (e) {}
    function pass() { try { return localStorage.getItem(PK) || ""; } catch (e) { return ""; } }
    /* 上傳前把照片縮到長邊 1280 像素、轉成 JPEG（約 200–400KB），回傳 { name, type, data: base64 }；沒選照片回傳 null */
    function shrink(file) { return shrinkPhoto(file, 1280); }
    function plain(h) { return String(h || "").replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&"); }
    /* 已買：有後端時存在 Notion「已買的家庭」（家人都看得到）；沒有後端時退回只記在這支手機上 */
    function isBought(x) { return live && me ? (x.got || []).indexOf(me) >= 0 : !!bought[x.id]; }
    /* 「12/7 新增」：用 Notion 的建立時間，照手機的時區算日期 */
    function addedOf(x) {
      var d = x.added ? new Date(x.added) : null;
      return d && !isNaN(d) ? (d.getMonth() + 1) + "/" + d.getDate() + " " + S.added : "";
    }
    /* 備註拆成一條一條：遇到換行、「。」「；」就分行（x.note 已經跳脫過，換行是 <br>） */
    function noteLines(h) {
      var ls = String(h || "").split(/<br>|。|；/).map(function (l) { return l.trim(); }).filter(Boolean);
      return ls.length ? '<ul class="sp-note">' + each(ls, function (l) { return "<li>" + l + "</li>"; }) + "</ul>" : "";
    }
    function card(x) {
      var mine = me && x.want.indexOf(me) >= 0, done = isBought(x), got = x.got || [];
      var want = x.want.length ? S.wantOf + x.want.map(function (f) { return got.indexOf(f) >= 0 ? f + " ✓" : f; }).join("、") + "（" + x.want.length + " " + S.fams + "）" : S.wantNone;
      /* 店家、價格、哪天買是一排小標籤；推薦人、新增日期放卡片底部的淡色小字 */
      var tags = [(x.shop || []).length ? "🏪 " + x.shop.join("、") : "", x.price ? "💴 ¥" + x.price.toLocaleString("ja-JP") : "", x.date ? "📅 " + x.date : ""].filter(Boolean);
      var foot = [x.by ? S.by + "：" + x.by : "", addedOf(x)].filter(Boolean).join(" · ");
      var zl = JSON.stringify((x.imgs || []).map(function (m) { return m.url; })), many = (x.imgs || []).length > 1;
      var wantBtn = !me ? "" : live ? '<button type="button" class="sp-want" data-id="' + attr(x.id) + '" aria-pressed="' + !!mine + '">' + S.wantBtn + "</button>"
        : '<a class="sp-want" href="https://www.notion.so/' + attr(x.id.replace(/-/g, "")) + '" target="_blank" rel="noopener noreferrer">' + S.wantBtn + " ↗</a>";
      return '<div' + (byShop ? "" : ' id="sp-i-' + attr(x.id) + '"') + ' class="sp-card' + (mine ? " is-mine" : "") + (done ? " is-bought" : "") + '">' +
        (x.img ? '<span class="sp-imgw' + (many ? " is-many" : "") + '"><img class="sp-img" src="' + attr(x.img) + '" alt="" loading="lazy" referrerpolicy="no-referrer" data-zoom="" data-zoom-list="' + attr(zl) + '">' +
          (many ? '<span class="sp-more" role="button" data-zoom="' + attr(x.img) + '" data-zoom-list="' + attr(zl) + '">' + S.morePics.replace("{n}", x.imgs.length) + "</span>" : "") + "</span>" : "") +
        '<div class="sp-body"><p class="sp-name">' + x.name + '<span class="sp-cat">' + attr(x.cat) + "</span></p>" +
        (x.ja ? '<p class="sp-ja" lang="ja">' + attr(x.ja) + "</p>" : "") +
        (tags.length ? '<p class="sp-tags">' + each(tags, function (t) { return '<span class="sp-tag">' + t + "</span>"; }) + "</p>" : "") + noteLines(x.note) +
        '<p class="sp-wants">' + want + "</p>" + (foot ? '<p class="sp-foot">' + foot + "</p>" : "") + '<div class="sp-act">' + wantBtn +
        '<button type="button" class="sp-staff"' + big(x.ja || plain(x.name), S.staffPre, plain(x.name)) + (x.img ? ' data-big-img="' + attr(x.img) + '"' : "") + ">" + S.staff + " ⤢</button>" +
        (x.url ? '<a class="sp-link" href="' + attr(x.url) + '" target="_blank" rel="noopener noreferrer" aria-label="商品頁">↗</a>' : "") +
        (live && me ? '<button type="button" class="sp-editb" data-id="' + attr(x.id) + '">' + S.editBtn + "</button>" : "") +
        /* 已買的才有「記帳」：按了打開記帳視窗（金額先帶參考價格，可以記幫別家代購的份數） */
        (live && me && done && T.ledgerOpen ? '<button type="button" class="sp-rec" data-id="' + attr(x.id) + '">' + S.recBtn + "</button>" : "") +
        '<button type="button" class="sp-bought" data-id="' + attr(x.id) + '" aria-pressed="' + done + '">' + (done ? "✓ " : "") + S.bought + "</button></div></div></div>";
    }
    /* 表單欄位：新增時 v 是空的，修改時 v 是那一樣商品（帶入原本的內容，有圖就先顯示） */
    function fields(v) {
      var F = S.f, shops = v.shop || [];
      return '<div class="sp-photo"><span class="sp-plab">' + F.photo + '</span><span class="sp-ptip">' + S.aiTip + "</span>" +
          '<div class="sp-thumbs">' + each(v.imgs || [], function (m) {
            return '<span class="sp-th" data-from="' + m.from + '" data-i="' + (m.i == null ? "" : m.i) + '"><img src="' + attr(m.url) + '" alt="" referrerpolicy="no-referrer" data-zoom="">' +
              (m.from === "cover" ? "" : '<button type="button" class="sp-thx" aria-label="' + attr(S.photoDel) + '">✕</button>') + "</span>";
          }) + '<span class="sp-new"></span></div>' +
          '<div class="sp-prow"><label class="sp-pick"><input name="photo" type="file" accept="image/*" multiple><span class="sp-pbtn">' + ((v.imgs || []).length ? S.photoMore : S.photoPick) + "</span></label></div>" +
          '<p class="fine sp-ai" hidden></p></div>' +
        '<label>' + F.name + '<input name="name" maxlength="60" required value="' + attr(plain(v.name || "")) + '"></label>' +
        '<label>' + F.ja + '<input name="ja" maxlength="80" lang="ja" value="' + attr(v.ja || "") + '"></label>' +
        /* 分類和哪裡買長得一樣（一排按鈕＋打字新增）：分類只能選一個（radio），哪裡買可以複選（checkbox） */
        '<fieldset class="sp-shops sp-cats"><legend>' + F.cat + "</legend>" + each(catChoices(), function (c) {
          return '<label class="sp-chip"><input type="radio" name="cat" value="' + attr(c) + '"' + (c === v.cat ? " checked" : "") + "><span>" + c + "</span></label>";
        }) + '<input name="catNew" maxlength="20" placeholder="' + attr(F.catNew) + '"></fieldset>' +
        '<label>' + F.date + '<select name="date"><option value=""></option>' + each(T.itinerary.days, function (d) { return "<option" + (d.date === v.date ? " selected" : "") + ">" + d.date + "</option>"; }) + "</select></label>" +
        '<fieldset class="sp-shops"><legend>' + F.shop + "</legend>" + each(shopChoices(), function (s) {
          return '<label class="sp-chip"><input type="checkbox" name="shopPick" value="' + attr(s) + '"' + (shops.indexOf(s) >= 0 ? " checked" : "") + "><span>" + s + "</span></label>";
        }) + '<input name="shopNew" maxlength="30" placeholder="' + attr(F.shopNew) + '"></fieldset>' +
        '<label>' + F.price + '<input name="price" type="number" inputmode="numeric" min="0" step="1" value="' + attr(v.price || "") + '"></label>' +
        '<label>' + F.note + '<input name="note" maxlength="100" value="' + attr(plain(v.note || "")) + '"></label>' +
        '<label>' + F.url + '<input name="url" type="url" inputmode="url" placeholder="https://" value="' + attr(v.url || "") + '"></label>';
    }
    function form() {
      return '<details class="sp-add"><summary>' + S.add + '</summary><form class="sp-form">' + fields({}) +
        '<label class="sp-also"><input name="want" type="checkbox" checked>' + S.addAlso + "</label>" +
        '<button type="submit">' + S.addSend + "</button></form></details>";
    }
    /* 表單 → 送給後端的 item（新增和修改共用） */
    function collect(f) {
      /* 用 elements.namedItem 取欄位：form.name 會拿到表單自己的 name 屬性，不是「品名」那格 */
      var el = function (n) { return f.elements.namedItem(n); };
      var picks = [].filter.call(f.querySelectorAll("input[name=shopPick]"), function (c) { return c.checked; }).map(function (c) { return plain(c.value); });
      if (el("shopNew").value.trim()) picks.push(el("shopNew").value.trim());
      return { name: el("name").value, ja: el("ja").value, cat: el("catNew").value.trim() || el("cat").value, date: el("date").value, shop: picks.join("、"),
        price: el("price").value, note: el("note").value, url: el("url").value, want: el("want") ? el("want").checked : false };
    }
    /* 選了照片（可以一次好幾張）：加進「新照片」那一排（每張可以按 ✕ 拿掉），第一張送去自動辨識。
       選好的檔案記在表單的 _photos 上，按 ✕ 就從那裡拿掉；input 本身清空，才能再選一次 */
    function photoChange(inp) {
      var f = inp.form, wrap = inp.closest(".sp-photo"), box = wrap.querySelector(".sp-new"), files = [].slice.call(inp.files || []);
      if (!files.length) return;
      f._photos = (f._photos || []).concat(files).slice(0, 6);
      drawNew(f);
      inp.value = "";
      wrap.querySelector(".sp-pbtn").textContent = S.photoMore;
      identify(f, files[0]);
    }
    function drawNew(f) {
      var box = f.querySelector(".sp-new");
      [].forEach.call(box.querySelectorAll("img"), function (im) { URL.revokeObjectURL(im.src); });
      box.innerHTML = each(f._photos || [], function (file, i) {
        return '<span class="sp-th is-new" data-n="' + i + '"><img src="' + URL.createObjectURL(file) + '" alt="" data-zoom=""><button type="button" class="sp-thx" aria-label="' + attr(S.photoDel) + '">✕</button></span>';
      });
    }
    /* 照片上的 ✕：新選的就拿掉；原本的就標成「要刪」（變淡，再按一次救回來） */
    function photoX(btn) {
      var th = btn.closest(".sp-th"), f = btn.closest("form");
      if (th.classList.contains("is-new")) { askDel(S.delNewAsk).then(function (yes) { if (yes) { f._photos.splice(+th.getAttribute("data-n"), 1); drawNew(f); } }); return; }
      /* 已經標成要刪的再按一次是救回來，不用問 */
      if (th.classList.contains("is-del")) { th.classList.remove("is-del"); return; }
      askDel(S.delPhotoAsk).then(function (yes) { if (yes) th.classList.add("is-del"); });
    }
    /* 把表單上選好的新照片都縮好，回傳陣列 */
    function shrinkAll(f) { return Promise.all((f._photos || []).map(function (file) { return shrink(file); })); }
    /* 刪除一樣商品：先跳確認視窗；刪了移到 Notion 的垃圾桶，30 天內可以救回 */
    function delItem(id) {
      if (!fresh()) return;
      askDel(S.delItemAsk).then(function (yes) {
        if (!yes) return;
        fetch("api/shopping", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "delete", id: id, pass: pass(), family: me }) })
          .then(function (r) { if (!r.ok) throw new Error("status " + r.status); return r.json(); })
          .then(function () { items = items.filter(function (x) { return x.id !== id; }); if (editDlg) editDlg.close(); draw(); })
          .catch(function (x) { console.error("shopping_delete_failed", x.message); msg = S.fail; if (editDlg) editDlg.close(); draw(); });
      });
    }
    /* 修改一樣商品：跳出視窗，欄位帶入原本的內容；換照片會換掉原本的圖。要買的家庭、已買、推薦人不會動 */
    var editDlg = null;
    function editItem(x) {
      if (!fresh()) return;
      if (!editDlg) {
        editDlg = document.createElement("dialog");
        editDlg.className = "teampick sp-editdlg";
        document.body.appendChild(editDlg);
        editDlg.addEventListener("change", function (e) { if (e.target.name === "photo") photoChange(e.target); });
        editDlg.addEventListener("click", function (e) {
          if (e.target.closest(".sp-x")) { editDlg.close(); return; }
          if (e.target.closest(".sp-del")) { delItem(editDlg._id); return; }
          var tx = e.target.closest(".sp-thx");
          if (tx) photoX(tx);
        });
      }
      editDlg.innerHTML = '<form class="tp-in sp-form sp-edit"><h2>' + S.editTitle + "</h2>" + fields(x) +
        '<div class="dbg-b lg-b"><button type="submit">' + S.editSave + '</button><button type="button" class="sp-del">' + S.delItem + '</button><button type="button" class="sp-x">' + S.editCancel + "</button></div></form>";
      editDlg._id = x.id;
      var f = editDlg.querySelector("form");
      f.addEventListener("submit", function (e) {
        e.preventDefault();
        var it = collect(f), btn = f.querySelector("button[type=submit]"), ths = [].slice.call(f.querySelectorAll(".sp-thumbs > .sp-th:not(.is-new)"));
        it.keep = {
          link: ths.some(function (t) { return t.getAttribute("data-from") === "link" && !t.classList.contains("is-del"); }),
          files: ths.filter(function (t) { return t.getAttribute("data-from") === "file" && !t.classList.contains("is-del"); }).map(function (t) { return +t.getAttribute("data-i"); })
        };
        btn.disabled = true; btn.textContent = (f._photos || []).length ? S.addPhoto : S.editSave;
        shrinkAll(f).then(function (photos) {
          if (photos.length) it.photos = photos;
          send({ action: "edit", id: x.id, item: it }, function (n) { put(n); editDlg.close(); });
        }).catch(function (er) { console.error("photo_shrink_failed", er.message); btn.disabled = false; btn.textContent = S.editSave; });
      });
      if (editDlg.showModal) editDlg.showModal(); else editDlg.setAttribute("open", "");
    }
    /* 自動辨識：選了照片就送去 /api/identify（Cloudflare Workers AI 看圖），猜品名、日文名、分類，
       只填還空著的欄位，不蓋掉自己打的字。後端沒開 AI 或辨識失敗就安靜略過，照常手動填。 */
    function identify(f, file) {
      var st = f.querySelector(".sp-ai"), el = function (n) { return f.elements.namedItem(n); };
      st.hidden = !file; st.textContent = file ? S.aiBusy : "";
      if (!file || !live) { st.hidden = true; return; }
      shrink(file).then(function (photo) {
        var pass = "";
        try { pass = localStorage.getItem("nagoya2027.pass") || ""; } catch (x) {}
        return fetch("api/identify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pass: pass, family: me, photo: photo, cats: catChoices() }) });
      }).then(function (r) {
        if (r.status === 503) { st.hidden = true; return null; }
        if (!r.ok) throw new Error("status " + r.status);
        return r.json();
      }).then(function (j) {
        if (!j) return;
        var got = 0;
        if (j.name && !el("name").value.trim()) { el("name").value = j.name; got++; }
        if (j.ja && !el("ja").value.trim()) { el("ja").value = j.ja; got++; }
        if (j.cat && !el("catNew").value.trim()) { el("cat").value = j.cat; got++; }
        st.textContent = got ? S.aiDone : S.aiNone;
      }).catch(function (x) { console.warn("identify_failed", x.message); st.textContent = S.aiNone; });
    }
    /* 新增表單的分類選項：Notion「分類」欄的全部選項（還沒讀到就用 trip-data.js 的預設），加上清單裡出現過的 */
    function catChoices() {
      var out = (catOpts.length ? catOpts : S.cats).slice();
      items.forEach(function (x) { if (x.cat && out.indexOf(x.cat) < 0) out.push(x.cat); });
      return out;
    }
    /* 新增表單的店家選項：Notion「店家」欄的全部選項，加上清單裡出現過的 */
    function shopChoices() {
      var out = shopOpts.slice();
      knownShops().forEach(function (s) { if (out.indexOf(s) < 0) out.push(s); });
      return out;
    }
    function knownShops() {
      var out = [];
      items.forEach(function (x) { (x.shop || []).forEach(function (s) { if (out.indexOf(s) < 0) out.push(s); }); });
      return out;
    }
    /* 這一樣有沒有被目前的篩選（分類、店家、我們家要買的、藏起已買、藏起沒人要買的）擋掉 */
    function passes(x) {
      if (hideBought && isBought(x)) return false;
      if (hideNobody && !x.want.length) return false;
      if (mineOnly && !(me && x.want.indexOf(me) >= 0)) return false;
      if (hideMine && me && x.want.indexOf(me) >= 0) return false;
      if (shops.length && !(x.shop || []).some(function (s) { return shops.indexOf(s) >= 0; })) return false;
      return !cats.length || cats.indexOf(x.cat) >= 0;
    }
    /* 這家店在行程的哪幾天：拿地點表的分店（店家同名，或地點本身就叫這個名字，例如名古屋站）跟「時間軸」每天連到的地點比，直線 800 公尺內就算。
       連到 3 天以上的地點是住處（每天早晚都在），分開算成「住處附近」，不然住處旁邊的店會每天都算順路。
       回傳 { br 分店, days: [{ date, n 行程的地點, m 公尺, on 行程就是排這裡, b 哪間分店 }], home: [{ n 住處, m 公尺, dates, b }] }，白天一天只留最近的那個點 */
    var trips = {}, atDays = {};
    T.itinerary.days.forEach(function (d) {
      var seen = {};
      (d.plan || []).forEach(function (p) { (p.at || []).forEach(function (a) { if (!seen[a.n]) { seen[a.n] = 1; atDays[a.n] = (atDays[a.n] || 0) + 1; } }); });
    });
    function tripOf(s) {
      if (trips[s]) return trips[s];
      /* 開在商場裡的分店列在商場卡裡，哪天順路看商場；這裡只算路邊的分店 */
      var br = places().filter(function (p) { return (p.shop === s || plain(p.name) === s) && (isMall(s) || !mallOf(p)); }), days = [], home = [];
      T.itinerary.days.forEach(function (d) {
        var best = null;
        (d.plan || []).forEach(function (p) { (p.at || []).forEach(function (a) { br.forEach(function (b) {
          if (!a.ll || !b.ll || !T.shopMeters) return;
          var m = T.shopMeters(a.ll[0], a.ll[1], b.ll[0], b.ll[1]), n = plain(a.n);
          if (m > 800) return;
          if (atDays[a.n] > 2) {
            var h = home.filter(function (x) { return x.n === n; })[0];
            if (!h) home.push(h = { n: n, m: m, dates: [], b: b });
            if (m < h.m) { h.m = m; h.b = b; }
            if (h.dates.indexOf(d.date) < 0) h.dates.push(d.date);
          } else if (!best || m < best.m) best = { date: d.date, n: n, m: m, on: n === plain(b.name), b: b };
        }); }); });
        if (best) days.push(best);
      });
      return (trips[s] = { br: br, days: days, home: home });
    }
    function tripBtns(date, n) {
      var V = S.byShop;
      return '<span class="sp-tripb">' + (date ? '<a class="sp-tmap" href="#itinerary" data-jump="v2-day-' + date.replace("/", "-") + '" aria-label="' + attr(date + " " + V.tripGo) + '">' + V.tripGo + "</a>" : "") +
        '<a class="sp-tmap" href="#map" data-mapgo="' + attr(n) + '" aria-label="' + attr(V.tripMap + "：" + n) + '">' + V.tripMap + "</a></span>";
    }
    /* 沒有照商場分的時候：這家店開在哪些商場、哪一層、行程哪天去那個商場，一個商場一行 */
    function inMalls(s) { return places().filter(function (p) { return p.shop === s && mallOf(p); }); }
    function mallLine(ps) {
      return '<span class="sp-shop-t sp-trip">' + each(ps, function (p) {
        var ds = tripOf(p.mall).days.map(function (d) { return d.date; });
        return '<span class="sp-tripl"><span class="sp-tript">' + (ds.length ? "📅 " + ds.join("、") : "📍") + " <b>" + p.mall + "</b>" + (p.floor ? " " + p.floor : "") + "</span>" + tripBtns(ds[0], plain(p.name)) + "</span>";
      }) + "</span>";
    }
    function tripLine(s) {
      var V = S.byShop, t = tripOf(s);
      if (!t.days.length && !t.home.length) return '<span class="sp-shop-t">📅 ' + (t.br.length ? V.tripNo : V.tripUnknown) + "</span>";
      /* 一行一間分店：同一個牌子不同天常常是不同分店，所以寫出分店名（去掉牌子），旁邊的「我們的地圖」打開地圖頁、停在那間的圖釘 */
      /* 同一間分店排到兩天以上（白天、住處附近一起算）就標「同一間」 */
      var on = {};
      function add(b, date) { var l = on[b.name] = on[b.name] || []; if (l.indexOf(date) < 0) l.push(date); }
      t.days.forEach(function (d) { add(d.b, d.date); });
      t.home.forEach(function (h) { h.dates.forEach(function (x) { add(h.b, x); }); });
      function line(b, date, txt) {
        var n = plain(b.name), sub = n.indexOf(s) === 0 ? n.slice(s.length).trim() : n;
        return '<span class="sp-tripl"><span class="sp-tript">' + txt.replace("{b}", sub ? "<b>" + attr(sub) + "</b>" : "").replace(" ・", " ") + "</span>" + (on[b.name].length > 1 ? '<i class="sp-same">' + V.tripSame + "</i>" : "") +
          tripBtns(date, n) + "</span>";
      }
      return '<span class="sp-shop-t sp-trip">' + each(t.days, function (d) {
        return line(d.b, d.date, d.on ? "📅 " + d.date + " " + V.tripOn : "🚶 " + d.date + " " + (d.m < 50 ? V.tripIn : V.tripNear).replace("{n}", d.n).replace("{d}", farTxt(d.m)));
      }) + each(t.home, function (h) {
        return line(h.b, h.dates[0], "🏨 " + h.dates[0] + (h.dates.length > 1 ? "–" + h.dates[h.dates.length - 1] : "") + " " + V.tripNear.replace("{n}", h.n).replace("{d}", farTxt(h.m)));
      }) + "</span>";
    }
    /* 逛街頁店家的地區、日期篩選：跟地圖頁一樣，選了一個另一個就回到全部。每一天都列，沒有店家的那天顏色淡一點；"@none" 是白天行程附近都沒有的。
       住處每天都在行程裡，算進日期會每天都有店，所以另外一排；分類是店家自己的類型（Notion「店家」表的「類型」），可以跟上面的一起選 */
    function isMall(s) { return kindsOf(s).indexOf(S.byShop.mallKind) >= 0; }
    function mallOf(p) { return p.shop && p.mall && p.mall !== p.shop && isMall(p.mall) ? p.mall : ""; }
    /* 這家的分店全都在商場裡：不另外列在「不在商場裡的店」 */
    function mallOnly(s) { return !isMall(s) && !tripOf(s).br.length && places().some(function (p) { return p.shop === s && mallOf(p); }); }
    function dayTrip(s) { return tripOf(s).days.some(function (d) { return d.date === day; }); }
    function inTrip(s) {
      var t = tripOf(s);
      if (area) return area === "@none" ? !t.br.length && !mallOnly(s) : t.br.some(function (p) { return p.city === area; });
      if (day) return day === "@none" ? !t.days.length : dayTrip(s);
      if (home) return t.home.some(function (h) { return h.n === home; });
      return true;
    }
    function tripFilters() {
      var V = S.byShop, U = T.placeUi, names = (T.stores || []).map(function (o) { return o.name; }).filter(function (s) { return S.near.skip.indexOf(s) < 0; }), cs = [], ds = {}, hs = [], ks = [], lost = false;
      names.forEach(function (s) {
        var t = tripOf(s);
        if (!t.br.length && !mallOnly(s)) lost = true;
        t.br.forEach(function (p) { if (p.city && cs.indexOf(p.city) < 0) cs.push(p.city); });
        t.days.forEach(function (d) { ds[d.date] = 1; });
        t.home.forEach(function (h) { if (hs.indexOf(h.n) < 0) hs.push(h.n); });
        kindsOf(s).forEach(function (k) { if (ks.indexOf(k) < 0) ks.push(k); });
      });
      function row(cls, lab, key, cur, list) {
        return '<div class="pl-city sp-filter ' + cls + '"><span class="sp-flab">' + lab + "</span>" + each(list, function (o) { return '<button type="button" data-' + key + '="' + attr(o[0]) + '" aria-pressed="' + (cur === o[0]) + '"' + (o[2] ? ' class="is-off"' : "") + ">" + o[1] + "</button>"; }) + "</div>";
      }
      var dates = T.itinerary.days.map(function (d) { return d.date; });
      return (cs.length ? row("", V.areaLabel, "area", area, [["", S.all]].concat(cs.map(function (c) { return [c, c]; }), lost ? [["@none", V.areaNone]] : [])) : "") +
        (dates.length ? row("", V.dayLabel, "sday", day, [["", S.all]].concat(dates.map(function (d) { return [d, T.today && T.today.date === d ? U.today + " " + d : d, !ds[d]]; }), [["@none", U.noDay]])) : "") +
        (hs.length ? row("", V.homeLabel, "home", home, [["", V.homeAny]].concat(hs.map(function (h) { return [h, h]; }))) : "") +
        (ks.length ? row("", S.catLabel, "kind", kind, [["", S.all]].concat(ks.map(function (k) { return [k, kindTxt(k)]; }))) : "");
    }
    /* 類型前面放圖示（trip-data.js 的 byShop.kindIcon）；Notion 新加的類型沒有圖示就只有字 */
    function kindTxt(k) { var i = S.byShop.kindIcon[k]; return (i ? i + " " : "") + k; }
    function kindsOf(s) { var o = (T.stores || []).filter(function (x) { return x.name === s; })[0]; return (o && o.kinds) || []; }
    function itemsAt(shown, s) { return shown.filter(function (x) { return (x.shop || []).indexOf(s) >= 0; }); }
    function mineLeft(x) { return !!me && x.want.indexOf(me) >= 0 && !isBought(x); }
    function storeOk(s) {
      var w = ((T.stores || []).filter(function (o) { return o.name === s; })[0] || {}).want || [];
      return (!goOnly || (!!me && w.indexOf(me) >= 0)) && (!hideNoGo || !!w.length) && (!buyOnly || itemsAt(items, s).some(mineLeft));
    }
    /* 要列哪幾家（篩選後）：malls 是商場和裡面的店，out 是不在商場裡的店，n 是不重複的店家數（上面「店家」按鈕的數字）。
       商場照地區、日期篩；裡面的店照「想逛」「要買」和分類篩，一家都不符合但商場自己符合（例如想逛三越），裡面的店就全部列（篩「要買」時不列） */
    function shopList() {
      var list = (T.stores || []).map(function (o) { return o.name; }), seen = {};
      knownShops().forEach(function (s) { if (list.indexOf(s) < 0) list.push(s); });
      list = list.filter(function (s) { return S.near.skip.indexOf(s) < 0; });
      function ok(s) { return storeOk(s) && (!kind || kindsOf(s).indexOf(kind) >= 0); }
      if (flat) {
        /* 開在商場裡的店，看那個商場在不在篩選的地區、日期裡 */
        list = list.filter(function (s) {
          var ms = inMalls(s).map(function (p) { return p.mall; });
          return ok(s) && (area === "@none" || day === "@none" ? inTrip(s) && ms.every(inTrip) : inTrip(s) || ms.some(inTrip));
        });
        return { malls: [], out: list, n: list.length };
      }
      var malls = list.filter(function (s) { return isMall(s) && inTrip(s); }).map(function (m) {
        var all = places().filter(function (p) { return mallOf(p) === m && S.near.skip.indexOf(p.shop) < 0; }), some = all.filter(function (p) { return ok(p.shop); });
        return { m: m, own: ok(m), br: some.length || buyOnly || !ok(m) ? some : all };
      }).filter(function (g) { return g.own || g.br.length; });
      var out = list.filter(function (s) { return !isMall(s) && !mallOnly(s) && ok(s) && inTrip(s); });
      malls.forEach(function (g) { seen[g.m] = 1; g.br.forEach(function (p) { seen[p.shop] = 1; }); });
      out.forEach(function (s) { seen[s] = 1; });
      return { malls: malls, out: out, n: Object.keys(seen).length };
    }
    /* 「南館 B1」→ { b: "南館", f: "B1", n: -1 }；「5–11F」照最低那層排；沒有樓層的（站西口、空白）n 是 null，整段當位置 */
    function floorOf(t) {
      var m = plain(t || "").match(/^(.*?)\s*(B?)(\d+)((?:[–~-]\d+)?F?)$/);
      return m ? { b: m[1], f: m[2] + m[3] + m[4], n: m[2] ? -m[3] : +m[3] } : { b: "", f: t || S.byShop.floorNone, n: null };
    }
    /* 一張平面圖：先顯示設定的範圍（圖載好才知道長寬，見 planFit），點一下放大到原圖大小、可以拖著看，再點縮回來。
       框是百分比，有 key 的可以點（打開那家店的卡片） */
    function planFig(f, boxes) {
      return '<div class="fp" data-c="' + f.c.join(",") + '"><div class="fp-in"><img src="' + attr(f.src) + '" alt="' + attr(f.f) + '" referrerpolicy="no-referrer">' + each(boxes, function (b) {
        var at = ' style="left:' + b.r[0] + "%;top:" + b.r[1] + "%;width:" + b.r[2] + "%;height:" + b.r[3] + '%"', cls = "fp-box" + (b.hot ? " is-on" : "");
        return b.key ? '<button type="button" class="' + cls + '" data-stop="' + attr(b.key) + '" aria-label="' + attr(b.name) + '"' + at + ">" + (b.no ? "<i>" + b.no + "</i>" : "") + "</button>" : '<span class="' + cls + '"' + at + "></span>";
      }) + "</div></div>";
    }
    function planHtml(m) {
      var V = S.byShop, d = planData[m], f = d.plans.filter(function (x) { return x.f === d.f; })[0] || d.plans[0], bs = d.boxes.filter(function (b) { return b.f === f.f; }), blds = [];
      d.plans.forEach(function (x) { var n = floorOf(x.f).b; if (blds.indexOf(n) < 0) blds.push(n); });
      return '<button type="button" class="fp-x" aria-label="' + attr(V.planX) + '">✕</button><p class="sp-floors-h">' + (d.one || d.mall || m) + " " + f.f + '</p><p class="fine">' + (d.one ? V.planTip1 : bs.length ? d.tip || V.planTip : V.planNone) + "</p>" +
        (d.plans.length > 1 ? each(blds, function (bn) {
          return '<div class="fp-tabs">' + (bn ? "<b>" + bn + "</b>" : "") + each(d.plans.filter(function (x) { return floorOf(x.f).b === bn; }), function (x) {
            var n = d.boxes.filter(function (b) { return b.f === x.f; }).length;
            return '<button type="button" class="fp-tab" data-plan="' + attr(x.f) + '" aria-label="' + attr(x.f) + '" aria-pressed="' + (x === f) + '">' + floorOf(x.f).f + (n ? "<small>" + V.planN.replace("{n}", n) + "</small>" : "") + "</button>";
          }) + "</div>";
        }) : "") + planFig(f, bs) + (d.one && d.mall ? '<button type="button" class="sp-map fp-open fp-all">' + V.planAll.replace("{m}", d.mall) + "</button>" : "");
    }
    /* 照設定的範圍裁：寬度、位置都用百分比，轉向或換螢幕不用重算 */
    function planFit(fp) {
      var im = fp.querySelector("img"), c = fp.getAttribute("data-c").split(",").map(Number), W = im.naturalWidth, H = im.naturalHeight, inn = fp.firstChild;
      fp.classList.remove("is-zoom");
      fp.scrollTop = fp.scrollLeft = 0;
      fp.style.aspectRatio = c[2] * W + " / " + c[3] * H;
      inn.style.width = 10000 / c[2] + "%";
      inn.style.marginLeft = -c[0] / c[2] * 100 + "%";
      inn.style.marginTop = -c[1] * H / (c[2] * W) * 100 + "%";
      fp.style.width = "calc(" + c[2] * W / (c[3] * H) + " * 68dvh)";   // 高度不超過畫面的 68%
    }
    /* 放大：點哪裡就放大哪裡，只框一家的就放大那一家；x、y 是在整張圖的幾分之幾 */
    function planZoom(fp, e) {
      var im = fp.querySelector("img"), inn = fp.firstChild, r = im.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, one = fp.querySelector("span.fp-box");
      if (one) { x = (one.offsetLeft + one.offsetWidth / 2) / r.width; y = (one.offsetTop + one.offsetHeight / 2) / r.height; }
      if (fp.classList.contains("is-zoom")) { planFit(fp); return; }
      if (!im.naturalWidth) return;
      var w = Math.max(im.naturalWidth, r.width * 2);
      fp.classList.add("is-zoom");
      fp.style.width = "";
      inn.style.width = w + "px";
      inn.style.marginLeft = inn.style.marginTop = 0;
      fp.scrollLeft = x * w - fp.clientWidth / 2;
      fp.scrollTop = y * inn.offsetHeight - fp.clientHeight / 2;
    }
    /* 首頁「我在這家店」用的平面圖：整個商場，或只框 shop 那一家（只留它那一層） */
    function homePlan(m, shop) {
      var bs = places().filter(function (p) { return mallOf(p) === m && p.spot && (!shop || p.shop === shop); }).map(function (p) {
        return { f: p.spot.f, r: p.spot.r, name: plain(p.shop), key: shop ? "" : p.shop, hot: !!shop || itemsAt(items, p.shop).some(function (x) { return !isBought(x); }) || !!storeRow(p.shop).want.length };
      });
      var ps = (storeRow(m).plans || []).filter(function (f) { return !shop || bs.some(function (b) { return b.f === f.f; }); });
      return { plans: ps, boxes: bs, one: shop, mall: m, tip: S.byShop.planTipHome, f: (ps.filter(function (f) { return bs.some(function (b) { return b.f === f.f && b.hot; }); })[0] || ps[0] || {}).f };
    }
    function storeRow(s) { return (T.stores || []).filter(function (o) { return o.name === s; })[0] || { want: [] }; }
    /* 打開平面圖視窗；點裡面的框就關掉視窗、打開那家店的卡片（go：改做別的） */
    function openPlan(k, go) {
      if (!planDlg) {
        planDlg = document.createElement("dialog");
        planDlg.className = "teampick fp-dlg";
        document.body.appendChild(planDlg);
        planDlg.addEventListener("click", function (e) {
          var b, t = e.target;
          if (t === planDlg || t.closest(".fp-x")) { planDlg.close(); return; }
          if (t.closest(".fp-all")) { openAll(planData[planDlg.k].mall); return; }
          if ((b = t.closest("[data-plan]"))) { var d = planData[planDlg.k]; d.f = d.pick = b.getAttribute("data-plan"); planDraw(); return; }
          if ((b = t.closest("[data-stop]"))) { planDlg.close(); planDlg.go(b.getAttribute("data-stop")); return; }
          if ((b = t.closest(".fp"))) planZoom(b, e);
        });
        /* load、error 不會往上冒，用 capture 接 */
        planDlg.addEventListener("load", function (e) { planFit(e.target.closest(".fp")); }, true);
        planDlg.addEventListener("error", function (e) { e.target.closest(".fp").outerHTML = '<p class="fine">' + S.byShop.planMiss + "</p>"; }, true);
      }
      planDlg.k = k;
      planDlg.go = go || openStop;
      planDraw();
      if (!planDlg.open) planDlg.showModal();
    }
    /* 從一家店的平面圖換成整個商場的（停在同一層） */
    function openAll(m) {
      var k = planDlg.k, f = planData[k].f;
      if (k === "@home") planData[k] = homePlan(m); else k = m;
      planData[k].f = f;
      openPlan(k, planDlg.go);
    }
    /* 換樓層時每排按鈕停在原本滑到的地方 */
    function planDraw() {
      var at = [].map.call(planDlg.querySelectorAll(".fp-tabs"), function (x) { return x.scrollLeft; });
      planDlg.innerHTML = '<div class="fp-dlg-in">' + planHtml(planDlg.k) + "</div>";
      [].forEach.call(planDlg.querySelectorAll(".fp-tabs"), function (x, i) { x.scrollLeft = at[i] || 0; });
    }
    /* 商場卡的子頁：逛街路線圖、店家、退稅。選了哪個記在 mallTab，重畫時不會跳回去 */
    function setTab(el, v) {
      mallTab[el.getAttribute("data-mall")] = v;
      [].forEach.call(el.querySelectorAll("[data-mtab]"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-mtab") === v); });
      [].forEach.call(el.querySelectorAll("[data-mpane]"), function (p) { p.hidden = p.getAttribute("data-mpane") !== v; });
    }
    /* 打開商場裡某家店的卡，捲過去 */
    function openStop(k) {
      var sc = [].filter.call(box.querySelectorAll("details[data-shopd]"), function (d) { return d.getAttribute("data-shopd") === k; })[0];
      if (!sc) return;
      /* 外層的商場卡、「其他 n 家」可能收著，一起打開才捲得過去 */
      for (var d = sc; d; d = d.parentNode.closest("details")) d.open = true;
      var pane = sc.closest("[data-mpane]");
      if (pane) setTab(pane.parentNode, "shop");
      sc.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    /* 逛街頁店家：一家一張卡，收起來就看得到介紹、要買幾樣、退稅；點開是完整退稅和這家的商品（商品卡跟待購清單一樣）。
       Notion「店家」表的每一家都列（還沒有要買的也列，排在後面），再加上待購清單裡出現、但店家表沒有的。
       店家空白和填「待確認」的商品合成一張「待確認」，固定放最後，不算進店家數。
       分兩區：商場・商圈（點開分三個子頁：逛街路線圖、店家、退稅；店再點開是商品）、不在商場裡的店。一家店開在好幾個商場，每個商場都列。
       卡片裡列這家的全部商品；一樣東西填了兩家店，兩家都會列。退稅資料在 Notion「店家」表 */
    function shopCards() {
      var X = S.near.tax, V = S.byShop;
      function at(s) { return itemsAt(items, s); }
      function left(its) { return its.filter(function (x) { return !isBought(x); }); }
      /* Google 地圖：商場裡的店就開那一間（at）；算過距離、最近的是地點表的分店就開那家；不然用日文店名搜尋，Google 地圖會列出你附近的分店 */
      function mapOf(s, st, at) {
        var pl = at || distBr[s] && places().filter(function (p) { return p.shop === s && p.name.replace(/<[^>]+>/g, "") === distBr[s]; })[0];
        return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(pl ? pl.q || plain(pl.name) : st.ja || S.near.q[s] || s);
      }
      function store(s) { return (T.stores || []).filter(function (o) { return o.name === s; })[0] || {}; }
      function mine(its) { return me ? its.filter(function (x) { return x.want.indexOf(me) >= 0; }).length : 0; }
      function hot(s) { return left(at(s)).length || (store(s).want || []).length; }
      var L = shopList(), list = L.out, malls = L.malls;
      /* 商場裡買得到的：直接填商場的，加上裡面每家店的，同一樣只算一次 */
      malls.forEach(function (g) { g.its = items.filter(function (x) { return (x.shop || []).some(function (s) { return s === g.m || g.br.some(function (p) { return p.shop === s; }); }); }); });
      list.sort(function (a, b) { return left(at(b)).length - left(at(a)).length; });
      malls.sort(function (a, b) { return left(b.its).length - left(a.its).length; });
      /* 算過距離就照距離排，近的在前；查不到距離的排在後面 */
      function far(s) { return s in dist ? dist[s] : 1e12; }
      if (Object.keys(dist).length) { list.sort(function (a, b) { return far(a) - far(b); }); malls.sort(function (a, b) { return far(a.m) - far(b.m); }); }
      function keyOf(g, p) { return flat ? p.shop : g.m + "|" + plain(p.name); }
      /* 樓層圖：一棟一棟畫，高樓層在上；有人要買或想逛的店標數字，從低樓層往上數。沒有樓層的（商圈）照位置分列。樓層都沒填、或只有一家店（卡片上就有樓層）就不畫 */
      function floorFig(g) {
        var blds = [], nos = {}, no = 0;
        g.nos = nos;
        if (g.br.length < 2 || !g.br.some(function (p) { return p.floor; })) return "";
        g.br.forEach(function (p) {
          var o = floorOf(p.floor), b = blds.filter(function (x) { return x.b === o.b && x.fl === (o.n !== null); })[0];
          if (!b) blds.push(b = { b: o.b, fl: o.n !== null, rows: [] });
          var r = b.rows.filter(function (x) { return x.f === o.f; })[0];
          if (!r) b.rows.push(r = { f: o.f, n: o.n, ps: [] });
          r.ps.push(p);
        });
        blds.sort(function (a, b) { return b.fl - a.fl; });
        blds.forEach(function (b) {
          b.rows.sort(function (x, y) { return x.n - y.n; });
          b.rows.forEach(function (r) {
            r.ps.sort(function (x, y) { return !hot(x.shop) - !hot(y.shop); });
            r.ps.forEach(function (p) { if (hot(p.shop)) nos[keyOf(g, p)] = ++no; });
          });
          if (b.fl) b.rows.reverse();
        });
        return '<div class="sp-floors"><p class="fine">' + (!no ? V.plainTip : blds.every(function (b) { return b.fl; }) ? V.floorTip : V.areaTip) + "</p>" + each(blds, function (b) {
          return '<div class="sp-bld' + (b.fl ? " is-bld" : "") + '">' + (b.b ? '<p class="sp-bld-n">' + b.b + "</p>" : "") + each(b.rows, function (r) {
            return '<div class="sp-fl"><b>' + r.f + "</b><span>" + each(r.ps, function (p) {
              var k = keyOf(g, p), n = left(at(p.shop)).length;
              return '<button type="button" class="sp-stop' + (nos[k] ? " is-on" : "") + '" data-stop="' + attr(k) + '">' + (nos[k] ? "<i>" + nos[k] + "</i>" : "") + p.shop + (n ? "<small>" + V.items.replace("{n}", n) + "</small>" : "") + "</button>";
            }) + "</span></div>";
          }) + "</div>";
        }) + "</div>";
      }
      /* 平面圖都是按鈕，點了才跳出視窗（openPlan），圖也是那時才抓。
         商場的：每一層都能選，先開有人要買或想逛的那層；清單上的店全部框起來 */
      function mallPlan(g, plans) {
        var boxes = g.br.filter(function (p) { return p.spot; }).map(function (p) { var k = keyOf(g, p); return { f: p.spot.f, r: p.spot.r, name: plain(p.shop), key: k, no: g.nos[k] || "", hot: !!hot(p.shop) }; });
        function has(h) { return plans.filter(function (f) { return boxes.some(function (b) { return b.f === f.f && (!h || b.hot); }); })[0]; }
        planData[g.m] = { plans: plans, boxes: boxes, tip: flat ? V.planTipHome : "", f: (planData[g.m] || {}).pick || (has(true) || has() || plans[0]).f, pick: (planData[g.m] || {}).pick };
        return planBtn(g.m, plans.length > 1 ? V.planBtnN : V.planT);
      }
      /* 商場裡一家店的平面圖：只框這一家 */
      function planBtn(k, txt) { return '<button type="button" class="sp-map fp-open" data-plans="' + attr(k) + '">' + txt + "</button>"; }
      function shopPlan(g, p, txt) {
        var f = p.spot && (store(g.m).plans || []).filter(function (x) { return x.f === p.spot.f; })[0];
        if (!f) return "";
        var k = g.m + "|" + plain(p.name);
        planData[k] = { plans: [f], f: f.f, boxes: [{ f: f.f, r: p.spot.r, name: plain(p.shop), hot: true }], one: p.shop, mall: g.m };
        return planBtn(k, txt || V.planT);
      }
      /* 沒有照商場分：商場的平面圖先備好（從一家店的平面圖也能換過去），框的是列出來的店 */
      var mallBtn = {};
      if (flat) (T.stores || []).forEach(function (o) {
        if (isMall(o.name) && (o.plans || []).length) mallBtn[o.name] = mallPlan({ m: o.name, nos: {}, br: places().filter(function (p) { return mallOf(p) === o.name && list.indexOf(p.shop) >= 0; }) }, o.plans);
      });
      function flatCard(s) {
        var ps = inMalls(s), many = ps.filter(function (p) { return shopPlan({ m: p.mall }, p); }).length > 1;
        return box1(s, at(s), store(s), { where: ps, plan: (mallBtn[s] || "") + each(ps, function (p) { return shopPlan({ m: p.mall }, p, many ? "📐 " + p.mall : ""); }) });
      }
      function mallIn(g, tax) {
        var st = store(g.m), own = at(g.m), br = g.br.slice().sort(function (a, b) { return left(at(b.shop)).length - left(at(a.shop)).length; });
        var on = br.filter(function (p) { return hot(p.shop); }), off = br.filter(function (p) { return !hot(p.shop); }), rk = g.m + "|@rest";
        function cards(ps) { return '<div class="sp-byshop">' + each(ps, function (p) { return box1(p.shop, at(p.shop), store(p.shop), { key: keyOf(g, p), floor: p.floor, plan: shopPlan(g, p), at: p }); }) + "</div>"; }
        /* 沒有路線圖（只有一家店、樓層沒填）就沒有那個子頁，官方樓層圖的連結放到店家這頁 */
        var fmap = (st.fmap ? '<p class="sp-fmap"><a class="sp-map" href="' + attr(st.fmap) + '" target="_blank" rel="noopener noreferrer">' + V.floorLink + "</a></p>" : "");
        var map = g.fig && g.fig + fmap;
        var shop = (map ? "" : fmap) + (br.length || own.length ? "" : '<p class="fine">' + X.noItems + "</p>") + (on.length ? cards(on) : "") +
          (off.length ? (on.length ? '<details class="sp-rest" data-shopd="' + attr(rk) + '"' + (openShops[rk] ? " open" : "") + "><summary>" + V.rest.replace("{n}", off.length) + "</summary>" + cards(off) + "</details>" : cards(off)) : "") +
          (own.length ? '<p class="sp-sec">' + V.mallDirect + '</p><div class="sp-list">' + each(own, card) + "</div>" : "");
        var tabs = [["map", V.floorT, map], ["shop", br.length ? V.tabShop.replace("{n}", br.length) : V.tabItem, shop], ["tax", X.title, tax]].filter(function (t) { return t[2]; });
        var has = tabs.map(function (t) { return t[0]; }), cur = [mallTab[g.m], "shop"].concat(has).filter(function (k) { return has.indexOf(k) >= 0; })[0];
        return (tabs.length > 1 ? '<div class="pl-city sp-mtabs">' + each(tabs, function (t) { return '<button type="button" data-mtab="' + t[0] + '" aria-pressed="' + (t[0] === cur) + '">' + t[1] + "</button>"; }) + "</div>" : "") +
          each(tabs, function (t) { return '<div class="sp-mpane" data-mpane="' + t[0] + '"' + (t[0] === cur ? "" : " hidden") + ">" + t[2] + "</div>"; });
      }
      var none = area || day || home || kind || goOnly || hideNoGo ? [] : items.filter(function (x) { return !(x.shop || []).some(function (s) { return S.near.skip.indexOf(s) < 0; }); });
      if (buyOnly && !none.some(mineLeft)) none = [];
      /* o：商場裡的店是 { key, floor }（卡片收起來只留樓層、樣數、想逛），商場是 { g }，路邊的店不用給 */
      function box1(s, its, st, o) {
        o = o || {};
        /* 先畫樓層圖：平面圖上的數字要用它排的順序 */
        if (o.g) o.g.fig = floorFig(o.g);
        var n = left(its), my = mine(n), skip = s === V.noShop, key = o.key || s;
        var tax = [], rows = [];
        /* 想逛的家庭：跟商品的「我要買」一樣，一家一票，存在 Notion「店家」表。沒選家庭、沒後端就只顯示不給按 */
        var go = (st.want || []), goMine = !!me && go.indexOf(me) >= 0;
        var goBtn = skip || !st.id ? "" : !me || !live ? "" :
          '<button type="button" class="sp-go" data-goid="' + attr(st.id) + '" aria-pressed="' + goMine + '">' + (goMine ? V.goOn : V.go) + "</button>";
        var goLine = skip || !go.length ? "" : '<span class="sp-shop-g">' + V.goOf + go.join("・") + "</span>";
        /* 商場：上面那排數字只算商品，看不出裡面幾家店有人想逛，所以另外列一行 */
        function wantOf(p) { return store(p.shop).want || []; }
        var goIn = o.g ? o.g.br.filter(function (p) { return wantOf(p).length; }).length : 0;
        var goInMine = o.g && me ? o.g.br.filter(function (p) { return wantOf(p).indexOf(me) >= 0; }).length : 0;
        /* 商場分兩行：店一行（幾家店・我們家想逛幾家・別家另外想逛幾家），商品一行（可以買幾樣・我們家選了幾樣），家和樣不混在一起 */
        var storeLine = !o.g || !o.g.br.length ? "" : '<span class="sp-shop-c">' + V.mallIn.replace("{n}", o.g.br.length) +
          (goInMine ? "<b>" + V.mallGoMine.replace("{n}", goInMine) + "</b>" : "") + (goIn > goInMine ? V.mallGo.replace("{n}", goIn - goInMine) : "") + "</span>";
        /* 評分、價位、大概多少：Notion 沒填就整行不出現 */
        var facts = [];
        if (V.rateT[st.rate]) facts.push(V.rateT[st.rate]);
        if (V.priceT[st.price]) facts.push(V.priceT[st.price]);
        if (st.spend) facts.push(st.spend);
        var factLine = facts.length ? '<span class="sp-shop-f">' + facts.join("・") + "</span>" : "";
        if (!skip) {
          if (taxCo(st)) tax.push(st.co + " " + taxCo(st).app.tag);
          if (st.fee) tax.push(X.fee + " " + st.fee.replace(/（.*?）/g, "")); else if (!taxCo(st)) tax.push(V.noTax);
          if (st.cash === "可以") tax.push(V.cashYes); else if (st.cash === "不行") tax.push(V.cashNo);
          rows = taxCoRows(st, X).concat([[X.fee, st.fee || X.feeNone]]);
          if (st.cash === "可以") rows.push([X.cash, X.cashYes]); else if (st.cash === "不行") rows.push([X.cash, X.cashNo]);
          if (st.taxTip) rows.push([X.tip, st.taxTip]);
          rows.push([X.gate, X.gateText]);
        }
        var taxMore = '<a href="#coupon" data-jump="tax-sec">' + X.more + "</a>";
        var taxBox = !rows.length ? "" : o.g ? '<div class="sn-tax">' + taxRows(rows) + taxMore + "</div>" : taxFold(st, X, rows, taxMore);
        var intro = st.intro ? '<span class="sp-shop-i">' + st.intro + "</span>" : "";
        /* 這家店能做的事全部排在卡片最下面一排 */
        var acts = goBtn + comboLink(st) + (o.g && (st.plans || []).length ? mallPlan(o.g, st.plans) : o.plan || "") +
          (skip ? "" : '<a class="sp-map" href="' + mapOf(s, st, o.at) + '" target="_blank" rel="noopener noreferrer">' + V.map.replace("🗺", MAPIC) + "</a>");
        var also = o.key || o.g || skip ? [] : malls.filter(function (g) { return g.br.some(function (p) { return p.shop === s; }); });
        return '<details class="sp-shop' + (o.g ? " sp-mall" : o.key ? " sp-inner" : "") + '" data-shopd="' + attr(key) + '"' + (openShops[key] ? " open" : "") + "><summary>" +
          (skip ? "" : logoBox(st, kindsOf(s))) +
          '<b class="sp-shop-n">' + s + "</b>" + (o.floor ? '<span class="sp-flr">📍 ' + o.floor + "</span>" : "") + (!o.key && kindsOf(s).length ? '<span class="sp-kinds">' + each(kindsOf(s), function (k) { return "<i>" + kindTxt(k) + "</i>"; }) + "</span>" : "") + (o.key ? "" : intro) +
          storeLine + '<span class="sp-shop-c">' + (o.g ? (n.length ? V.mallBuy.replace("{n}", n.length) : V.mallNone) : n.length ? V.buy.replace("{n}", n.length) : V.buyNone) + (my ? "<b>" + V.mine.replace("{n}", my) + "</b>" : "") + "</span>" +
          factLine + goLine + (o.key ? "" :
          (tax.length ? '<span class="sp-shop-t">🧾 ' + tax.join("・") + "</span>" : "") +
          ((o.where || []).length ? mallLine(o.where) : "") +
          (skip || (o.where || []).length && !tripOf(s).br.length ? "" : tripLine(s)) +
          (also.length ? '<span class="sp-shop-t">' + V.mallAlso + " " + also.map(function (g) { return g.m; }).join("、") + "</span>" : "") +
          (s in dist ? '<span class="sp-shop-t">📍 ' + V.far.replace("{d}", farTxt(dist[s])) + (distBr[s] ? "（" + distBr[s] + "）" : "") + "</span>" : distMiss[s] ? '<span class="sp-shop-t">📍 ' + V.missed + "</span>" : "")) +
          (acts ? '<span class="sp-acts">' + acts + "</span>" : "") + "</summary>" +
          '<div class="sp-shop-in"' + (o.g ? ' data-mall="' + attr(s) + '"' : "") + ">" + (o.g ? mallIn(o.g, taxBox) : (o.key ? intro : "") + taxBox +
          (its.length ? '<div class="sp-list">' + each(its, card) + "</div>" : '<p class="fine">' + X.noItems + "</p>")) + "</div></details>";
      }
      return '<button type="button" class="tp-all sp-dist">' + V.dist + "</button>" + (distMsg ? '<p class="fine sp-dist-msg">' + distMsg + "</p>" : "") +
        '<div class="sp-byshop">' + (malls.length ? '<p class="sp-sec">' + V.mallT + "</p>" : "") + each(malls, function (g) { return box1(g.m, g.its, store(g.m), { g: g }); }) +
        (malls.length && (list.length || none.length) ? '<p class="sp-sec">' + V.outT + "</p>" : "") + each(list, function (s) { return flat ? flatCard(s) : box1(s, at(s), store(s)); }) +
        (none.length ? box1(V.noShop, none, {}) : "") + (malls.length || list.length || none.length ? "" : '<p class="fine">' + (goOnly || hideNoGo ? V.noStoreGo : day && day !== "@none" ? V.noStoreDay : V.noStore) + "</p>") + "</div>";
    }
    function tick(k, on, txt) { return '<label class="sp-hide"><input type="checkbox" data-t="' + k + '"' + (on ? " checked" : "") + ">" + txt + "</label>"; }
    function draw() {
      var have = [], haveShops = knownShops();
      items.forEach(function (x) { if (have.indexOf(x.cat) < 0) have.push(x.cat); });
      cats = cats.filter(function (c) { return have.indexOf(c) >= 0; });
      shops = shops.filter(function (c) { return haveShops.indexOf(c) >= 0; });
      var shown = items.filter(passes);
      homeCell();
      box.innerHTML = (stale && savedAt ? '<p class="sp-msg">' + S.staleAt.replace("{t}", savedTime(savedAt)) + "</p>" : "") + (msg ? '<p class="sp-msg">' + msg + "</p>" : "") +
        (pending ? '<form class="sp-pass"><label>' + S.pass + '<input name="p" type="password" autocomplete="current-password"></label><button type="submit">' + S.passOk + '</button><p class="fine">' + S.passHint + "</p></form>" : "") +
        /* 「店家」那顆裡面再放一個「照商場分」的開關：開關是另一個元素，不能包在 button 裡，所以外面那層改成 div，裡面兩個並排 */
        (items.length ? '<div class="pl-city sp-view"><div class="sp-vtab" aria-pressed="' + byShop + '"><button type="button" data-v="shop">' + S.byShop.shop + "<b>" + shopList().n + "</b></button>" +
          (byShop ? '<label class="sp-sw"><input type="checkbox" data-t="mall"' + (flat ? "" : " checked") + '><span class="sw"></span>' + (flat ? S.byShop.byFlat : S.byShop.byMall) + "</label>" : "") + "</div>" +
          '<button type="button" data-v="item" aria-pressed="' + !byShop + '">' + S.byShop.item + "<b>" + items.length + "</b></button></div>" +
          '<div class="sp-toggles">' + (byShop ? (me ? tick("go", goOnly, S.byShop.goOnly) + tick("buy", buyOnly, S.byShop.buyOnly) : "") + tick("nogo", hideNoGo, S.byShop.hideNoGo) :
            (me ? tick("mine", mineOnly, S.mine) + tick("notmine", hideMine, S.hideMine) : "") + tick("bought", hideBought, S.hideBought) + tick("nobody", hideNobody, S.hideNobody)) + "</div>" +
          (byShop ? tripFilters() : '<div class="pl-city sp-filter"><span class="sp-flab">' + S.catLabel + '</span><button type="button" data-f="" aria-pressed="' + !cats.length + '">' + S.all + "</button>" +
          each(have, function (c) { return '<button type="button" data-f="' + attr(c) + '" aria-pressed="' + (cats.indexOf(c) >= 0) + '">' + kindTxt(c) + "</button>"; }) + "</div>" +
          (haveShops.length ? '<div class="pl-city sp-filter"><span class="sp-flab">' + S.shopLabel + '</span><button type="button" data-s="" aria-pressed="' + !shops.length + '">' + S.all + "</button>" +
            each(haveShops, function (c) { return '<button type="button" data-s="' + attr(c) + '" aria-pressed="' + (shops.indexOf(c) >= 0) + '">' + c + "</button>"; }) + "</div>" : "")) : "") +
        (items.length ? (shown.length || byShop ? (byShop ? shopCards() : '<div class="sp-list">' + each(shown, card) + "</div>") : '<p class="fine">' + S.none + "</p>") : '<p class="fine">' + S.empty + "</p>") +
        (!live ? '<p class="fine">' + S.offline + "</p>" : !me ? '<p class="fine">' + S.pickFam + "</p>" : form());
    }
    /* 首頁的「待購」：推薦了幾樣、我們家選了幾樣；行前的大格再放 5 張商品照片和品名，從我們家還沒選的裡面隨機挑，先一種分類一樣，不夠再補。
       每次打開網站換一批；同一次打開裡順序固定（lucky 記住每樣抽到的號碼），重畫時不會一直跳。點照片跳到待購清單的那一樣（app.js 的 data-jump） */
    var lucky = {};
    function homeCell() {
      var Q = T.overview.prepQuick, pics = document.querySelector(".qb-pics");
      homeStores();
      function mineOf(x) { return !!me && x.want.indexOf(me) >= 0; }
      setProg("shop", 0, 0, items.length ? Q.shopOf.replace("{n}", items.length) + (me ? Q.shopMine.replace("{n}", items.filter(mineOf).length) : "") : Q.shopNone);
      if (!pics) return;
      function luck(x) { return lucky[x.id] || (lucky[x.id] = Math.random()); }
      var one = [], more = [], seen = {}, list;
      items.filter(function (x) { return x.img && !mineOf(x); }).sort(function (a, b) { return luck(a) - luck(b); })
        .forEach(function (x) { (seen[x.cat] ? more : one).push(x); seen[x.cat] = 1; });
      list = one.concat(more).slice(0, 5);
      pics.hidden = !list.length;
      pics.innerHTML = '<b class="qb-pics-h">' + (me ? Q.shopPics : Q.shopPicsAll) + "</b>" + each(list, function (x) { return '<span href="#shop" data-jump="sp-i-' + attr(x.id) + '"><img src="' + attr(x.img) + '" alt="" loading="lazy" referrerpolicy="no-referrer"><small>' + x.name + "</small></span>"; });
    }
    /* 店家的 logo 小牌子；沒有圖、圖載不到就放類型的圖示 */
    function logoBox(st, kinds) {
      return '<span class="sp-logo" data-k="' + (S.byShop.kindIcon[(kinds || [])[0]] || "🛍️") + '">' + (st.logo ? '<img src="' + attr(st.logo) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : "") + "</span>";
    }
    /* 首頁（行前）「想去哪幾家店」：從我們家還沒勾的店隨機挑 8 家，先一種類型一家；這次打開裡固定同一批，勾了就在原地變 ✓，跟逛街頁店家卡的「想逛」是同一票 */
    var storePick = null;
    function homeStores() {
      var Q = T.overview.prepQuick, V = S.byShop, el = document.querySelector(".qb-stores");
      if (!el) return;
      var all = (T.stores || []).filter(function (o) { return o.id && S.near.skip.indexOf(o.name) < 0; });
      function go(o) { return !!me && (o.want || []).indexOf(me) >= 0; }
      el.hidden = !live || !all.length;
      if (el.hidden) return;
      if (!storePick) {
        var one = [], more = [], seen = {};
        all.filter(function (o) { return !go(o); }).map(function (o) { return { o: o, r: Math.random() }; }).sort(function (a, b) { return a.r - b.r; })
          .forEach(function (x) { var k = (x.o.kinds || [])[0] || ""; (seen[k] ? more : one).push(x.o.id); seen[k] = 1; });
        storePick = one.concat(more).slice(0, 8);
      }
      el.innerHTML = '<span class="qi">🏬</span><span class="qt">' + Q.goAsk + '</span><span class="qn">' + Q.goOf.replace("{n}", all.filter(function (o) { return (o.want || []).length; }).length) + (me ? Q.goMine.replace("{n}", all.filter(go).length) : "") + "</span>" +
        '<span class="qb-chips">' + each(all.filter(function (o) { return storePick.indexOf(o.id) >= 0; }), function (o) {
          var w = (o.want || []).length;
          /* 點卡片是跳出那家的小卡；只有右上角的＋才是「想逛」 */
          return '<span class="qb-chip' + (go(o) ? " is-on" : "") + '"><a class="sp-go" href="#shop" data-homestore="' + attr(o.id) + '">' + logoBox(o, o.kinds) + "<b>" + plain(o.name) + "</b>" + (w ? "<small>" + Q.goN.replace("{n}", w) + "</small>" : "") + "</a>" +
            '<button type="button" class="qb-add" data-homego="' + attr(o.id) + '" aria-pressed="' + go(o) + '" aria-label="' + Q.goAdd + '">' + (go(o) ? "✓" : "＋") + "</button></span>";
        }) + "</span>" + (msg ? '<span class="qb-msg">' + msg + "</span>" : "") + '<a class="qb-go" href="#shop">' + Q.goAll.replace("{n}", all.length) + "</a>";
    }
    document.addEventListener("click", function (e) {
      var b = e.target.closest("[data-homego]");
      if (!b) return;
      /* 還沒選家庭、沒有密碼：到逛街頁，那裡會請他選或輸入 */
      if (!me || !pass()) { location.hash = "#shop"; show(true); }
      b.disabled = true;
      send({ action: "shopwant", id: b.getAttribute("data-homego"), on: b.getAttribute("aria-pressed") !== "true" }, putStore);
    });
    /* 首頁「想逛」點店名：跳出那家的小卡（跟逛街頁那張一樣；開在商場裡的店就用商場裡那張）。
       先清掉篩選、切到照店家看，小卡和「到逛街頁看」才找得到；到逛街頁會打開那家（連商場一起打開），閃一下 */
    function storeCard(o) {
      var ds = [].slice.call(box.querySelectorAll("details[data-shopd]")), n = plain(o.name);
      return ds.filter(function (x) { return x.getAttribute("data-shopd") === o.name; })[0] ||
        ds.filter(function (x) { var b = x.querySelector(":scope > summary > .sp-shop-n"); return b && plain(b.innerHTML) === n; })[0];
    }
    document.addEventListener("click", function (e) {
      var a = e.target.closest("[data-homestore]"), o;
      if (!a) return;
      e.preventDefault();
      o = (T.stores || []).filter(function (x) { return x.id === a.getAttribute("data-homestore"); })[0];
      if (!o) return;
      area = day = home = kind = ""; goOnly = buyOnly = hideNoGo = false; show(true);
      cardPop(function () { return storeCard(o); }, box, "#shop", "", T.overview.prepQuick.popShop, function () {
        var d = storeCard(o);
        if (!d) return;
        openStop(d.getAttribute("data-shopd"));
        d.classList.add("is-new");
        setTimeout(function () { d.classList.remove("is-new"); }, 3500);
        /* 手機換頁後頁面高度會重量，平滑捲動會被打斷停在頁頂：1.5 秒內不在位置就直接對準 */
        [400, 900, 1500].forEach(function (ms) {
          setTimeout(function () {
            var x = storeCard(o), top = x && x.getBoundingClientRect().top;
            if (x && Math.abs(top - (parseFloat(getComputedStyle(x).scrollMarginTop) || 0)) > 30) x.scrollIntoView({ behavior: "instant" });
          }, ms);
        });
      });
    });
    /* 寫入：沒有密碼先問；密碼錯就清掉重問；成功就用後端回來的那一列更新畫面 */
    /* 畫面還是手機存的舊資料（最新的還沒抓到、或沒網路）時先不准改，免得蓋掉別人剛改的 */
    function fresh() { if (!savedAt) return true; tell(S.waitFresh); draw(); return false; }
    function send(body, done) {
      if (!fresh()) return;
      if (!me) { msg = S.pickFam; draw(); return; }
      if (!pass()) { pending = { body: body, done: done }; msg = ""; draw(); return; }
      body.pass = pass();
      body.family = me;
      fetch("api/shopping", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }); })
        .then(function (res) {
          if (res.status === 401) { try { localStorage.removeItem(PK); } catch (e) {} pending = { body: body, done: done }; msg = S.passWrong; draw(); return; }
          /* 商品回 item、店家（想逛）回 store，兩種都交給 done */
          if (!res.ok || !(res.j.item || res.j.store)) throw new Error(res.j.error || "fail");
          msg = ""; done(res.j.item || res.j.store); draw();
        })
        .catch(function (e) { console.error("shopping_send_failed", e.message); msg = S.fail; draw(); });
    }
    function put(it) {
      var k = items.map(function (x) { return x.id; }).indexOf(it.id);
      if (k >= 0) items[k] = it; else items.unshift(it);
    }
    /* 按了「想逛」：把後端回來的那一列蓋回 T.stores，畫面照新的想逛家庭重畫 */
    function putStore(st) {
      var list = T.stores || [], k = list.map(function (x) { return x.id; }).indexOf(st.id);
      if (k >= 0) list[k].want = st.want;
    }
    /* 剛新增的那樣：被篩選擋掉就把篩選清掉，畫好後捲到那張卡（新的排在最上面）並閃一下 */
    function showNew(x) {
      put(x);
      if (!passes(x)) { cats = []; shops = []; mineOnly = false; hideMine = false; hideBought = false; hideNobody = false; }
      byShop = false;
      msg = S.addDone; setTimeout(function () { msg = ""; }, 3000);
      setTimeout(function () {
        var b = box.querySelector('.sp-bought[data-id="' + x.id + '"]'), c = b && b.closest(".sp-card");
        if (!c) return;
        c.classList.add("is-new");
        c.scrollIntoView({ behavior: "smooth", block: "center" });
        setTimeout(function () { c.classList.remove("is-new"); }, 2500);
      }, 0);
    }
    box.addEventListener("click", function (e) {
      var t = e.target, b;
      if ((b = t.closest("[data-v]"))) { show(b.getAttribute("data-v") === "shop"); return; }
      if (t.closest(".sp-dist")) { measure(); return; }
      /* 樓層圖點店名：打開那家店的卡，捲過去 */
      if ((b = t.closest("[data-mtab]"))) { setTab(b.closest("[data-mall]"), b.getAttribute("data-mtab")); return; }
      if ((b = t.closest("[data-stop]"))) { openStop(b.getAttribute("data-stop")); return; }
      if ((b = t.closest("[data-plans]"))) { e.preventDefault(); openPlan(b.getAttribute("data-plans")); return; }
      if ((b = t.closest("[data-area]"))) { area = b.getAttribute("data-area"); day = home = ""; draw(); return; }
      if ((b = t.closest("[data-sday]"))) { day = b.getAttribute("data-sday"); area = home = ""; draw(); return; }
      if ((b = t.closest("[data-home]"))) { home = b.getAttribute("data-home"); area = day = ""; draw(); return; }
      if ((b = t.closest("[data-kind]"))) { kind = b.getAttribute("data-kind"); draw(); return; }
      if ((b = t.closest("[data-f]"))) {
        var c = b.getAttribute("data-f"), at = cats.indexOf(c);
        if (!c) cats = []; else if (at >= 0) cats.splice(at, 1); else cats.push(c);
        draw(); return;
      }
      if ((b = t.closest(".sp-rec"))) { var rx = items.filter(function (x) { return x.id === b.getAttribute("data-id"); })[0]; if (rx && T.ledgerOpen) T.ledgerOpen({ shopItem: rx }); return; }
      if ((b = t.closest(".sp-editb"))) { var ex = items.filter(function (x) { return x.id === b.getAttribute("data-id"); })[0]; if (ex) editItem(ex); return; }
      if ((b = t.closest(".sp-thx"))) { photoX(b); return; }
      if ((b = t.closest("[data-s]"))) {
        var sh = b.getAttribute("data-s"), si = shops.indexOf(sh);
        if (!sh) shops = []; else if (si >= 0) shops.splice(si, 1); else shops.push(sh);
        draw(); return;
      }
      if ((b = t.closest("button.sp-want"))) {
        var id = b.getAttribute("data-id"), on = b.getAttribute("aria-pressed") !== "true";
        b.disabled = true;
        send({ action: "want", id: id, on: on }, put);
        return;
      }
      /* 店家卡的「想逛」：按鈕在 <summary> 裡，不擋的話會順便把卡片開合 */
      if ((b = t.closest("button.sp-go"))) {
        e.preventDefault();
        var gid = b.getAttribute("data-goid"), gon = b.getAttribute("aria-pressed") !== "true";
        b.disabled = true;
        send({ action: "shopwant", id: gid, on: gon }, putStore);
        return;
      }
      if ((b = t.closest(".sp-bought"))) {
        var k = b.getAttribute("data-id");
        if (live && me) {
          var turnOn = b.getAttribute("aria-pressed") !== "true";
          b.disabled = true;
          if (!fresh()) return;
          /* 按「已買」直接勾（再按一次取消）；要記帳按已買卡片上的「記帳」 */
          send({ action: "got", id: k, on: turnOn }, put);
          return;
        }
        if (bought[k]) delete bought[k]; else bought[k] = 1;
        try { localStorage.setItem(BK, JSON.stringify(bought)); } catch (x) {}
        draw();
      }
    });
    box.addEventListener("change", function (e) {
      if (e.target.name === "photo") { photoChange(e.target); return; }
      var k = e.target.getAttribute("data-t");
      /* 「我們家要買的」和「隱藏我們家要買的」相反，勾一個就取消另一個 */
      /* 照商場分：記在這支手機上 */
      if (k === "mall") { flat = !e.target.checked; try { localStorage.setItem(UK, flat ? "1" : "0"); } catch (x) {} }
      else if (k === "mine") { mineOnly = e.target.checked; if (mineOnly) hideMine = false; }
      else if (k === "notmine") { hideMine = e.target.checked; if (hideMine) mineOnly = false; }
      else if (k === "bought") hideBought = e.target.checked; else if (k === "nobody") hideNobody = e.target.checked;
      else if (k === "go") goOnly = e.target.checked; else if (k === "buy") buyOnly = e.target.checked; else if (k === "nogo") hideNoGo = e.target.checked; else return;
      draw();
    });
    /* 逛街頁店家「算離我多遠」：先用地點表的分店（馬上有），再一家一家問 OpenStreetMap 2 公里內最近的分店（一秒一家）。
       網址有 at=緯度,經度 就用它，不問手機 */
    function places() { return (T.transport.places || {}).list || []; }
    function farTxt(m) { return m < 1000 ? Math.round(m / 10) * 10 + " 公尺" : (m / 1000).toFixed(1) + " 公里"; }
    var measuring = false;
    function measure() {
      var V = S.byShop, at = (new URLSearchParams(location.search).get("at") || "").match(/^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/);
      if (measuring || !T.shopMeters) return;
      function go(lat, lon) {
        measuring = true; dist = {}; distBr = {}; distMiss = {};
        var names = (T.stores || []).map(function (o) { return o.name; }).filter(function (s) { return S.near.skip.indexOf(s) < 0; });
        places().forEach(function (pl) {
          if (!pl.shop || !pl.ll || names.indexOf(pl.shop) < 0) return;
          var m = T.shopMeters(lat, lon, pl.ll[0], pl.ll[1]);
          if (!(pl.shop in dist) || m < dist[pl.shop]) { dist[pl.shop] = m; distBr[pl.shop] = pl.name.replace(/<[^>]+>/g, ""); }
        });
        var todo = names.filter(function (s) { var o = (T.stores || []).filter(function (x) { return x.name === s; })[0]; return !(s in dist) && o && o.auto; });
        (function next(i) {
          distMsg = i < todo.length ? V.distBusy.replace("{i}", i + 1).replace("{n}", todo.length) : "";
          draw();
          if (i >= todo.length) { measuring = false; return; }
          T.shopNear(todo[i], lat, lon).then(function (m) { if (m === null) distMiss[todo[i]] = true; else dist[todo[i]] = m; }, function (x) { console.warn("shop_dist_failed", todo[i], x.message); })
            .then(function () { setTimeout(function () { next(i + 1); }, 1100); });
        })(0);
      }
      if (at) { go(+at[1], +at[2]); return; }
      if (!navigator.geolocation) { distMsg = V.noLoc; draw(); return; }
      distMsg = V.locating; draw();
      navigator.geolocation.getCurrentPosition(function (p) { go(p.coords.latitude, p.coords.longitude); }, function () { distMsg = V.noLoc; draw(); }, { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 });
    }
    /* 逛街頁店家：記住哪幾家點開了，重畫（例如按已買）時保持打開 */
    box.addEventListener("toggle", function (e) { var d = e.target; if (d.hasAttribute && d.hasAttribute("data-shopd")) openShops[d.getAttribute("data-shopd")] = d.open; }, true);
    box.addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target;
      if (f.classList.contains("sp-pass")) {
        var p = f.elements.namedItem("p").value.trim();
        if (!p) return;
        try { localStorage.setItem(PK, p); } catch (x) {}
        var job = pending; pending = null;
        if (job) send(job.body, job.done);
        return;
      }
      if (f.classList.contains("sp-form")) {
        var it = collect(f), btn = f.querySelector("button[type=submit]");
        btn.disabled = true; btn.textContent = (f._photos || []).length ? S.addPhoto : S.addSend;
        shrinkAll(f).then(function (photos) {
          if (photos.length) it.photos = photos;
          send({ action: "add", item: it }, showNew);
        }).catch(function (x) { console.error("photo_shrink_failed", x.message); msg = S.photoFail; draw(); });
      }
    });
    draw();
    /* 給首頁「我在店裡」用：目前的清單、套用「某家店＋我們家要買的＋藏起已買」的篩選 */
    T.shopList = function () { return { items: items, me: me, isBought: isBought }; };
    /* 分帳記代購時，幫別家把這一樣也勾成已買 */
    T.shopGot = function (id, who) {
      var pass = "";
      try { pass = localStorage.getItem(PK) || ""; } catch (x) {}
      return fetch("api/shopping", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "got", id: id, on: true, who: who, pass: pass, family: me }) })
        .then(function (r) { return r.json(); }).then(function (j) { if (j.item) { put(j.item); draw(); } })
        .catch(function (x) { console.warn("shop_got_failed", x.message); });
    };
    T.mallOf = mallOf; T.mallOnly = mallOnly;
    T.mallPlans = function (m, shop) { return homePlan(m, shop).plans.length; };
    T.mallPlan = function (m, shop, go) { planData["@home"] = homePlan(m, shop); openPlan("@home", go); };
    /* 打開逛街頁那個商場的卡片，停在逛街路線圖 */
    T.shopMall = function (m) {
      /* 路線圖在商場卡裡：沒有照商場分的話先切回來（不改手機記住的選擇） */
      area = day = home = kind = ""; goOnly = buyOnly = hideNoGo = flat = false; openShops[m] = true; mallTab[m] = "map"; show(true);
      setTimeout(function () { openStop(m); }, 350);
    };
    T.shopPick = function (shop, onlyMine) {
      cats = []; shops = [shop]; mineOnly = !!onlyMine; hideMine = false; byShop = false; hideBought = !!onlyMine; hideNobody = false; draw();
      setTimeout(function () { var r = box.getBoundingClientRect(); window.scrollTo({ top: window.scrollY + r.top - 120, behavior: "smooth" }); }, 350);
    };
    /* 切換店家／待購清單。商品的分類、店家篩選換到店家時清掉 */
    function show(inShop) { byShop = inShop; if (byShop) { cats = []; shops = []; } draw(); }
    /* 從分頁列進來是店家；首頁的「待購」（data-spv="item"）進來是待購清單 */
    document.addEventListener("click", function (e) {
      var a = e.target.closest('a[href="#shop"]');
      if (!a) return;
      /* 點的是首頁的商品照片：清掉篩選，那一樣才不會被擋掉，跳過去後閃一下。要比 app.js 先畫好，所以用 capture */
      var p = e.target.closest('[data-jump^="sp-i-"]');
      if (p) { cats = []; shops = []; mineOnly = false; hideMine = false; hideBought = false; hideNobody = false; }
      show(a.getAttribute("data-spv") !== "item");
      var c = p && document.getElementById(p.getAttribute("data-jump"));
      if (c) { c.classList.add("is-new"); setTimeout(function () { c.classList.remove("is-new"); }, 3500); }
    }, true);
    /* 即時資料：只有網站在 Cloudflare 上（有 /api/shopping）才拿得到 */
    liveData("api/shopping", function (j, at) {
      if (!j.items) return;
      items = j.items; shopOpts = j.shops || []; catOpts = j.cats || []; live = true; savedAt = at; stale = false; draw();
    }, function (e, had) { console.info("shopping_live_unavailable", e.message); if (had) { stale = true; draw(); } });
  })();

  /* ---------- 分帳 ----------
     帳目在 Notion「帳目」（/api/ledger）。一筆＝誰付了多少、要哪幾家分、怎麼分。日圓和台幣分開結算。
     每家分多少：分人頭＝大人＋小孩；不算小孩＝大人；小孩算0.5＝大人＋小孩÷2；一家一份＝每家 1 份；自訂＝照比例（代購時是份數）。
     結算：每家「付了」減「該分」，正的要收、負的要付，再配成最少幾筆轉帳。人數來自 Notion「旅伴」的大人數、小孩數。
     記一筆的視窗（T.ledgerOpen）逛街頁按「已買」時也會叫出來。 */
  (function () {
    var box = document.getElementById("lg");
    if (!box || T.guest || !FAM) return;
    var L = T.ledger, F = L.f, me = FAM.adults, fams = T.people.families.map(function (f) { return f.adults; });
    var items = [], repays = [], accounts = [], payees = [], slips = [], rateVal = 0.2, feeVal = 0, loaded = false, dlg = null, savedAt = 0, stale = false;
    /* 清單看哪一種（all＝全部帳目、mine＝我家花的）和分類篩選；記在這支手機上 */
    var VK = "nagoya2027.lgview", view = "all", catF = "", group = "day", chartOpen = true, others = false, rfdF = false, folded = {}, dayFold = {}, storeOpen = {};
    try { var vs = JSON.parse(localStorage.getItem(VK)) || {}; view = vs.view === "mine" ? "mine" : "all"; catF = L.cats.indexOf(vs.cat) >= 0 ? vs.cat : ""; group = vs.group === "cat" ? "cat" : "day"; chartOpen = vs.chart !== false; } catch (x) {}
    function saveView() { try { localStorage.setItem(VK, JSON.stringify({ view: view, cat: catF, group: group, chart: chartOpen })); } catch (x) {} }
    function famOf(n) { return T.people.families.filter(function (f) { return f.adults === n; })[0]; }
    function weight(it, n) {
      if (it.method === "自訂") return +(it.ratio && it.ratio[n]) || 0;   /* 舊的帳目：照自訂比例 */
      var f = famOf(n), a = f ? f.na || 0 : 0, k = f ? f.nk || 0 : 0;
      if (it.method === "一家一份") return 1;
      return it.method === "不算小孩" ? a : it.method === "小孩算0.5" ? a + k / 2 : a + k;
    }
    /* 每家分多少。有明細時：寫了家庭的那幾行直接算那一家，「大家分」的加起來照分攤方式分給勾的那幾家；
       明細加起來跟金額不一樣（折扣、稅）就照各家比例放大縮小 */
    var SHARED = "大家分";
    function spread(it, amt, out) {
      var w = {}, tot = 0;
      it.among.forEach(function (n) { w[n] = weight(it, n); tot += w[n]; });
      it.among.forEach(function (n) { if (tot) out[n] = (out[n] || 0) + amt * w[n] / tot; });
    }
    /* 固定金額：手動改過金額的家庭就是那個數；剩下的錢照原本算出來的比例分給其他家 */
    function shares(it) {
      /* 存檔時算好、存在分攤表的數字（之後旅伴人數改了也不會變）；加起來跟金額對不上（有人在 Notion 改過金額）就重算 */
      if (it.split) {
        var sp = {}, tot = 0;
        for (var n0 in it.split) { sp[n0] = it.split[n0]; tot += it.split[n0]; }
        if (Math.abs(tot - it.amount) < 0.05 + Object.keys(sp).length * 0.01) return sp;
      }
      var base = baseShares(it), fx = it.fixed || {}, keys = Object.keys(fx).filter(function (n) { return it.among.indexOf(n) >= 0; });
      if (!keys.length) return wholeShares(base, it.amount);
      var out = {}, left = it.amount, rest = 0;
      keys.forEach(function (n) { out[n] = fx[n]; left -= fx[n]; });
      Object.keys(base).forEach(function (n) { if (!(n in out)) rest += base[n]; });
      left = Math.max(0, left);   /* 固定的超過金額時其他家算 0（存檔會擋下來） */
      Object.keys(base).forEach(function (n) { if (!(n in out)) out[n] = rest ? base[n] * left / rest : 0; });
      return wholeShares(out, it.amount);
    }
    /* 金額是整數時，各家也分成整數：先無條件捨去，差的幾塊給小數最大的幾家（最大餘數法），加起來剛好等於金額，
       不會出現 ¥10,259.23 這種數字。對不起來（例如手動填的金額有小數）就照原本的 */
    function wholeShares(out, amount) {
      if (Math.round(amount) !== amount) return out;
      var ks = Object.keys(out), fl = {}, left = amount;
      ks.forEach(function (k) { fl[k] = Math.floor(out[k] + 1e-9); left -= fl[k]; });
      ks.slice().sort(function (a, b) { return (out[b] - fl[b]) - (out[a] - fl[a]); }).forEach(function (k) {
        if (left >= 1 && out[k] - fl[k] > 1e-9) { fl[k] += 1; left -= 1; }
      });
      return Math.abs(left) < 1e-6 ? fl : out;
    }
    /* 明細每一行實際算的金額（加起來等於實付金額）：照比例（實付 ÷ 明細合計，折扣、零頭攤進去）。
       2026/11 起退稅是先付稅、出境再退，刷的就是含稅價，稅率只拿來估退稅（見 refundOf） */
    function lineAdj(it) {
      var ls = it.lines || [], total = ls.reduce(function (t, l) { return t + l.amount; }, 0), k = total > 0 && it.amount > 0 ? it.amount / total : 1;
      return ls.map(function (l) { return l.amount * k; });
    }
    /* 會退稅的帳：退回的錢歸付錢那家，所以大家照「金額 − 退回」分。
       退回：填了實際退回就用它；不然＝每一行的稅（明細的稅率：食品 8%、不退稅 0、其他 10%；沒明細照 10%）×（1 − 手續費 %）。
       手續費：這筆有填就用這筆的，沒填用記帳設定的（大家共用，預設 2%） */
    function feeOf(it) { return typeof it.refundFee === "number" && it.refundFee >= 0 ? it.refundFee : feeVal; }
    function rateOf(t) { return t === "8" ? 0.08 : t === "0" ? 0 : 0.1; }
    function rnd(x, cur) { return cur === "日圓" ? Math.round(x) : Math.round(x * 100) / 100; }
    /* 未稅：明細每一行（照比例調整後的含稅價）÷（1＋稅率）；沒明細照 10%。adj 是每一行的含稅價 */
    function exOf(it) {
      var ls = it.lines || [], adj = lineAdj(it);
      var per = ls.map(function (l, i) { return adj[i] / (1 + rateOf(l.tax)); });
      return { total: ls.length ? per.reduce(function (s, x) { return s + x; }, 0) : it.amount / 1.1, per: per, adj: adj };
    }
    function refundOf(it) {
      var ls = it.lines || [], ex = exOf(it);
      var tax = ls.length ? ex.adj.map(function (a, i) { return a - ex.per[i]; }) : [it.amount - ex.total];
      var t = tax.reduce(function (s, x) { return s + x; }, 0), got = it.refundGot > 0;
      /* 實際退回填台幣的：照刷卡匯率換回日圓 */
      var r = Math.min(it.amount, got ? (it.refundTwd && it.twd > 0 ? it.refundGot * it.amount / it.twd : it.refundGot) : t * (1 - feeOf(it) / 100));
      r = Math.round(it.amount) === it.amount ? Math.round(r) : Math.round(r * 100) / 100;
      return { total: r, tax: t, got: got, per: tax.map(function (x) { return t > 0 ? x * r / t : 0; }) };
    }
    /* 退回的金額怎麼寫：實際退回填台幣的照填的台幣，其他照這筆的幣別 */
    function gotText(it, r) { return r.got && it.refundTwd && it.twd > 0 ? money(it.refundGot, "台幣") : money(r.total, it.cur); }
    /* 拿來算錢的那一筆：會退稅的換成退稅後的金額（明細每一行扣掉自己的退稅，原價留在 orig；刷卡台幣、固定金額照比例），
       原本的那筆放在 raw（修改、帳戶餘額用）。不會退稅的原樣 */
    function netItem(it) {
      if (!it || it.raw || !it.refund || !(it.amount > 0)) return it;
      var r = refundOf(it), net = Math.max(0, it.amount - r.total), k = net / it.amount, adj = lineAdj(it), n = {};
      for (var key in it) n[key] = it[key];
      n.raw = it; n.gross = it.amount; n.refundAmt = r.total; n.amount = net;
      if (it.twd > 0) n.twd = Math.round((it.refundTwd && it.refundGot > 0 ? it.twd - it.refundGot : it.twd * k) * 100) / 100;
      n.lines = (it.lines || []).map(function (l, i) { return { name: l.name, who: l.who, jan: l.jan, tax: l.tax, orig: l.amount, amount: Math.max(0, adj[i] - r.per[i]) }; });
      n.fixed = {};
      for (var fk in it.fixed || {}) n.fixed[fk] = it.fixed[fk] * k;
      return n;
    }
    function baseShares(it) {
      var out = {}, lines = it.lines || [], shared = 0, sum = 0;
      if (!lines.length) { spread(it, it.amount, out); return out; }
      var adj = lineAdj(it);
      lines.forEach(function (l, i) { if (l.who === SHARED) shared += adj[i]; else out[l.who] = (out[l.who] || 0) + adj[i]; });
      if (shared > 0) spread(it, shared, out);
      for (var n in out) sum += out[n];
      if (sum > 0 && it.amount > 0) for (var k in out) out[k] = out[k] * it.amount / sum;
      return out;
    }
    /* 自己家的：算下來只有付錢那一家要分（不影響誰給誰，結算表不算，另外列「自己花的」） */
    function isSelf(it) {
      var s = shares(it), ks = Object.keys(s).filter(function (k) { return s[k] > 0.005; });
      return ks.length === 1 && ks[0] === it.payer;
    }
    /* 金額顯示到小數點後兩位（整數就不顯示小數），分攤除不盡時看得到零頭 */
    function money(v, cur) { return (cur === "台幣" ? "NT$" : "¥") + (Math.round(v * 100) / 100).toLocaleString("en-US", { maximumFractionDigits: 2 }); }
    /* 日圓匯率（1 日圓換多少台幣）：Notion「記帳設定」表，結算那裡大家都可以改，預設 0.2。現在只在抓不到每天匯率時用 */
    function rate() { return rateVal > 0 && rateVal < 10 ? rateVal : 0; }
    /* 花錢那天的匯率 */
    function dayRate(it) { var x = FX.on(it.date); return x ? x.rate : rate(); }
    /* 一筆帳換成台幣的比例：台幣 1；日圓有填刷卡實付就是 實付 ÷ 日圓金額，沒填用花錢那天的匯率 */
    function toTwd(it) { return it.cur !== "日圓" ? 1 : it.twd > 0 && it.amount > 0 ? it.twd / it.amount : dayRate(it); }
    /* 日圓、台幣分開結算（匯率是還款時兩家自己決定的，見 askRepay）。
       日圓的帳有填刷卡實付台幣的，付錢的那家實際付的是台幣，所以算在台幣這邊：付了＝實付台幣，各家照比例換算 */
    function settleCur(it) { return it.cur === "日圓" && it.twd > 0 ? "台幣" : it.cur; }
    /* 顯示花費用的比例：刷卡實付台幣的日圓帳，金額、各家分到的、明細實際算的，都換成實付的台幣（日圓原價當小字） */
    function showK(it) { return settleCur(it) !== it.cur ? it.twd / it.amount : 1; }
    function showMoney(v, it) { var k = showK(it); return money(k === 1 ? v : Math.round(v * k), settleCur(it)); }
    function settle(cur) {
      var eps = 0.005;
      var ki = function (it) { return settleCur(it) !== it.cur ? it.twd / it.amount : 1; };
      var paid = {}, owe = {}, mineOnly = {}, all = items.filter(function (x) { return settleCur(x) === cur; });
      if (!all.length) return null;
      all.forEach(function (it) { if (isSelf(it)) mineOnly[it.payer] = (mineOnly[it.payer] || 0) + it.amount * ki(it); });
      var list = all.filter(function (it) { return !isSelf(it); });
      list.forEach(function (it) {
        var f = ki(it);
        paid[it.payer] = (paid[it.payer] || 0) + it.amount * f;
        var s = shares(it);
        for (var n in s) owe[n] = (owe[n] || 0) + s[n] * f;
      });
      var names = fams.filter(function (n) { return paid[n] || owe[n]; }), bal = {};
      names.forEach(function (n) { bal[n] = (paid[n] || 0) - (owe[n] || 0); });
      /* 已經還的錢（「還款」表）：還錢的那家差額加回來、收錢的那家扣掉；帳目本身不動 */
      var rp = repays.filter(function (x) { return x.cur === cur; });
      rp.forEach(function (x) {
        [x.from, x.to].forEach(function (n) { if (names.indexOf(n) < 0) { names.push(n); bal[n] = 0; } });
        bal[x.from] += x.amount; bal[x.to] -= x.amount;
      });
      /* 配對：欠最多的先還給收最多的 */
      var cr = names.filter(function (n) { return bal[n] > eps; }).map(function (n) { return [n, bal[n]]; }).sort(function (a, b) { return b[1] - a[1]; });
      var db = names.filter(function (n) { return bal[n] < -eps; }).map(function (n) { return [n, -bal[n]]; }).sort(function (a, b) { return b[1] - a[1]; });
      var moves = [], i = 0, j = 0;
      while (i < db.length && j < cr.length) {
        var x = Math.min(db[i][1], cr[j][1]);
        if (x >= eps) moves.push([db[i][0], cr[j][0], x]);
        db[i][1] -= x; cr[j][1] -= x;
        if (db[i][1] < eps) i++;
        if (cr[j][1] < eps) j++;
      }
      return { names: names, paid: paid, owe: owe, bal: bal, moves: moves, repays: rp, self: mineOnly, eps: eps, out: cur,
        total: list.reduce(function (s, x) { return s + x.amount * ki(x); }, 0) };
    }
    function draw() {
      if (!loaded) return;
      /* 順序：新增、帳目清單、最下面才是結算（旅行結束才用得到） */
      var html = (stale && savedAt ? '<p class="sp-msg">' + L.staleAt.replace("{t}", savedTime(savedAt)) + "</p>" : "") + '<div class="lg-top"><button type="button" class="lg-add">' + L.add + "</button></div>";
      html += acctPart();
      html += sec(L.listTitle, items.length ? items.length + " 筆" : "") + (items.length ? listPart() : '<p class="fine">' + L.empty + "</p>");
      ["日圓", "台幣"].forEach(function (cur) {
        var r = settle(cur);
        if (!r) return;
        var title = L.settleTitle + "（" + cur + "）", mv = function (v) { return money(v, cur); };
        if (!r.names.length) { html += sec(title) + '<p class="fine">' + L.even + '</p><p class="fine lg-selfsum">' + L.selfSum + "：" + fams.filter(function (n) { return r.self[n]; }).map(function (n) { return n + " " + money(r.self[n], cur); }).join("、") + "</p>"; return; }
        html += sec(title, mv(r.total)) +
          '<div class="ledger lg-sum"><div class="row row-head"><span class="cell-w">' + L.fam + '</span><span class="cell-w">' + L.paid + '</span><span class="cell-w">' + L.owe + '</span><span class="cell-w">' + (r.repays.length ? L.netLeft : L.net) + "</span></div>" +
          each(r.names, function (n) {
            var b = r.bal[n];
            return '<div class="row' + (n === me ? " is-mine" : "") + '"><span class="cell">' + n + '</span><span class="num">' + mv(r.paid[n] || 0) + '</span><span class="num">' + mv(r.owe[n] || 0) +
              '</span><span class="num ' + (b > r.eps ? "lg-pos" : b < -r.eps ? "lg-neg" : "") + '">' + (b > r.eps ? "+" : b < -r.eps ? "−" : "") + mv(Math.abs(b)) + "</span></div>";
          }) + "</div>" +
          '<div class="lg-moves">' + (r.moves.length ? each(r.moves, function (m) { return moveRow(m, cur); }) : '<p class="fine">' + (r.repays.length ? L.settled : L.even) + "</p>") + "</div>" +
          repayList(r.repays, cur) +
          (Object.keys(r.self).length ? '<p class="fine lg-selfsum">' + L.selfSum + "：" + fams.filter(function (n) { return r.self[n]; }).map(function (n) { return n + " " + money(r.self[n], cur); }).join("、") + "</p>" : "");
      });
      if (items.some(function (x) { return x.raw; })) html += '<p class="fine lg-feeline"><label class="lg-rate">' + L.feeLabel + ' <input class="lg-feein" type="number" inputmode="decimal" step="0.1" min="0" max="99" value="' + feeVal + '"> %</label>　' + L.feeNote + "</p>";
      /* 退稅還是預估的帳：列出來，點了打開那筆，退款入帳後填實際退回 */
      var todo = items.map(function (x, i) { return { x: x, i: i }; }).filter(function (o) { return o.x.raw && !(o.x.raw.refundGot > 0); });
      if (todo.length) html += '<p class="fine lg-est">' + L.refundTodo.replace("{n}", todo.length) + '</p><p class="lg-rfdtodo">' +
        each(todo, function (o) { return '<button type="button" class="lg-rfdgo" data-i="' + o.i + '">' + o.x.title + " " + money(o.x.refundAmt, o.x.cur) + "</button>"; }) + "</p>";
      if (items.some(function (x) { return x.raw && x.payer === me; })) html += '<p class="lg-rfdtodo"><label class="lg-rfdgo lg-slipbtn"><input type="file" name="rfdslip" accept="image/*" hidden>' + L.slipBtn + '</label></p><p class="fine lg-slipst" hidden></p>';
      if (items.length) html += '<p class="lg-export"><button type="button" data-exp="items">' + L.expItems + '</button><button type="button" data-exp="mine">' + L.expMine + '</button><button type="button" data-exp="settle">' + L.expSettle + "</button></p>";
      box.innerHTML = html;
    }
    function load() {
      liveData("api/ledger", function (j, at) { feeVal = typeof j.fee === "number" ? j.fee : 0; items = (j.items || []).map(netItem); slips = j.slips || []; repays = j.repays || []; accounts = j.accounts || []; payees = j.payees || []; rateVal = typeof j.rate === "number" ? j.rate : 0.2; loaded = true; savedAt = at; stale = false; draw(); if (!at) ensureCash(); FX.need(items.map(function (x) { return x.date; }).filter(Boolean).sort()[0] || "", draw); }, function (x, had) {
        console.warn("ledger_load_failed", x.message);
        if (had) { stale = true; draw(); } else box.innerHTML = '<p class="fine">' + L.loadFail + "</p>";
      });
    }
    /* 帳目清單的一筆：品名和金額、分類·誰付·怎麼分·小圖示、有分到錢的各家（自己家標亮） */
    function itemRow(i) {
      var it = items[i], s = shares(it), self = isSelf(it), who = fams.filter(function (n) { return s[n] > 0.005; });
      Object.keys(s).forEach(function (n) { if (s[n] > 0.005 && who.indexOf(n) < 0) who.push(n); });
      var how = it.method === "自訂" ? L.methods["自訂"] : it.method;
      return '<button type="button" class="lg-row' + (self ? " is-self" : "") + '" data-i="' + i + '">' +
        '<span class="lg-rtop"><span class="lg-t">' + it.title + "</span>" + (self ? '<span class="lg-c lg-self">' + L.selfTag + "</span>" : "") + '<span class="lg-a">' + showMoney(it.amount, it) + (showK(it) !== 1 ? '<small class="lg-orig">' + money(it.amount, it.cur) + "</small>" : "") + "</span></span>" +
        '<span class="lg-meta"><span>' + it.cat + "</span><span>" + it.payer + " " + L.paidBy + "</span>" + (it.twd ? '<span class="' + (it.twdEst ? "lg-est" : "") + '">' + L.twdPaid + (it.twdEst ? L.estTag : "") + "</span>" : "") + (self ? "" : "<span>" + how + "</span>") +
          (it.raw ? '<span class="lg-rfd">' + L.refundTag.replace("{a}", money(it.gross, it.cur)).replace("{b}", money(rnd(exOf(it.raw).total, it.cur), it.cur)) + "</span>" + (it.raw.refundGot > 0 ? "" : '<span class="lg-est">' + L.refundEstTag + "</span>") : "") +
          ((it.lines || []).length ? "<span>" + L.linesTag + " " + it.lines.length + "</span>" : "") + zoomIcon(it.receipts, "🧾", L.hasPhoto) + zoomIcon(it.photos, "📷", L.hasItemPhoto) + "</span>" +
        (self ? "" : '<span class="lg-shares">' + each(who, function (n) { return '<span class="lg-sh' + (n === me ? " is-mine" : "") + '">' + n + " " + showMoney(s[n], it) + "</span>"; }) + "</span>") +
        "</button>";
    }
    /* 我家花的一行：品名和我家分到的錢、分類·哪一筆·誰付的 */
    function mineRow(r) {
      return '<button type="button" class="lg-row lg-mine" data-i="' + r.i + '"><span class="lg-rtop"><span class="lg-t">' + r.name + '</span><span class="lg-a">' + money(r.amt, r.cur) + "</span></span>" +
        '<span class="lg-meta"><span>' + r.cat + "</span>" + (r.sub ? "<span>" + r.sub + "</span>" : "") + "<span>" + (r.payer === me ? L.minePaid : r.payer + " " + L.paidFor) + "</span></span></button>";
    }
    /* 小計：日圓、台幣分開 */
    function sumText(list) {
      var t = {};
      list.forEach(function (r) { t[r.cur] = (t[r.cur] || 0) + r.amt; });
      return ["日圓", "台幣"].filter(function (c) { return t[c] > 0.005; }).map(function (c) { return money(t[c], c); }).join("・") || money(0, "日圓");
    }
    /* 清單上面：全部帳目／我家花的、照日期／照分類、分類統計圖（點一條只看那一類，再點一次看全部）；下面是清單 */
    function listPart() {
      var mine = view === "mine";
      /* 帳目清單只列跟我家有關的（我家付的、有分到的、我家記的）；別家自己的帳收在最下面，按了才列出來 */
      var rel = function (it) { return !me || it.payer === me || it.by === me || shares(it)[me] > 0.005; };
      var nOther = mine ? 0 : items.filter(function (it) { return !rel(it); }).length;
      var rows = mine ? mineEntries().map(function (r) { r.html = mineRow(r); return r; }) :
        items.map(function (it, i) { return { i: i, date: it.date || "", cur: settleCur(it), cat: it.cat, amt: it.amount * showK(it) }; })
          .filter(function (r) { return others || rel(items[r.i]); })
          .sort(function (a, b) { return b.date.localeCompare(a.date) || a.i - b.i; }).map(function (r) { r.html = itemRow(r.i); return r; });
      /* 只看會退稅的帳（有會退稅的帳才出現這顆按鈕） */
      var hasRfd = items.some(function (it) { return it.raw; });
      if (rfdF && hasRfd) rows = rows.filter(function (r) { return items[r.i].raw; });   /* 統計圖也只算退稅的 */
      var shown = rows.filter(function (r) { return !catF || r.cat === catF; });
      var tog = function (key, list) { return '<div class="lg-views" role="group">' + each(list, function (o) { return '<button type="button" data-' + key + '="' + o[0] + '" aria-pressed="' + o[2] + '">' + o[1] + "</button>"; }) + "</div>"; };
      var html = '<div class="lg-tools">' + tog("view", [["all", L.viewAll, !mine], ["mine", L.viewMine, mine]]) + tog("group", [["day", L.byDay, group === "day"], ["cat", L.byCat, group === "cat"]]) + (hasRfd ? tog("rfd", [["", L.onlyRefund, rfdF]]) : "") + "</div>" +
        (rows.length ? catChart(rows) : "");
      if (mine) {
        var yen = 0, twd = 0;
        shown.forEach(function (r) { if (r.cur === "日圓") { yen += r.amt; twd += r.amt * toTwd(items[r.i]); } else twd += r.amt; });
        html += '<p class="lg-minesum">' + (catF ? L.mineCat.replace("{c}", catF) : L.mineTotal) + "　<b>" + sumText(shown) + "</b>" +
          (yen > 0.005 ? '<span class="lg-approx">' + L.approxTwd.replace("{a}", money(Math.round(twd), "台幣")) +
            (FX.last() ? '<span class="lg-rate">' + L.rateDay.replace("{d}", FX.last().md).replace("{r}", FX.last().rate) + "</span></span>" :
            '<label class="lg-rate">' + L.rateLabel + ' <input class="lg-ratein" type="number" inputmode="decimal" step="0.001" min="0.001" max="9.999" value="' + rate() + '"> ' + L.rateUnit + "</label></span>") : "") + "</p>";
      }
      var list = group === "cat" ? byCat(shown) : byDay(shown);
      return html + (list ? '<div class="lg-list">' + list + "</div>" : '<p class="fine">' + (mine ? L.mineEmpty : L.catEmpty) + "</p>") +
        (nOther ? '<button type="button" class="lg-call" data-others="">' + (others ? L.othersHide : L.othersShow).replace("{n}", nOther) + "</button>" : "");
    }
    /* 分類統計圖：一種幣別一組橫條，照金額大到小，旁邊是金額和佔幾成。只有一個系列，所以全部同一個顏色、不用圖例。
       標題列點了可以收起來（收起來時標題旁邊顯示合計），選擇記在手機上 */
    function catChart(rows) {
      var curs = ["日圓", "台幣"].filter(function (c) { return rows.some(function (r) { return r.cur === c; }); });
      var head = '<button type="button" class="lg-ctog" data-chart="" aria-expanded="' + chartOpen + '"><span>' + L.chartTitle + "</span>" + (chartOpen ? "" : "<b>" + sumText(rows) + "</b>") + "</button>";
      if (!chartOpen) return '<div class="lg-chart is-closed">' + head + (catF ? '<button type="button" class="lg-call" data-cat="">' + L.showAll.replace("{c}", catF) + "</button>" : "") + "</div>";
      return '<div class="lg-chart' + (catF ? " is-filtered" : "") + '">' + head + each(curs, function (c) {
        var t = {}, tot = 0;
        rows.forEach(function (r) { if (r.cur === c) { t[r.cat] = (t[r.cat] || 0) + r.amt; tot += r.amt; } });
        var cats = L.cats.filter(function (k) { return t[k] > 0.005; }).sort(function (a, b) { return t[b] - t[a]; }), max = t[cats[0]] || 1;
        return '<div class="lg-cgrp"><p class="lg-chead"><span>' + (curs.length > 1 ? c + " " : "") + L.chartTotal + "</span><b>" + money(tot, c) + "</b></p>" + each(cats, function (k) {
          var p = tot ? Math.round(t[k] / tot * 100) : 0;
          return '<button type="button" class="lg-bar" data-cat="' + attr(k) + '" aria-pressed="' + (catF === k) + '" title="' + attr(k + " " + money(t[k], c) + "（" + p + "%）") + '">' +
            '<span class="lg-bl">' + k + '</span><span class="lg-bt"><span class="lg-bf" style="width:' + Math.max(1.5, t[k] / max * 100).toFixed(1) + '%"></span></span>' +
            '<span class="lg-bv">' + money(t[k], c) + "<small>" + p + "%</small></span></button>";
        }) + "</div>";
      }) + (catF ? '<button type="button" class="lg-call" data-cat="">' + L.showAll.replace("{c}", catF) + "</button>" : "") + "</div>";
    }
    /* 照日期：新的在上面，每天一個小標題 */
    /* 照日期：新的在上面；每天一個標題（旁邊是那天的小計，點了可以收起來），底下是那天的帳 */
    function byDay(list) {
      var html = "", k = 0;
      while (k < list.length) {
        var d = list[k].date, j = k;
        while (j < list.length && list[j].date === d) j++;
        var day = list.slice(k, j), open = !dayFold[d];
        html += '<button type="button" class="lg-day" data-day="' + attr(d) + '" aria-expanded="' + open + '"><span>' + dayLabel(d) + "</span><b>" + sumText(day) + "</b></button>" + (open ? storeRows(day) : "");
        k = j;
      }
      return html;
    }
    /* 我家花的：同一張收據（同一筆帳）好幾樣東西時，先收在那家店底下（店名、幾樣、小計），點了才展開 */
    function storeRows(list) {
      if (view !== "mine") return each(list, function (r) { return r.html; });
      var html = "", k = 0;
      while (k < list.length) {
        var i = list[k].i, j = k;
        while (j < list.length && list[j].i === i) j++;
        var grp = list.slice(k, j);
        if (grp.length > 1) {
          var open = !!storeOpen[i];
          html += '<button type="button" class="lg-store" data-store="' + i + '" aria-expanded="' + open + '"><span class="lg-t">' + items[i].title + '</span><span class="lg-c">' + L.storeItems.replace("{n}", grp.length) + "</span><b>" + sumText(grp) + "</b></button>" +
            (open ? '<div class="lg-store-rows">' + each(grp, function (r) { return r.html; }) + "</div>" : "");
        } else html += grp[0].html;
        k = j;
      }
      return html;
    }
    /* 照分類：一類一塊，標題旁邊是小計，點標題可以收起來 */
    function byCat(list) {
      return each(L.cats.filter(function (k) { return list.some(function (r) { return r.cat === k; }); }), function (k) {
        var mine = list.filter(function (r) { return r.cat === k; }), open = !folded[k];
        return '<button type="button" class="lg-ghead" data-fold="' + attr(k) + '" aria-expanded="' + open + '"><span>' + k + " <small>" + mine.length + "</small></span><b>" + sumText(mine) + "</b></button>" +
          (open ? storeRows(mine) : "");
      });
    }
    /* 我家花的：這趟旅行我家實際花了多少。每一筆裡我家分到的錢都算，不管是誰先付的（別人墊的也算）。
       有明細時，寫我家的那幾樣各列一行（照折扣、稅放大縮小），剩下照比例分到的另外一行 */
    function mineEntries() {
      var out = [];
      items.forEach(function (it, i) {
        var s = shares(it), mine = s[me] || 0;
        if (mine <= 0.005) return;
        var base = { i: i, date: it.date || "", cur: settleCur(it), cat: it.cat, payer: it.payer }, lines = it.lines || [], rows = [], adj = lineAdj(it), used = 0;
        var whole = Math.round(it.amount) === it.amount;
        if (lines.length) {
          lines.forEach(function (l, j) {
            if (l.who !== me) return;
            var a = whole ? Math.round(adj[j]) : adj[j];
            used += a; rows.push({ name: l.name, sub: it.title, amt: a });
          });
          /* 照比例分到的錢：拆回「大家分」的那幾行，各寫品名和我家分到多少（不然只看得到店名，不知道買了什麼） */
          var rest = mine - used, sh = [];
          lines.forEach(function (l, j) { if (l.who === SHARED) sh.push(j); });
          var tot = sh.reduce(function (t, j) { return t + adj[j]; }, 0);
          if (rest < -0.01) rows = [{ name: it.title, amt: mine }];   /* 手動改過金額，明細對不上：整筆列一行 */
          else if (rest > 0.01 && sh.length && tot > 0) {
            var left = rest;
            sh.forEach(function (j, n) {
              var a = n === sh.length - 1 ? left : rest * adj[j] / tot;
              if (whole && n < sh.length - 1) a = Math.round(a);
              left -= a;
              rows.push({ name: lines[j].name, sub: it.title + "・" + L.mineSharedTag, amt: a });
            });
          } else if (rest > 0.01) rows.push({ name: it.title, sub: L.mineShared, amt: rest });
          if (!rows.length) rows.push({ name: it.title, amt: mine });
        } else rows.push({ name: it.title, amt: mine });
        var sk = showK(it);
        rows.forEach(function (r) { var o = {}; for (var k0 in base) o[k0] = base[k0]; for (var k1 in r) o[k1] = r[k1]; if (sk !== 1) o.amt = Math.round(o.amt * sk); out.push(o); });
      });
      return out.sort(function (a, b) { return b.date.localeCompare(a.date) || a.i - b.i; });
    }
    function dayLabel(d) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return L.noDate;
      var t = new Date(d + "T00:00:00");
      return (+d.slice(5, 7)) + "/" + (+d.slice(8)) + "（" + "日一二三四五六"[t.getDay()] + "）";
    }
    function zoomIcon(list, icon, label) {
      list = list || [];
      return list.length ? '<span class="lg-r" role="button" aria-label="' + attr(label) + '" data-zoom="' + attr(list[0]) + '" data-zoom-list="' + attr(JSON.stringify(list)) + '">' + icon + (list.length > 1 ? list.length : "") + "</span>" : "";
    }
    function today() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
    function plain(h) { return String(h || "").replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&"); }

    /* 記一筆／修改：o.item 是要改的那筆；o.shopItem 是從待購清單按「已買」叫出來的那樣商品 */
    function open(o) {
      /* 帳目還是手機存的舊資料時先不准記、不准改 */
      if (savedAt) { tell(L.waitFresh); return; }
      o = o || {};
      var it = o.item && (o.item.raw || o.item), sh = o.shopItem;
      var v = it ? JSON.parse(JSON.stringify(it)) : {
        title: sh ? plain(sh.name) : "", amount: sh && sh.price ? sh.price : "", cur: "日圓", date: today(), cat: sh ? "購物" : "其他",
        payer: me, method: "分人頭", among: sh ? [me] : fams.slice(), ratio: {}, fixed: {}, note: "", shop: sh ? sh.id : ""
      };
      if (it) { v.title = plain(it.title); v.note = plain(it.note); v.fixed = v.fixed || {}; v.ratio = v.ratio || {}; }
      if (!dlg) {
        dlg = document.createElement("dialog");
        dlg.className = "teampick lg-dlg";
        document.body.appendChild(dlg);
        dlg.addEventListener("input", function (e) {
          /* 直接改某家的金額：那家固定；清空就不固定，回到照方式分 */
          var a = e.target.closest(".lg-amtin");
          if (a) a.closest(".lg-fam").classList.toggle("is-fixed", a.value.trim() !== "");
          /* 改比例：方式變成「自訂比例」，按鈕都不亮，金額照新的比例重算 */
          var w = e.target.closest(".lg-wtin");
          if (w) { w.classList.add("is-manual"); setMethod(w.form, "自訂"); }
          /* 填未稅那格：換回含稅填進金額（存的一律是含稅價）。整筆照明細的稅率換，沒明細照 10% */
          var lx = e.target.closest(".lx"), ex = e.target.name === "exam" ? e.target : null, fm = e.target.form;
          if (lx) { var lr = lx.closest(".lg-line"); lr.querySelector(".la").value = lx.value === "" ? "" : rnd(+lx.value * (1 + rateOf(lr.querySelector(".lt").value)), fm.elements.namedItem("cur").value); }
          if (ex) {
            var ls0 = read(fm).lines, inc = 0, exs = 0;
            ls0.forEach(function (l) { inc += l.amount; exs += l.amount / (1 + rateOf(l.tax)); });
            fm.elements.namedItem("amount").value = ex.value === "" ? "" : rnd(+ex.value * (exs > 0 ? inc / exs : 1.1), fm.elements.namedItem("cur").value);
          }
          preview(a || w || lx || ex);
        });
        dlg.addEventListener("change", function (e) {
          if (/^pick:/.test(e.target.name || "")) { addPh(e.target); return; }
          if (e.target.name === "cur") e.target.form.querySelector(".lg-twd").hidden = e.target.value === "台幣";
          if (e.target.name === "refund") { e.target.form.querySelector(".lg-refx").hidden = !e.target.checked; taxMode(e.target.form, e.target.checked); }
          if (e.target.name === "payer") fillAcct(e.target.form, e.target.value, lastAcct(e.target.value) || defaultCash(e.target.value));
          if (e.target.name === "acct" || e.target.name === "cur" || e.target.name === "payer") twdHint(e.target.form);
          preview();
        });
        dlg.addEventListener("click", function (e) {
          var f = dlg.querySelector("form");
          var thx = e.target.closest(".lg-thx");
          if (thx) { e.preventDefault(); dropPh(f, thx); return; }
          var aib = e.target.closest(".lg-aib");
          if (aib) { e.preventDefault(); readReceipt(f, f._new.receipts[+aib.getAttribute("data-n")], aib); return; }
          if (e.target.closest(".lg-addline")) { f.querySelector(".lg-lrows").insertAdjacentHTML("beforeend", lineRow({ who: f.elements.namedItem("payer").value })); preview(); return; }
          var rm = e.target.closest(".lg-rmline");
          if (rm) { askDel(L.delLineAsk).then(function (yes) { if (yes) { rm.closest(".lg-line").remove(); preview(); } }); return; }
          /* 怎麼分：按了就照這個方式，把金額重新填進打勾的家庭（手動改過的也一起重算） */
          var mb = e.target.closest(".lg-mbtn");
          if (mb) {
            setMethod(f, mb.getAttribute("data-m")); unfixAll(f);
            [].forEach.call(f.querySelectorAll(".lg-wtin.is-manual"), function (x) { x.classList.remove("is-manual"); });
            preview(); return;
          }
          var tb = e.target.closest(".lg-tipb");
          if (tb) {
            var tip = tb.closest(".lg-method, fieldset, .lg-ph").querySelector(".lg-tip");
            tip.hidden = !tip.hidden; tb.setAttribute("aria-expanded", !tip.hidden); return;
          }
          /* ✕：清掉手動填的。金額格回到照比例分；比例格回到按鈕方式的人數，手動比例都清光就亮回那顆按鈕 */
          var clr = e.target.closest(".lg-clr");
          if (clr) {
            e.preventDefault();
            var inp = clr.parentNode.querySelector("input");
            inp.value = "";
            if (inp.classList.contains("lg-amtin")) inp.closest(".lg-fam").classList.remove("is-fixed");
            else { inp.classList.remove("is-manual"); if (!f.querySelector(".lg-wtin.is-manual")) setMethod(f, f._base || "分人頭"); }
            preview(); return;
          }
          /* 快捷：全部，或某一組（春、鄉、祈）的那幾家 */
          var q = e.target.closest(".lg-quick [data-g]");
          if (q) {
            var g = q.getAttribute("data-g");
            [].forEach.call(f.querySelectorAll("input[name=among]"), function (c) { var fm = famOf(c.value); c.checked = g === "all" || (fm && fm.group === g); });
            preview(); return;
          }
          /* 自己家的：只勾付錢那一家，明細也全部改成那一家 */
          if (e.target.closest(".lg-selfbtn")) {
            var payer = f.elements.namedItem("payer").value;
            [].forEach.call(f.querySelectorAll("input[name=among]"), function (c) { c.checked = c.value === payer; });
            [].forEach.call(f.querySelectorAll(".lg-line .lw"), function (s) { s.value = payer; });
            unfixAll(f);
            preview();
          }
        });
      }
      /* 代購：全部家庭都可以勾（沒按「我要買」的也能幫他買），自己家排第一、有按「我要買」的排前面 */
      /* 說明文字收起來，標題旁的 ? 點了才展開 */
      var tipBtn = '<button type="button" class="lg-tipb" aria-label="' + attr(L.tipBtn) + '" aria-expanded="false">?</button>';
      /* 照片區：收據、商品照片各一區，縮圖一排（每張有 ✕），後面一顆加照片；收據的新照片多一顆 🔍 辨識 */
      function phBox(col) {
        var P = L.ph[col];
        return '<div class="sp-photo lg-ph" data-col="' + col + '"><span class="sp-plab">' + P.label + tipBtn + '</span><p class="fine lg-tip" hidden>' + P.tip + "</p>" +
          '<div class="sp-thumbs"></div><label class="sp-pick"><input name="pick:' + col + '" type="file" accept="image/*" multiple><span class="sp-pbtn">' + P.add + "</span></label>" +
          '<p class="fine sp-ai" hidden></p></div>';
      }
      var clrBtn = '<button type="button" class="lg-clr" aria-label="' + attr(L.clr) + '">✕</button>';
      var wantFams = sh ? [me].concat(fams.filter(function (n) { return n !== me && sh.want.indexOf(n) >= 0; }), fams.filter(function (n) { return n !== me && sh.want.indexOf(n) < 0; })) : fams;
      dlg.innerHTML = '<form class="tp-in sp-form lg-form"><h2>' + (it ? L.editTitle : sh ? L.fromShop + v.title : L.newTitle) + "</h2>" +
        (sh ? '<p class="fine">' + L.shopHint + "</p>" : "") +
        phBox("receipts") +
        "<label>" + F.title + '<input name="title" maxlength="80" required value="' + attr(v.title) + '"></label>' +
        '<div class="lg-amt"><label><span class="lg-amtlab">' + F.amount + '</span><input name="amount" type="number" inputmode="decimal" min="0" step="any" required value="' + attr(v.amount) + '"></label>' +
        "<label>" + F.cur + '<select name="cur">' + each(["日圓", "台幣"], function (c) { return "<option" + (c === v.cur ? " selected" : "") + ">" + c + "</option>"; }) + "</select></label></div>" +
        '<div class="lg-twd"' + (v.cur === "台幣" ? " hidden" : "") + "><label>" + F.twd + '<input name="twd" type="number" inputmode="decimal" min="0" step="any" placeholder="' + attr(F.twdPh) + '" value="' + attr(v.twd || "") + '"></label>' +
          /* 刷卡當下通知的是「約 NT$…」：新的帳預設勾「預估」，帳單入帳後回來改成確定金額、取消勾選 */
          '<label class="lg-chk"><input name="twdest" type="checkbox"' + (!it || it.twdEst || !it.twd ? " checked" : "") + "> " + F.twdEst + "</label></div>" +
        /* 會退稅：大家照退完稅的價格分，退回的錢歸付錢那家；手續費沒填用記帳設定的，退款入帳後可以填實際退回 */
        '<div class="lg-refund"><label class="lg-chk"><input name="refund" type="checkbox"' + (v.refund ? " checked" : "") + "> " + F.refund + "</label>" +
          '<div class="lg-refx"' + (v.refund ? "" : " hidden") + '><div class="lg-amt"><label>' + F.amountEx + '<input name="exam" type="number" inputmode="decimal" min="0" step="any"></label>' +
          "<label>" + F.refundFee + '<input name="rfee" type="number" inputmode="decimal" min="0" max="99" step="any" placeholder="' + attr(feeVal) + '" value="' + attr(typeof v.refundFee === "number" ? v.refundFee : "") + '"></label></div>' +
          '<p class="fine">' + F.refundFeeTip + "</p>" + '<div class="lg-amt"><label>' + F.refundGot + '<input name="rgot" type="number" inputmode="decimal" min="0" step="any" placeholder="' + attr(F.refundGotPh) + '" value="' + attr(v.refundGot || "") + '"></label>' +
          '<label class="lg-rgcur">' + F.refundGotCur + '<select name="rgcur"><option value="">日圓</option><option value="twd"' + (v.refundTwd ? " selected" : "") + ">" + F.refundGotTwd + "</option></select></label></div>" +
          '<p class="fine lg-est lg-refmin" hidden></p><p class="fine lg-refsum"></p></div></div>' +
        '<div class="lg-amt"><label>' + F.date + '<input name="date" type="date" value="' + attr(v.date || "") + '"></label>' +
        "<label>" + F.cat + '<select name="cat">' + each(L.cats, function (c) { return "<option" + (c === v.cat ? " selected" : "") + ">" + c + "</option>"; }) + "</select></label></div>" +
        "<label>" + F.payer + '<select name="payer">' + each(fams, function (n) { return '<option value="' + attr(n) + '"' + (n === v.payer ? " selected" : "") + ">" + n + "</option>"; }) + "</select></label>" +
        '<label class="lg-acctf">' + F.acct + '<select name="acct"></select></label>' +
        '<div class="lg-method"><span class="sp-plab">' + F.method + tipBtn + '</span><input type="hidden" name="method" value="' + attr(v.method) + '"><div class="lg-quick">' +
          each(L.mbtns, function (m) { return '<button type="button" class="lg-mbtn" data-m="' + m + '" aria-pressed="' + (m === v.method) + '">' + m + "</button>"; }) +
          '</div><p class="fine lg-tip" hidden>' + L.methodTip + "</p></div>" +
        '<fieldset class="lg-among"><legend>' + (sh ? L.forWho : F.among) + "</legend>" +
        (sh ? "" : '<div class="lg-quick"><button type="button" class="lg-selfbtn">' + L.selfBtn + '</button><button type="button" data-g="all">' + L.allFams + "</button>" + each(T.groups, function (g) {
          return '<button type="button" data-g="' + g.id + '"><span class="kanji g-' + g.id + '">' + g.tag + "</span>" + g.name + "</button>";
        }) + "</div>") + each(wantFams, function (n) {
          var fx = n in v.fixed && v.among.indexOf(n) >= 0;
          return '<div class="lg-fam' + (fx ? " is-fixed" : "") + '"><label class="lg-fname"><input type="checkbox" name="among" value="' + attr(n) + '"' + (v.among.indexOf(n) >= 0 ? " checked" : "") + "><span>" + n + "</span>" +
            (sh && n !== me && sh.want.indexOf(n) >= 0 ? '<span class="lg-c">' + L.wantTag + "</span>" : "") + "</label>" +
            '<span class="lg-cell"><input class="lg-wtin' + (v.method === "自訂" && v.ratio[n] ? " is-manual" : "") + '" name="w:' + attr(n) + '" type="number" inputmode="decimal" min="0" step="any" value="' + attr(v.method === "自訂" && v.ratio[n] ? v.ratio[n] : "") + '" aria-label="' + attr(n) + " " + F.ratio + '">' + clrBtn + "</span>" +
            '<span class="lg-cell"><input class="lg-amtin" name="a:' + attr(n) + '" type="number" inputmode="decimal" min="0" step="any" value="' + (fx ? attr(v.fixed[n]) : "") + '" aria-label="' + attr(n) + " " + F.amount + '">' + clrBtn + "</span></div>";
        }) + '<p class="fine lg-amtsum"></p></fieldset>' +
        '<fieldset class="lg-lines"><legend>' + L.linesTitle + tipBtn + '</legend><p class="fine lg-tip" hidden>' + L.linesTip + '</p><div class="lg-lhead" hidden>' + each(L.lhead, function (h) { return "<span>" + h + "</span>"; }) + '</div><div class="lg-lrows">' + each(v.lines || [], lineRow) + "</div>" +
        '<div class="lg-lbtns"><button type="button" class="lg-addline">' + L.addLine + "</button></div>" +
        '<p class="fine lg-taxtip" hidden>' + L.taxTip + '</p><p class="fine lg-lsum"></p></fieldset>' +
        phBox("photos") +
        "<label>" + F.note + '<input name="note" maxlength="200" value="' + attr(v.note || "") + '"></label>' +
        '<p class="sp-msg lg-err" hidden></p><div class="dbg-b lg-b"><button type="submit">' + L.save + "</button>" +
        (it ? '<button type="button" class="lg-del">' + L.del + "</button>" : "") + '<button type="button" class="lg-x">' + L.cancel + "</button></div></form>";
      var f = dlg.querySelector("form");
      f._base = v.method === "自訂" ? "分人頭" : v.method;
      taxMode(f, !!v.refund);
      fillAcct(f, v.payer, it ? v.acct || "" : lastAcct(v.payer) || defaultCash(v.payer));
      twdHint(f);
      f._old = { receipts: v.receipts || [], photos: v.photos || [] };
      f._keep = { receipts: f._old.receipts.map(function (u, i) { return i; }), photos: f._old.photos.map(function (u, i) { return i; }) };
      f._new = { receipts: [], photos: [] };
      drawPh(f, "receipts"); drawPh(f, "photos");
      f.addEventListener("submit", function (e) { e.preventDefault(); save(f, it, v); });
      dlg.querySelector(".lg-x").addEventListener("click", function () { dlg.close(); });
      if (it) dlg.querySelector(".lg-del").addEventListener("click", function () { del(it); });
      preview();
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    }
    function read(f) {
      var el = function (n) { return f.elements.namedItem(n); }, among = [], fixed = {}, ratio = {};
      [].forEach.call(f.querySelectorAll("input[name=among]"), function (c) {
        if (!c.checked) return;
        among.push(c.value);
        var row = c.closest(".lg-fam");
        ratio[c.value] = Math.max(0, +row.querySelector(".lg-wtin").value || 0);
        if (row.classList.contains("is-fixed")) fixed[c.value] = Math.max(0, +row.querySelector(".lg-amtin").value || 0);
      });
      var lines = [].map.call(f.querySelectorAll(".lg-line"), function (r) {
        return { name: r.querySelector(".ln").value.trim(), amount: +r.querySelector(".la").value || 0, who: r.querySelector(".lw").value, jan: r.getAttribute("data-jan") || "", tax: r.querySelector(".lt").value };
      }).filter(function (l) { return l.amount > 0; });
      var amount = +el("amount").value;
      if (!(amount > 0) && lines.length) amount = lines.reduce(function (s, l) { return s + l.amount; }, 0);
      return { title: el("title").value.trim(), amount: amount, cur: el("cur").value, twd: el("cur").value === "日圓" ? +el("twd").value || 0 : 0, twdEst: el("cur").value === "日圓" && +el("twd").value > 0 && el("twdest").checked, date: el("date").value, cat: el("cat").value,
        payer: el("payer").value, acct: el("acct").value, method: el("method").value, among: among, ratio: ratio, fixed: fixed, note: el("note").value, lines: lines,
        refund: el("refund").checked, refundFee: el("refund").checked && el("rfee").value.trim() !== "" ? Math.max(0, +el("rfee").value || 0) : null, refundGot: el("refund").checked ? Math.max(0, +el("rgot").value || 0) : 0,
        refundTwd: el("refund").checked && el("cur").value === "日圓" && +el("twd").value > 0 && el("rgcur").value === "twd" };
    }
    /* 勾了「會退稅」：金額寫明是含稅，多一格未稅金額；明細每一行多未稅和稅率（10%、8% 食品、不退稅），用來估退回多少 */
    function taxMode(f, on) {
      f.querySelector(".lg-lrows").classList.toggle("show-tax", on);
      f.querySelector(".lg-taxtip").hidden = !on;
      f.querySelector(".lg-lhead").hidden = !on;
      f.querySelector(".lg-amtlab").textContent = on ? F.amountIn : F.amount;
    }
    /* 明細的一行：品名、金額、誰的（某一家或大家分；畫面上叫「照上面比例分」，存進 Notion 還是「大家分」，舊資料才讀得懂） */
    function lineRow(l) {
      l = l || {};
      /* JAN 條碼不顯示，跟著這一行存起來（Notion 明細裡查得到） */
      return '<div class="lg-line"' + (l.jan ? ' data-jan="' + attr(l.jan) + '"' : "") + '><input class="ln" maxlength="60" placeholder="' + attr(L.lineName) + '" value="' + attr(plain(l.name || "")) + '">' +
        '<input class="la" type="number" inputmode="decimal" min="0" step="any" placeholder="' + attr(F.amount) + '" value="' + attr(l.amount || "") + '">' +
        '<input class="lx" type="number" inputmode="decimal" min="0" step="any" aria-label="' + attr(L.lhead[2]) + '">' +
        '<select class="lw"><option value="' + SHARED + '"' + (l.who === SHARED ? " selected" : "") + ">" + L.sharedLabel + "</option>" +
        each(fams, function (n) { return '<option value="' + attr(n) + '"' + (l.who === n ? " selected" : "") + ">" + n + "</option>"; }) + "</select>" +
        '<select class="lt" aria-label="' + attr(L.taxLabel) + '">' + each(L.taxOpts, function (o) { return '<option value="' + o[0] + '"' + ((l.tax || "") === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }) + "</select>" +
        '<button type="button" class="lg-rmline" aria-label="' + attr(L.rmLine) + '">✕</button></div>';
    }
    /* 一區的縮圖：原本存的（留著的）＋新選的；每張有 ✕，收據的新照片多一顆 🔍（按了才送 AI，不是收據就不會浪費額度） */
    function drawPh(f, col) {
      var box = f.querySelector('.lg-ph[data-col="' + col + '"] .sp-thumbs'), old = f._old[col];
      (box._urls || []).forEach(function (u) { URL.revokeObjectURL(u); });
      box._urls = f._new[col].map(function (file) { return URL.createObjectURL(file); });
      box.innerHTML = each(f._keep[col], function (i) {
        return '<span class="sp-th"><img src="' + attr(old[i]) + '" alt="" referrerpolicy="no-referrer" data-zoom=""><button type="button" class="lg-thx" data-col="' + col + '" data-k="' + i + '" aria-label="' + attr(L.photoDel) + '">✕</button></span>';
      }) + each(box._urls, function (u, n) {
        return '<span class="sp-th is-new"><img src="' + u + '" alt="" data-zoom=""><button type="button" class="lg-thx" data-col="' + col + '" data-n="' + n + '" aria-label="' + attr(L.photoDel) + '">✕</button>' +
          (col === "receipts" ? '<button type="button" class="lg-aib" data-n="' + n + '">' + L.aiBtn + "</button>" : "") + "</span>";
      });
      box.hidden = !box.children.length;
    }
    function addPh(inp) {
      var f = inp.form, col = inp.name.slice(5), files = [].slice.call(inp.files || []);
      inp.value = "";   /* 清空才能再選同一張 */
      f._new[col] = f._new[col].concat(files).slice(0, 6);
      drawPh(f, col);
    }
    /* ✕：先問；原本存的從「留下來的」拿掉（存檔才真的刪），新選的直接拿掉 */
    function dropPh(f, btn) {
      var col = btn.getAttribute("data-col"), k = btn.getAttribute("data-k"), n = btn.getAttribute("data-n");
      askDel(k !== null ? L.delPhotoAsk : L.delNewAsk).then(function (yes) {
        if (!yes) return;
        if (k !== null) f._keep[col] = f._keep[col].filter(function (i) { return i !== +k; });
        else f._new[col].splice(+n, 1);
        drawPh(f, col);
      });
    }
    /* 按 🔍：把那張收據送去 /api/identify（kind: receipt）讀店名、總金額、日期和每一行，只填還空著的欄位 */
    function readReceipt(f, file, btn) {
      var w = f.querySelector('.lg-ph[data-col="receipts"]'), st = w.querySelector(".sp-ai");
      if (!file) return;
      var el = function (n) { return f.elements.namedItem(n); };
      btn.disabled = true; st.hidden = false; st.textContent = L.aiBusy;
      shrinkPhoto(file, 1600).then(function (photo) {
        var pass = "";
        try { pass = localStorage.getItem("nagoya2027.pass") || ""; } catch (x) {}
        return fetch("api/identify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "receipt", pass: pass, family: me, photo: photo, cats: L.cats }) });
      }).then(function (r) {
        if (r.status === 503) { st.textContent = L.aiOff; return null; }
        if (!r.ok) throw new Error("status " + r.status);
        return r.json();
      }).then(function (j) {
        btn.disabled = false;
        if (!j) return;
        var got = 0;
        if (j.title && !el("title").value.trim()) { el("title").value = j.title; got++; }
        if (j.amount > 0 && !(+el("amount").value > 0)) { el("amount").value = j.amount; got++; }
        if (j.cur) { el("cur").value = j.cur; }
        if (j.date && /^\d{4}-\d{2}-\d{2}$/.test(j.date)) { el("date").value = j.date; got++; }
        if (j.cat) { el("cat").value = j.cat; }
        /* 收據上印的付款方式（現金、信用卡、PayPay、Suica…）→ 自動選付錢那一家對應的帳戶 */
        var payA = j.pay || j.last4 ? matchAcct(el("payer").value, j.pay || "", j.last4 || "") : null;
        if (payA) { el("acct").value = payA.id; twdHint(f); }
        /* 讀到每一行就接在明細後面，先都算付錢那一家，再自己改誰的。很長的收據可以分好幾張照片各按一次 🔍：
           照片重疊拍到的同一行（品名、金額都一樣）不再加一次 */
        /* 收據印的是未稅價（税抜、外税）：每一行換成含稅價存（食品 8%、其他 10%） */
        var rows = f.querySelector(".lg-lrows"), added = 0, dup = 0, exP = j.taxIn === false;
        var had = [].map.call(rows.querySelectorAll(".lg-line"), function (r) { return r.querySelector(".ln").value.trim() + "|" + (+r.querySelector(".la").value); });
        (j.items || []).forEach(function (x) {
          var key = String(x.name).trim() + "|" + (+x.price);
          if (had.length && had.indexOf(key) >= 0) { dup++; return; }
          var tx = x.rate === 8 ? "8" : "";
          rows.insertAdjacentHTML("beforeend", lineRow({ name: x.name, amount: exP ? rnd(x.price * (1 + rateOf(tx)), el("cur").value) : x.price, who: el("payer").value, jan: x.jan, tax: tx }));
          added++;
        });
        if (added) got++;
        var taxMsg = "";
        if (j.taxFree && !el("refund").checked) { el("refund").checked = true; f.querySelector(".lg-refx").hidden = false; taxMode(f, true); taxMsg = L.aiTaxFree; }
        if (el("refund").checked && el("rfee").value.trim() === "") {
          var shop = L.feeShops.filter(function (s) { return new RegExp(s[0], "i").test(j.title || el("title").value); })[0];
          if (shop) { el("rfee").value = shop[1]; taxMsg += L.aiFee.replace("{s}", shop[2]).replace("{f}", shop[1]); }
        }
        var payTxt = (j.pay || "") + (j.last4 ? " …" + j.last4 : "");
        var payMsg = payTxt ? (payA ? L.payMatched.replace("{p}", payTxt).replace("{a}", plain(payA.name)) : L.payUnmatched.replace("{p}", payTxt)) : "";
        st.textContent = payMsg + taxMsg + (added && exP ? L.aiTaxEx : "") + (added ? L.aiLines.replace("{n}", added) + (dup ? L.aiDup.replace("{n}", dup) : "") : dup ? L.aiAllDup.replace("{n}", dup) : got ? L.aiDone : L.aiNone);
        preview();
      }).catch(function (x) { console.warn("receipt_read_failed", x.message); btn.disabled = false; st.textContent = L.aiFail; });
    }
    function setMethod(f, m) {
      f.elements.namedItem("method").value = m;
      if (m !== "自訂") f._base = m;
      [].forEach.call(f.querySelectorAll(".lg-mbtn"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-m") === m); });
    }
    function unfixAll(f) { [].forEach.call(f.querySelectorAll(".lg-fam"), function (r) { r.classList.remove("is-fixed"); delete r._mem; }); }
    /* 每家加起來跟金額差多少：正的是還差、負的是多了。固定的加起來超過金額，或全部都固定卻對不上時才會不是 0 */
    function gapOf(v) {
      if (!(v.amount > 0)) return 0;
      var fx = Object.keys(v.fixed).reduce(function (t, n) { return t + v.fixed[n]; }, 0);
      if (fx > v.amount + 0.005) return Math.round((v.amount - fx) * 100) / 100;
      var s = shares(v), tot = Object.keys(s).reduce(function (t, n) { return t + s[n]; }, 0);
      return Math.round((v.amount - tot) * 100) / 100;
    }
    function preview(typing) {
      var f = dlg.querySelector("form");
      /* 取消勾選時記住手動改過的比例、金額，勾回來就還原（按方式按鈕、自己家才會清掉） */
      [].forEach.call(f.querySelectorAll(".lg-fam"), function (row) {
        var c = row.querySelector("input[name=among]"), a = row.querySelector(".lg-amtin"), w = row.querySelector(".lg-wtin");
        if (c.checked && row._mem) {
          w.value = row._mem.w; w.classList.toggle("is-manual", row._mem.wm);
          a.value = row._mem.a; row.classList.toggle("is-fixed", row._mem.fx);
          delete row._mem;
        } else if (!c.checked && !row._mem && (w.classList.contains("is-manual") || row.classList.contains("is-fixed"))) {
          row._mem = { w: w.value, wm: w.classList.contains("is-manual"), a: a.value, fx: row.classList.contains("is-fixed") };
        }
      });
      var v = read(f);
      /* 有明細但沒有「大家分」的行：方式和比例用不到，比例格反灰 */
      var noShared = v.lines.length && !v.lines.some(function (l) { return l.who === SHARED; });
      [].forEach.call(f.querySelectorAll(".lg-fam"), function (row) {
        var c = row.querySelector("input[name=among]"), a = row.querySelector(".lg-amtin"), w = row.querySelector(".lg-wtin");
        a.disabled = !c.checked;
        w.disabled = !c.checked || !!noShared;
        if (!c.checked) { row.classList.remove("is-fixed"); w.classList.remove("is-manual"); a.value = ""; w.value = ""; return; }
        /* 比例格：照按鈕的方式填人數；自訂比例時保留自己填的，空的（剛勾的家庭）先填人頭數 */
        if (w !== typing && (v.method !== "自訂" || w.value === "")) {
          w.value = Math.round(weight({ method: v.method === "自訂" ? f._base || "分人頭" : v.method }, c.value) * 100) / 100;
          if (v.method === "自訂") v.ratio[c.value] = +w.value;
        }
      });
      /* 比例填好了再算每家金額；正在打的那格、固定的不動。沒勾、但明細有算給他的家庭，金額灰字顯示（不能改） */
      var s = v.amount > 0 ? shares(v) : {};
      [].forEach.call(f.querySelectorAll(".lg-fam"), function (row) {
        var c = row.querySelector("input[name=among]"), a = row.querySelector(".lg-amtin");
        var fromLine = !c.checked && s[c.value] > 0.005;
        row.classList.toggle("is-line", fromLine);
        if (fromLine) { a.value = Math.round(s[c.value] * 100) / 100; return; }
        if (!c.checked || a === typing || row.classList.contains("is-fixed")) return;
        a.value = c.value in s ? Math.round(s[c.value] * 100) / 100 : "";
      });
      var gap = gapOf(v), as = f.querySelector(".lg-amtsum");
      as.textContent = !gap ? "" : (gap > 0 ? L.amtLeft : L.amtOver).replace("{a}", money(Math.abs(gap), v.cur));
      as.classList.toggle("lg-neg", !!gap);
      /* 明細合計和發票金額不一樣時說一聲；明細裡有、但上面沒勾的家庭也列出來 */
      var ls = f.querySelector(".lg-lsum"), sum = v.lines.reduce(function (t, l) { return t + l.amount; }, 0);
      var extra = Object.keys(s).filter(function (n) { return !f.querySelector('input[name="a:' + n + '"]') && s[n] > 0; });
      ls.textContent = !v.lines.length ? "" : L.linesSum + " " + money(sum, v.cur) + (Math.abs(sum - v.amount) >= 1 ? "，" + L.linesDiff.replace("{a}", money(v.amount, v.cur)) : "") +
        (extra.length ? "　" + extra.map(function (n) { return n + " " + money(s[n], v.cur); }).join("、") : "");
      /* 會退稅：未稅那幾格照含稅換算（正在打的那格不動）；退回多少、大家照多少分、各家分多少 */
      if (v.refund) {
        [].forEach.call(f.querySelectorAll(".lg-line"), function (row) {
          var x = row.querySelector(".lx"), a = +row.querySelector(".la").value;
          if (x !== typing) x.value = a > 0 ? rnd(a / (1 + rateOf(row.querySelector(".lt").value)), v.cur) : "";
        });
        var ea = f.elements.namedItem("exam");
        if (ea !== typing) ea.value = v.amount > 0 ? rnd(exOf(v).total, v.cur) : "";
      }
      /* 實際退回選台幣：只有日圓、有填刷卡實付台幣時才能選。未稅不到 ¥5,000 提醒門檻 */
      f.querySelector(".lg-rgcur").hidden = !(v.cur === "日圓" && v.twd > 0);
      var rm = f.querySelector(".lg-refmin"), ext = v.refund && v.amount > 0 && v.cur === "日圓" ? exOf(v).total : 0;
      rm.hidden = !(ext > 0 && ext < 5000);
      rm.textContent = rm.hidden ? "" : L.refundMin.replace("{u}", money(rnd(ext, v.cur), v.cur));
      var rs = f.querySelector(".lg-refsum");
      if (v.refund && v.amount > 0) {
        var nv = netItem(v), r0 = refundOf(v), ns = shares(nv);
        rs.textContent = (r0.got ? L.refundGot : L.refundEst).replace("{r}", gotText(v, r0)).replace("{t}", money(Math.round(r0.tax), v.cur)).replace("{f}", feeOf(v)) +
          L.refundSplit.replace("{n}", money(nv.amount, v.cur)) + Object.keys(ns).filter(function (n) { return ns[n] > 0.005; }).map(function (n) { return n + " " + money(ns[n], v.cur); }).join("、");
      } else rs.textContent = "";
    }
    function post(body) {
      var pass = "";
      try { pass = localStorage.getItem("nagoya2027.pass") || ""; } catch (x) {}
      body.pass = pass; body.family = me;
      return fetch("api/ledger", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || "status " + r.status); return j; }); });
    }
    function fail(x) { console.error("ledger_save_failed", x.message); var e = dlg.querySelector(".lg-err"); e.textContent = L.errors[x.message] || L.fail; e.hidden = false; }
    function save(f, it, v0) {
      var v = read(f);
      if (gapOf(v)) { fail(new Error("amount-mismatch")); return; }
      v.shop = v0.shop || "";
      if (v.payer === me) { try { localStorage.setItem("nagoya2027.lastacct", v.acct || ""); } catch (x) {} }
      /* 各家應分（算到小數點後兩位），後端寫進 Notion「分攤」表 */
      /* 會退稅：照退稅後的金額分（net 一起送，後端拿來對 split 的總和） */
      var nv = netItem(v), sh = shares(nv);
      v.split = {};
      Object.keys(sh).forEach(function (n) { var x = Math.round(sh[n] * 100) / 100; if (x > 0) v.split[n] = x; });
      if (v.refund) v.net = Math.round(nv.amount * 100) / 100;
      f.querySelector("button[type=submit]").disabled = true;
      var all = function (col, max) { return Promise.all(f._new[col].map(function (file) { return shrinkPhoto(file, max); })); };
      Promise.all([all("receipts", 1600), all("photos", 1280)]).then(function (got) {
        v.receipts = got[0]; v.photos = got[1];
        if (it) v.keep = { receipts: f._keep.receipts, photos: f._keep.photos };
        return post(it ? { action: "edit", id: it.id, item: v } : { action: "add", item: v });
      }).then(function (j) {
        if (it) items = items.map(function (x) { return x.id === it.id ? netItem(j.item) : x; }); else items.unshift(netItem(j.item));
        /* 代購：幫別家也把這一樣勾成已買 */
        if (v.shop && T.shopGot) v.among.forEach(function (n) { if (n !== me) T.shopGot(v.shop, n); });
        dlg.close(); draw();
        if (j.warn) tell(L.splitWarn);
      }).catch(function (x) { f.querySelector("button[type=submit]").disabled = false; fail(x); });
    }
    /* 建議的一筆轉帳「A 給 B ¥x」，後面標狀態「未付清」。跟我家有關的才有按鈕：要付錢的那家看得到對方帳號（有填的話）、複製帳號、複製金額；
       付錢、收錢的兩家都有「結清」（按了記一筆還款，這一行就從還沒付清的清單移到下面「已付清」） */
    function moveRow(m, cur) {
      var pay = m[0] === me, get = m[1] === me, html = '<div class="lg-move' + (pay || get ? " is-mine" : "") + '"><p><b>' + m[0] + "</b> " + L.give + " <b>" + m[1] + "</b>　" + money(m[2], cur) + '<span class="lg-st">' + L.stOpen + "</span></p>";
      if (!pay && !get) return html + "</div>";
      var bk = pay ? payeeOf(m[1]) : null, amt = String(Math.round(m[2] * 100) / 100);
      return html + '<p class="lg-mact">' +
        (bk && bk.acct ? '<span class="lg-bank">' + L.bankOf.replace("{f}", m[1]) + "　" + (bk.code ? bk.code + " " : "") + "…" + bk.acct.replace(/-/g, "").slice(-4) + "</span>" +
          '<button type="button" data-copy="' + attr(bk.acct.replace(/-/g, "")) + '" data-what="acct">' + L.copyAcct + "</button>" : "") +
        (bk && bk.qr.length ? '<button type="button" data-zoom="' + attr(bk.qr[0]) + '" data-zoom-list="' + attr(JSON.stringify(bk.qr)) + '">' + L.showQr + (bk.qr.length > 1 ? " " + bk.qr.length : "") + "</button>" : "") +
        (pay ? '<button type="button" data-copy="' + amt + '" data-what="amt">' + L.copyAmt + "</button>" : "") +
        '<button type="button" class="lg-paid" data-repay="' + attr(JSON.stringify([m[0], m[1], m[2], cur])) + '">' + L.settleBtn + "</button></p></div>";
    }
    /* 已記的還款：日期、誰給誰、金額、✕（刪掉就回到還錢之前，測試時可以這樣還原） */
    function repayList(rp, cur) {
      if (!rp.length) return "";
      return '<p class="lg-vh">' + L.repayList + '</p><ul class="lg-repays">' + each(rp.slice().sort(function (a, b) { return (a.date || "").localeCompare(b.date || ""); }), function (x) {
        return '<li><span class="lg-rd">' + (x.date ? dayLabel(x.date) : "") + '</span><span class="lg-t"><b>' + x.from + "</b> → <b>" + x.to + "</b>" + (x.note ? " <small>" + x.note + "</small>" : "") + '<span class="lg-st is-done">' + L.stDone + "</span></span>" +
          '<span class="lg-a">' + money(x.amount, x.cur) + (x.twd ? '<small class="lg-rtwd">' + L.repayTwdTag.replace("{a}", money(x.twd, "台幣")).replace("{r}", x.rate) + "</small>" : "") + '</span><button type="button" class="lg-unrepay" data-unrepay="' + attr(x.id) + '" aria-label="' + attr(L.repayDel) + '">✕</button></li>';
      }) + "</ul>";
    }
    /* ---------- 付款帳戶 ---------- */
    function acctOf(id) { return id ? accounts.filter(function (a) { return a.id === id; })[0] || null : null; }
    function lastAcct(payer) {
      var id = "";
      try { id = localStorage.getItem("nagoya2027.lastacct") || ""; } catch (x) {}
      var a = acctOf(id);
      return a && a.fam === payer && !a.off ? id : "";
    }
    /* 每一家都有一個「日幣現金」：自己家還沒有（連停用的都沒有）就自動建一個，初始金額 0，自己再改 */
    var cashMade = false;
    function myCash() { return accounts.filter(function (a) { return a.fam === me && a.type === "現金" && a.cur === "日圓"; })[0] || null; }
    function ensureCash() {
      if (cashMade || savedAt || myCash()) return;
      cashMade = true;
      post({ action: "account-save", account: { name: L.cashName, type: "現金", cur: "日圓", init: 0 } }).then(function (j) { putAcct(j.account); draw(); })
        .catch(function (x) { console.warn("default_cash_failed", x.message); });
    }
    /* 日圓的帳選了扣台幣的帳戶（信用卡）：「刷卡實付」那格標亮，提示填刷卡通知的台幣 */
    function twdHint(f) {
      var a = acctOf(f.elements.namedItem("acct").value), need = !!a && a.cur === "台幣" && f.elements.namedItem("cur").value === "日圓";
      var box = f.querySelector(".lg-twd");
      box.classList.toggle("is-need", need);
      f.elements.namedItem("twd").placeholder = need ? L.twdPhCard.replace("{a}", plain(a.name)) : F.twdPh;
    }
    /* 收據的付款方式 → 那一家的帳戶：先比帳戶名稱（例如收據寫 PayPay、帳戶叫「PayPay」；寫 JCB、帳戶叫「台新 JCB」），
       再比類型（現金、IC 卡、電子支付；信用卡只有一張時才自動選）。對不上就不動 */
    function matchAcct(payer, pay, last4) {
      var p = String(pay).toLowerCase(), list = accounts.filter(function (a) { return a.fam === payer && !a.off; });
      /* 收據有印卡號最後 4 碼：先找尾數一樣的帳戶（同一家好幾張 Suica 也分得出來） */
      var byLast = last4 ? list.filter(function (a) { return a.last4 === last4; }) : [];
      if (byLast.length === 1) return byLast[0];
      var words = ["paypay", "楽天", "d払い", "au pay", "line pay", "alipay", "wechat", "街口", "suica", "pasmo", "icoca", "manaca", "toica", "visa", "master", "jcb", "amex", "diners", "銀聯", "unionpay"];
      var hit = list.filter(function (a) { var n = plain(a.name).toLowerCase(); return words.some(function (w) { return p.indexOf(w) >= 0 && n.indexOf(w) >= 0; }); });
      if (hit.length === 1) return hit[0];
      var type = /現金|お預|釣/.test(p) ? "現金" : /suica|pasmo|icoca|manaca|toica|交通系|ic/.test(p) ? "IC卡" :
        /paypay|楽天ペイ|d払い|au pay|line pay|alipay|wechat|街口|ペイ|pay/.test(p) ? "電子支付" : /クレジット|credit|visa|master|jcb|amex|diners|銀聯|unionpay|カード/.test(p) ? "信用卡" : "";
      var byType = list.filter(function (a) { return a.type === type; });
      if (type === "現金") byType = byType.filter(function (a) { return a.cur === "日圓"; }).concat(byType.filter(function (a) { return a.cur !== "日圓"; }));
      return byType.length === 1 || (byType.length && type === "現金") ? byType[0] : null;
    }
    function defaultCash(payer) { var a = accounts.filter(function (b) { return b.fam === payer && b.type === "現金" && b.cur === "日圓" && !b.off; })[0]; return a ? a.id : ""; }
    /* 記帳視窗的「用什麼付」（錢包）：只列付錢那一家的帳戶（停用的不列，除非這筆原本就是用它） */
    function fillAcct(f, payer, sel) {
      var s = f.elements.namedItem("acct"), list = accounts.filter(function (a) { return a.fam === payer && (!a.off || a.id === sel); });
      /* 一直顯示；那一家還沒有帳戶時選單反灰，提示到「我家的帳戶」新增 */
      s.innerHTML = '<option value="">' + (list.length ? L.acctNone : L.acctEmpty.replace("{f}", payer)) + "</option>" + each(list, function (a) { return '<option value="' + attr(a.id) + '"' + (a.id === sel ? " selected" : "") + ">" + a.name + "</option>"; });
      s.disabled = !list.length;
    }
    var spendable = function (a) { return a.type !== "信用卡" && a.type !== "其他"; };
    /* 一個帳戶花了多少（換成帳戶的幣別）、加值進來多少、轉出去加值多少、剩多少；有用匯率估的標 approx */
    function acctStats(a) {
      var spent = 0, approx = false, tin = 0, tout = 0;
      items.forEach(function (x) {
        var it = x.raw || x;   /* 會退稅的帳：帳戶實際扣的是含稅價 */
        if (it.acct !== a.id) return;
        if (it.cur === a.cur) spent += it.amount;
        else if (a.cur === "台幣") { if (it.twd > 0) spent += it.twd; else { spent += it.amount * dayRate(it); approx = true; } }
        else { spent += dayRate(it) ? it.amount / dayRate(it) : 0; approx = true; }
      });
      a.topups.forEach(function (t) { tin += t.amount; });
      accounts.forEach(function (b) { b.topups.forEach(function (t) { if (t.from === a.id) tout += t.amount; }); });
      var est = items.filter(function (it) { return it.acct === a.id && it.twdEst; }).length;
      return { spent: spent, tin: tin, tout: tout, left: a.init + tin - tout - spent, approx: approx, est: est };
    }
    /* 「我家的帳戶」：每個帳戶一張卡，現金、IC 卡、電子支付顯示剩多少，信用卡顯示刷了多少 */
    function acctPart() {
      var mine = accounts.filter(function (a) { return a.fam === me; }), cash = myCash();
      var html = sec(L.acctTitle) + '<p class="fine">' + L.acctLead + "</p>";
      if (mine.length) html += '<div class="lg-accts">' + each(mine, function (a) {
        var st = acctStats(a), cur = a.cur, ap = st.approx || st.est ? L.approx : "";
        return '<div class="lg-acct' + (a.off ? " is-off" : "") + '"><p class="lg-acct-h"><b>' + a.name + (a.last4 ? ' <small class="lg-last4">…' + a.last4 + "</small>" : "") + '</b><span class="lg-c">' + a.type + "</span>" + (a.off ? '<span class="lg-c">' + L.acctOff + "</span>" : "") + "</p>" +
          (spendable(a) ? '<p class="lg-acct-n"><span>' + L.acctLeft + '</span><b class="' + (st.left < -0.005 ? "lg-neg" : "") + '">' + ap + money(Math.round(st.left * 100) / 100, cur) + "</b></p>" +
            '<p class="fine">' + [L.acctInitT.replace("{a}", money(a.init, cur))].concat(st.tin ? [L.acctInT.replace("{a}", money(st.tin, cur))] : [], st.tout ? [L.acctOutT.replace("{a}", money(st.tout, cur))] : [],
              [L.acctSpentT.replace("{a}", ap + money(Math.round(st.spent * 100) / 100, cur))]).join("，") + "</p>"
            : '<p class="lg-acct-n"><span>' + L.acctSpent + "</span><b>" + ap + money(Math.round(st.spent * 100) / 100, cur) + "</b></p>") +
          (a === cash ? oweNote(st.left, !a.init && !st.tin && !st.spent) : "") +
          (st.est ? '<p class="lg-acct-owe lg-est">' + L.estNote.replace("{n}", st.est) + "</p>" : "") +
          '<p class="lg-acct-b">' + (spendable(a) && a.type !== "現金" ? '<button type="button" data-acct="topup" data-id="' + attr(a.id) + '">' + L.acctTopup + "</button>" : "") +
          '<button type="button" data-acct="edit" data-id="' + attr(a.id) + '">' + L.acctEdit + "</button></p></div>";
      }) + "</div>";
      var py = payeeOf(me);
      return html + '<p class="lg-acct-add"><button type="button" data-acct="add">' + L.acctAdd + '</button><button type="button" data-acct="payee">' + L.payeeBtn + "</button></p>" +
        '<p class="fine lg-payee-now">' + (py ? L.payeeNow.replace("{a}", py.acct ? (py.code ? py.code + " " : "") + "…" + py.acct.replace(/-/g, "").slice(-4) : L.payeeNoAcct).replace("{q}", py.qr.length) : L.payeeNone) + "</p>";
    }
    /* 日幣現金卡片下面：日圓結算我家欠別人（或別人欠我們）多少，還完（收回）後剩多少能花 */
    function oweNote(left, unset) {
      var r = settle("日圓"), b = r ? r.bal[me] || 0 : 0, after = Math.round(left + b);
      if (Math.abs(b) < 0.5) return "";
      /* 還沒填初始金額：只寫欠多少，提醒先填；還完不夠時寫還差多少，不要出現「剩 ¥-74,140」 */
      var tail = unset ? L.cashUnset : after < 0 ? L.cashShort.replace("{b}", money(-after, "日圓")) : (b < 0 ? L.cashLeft : L.cashGot).replace("{b}", money(after, "日圓"));
      return '<p class="lg-acct-owe ' + (b < 0 ? "lg-neg" : "lg-pos") + '">' + (b < 0 ? L.cashOwe : L.cashOwed).replace("{a}", money(Math.abs(b), "日圓")) + tail + "</p>";
    }
    /* 小表單視窗（帳戶、加值共用）：fields 是 HTML，按儲存時呼叫 submit(form) 回傳 Promise */
    function formDlg(title, fields, okText, submit, extra) {
      if (savedAt) { tell(L.waitFresh); return null; }
      var d = document.createElement("dialog");
      d.className = "teampick askdlg";
      d.innerHTML = '<form method="dialog" class="lg-repay"><p class="ask-t"></p>' + fields + '<p class="lg-err" hidden></p>' +
        '<div class="dbg-b ask-b"><button value="no" class="ask-no" formnovalidate>' + T.ask.cancel + '</button><button value="yes" class="ask-yes">' + okText + "</button></div></form>";
      d.querySelector(".ask-t").textContent = title;
      var f = d.querySelector("form"), er = f.querySelector(".lg-err"), ok = f.querySelector(".ask-yes");
      var bad = function (x) { ok.disabled = false; er.textContent = L.errors[x.message] || L.fail; er.hidden = false; };
      d.addEventListener("click", function (e) { if (e.target === d) d.close(); if (extra) extra(e, f, d, bad); });
      d.addEventListener("close", function () { d.remove(); });
      f.addEventListener("submit", function (e) {
        if (e.submitter && e.submitter.value === "no") return;
        e.preventDefault();
        ok.disabled = true;
        submit(f).then(function () { d.close(); draw(); }).catch(bad);
      });
      document.body.appendChild(d);
      d.showModal();
      return f;
    }
    function putAcct(a) { accounts = accounts.filter(function (x) { return x.id !== a.id; }).concat([a]); }
    /* 新增／修改帳戶：名稱、類型、幣別、初始金額、停用；修改時列出加值紀錄，可以刪 */
    function askAcct(a) {
      var v = a || { name: "", type: "現金", cur: "日圓", init: "", off: false, topups: [] };
      var fields = "<label>" + L.acctName + '<input name="name" maxlength="40" required placeholder="' + attr(L.acctNamePh) + '" value="' + attr(plain(v.name)) + '"></label>' +
        "<label>" + L.acctType + '<select name="type">' + each(L.acctTypes, function (t) { return "<option" + (t === v.type ? " selected" : "") + ">" + t + "</option>"; }) + "</select></label>" +
        "<label>" + F.cur + '<select name="cur">' + each(["日圓", "台幣"], function (c) { return "<option" + (c === v.cur ? " selected" : "") + ">" + c + "</option>"; }) + "</select></label>" +
        '<label class="lg-initf"' + (spendable(v) ? "" : " hidden") + ">" + L.acctInit + '<input name="init" type="number" inputmode="decimal" min="0" step="any" value="' + attr(v.init || "") + '"></label>' +
        "<label>" + L.acctLast4 + '<input name="last4" inputmode="numeric" maxlength="4" pattern="\\d{4}" placeholder="1234" value="' + attr(v.last4 || "") + '"></label>' +
        (a ? '<label class="lg-chk"><input name="off" type="checkbox"' + (v.off ? " checked" : "") + "> " + L.acctOffLabel + "</label>" : "") +
        (a && v.topups.length ? '<p class="lg-vh">' + L.acctTopups + '</p><ul class="lg-repays">' + each(v.topups, function (t, n) {
          var from = acctOf(t.from);
          return '<li><span class="lg-rd">' + (t.date ? dayLabel(t.date) : "") + '</span><span class="lg-t">' + (from ? L.acctFrom.replace("{a}", from.name) : "") + '</span><span class="lg-a">' + money(t.amount, v.cur) +
            '</span><button type="button" class="lg-unrepay" data-untop="' + n + '" aria-label="' + attr(L.repayDel) + '">✕</button></li>';
        }) + "</ul>" : "");
      var af = formDlg(a ? L.acctEditTitle : L.acctAddTitle, fields, L.repaySave, function (f) {
        var el = function (n) { return f.elements.namedItem(n); }, card = !spendable({ type: el("type").value });
        return post({ action: "account-save", account: { id: a ? a.id : "", name: el("name").value, type: el("type").value, cur: el("cur").value, init: card ? 0 : +el("init").value || 0, off: a ? el("off").checked : false, last4: el("last4").value.replace(/\D/g, "").slice(-4) } })
          .then(function (j) { putAcct(j.account); });
      }, function (e, f, d, bad) {
        var u = e.target.closest("[data-untop]");
        if (!u) return;
        askDel(L.acctUntopAsk).then(function (yes) {
          if (!yes) return;
          post({ action: "account-untopup", id: a.id, n: +u.getAttribute("data-untop") }).then(function (j) { putAcct(j.account); d.close(); draw(); askAcct(j.account); }).catch(bad);
        });
      });
      /* 信用卡、其他沒有餘額，不用填初始金額 */
      if (af) af.elements.namedItem("type").addEventListener("change", function (e) { af.querySelector(".lg-initf").hidden = !spendable({ type: e.target.value }); });
    }
    /* QR 碼解讀用 jsQR（assets/jsqr.js），第一次用到才載入 */
    var jsqrP = null;
    function loadJsQR() {
      if (window.jsQR) return Promise.resolve(window.jsQR);
      if (!jsqrP) jsqrP = new Promise(function (ok, no) {
        var s = document.createElement("script");
        s.src = "assets/jsqr.js?" + T.ver;
        s.onload = function () { ok(window.jsQR); };
        s.onerror = function () { jsqrP = null; no(new Error("jsqr-load")); };
        document.head.appendChild(s);
      });
      return jsqrP;
    }
    /* 一張圖 → QR 碼裡的文字（讀不到是 ""）。先試原尺寸（長邊最多 2000），讀不到再縮小試一次 */
    function readQr(file) {
      return loadJsQR().then(function (jsQR) {
        return new Promise(function (ok) {
          var img = new Image(), u = URL.createObjectURL(file);
          img.onload = function () {
            var out = "";
            [2000, 900].some(function (max) {
              var k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas");
              c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
              var x = c.getContext("2d");
              x.drawImage(img, 0, 0, c.width, c.height);
              var r = jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: "attemptBoth" });
              out = r ? r.data : "";
              return !!out;
            });
            URL.revokeObjectURL(u); ok(out);
          };
          img.onerror = function () { URL.revokeObjectURL(u); ok(""); };
          img.src = u;
        });
      });
    }
    /* 台灣銀行轉帳 QR 碼（TWQR，TWQRP:// 開頭）：D5 是轉入銀行代碼、D6 是轉入帳號。不是這種就回傳 null。
       有的銀行（例如中國信託）整串都做了網址編碼（TWQRP%3A%2F%2F…%3FD5%3D822%26D6%3D…），先解開再讀 */
    function parseTwqr(t) {
      t = String(t).trim();
      if (/^TWQRP%3A/i.test(t)) { try { t = decodeURIComponent(t); } catch (x) {} }
      var m = /^TWQRP:\/\/[^?]*\?(.*)$/i.exec(t);
      if (!m) return null;
      var q = {};
      m[1].split("&").forEach(function (kv) {
        var i = kv.indexOf("=");
        if (i > 0) { try { q[kv.slice(0, i).toUpperCase()] = decodeURIComponent(kv.slice(i + 1)); } catch (x) { q[kv.slice(0, i).toUpperCase()] = kv.slice(i + 1); } }
      });
      var code = String(q.D5 || "").replace(/\D/g, ""), acct = String(q.D6 || "").replace(/\D/g, "");
      return code.length >= 3 && acct.length >= 6 ? { code: code.slice(0, 7), acct: acct.slice(0, 24) } : null;
    }
    function payeeOf(n) { return payees.filter(function (p) { return p.fam === n; })[0] || null; }
    /* 我家的收款方式：銀行代碼、帳號、收款 QR（最多 3 張，每張有 ✕；新選的先顯示縮圖，存檔時才上傳） */
    function askPayee() {
      var py = payeeOf(me) || { code: "", acct: "", qr: [] }, keep = py.qr.map(function (u, i) { return i; }), news = [];
      var fields = '<p class="lg-vh">' + L.payeeQr + '</p><div class="sp-thumbs lg-qrs"></div>' +
        '<label class="sp-pick"><input name="qrpick" type="file" accept="image/*" multiple><span class="sp-pbtn">' + L.payeeQrAdd + "</span></label>" +
        '<p class="fine lg-qrmsg" hidden></p>' +
        "<label>" + L.payeeCode + '<input name="code" inputmode="numeric" maxlength="7" placeholder="812" value="' + attr(py.code) + '"></label>' +
        "<label>" + L.payeeAcct + '<input name="acct" inputmode="numeric" maxlength="24" value="' + attr(py.acct) + '"></label>' +
        '<p class="fine">' + L.payeeTip + "</p>";
      var f = formDlg(L.payeeTitle, fields, L.repaySave, function (f) {
        return Promise.all(news.map(function (file) { return shrinkPhoto(file, 1600); })).then(function (got) {
          return post({ action: "payee-save", payee: { code: f.elements.namedItem("code").value, acct: f.elements.namedItem("acct").value, keep: keep, qr: got.filter(Boolean) } });
        }).then(function (j) { payees = payees.filter(function (p) { return p.fam !== me; }).concat([j.payee]); });
      }, function (e) {
        var x = e.target.closest("[data-qrk], [data-qrn]");
        if (!x) return;
        e.preventDefault();
        if (x.hasAttribute("data-qrk")) keep = keep.filter(function (i) { return i !== +x.getAttribute("data-qrk"); }); else news.splice(+x.getAttribute("data-qrn"), 1);
        drawQr();
      });
      if (!f) return;
      var box = f.querySelector(".lg-qrs"), urls = [];
      function drawQr() {
        urls.forEach(function (u) { URL.revokeObjectURL(u); });
        urls = news.map(function (file) { return URL.createObjectURL(file); });
        box.innerHTML = each(keep, function (i) { return '<span class="sp-th"><img src="' + attr(py.qr[i]) + '" alt="" referrerpolicy="no-referrer"><button type="button" class="lg-thx" data-qrk="' + i + '" aria-label="' + attr(L.photoDel) + '">✕</button></span>'; }) +
          each(urls, function (u, n) { return '<span class="sp-th"><img src="' + u + '" alt=""><button type="button" class="lg-thx" data-qrn="' + n + '" aria-label="' + attr(L.photoDel) + '">✕</button></span>'; });
        f.querySelector(".sp-pick").hidden = keep.length + news.length >= 3;
      }
      f.elements.namedItem("qrpick").addEventListener("change", function (e) {
        var picked = [].slice.call(e.target.files || []);
        news = news.concat(picked).slice(0, 3 - keep.length);
        e.target.value = "";
        drawQr();
        /* 讀 QR 碼：銀行轉帳碼（TWQR）裡有銀行代碼和帳號就自動填進去 */
        var msg = f.querySelector(".lg-qrmsg");
        msg.hidden = false; msg.textContent = L.qrReading;
        Promise.all(picked.map(readQr)).then(function (texts) {
          var hit = null, any = false;
          texts.forEach(function (t) { if (t) any = true; if (!hit && t) hit = parseTwqr(t); });
          if (hit) {
            f.elements.namedItem("code").value = hit.code;
            f.elements.namedItem("acct").value = hit.acct;
            msg.textContent = L.qrRead.replace("{c}", hit.code).replace("{a}", hit.acct.slice(-4));
          } else msg.textContent = any ? L.qrOther : L.qrNone;
        }).catch(function (x) { console.warn("qr_read_failed", x && x.message); msg.textContent = L.qrNone; });
      });
      drawQr();
    }
    /* 加值：金額、從哪個帳戶（自己家的，例如現金；可以不選）、日期 */
    function askTopup(a) {
      if (!a) return;
      var others = accounts.filter(function (b) { return b.fam === me && b.id !== a.id && !b.off && b.cur === a.cur; });
      var fields = "<label>" + L.acctTopAmt.replace("{c}", a.cur) + '<input name="amount" type="number" inputmode="decimal" min="0" step="any" required></label>' +
        (others.length ? "<label>" + L.acctTopFrom + '<select name="from"><option value="">' + L.acctTopNoFrom + "</option>" + each(others, function (b) { return '<option value="' + attr(b.id) + '"' + (b.type === "現金" ? " selected" : "") + ">" + b.name + "</option>"; }) + "</select></label>" : "") +
        "<label>" + F.date + '<input name="date" type="date" value="' + today() + '"></label>';
      var f = formDlg(L.acctTopTitle.replace("{a}", plain(a.name)), fields, L.repaySave, function (f) {
        var el = function (n) { return f.elements.namedItem(n); }, v = +el("amount").value;
        if (!(v > 0)) return Promise.reject(new Error("bad-amount"));
        return post({ action: "account-topup", id: a.id, topup: { amount: v, from: el("from") ? el("from").value : "", date: el("date").value } }).then(function (j) { putAcct(j.account); });
      });
      if (f) f.elements.namedItem("amount").focus();
    }
    /* 結清：填這次還了多少（預設是建議的金額，分次還可以改）、日期、備註 → 寫進「還款」表 */
    function askRepay(from, to, amt, cur) {
      if (savedAt) { tell(L.waitFresh); return; }
      var d = document.createElement("dialog");
      d.className = "teampick askdlg";
      d.innerHTML = '<form method="dialog" class="lg-repay"><p class="ask-t"></p>' +
        "<label>" + L.repayAmt.replace("{c}", cur) + '<input name="amount" type="number" inputmode="decimal" min="0" step="any"></label>' +
        (cur === "日圓" ? '<label class="lg-chk"><input name="usetwd" type="checkbox"> ' + L.repayUseTwd + "</label>" +
          '<div class="lg-rtwdbox" hidden><label>' + L.repayRate + '<input name="rate" type="number" inputmode="decimal" min="0" step="any" value="' + (FX.last() || { rate: rate() }).rate + '"></label>' +
          "<label>" + L.repayTwd + '<input name="twd" type="number" inputmode="decimal" min="0" step="any"></label><p class="fine">' + (FX.last() ? L.repayTwdDay.replace("{d}", FX.last().md) : "") + L.repayTwdTip + "</p></div>" : "") +
        "<label>" + F.date + '<input name="date" type="date"></label>' +
        "<label>" + F.note + '<input name="note" maxlength="100"></label>' +
        '<p class="lg-err" hidden></p>' +
        '<div class="dbg-b ask-b"><button value="no" class="ask-no" formnovalidate>' + T.ask.cancel + '</button><button value="yes" class="ask-yes">' + L.repaySave + "</button></div></form>";
      d.querySelector(".ask-t").textContent = L.repayAsk.replace("{a}", from).replace("{b}", to);
      var f = d.querySelector("form"), er = f.querySelector(".lg-err");
      f.elements.namedItem("amount").value = Math.round(amt * 100) / 100;
      /* 用台幣還：匯率 × 日圓 = 台幣（改台幣就反推匯率） */
      var el = function (n) { return f.elements.namedItem(n); };
      var twdCalc = function () { if (el("twd")) el("twd").value = Math.round((+el("amount").value || 0) * (+el("rate").value || 0)); };
      if (el("usetwd")) {
        twdCalc();
        f.addEventListener("input", function (e) {
          if (e.target.name === "usetwd") f.querySelector(".lg-rtwdbox").hidden = !e.target.checked;
          if (e.target.name === "amount" || e.target.name === "rate") twdCalc();
          if (e.target.name === "twd" && +el("amount").value > 0) el("rate").value = Math.round(+el("twd").value / +el("amount").value * 10000) / 10000;
        });
        f.addEventListener("change", function (e) { if (e.target.name === "usetwd") f.querySelector(".lg-rtwdbox").hidden = !e.target.checked; });
      }
      f.elements.namedItem("date").value = today();
      d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
      d.addEventListener("close", function () { d.remove(); });
      f.addEventListener("submit", function (e) {
        if (e.submitter && e.submitter.value === "no") return;   /* 取消：讓對話框自己關 */
        e.preventDefault();
        var v = +f.elements.namedItem("amount").value;
        if (!(v > 0)) { er.textContent = L.errors["bad-repay"]; er.hidden = false; return; }
        f.querySelector(".ask-yes").disabled = true;
        var twd = el("usetwd") && el("usetwd").checked ? +el("twd").value || 0 : 0;
        post({ action: "repay", repay: { from: from, to: to, amount: v, cur: cur, twd: twd, date: f.elements.namedItem("date").value, note: f.elements.namedItem("note").value } })
          .then(function (j) { repays.push(j.repay); d.close(); draw(); })
          .catch(function (x) { f.querySelector(".ask-yes").disabled = false; er.textContent = L.errors[x.message] || L.fail; er.hidden = false; });
      });
      document.body.appendChild(d);
      d.showModal();
      f.elements.namedItem("amount").focus();
    }
    function unrepay(id) {
      if (savedAt) { tell(L.waitFresh); return; }
      askDel(L.repayDelAsk).then(function (yes) {
        if (!yes) return;
        post({ action: "repay-delete", id: id }).then(function () { repays = repays.filter(function (x) { return x.id !== id; }); draw(); })
          .catch(function (x) { tell(L.errors[x.message] || L.fail); });
      });
    }
    /* 複製到剪貼簿，下面跳一行小提示；不支援時用舊方法，再不行就把內容跳出來給他自己複製 */
    function toast(msg) {
      var t = document.createElement("div");
      t.className = "lg-toast"; t.setAttribute("role", "status"); t.textContent = msg;
      document.body.appendChild(t);
      setTimeout(function () { t.remove(); }, 1800);
    }
    function copyText(s, msg) {
      var done = function () { toast(msg); };
      var old = function () {
        var ta = document.createElement("textarea");
        ta.value = s; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        var ok = false;
        try { ok = document.execCommand("copy"); } catch (x) {}
        ta.remove();
        if (ok) done(); else tell(s);
      };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(s).then(done, old); else old();
    }
    /* 匯出 CSV（Excel 打開不會亂碼）：items＝一筆一列、每家應分各一欄；settle＝各幣別的付了／該分／差額、誰給誰、自己花的 */
    function exportCsv(kind) {
      var plainT = function (s) { return String(s == null ? "" : s).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&"); };
      var cell = function (v) {
        if (typeof v === "number") return String(Math.round(v * 100) / 100);
        var s = plainT(v);
        if (/^[=+\-@]/.test(s)) s = "'" + s;   /* 不讓 Excel 當成公式 */
        return '"' + s.replace(/"/g, '""') + '"';
      };
      var rows = [];
      if (kind === "items") {
        rows.push([L.csv.date, L.csv.title, L.csv.cat, L.csv.cur, L.csv.amount, L.csv.twd, L.csv.payer, L.csv.method, L.csv.self].concat(fams, [L.csv.note]));
        items.slice().sort(function (a, b) { return (a.date || "").localeCompare(b.date || ""); }).forEach(function (it) {
          var s = shares(it);
          rows.push([it.date, it.title, it.cat, it.cur, it.amount, it.twd || "", it.payer, it.method === "自訂" ? L.methods["自訂"] : it.method, isSelf(it) ? "Y" : ""]
            .concat(fams.map(function (n) { return s[n] > 0.005 ? s[n] : 0; }), [it.note]));
        });
      } else if (kind === "mine") {
        rows.push([L.csv.date, L.csv.title, L.csv.from2, L.csv.cat, L.csv.cur, L.csv.mine, L.csv.payer]);
        var mr = mineEntries().map(function (r, n) { r.n = n; return r; }).sort(function (x, y) { return x.date.localeCompare(y.date) || x.i - y.i || x.n - y.n; }), tot = {};
        mr.forEach(function (r) { tot[r.cur] = (tot[r.cur] || 0) + r.amt; rows.push([r.date, r.name, r.sub || "", r.cat, r.cur, r.amt, r.payer]); });
        rows.push([]);
        ["日圓", "台幣"].forEach(function (c) { if (tot[c]) rows.push(["", L.mineTotal, "", "", c, tot[c], ""]); });
      } else {
        ["日圓", "台幣"].forEach(function (cur) {
          var r = settle(cur);
          if (!r) return;
          if (rows.length) rows.push([]);
          rows.push([L.csv.cur, L.fam, L.paid, L.owe, L.net]);
          r.names.forEach(function (n) { rows.push([cur, n, r.paid[n] || 0, r.owe[n] || 0, r.bal[n]]); });
          rows.push([]);
          rows.push([L.csv.cur, L.csv.from, L.csv.to, L.csv.amount]);
          r.moves.forEach(function (m) { rows.push([cur, m[0], m[1], m[2]]); });
          if (r.repays.length) {
            rows.push([]);
            rows.push([L.csv.cur, L.csv.from, L.csv.to, L.csv.amount, L.csv.twd, L.csv.date, L.csv.note]);
            r.repays.forEach(function (x) { rows.push([x.cur, x.from, x.to, x.amount, x.twd || "", x.date, x.note]); });
          }
          if (Object.keys(r.self).length) {
            rows.push([]);
            rows.push([L.csv.cur, L.fam, L.selfSum]);
            fams.forEach(function (n) { if (r.self[n]) rows.push([cur, n, r.self[n]]); });
          }
        });
      }
      var csv = String.fromCharCode(0xfeff) + rows.map(function (r) { return r.map(cell).join(","); }).join("\r\n") + "\r\n";
      var d = new Date(), stamp = d.getFullYear() + ("0" + (d.getMonth() + 1)).slice(-2) + ("0" + d.getDate()).slice(-2);
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      a.download = (kind === "items" ? L.csv.itemsFile : kind === "mine" ? L.csv.mineFile.replace("{f}", me) : L.csv.settleFile) + "-" + stamp + ".csv";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    }
    /* 點清單的一筆：先看明細（唯讀），按「修改」才打開編輯視窗，不會一點就誤改 */
    var vdlg = null, sdlg = null;
    /* 讀退稅單：拍機場退稅機印的明細 → /api/identify（kind: refund）讀每一行（購買日、店名或業者、退回金額）→
       在自己家付的會退稅的帳裡自動配對（日期一樣最優先，店名對得上加分，預估退回越接近越好），一筆帳只配一行 →
       打開核對視窗，每一行可以改配哪一筆、改金額、選不填，按「填入」才一筆一筆存「實際退回」。
       領現金去掉的零頭（Total − Refund Amount）不分攤，算付錢那家的 */
    function readSlip(file) {
      var st = box.querySelector(".lg-slipst") || { set textContent(m) { toast(m); } };
      if (!file) return;
      st.hidden = false; st.textContent = L.slipBusy;
      shrinkPhoto(file, 1600).then(function (photo) {
        var pass = "";
        try { pass = localStorage.getItem("nagoya2027.pass") || ""; } catch (x) {}
        return fetch("api/identify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "refund", pass: pass, family: me, photo: photo }) });
      }).then(function (r) {
        if (r.status === 503) { st.textContent = L.aiOff; return null; }
        if (!r.ok) throw new Error("status " + r.status);
        return r.json();
      }).then(function (j) {
        if (!j) return;
        if (!(j.lines || []).length) { st.textContent = L.slipNone; return; }
        st.hidden = true;
        slipDlg(j, file);
      }).catch(function (x) { console.warn("slip_read_failed", x.message); st.textContent = L.slipFail; });
    }
    function slipMatch(lines, cands) {
      var norm = function (s) { return plain(s).replace(/株式会社|有限会社|[(（]株[)）]|\s/g, "").toLowerCase(); };
      var days = function (a, b) { return a && b ? Math.abs(new Date(a) - new Date(b)) / 864e5 : 99; };
      var pairs = [];
      lines.forEach(function (l, i) {
        cands.forEach(function (c, k) {
          var est = refundOf(estOf(c)), s = 0, d = days(l.date, c.date), sh = norm(l.shop), ti = norm(c.title);
          if (d === 0) s += 100; else if (d <= 1) s += 30; else if (d > 3) s -= 100;
          if (sh.length >= 2 && ti && (ti.indexOf(sh) >= 0 || sh.indexOf(ti) >= 0)) s += 60;
          if (l.amount > est.tax + 1) s -= 100;   /* 退回不會比稅還多 */
          s += 50 * Math.max(0, 1 - Math.abs(est.total - l.amount) / Math.max(l.amount, 1));
          pairs.push([s, i, k]);
        });
      });
      var got = lines.map(function () { return -1; }), used = {};
      pairs.sort(function (a, b) { return b[0] - a[0]; }).forEach(function (p) { if (p[0] >= 40 && got[p[1]] < 0 && !used[p[2]]) { got[p[1]] = p[2]; used[p[2]] = 1; } });
      return got;
    }
    function goSplit() { var a = document.createElement("a"); a.href = "#split"; document.body.appendChild(a); a.click(); a.remove(); }
    function whenLoaded(fn, n) { if (loaded) fn(); else if ((n || 0) < 60) setTimeout(function () { whenLoaded(fn, (n || 0) + 1); }, 250); else toast(L.fail); }
    function scan(file) {
      if (!file) return;
      toast(L.scanBusy);
      shrinkPhoto(file, 1024).then(function (photo) {
        var pass = "";
        try { pass = localStorage.getItem("nagoya2027.pass") || ""; } catch (x) {}
        return fetch("api/identify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "kind", pass: pass, family: me, photo: photo }) });
      }).then(function (r) {
        if (r.status === 503) { toast(L.aiOff); return null; }
        if (!r.ok) throw new Error("status " + r.status);
        return r.json();
      }).then(function (j) {
        if (!j) return;
        if (j.type === "receipt") {
          goSplit();
          whenLoaded(function () {
            open({});
            var f = dlg.querySelector("form");
            f._new.receipts = [file]; drawPh(f, "receipts");
            readReceipt(f, file, f.querySelector('.lg-aib[data-n="0"]'));
          });
        } else if (j.type === "refund") { goSplit(); whenLoaded(function () { readSlip(file); }); }
        else tell(L.scanOther);
      }).catch(function (x) { console.warn("scan_failed", x.message); toast(L.aiFail); });
    }
    document.addEventListener("change", function (e) {
      if (e.target.name !== "scanpick") return;
      var f0 = (e.target.files || [])[0]; e.target.value = ""; scan(f0);
    });
    function slipOf(id) { var k = String(id).replace(/-/g, ""); return slips.filter(function (s) { return s.items.some(function (x) { return String(x).replace(/-/g, "") === k; }); })[0]; }
    function estOf(c) { var x = {}; for (var k in c) x[k] = c[k]; x.refundGot = 0; x.refundTwd = false; return x; }
    function slipDlg(j, file) {
      if (!sdlg) {
        sdlg = document.createElement("dialog");
        sdlg.className = "teampick lg-vdlg lg-sdlg";
        document.body.appendChild(sdlg);
        sdlg.addEventListener("click", function (e) {
          if (e.target === sdlg || e.target.closest(".lg-vclose")) { sdlg.close(); return; }
          if (e.target.closest(".lg-slipsave")) slipSave();
        });
      }
      var cands = items.filter(function (x) { return x.raw && x.payer === me; }).map(function (x) { return x.raw; })
        .sort(function (a, b) { return (a.date || "").localeCompare(b.date || ""); });
      var got = slipMatch(j.lines, cands), sum = j.lines.reduce(function (t, l) { return t + l.amount; }, 0), total = j.total || sum;
      sdlg._cands = cands; sdlg._j = j; sdlg._file = file;
      sdlg.innerHTML = '<div class="lg-view"><p class="lg-vtop"><b class="lg-vtitle">' + L.slipTitle + "</b></p>" +
        '<p class="fine">' + L.slipHead.replace("{n}", j.lines.length).replace("{t}", money(total, "日圓")) +
          (j.paid > 0 && j.paid < total ? L.slipPaid.replace("{p}", money(j.paid, "日圓")).replace("{d}", money(Math.round((total - j.paid) * 100) / 100, "日圓")) : "") + "</p>" +
        '<p class="fine">' + L.slipTip + "</p>" +
        '<div class="lg-slips">' + each(j.lines, function (l, i) {
          return '<div class="lg-slip"><p class="lg-sliph"><span>' + (l.date ? dayLabel(l.date) + " " : "") + l.shop + '</span></p><div class="lg-slipf">' +
            '<select class="lg-slipsel" aria-label="' + attr(L.slipPick) + '"><option value="">' + L.slipSkip + "</option>" + each(cands, function (c, k) {
              var r = refundOf(c), e = refundOf(estOf(c));
              return '<option value="' + k + '"' + (got[i] === k ? " selected" : "") + ">" + attr(L.slipOpt.replace("{d}", (c.date || "").slice(5).replace("-", "/")).replace("{t}", plain(c.title)).replace("{e}", money(e.total, c.cur))) + (r.got ? attr(L.slipGotOpt.replace("{g}", gotText(c, r))) : "") + "</option>";
            }) + "</select>" +
            '<input class="lg-slipamt" type="number" inputmode="decimal" min="0" step="any" value="' + l.amount + '" aria-label="' + attr(L.slipAmt) + '"></div></div>';
        }) + "</div>" +
        '<p class="sp-msg lg-err" hidden></p><div class="lg-b"><button type="button" class="lg-vclose">' + L.cancel + '</button><button type="button" class="lg-slipsave">' + L.slipSave + "</button></div></div>";
      if (sdlg.showModal) sdlg.showModal(); else sdlg.setAttribute("open", "");
    }
    /* 填入：檢查沒有一筆帳選兩次，再一筆一筆存（照原本那筆的內容，只改實際退回；分攤照新的退回重算） */
    function slipSave() {
      var cands = sdlg._cands, err = sdlg.querySelector(".lg-err"), pick = [], seen = {}, dup = "";
      [].forEach.call(sdlg.querySelectorAll(".lg-slip"), function (row) {
        var k = row.querySelector(".lg-slipsel").value, a = +row.querySelector(".lg-slipamt").value || 0;
        if (k === "" || !(a > 0)) return;
        if (seen[k]) dup = plain(cands[+k].title);
        seen[k] = 1; pick.push([cands[+k], a]);
      });
      if (dup) { err.textContent = L.slipDup.replace("{t}", dup); err.hidden = false; return; }
      var btn = sdlg.querySelector(".lg-slipsave"), bad = 0, done = 0;
      btn.disabled = true; err.hidden = true;
      pick.reduce(function (p, x) {
        return p.then(function () {
          var c = x[0], v = {};
          for (var key in c) v[key] = c[key];
          v.title = plain(c.title); v.note = plain(c.note); v.lines = (c.lines || []).map(function (l) { return { name: plain(l.name), amount: l.amount, who: l.who, jan: l.jan, tax: l.tax }; });
          v.refundGot = x[1]; v.refundTwd = false; v.receipts = []; v.photos = [];
          v.keep = { receipts: (c.receipts || []).map(function (u, i) { return i; }), photos: (c.photos || []).map(function (u, i) { return i; }) };
          var nv = netItem(v), sh = shares(nv);
          v.split = {};
          Object.keys(sh).forEach(function (n) { var y = Math.round(sh[n] * 100) / 100; if (y > 0) v.split[n] = y; });
          v.net = Math.round(nv.amount * 100) / 100;
          delete v.raw; delete v.id; delete v.by;
          return post({ action: "edit", id: c.id, item: v }).then(function (r) {
            items = items.map(function (y) { return y.id === c.id ? netItem(r.item) : y; }); done++;
          }, function (e) { console.error("slip_save_failed", e.message); bad++; });
        });
      }, Promise.resolve()).then(function () {
        /* 退稅單存一份（照片、每一行、連到這次填好的帳目）；只有退稅單沒存成功時不影響已填的實際退回 */
        var lines = [].map.call(sdlg.querySelectorAll(".lg-slip"), function (row, i) { var l = sdlg._j.lines[i]; return { date: l.date, shop: l.shop, amount: +row.querySelector(".lg-slipamt").value || l.amount }; });
        var ids = pick.map(function (x) { return x[0].id; }), file = sdlg._file;
        return (file ? shrinkPhoto(file, 1600) : Promise.resolve(null)).then(function (photo) {
          return post({ action: "slip", slip: { lines: lines, total: sdlg._j.total, paid: sdlg._j.paid, items: ids }, photo: photo });
        }).then(function (r) { slips.unshift(r.slip); }, function (e) { console.error("slip_record_failed", e.message); bad++; });
      }).then(function () {
        btn.disabled = false; draw();
        if (bad) { err.textContent = L.slipErr.replace("{n}", bad); err.hidden = false; return; }
        sdlg.close(); toast(L.slipDone.replace("{n}", done));
      });
    }
    function showItem(it) {
      if (!it) return;
      if (!vdlg) {
        vdlg = document.createElement("dialog");
        vdlg.className = "teampick lg-vdlg";
        document.body.appendChild(vdlg);
        vdlg.addEventListener("click", function (e) {
          if (e.target === vdlg || e.target.closest(".lg-vclose")) { vdlg.close(); return; }
          if (e.target.closest(".lg-vedit")) { var x = vdlg._it; vdlg.close(); open({ item: x }); }
        });
      }
      vdlg._it = it;
      var s = shares(it), self = isSelf(it), who = fams.filter(function (n) { return s[n] > 0.005; });
      Object.keys(s).forEach(function (n) { if (s[n] > 0.005 && who.indexOf(n) < 0) who.push(n); });
      var how = it.method === "自訂" ? L.methods["自訂"] : it.method;
      var orig = function (l) { return l.orig != null ? l.orig : l.amount; };   /* 會退稅的帳：明細原價在 orig */
      var base = it.raw || it, lsum = (it.lines || []).reduce(function (t, l) { return t + orig(l); }, 0), ladj = lineAdj(base);   /* 會退稅的帳照含稅價（raw）調整 */
      var lk = (it.lines || []).some(function (l, j) { return Math.abs(ladj[j] - orig(l)) >= 0.5; }) ? 0 : 1;   /* 0＝有調整過，要顯示箭頭 */
      var rv = it.raw ? refundOf(it.raw) : null, rex = it.raw ? exOf(it.raw) : null, twdNote = !rv && showK(it) !== 1;
      var thumbs = function (list) { return (list || []).length ? '<div class="sp-thumbs">' + each(list, function (u) { return '<span class="sp-th"><img src="' + attr(u) + '" alt="" referrerpolicy="no-referrer" data-zoom="" data-zoom-list="' + attr(JSON.stringify(list)) + '"></span>'; }) + "</div>" : ""; };
      vdlg.innerHTML = '<div class="lg-view">' +
        '<p class="lg-vtop"><b class="lg-vtitle">' + it.title + '</b><b class="lg-va">' + showMoney(it.amount, it) + (showK(it) !== 1 ? '<small class="lg-orig">' + money(it.amount, it.cur) + "</small>" : "") + "</b></p>" +
        '<p class="lg-meta"><span>' + dayLabel(it.date || "") + "</span><span>" + it.cat + "</span><span>" + it.payer + " " + L.paidBy + "</span>" +
          (acctOf(it.acct) ? "<span>" + L.acctBy.replace("{a}", acctOf(it.acct).name) + "</span>" : "") +
          (it.twd ? '<span class="' + (it.twdEst ? "lg-est" : "") + '">' + L.twdPaid + (it.twdEst ? L.estTag : "") + "（" + L.twdRate.replace("{r}", (Math.round(it.twd / it.amount * 10000) / 10000)) + "）</span>" : "") + (self ? "<span>" + L.selfTag + "</span>" : "<span>" + how + "</span>") + "</p>" +
        (rv ? '<p class="fine lg-vrfd">' + L.refundView.replace("{g}", money(it.gross, it.cur)).replace("{x}", money(rnd(rex.total, it.cur), it.cur)).replace("{back}", rv.got ? L.refundHowGot.replace("{r}", gotText(it.raw, rv)) : '<span class="lg-est">' + L.refundHowEst.replace("{r}", money(rv.total, it.cur)).replace("{f}", feeOf(it.raw)) + "</span>").replace("{n}", money(it.amount, it.cur)) + "</p>" : "") +
        (self ? "" : '<p class="lg-shares">' + each(who, function (n) { return '<span class="lg-sh' + (n === me ? " is-mine" : "") + '">' + n + " " + showMoney(s[n], it) + "</span>"; }) + "</p>") +
        ((it.lines || []).length ? '<p class="lg-vh">' + L.linesTag + (lk !== 1 || twdNote ? '<span class="lg-vadj">' + (twdNote ? L.linesAdjTwd.replace("{a}", money(lsum, it.cur)).replace("{b}", money(it.amount, it.cur)).replace("{c}", money(it.twd, "台幣"))
          : (rv ? L.linesAdjRfd : L.linesAdj).replace("{a}", money(lsum, it.cur)).replace("{b}", money(base.amount, it.cur))) + "</span>" : "") + '</p><ul class="lg-vlines">' + each(it.lines, function (l, j) {
          if (rex) return '<li><span class="lg-t">' + l.name + (l.tax ? ' <small class="lg-vtax">' + L.taxShort[l.tax] + "</small>" : "") + '</span><span class="lg-vwho">' + (l.who === SHARED ? L.sharedLabel : l.who) + '</span><span class="lg-a">' + money(rnd(rex.adj[j], it.cur), it.cur) +
            '<span class="lg-varrow">　' + L.lhead[2] + " " + money(rnd(rex.per[j], it.cur), it.cur) + "</span></span></li>";
          /* 明細照收據的原價；跟實付金額不一樣（退稅、折扣）時，後面多顯示實際算的金額 */
          var adj = ladj[it.lines.indexOf(l)];
          if (Math.round(it.amount) === it.amount) adj = Math.round(adj);
          return '<li><span class="lg-t">' + l.name + '</span><span class="lg-vwho">' + (l.who === SHARED ? L.sharedLabel : l.who) + '</span><span class="lg-a">' + money(orig(l), it.cur) +
            (showK(it) !== 1 ? '<span class="lg-varrow"> → ' + showMoney(adj, it) + "</span>" : lk !== 1 && Math.abs(adj - orig(l)) >= 0.5 ? '<span class="lg-varrow"> → ' + money(adj, it.cur) + "</span>" : "") + "</span></li>";
        }) + "</ul>" : "") +
        (it.note ? '<p class="lg-vh">' + F.note + '</p><p class="lg-vnote">' + it.note + "</p>" : "") +
        (slipOf(it.id) ? '<p class="lg-vh">' + L.slipLabel + " <small>" + slipOf(it.id).title + "</small></p>" + thumbs(slipOf(it.id).photos) : "") +
        ((it.receipts || []).length ? '<p class="lg-vh">' + L.ph.receipts.label + "</p>" + thumbs(it.receipts) : "") +
        ((it.photos || []).length ? '<p class="lg-vh">' + L.ph.photos.label + "</p>" + thumbs(it.photos) : "") +
        (it.by ? '<p class="fine">' + L.byWho.replace("{f}", it.by) + "</p>" : "") +
        '<div class="lg-b"><button type="button" class="lg-vclose">' + L.close + '</button><button type="button" class="lg-vedit">' + L.editBtn + "</button></div></div>";
      vdlg.showModal();
    }
    function del(it) {
      askDel(L.delAsk).then(function (yes) {
        if (!yes) return;
        post({ action: "delete", id: it.id }).then(function (j) { items = items.filter(function (x) { return x.id !== it.id; }); dlg.close(); draw(); if (j && j.warn) tell(L.splitWarn); }).catch(fail);
      });
    }
    /* 改匯率：存到 Notion「記帳設定」（大家共用），存好就重算結算 */
    box.addEventListener("change", function (e) {
      if (e.target.name === "rfdslip") { var sf = (e.target.files || [])[0]; e.target.value = ""; readSlip(sf); return; }
      /* 改退稅手續費：存到「記帳設定」（大家共用），會退稅、沒填手續費的帳照新的重算 */
      var fi = e.target.closest(".lg-feein");
      if (fi) {
        var fv = Math.round(+fi.value * 100) / 100;
        if (!(fv >= 0 && fv < 100) || fi.value.trim() === "") { fi.value = feeVal; tell(L.errors["bad-fee"]); return; }
        if (fv === feeVal) return;
        if (savedAt) { fi.value = feeVal; tell(L.waitFresh); return; }
        fi.disabled = true;
        post({ action: "fee", fee: fv }).then(function (j) { feeVal = j.fee; items = items.map(function (x) { return netItem(x.raw || x); }); draw(); toast(L.feeSaved.replace("{f}", j.fee)); })
          .catch(function (x) { fi.disabled = false; fi.value = feeVal; tell(L.errors[x.message] || L.fail); });
        return;
      }
      var ri = e.target.closest(".lg-ratein");
      if (!ri) return;
      var v = Math.round(+ri.value * 10000) / 10000;
      if (!(v > 0 && v < 10)) { ri.value = rate(); tell(L.errors["bad-rate"]); return; }
      if (v === rateVal) return;
      if (savedAt) { ri.value = rate(); tell(L.waitFresh); return; }
      ri.disabled = true;
      post({ action: "rate", rate: v }).then(function (j) { rateVal = j.rate; draw(); toast(L.rateSaved.replace("{r}", j.rate)); })
        .catch(function (x) { ri.disabled = false; ri.value = rate(); tell(L.errors[x.message] || L.fail); });
    });
    box.addEventListener("click", function (e) {
      if (e.target.closest(".lg-add")) { open({}); return; }
      var vb = e.target.closest("[data-view]"), cb = e.target.closest("[data-cat]"), gb = e.target.closest("[data-group]"), fb = e.target.closest("[data-fold]");
      if (fb) { var fk = fb.getAttribute("data-fold"); folded[fk] = !folded[fk]; draw(); return; }
      var db = e.target.closest("[data-day]"), sb = e.target.closest("[data-store]");
      if (db) { var dk = db.getAttribute("data-day"); dayFold[dk] = !dayFold[dk]; draw(); return; }
      if (sb) { var sk = sb.getAttribute("data-store"); storeOpen[sk] = !storeOpen[sk]; draw(); return; }
      if (vb || cb || gb) {
        if (vb) view = vb.getAttribute("data-view");
        else if (gb) group = gb.getAttribute("data-group");
        else catF = cb.getAttribute("aria-pressed") === "true" ? "" : cb.getAttribute("data-cat");   /* 再點一次同一條：看全部 */
        saveView(); draw(); return;
      }
      if (e.target.closest("[data-chart]")) { chartOpen = !chartOpen; saveView(); draw(); return; }
      if (e.target.closest("[data-others]")) { others = !others; draw(); return; }
      if (e.target.closest("[data-rfd]")) { rfdF = !rfdF; draw(); return; }
      var ab = e.target.closest("[data-acct]");
      if (ab) { var act = ab.getAttribute("data-acct"), aid = ab.getAttribute("data-id"); if (act === "topup") askTopup(acctOf(aid)); else if (act === "payee") askPayee(); else askAcct(aid ? acctOf(aid) : null); return; }
      var cp = e.target.closest("[data-copy]");
      if (cp) { copyText(cp.getAttribute("data-copy"), cp.getAttribute("data-what") === "acct" ? L.copiedAcct : L.copiedAmt); return; }
      var rb = e.target.closest("[data-repay]");
      if (rb) { var a = JSON.parse(rb.getAttribute("data-repay")); askRepay(a[0], a[1], a[2], a[3]); return; }
      var ub = e.target.closest("[data-unrepay]");
      if (ub) { unrepay(ub.getAttribute("data-unrepay")); return; }
      var ex = e.target.closest("[data-exp]");
      if (ex) { exportCsv(ex.getAttribute("data-exp")); return; }
      if (e.target.closest("[data-zoom]")) return;
      var r = e.target.closest(".lg-row,.lg-rfdgo");
      if (r) showItem(items[+r.getAttribute("data-i")]);
    });
    T.ledgerOpen = open;
    load();
  })();

  /* ---------- 回程退稅清單打勾：購物頁和今天卡都有（今天卡換日期會重畫，所以用整頁的點擊事件） ---------- */
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-tk]");
    if (!b) return;
    var KEY = "nagoya2027.taxck", done = {}, k = b.getAttribute("data-tk");
    try { done = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (x) {}
    if (done[k]) delete done[k]; else done[k] = 1;
    try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (x) {}
    /* 同一項在頁面上可能有兩份（購物頁＋今天卡），一起更新 */
    [].forEach.call(document.querySelectorAll('[data-tk="' + k + '"]'), function (x) {
      x.setAttribute("aria-pressed", !!done[k]);
      x.querySelector(".box").textContent = done[k] ? "✓" : "";
    });
  });

  /* ---------- 放大卡：地址、日文句子點一下全螢幕放大，再點一下關閉 ---------- */
  (function () {
    var dlg = document.createElement("dialog");
    dlg.className = "bigcard";
    dlg.innerHTML = '<div class="bc-in"><img class="bc-img" alt="" referrerpolicy="no-referrer" hidden><p class="bc-pre" lang="ja"></p><p class="bc-ja" lang="ja"></p><p class="bc-sub"></p>' +
      '<a class="bc-map" target="_blank" rel="noopener noreferrer" hidden>在 Google 地圖打開 ↗</a><span class="bc-x">點一下關閉</span></div>';
    document.body.appendChild(dlg);
    var q = function (c) { return dlg.querySelector(c); };
    function open() { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", ""); }
    document.addEventListener("click", function (e) {
      /* 小圖（商品照片、收據）點一下放大：data-zoom 放大圖的網址，空的就用那張圖自己的 */
      var z = e.target.closest("[data-zoom]");
      if (z) {
        var src = z.getAttribute("data-zoom") || z.getAttribute("src"), list = [];
        if (!src) return;
        e.preventDefault();
        try { list = JSON.parse(z.getAttribute("data-zoom-list") || "[]"); } catch (x) { list = []; }
        q(".bc-pre").textContent = ""; q(".bc-sub").textContent = ""; q(".bc-map").hidden = true;
        q(".bc-ja").innerHTML = list.length > 1 ? '<span class="bc-list">' + list.map(function (u) { return '<img src="' + attr(u) + '" alt="" referrerpolicy="no-referrer" data-bc="' + attr(u) + '">'; }).join("") + "</span>" : "";
        q(".bc-img").hidden = false; q(".bc-img").src = src;
        dlg.classList.add("is-zoom");
        open();
        return;
      }
      var b = e.target.closest("[data-big]");
      if (!b) return;
      dlg.classList.remove("is-zoom");
      q(".bc-pre").textContent = b.getAttribute("data-big-pre") || "";
      /* 門牌號碼這種英數連在一起的不拆行 */
      q(".bc-ja").innerHTML = attr(b.getAttribute("data-big")).replace(/[0-9A-Za-z][0-9A-Za-z\-]*/g, '<span class="nw">$&</span>');
      q(".bc-sub").textContent = b.getAttribute("data-big-sub") || "";
      var m = b.getAttribute("data-big-map");
      q(".bc-map").hidden = !m;
      var im = b.getAttribute("data-big-img");
      q(".bc-img").hidden = !im;
      if (im) q(".bc-img").src = im; else q(".bc-img").removeAttribute("src");
      if (m) q(".bc-map").href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(m);
      open();
    });
    dlg.addEventListener("click", function (e) {
      /* 好幾張圖時，點下面的小圖換大圖，不關閉 */
      var t = e.target.closest("[data-bc]");
      if (t) { q(".bc-img").src = t.getAttribute("data-bc"); return; }
      if (dlg.close) dlg.close(); else dlg.removeAttribute("open");
    });
  })();

  /* ---------- 日文句子的 🔊、☆ ----------
     🔊：手機內建語音念日文（有日文語音就用日文語音），＿＿念成停頓。
     ☆：收藏記在這支手機上；同一句在不同地方的星星一起換，緊急頁上面的「收藏」重畫 */
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-tts]");
    if (t) {
      var S = window.speechSynthesis;
      S.cancel();
      var u = new SpeechSynthesisUtterance(t.getAttribute("data-tts").replace(/＿+/g, "、").replace(/^、/, ""));
      u.lang = "ja-JP"; u.rate = 0.85;
      var v = S.getVoices().filter(function (x) { return /^ja/i.test(x.lang); })[0];
      if (v) u.voice = v;
      S.speak(u);
      return;
    }
    var s = e.target.closest("[data-star]");
    if (!s) return;
    var j = s.getAttribute("data-star"), list = sayStars(), i = list.indexOf(j);
    if (i >= 0) list.splice(i, 1); else list.push(j);
    try { localStorage.setItem("nagoya2027.saystar", JSON.stringify(list)); } catch (x) {}
    [].forEach.call(document.querySelectorAll("[data-star]"), function (b) {
      if (b.getAttribute("data-star") !== j) return;
      b.setAttribute("aria-pressed", i < 0);
      b.textContent = i < 0 ? "★" : "☆";
    });
    var fav = document.getElementById("say-fav");
    if (fav) fav.innerHTML = sayFav();
  });

  /* ---------- 下拉選單：點開改用網站風格的選單 ----------
     手機點開的清單是系統畫的，網站改不了樣子，所以攔下點擊，改跳出跟「附近有什麼」同一套的卡片視窗：
     標題取選單的 aria-label 或包著它的 label 文字，每個選項一顆大按鈕（目前選的標黃，分組的照 optgroup 加小標），
     點了就設定值、送出 change 事件（原本接 change 的程式照舊），關掉視窗。
     鍵盤（空白鍵、方向鍵）還是用系統的選單；不想換的選單加 data-native。
     手機上手指按在選單上又滑動是在捲頁面，不打開 */
  (function () {
    var dlg = null, cur = null, tx = 0, ty = 0;
    function want(el) { var s = el && el.closest && el.closest("select"); return s && !s.multiple && !s.disabled && !s.hasAttribute("data-native") ? s : null; }
    function title(s) {
      var a = s.getAttribute("aria-label");
      if (a) return a;
      var l = s.closest("label");
      return l ? (l.firstChild && l.firstChild.nodeType === 3 ? l.firstChild.textContent : l.textContent.replace(s.textContent, "")).trim() : "";
    }
    function btn(o, i) {
      return '<button type="button" class="tp-b sn-b' + (o.selected ? " is-mine" : "") + '" data-oi="' + i + '"' + (o.disabled ? " disabled" : "") + '><span class="nm">' + attr(o.textContent) + "</span></button>";
    }
    function open(s) {
      if (!dlg) {
        dlg = document.createElement("dialog");
        dlg.className = "teampick selpick";
        document.body.appendChild(dlg);
        dlg.addEventListener("click", function (e) {
          var b = e.target.closest("[data-oi]");
          if (b && cur) {
            cur.selectedIndex = +b.getAttribute("data-oi");
            cur.dispatchEvent(new Event("input", { bubbles: true }));
            cur.dispatchEvent(new Event("change", { bubbles: true }));
          }
          if (b || e.target === dlg || e.target.closest(".sn-x")) dlg.close();
        });
      }
      cur = s;
      var opts = [].slice.call(s.options), html = "", last = null;
      opts.forEach(function (o, i) {
        var g = o.parentNode.tagName === "OPTGROUP" ? o.parentNode.label : null;
        if (g !== last && g) html += '<p class="selpick-g">' + attr(g) + "</p>";
        last = g;
        html += btn(o, i);
      });
      var t = title(s);
      dlg.innerHTML = '<div class="tp-in"><div class="tp-list">' + (t ? "<h2>" + attr(t) + "</h2>" : "") + '<div class="sn-list tp-list">' + html + "</div>" +
        '<button type="button" class="tp-all sn-x">' + T.ask.cancel + "</button></div></div>";
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
      /* 開的時候焦點放在目前選的那顆（不然會落在第一顆，看起來像選了它） */
      var on = dlg.querySelector(".is-mine") || dlg.querySelector(".sn-x");
      on.focus({ preventScroll: true }); on.scrollIntoView({ block: "center" });
    }
    /* 滑鼠：按下就攔（不讓系統選單出來）。觸控：放開時才開，滑動過就當作捲頁面 */
    document.addEventListener("mousedown", function (e) { var s = want(e.target); if (s && e.button === 0) { e.preventDefault(); s.focus(); open(s); } }, true);
    document.addEventListener("touchstart", function (e) { var t = e.touches[0]; tx = t.clientX; ty = t.clientY; }, { capture: true, passive: true });
    document.addEventListener("touchend", function (e) {
      var s = want(e.target), t = e.changedTouches[0];
      if (!s || Math.abs(t.clientX - tx) > 10 || Math.abs(t.clientY - ty) > 10) return;
      e.preventDefault(); open(s);
    }, { capture: true, passive: false });
  })();
})(window.TRIP);
