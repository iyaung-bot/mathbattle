/* Minimal self-contained QR Code encoder (byte mode, ECC level M/L, versions 1-15, auto M→L fallback).
   API: QR.svg(text, {ecl:'M'|'L', quiet:4, dark:'#111'}) -> SVG string
   QR.encode returns {size, modules, version, ecl} */
(function (global) {
  'use strict';
  var ECC_FMT = { L: 1, M: 0, Q: 3, H: 2 };
  var MAX_VER = 15;
  // [ecCodewordsPerBlock, [[blockCount, dataCodewords], ...]] — Version 1~15 (M, L)
  var RS = {
    M: { 1: [10, [[1, 16]]], 2: [16, [[1, 28]]], 3: [26, [[1, 44]]], 4: [18, [[2, 32]]], 5: [24, [[2, 43]]],
      6: [16, [[4, 27]]], 7: [18, [[4, 31]]], 8: [22, [[2, 38], [2, 39]]], 9: [22, [[3, 36], [2, 37]]], 10: [26, [[4, 43], [1, 44]]],
      11: [30, [[1, 50], [4, 51]]], 12: [22, [[6, 36], [2, 37]]], 13: [22, [[8, 37], [1, 38]]], 14: [24, [[4, 40], [5, 41]]], 15: [24, [[5, 41], [5, 42]]] },
    L: { 1: [7, [[1, 19]]], 2: [10, [[1, 34]]], 3: [15, [[1, 55]]], 4: [20, [[1, 80]]], 5: [26, [[1, 108]]],
      6: [18, [[2, 68]]], 7: [20, [[2, 78]]], 8: [24, [[2, 97]]], 9: [30, [[2, 116]]], 10: [18, [[2, 68], [2, 69]]],
      11: [20, [[4, 81]]], 12: [24, [[2, 92], [2, 93]]], 13: [26, [[4, 107]]], 14: [30, [[1, 66], [5, 67]]], 15: [22, [[5, 87], [1, 88]]] }
  };
  var ALIGN = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50],
    11: [6, 30, 54], 12: [6, 32, 58], 13: [6, 34, 62], 14: [6, 26, 46, 66], 15: [6, 26, 48, 70] };

  // GF(256) tables, primitive polynomial 0x11D
  var EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11D; }
    for (var j = 255; j < 512; j++) EXP[j] = EXP[j - 255];
  })();
  function mul(a, b) { return (a && b) ? EXP[LOG[a] + LOG[b]] : 0; }
  function rsPoly(deg) {
    var g = [1];
    for (var i = 0; i < deg; i++) {
      var ng = new Array(g.length + 1).fill(0);
      for (var j = 0; j < g.length; j++) { ng[j] ^= mul(g[j], 1); ng[j + 1] ^= mul(g[j], EXP[i]); }
      g = ng;
    }
    return g;
  }
  function rsRem(data, deg) {
    var g = rsPoly(deg), rem = new Uint8Array(deg);
    for (var i = 0; i < data.length; i++) {
      var f = data[i] ^ rem[0];
      rem.copyWithin(0, 1); rem[deg - 1] = 0;
      for (var j = 0; j < deg; j++) rem[j] ^= mul(g[j + 1], f);
    }
    return rem;
  }
  function utf8(str) {
    if (typeof TextEncoder !== 'undefined') return Array.from(new TextEncoder().encode(str));
    var out = []; for (var i = 0; i < str.length; i++) { var c = str.charCodeAt(i); if (c < 128) out.push(c); else if (c < 2048) { out.push(192 | c >> 6, 128 | c & 63); } else { out.push(224 | c >> 12, 128 | c >> 6 & 63, 128 | c & 63); } } return out;
  }
  function getBit(x, i) { return ((x >>> i) & 1) !== 0; }

  function fits(ecl, v, byteLen) {
    var tbl = RS[ecl][v]; var dataCw = 0; tbl[1].forEach(function (b) { dataCw += b[0] * b[1]; });
    var cciBits = v < 10 ? 8 : 16;
    return 4 + cciBits + byteLen * 8 <= dataCw * 8;
  }
  function choose(text, ecl) {
    var bytes = utf8(text), order = [ecl || 'M'];
    if (order[0] !== 'L') order.push('L');
    for (var oi = 0; oi < order.length; oi++) {
      var e = order[oi];
      for (var v = 1; v <= MAX_VER; v++) if (fits(e, v, bytes.length)) return { ver: v, ecl: e, bytes: bytes };
    }
    throw new Error('QR: text too long');
  }
  function encode(text, ecl) {
    ecl = ecl || 'M';
    var pick = choose(text, ecl), bytes = pick.bytes, ver = pick.ver; ecl = pick.ecl;
    var tbl = RS[ecl][ver];
    var ecPer = tbl[0], groups = tbl[1], dataCw = 0; groups.forEach(function (b) { dataCw += b[0] * b[1]; });
    // bit stream
    var bits = [];
    function pushBits(val, len) { for (var i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
    pushBits(4, 4);
    pushBits(bytes.length, ver < 10 ? 8 : 16);
    bytes.forEach(function (b) { pushBits(b, 8); });
    var cap = dataCw * 8;
    for (var t = 0; t < 4 && bits.length < cap; t++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    var cw = [];
    for (var i = 0; i < bits.length; i += 8) { var b = 0; for (var k = 0; k < 8; k++) b = (b << 1) | bits[i + k]; cw.push(b); }
    var pad = [0xEC, 0x11], pi = 0;
    while (cw.length < dataCw) cw.push(pad[pi++ % 2]);
    // split blocks
    var blocks = [], idx = 0;
    groups.forEach(function (g) {
      for (var c = 0; c < g[0]; c++) { var d = cw.slice(idx, idx + g[1]); idx += g[1]; blocks.push({ data: d, ecc: Array.from(rsRem(d, ecPer)) }); }
    });
    var out = [];
    var maxD = Math.max.apply(null, blocks.map(function (b) { return b.data.length; }));
    for (var j = 0; j < maxD; j++) blocks.forEach(function (b) { if (j < b.data.length) out.push(b.data[j]); });
    for (var e = 0; e < ecPer; e++) blocks.forEach(function (b) { out.push(b.ecc[e]); });

    var size = 17 + 4 * ver;
    var modules = [], fn = [];
    for (var y = 0; y < size; y++) { modules.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
    function setFn(x, y, dark) { if (x < 0 || y < 0 || x >= size || y >= size) return; modules[y][x] = !!dark; fn[y][x] = true; }
    // finders
    [[3, 3], [size - 4, 3], [3, size - 4]].forEach(function (c) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var dist = Math.max(Math.abs(dx), Math.abs(dy));
        setFn(c[0] + dx, c[1] + dy, dist !== 2 && dist !== 4);
      }
    });
    // timing
    for (var i2 = 0; i2 < size; i2++) { if (!fn[6][i2]) setFn(i2, 6, i2 % 2 === 0); if (!fn[i2][6]) setFn(6, i2, i2 % 2 === 0); }
    // alignment
    var ac = ALIGN[ver];
    for (var ai = 0; ai < ac.length; ai++) for (var aj = 0; aj < ac.length; aj++) {
      var ax = ac[ai], ay = ac[aj];
      if ((ax <= 8 && ay <= 8) || (ax >= size - 9 && ay <= 8) || (ax <= 8 && ay >= size - 9)) continue;
      for (var dy2 = -2; dy2 <= 2; dy2++) for (var dx2 = -2; dx2 <= 2; dx2++) setFn(ax + dx2, ay + dy2, Math.max(Math.abs(dx2), Math.abs(dy2)) !== 1);
    }
    // reserve format areas
    for (var f = 0; f < 9; f++) { if (f !== 6) { setFn(8, f, false); setFn(f, 8, false); } }
    for (var f2 = 0; f2 < 8; f2++) { setFn(size - 1 - f2, 8, false); setFn(8, size - 1 - f2, false); }
    setFn(8, size - 8, true);
    // version info
    if (ver >= 7) {
      var rem = ver;
      for (var r = 0; r < 12; r++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
      var vbits = (ver << 12) | rem;
      for (var vb = 0; vb < 18; vb++) {
        var bit = getBit(vbits, vb), a = size - 11 + vb % 3, b2 = Math.floor(vb / 3);
        setFn(a, b2, bit); setFn(b2, a, bit);
      }
    }
    // data zigzag
    var bi = 0, totalBits = out.length * 8;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) {
        for (var j2 = 0; j2 < 2; j2++) {
          var x = right - j2, upward = ((right + 1) & 2) === 0, yy = upward ? size - 1 - vert : vert;
          if (!fn[yy][x] && bi < totalBits) { modules[yy][x] = getBit(out[bi >>> 3], 7 - (bi & 7)); bi++; }
        }
      }
    }
    function maskAt(m, x, y) {
      switch (m) {
        case 0: return (x + y) % 2 === 0;
        case 1: return y % 2 === 0;
        case 2: return x % 3 === 0;
        case 3: return (x + y) % 3 === 0;
        case 4: return (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0;
        case 5: return (x * y) % 2 + (x * y) % 3 === 0;
        case 6: return ((x * y) % 2 + (x * y) % 3) % 2 === 0;
        default: return ((x + y) % 2 + (x * y) % 3) % 2 === 0;
      }
    }
    function penalty(md) {
      var p = 0, s = md.length, row, col, x3, y3, run, prev;
      for (var ry = 0; ry < s; ry++) { run = 1; prev = md[ry][0]; for (var cx = 1; cx < s; cx++) { if (md[ry][cx] === prev) run++; else { if (run >= 5) p += 3 + run - 5; run = 1; prev = md[ry][cx]; } } if (run >= 5) p += 3 + run - 5; }
      for (var cx2 = 0; cx2 < s; cx2++) { run = 1; prev = md[0][cx2]; for (var ry2 = 1; ry2 < s; ry2++) { if (md[ry2][cx2] === prev) run++; else { if (run >= 5) p += 3 + run - 5; run = 1; prev = md[ry2][cx2]; } } if (run >= 5) p += 3 + run - 5; }
      for (var y4 = 0; y4 < s - 1; y4++) for (var x4 = 0; x4 < s - 1; x4++) { var c = md[y4][x4]; if (c === md[y4][x4 + 1] && c === md[y4 + 1][x4] && c === md[y4 + 1][x4 + 1]) p += 3; }
      var pat1 = [true, false, true, true, true, false, true, false, false, false, false], pat2 = [false, false, false, false, true, false, true, true, true, false, true];
      function chk(arr, off) { var ok1 = true, ok2 = true; for (var k = 0; k < 11; k++) { if (arr[off + k] !== pat1[k]) ok1 = false; if (arr[off + k] !== pat2[k]) ok2 = false; } return ok1 || ok2; }
      for (var y5 = 0; y5 < s; y5++) { var rowArr = md[y5]; for (var x5 = 0; x5 <= s - 11; x5++) if (chk(rowArr, x5)) p += 40; }
      for (var x6 = 0; x6 < s; x6++) { var colArr = []; for (var y6 = 0; y6 < s; y6++) colArr.push(md[y6][x6]); for (var y7 = 0; y7 <= s - 11; y7++) if (chk(colArr, y7)) p += 40; }
      var dark = 0; for (var y8 = 0; y8 < s; y8++) for (var x8 = 0; x8 < s; x8++) if (md[y8][x8]) dark++;
      var pct = dark * 100 / (s * s); p += Math.floor(Math.abs(pct - 50) / 5) * 10;
      return p;
    }
    function applyMask(m) {
      var md = modules.map(function (r) { return r.slice(); });
      for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) if (!fn[y][x] && maskAt(m, x, y)) md[y][x] = !md[y][x];
      // format bits
      var data = (ECC_FMT[ecl] << 3) | m, rem2 = data;
      for (var i3 = 0; i3 < 10; i3++) rem2 = (rem2 << 1) ^ ((rem2 >>> 9) * 0x537);
      var fb = ((data << 10) | rem2) ^ 0x5412;
      for (var i4 = 0; i4 <= 5; i4++) md[i4][8] = getBit(fb, i4);
      md[7][8] = getBit(fb, 6); md[8][8] = getBit(fb, 7); md[8][7] = getBit(fb, 8);
      for (var i5 = 9; i5 < 15; i5++) md[8][14 - i5] = getBit(fb, i5);
      for (var i6 = 0; i6 < 8; i6++) md[8][size - 1 - i6] = getBit(fb, i6);
      for (var i7 = 8; i7 < 15; i7++) md[size - 15 + i7][8] = getBit(fb, i7);
      md[size - 8][8] = true;
      return md;
    }
    var best = null, bestP = 1e9;
    for (var m = 0; m < 8; m++) { var cand = applyMask(m); var pp = penalty(cand); if (pp < bestP) { bestP = pp; best = cand; } }
    return { size: size, modules: best, version: ver, ecl: ecl };
  }

  function svg(text, opts) {
    opts = opts || {};
    var q = opts.quiet == null ? 4 : opts.quiet;
    var res = encode(text, opts.ecl || 'M'), s = res.size, n = s + q * 2, d = '';
    for (var y = 0; y < s; y++) {
      var x = 0;
      while (x < s) {
        if (!res.modules[y][x]) { x++; continue; }
        var x0 = x; while (x < s && res.modules[y][x]) x++;
        d += 'M' + (x0 + q) + ' ' + (y + q) + 'h' + (x - x0) + 'v1h-' + (x - x0) + 'z';
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges" role="img" aria-label="QR">' +
      '<rect width="' + n + '" height="' + n + '" fill="' + (opts.light || '#ffffff') + '"/>' +
      '<path d="' + d + '" fill="' + (opts.dark || '#111827') + '"/></svg>';
  }
  global.QR = { encode: encode, svg: svg, maxVersion: MAX_VER, choose: choose };
})(typeof window !== 'undefined' ? window : globalThis);
