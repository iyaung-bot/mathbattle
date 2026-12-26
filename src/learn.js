/* 배우는 부분: 나의 기록(이 기기에만 저장) · 맞춤 난이도 · 복수전 · 특공 문제 순서 · 찍기 막기 */
(function (MW) {
  'use strict';
  var D = window.MWData, E = window.MWEngine, T = window.MWThink, KEY = 'mw4-rec', LV = ['low', 'mid', 'high'], MAXW = 60, MAXP = 40;

  // ═════ 나의 기록 ═════
  var BD = MW.BADGES = [
    ['s10', '첫 걸음', '문제 10개 맞히기', function (p) { return [p.ok, 10]; }], ['s100', '백 문제', '문제 100개 맞히기', function (p) { return [p.ok, 100]; }], ['s500', '오백 문제', '문제 500개 맞히기', function (p) { return [p.ok, 500]; }],
    ['c10', '10연속', '한 번에 10개 이어 맞히기', function (p) { return [p.bs, 10]; }], ['c20', '20연속', '한 번에 20개 이어 맞히기', function (p) { return [p.bs, 20]; }],
    ['r1', '복수 성공', '틀렸던 문제 다시 맞히기', function (p) { return [p.cq, 1]; }], ['r10', '오답 정복자', '틀렸던 문제 10개 정복', function (p) { return [p.cq, 10]; }], ['r50', '복수왕', '틀렸던 문제 50개 정복', function (p) { return [p.cq, 50]; }],
    ['b5', '특공대', '특공 문제 5개 맞히기', function (p) { return [p.sp, 5]; }], ['w1', '첫 승리', '전투에서 이기기', function (p) { return [p.win, 1]; }], ['rd', '보스 사냥꾼', '보스전에서 이기기', function (p) { return [p.rd, 1]; }],
    ['u1', '단원 달인', '한 단원에서 30문제 넘게 풀고 90% 맞히기', function (p) { var b = 0; Object.keys(p.u).forEach(function (k) { var a = p.u[k], n = a[0] + a[1]; if (n < 30 || a[0] / n >= .9) b = Math.max(b, Math.min(30, n)); }); return [b, 30]; }],
    ['all', '모두 친구', '캐릭터를 모두 한 번씩 출격', function (p) { return [D.SHOP_ORDER.filter(function (k) { return p.hx[k]; }).length, D.SHOP_ORDER.length]; }]
  ];
  function blank() { return { ok: 0, no: 0, bs: 0, gm: 0, win: 0, cq: 0, sp: 0, rd: 0, u: {}, lv: {}, w: [], hx: {}, bd: {}, at: Date.now() }; }
  var DB = null, tm = 0;
  function db() { if (!DB) { try { DB = JSON.parse(localStorage.getItem(KEY)); } catch (e) { } if (!DB || typeof DB !== 'object' || !DB.P) DB = { cur: '', P: {} }; } return DB; }
  function write() { clearTimeout(tm); tm = 0; try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { } }
  function save() { if (!tm) tm = setTimeout(write, 400); }
  var Rec = MW.Rec = {
    names: function () { var P = db().P; return Object.keys(P).sort(function (a, b) { return P[b].at - P[a].at; }); }, cur: function () { return db().cur || '나'; },
    /* 기록 주인 바꾸기 (한 기기를 여럿이 쓸 때) */
    use: function (n) { n = String(n || '').slice(0, 8) || '나'; db().cur = n; this.me(); write(); },
    me: function () { var d = db(), n = this.cur(), P = d.P, k; if (!Object.prototype.hasOwnProperty.call(P, n)) { P[n] = blank(); k = this.names(); while (k.length > MAXP) { var x = k.pop(); if (x !== n) delete P[x]; } } var p = P[n], b = blank(); for (k in b) if (p[k] === undefined) p[k] = b[k]; return p; },
    keep: save, remove: function (n) { delete db().P[n]; if (DB.cur === n) DB.cur = this.names()[0] || ''; write(); }, flush: function () { if (tm) write(); },
    /* 답 하나 적기. r: 1 한 번에 맞힘, 2 두 번째에 맞힘, 0 틀림 */
    answer: function (q, r, st) {
      var p = this.me(), u = p.u[q.unit] = p.u[q.unit] || [0, 0], o = q.old, i; p.at = Date.now(); if (r) p.ok++; else p.no++; u[r === 1 ? 0 : 1]++; if (st) p.bs = Math.max(p.bs, st); this.level(q.unit, q.diff, r);
      i = o ? p.w.indexOf(o) : -1; if (r === 1 && i >= 0) { p.w.splice(i, 1); p.cq++; } if (r === 1 && q.battle) p.sp++;
      if (r === 0) { if (i >= 0) { o.n++; o.t = p.at; } else if (!q.battle) { var k = q.ref.join(); if (!p.w.some(function (w) { return w.r.join() === k; })) { p.w.unshift({ r: q.ref, n: 1, t: p.at }); if (p.w.length > MAXW) p.w.length = MAXW; } } } save(); return i;
    },
    wrong: function (ref) { var k = ref.join(), l = this.me().w; for (var i = 0; i < l.length; i++) if (l[i].r.join() === k) return l[i]; return null; },
    /* 맞춤 난이도: 한 번에 3개 이어 맞히면 한 단계 위로, 2개 이어 틀리면 한 단계 아래로 */
    level: function (u, d, r) { var p = this.me(), l = p.lv[u] = p.lv[u] || [0, 0]; if (LV[l[0]] !== d) return; if (r === 1) l[1] = Math.max(0, l[1]) + 1; else if (r === 2) l[1] = Math.min(l[1], 0); else l[1] = Math.min(0, l[1]) - 1; /* 올라갔다가 다시 내려온 적이 있으면 다음에는 더 많이 이어 맞혀야 올라간다 */ if (l[1] >= 3 + (l[2] || 0)) { l[1] = 0; if (l[0] === 2) l[2] = 0; l[0] = Math.min(2, l[0] + 1); } else if (l[1] <= -2) { l[1] = 0; if (l[0]) l[2] = Math.min(4, (l[2] || 0) + 1); l[0] = Math.max(0, l[0] - 1); } },
    diff: function (u, caps) { var l = this.me().lv[u]; return caps[Math.min(caps.length - 1, l ? l[0] : 0)]; },
    deploy: function (k) { var p = this.me(); p.hx[k] = (p.hx[k] || 0) + 1; save(); }, cheer: function (k, n) { var p = this.me(); p.hx[k] = (p.hx[k] || 0) + n; save(); },
    game: function (win, raid) { var p = this.me(); if (raid) { if (win) p.rd++; } else { p.gm++; if (win) p.win++; } save(); },
    /* 새로 받은 배지 */
    badges: function () { var p = this.me(), l = []; BD.forEach(function (b) { if (p.bd[b[0]]) return; var v = b[3](p); if (v[0] >= v[1]) { p.bd[b[0]] = Date.now(); l.push(b); } }); if (l.length) save(); return l; },
    /* 캐릭터 레벨: 출격시키거나 틀린 문제를 정복하면 친해진다. 겉모습만 바뀌고 전투 능력치는 그대로 */
    hero: function (k) { var x = this.me().hx[k] || 0, l = 1; while (l < 10 && x >= Rec.need(l + 1)) l++; return { x: x, lv: l, to: l < 10 ? Rec.need(l + 1) : 0, from: Rec.need(l), m: l >= 10 ? 3 : l >= 6 ? 2 : l >= 3 ? 1 : 0 }; }, need: function (l) { return Math.round(3 * (l - 1) * l / 2 * (1 + l / 8)); }
  };
  if (window.addEventListener) window.addEventListener('pagehide', function () { Rec.flush(); });

  // ═════ 문제 순서 정하기 ═════
  /* mode: auto(맞춤) | low | mid | high */
  function Feed(info, o) {
    this.o = o || {}; this.caps = D.DIFF_CAP[info.cap] || D.DIFF_CAP.high; this.S = new E.QuizSession({ units: info.keys, diffCap: info.cap, rng: this.o.rng }); this.R = this.S.rng; this.rv = []; this.n = 0; this.bt = 5 + Math.floor(this.R() * 3); this.xt = 2; this.hist = {}; this.lock = 0; this.bad = 0;
  }
  Feed.prototype = {
    mode: 'auto',
    /* 약한 단원이 조금 더 자주 나온다 */
    unit: function () { var u = Rec.me().u, R = this.R; return function (l) { var w = l.map(function (t) { var a = u[t.unit]; return a && a[0] + a[1] > 3 ? 1 + 1.6 * Math.min(.7, a[1] / (a[0] + a[1])) : 1.2; }), s = w.reduce(function (a, b) { return a + b; }, 0) * R(); for (var i = 0; i < l.length; i++) { s -= w[i]; if (s <= 0) return l[i]; } return l[l.length - 1]; }; },
    diff: function (tk) { return this.mode === 'auto' ? Rec.diff(tk.unit, this.caps) : this.mode; },
    next: function () {
      var self = this, p = null, n = ++this.n, i; for (i = 0; i < this.rv.length; i++) if (this.rv[i].due <= n) { var x = this.rv.splice(i, 1)[0]; p = E.remake(x.ref, true, this.R); if (p) { p.rev = x.k; p.old = Rec.wrong(x.first); p.first = x.first; return p; } i--; }
      var tk = this.unit()(this.S.tokens), d = this.diff(tk);
      if (n >= this.bt && !this.o.calm) { this.bt = n + 6 + Math.floor(this.R() * 3); this.xt = n + 2; p = T && T.make(tk.unit, tk.lesson, d, this.R, 1); if (!p) { p = this.S.next(function (t) { return self.diff(t); }, this.unit()); p.battle = 1; } return p; }
      if (n >= this.xt && T && this.R() < .3) { p = T.make(tk.unit, tk.lesson, d, this.R, 0); if (p) { this.xt = n + 2; return p; } }
      return this.S.next(function (t) { return self.diff(t); }, this.unit());
    },
    /* 답을 하고 나면 부른다 */
    done: function (p, r, quick) {
      if (r === 1 && !quick) this.bad = 0; else if (!r) this.bad++;
      if (r === 0 && (p.rev || 0) < 3) this.rv.push({ ref: p.ref, first: p.first || p.ref, k: (p.rev || 0) + 1, due: this.n + 5 + Math.floor(this.R() * 3) });
      /* 중·상을 골라 놓고 계속 찍으면 맞춤으로 돌아간다. 맞춤에서 3개 맞히면 다시 고를 수 있다 */
      if (this.lock && r === 1) this.lock--; if (this.mode === 'auto' || this.mode === 'low') return false; var h = this.hist[this.mode] = this.hist[this.mode] || []; h.push(r === 1 ? 1 : 0); var a = h.slice(-6), b = h.slice(-8), S = function (l) { return l.reduce(function (x, y) { return x + y; }, 0); };
      if (a.length === 6 && S(a) <= 1 || b.length === 8 && S(b) <= 2) { this.hist = {}; this.mode = 'auto'; this.lock = 3; return true; } return false;
    }
  };
  MW.Feed = Feed;

  // ═════ 내가 틀린 문제만으로 싸우기 ═════
  /* 틀렸던 문제가 그대로 나온다. 또 틀리면 몇 문제 뒤에 숫자나 보기 순서를 바꿔 다시 나온다.
     기다리는 사이나 모두 정복한 뒤에는 틀렸던 단원의 비슷한 문제가 나온다 */
  function WrongFeed(refs, o) {
    this.R = (o && o.rng) || Math.random; this.all = refs.slice(); this.rv = []; this.n = this.bad = this.lock = this.won = 0; this.sub = {};
    this.q = refs.map(function (r) { return Rec.wrong(r); }).filter(Boolean).sort(function (a, b) { return b.n - a.n; }).map(function (w) { return { w: w, k: 0, due: 0 }; }); this.total = this.q.length;
  }
  WrongFeed.prototype = {
    mode: 'auto', left: function () { return this.q.length; },
    next: function () {
      var n = ++this.n, i, x, p; for (i = 0; i < this.q.length; i++) { x = this.q[i]; if (x.due > n) continue; p = E.remake(x.w.r, x.k > 0, this.R); if (!p) { this.q.splice(i--, 1); continue; } p.old = x.w; p.rev = x.k + 1; p.first = x.w.r; this.x = x; return p; }
      this.x = null; return this.like();
    },
    /* 비슷한 문제: 숫자를 새로 만드는 문제는 숫자만 바꾸고, 문제은행 문제는 같은 단원의 다른 문제로 */
    like: function () {
      var r = this.all[Math.floor(this.R() * this.all.length)], p = E.remake(r, true, this.R); if (!p || p.bank) { var F = this.sub[r[0]] = this.sub[r[0]] || new Feed({ keys: [r[0]], cap: 'high' }, { calm: 1, rng: this.R }); p = F.next(); } p.like = 1; return p;
    },
    done: function (p, r, quick) {
      if (r === 1 && !quick) this.bad = 0; else if (!r) this.bad++; var x = this.x, w;
      if (x) { if (r === 1) { this.q.splice(this.q.indexOf(x), 1); this.won++; } else { x.k++; x.due = this.n + 4; } } else if (!r && (w = Rec.wrong(p.ref))) { this.q.push({ w: w, k: 1, due: this.n + 4 }); this.total++; } return false;
    }
  };
  MW.WrongFeed = WrongFeed;
  /* 문제를 읽지도 못할 만큼 빨리 고른 답인가 (고르는 문제에서만 본다) */
  MW.isGuess = function (p, ms) { return p.kind === 'choice' && ms < Math.min(3200, 650 + p.q.length * 26 + { low: 0, mid: 350, high: 800 }[p.diff]); };
  /* 틀린 뒤 풀이를 보는 시간(초) */
  MW.waitSec = function (bad, quick) { return quick ? Math.min(10, 4 + bad * 2) : Math.min(6, 1.5 + bad); };
})(window.MW);
