/* 배틀수학 — 전투 규칙. 위·중앙·아래 세 길에서 탑을 무너뜨리며 상대 성으로! (화면과 분리되어 방장 기기에서만 돌아요) */
(function (MW) {
  'use strict';
  var D = MW.D = (typeof MWData !== 'undefined' ? MWData : window.MWData), U = MW.UNITS = {}, TY = D.CHAR_ORDER.concat(['boss'], D.MIDS);
  /* 능력치는 캐릭터 표(v3.0.1) 값을 그대로 쓴다. 이동속도·사거리 = 길 전체 길이에 대한 비율 */
  TY.forEach(function (k) { var c = D.CHARS[k] || D.BOSS[k]; U[k] = { id: k, name: c.name, short: c.short, cost: c.cost, role: c.role, desc: c.desc, hp: c.hp, atk: c.atk, cd: c.atkInt, sp: c.speed, rg: c.range, far: c.kind === 'ranged', proj: c.proj || '', splash: c.splash || 0, stun: c.stun || 0, slow: c.slow || 0, armor: c.armor || 0, heal: +c.heal || 0, healR: c.healR || .09, knock: c.knock || 0, boss: !!c.boss, base: c.base || k, big: c.big || '', sw: c.sw }; });
  /* 스킬: 별로 쓰고, 다시 쓰려면 cd초를 기다린다. 고른 길의 상대 캐릭터에게만 통한다 (탑·성은 안 다친다) */
  var SK = MW.SKILL = D.SKILLS, SKO = MW.SKO = D.SKILL_ORDER;
  MW.TY = TY; MW.LANE = ['위', '중앙', '아래'];
  /* 한 길에 우리 편이 가득 차면 새로 온 친구는 같은 편과 힘을 합쳐 더 커진다 */
  var CAP = MW.CAP = 12, TT = MW.TT = [[.15, .35], [.85, .65]], SPAWN = [.03, .97], REACH = .012;

  /* 팀전 속도: 탑과 성은 아무리 많이 몰려와도 정해진 빠르기보다 빨리 닳지 않는다 (경기 시간에 대한 비율). 성은 2/3, 1/3이 될 때 보호막이 켜져 막을 시간을 준다 */
  var PACE = MW.PACE = { tower: .06, castle: .2, guard: .03, push: .24, hurt: .5, rush: .5, up: .8, down: .4, cap: 4, end: .5 };

  function Sim(o) {
    o = o || {}; this.max = o.castle ? [o.castle[0], o.castle[1]] : [1200, 1200]; this.hp = this.max.slice(); this.tm = o.tower ? [o.tower[0], o.tower[1]] : [600, 600];
    this.tw = [0, 1].map(function (s) { return [0, 1, 2].map(function () { return [this.tm[s], this.tm[s]]; }, this); }, this);   /* tw[편][길][0=안쪽,1=바깥] */
    this.guard = o.guard || 1; this.u = []; this.id = o.id || 1; this.t = 0; this.lv = [1, 1]; this.ul = [0, 0]; this.dmg = {}; this.tc = [0, 1].map(function () { return [[0, 0], [0, 0], [0, 0]]; }); this.cc = [0, 0]; this.sh = [0, 1].map(function () { return [[0, 0], [0, 0], [0, 0]]; }); this.ev = []; this.fx = []; this.fid = o.fid || 0; this.met = []; this.rush = 1;
    this.pace = o.pace || 0; this.gd = [0, 0]; this.gn = [0, 0]; this.cheer = [[1, 1, 1], [1, 1, 1]]; this.bk = [[0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0]];
  }
  Sim.prototype = {
    laneN: function (s, l) { var n = 0; for (var i = 0; i < this.u.length; i++) if (this.u[i].s === s && this.u[i].l === l) n++; return n; },
    add: function (side, type, lane, owner, name, bonus, size) {
      var d = U[type], m = (1 + (this.lv[side] - 1) * .07) * (1 + (bonus || 0) * .1) * (size || 1), hp = d.hp * m, atk = d.atk * m, us = this.u, i, b = null; lane = lane === 0 || lane === 1 || lane === 2 ? lane : 1;
      if (this.laneN(side, lane) >= CAP && !d.boss) {
        for (i = 0; i < us.length; i++) { var x = us[i]; if (x.s !== side || x.l !== lane || x.d.boss) continue; if (!b || (x.t === type) > (b.t === type) || ((x.t === type) === (b.t === type) && x.k < b.k)) b = x; }
        if (b) { b.hp += hp; b.mx += hp; b.atk += atk * (d.cd ? b.d.cd / d.cd : 1); b.k += (size || 1) * d.cost / Math.max(10, b.d.cost); if (name && !b.n) b.n = name; return b; }
      }
      var u = { i: this.id++, t: type, s: side, l: lane, x: SPAWN[side], y: (Math.random() - .5) * 2, hp: hp, mx: hp, atk: atk, cd: .25, stun: 0, slow: 0, a: 0, m: 0, g: 0, gk: 0, o: owner || '', n: name || '', d: d, k: 1, ht: 0 }; us.push(u); return u;
    },
    /* 이 길에서 다음에 부숴야 할 상대 건물: 1=바깥 탑, 0=안쪽 탑, -1=성 */
    next: function (foe, l) { var t = this.tw[foe][l]; return t[1] > 0 ? 1 : t[0] > 0 ? 0 : -1; },
    hurt: function (a, b, v) {
      if (b.hp <= 0) return; v *= (1 - b.d.armor) * (b.ice > 0 ? SK.ice.frail : 1); if (a && this.pace) v *= this.cheer[a.s][a.l]; b.hp -= v; if (!a) return;
      if (a.d.stun && !b.d.boss) b.stun = Math.max(b.stun, a.d.stun); if (a.d.slow) b.slow = 1.8; if (a.d.knock) { b.x = Math.max(.02, Math.min(.98, b.x + (a.s ? -1 : 1) * a.d.knock * .6)); b.stun = Math.max(b.stun, .35); }
      if (a.o) this.dmg[a.o] = (this.dmg[a.o] || 0) + v;
    },
    /* rush: 돌격 시간에는 탑과 성이 약해져서 승부가 난다 */
    build: function (a, foe, l, k, v) {
      v *= this.rush; if (this.pace && a) { var B = this.bk[foe], z = k < 0 ? 6 : l * 2 + k; if (k < 0 && (this.gd[foe] > 0 || this.open(foe) < 2)) return; v = Math.min(v, B[z]); B[z] -= v; }
      if (k < 0) this.hp[foe] = Math.max(0, this.hp[foe] - (v *= this.open(foe) >= 2 ? 1 : 0)); else { var t = this.tw[foe][l]; t[k] = Math.max(0, t[k] - v); if (t[k] === 0) this.ev.push(['tower', foe, l, k, a ? a.n : '']); }
      if (a && a.o) this.dmg[a.o] = (this.dmg[a.o] || 0) + v; if (k < 0 && this.pace && this.gn[foe] < 2) { var line = this.max[foe] * (2 - this.gn[foe]) / 3; if (this.hp[foe] <= line) this.shield(foe, line); }
    },
    /* 성이 위험하면 보호막이 켜지고, 성 앞에 몰린 적을 밀어낸다 */
    shield: function (s, line) {
      this.hp[s] = line; this.gn[s]++; this.gd[s] = Math.max(8, Math.min(25, this.pace * PACE.guard)); this.ev.push(['guard', s]);
      this.u.forEach(function (b) { if (b.s === s || (s ? 1 - b.x : b.x) > .32) return; b.x += (s ? -1 : 1) * PACE.push; b.stun = Math.max(b.stun, 1.6); if (!b.d.boss) b.hp *= PACE.hurt; });
    },
    fill: function (dt) {
      /* 응원 힘: 길마다 수가 밀리는 쪽은 더 세게, 몰려 있는 쪽은 서로 걸려 조금 약하게 친다. 한번 밀려도 다시 버틸 수 있다. 돌격 시간에는 약해져서 승부가 난다 */
      var w = [[0, 0, 0], [0, 0, 0]], self = this; this.u.forEach(function (x) { w[x.s][x.l] += (x.d.cost || 150) * x.k * (.4 + .6 * x.hp / x.mx); });
      for (var l = 0, e = this.rush > 2 ? PACE.end * PACE.end : this.rush > 1 ? PACE.end : 1; l < 3; l++) for (var z = 0; z < 2; z++) { var q = (w[1 - z][l] + 40) / (w[z][l] + 40); self.cheer[z][l] = q > 1 ? Math.min(PACE.cap, Math.pow(q, PACE.up * e)) : Math.max(1 / PACE.cap, Math.pow(q, PACE.down * e)); }
      for (var s = 0; s < 2; s++) { this.gd[s] = Math.max(0, this.gd[s] - dt); for (var i = 0; i < 7; i++) { var r = (i < 6 ? this.tm[s] / PACE.tower : this.max[s] / PACE.castle) / this.pace * (1 + (this.rush - 1) * PACE.rush); this.bk[s][i] = Math.min(r * 1.5, this.bk[s][i] + r * dt); } } },
    /* 스킬을 떨어뜨릴 곳: 이 길에서 반지름 r 안에 상대가 가장 많이(별값으로) 모인 자리 */
    aim: function (side, l, r) { var us = this.u.filter(function (x) { return x.s !== side && x.l === l && x.hp > 0; }), best = null, bv = 0; us.forEach(function (c) { var v = 0, m = 0; us.forEach(function (x) { if (Math.abs(x.x - c.x) <= r) { var w = (x.d.cost || 150) * x.k * (.3 + .7 * x.hp / x.mx); v += w; m += w * x.x; } }); if (v > bv) { bv = v; best = m / v; } }); return best; },
    zap: function (b, v, o) { v = Math.min(b.hp, v * (1 + .5 * (Math.min(9, b.k) - 1)) * (1 - b.d.armor)); b.hp -= v; if (o) this.dmg[o] = (this.dmg[o] || 0) + v; },
    skill: function (side, kind, l, o) {
      var k = SK[kind], x = this.aim(side, l, k.r || .1), self = this, m = 1 + (this.lv[side] - 1) * .07, ids = []; if (x === null) return false;
      var foes = this.u.filter(function (b) { return b.s !== side && b.l === l && b.hp > 0; });
      if (kind === 'bolt') { foes.sort(function (a, b) { return b.hp - a.hp; }).slice(0, k.n).forEach(function (b) { ids.push(b.i); self.zap(b, k.dmg * m, o); if (!b.d.boss) b.stun = Math.max(b.stun, k.stun); }); }
      /* 얼음은 연달아 써도 겹치지 않는다: 한 번 얼었던 캐릭터는 잠시 다시 얼지 않는다 */
      else if (kind === 'ice') foes.forEach(function (b) { if (Math.abs(b.x - x) > k.r) return; self.zap(b, k.dmg * m, o); if ((b.fz || 0) > self.t) return; var q = b.d.boss ? k.stun * .4 : k.stun; b.fz = self.t + q + 5; b.ice = q; b.stun = Math.max(b.stun, q); });
      else this.met.push({ t: this.t + k.delay, s: side, l: l, x: x, v: k.dmg * m, r: k.r, o: o });
      this.fx.push([++this.fid, SKO.indexOf(kind), side, l, Math.round(x * 1000), ids, this.t]); if (this.fx.length > 12) this.fx.shift(); return true;
    },
    meteors: function () { var self = this; this.met = this.met.filter(function (q) { if (self.t < q.t) return true; self.u.forEach(function (b) { if (b.s !== q.s && b.l === q.l && b.hp > 0 && Math.abs(b.x - q.x) <= q.r) { self.zap(b, q.v, q.o); if (!b.d.boss) b.stun = Math.max(b.stun, .4); } }); return false; }); },
    /* 성 보호막: 탑이 다 무너진 길이 두 개는 되어야 성이 제대로 아프다. 한 길만 밀지 말고 작전을 짜게! */
    open: function (s) { return this.tw[s].filter(function (t) { return t[0] + t[1] <= 0; }).length; },
    repair: function (s, l, v) { var t = this.tw[s][l], k = t[1] > 0 ? 1 : t[0] > 0 ? 0 : -1; if (k >= 0) { if (k === 1 && t[1] >= this.tm[s] && t[0] > 0 && t[0] < this.tm[s]) k = 0; if (t[k] < this.tm[s]) { t[k] = Math.min(this.tm[s], t[k] + v); return k + 1; } } if (this.hp[s] >= this.max[s]) return 0; this.hp[s] = Math.min(this.max[s], this.hp[s] + v); return 3; },
    ult: function (s) { var foe = 1 - s, self = this; this.u.forEach(function (x) { if (x.s === foe) { x.hp -= x.d.boss ? x.mx * .25 : x.mx * .6; x.stun = Math.max(x.stun, 2); } }); [0, 1, 2].forEach(function (l) { var k = self.next(foe, l); if (k >= 0) self.build(null, foe, l, k, self.tm[foe] * .1); }); this.ul = [this.ul[0] + 1, s]; },
    /* 성 40점 + 탑 6개 × 10점 */
    score: function (s) { var v = this.hp[s] / this.max[s] * 40, m = this.tm[s]; this.tw[s].forEach(function (t) { v += (t[0] + t[1]) / m * 10; }); return v; },
    step: function (dt) {
      this.t += dt; if (this.pace) this.fill(dt); if (this.met.length) this.meteors(); var us = this.u, n = us.length, i, j, a, b, s, l, k, self = this;
      this.odd = !this.odd;   /* 누가 먼저 움직이는지 번갈아: 어느 편도 유리하지 않게 */
      for (var z = 0; z < n; z++) {
        i = this.odd ? z : n - 1 - z; a = us[i]; if (a.hp <= 0) continue; var d = a.d, dir = a.s ? -1 : 1; a.cd -= dt; if (a.slow > 0) a.slow -= dt; if (a.ice > 0) a.ice -= dt;
        if (d.heal) { a.ht -= dt; if (a.ht <= 0) { a.ht = 1; for (j = 0; j < n; j++) { b = us[j]; if (b !== a && b.s === a.s && b.l === a.l && b.hp > 0 && Math.abs(b.x - a.x) < d.healR) b.hp = Math.min(b.mx, b.hp + d.heal * a.atk / d.atk); } } }
        if (a.stun > 0) { a.stun -= dt; a.m = 3; continue; }
        var best = null, bd = 9; for (j = 0; j < n; j++) { b = us[j]; if (b.s === a.s || b.l !== a.l || b.hp <= 0) continue; var q = Math.abs(b.x - a.x); if (q < bd) { bd = q; best = b; } }
        var foe = 1 - a.s, nx = this.next(foe, a.l), bx = nx < 0 ? (a.s ? .03 : .97) : TT[foe][nx], cd2 = (bx - a.x) * dir;
        var slowK = a.slow > 0 ? .5 : 1;
        if (best && bd <= d.rg) {
          a.m = 1; a.g = best.i; a.gk = 0;
          if (a.cd <= 0) { a.cd = d.cd / (a.slow > 0 ? .75 : 1); a.a = (a.a + 1) % 100; if (d.splash) { for (j = 0; j < n; j++) { b = us[j]; if (b.s !== a.s && b.l === a.l && b.hp > 0 && Math.abs(b.x - best.x) <= d.splash) this.hurt(a, b, a.atk); } } else this.hurt(a, best, a.atk); }
        } else if (cd2 <= Math.max(REACH, d.far ? d.rg - .01 : REACH) && cd2 > -.06) {
          a.m = 1; a.g = -1 - (nx < 0 ? 6 : a.l * 2 + nx); if (a.cd <= 0) { a.cd = d.cd / (a.slow > 0 ? .75 : 1); a.a = (a.a + 1) % 100; this.build(a, foe, a.l, nx, a.atk); }
        } else { a.m = 0; a.g = 0; var back = best && (best.x - a.x) * dir < 0 && bd < .1; a.x += (back ? -dir : dir) * d.sp * slowK * dt; a.x = Math.max(.02, Math.min(.98, a.x)); }
      }
      /* 탑과 성의 방어 */
      for (s = 0; s < 2; s++) {
        for (l = 0; l < 3; l++) for (k = 0; k < 2; k++) { if (this.tw[s][l][k] <= 0) continue; if ((this.tc[s][l][k] -= dt) > 0) continue; var c = this.near(s, l, TT[s][k], .17); if (c) { this.tc[s][l][k] = 1.1; this.sh[s][l][k] = (this.sh[s][l][k] + 1) % 100; this.hurt(null, c, 15 * this.guard); } }
        if ((this.cc[s] -= dt) <= 0) { var any = 0; for (l = 0; l < 3; l++) { c = this.near(s, l, s ? .97 : .03, .18); if (c) { any = 1; this.hurt(null, c, 18 * this.guard); } } if (any) this.cc[s] = 1; }
      }
      if (n) this.u = us.filter(function (x) { return x.hp > 0; });
    },
    near: function (s, l, x, r) { var c = null, bd = r; for (var i = 0; i < this.u.length; i++) { var b = this.u[i]; if (b.s === s || b.l !== l || b.hp <= 0) continue; var q = Math.abs(b.x - x); if (q < bd) { bd = q; c = b; } } return c; },
    /* 화면·통신용으로 줄인 상태 */
    pack: function () { return this.u.map(function (a) { return [a.i, TY.indexOf(a.t), a.s * 3 + a.l, Math.round(a.x * 1000), Math.round(a.y * 50), Math.max(1, Math.round(a.hp / a.mx * 100)), a.a, a.m, a.g, a.n, Math.round(a.k * 10), (a.slow > 0 ? 1 : 0) + (a.ice > 0 ? 2 : 0)]; }); },
    walls: function () { var m = this.tm; return this.tw.map(function (t, s) { return t.map(function (p) { return [Math.ceil(p[0] / m[s] * 100), Math.ceil(p[1] / m[s] * 100)]; }); }); }
  };
  MW.Sim = Sim;
  MW.unpackU = function (l) { return (Array.isArray(l) ? l : []).slice(0, 90).map(function (a) { return { i: +a[0], t: TY[a[1]] || 'bear', s: a[2] >= 3 ? 1 : 0, l: (a[2] | 0) % 3, x: a[3] / 1000, y: a[4] / 50, h: a[5] / 100, a: +a[6], m: +a[7], g: +a[8], n: String(a[9] || '').slice(0, 8), k: Math.max(1, a[10] / 10 || 1), sl: +a[11] }; }); };
})(typeof window !== 'undefined' ? (window.MW = window.MW || {}) : (globalThis.MW = globalThis.MW || {}));
