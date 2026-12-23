/* 수학전쟁 — 3D 전장 화면: 카메라, 움직임, 효과, 작은 지도 */
(function (MW) {
  'use strict';
  var L = window.MWLanes, U = MW.UNITS, TEAM = [[.2, .5, .98], [.96, .25, .23]], LINE = [[.03, .13, .52], [.56, .04, .08]], FOG = { fantasy: [.62, .85, .93], snow: [.8, .9, .98] }, TT = MW.TT, KS = L.K;
  var CELL = {}; ['shadow', 'ring', 'glow', 'bubble', 'star', 'spark', 'puff', 'snow', 'acorn', 'carrot', 'fire', 'orb', 'arrow', 'heart', 'ice', 'conf'].forEach(function (k, i) { var x = i % 4, y = i / 4 | 0, e = .004; CELL[k] = [x / 4 + e, y / 4 + e, (x + 1) / 4 - e, (y + 1) / 4 - e]; });
  function atlas() {
    var c = document.createElement('canvas'), S = 128, g = c.getContext('2d'); c.width = c.height = 512;
    function at(i, f) { g.save(); g.translate((i % 4) * S + S / 2, (i / 4 | 0) * S + S / 2); f(); g.restore(); }
    function rad(a, b, r0, r) { var q = g.createRadialGradient(0, 0, r0 || 0, 0, 0, r || 60); q.addColorStop(0, a); q.addColorStop(1, b); return q; }
    function circ(r, f, st, w) { g.beginPath(); g.arc(0, 0, r, 0, 7); if (f) { g.fillStyle = f; g.fill(); } if (st) { g.strokeStyle = st; g.lineWidth = w; g.stroke(); } }
    function star(R, r, n, f) { g.beginPath(); for (var i = 0; i < n * 2; i++) { var q = i % 2 ? r : R, a = i * Math.PI / n; g.lineTo(Math.sin(a) * q, -Math.cos(a) * q); } g.closePath(); g.fillStyle = f; g.fill(); }
    at(0, function () { circ(60, rad('rgba(0,0,0,.62)', 'rgba(0,0,0,0)', 12, 60)); }); at(1, function () { circ(50, rad('rgba(255,255,255,.12)', 'rgba(255,255,255,.4)', 20, 50), '#fff', 9); }); at(2, function () { circ(60, rad('#fff', 'rgba(255,255,255,0)')); });
    at(3, function () { circ(50, rad('rgba(190,235,255,.25)', 'rgba(120,200,255,.75)', 15, 50), '#fff', 6); g.beginPath(); g.ellipse(-18, -20, 13, 8, -.7, 0, 7); g.fillStyle = '#fff'; g.fill(); });
    at(4, function () { g.lineJoin = 'round'; star(56, 25, 5, '#ffd028'); g.strokeStyle = '#b26a00'; g.lineWidth = 6; g.stroke(); }); at(5, function () { star(60, 14, 4, '#fff'); }); at(6, function () { circ(56, rad('#fff', 'rgba(255,255,255,.0)', 20, 56)); circ(40, 'rgba(255,255,255,.9)'); });
    at(7, function () { circ(46, rad('#fff', '#bfe2fa', 5, 50), '#86bfe8', 5); }); at(8, function () { g.beginPath(); g.ellipse(0, 12, 30, 38, 0, 0, 7); g.fillStyle = '#c07a35'; g.fill(); g.beginPath(); g.ellipse(0, -14, 38, 22, 0, 0, 7); g.fillStyle = '#6d3d1f'; g.fill(); g.fillRect(-5, -50, 10, 22); });
    at(9, function () { g.beginPath(); g.moveTo(54, 0); g.quadraticCurveTo(10, -34, -34, -24); g.lineTo(-34, 24); g.quadraticCurveTo(10, 34, 54, 0); g.fillStyle = '#ff8424'; g.fill(); g.strokeStyle = '#b84e0a'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#46b53c'; [-16, 0, 16].forEach(function (y) { g.beginPath(); g.ellipse(-46, y * .8, 14, 7, y / 40, 0, 7); g.fill(); }); });
    at(10, function () { circ(56, rad('#fff6b0', 'rgba(255,90,0,0)', 6, 56)); circ(30, rad('#fffbe0', 'rgba(255,170,30,.9)', 2, 30)); }); at(11, function () { circ(54, rad('#fff', 'rgba(255,255,255,0)', 14, 54)); circ(24, '#fff'); }); at(12, function () { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(50, 0); g.lineTo(0, -50); g.lineTo(0, -20); g.lineTo(-44, -20); g.lineTo(-44, 20); g.lineTo(0, 20); g.lineTo(0, 50); g.fill(); });
    at(13, function () { g.fillStyle = '#ff5d8a'; g.beginPath(); g.moveTo(0, 46); g.bezierCurveTo(-80, -10, -34, -66, 0, -26); g.bezierCurveTo(34, -66, 80, -10, 0, 46); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 6; g.stroke(); }); at(14, function () { g.strokeStyle = '#dff4ff'; g.lineWidth = 9; g.lineCap = 'round'; for (var i = 0; i < 3; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, -48); g.lineTo(0, 48); g.stroke(); } }); at(15, function () { g.fillStyle = '#fff'; g.fillRect(-34, -20, 68, 40); });
    return c;
  }
  function col(r, g, b, a) { return MWGL.rgba(r, g, b, a); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  var MM = [38.5, -20.5, 18.5];   /* 미니맵 범위: 가로 ±, 세로 위·아래 */
  var PROJ = { cat: 'bubble', squirrel: 'acorn', penguin: 'snow', bunny: 'carrot' };

  function View(box, assets, o) {
    this.o = o = Object.assign({ mode: 'tv', side: 0, theme: 'fantasy' }, o); this.A = assets; this.cv = document.createElement('canvas'); this.ov = document.createElement('canvas'); this.cv.className = 'gl'; this.ov.className = 'ov'; box.innerHTML = ''; box.appendChild(this.cv); box.appendChild(this.ov); this.box = box; this.g = this.ov.getContext('2d');
    this.R = MWGL.create(this.cv, assets.models, assets.faces, { keep: !!o.keep }); this.flat = !this.R; if (this.flat) this.cv.remove(); else this.R.loadWorld(assets.world, assets.ground[o.theme] || assets.ground.fantasy, assets.ground[o.theme] ? o.theme : 'fantasy'); this.atl = atlas(); var self = this; if (this.R) this.at = this.R.texture(this.atl, true); if (this.R) this.R.onrestore = function () { self.at = self.R.texture(self.atl, true); };
    this.u = {}; this.P = []; this.S = []; this.T = []; this.walls = [[[100, 100], [100, 100], [100, 100]], [[100, 100], [100, 100], [100, 100]]]; this.c = [1, 1]; this.wf = {}; this.sh = null; this.t = 0; this.lane = 1; this.whole = o.mode !== 'student'; this.pan = null; this.cam = null; this.shake = 0; this.q = 1; this.ft = []; this.lineOn = true; this.ins = o.ins || [0, 0, 0, 0]; this.ulN = null; this.frames = 0;
    this.pointer(); this.last = performance.now(); var loop = function (n) { if (self.dead) return; self.raf = requestAnimationFrame(loop); var dt = Math.max(0, Math.min(.1, (n - self.last) / 1000)); self.last = n; self.frame(dt); }; this.raf = requestAnimationFrame(loop);
  }
  View.prototype = {
    close: function () { this.dead = true; cancelAnimationFrame(this.raf); if (this.flat) return; var x = this.R.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
    /* 화면을 누르면 그 길을 고르고, 옆으로 끌면 둘러본다 */
    pointer: function () {
      var self = this, d = null; this.ov.addEventListener('pointerdown', function (e) { if (self.flat) { if (self.o.onLane) { var b = self.ov.getBoundingClientRect(), z = MM[1] + (e.clientY - b.top) / b.height * (MM[2] - MM[1]); self.o.onLane(z < -7 ? 0 : z > 7 ? 2 : 1); } return; } d = { x: e.clientX, y: e.clientY, p: self.cx || 0, z: self.cz || 0, m: 0 }; try { self.ov.setPointerCapture(e.pointerId); } catch (x) { } });
      this.ov.addEventListener('pointermove', function (e) { if (!d) return; var dx = e.clientX - d.x, dy = e.clientY - d.y; if (Math.hypot(dx, dy) > 10) d.m = 1; if (d.m && !self.whole) self.look(d.p - dx / (self.k || 30), d.z - dy / (self.k || 30) * 1.35); });
      this.ov.addEventListener('pointerup', function (e) { if (d && !d.m && self.o.onLane) { var r = self.ov.getBoundingClientRect(), y = e.clientY - r.top, b = 0, bd = 1e9; for (var l = 0; l < 3; l++) { var p = self.R.project(self.cx || 0, 0, L.Z[l]); if (Math.abs(p.y - y) < bd) { bd = Math.abs(p.y - y); b = l; } } self.o.onLane(b); } d = null; }); this.ov.addEventListener('pointercancel', function () { d = null; });
    },
    setLane: function (l) { this.lane = l; this.pan = null; },
    /* 카메라를 (x,z)로 옮긴다. 6초 동안 손대지 않으면 고른 길로 돌아온다 */
    look: function (x, z) { this.pan = [clamp(x, -30, 30), clamp(z, -16.5, 15.5)]; this.panT = this.t; },
    /* 미니맵: 누르거나 끌면 그 자리로 이동 (롤처럼) */
    setMini: function (c) { var self = this, on = 0; this.mini = c; c.style.touchAction = 'none'; function go(e) { var r = c.getBoundingClientRect(); if (self.whole && self.o.onZoom) self.o.onZoom(); self.look(((e.clientX - r.left) / r.width - .5) * MM[0] * 2, MM[1] + (e.clientY - r.top) / r.height * (MM[2] - MM[1])); }
      c.addEventListener('pointerdown', function (e) { on = 1; try { c.setPointerCapture(e.pointerId); } catch (x) { } go(e); e.preventDefault(); }); c.addEventListener('pointermove', function (e) { if (on) go(e); }); ['pointerup', 'pointercancel'].forEach(function (k) { c.addEventListener(k, function () { on = 0; }); }); },
    setWhole: function (w) { this.whole = w; this.pan = null; },
    pos: function (l, x, i, o) { var q = L.at(l, x, o), n = Math.hypot(q.dx, q.dz) || 1, r = ((Math.abs(i) * 7) % 5 - 2) * .62, k = ((Math.abs(i) * 13) % 7 - 3) * .2; q.x += -q.dz / n * r * -1 + q.dx / n * k; q.z += q.dx / n * r * -1 + q.dz / n * k; q.y = L.bridge(q.x); return q; },
    /* 새 상태 받기. v={u,walls,c:[0~1,0~1],sh,ul} */
    apply: function (v) {
      var self = this, seen = {}, first = this.fresh === undefined; this.fresh = 1;
      v.u.forEach(function (n) {
        seen[n.i] = 1; var a = self.u[n.i];
        if (!a) { a = self.u[n.i] = { i: n.i, t: n.t, s: n.s, l: n.l, x: n.x, vx: 0, h: n.h, a: n.a, age: first ? 9 : 0, atk: -1, fl: 0, hit: 0, w: 0, pose: new Float32Array(84), ph: (n.i * 1.7) % 6, k: n.k, ks: 1 }; if (!first) { self.gone(n.s, n.t, n.l); self.puff(self.pos(n.l, n.x, n.i), 6); } }
        if (n.h < a.h - .004) { a.fl = 1; a.hit = 1; } if (n.a !== a.a) { a.a = n.a; a.atk = 0; a.shot = 0; } if (n.k > a.k + .05) { self.text(a, '합체!', '#ffe14a'); self.burst(a, 'star', 7); }
        a.tx = n.x; a.tt = self.t; a.h = n.h; a.m = n.m; a.g = n.g; a.n = n.n; a.k = n.k; a.sl = n.sl; if (Math.abs(a.x - n.x) > .16) a.x = n.x;
      });
      Object.keys(this.u).forEach(function (i) { if (!seen[i]) { var a = self.u[i]; self.puff(self.pos(a.l, a.x, a.i), 9); self.S.push({ k: 'star', x: a.px || 0, y: (a.py || 0) + 1.4, z: a.pz || 0, vx: 0, vy: 2.4, vz: 0, s: .4, l: .7, t: 0, c: [1, 1, 1] }); delete self.u[i]; } });
      if (v.walls) { for (var s = 0; s < 2; s++) for (var l = 0; l < 3; l++) for (var k = 0; k < 2; k++) { var o = this.walls[s][l][k], w = v.walls[s][l][k], id = s + '' + l + k; if (w < o) { this.wf[id] = 1; if (w <= 0 && !first) this.fall(s, l, k); } } this.walls = v.walls; }
      if (v.c) { for (s = 0; s < 2; s++) if (v.c[s] < this.c[s] - .0005) this.wf['c' + s] = 1; this.c = v.c; }
      if (v.sh) { if (this.sh) for (s = 0; s < 2; s++) for (l = 0; l < 3; l++) for (k = 0; k < 2; k++) if (v.sh[s][l][k] !== this.sh[s][l][k]) this.towerShot(s, l, k); this.sh = JSON.parse(JSON.stringify(v.sh)); }
      if (v.ul) { if (this.ulN !== null && v.ul[0] !== this.ulN) this.meteor(v.ul[1]); this.ulN = v.ul[0]; }
    },
    /* 누르자마자 먼저 보여 주는 임시 캐릭터 */
    ghost: function (s, t, l) { var i = -(this.gid = (this.gid || 0) + 1); this.u[i] = { i: i, t: t, s: s, l: l, x: s ? .97 : .03, tx: s ? .97 : .03, h: 1, a: 0, age: 0, atk: -1, fl: 0, hit: 0, w: 0, pose: new Float32Array(84), ph: 0, k: 1, ks: 1, m: 0, g: 0, n: '', gh: 1 }; this.gl = (this.gl || []).concat([[i, this.t]]); this.puff(this.pos(l, s ? .97 : .03, i), 6); },
    gone: function (s, t, l) { var self = this; (this.gl || []).some(function (g, j) { var a = self.u[g[0]]; if (a && a.s === s && a.t === t && a.l === l) { delete self.u[g[0]]; self.gl.splice(j, 1); return true; } }); },
    add: function (o) { if (this.S.length < 420) this.S.push(o); },
    puff: function (p, n) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.28, v = 1 + Math.random() * 1.6; this.add({ k: 'puff', x: p.x, y: p.y + .2, z: p.z, vx: Math.cos(a) * v, vy: .6 + Math.random() * .8, vz: Math.sin(a) * v, s: .34 + Math.random() * .22, l: .5, t: 0, c: [1, .98, .92], g: 1.5 }); } },
    burst: function (a, k, n) { for (var i = 0; i < n; i++) { var q = Math.random() * 6.28, v = 1.2 + Math.random() * 2; this.add({ k: k, x: a.px || 0, y: (a.py || 0) + .9, z: a.pz || 0, vx: Math.cos(q) * v, vy: 2 + Math.random() * 2, vz: Math.sin(q) * v, s: .22, l: .7, t: 0, c: [1, 1, 1], g: -7 }); } },
    text: function (a, t, c, big) { this.T.push({ x: a.px || a.x || 0, y: (a.py || 0) + 2.2, z: a.pz || a.z || 0, t: 0, s: t, c: c, b: big ? 1.6 : 1 }); if (this.T.length > 14) this.T.shift(); },
    fall: function (s, l, k) { var p = L.tower(s, l, k), i; this.shake = Math.max(this.shake, .7); for (i = 0; i < 26; i++) { var a = Math.random() * 6.28, v = 1.5 + Math.random() * 3; this.add({ k: 'puff', x: p[0], y: Math.random() * 2.6, z: p[1], vx: Math.cos(a) * v, vy: 1 + Math.random() * 3, vz: Math.sin(a) * v, s: .5 + Math.random() * .5, l: .9, t: 0, c: i % 3 ? [.93, .88, .78] : TEAM[s], g: -5 }); } this.text({ px: p[0], py: 1, pz: p[1] }, '와르르!', '#fff', 1); if (this.o.onFall) this.o.onFall(s); },
    towerShot: function (s, l, k) { var t = TT[s][k], b = null, bd = .15, self = this; Object.keys(this.u).forEach(function (i) { var a = self.u[i]; if (a.s === s || a.l !== l) return; var d = Math.abs(a.x - t); if (d < bd) { bd = d; b = a; } }); if (!b) return; var p = L.tower(s, l, k); this.P.push({ k: 'orb', c: s ? [1, .55, .4] : [.5, .85, 1], x: p[0], y: 4.1, z: p[1] + .4, to: b, t: 0, d: .26, s: .34 }); },
    meteor: function (s) { var self = this; this.shake = 1.1; for (var i = 0; i < 16; i++) (function (i) { var l = i % 3, q = L.at(l, .12 + Math.random() * .76); self.P.push({ k: 'star', c: [1, 1, 1], x: q.x - 9, y: 13, z: q.z - 3, tp: [q.x, q.y + .2, q.z], t: -i * .05, d: .5, s: .8, trail: 1, boom: 1 }); })(i); if (this.o.onUlt) this.o.onUlt(s); },
    celebrate: function (s) { this.win = s; this.wt = 0; this.pan = null; }, calm: function () { this.win = null; },
    size: function () { var w = this.box.clientWidth, h = this.box.clientHeight, max = this.o.mode === 'tv' ? 1.5 : 1.75, d = Math.min(max, window.devicePixelRatio || 1) * this.q, W = Math.max(2, Math.round(w * d)), H = Math.max(2, Math.round(h * d)); if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; this.cam = null; } var od = Math.min(2, window.devicePixelRatio || 1); if (this.ov.width !== Math.round(w * od) || this.ov.height !== Math.round(h * od)) { this.ov.width = Math.round(w * od); this.ov.height = Math.round(h * od); } this.w = w; this.h = h; this.od = od; },
    /* 느린 기기에서는 그림 선명도를 스스로 낮춰 움직임을 지킨다 */
    adapt: function (dt) { this.ft.push(dt); if (this.ft.length < 45) return; var s = this.ft.slice().sort(function (a, b) { return a - b; })[22]; this.ft = []; this.fps = Math.round(1 / s); if (s > .03 && this.q > .45) this.q = Math.max(.45, this.q * .8); else if (s > .045) this.lineOn = false; else if (s < .0185 && this.q < 1 && !this.up) { this.q = Math.min(1, this.q * 1.12); this.up = this.q >= 1; } },
    camera: function (dt) {
      var w = this.w, h = this.h, I = this.ins, R = this.R, self = this, asp = (w - I[1] - I[3]) / Math.max(1, h - I[0] - I[2]), key = w + 'x' + h + this.whole + I.join();
      if (key !== this.ck) { this.ck = key; if (this.whole) this.fit = R.fit(w, h, I, asp < 1.25 ? 62 : 50, [[-36.5, 6, -1.2], [36.5, 6, -1.2], [-38, 0, 5], [38, 0, 5], [-23, 5, -17.8], [23, 5, -17.8], [-28, 0, 17.4], [28, 0, 17.4]]); else { var hw = clamp(asp * 10.5, 12, 21); this.hw = hw; this.hv = hw / asp; this.fit = R.fit(w, h, I, 47, [[-hw, 0, 0], [hw, 0, 0], [0, 2.4, -hw / asp * .68], [0, 0, hw / asp * .62]]); } }
      var tx = 0, tz = 0, f = this.fit; if (!this.whole) {
        tz = L.Z[this.lane] - 1.1; if (this.pan && this.t - this.panT < 6) { tx = this.pan[0]; tz = this.pan[1]; } else { this.pan = null; var me = this.o.side, best = null, near = null; Object.keys(this.u).forEach(function (i) { var a = self.u[i]; if (a.l !== self.lane) return; var x = me ? 1 - a.x : a.x; if (a.s === me) { if (best === null || x > best) best = x; } else if (near === null || x < near) near = x; }); var v = best === null ? near === null ? .17 : Math.min(near, .5) * .7 : near === null ? best + .04 : near > best && near - best > .3 ? best + .05 : (best + near) / 2; var q = L.at(this.lane, me ? 1 - v : v); tx = clamp(q.x, -37 + this.hw * .9, 37 - this.hw * .9); if (this.lane !== 1) tz = clamp(q.z - 1.1, -15.6, 13.4); }
      }
      if (this.win !== undefined && this.win !== null) { this.wt += dt; }
      if (!this.cam || this.camW !== this.whole) { this.cam = { p: f.p, d: f.d, f: f.f, ox: f.ox, oy: f.oy }; this.camW = this.whole; if (this.cx === undefined) { this.cx = tx; this.cz = tz; } }
      var c = this.cam, e = 1 - Math.exp(-dt * 3.2); c.p = lerp(c.p, f.p, e); c.d = lerp(c.d, f.d, e); c.ox = lerp(c.ox, f.ox, e); c.oy = lerp(c.oy, f.oy, e); var e2 = this.pan ? 1 - Math.exp(-dt * 14) : e; this.cx = lerp(this.cx, tx, e2); this.cz = lerp(this.cz, tz, e2); c.tx = this.cx; c.tz = this.cz; c.sees = this.whole ? null : [this.cx - this.hw * 1.75 - 2, this.cx + this.hw * 1.75 + 2]; this.shake = Math.max(0, this.shake - dt * 1.4); var sk = this.shake * .012; R.camera(c, w, h, Math.sin(this.t * 61) * sk, Math.cos(this.t * 53) * sk); this.k = R.project(this.cx, 0, this.cz).k;
    },
    frame: function (dt) {
      if (this.o.tick) this.o.tick(dt); if (this.flat) { this.flatFrame(dt); return; } if (!this.box.clientWidth || this.R.dead()) return; this.frames++; this.t += dt; this.adapt(dt); this.size(); this.camera(dt); var R = this.R, t = this.t, self = this, us = [], i, a, s, l, k, fog = FOG[this.o.theme] || FOG.fantasy, P;
      for (i in this.u) us.push(this.u[i]); if (this.gl) this.gl = this.gl.filter(function (g) { if (t - g[1] > 3.5) { delete self.u[g[0]]; return false; } return true; });
      var F = Math.min(1, dt * 9);
      us.forEach(function (a) {
        a.age += dt; a.fl = Math.max(0, a.fl - dt * 6); a.hit = Math.max(0, a.hit - dt * 5); a.ks = lerp(a.ks, 1 + Math.min(.55, Math.log(Math.max(1, a.k)) * .22), F); var d = a.tx - a.x, sp = U[a.t].sp; if (a.gh) d = 0; else a.x += d * Math.min(1, dt * 5); if (a.m === 0 && !a.gh && t - a.tt < 1.2) { a.x += (a.s ? -1 : 1) * sp * (a.sl ? .5 : 1) * dt * .75; }
        a.w = lerp(a.w, a.m === 0 && !a.gh ? 1 : 0, F); if (a.atk >= 0) { a.atk += dt / Math.min(.62, U[a.t].cd * .85); if (!a.shot && a.atk > .42) { a.shot = 1; self.strike(a); } if (a.atk >= 1) a.atk = -1; }
        P = self.pos(a.l, a.x, a.i, a.q = a.q || {}); a.px = P.x; a.py = P.y; a.pz = P.z; var dr = a.s ? -1 : 1, ang = clamp(Math.atan2(P.dx * dr, P.dz * dr) * .62, -.98, .98); a.yaw = a.yaw === undefined ? ang : lerp(a.yaw, ang, F); a.happy = self.win === a.s ? 1 : 0; MWGL.pose(a.t === 'boss' ? 'bear' : a.t, { t: t + a.ph, walk: a.happy ? 0 : a.w, atk: a.atk, happy: a.happy, hit: a.hit * .6, rate: 7 + sp * 90 }, a.pose);
      });
      R.clear(fog); R.worldStart(t, fog); R.prop('ground', 0, 0, 0, 1); R.prop('props', 0, 0, 0, 1);
      for (s = 0; s < 2; s++) {
        P = L.castle(s); var f = this.wf['c' + s] || 0, dn = this.c[s] <= 0, se = this.cam.sees; if (!se || P[0] > se[0] - 5 && P[0] < se[1] + 5) R.prop('castle', P[0] + Math.sin(t * 70) * f * .05, 0, P[1], KS.castle, dn ? (s ? -.12 : .12) : 0, f * .3, dn ? [.35, .35, .4] : TEAM[s], dn ? .55 : 1); this.wf['c' + s] = Math.max(0, f - dt * 5);
        for (l = 0; l < 3; l++) for (k = 0; k < 2; k++) { P = L.tower(s, l, k); var id = s + '' + l + k; f = this.wf[id] || 0; this.wf[id] = Math.max(0, f - dt * 5); R.prop(this.walls[s][l][k] > 0 ? 'tower' : 'rubble', P[0] + Math.sin(t * 80 + l) * f * .05, 0, P[1], KS.tower, 0, f * .35, TEAM[s], 1); }
      }
      R.water(t, this.o.theme === 'snow'); R.unitsEnd();
      /* 바닥 표시 */
      R.quads(this.at, {}); if (this.o.mode === 'student') { var ds = this.o.side ? -1 : 1; for (i = 0; i < 34; i++) { var x = (i + (t * .9) % 1) / 34 * .94 + .03; P = L.at(this.lane, this.o.side ? 1 - x : x); var al = .55 * Math.min(1, Math.min(x - .02, .98 - x) * 14); this.arrow(P, ds, .42, col(1, .93, .35, al)); } }
      us.forEach(function (a) { var z = (a.t === 'boss' ? 2 : 1) * a.ks * KS.unit; R.floor(a.px, a.py + .05, a.pz, .72 * z, .56 * z, CELL.shadow, col(1, 1, 1, .8)); R.floor(a.px, a.py + .06, a.pz, .62 * z, .54 * z, CELL.ring, a.s ? col(1, .3, .26, .85) : col(.25, .6, 1, .85)); }); R.flush(); R.done();
      R.unitsStart(); us.forEach(function (a) {
        if (se && (a.px < se[0] || a.px > se[1])) return; var g = Math.min(1, a.age / .32), pop = a.age < .45 ? 1 + Math.sin(g * Math.PI) * .22 : 1, bs = a.t === 'boss', k = (bs ? 2.05 : 1) * KS.unit * a.ks * (a.age < .2 ? .4 + a.age * 3 : 1);
        R.unit(bs ? 'bear' : a.t, { x: a.px, y: a.py + (a.age < .3 ? (1 - g) * 1.6 : 0), z: a.pz, s: k, sq: pop, yaw: a.happy ? Math.sin(t * 2 + a.ph) * .3 : a.yaw, mx: (a.s === 1) !== (a.t === 'kid') ? -1 : 1, lod: a.k > 90 ? 0 : 1, pose: a.pose, flash: Math.max(a.fl * .55, bs ? .28 : 0), fc: bs && a.fl < .4 ? [.35, .02, .1] : null, line: self.lineOn ? LINE[a.s] : null, lw: Math.max(1, self.cv.height / 700) });
      }); R.unitsEnd();
      /* 날아가는 것과 반짝이 */
      R.quads(this.at, {}); this.P = this.P.filter(function (p) {
        p.t += dt; if (p.t < 0) return true; var q = Math.min(1, p.t / p.d), to = p.tp || (p.to && p.to.px !== undefined ? [p.to.px, p.to.py + .9, p.to.pz] : [p.x, p.y, p.z]), X = lerp(p.x, to[0], q), Y = lerp(p.y, to[1], q) + Math.sin(q * Math.PI) * (p.arc || 0), Z = lerp(p.z, to[2], q); R.board(X, Y, Z, p.s, p.s, CELL[p.k], col(p.c[0], p.c[1], p.c[2], 1), p.k === 'carrot' ? (to[0] < p.x ? Math.PI : 0) : p.t * 9); if (p.trail && Math.random() < .7) self.add({ k: 'glow', x: X, y: Y, z: Z, vx: 0, vy: 0, vz: 0, s: .4, l: .35, t: 0, c: [1, .85, .3] });
        if (q >= 1) { self.impact(p, to); return false; } return true; });
      this.S = this.S.filter(function (p) { p.t += dt; if (p.t > p.l) return false; if (p.t < 0) return true; p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y = Math.max(.1, p.y + p.vy * dt); p.z += p.vz * dt; var q = 1 - p.t / p.l; R.board(p.x, p.y, p.z, p.s * (p.gr ? 1 + p.gr * (1 - q) : .4 + .6 * q), p.s * (p.gr ? 1 + p.gr * (1 - q) : .4 + .6 * q), CELL[p.k], col(p.c[0], p.c[1], p.c[2], Math.min(1, q * 1.6) * (p.a || 1)), p.k === 'star' || p.k === 'conf' ? p.t * 6 : 0); return true; });
      if (this.win !== undefined && this.win !== null && Math.random() < dt * 40) { P = L.castle(this.win); var C = [[1, .85, .2], [.3, .7, 1], [1, .4, .5], [.5, 1, .5]][Math.random() * 4 | 0]; this.add({ k: 'conf', x: P[0] + (Math.random() - .5) * 12, y: 9, z: P[1] + (Math.random() - .5) * 8, vx: (Math.random() - .5) * 3, vy: -1, vz: 0, s: .2, l: 2.6, t: 0, c: C, g: -2 }); }
      R.flush(); R.done(); this.overlay(us, dt);
    },
    /* 3D를 못 쓰는 기기: 지도 그림으로 보여 준다 */
    flatFrame: function (dt) { var self = this; this.t += dt; Object.keys(this.u).forEach(function (i) { var a = self.u[i], P; if (a.gh && self.t - (a.b = a.b || self.t) > 3.5) { delete self.u[i]; return; } a.x += (a.tx - a.x) * Math.min(1, dt * 5); P = self.pos(a.l, a.x, a.i, a.q = a.q || {}); a.px = P.x; a.py = P.y; a.pz = P.z; }); this.whole = true; var m = this.mini; this.ov.style.background = '#3f8f2c'; this.ov.style.objectFit = 'contain'; this.mini = this.ov; this.minimap(); this.mini = m; if (m) m.parentNode.style.display = 'none'; },
    arrow: function (P, d, s, c) { var n = Math.hypot(P.dx, P.dz) || 1, ux = P.dx / n * d, uz = P.dz / n * d, y = P.y + .07, a = []; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { a.push(P.x + (ux * q[0] - uz * q[1]) * s, y, P.z + (uz * q[0] + ux * q[1]) * s); }); this.R.quad4(a, CELL.arrow, c); },
    strike: function (a) {
      var b = a.g > 0 ? this.u[a.g] : null, to = null; if (!b && a.g < 0) { var g = -a.g - 1; if (g >= 6) { var c = L.castle(1 - a.s); to = [c[0] + (a.s ? 3.2 : -3.2), 1.8, c[1] + 1.4]; } else { var p = L.tower(1 - a.s, g >> 1, g & 1); to = [p[0], 1.3, p[1] + .7]; } } if (!b && !to) return;
      if (PROJ[a.t]) this.P.push({ k: PROJ[a.t], c: [1, 1, 1], x: a.px + (a.s ? -.7 : .7), y: a.py + .9, z: a.pz + .1, to: b, tp: to, t: 0, d: a.t === 'bunny' ? .34 : .24, arc: a.t === 'squirrel' ? .7 : a.t === 'bunny' ? 1.4 : .25, s: a.t === 'bunny' ? .5 : a.t === 'cat' ? .36 : .27, boom: a.t === 'bunny' ? 1 : 0 });
      else { if (a.t === 'dino') for (var i = 0; i < 7; i++) this.add({ k: 'fire', x: a.px + (a.s ? -.6 : .6), y: a.py + .8, z: a.pz + .2, vx: (a.s ? -1 : 1) * (2.4 + Math.random() * 2.4), vy: Math.random() * .8, vz: (Math.random() - .5) * 1.4, s: .42, l: .38, t: 0, c: [1, .8, .5], gr: .8 }); if (a.t === 'robot') this.add({ k: 'heart', x: a.px, y: a.py + 1.9, z: a.pz, vx: 0, vy: 1, vz: 0, s: .3, l: .7, t: 0, c: [1, 1, 1] }); this.impact({ k: a.t, s: .3, c: [1, 1, 1], boom: a.t === 'boss' }, to || [b.px === undefined ? a.px : b.px, (b.py || 0) + .9, b.pz === undefined ? a.pz : b.pz]); if (a.t === 'kid' && Math.random() < .4) this.text(b && b.px !== undefined ? b : a, '뿅!', '#ffe14a'); }
    },
    impact: function (p, to) {
      var big = p.boom; this.add({ k: 'spark', x: to[0], y: to[1], z: to[2] + .3, vx: 0, vy: 0, vz: 0, s: big ? 1.1 : .5, l: .2, t: 0, c: p.k === 'penguin' || p.k === 'snow' ? [.8, .95, 1] : [1, .95, .6], gr: .4 }); if (p.k === 'snow') this.add({ k: 'ice', x: to[0], y: to[1], z: to[2] + .3, vx: 0, vy: .5, vz: 0, s: .3, l: .5, t: 0, c: [1, 1, 1] });
      if (big) { this.add({ k: 'glow', x: to[0], y: to[1], z: to[2], vx: 0, vy: 0, vz: 0, s: 1, l: .28, t: 0, c: [1, .6, .2], gr: 1 }); for (var i = 0; i < 5; i++) { var a = Math.random() * 6.28; this.add({ k: 'puff', x: to[0], y: to[1], z: to[2], vx: Math.cos(a) * 2, vy: 1.4, vz: Math.sin(a) * 2, s: .4, l: .45, t: 0, c: [1, .85, .6] }); } }
    },
    bar: function (x, y, w, h, v, c, lag) { var g = this.g; g.fillStyle = '#10142a'; g.beginPath(); if (g.roundRect) g.roundRect(x - w / 2 - 2, y - 2, w + 4, h + 4, 4); else g.rect(x - w / 2 - 2, y - 2, w + 4, h + 4); g.fill(); g.fillStyle = '#3d4463'; g.fillRect(x - w / 2, y, w, h); g.fillStyle = c; g.fillRect(x - w / 2, y, w * clamp(v, 0, 1), h); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x - w / 2, y, w * clamp(v, 0, 1), h * .4); },
    label: function (t, x, y, px, c, w) { var g = this.g; g.font = '400 ' + px + 'px Bagel, Jua, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = w || px * .26; g.strokeStyle = '#10142a'; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); },
    overlay: function (us, dt) {
      var g = this.g, R = this.R, self = this, q = {}, s, l, k, C = ['#3aa0ff', '#ff4f48'], K = this.k, big = this.o.mode === 'tv' ? 1.25 : 1; g.setTransform(this.od, 0, 0, this.od, 0, 0); g.clearRect(0, 0, this.w, this.h);
      if (!this.quiet) {
        for (s = 0; s < 2; s++) for (l = 0; l < 3; l++) for (k = 0; k < 2; k++) { var v = this.walls[s][l][k]; if (v <= 0) continue; var p = L.tower(s, l, k); R.project(p[0], 6.2, p[1], q); var w = clamp(K * 2.2, 24, 80); this.bar(q.x, q.y, w, clamp(K * .2, 4, 9), v / 100, C[s]); }
        for (s = 0; s < 2; s++) { p = L.castle(s); R.project(p[0], 10.7, p[1], q); w = clamp(K * 5, 50, 180); q.y = Math.max(q.y, this.ins[0] + 14); if (this.c[s] > 0) { this.bar(q.x, q.y, w, clamp(K * .36, 7, 15), this.c[s], C[s]); this.label(Math.ceil(this.c[s] * 100) + '%', q.x, q.y + clamp(K * .18, 3, 7), clamp(K * .62, 11, 24), '#fff'); var op = this.walls[s].filter(function (t) { return t[0] + t[1] <= 0; }).length; if (K > 9 && op < 2 && this.c[s] > 0) this.label('보호막 ' + (2 - op), q.x, q.y + clamp(K * .95, 22, 34), clamp(K * .5, 10, 19), '#9fe8ff'); } }
        us.sort(function (a, b) { return a.pz - b.pz; }).forEach(function (a) {
          var bs = a.t === 'boss', top = (bs ? 5.2 : a.t === 'bunny' ? 2.75 : 2.5) * KS.unit * (bs ? 1 : a.ks); R.project(a.px, a.py + top, a.pz, q); if (q.x < -40 || q.x > self.w + 40) return; var w = clamp(K * (bs ? 2.6 : 1.05), 14, bs ? 110 : 46) * a.ks; self.bar(q.x, q.y, w, clamp(K * .13, 3, 7), a.h, C[a.s]);
          if (a.k >= 1.45) self.label('×' + Math.round(a.k), q.x + w / 2 + 8, q.y + 2, clamp(K * .42, 9, 17), '#ffe14a'); if (bs) self.label('마왕 곰', q.x, q.y - 12, clamp(K * .7, 13, 24), '#ffb3c8'); else if (a.n && !self.o.noNames && K > (self.o.mode === 'tv' ? 13 : 22)) { var mine = self.o.mode === 'student' && a.n === self.o.me && a.s === self.o.side; if (mine || self.o.mode === 'tv' || K > 34) self.label(a.n, q.x, q.y - clamp(K * .3, 6, 11), clamp(K * .4, 9, 15) * big, mine ? '#ffe14a' : '#fff'); }
        });
      }
      this.T = this.T.filter(function (t) { t.t += dt; if (t.t > .95) return false; R.project(t.x, t.y + t.t * 1.4, t.z, q); g.globalAlpha = Math.min(1, (0.95 - t.t) * 3); self.label(t.s, q.x, q.y, clamp(K * .85, 14, 32) * t.b * (t.t < .1 ? .6 + t.t * 4 : 1), t.c); g.globalAlpha = 1; return true; });
      if (this.mini) this.minimap();
    },
    /* 작은 지도 */
    minimap: function () {
      var c = this.mini, w = c.clientWidth, h = c.clientHeight, d = Math.min(2, window.devicePixelRatio || 1); if (!w || !h) return; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); this.mbg = null; }
      var g = c.getContext('2d'), self = this, l, s, k, i, H = MM[2] - MM[1], X = function (x) { return (x + MM[0]) / MM[0] / 2 * w; }, Y = function (z) { return (z - MM[1]) / H * h; }, u = clamp(w / 200, .7, 1.7);
      if (!this.mbg) { /* 진짜 땅 그림을 줄여서 바탕으로 */
        var b = this.mbg = document.createElement('canvas'), q = b.getContext('2d'), im = this.A.ground[this.o.theme] || this.A.ground.fantasy, iw = im.width, ih = im.height; b.width = c.width; b.height = c.height; q.scale(d, d); q.imageSmoothingQuality = 'high'; q.drawImage(im, (46 - MM[0]) / 92 * iw, (MM[1] + 33) / 58 * ih, MM[0] * 2 / 92 * iw, H / 58 * ih, 0, 0, w, h);
        q.fillStyle = 'rgba(40,150,225,.6)'; q.beginPath(); for (i = 0; i <= 20; i++) { var z = MM[1] + H * i / 20; q.lineTo(X(1.1 * Math.sin(z * .18 + .4) - 2.6), Y(z)); } for (; i--;) { z = MM[1] + H * i / 20; q.lineTo(X(1.1 * Math.sin(z * .18 + .4) + 2.6), Y(z)); } q.fill(); L.Z.forEach(function (z) { q.fillStyle = '#4a2a12'; q.fillRect(X(-4.4), Y(z - 2.6), X(4.4) - X(-4.4), Y(5.2) - Y(0)); q.fillStyle = '#b8743a'; q.fillRect(X(-4.2), Y(z - 2), X(4.2) - X(-4.2), Y(4) - Y(0)); });
      }
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.mbg, 0, 0); g.setTransform(d, 0, 0, d, 0, 0);
      if (this.o.mode === 'student') { g.strokeStyle = 'rgba(255,225,74,' + (.65 + .3 * Math.sin(this.t * 4)) + ')'; g.lineWidth = 3 * u; g.lineCap = 'round'; g.beginPath(); for (i = 0; i <= 60; i++) { var p = L.at(this.lane, i / 60); g.lineTo(X(p.x), Y(p.z)); } g.stroke(); }
      var C = ['#1f86ff', '#f5342c'], box = function (x, y, r, col) { g.fillStyle = '#10142a'; g.fillRect(x - r - 1.5, y - r - 1.5, r * 2 + 3, r * 2 + 3); g.fillStyle = col; g.fillRect(x - r, y - r, r * 2, r * 2); }, dot = function (x, y, r, col) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r + 1.2, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
      for (s = 0; s < 2; s++) { p = L.castle(s); box(X(p[0]), Y(0), 6.5 * u, this.c[s] > 0 ? C[s] : '#666'); for (l = 0; l < 3; l++) for (k = 0; k < 2; k++) { p = L.tower(s, l, k); box(X(p[0]), Y(p[1]), 3 * u, this.walls[s][l][k] > 0 ? this.wf[s + '' + l + k] > .1 ? '#fff' : C[s] : '#6b6f7d'); } }
      Object.keys(this.u).forEach(function (i) { var a = self.u[i]; if (a.px !== undefined) dot(X(a.px), Y(a.pz), (a.t === 'boss' ? 5 : 2.6) * u, C[a.s]); });
      if (!this.whole) { var x0 = X(this.cx - this.hw), x1 = X(this.cx + this.hw), y0 = Y(this.cz - this.hv * .72), y1 = Y(this.cz + this.hv * .62); g.strokeStyle = '#10142a'; g.lineWidth = 3.5; g.strokeRect(x0, y0, x1 - x0, y1 - y0); g.strokeStyle = '#fff'; g.lineWidth = 1.8; g.strokeRect(x0, y0, x1 - x0, y1 - y0); }
    }
  };
  MW.View = View;
  /* 캐릭터 한 명 전시 (도감·대기실) */
  MW.Stage = function (box, A, name) { var c = document.createElement('canvas'); box.innerHTML = ''; box.appendChild(c); var R = MWGL.create(c, A.models, A.faces, { alpha: true }); if (!R) return null; var self = this, yaw = .35, v = 0, d = null, t = 0, last = performance.now(), at = -1, pose = new Float32Array(84); this.name = name; c.style.touchAction = 'pan-y'; c.addEventListener('pointerdown', function (e) { d = e.clientX; at = 0; try { c.setPointerCapture(e.pointerId); } catch (x) { } }); c.addEventListener('pointermove', function (e) { if (d === null) return; v = (e.clientX - d) * .012; yaw += v; d = e.clientX; }); c.addEventListener('pointerup', function () { d = null; });
    (function loop(n) { if (self.dead) return; requestAnimationFrame(loop); var dt = Math.max(0, Math.min(.1, (n - last) / 1000 || 0)); last = n; t += dt; if (d === null) { yaw += v; v *= .93; if (Math.abs(v) < .002) yaw += dt * .35; } if (at >= 0) { at += dt / .7; if (at > 1) at = -1; } var w = box.clientWidth, h = box.clientHeight, q = Math.min(2, window.devicePixelRatio || 1); if (!w || R.dead()) return; if (c.width !== Math.round(w * q) || c.height !== Math.round(h * q)) { c.width = Math.round(w * q); c.height = Math.round(h * q); } var H = 3.05, W = H * w / h; if (W < 2.5) { H *= 2.5 / W; W = 2.5; } R.stage(W, H, 1.2, .14, [0, 0, 0, 0]); R.unitsStart(); R.unit(self.name, { yaw: yaw, pose: MWGL.pose(self.name, { t: t, walk: 0, atk: at }, pose), line: [.06, .08, .17], lw: Math.max(2, c.height / 190) }); R.unitsEnd(); })(last); this.close = function () { self.dead = true; var x = R.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }; };
})(window.MW);
