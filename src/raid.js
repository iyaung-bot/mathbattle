/* 배틀수학 — 보스전 규칙. 별 모으기 → 다 함께 돌격 → 보스의 큰 공격(10초 방패 문제) → 마무리 공격, 이것을 세 번 되풀이한다.
   한 반 팀전·반 대항전에서는 첫째·둘째가 군단의 중간보스(판마다 바뀐다), 셋째가 마왕 곰. 놓친 중간보스의 남은 힘만큼 마왕 곰이 조금 세진다.
   혼자 하기·협동전에서는 고른 군단의 보스 하나와 끝까지 싸운다. 별은 '별 모으기' 때만 모을 수 있다.
   방장 기기에서만 돌아간다. 자리는 보스전 전장의 실제 위치(x: 왼쪽 우리 진영 -17 … 마왕 9.5) */
(function (MW) {
  'use strict';
  var U = MW.UNITS, D = MW.D;
  var C = MW.RAID = {
    ready: 3.4, cheer: 3.2, gather: [30, 22, 22], fight: 11, shield: 12.7, after: 9, last: 13, show: 1.5,   /* 단계마다 걸리는 시간(초). show 는 방패 문제가 나오기 전 알림, 마지막 1.2초는 늦게 온 답을 기다린다 */
    ref: 74, k: [15, 27, 23.5], one: [0, 15, 33, 59], big: [0, 0, 1.28, 1.12], late: 1.5, esc: .25, keep: .06, base: -.3, swing: 2.6, rage: 1.9, hit: .1, hard: .95, stun: 5, goal: 2, crowd: .61, front: 5.1, camp: -5.4, X0: -18, XW: 30
  };
  /* 별값이 같으면 힘도 같다: [공격, 체력]. 방패 친구는 튼튼하고, 멀리서 쏘는 친구는 세게 친다 */
  var RA = { bear: [1, 1.1], squirrel: [1.2, .75], cat: [1.15, .8], dino: [1.05, 1], slime: [.75, 1.7], robot: [.8, 1.6], penguin: [1.15, .8], bunny: [1.2, .75], kid: [1.05, 1], fairy: [.9, .9], chick: [1.1, 1.05] };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function row(j) { return (j % 2 ? 1 : -1) * Math.ceil(j / 2); }

  function Raid(host, keys, w, old) {
    this.h = host; this.k = keys; this.w = w; this.mx = this.hp = 1; this.r = 0; this.ph = 0; this.t = C.ready; this.no = 1; this.u = []; this.id = 10; this.d = {}; this.s = {}; this.got = {}; this.b = 0; this.bt = 0; this.bg = 0; this.cnt = 0; this.goal = 1; this.big = [0, 0]; this.stun = 0; this.B = 0; this.n = 0; this.sd = {};
    this.q = host.bosses ? host.bosses() : ['b1', 'b4', 'boss']; this.dead = 0; this.esc = 0; this.en = 0;   /* 이번 판 보스 셋, 이번 보스를 물리쳤나, 놓친 보스의 남은 힘, 걸어 나오는 중 */
    if (old) { var self = this; Object.keys(old).forEach(function (k) { if (k !== 'h') self[k] = old[k]; }); return; } this.heroes();
  }
  Raid.prototype = {
    boss: function () { return U[this.q[this.no - 1]] || U.boss; },
    per: function () { return clamp(Math.floor(84 / Math.max(1, this.h.live().length)), 1, 10); },
    rounds: function () { return this.q.length; }, last: function () { return this.no >= this.q.length; },
    /* 지난번 보스와 이어서 싸우나 / 이 보스가 마지막 보스인가 */
    cont: function () { return this.no > 1 && this.q[this.no - 2] === this.q[this.no - 1]; }, fin: function () { return this.q[this.no - 1] === this.q[this.q.length - 1]; },
    /* 화면에 보내는 보스 번호: 같은 보스는 끝까지 같은 번호 */ bid: function () { return this.q.indexOf(this.q[this.no - 1]) + 1; },
    fighting: function () { return this.ph === 2 || this.ph === 4; },
    /* 모으기를 시작할 때마다 모든 학생의 대표 캐릭터가 공짜로 함께 선다: 별이 없어도 빠지는 친구가 없다 */
    heroes: function () { var self = this; this.h.live().forEach(function (p, i) { if (!self.u.some(function (a) { return a.o === p.id && a.hero; })) self.add(p, U[p.h] && U[p.h].cost ? p.h : D.SHOP_ORDER[i % 11], 20, 1); }); },
    add: function (p, t, c, hero) {
      var l = this.u.filter(function (a) { return a.o === p.id; }), hp = c * RA[t][1] * 10, b = null, all = this.u.length >= 86;
      if (!hero && l.length && (all || l.length >= this.per())) {   /* 자리가 다 차면 내 병사와 힘을 합쳐 더 커진다 */
        l.forEach(function (a) { if (!b || (b.hero && !a.hero) || b.hero === a.hero && ((a.t === t) > (b.t === t) || (a.t === t) === (b.t === t) && a.c < b.c)) b = a; });
        b.c += c; b.pw += c * RA[t][0]; b.hp += hp; b.mx += hp; if (!b.hero && U[t].cost > U[b.t].cost) b.t = t; return b;
      }
      /* 전장이 가득 차도 대표 캐릭터는 꼭 선다: 내 병사 하나가 대표가 되고, 병사가 없으면 병사가 가장 많은 친구의 둘을 합쳐 자리를 낸다 */
      if (hero && all) {
        l.forEach(function (a) { if (!b || a.c < b.c) b = a; }); if (b) { b.hero = 1; b.n = p.n; b.t = t; b.c += c; b.pw += c * RA[t][0]; b.hp += hp; b.mx += hp; return b; }
        var O = {}, top = null; this.u.forEach(function (a) { if (!a.hero) { (O[a.o] = O[a.o] || []).push(a); if (!top || O[a.o].length > O[top].length) top = a.o; } });
        var m = top ? O[top].sort(function (x, y) { return x.c - y.c; }) : [], q = m[1] || top && this.u.filter(function (a) { return a.o === top && a.hero; })[0]; if (q) { q.c += m[0].c; q.pw += m[0].pw; q.hp += m[0].hp; q.mx += m[0].mx; this.u.splice(this.u.indexOf(m[0]), 1); all = false; }
      }
      if (all && !hero) return null; var a = { i: this.id++, t: t, o: p.id, n: hero ? p.n : '', hero: hero ? 1 : 0, c: c, pw: c * RA[t][0], hp: hp, mx: hp, x: -17.5, z: .4, a: 0, m: 0, g: 0, cd: .3 + Math.random() * .8 }; this.u.push(a);
      if (this.fighting()) this.form(1); else this.form(0); if (this.fighting()) a.x = C.camp - 2; else a.x = a.tx - 3; a.z = a.tz; return a;
    },
    /* 줄 세우기. 진영(0)에서는 온 차례대로, 싸울 때(1)는 튼튼한 친구가 앞, 멀리 쏘는 친구가 뒤. 마왕을 빙 둘러싼다 */
    form: function (war) {
      var n = this.u.length, R = n > 60 ? 9 : n > 30 ? 8 : n > 12 ? 7 : 5, sz = (n > 60 ? 9.4 : 8.6) / (R - 1), l = this.u.slice(); if (war) l.sort(function (a, b) { return U[a.t].far - U[b.t].far || U[a.t].rg - U[b.t].rg || a.i - b.i; });
      l.forEach(function (a, i) { var c = Math.floor(i / R), z = row(i % R) * sz + (c % 2 ? sz * .45 : 0) - (c % 2 ? .3 : 0); a.tz = clamp(.3 + z, -4.7, 5.3); a.tx = war ? C.front - c * 1.3 + a.tz * a.tz * .05 : C.camp - c * (n > 60 ? 1.05 : n > 40 ? 1.3 : 1.55); });
    },
    /* 돌격! 쓰지 않은 별도 저절로 병사가 되어 함께 간다 */
    charge: function () {
      var h = this.h, self = this, L = h.live(), n = Math.max(1, L.length), A, was = this.n, one = this.q[0] === this.q[this.q.length - 1], v;
      L.forEach(function (p) { for (var i = 0; i < 6 && p.g >= 10; i++) { var t = 'bear'; D.SHOP_ORDER.forEach(function (k) { if (U[k].cost <= p.g && U[k].cost > U[t].cost) t = k; }); p.g -= U[t].cost; p.sm++; self.add(p, t, U[t].cost); } });
      /* 보스의 힘은 지금 있는 학생 수에 맞춘다. 첫 돌격 때는 우리 반이 문제를 푸는 빠르기도 함께 보아, 어느 학년이든 끝까지 팽팽하게 한다 */
      if (!this.n) { A = this.u.reduce(function (s, a) { return s + a.c; }, 0) / n; this.B = (1 - .08 * ((h.cfg || {}).ease || 0)) * n * C.ref * (C.base + (1 - C.base) * clamp(A / C.ref, .4, 2.6)); } else if (n !== this.n) this.B *= n / this.n;
      if (this.cont()) { v = this.hp / this.mx; this.mx *= n * this.big1(n) / (was * this.big1(was)); this.hp = this.mx * v; }
      else this.mx = this.hp = this.B * (one ? C.one[this.q.length] : C.k[this.no - 1]) * (n < 4 ? this.q.length < 3 ? .72 + .07 * n : .4 + .15 * n : 1) * this.big1(n) * (this.last() ? 1 + C.esc * this.esc : 1);
      this.n = n; this.form(1);
    },
    go: function (ph) {
      var self = this, h = this.h; this.ph = ph;
      if (ph === 1) { this.t = C.gather[this.no - 1]; this.stun = this.dead = 0; if (!this.cont()) { this.mx = this.hp = 1; this.en = 1.7; } this.heroes(); this.u.forEach(function (a) { a.hp = Math.min(a.mx, a.hp + a.mx * .4); }); this.form(0); }
      else if (ph === 2) { this.t = C.fight; this.bt = 3; this.charge(); h.log(this.last() ? D.josa(this.boss().name, '이', '가') + ' 화났다! 마지막 돌격!' : '모두 돌격!', 0); }
      else if (ph === 3) { this.t = C.shield; this.cnt = 0; this.sd = {}; this.goal = Math.max(3, Math.round(h.live().length * C.goal)); }
      else if (ph === 4) { this.t = this.last() ? C.last : C.after; this.bt = 2; }
      h.on('phase', ph);
    },
    /* 큰 공격: 방패가 덜 찬 만큼 모두 다친다. 가득 차면 하나도 안 다치고 보스가 어지러워진다 */
    boom: function () {
      var s = Math.min(1, this.cnt / this.goal), v = (1 - s) * C.hard * (this.last() ? 1.1 : 1); this.u.forEach(function (a) { a.hp -= a.mx * v; }); this.big = [this.big[0] + 1, Math.floor(s * 100)]; if (s >= 1) this.stun = C.stun; this.b++; this.bg = 0;
      this.h.log(s >= 1 ? '완벽 방어! ' + D.josa(this.boss().name, '이', '가') + ' 어지러워요!' : '방패 ' + Math.floor(s * 100) + '%로 막았다!', s >= .5 ? 0 : 1); this.sweep(); this.go(4);
    },
    sweep: function () { this.u = this.u.filter(function (a) { return a.hp > 0; }); },
    /* 선생님 컴퓨터를 새로고침해도 하던 보스전을 이어서 한다 */
    save: function () { var o = {}, self = this; Object.keys(this).forEach(function (k) { if (k !== 'h') o[k] = self[k]; }); return o; },
    end: function (r) { if (this.r) return; this.r = r; this.h.on('raid', r); },
    step: function (dt) {
      if (this.r) return; var self = this, P = 0, K = 1, sp = this.ph === 2 || this.ph === 4 ? 6.4 : 7.5, end = this.last(), low = this.ph === 2 && !(end && this.n < 4) ? this.mx * C.keep : 0; this.t -= dt; this.en = Math.max(0, this.en - dt); this.stun = Math.max(0, this.stun - dt);
      /* 병사가 아주 많으면 서로 걸려서 힘이 조금씩 덜 붙는다: 한 번 앞섰다고 싸움이 싱겁게 끝나지 않는다 */
      if (this.fighting()) { this.u.forEach(function (a) { P += a.pw * (.5 + .5 * a.hp / a.mx); }); K = Math.pow(clamp(P / this.B, .25, 6), -C.crowd); }
      this.u.forEach(function (a) {
        var dx = a.tx - a.x, dz = a.tz - a.z, q = Math.hypot(dx, dz), go = sp * dt; if (q > go) { a.x += dx / q * go; a.z += dz / q * go; a.m = 0; a.cd = Math.max(a.cd, .1); return; } a.x = a.tx; a.z = a.tz; a.m = 2; if (!self.fighting() || self.dead) return;
        a.m = 1; a.g = 1; a.cd -= dt; if (a.cd > 0) return; var c = U[a.t].cd; a.cd += c; a.a = (a.a + 1) % 100; /* 돌격 때는 마지막 힘이 남는다: 큰 공격과 방패 문제를 건너뛰지 않게 */ var v = Math.min(self.hp, a.pw * c * K * (self.stun > 0 ? 1.4 : 1)); self.hp = Math.max(Math.min(self.hp, low), self.hp - v); self.d[a.o] = (self.d[a.o] || 0) + v;
        if (a.t === 'fairy') { var w = null; self.u.forEach(function (b) { if (b.hp < b.mx && (!w || b.hp / b.mx < w.hp / w.mx)) w = b; }); if (w) w.hp = Math.min(w.mx, w.hp + a.c * 2); }
      });
      if (this.hp <= .5 && this.fighting() && !this.dead) { this.hp = 0; if (this.fin()) { this.end(1); return; } this.dead = 1; this.stun = 0; this.t = Math.min(this.t, C.cheer); this.h.log(D.josa(this.boss().name, '을', '를') + ' 물리쳤다!', 0); }
      if (this.fighting() && !this.dead && this.stun <= 0 && (this.bt -= dt) <= 0) this.swing();
      if (this.ph === 4 && !this.u.length) this.t = Math.min(this.t, 1.5);   /* 병사가 다 쓰러졌으면 빈 전장을 보며 기다리지 않는다 */
      if (this.t > 0) return;
      if (this.ph === 0) this.go(1); else if (this.ph === 1) this.go(2); else if (this.ph === 2) this.go(3); else if (this.ph === 3) this.boom(); else if (!end) { if (!this.dead && !this.fin()) { this.esc += this.hp / this.mx; this.h.log(D.josa(this.boss().name, '이', '가') + ' 도망갔다! 마왕 곰이 조금 세졌다!', 1); } this.no++; this.go(1); } else this.end(2);
    },
    /* 보스의 반격: 맨 앞에 선 병사들이 나누어 맞는다. 다람쥐는 자주 조금씩, 슬라임은 가끔 세게 */
    swing: function () { var l = this.u.filter(function (a) { return a.m === 1; }).sort(function (a, b) { return b.x - a.x; }), n = Math.max(1, Math.ceil(l.length * .3)), w = this.boss().sw, v = this.B * 10 * C.hit * w[1] / n; this.bt = (this.last() ? C.rage : C.swing) * w[0]; if (!l.length) return; this.b = (this.b + 1) % 100; this.bg = l[Math.floor(Math.random() * Math.min(n, l.length))].i; l.slice(0, n).forEach(function (a) { a.hp -= v; }); this.sweep(); },
    /* 다른 친구보다 별이 많이 적은 학생은 조용히 조금 더 받는다 */
    boost: function (p) { var g = this.got, l = this.h.live(); if (l.length < 4 || this.ph < 2 && this.no < 2) return 1; var a = l.map(function (q) { return g[q.id] || 0; }).sort(function (x, y) { return x - y; }), m = a[Math.floor(a.length / 2)], r = m ? (g[p.id] || 0) / m : 1; return r < .4 ? 1.6 : r < .65 ? 1.3 : 1; },
    event: function (p, e) {
      var k = e[1], h = this.h; if (this.r) return;
      if (k === 'a') {
        /* 별은 '별 모으기' 때만 모은다. 끝나기 직전에 낸 답이 조금 늦게 와도 받아 준다 */
        if (this.ph !== 1 && !(this.ph === 2 && this.t > C.fight - C.late)) return;
        var diff = D.DIFF[e[3]] ? e[3] : 'low', ok = e[2] === 1 ? 1 : e[2] === 2 ? 2 : 0, unit = String(e[4] || '').slice(0, 12), L = p.log[unit] || (D.UNIT_MAP[unit] ? p.log[unit] = [0, 0] : [0, 0]), now = Date.now(); if (ok) { var vt = Math.max((p.lastA || 0) + 200, now - 6000); if (vt > now) return; p.lastA = vt; }
        if (!ok) { p.no++; p.st = 0; L[1]++; return; } p.ok++; L[0]++; if (ok === 2) { p.no++; L[1]++; } p.st = ok === 1 ? p.st + 1 : 0; p.best = Math.max(p.best, p.st);
        var g = Math.round((ok === 2 ? D.DIFF[diff].coin * .5 : D.starGain(diff, p.st) * (e[6] === 1 || e[6] === 2 ? 1.5 : 1)) * this.boost(p)); p.g += g; this.got[p.id] = (this.got[p.id] || 0) + g;
        if (ok === 1 && p.st % 10 === 3) this.free(p, 'kid', 25, '3연속 정답'); else if (ok === 1 && p.st % 5 === 0) this.free(p, 'chick', 40, p.st + '연속 정답');
      } else if (k === 's') { var u = Object.prototype.hasOwnProperty.call(U, e[2]) ? U[e[2]] : null; if (!u || !u.cost || p.g < u.cost || this.ph === 3) return; p.g -= u.cost; p.sm++; this.add(p, e[2], u.cost); }
      /* 방패 문제: 사람이 풀 수 없을 만큼 빠른 연타는 세지 않는다 */
      else if (k === 'd' && this.ph === 3 && e[2] === this.no) { var m = this.sd[p.id] || 0; if (m >= 1 + (C.shield - this.t) / .5) return; this.sd[p.id] = m + 1; this.cnt++; this.s[p.id] = (this.s[p.id] || 0) + 1; }
    },
    free: function (p, t, c, why) { this.add(p, t, c); this.h.log(p.n + ' ' + why + '! ' + U[t].short + ' 합류', 0); },
    /* 용사 점수: 내 병사가 준 피해 + 내가 만든 방패 */
    score: function (id) { return (this.d[id] || 0) + (this.s[id] || 0) * this.B / Math.max(1, this.n) * 3.7; },
    units: function () {
      var self = this, e = this.en / 1.7, T = MW.TY, px = function (x) { return Math.round((x - C.X0) / C.XW * 1000); }, l = this.u.map(function (a) { return [a.i, T.indexOf(a.t), 1, px(a.x), Math.round(a.z * 50), Math.max(1, Math.round(a.hp / a.mx * 100)), a.a, a.m, a.m === 1 ? self.bid() : 0, a.n, Math.round(a.c / (a.hero ? 20 : U[a.t].cost) * 10), 0]; });
      /* 보스는 성문에서 걸어 나온다 */ if (this.r !== 1 && !this.dead) l.unshift([this.bid(), T.indexOf(this.boss().id), 4, px(9.5 + 5.5 * e), Math.round(15 - 230 * e), Math.max(1, Math.round(this.hp / this.mx * 100)), this.b, e > 0 ? 0 : this.stun > 0 ? 3 : 2, this.bg, '', 30, 0]); return l;
    },
    /* [체력%, 남은 초, 결과, 출제 단원, 약한 단원인가, 단계, 남은 시간(0.1초), 몇 번째 돌격, 방패 수, 방패 목표, 큰 공격 번호, 그때 방패%, 병사 수, 어지러움, 보스 종류, 물리쳤나, 놓친 보스가 있나, 돌격 횟수, 지난번 보스와 이어서 싸우나] */
    /* 큰 반(9명부터 조금씩, 16명부터 다)은 힘을 모으기 쉬워서 보스도 조금 더 튼튼하다 */
    big1: function (n) { return 1 + (C.big[this.q.length] - 1) * clamp((n - 8) / 8, 0, 1); },
    pack: function () { return [Math.ceil(this.hp / this.mx * 100), Math.max(0, Math.ceil(this.t)), this.r, this.k, this.w ? 1 : 0, this.ph, Math.max(0, +this.t.toFixed(1)), this.no, this.cnt, this.goal, this.big[0], this.big[1], this.u.length, this.stun > 0 ? 1 : 0, MW.TY.indexOf(this.boss().id), this.dead, this.esc > 0 ? 1 : 0, this.rounds(), this.cont() ? 1 : 0]; }
  };
  MW.Raid = Raid;
})(typeof window !== 'undefined' ? window.MW : globalThis.MW);
