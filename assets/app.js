/*
 * 互動層：分頁切換、頁首壓縮、區塊漸入。
 *
 * 狀態只有兩個，都放在 Alpine 的 x-data 裡：
 *   page  目前分頁的 id
 *   cond  頁首是否壓縮
 * 畫面怎麼跟著變，寫在 index.html 的屬性上；這裡只負責改狀態。
 *
 * 動畫全部交給 CSS。手機左右滑切頁用 scroll-snap，交給瀏覽器。
 * 內容渲染仍在 assets/render.js，這個檔案不碰內容。
 *
 * 深淺色是第三個狀態 theme（auto / light / dark），記在 localStorage。
 * 它在 Alpine 起來之前就先套到 <html>，不然選了深色的人每次開頁都會先閃一下淺色。
 */
var THEME_KEY = "nagoya2027.theme";
function readTheme() {
  try { var t = localStorage.getItem(THEME_KEY); return t === "light" || t === "dark" ? t : "auto"; } catch (e) { return "auto"; }
}
function applyTheme(t) {
  var root = document.documentElement;
  if (t === "auto") root.removeAttribute("data-theme"); else root.setAttribute("data-theme", t);
  var dark = t === "dark" || (t === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  var meta = document.getElementById("theme-color");
  if (meta) meta.setAttribute("content", dark ? "#1e1c19" : "#fffcf6");
}
applyTheme(readTheme());

document.addEventListener("alpine:init", function () {
  /* 順序＝導覽列的順序（常用的五頁，再來是「更多」裡的），手機左右滑也照這個順序 */
  var PAGES = ["overview", "itinerary", "map", "shop", "split", "people", "timeline", "journey", "stay", "food", "park", "prep", "coupon", "emergency"];
  var NAMES = { overview: "總覽", people: "旅伴", timeline: "時間軸", journey: "交通", map: "地圖", stay: "住宿資訊", itinerary: "行程", food: "美食", park: "樂園", prep: "行前", coupon: "購物", shop: "逛街", split: "記帳", emergency: "緊急" };
  var ALIAS = { route: "journey" };            /* v2.31 動線併進交通，舊書籤的 #route 轉過去 */
  var COND_ON = 120, COND_OFF = 96;           /* 壓縮門檻，兩段避免臨界點抖動 */
  var PHONE = "(max-width:700px)";

  function fromHash() {
    var id = (location.hash || "#overview").slice(1);
    id = ALIAS[id] || id;
    return PAGES.indexOf(id) >= 0 ? id : "overview";
  }

  Alpine.data("app", function () {
    return {
      page: fromHash(),
      cond: false,
      theme: readTheme(),
      pages: PAGES,
      /* 導覽列收進「更多」的頁面（index.html 的 .tabs-more） */
      more: ["people", "timeline", "journey", "stay", "food", "park", "prep", "coupon", "emergency"],

      /* 自動 → 淺色 → 深色 → 自動 */
      cycleTheme: function () {
        var order = ["auto", "light", "dark"];
        this.theme = order[(order.indexOf(this.theme) + 1) % order.length];
        applyTheme(this.theme);
        try { if (this.theme === "auto") localStorage.removeItem(THEME_KEY); else localStorage.setItem(THEME_KEY, this.theme); } catch (e) {}
      },
      themeLabel: function () { return { auto: "深淺色：跟系統", light: "深淺色：淺色", dark: "深淺色：深色" }[this.theme]; },

      no: function (id) { var i = PAGES.indexOf(id); return i > 0 ? (i < 10 ? "0" + i : "" + i) : "—"; },
      name: function (id) { return NAMES[id] || id; },

      init: function () {
        var self = this;
        var track = this.$refs.pages;
        var phone = window.matchMedia(PHONE);

        /* 頁首壓縮：只看 window 的縱向捲動 */
        window.addEventListener("scroll", function () {
          if (self.page === "map") return;   /* 地圖頁一直是壓縮的頁首，見下面 $watch("page") */
          var y = window.scrollY || 0;
          if (!self.cond && y > COND_ON) self.cond = true;
          else if (self.cond && y < COND_OFF) { self.cond = false; if (self._dirty) self.$nextTick(function () { self.measure(); }); }
        }, { passive: true });

        /* 佔位高度：字型載入完、視窗改變都要重量；壓縮中量不到完整高度，先記著等展開再量 */
        this.measure();
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { self.measure(); });

        /* 手機：軌道一滑過某頁的中線就立刻換狀態，分頁列與網址不落後；
           漸入等捲停再跑（scrollend 有就用，沒有就等 80ms 沒動）。 */
        var settle = null;
        function nearest() {
          var w = track.clientWidth || 1;
          var i = Math.round(track.scrollLeft / w);
          return PAGES[Math.max(0, Math.min(PAGES.length - 1, i))];
        }
        track.addEventListener("scroll", function () {
          if (!phone.matches) return;
          /* 程式自己在把軌道捲到目標頁時，中途經過的頁不算使用者滑到 */
          if (!self._aligning) {
            var id = nearest();
            if (id !== self.page) self.land(id);
          }
          clearTimeout(settle);
          settle = setTimeout(function () { self._aligning = false; self.reveal(); self.fit(); }, 80);
        }, { passive: true });
        if ("onscrollend" in window) {
          track.addEventListener("scrollend", function () { clearTimeout(settle); self._aligning = false; self.reveal(); }, { passive: true });
        }

        /* 瀏覽器上一頁／下一頁 */
        window.addEventListener("popstate", function () { self.show(fromHash(), true); });
        window.addEventListener("hashchange", function () { self.show(fromHash(), true); });

        /* 行程頁一次只顯示一天：要捲到某一天（或那天裡面的地圖）之前，先切到那一天。切換本身在 render.js 的 TRIP.showDay */
        function showDayOf(el) {
          var day = el.closest(".day");
          if (day && window.TRIP && window.TRIP.showDay) window.TRIP.showDay(day.id);
        }
        /* 跨分頁跳到某個區塊，以及行程總表點日期展開 */
        document.addEventListener("click", function (e) {
          var j = e.target.closest("[data-jump]");
          if (j) {
            e.preventDefault();
            self.go(j.getAttribute("href").slice(1));
            /* 等 Alpine 把目標分頁顯示出來再捲，否則目標還在 display:none 裡 */
            self.$nextTick(function () {
              var t = document.getElementById(j.getAttribute("data-jump"));
              /* 換頁後直接跳過去，不用平滑捲動：剛打開網頁時平滑捲動會被版面變動打斷，停在頁頂 */
              if (!t) return;
              showDayOf(t);
              /* 跳到某一天：停在那排日期選單，看得到選的是哪一天（手機上那天的卡片沒有日期） */
              var pk = t.classList.contains("day") && document.getElementById("daypick");
              if (pk) t = pk.closest(".daypick-row") || pk;
              /* 手機上換頁動畫結束後會重量頁面高度（頁面短暫變矮，捲動位置會被夾回頂端），圖片、表格也會晚一點撐開：
                 2 秒內只要目標不在該在的位置就再對準一次；使用者自己滑、捲、按鍵就不再動 */
              var user = false, stop = function () { user = true; };
              ["touchstart", "wheel", "keydown"].forEach(function (ev) { window.addEventListener(ev, stop, { once: true, passive: true }); });
              var land = function () {
                if (user) return;
                var top = t.getBoundingClientRect().top, want = parseFloat(getComputedStyle(t).scrollMarginTop) || 0;
                if (Math.abs(top - want) > 30) t.scrollIntoView({ behavior: "instant" });
              };
              t.scrollIntoView({ behavior: "instant" });
              [150, 400, 900, 1500, 2000].forEach(function (ms) { setTimeout(land, ms); });
            });
            return;
          }
          var d = e.target.closest("[data-day]");
          if (d) {
            e.preventDefault();
            var el = document.getElementById("v2-day-" + d.getAttribute("data-day").replace("/", "-"));
            if (el) { showDayOf(el); el.scrollIntoView(); }
          }
        });

        /* 手機：手指按在會橫向捲的內容（時間軸表格、地點地圖抽屜的篩選列、封面三張圖）上時，看表格捲到哪。
           還沒到邊：鎖住分頁軌道，這一下只能捲表格，不會中途誤切頁。
           已在最左或最右：不鎖，再往外滑一次就切頁，看完表格自然接到隔壁頁。 */
        var HSCROLL = ".tl-scroll, .mp-head .pl-city, .hero-slides, .jumpbar";
        var unlockTimer = null;
        function lockTrack(on) {
          document.body.classList.toggle("track-lock", on);
          clearTimeout(unlockTimer);
          if (on) unlockTimer = setTimeout(function () { lockTrack(false); }, 2000);  /* 沒收到 touchend 的保險 */
        }
        track.addEventListener("touchstart", function (e) {
          self.fit();   /* 手指一碰就重量目前那頁，隔壁頁的限高在露出來之前一定是對的 */
          var box = e.target.closest ? e.target.closest(HSCROLL) : null;
          if (!box || box.scrollWidth <= box.clientWidth + 2) { lockTrack(false); return; }
          var atStart = box.scrollLeft <= 2;
          var atEnd = box.scrollLeft >= box.scrollWidth - box.clientWidth - 2;
          lockTrack(!(atStart || atEnd));
        }, { passive: true });
        document.addEventListener("touchend", function () { lockTrack(false); }, { passive: true });
        document.addEventListener("touchcancel", function () { lockTrack(false); }, { passive: true });

        /* 自動模式下系統換了深淺色，狀態列顏色也跟著換 */
        var mq = window.matchMedia("(prefers-color-scheme: dark)");
        var onScheme = function () { applyTheme(self.theme); };
        if (mq.addEventListener) mq.addEventListener("change", onScheme); else if (mq.addListener) mq.addListener(onScheme);

        /* 手機轉直橫或桌機縮放時，把軌道對回目前那頁，並重量頁首佔位 */
        window.addEventListener("resize", function () { self.align(false); self.measure(); self.fit(); });

        /* 目前那頁的高度寫進 --page-h，隔壁頁的限高跟著它。內容高度會變（圖片載入、打包清單展開），用 ResizeObserver 盯著 */
        if ("ResizeObserver" in window) {
          this._ro = new ResizeObserver(function () { self.fit(); });
        }
        this.$watch("page", function (p) {
          /* 地圖頁剛好一個畫面高、不捲動，頁首固定用壓縮的那種，地圖多出一截高度；
             手機從別頁滑過來時那頁可能捲在下面，先回到頂端。離開地圖頁時照捲動位置決定要不要展開 */
          if (p === "map") { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); self.cond = true; }
          else if (self.cond && (window.scrollY || 0) < COND_OFF) { self.cond = false; if (self._dirty) self.$nextTick(function () { self.measure(); }); }
          self.$nextTick(function () { self.fit(); });
        });
        /* x-init 跑的時候 :class 還沒套上，section 量到 0；等 Alpine 套完、字型與圖片載好再量 */
        this.$nextTick(function () { self.align(false); self.fit(); });
        /* 手機直接打開某一頁（網址帶 #map 之類）時，init 那時軌道還沒排好，等載完再對一次位置 */
        window.addEventListener("load", function () { self.align(false); self.fit(); });
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { self.fit(); });

        /* 看得見的頁首現在有多高（壓縮時會變矮），寫進 --bar-h；地圖頁用它算地圖高度 */
        var bar = document.querySelector(".head-bar");
        function barH() { if (bar) document.documentElement.style.setProperty("--bar-h", bar.offsetHeight + "px"); }
        if (bar && "ResizeObserver" in window) new ResizeObserver(barH).observe(bar);
        /* 沒有 ResizeObserver 時：壓縮或展開的動畫（.3 秒）跑完再量一次 */
        barH();
        /* 頁首縮成一排膠囊時，那排才能橫向捲：在頁頂換頁（首頁格子跳過來、左右滑）那時候沒對到，縮起來再對一次目前這頁；
           壓縮動畫（.3 秒）跑完再對一次，字距、間距才是最後的樣子 */
        this.$watch("cond", function (on) { setTimeout(barH, 350); if (on) { self.syncTabs(); setTimeout(function () { self.syncTabs(); }, 350); } });
        if (this.page === "map") this.cond = true;

        this.reveal();
        this.align(false);
        this.syncTabs();

        /* 旅途中打開網站時留在總覽：最上面的今天卡已經有今天要的東西（v3.4 起不再自動跳到行程頁） */

        /* 離線快取（sw.js）。本地開發時不啟用，免得改了檔案還看到快取裡的舊版；要測就在網址加 ?sw=1 */
        if ("serviceWorker" in navigator && (location.hostname !== "localhost" || /[?&]sw=1/.test(location.search))) {
          navigator.serviceWorker.register("sw.js").catch(function () {});
        }
      },

      /* 量完整形態的頁首高度，寫進 --head-h 當版面佔位。壓縮中量不到，標記等展開再量。 */
      measure: function () {
        var bar = document.querySelector(".head-bar");
        if (!bar) return;
        if (this.cond) { this._dirty = true; return; }
        this._dirty = false;
        document.documentElement.style.setProperty("--head-h", bar.offsetHeight + "px");
      },

      /* 量目前那頁的高度，寫進 --page-h；換頁時改盯新的那頁 */
      fit: function () {
        var sec = document.getElementById(this.page);
        if (!sec) return;
        if (this._ro && this._fitted !== sec) {
          if (this._fitted) this._ro.unobserve(this._fitted);
          this._ro.observe(sec);
          this._fitted = sec;
        }
        document.documentElement.style.setProperty("--page-h", sec.offsetHeight + "px");
      },

      /* 點分頁列、目次、連結：換網址、換頁、回到頂端 */
      go: function (id) {
        if (PAGES.indexOf(id) < 0) return;
        if (("#" + id) !== location.hash) {
          try { history.pushState(null, "", "#" + id); } catch (e) { location.hash = "#" + id; }
        }
        this.show(id, false);
      },

      /* 手機滑到隔壁頁：只換網址與狀態，不再捲動軌道 */
      land: function (id) {
        this.page = id;
        try { history.replaceState(null, "", "#" + id); } catch (e) {}
        this.syncTabs();
      },

      show: function (id, keep) {
        var changed = id !== this.page;
        this.page = id;
        if (!keep) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
        this.align(changed);
        this.syncTabs();
        this.reveal();
      },

      /* 分頁列會橫向捲，目前那頁要看得見。看得見就不動；
         超出右邊就讓它靠右，超出左邊就讓它靠左，捲最少的量。
         不用 scrollIntoView，它可能順手把整個視窗也捲動。 */
      syncTabs: function () {
        var self = this;
        this.$nextTick(function () {
          var tabs = document.getElementById("tabs");
          var a = tabs && tabs.querySelector('a[href="#' + self.page + '"]');
          if (!a || tabs.scrollWidth <= tabs.clientWidth + 2) return;
          var pad = 12;
          var left = a.offsetLeft, right = left + a.offsetWidth;
          var vis0 = tabs.scrollLeft, vis1 = vis0 + tabs.clientWidth;
          var x;
          /* 壓縮時左邊固定著「總覽」圓圈和留邊（共 50px），右邊有 36px 淡出：看不完整就把這頁對齊到留邊外面（也是 scroll-snap 的對齊點） */
          if (document.body.classList.contains("is-cond")) {
            if (left - 50 < vis0 || right + 36 > vis1) x = left - 50;
            else return;
          }
          else if (right + pad > vis1) x = right + pad - tabs.clientWidth;
          else if (left - pad < vis0) x = left - pad;
          else return;
          x = Math.max(0, Math.min(tabs.scrollWidth - tabs.clientWidth, x));
          try { tabs.scrollTo({ left: x, behavior: "smooth" }); } catch (e) { tabs.scrollLeft = x; }
        });
      },

      /* 手機把軌道捲到目前這頁；桌機軌道不捲，什麼都不做。
         只有隔壁頁才平滑，跨多頁直接跳：平滑捲動被打斷會停在中途，而且滑過好幾頁也太久。 */
      align: function (animate) {
        var track = this.$refs.pages;
        if (!track || !window.matchMedia(PHONE).matches) return;
        var w = track.clientWidth || 1;
        var x = PAGES.indexOf(this.page) * w;
        var dist = Math.abs(track.scrollLeft - x);
        if (dist < 2) return;
        var smooth = animate && dist <= w * 1.5;
        var self = this;
        this._aligning = true;
        clearTimeout(this._alignGuard);
        /* 沒有 scroll 事件（已在原位、或瀏覽器不發）也要解除，最多等 600ms */
        this._alignGuard = setTimeout(function () { self._aligning = false; }, 600);
        try { track.scrollTo({ left: x, behavior: smooth ? "smooth" : "instant" }); }
        catch (e) { track.scrollLeft = x; }
      },

      /* 區塊漸入。原則：任何時候都不先把畫面裡的東西藏起來。
         觀察器第一次回報時，在畫面裡的直接標 .in；只有在畫面外的才加 .reveal 先藏，
         等它進來再加 .in 播漸入；整個捲出畫面就拿掉 .in、重新藏起，回來重播。
         觀察器沒觸發、瀏覽器不支援、使用者關動態：內容都照常顯示。 */
      reveal: function () {
        var sec = document.getElementById(this.page);
        if (!sec || !("IntersectionObserver" in window)) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        if (!this._io) {
          this._io = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
              var el = en.target, r = en.boundingClientRect;
              if (en.isIntersecting) { el.classList.add("in"); return; }
              if (r.bottom < -80 || r.top > window.innerHeight + 80) { el.classList.remove("in"); el.classList.add("reveal"); }
            });
          }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
        }
        var io = this._io;
        var pick = ".stats .stat,.groups .group,.ledger .row,.prose .blk,.note,.fcard,.ground,.hub,.wx-c,.pack,.map-fig,.ov-brief,.citymap";
        Array.prototype.forEach.call(sec.querySelectorAll(pick), function (el, i) {
          if (el.dataset.reveal) return;
          el.dataset.reveal = "1";
          el.style.transitionDelay = Math.min(i, 8) * 45 + "ms";
          io.observe(el);
        });
      }
    };
  });
});
