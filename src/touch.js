/* 직접 움직이는 문제판: 수직선에 점 찍기 · 칸 색칠하기 · 시곗바늘 돌리기 · 수 카드 놓기
   손가락으로 끌어도 되고, 단추로도 할 수 있다 */
(function (MW) {
  'use strict';
  var K = '#10142a', C = window.MWCheck;
  function pt(svg, e) { var m = svg.getScreenCTM(); if (!m) return null; var p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(m.inverse()); }
  function star(x, y, r) { var d = ''; for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .5 : r; d += (i ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(1) + ' ' + (y + Math.sin(a) * q).toFixed(1); } return d + 'z'; }
  function lab(s, x, y, z) { var m = /^(\d+)\/(\d+)$/.exec(s); return m ? '' : '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-size="' + (z || 21) + '" fill="' + K + '">' + s + '</text>'; }

  function Touch(box, p, done) {
    var self = this, t = p.touch; this.p = p; this.t = t; this.off = false; this.box = box; box.className = 'tc t-' + t.type;
    if (t.type === 'line') this.at = -1; if (t.type === 'color') this.on = []; if (t.type === 'clock') { this.h = 12; this.m = 0; } if (t.type === 'cards') this.sl = t.eq.split('□').slice(1).map(function () { return null; });
    var B = function (k, h, l) { return '<button data-b="' + k + '" aria-label="' + l + '">' + h + '</button>'; };
    box.innerHTML = '<div class="tv1"></div><div class="tb">' + (t.type === 'line' ? B('l', '◀', '왼쪽으로') + B('r', '▶', '오른쪽으로') : t.type === 'clock' ? B('h-', '시 −', '시 하나 앞으로') + B('h+', '시 +', '시 하나 뒤로') + B('m-', '분 −', '분 앞으로') + B('m+', '분 +', '분 뒤로') : B('x', '지움', '모두 지우기')) + '<button class="go" data-b="go">확인</button></div>'; this.v = box.firstChild; this.draw();
    var mode = null; this.v.addEventListener('pointerdown', function (e) { if (self.off) return; if (t.type === 'cards') { self.card(e); return; } mode = {}; try { self.v.setPointerCapture(e.pointerId); } catch (x) { } self.move(e, mode, 1); e.preventDefault(); });
    this.v.addEventListener('pointermove', function (e) { if (mode && !self.off) self.move(e, mode, 0); });['pointerup', 'pointercancel'].forEach(function (k) { self.v.addEventListener(k, function () { mode = null; }); });
    this.v.addEventListener('click', function (e) { if (e.detail === 0 && t.type === 'cards' && !self.off) self.card(e); });
    box.lastChild.addEventListener('click', function (e) { var b = e.target.closest('[data-b]'); if (!b || self.off) return; var k = b.dataset.b; if (k === 'go') { if (self.ready()) done(self.ok()); else { MW.snd.no(); } return; } MW.snd.tap(); self.step(k); });
  }
  Touch.prototype = {
    ready: function () { var t = this.t; return t.type === 'line' ? this.at >= 0 : t.type === 'color' ? this.on.some(Boolean) : t.type === 'cards' ? this.sl.every(function (x) { return x !== null; }) : true; },
    ok: function () { var t = this.t; if (t.type === 'line') return this.at === t.at; if (t.type === 'color') return this.on.filter(Boolean).length === t.k; if (t.type === 'clock') return this.h % 12 === t.h % 12 && this.m === t.m; return C.cardsOK(t, this.sl); },
    /* 정답 모양을 보여 준다 */
    show: function () { var t = this.t, i; this.off = true; if (t.type === 'line') this.at = t.at; if (t.type === 'color') { this.on = []; for (i = 0; i < t.k; i++) this.on[i] = 1; } if (t.type === 'clock') { this.h = t.h; this.m = t.m; } if (t.type === 'cards') { var n = t.sol.split(' = ')[0].match(/\d+/g).map(Number); this.sl = this.sl.map(function (_, i) { return t.cards.indexOf(n[i]); }); } this.good = 1; this.draw(); },
    step: function (k) {
      var t = this.t; if (k === 'l') this.at = this.at < 0 ? t.n : Math.max(0, this.at - 1); if (k === 'r') this.at = this.at < 0 ? 0 : Math.min(t.n, this.at + 1); if (k === 'x') { this.on = []; this.sl = this.sl && this.sl.map(function () { return null; }); }
      if (k === 'h+') this.h = this.h % 12 + 1; if (k === 'h-') this.h = (this.h + 10) % 12 + 1; if (k === 'm+') { this.m += t.st; if (this.m >= 60) { this.m -= 60; this.h = this.h % 12 + 1; } } if (k === 'm-') { this.m -= t.st; if (this.m < 0) { this.m += 60; this.h = (this.h + 10) % 12 + 1; } } this.draw();
    },
    move: function (e, M, first) {
      var t = this.t, svg = this.v.querySelector('svg'), q = svg && pt(svg, e); if (!q) return; var o = this.key();
      if (t.type === 'line') this.at = Math.max(0, Math.min(t.n, Math.round((q.x - 30) / 340 * t.n)));
      else if (t.type === 'color') { var c = -1, self = this; this.cells.forEach(function (f, i) { if (c < 0 && f(q.x, q.y)) c = i; }); if (c < 0) return; if (first) M.v = this.on[c] ? 0 : 1; if (M.v !== undefined) self.on[c] = M.v; }
      else { var x = q.x - 100, y = q.y - 100, r = Math.hypot(x, y), a = (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360; if (first) { if (r < 12) return; M.w = r < 50 ? 'h' : 'm'; } if (M.w === 'h') { this.h = (Math.round(a / 30 - this.m / 60) + 12) % 12 || 12; } else if (M.w === 'm') { var m = Math.round(a / 6 / t.st) * t.st % 60, d = m - this.m; if (!first && t.st < 30 && d < -30) this.h = this.h % 12 + 1; if (!first && t.st < 30 && d > 30) this.h = (this.h + 10) % 12 + 1; this.m = m; } }
      if (o !== this.key()) { MW.snd.tap(); this.draw(); }
    },
    key: function () { return [this.at, this.h, this.m, (this.on || []).map(function (x) { return x ? 1 : 0; }).join('')].join(); },
    card: function (e) { var b = e.target.closest('[data-i],[data-j]'), self = this; if (!b) return; MW.snd.tap(); if (b.dataset.j !== undefined) this.sl[+b.dataset.j] = null; else { var i = +b.dataset.i, u = this.sl.indexOf(i); if (u >= 0) this.sl[u] = null; else { var f = this.sl.indexOf(null); if (f < 0) return; self.sl[f] = i; } } this.draw(); },
    draw: function () {
      var t = this.t, h = '', i, self = this, F = this.good ? '#4bd65c' : '#ffc21f';
      if (t.type === 'line') {
        var X = function (i) { return 30 + 340 * i / t.n; }; h = '<path d="M14 62H386" stroke="' + K + '" stroke-width="4" stroke-linecap="round"/>'; for (i = 0; i <= t.n; i++) { var e = i === 0 || i === t.n; h += '<path d="M' + X(i) + ' ' + (e ? 46 : 52) + 'V' + (e ? 78 : 72) + '" stroke="' + K + '" stroke-width="' + (e ? 4 : 3) + '" stroke-linecap="round"/>'; } h += lab(t.lab[0], X(0), 102) + lab(t.lab[1], X(t.n) - (t.lab[1].length > 4 ? 12 : 0), 102);
        if (this.at >= 0) h += '<path d="M' + X(this.at) + ' 60l-13-19a16 16 0 1126 0z" fill="' + F + '" stroke="' + K + '" stroke-width="3" stroke-linejoin="round"/><circle cx="' + X(this.at) + '" cy="30" r="5" fill="#fff" stroke="' + K + '" stroke-width="2"/>'; h = '<svg viewBox="0 8 400 102">' + h + '</svg>';
      } else if (t.type === 'color') {
        var n = t.n, c = t.sh === 'bar' ? n : t.c || 5, W, H; this.cells = []; if (t.sh === 'pie') { W = H = 200; for (i = 0; i < n; i++) (function (i) { var a = i / n * 6.28318 - 1.5708, b = (i + 1) / n * 6.28318 - 1.5708, z = n < 2 ? 0 : (b - a > 3.1416 ? 1 : 0); h += '<path d="M100 100L' + (100 + 92 * Math.cos(a)).toFixed(2) + ' ' + (100 + 92 * Math.sin(a)).toFixed(2) + 'A92 92 0 ' + z + ' 1 ' + (100 + 92 * Math.cos(b)).toFixed(2) + ' ' + (100 + 92 * Math.sin(b)).toFixed(2) + 'z" fill="' + (self.on[i] ? F : '#fff') + '" stroke="' + K + '" stroke-width="3" stroke-linejoin="round"/>'; self.cells.push(function (x, y) { x -= 100; y -= 100; if (x * x + y * y > 9400) return false; var g = (Math.atan2(y, x) + 1.5708 + 6.28318) % 6.28318; return Math.floor(g / 6.28318 * n) === i; }); })(i); }
        else { var w = t.sh === 'bar' ? 400 / n : 44, z = t.sh === 'bar' ? 70 : 44, r = Math.ceil(n / c); W = w * c + 6; H = z * r + 6; for (i = 0; i < n; i++) (function (i) { var x = 3 + i % c * w, y = 3 + Math.floor(i / c) * z; h += t.sh === 'star' ? '<path d="' + star(x + w / 2, y + z / 2 + 1, 20) + '" fill="' + (self.on[i] ? F : '#fff') + '" stroke="' + K + '" stroke-width="2.6" stroke-linejoin="round"/>' : '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + z + '" fill="' + (self.on[i] ? F : '#fff') + '" stroke="' + K + '" stroke-width="3"/>'; self.cells.push(function (a, b) { return a >= x && a < x + w && b >= y && b < y + z; }); })(i); }
        h = '<svg viewBox="0 0 ' + W + ' ' + H + '">' + h + '</svg>';
      } else if (t.type === 'clock') {
        h = '<circle cx="100" cy="100" r="94" fill="#fff" stroke="' + K + '" stroke-width="6"/>'; for (i = 0; i < 60; i++) { var a1 = i * Math.PI / 30, r1 = i % 5 ? 86 : 82; h += '<path d="M' + (100 + r1 * Math.sin(a1)).toFixed(1) + ' ' + (100 - r1 * Math.cos(a1)).toFixed(1) + 'L' + (100 + 90 * Math.sin(a1)).toFixed(1) + ' ' + (100 - 90 * Math.cos(a1)).toFixed(1) + '" stroke="' + K + '" stroke-width="' + (i % 5 ? 1 : 2.6) + '"/>'; } for (i = 1; i < 13; i++) h += lab(String(i), (100 + 69 * Math.sin(i * Math.PI / 6)).toFixed(1), (107 - 69 * Math.cos(i * Math.PI / 6)).toFixed(1), 20);
        var hand = function (deg, len, wd, col) { return '<g transform="rotate(' + deg + ' 100 100)"><path d="M100 108V' + (100 - len) + '" stroke="' + K + '" stroke-width="' + (wd + 4) + '" stroke-linecap="round"/><path d="M100 108V' + (100 - len) + '" stroke="' + col + '" stroke-width="' + wd + '" stroke-linecap="round"/></g>'; }; h += hand(this.h % 12 * 30 + this.m / 2, 42, 7, this.good ? '#4bd65c' : '#f5403a') + hand(this.m * 6, 74, 4, this.good ? '#4bd65c' : '#2f86ff') + '<circle cx="100" cy="100" r="6" fill="' + K + '"/>'; h = '<svg viewBox="0 0 200 200">' + h + '</svg>';
      } else {
        var j = 0; h = '<div class="eq">' + t.eq.split(/(□| )/).filter(function (x) { return x && x !== ' '; }).map(function (x) { if (x !== '□') return '<i>' + x + '</i>'; var v = self.sl[j], s = '<button data-j="' + j + '" class="slot ' + (v === null ? '' : 'f') + (self.good ? ' g' : '') + '" aria-label="' + (j + 1) + '번째 칸">' + (v === null ? '' : t.cards[v]) + '</button>'; j++; return s; }).join('') + '</div><div class="deck">' + t.cards.map(function (x, i) { return '<button data-i="' + i + '" class="' + (self.sl.indexOf(i) >= 0 ? 'use' : '') + '">' + x + '</button>'; }).join('') + '</div>';
      }
      this.v.innerHTML = h;
    }
  };
  MW.Touch = Touch;
})(window.MW);
