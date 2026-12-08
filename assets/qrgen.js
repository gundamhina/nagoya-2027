/* QR code 產生器（網站自己寫的，給 PDF 行程表每天附連回網站的 QR code 用；只在按「匯出 PDF」時才載入）。
   只做這裡用得到的：位元組模式、錯誤修正 M 級、版本 1–10（網址最長約 210 個字元）、固定用遮罩 0（規格允許任一種遮罩，掃描器都讀得出來）。
   window.qrSvg(文字) → 一段 <svg>（黑白方格，四周留 4 格白邊）；太長回傳 ""。 */
(function () {
  var ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];   // M 級：每個區塊的修正碼字數（版本 1–10）
  var BLK = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];             // M 級：區塊數

  /* GF(256)，多項式 0x11D */
  function mul(x, y) {
    var z = 0;
    for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; }
    return z & 255;
  }
  function divisor(n) {
    var r = [], root = 1, i, j;
    for (i = 0; i < n; i++) r.push(0);
    r[n - 1] = 1;
    for (i = 0; i < n; i++) {
      for (j = 0; j < n; j++) { r[j] = mul(r[j], root); if (j + 1 < n) r[j] ^= r[j + 1]; }
      root = mul(root, 2);
    }
    return r;
  }
  function remainder(data, div) {
    var r = div.map(function () { return 0; });
    data.forEach(function (b) {
      var f = b ^ r.shift();
      r.push(0);
      div.forEach(function (c, i) { r[i] ^= mul(c, f); });
    });
    return r;
  }
  function rawModules(v) {
    var r = (16 * v + 128) * v + 64;
    if (v >= 2) { var n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; }
    return r;
  }
  function alignPos(v) {
    if (v === 1) return [];
    var n = Math.floor(v / 7) + 2, size = v * 4 + 17, step = Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2, out = [6];
    for (var p = size - 7; out.length < n; p -= step) out.splice(1, 0, p);
    return out;
  }

  window.qrSvg = function (text) {
    var bytes = unescape(encodeURIComponent(text)).split("").map(function (c) { return c.charCodeAt(0); });
    var v, cap;
    for (v = 1; v <= 10; v++) {
      cap = Math.floor(rawModules(v) / 8) - ECC[v] * BLK[v];
      if (4 + (v < 10 ? 8 : 16) + bytes.length * 8 <= cap * 8) break;
    }
    if (v > 10) return "";

    /* 資料位元：模式 0100、長度、內容、結尾，補到整數個位元組，再補 0xEC 0x11 */
    var bits = [];
    function put(val, n) { for (var i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
    put(4, 4); put(bytes.length, v < 10 ? 8 : 16);
    bytes.forEach(function (b) { put(b, 8); });
    put(0, Math.min(4, cap * 8 - bits.length));
    put(0, (8 - bits.length % 8) % 8);
    for (var pad = 0xEC; bits.length < cap * 8; pad ^= 0xEC ^ 0x11) put(pad, 8);
    var data = [];
    for (var i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(""), 2));

    /* 分區塊、算修正碼、交錯排列 */
    var nb = BLK[v], ecl = ECC[v], raw = Math.floor(rawModules(v) / 8), nShort = nb - raw % nb, shortLen = Math.floor(raw / nb), div = divisor(ecl), blocks = [], k = 0;
    for (i = 0; i < nb; i++) {
      var d = data.slice(k, k + shortLen - ecl + (i < nShort ? 0 : 1));
      k += d.length;
      var e = remainder(d, div);
      if (i < nShort) d.push(0);
      blocks.push(d.concat(e));
    }
    var all = [];
    for (i = 0; i < blocks[0].length; i++) blocks.forEach(function (b, j) { if (i !== shortLen - ecl || j >= nShort) all.push(b[i]); });

    /* 畫功能圖形 */
    var size = v * 4 + 17, m = [], fn = [], x, y;
    for (y = 0; y < size; y++) { m.push([]); fn.push([]); for (x = 0; x < size; x++) { m[y].push(false); fn[y].push(false); } }
    function set(x, y, on) { m[y][x] = on; fn[y][x] = true; }
    for (i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    [[3, 3], [size - 4, 3], [3, size - 4]].forEach(function (c) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var xx = c[0] + dx, yy = c[1] + dy, dist = Math.max(Math.abs(dx), Math.abs(dy));
        if (xx >= 0 && xx < size && yy >= 0 && yy < size) set(xx, yy, dist !== 2 && dist !== 4);
      }
    });
    var ap = alignPos(v);
    ap.forEach(function (ax, a) {
      ap.forEach(function (ay, b) {
        if ((a === 0 && b === 0) || (a === 0 && b === ap.length - 1) || (a === ap.length - 1 && b === 0)) return;
        for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      });
    });
    /* 格式資訊：M 級（00）＋遮罩 0 */
    var fd = 0, rem = fd;
    for (i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    var fb = ((fd << 10) | rem) ^ 0x5412;
    function fbit(i) { return ((fb >>> i) & 1) === 1; }
    for (i = 0; i <= 5; i++) set(8, i, fbit(i));
    set(8, 7, fbit(6)); set(8, 8, fbit(7)); set(7, 8, fbit(8));
    for (i = 9; i < 15; i++) set(14 - i, 8, fbit(i));
    for (i = 0; i < 8; i++) set(size - 1 - i, 8, fbit(i));
    for (i = 8; i < 15; i++) set(8, size - 15 + i, fbit(i));
    set(8, size - 8, true);
    /* 版本資訊（版本 7 以上） */
    if (v >= 7) {
      rem = v;
      for (i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
      var vb = (v << 12) | rem;
      for (i = 0; i < 18; i++) {
        var on = ((vb >>> i) & 1) === 1, a1 = size - 11 + i % 3, b1 = Math.floor(i / 3);
        set(a1, b1, on); set(b1, a1, on);
      }
    }

    /* 資料照之字形放進去，套遮罩 0（(x + y) % 2 === 0 的格子反相） */
    var bi = 0;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) for (var j = 0; j < 2; j++) {
        x = right - j;
        y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
        if (fn[y][x]) continue;
        var bit = bi < all.length * 8 ? ((all[bi >>> 3] >>> (7 - (bi & 7))) & 1) === 1 : false;
        bi++;
        m[y][x] = bit !== ((x + y) % 2 === 0);
      }
    }

    var path = "";
    for (y = 0; y < size; y++) for (x = 0; x < size; x++) if (m[y][x]) path += "M" + (x + 4) + " " + (y + 4) + "h1v1h-1z";
    var w = size + 8;
    return '<svg class="qr" viewBox="0 0 ' + w + " " + w + '" shape-rendering="crispEdges" role="img" aria-label="QR code"><rect width="' + w + '" height="' + w + '" fill="#fff"/><path d="' + path + '" fill="#000"/></svg>';
  };
})();
