/* 배틀수학 — 방장: 학생 목록·별·정답·승패를 관리. 선생님 큰 화면(또는 혼자 하기 기기)이 방장이에요. */
(function (MW) {
  'use strict';
  var D = MW.D;
  function clean(s) { return String(s === undefined || s === null ? '' : s).replace(/[<>&"'`\\\u0000-\u001f]/g, '').trim().slice(0, 7); }
  MW.clean = clean; MW.UPCOST = function (lv) { return 40 + lv * 40; }; MW.UPMAX = 5; MW.FIXCOST = 30; MW.RUSH = [.5, .25];
  MW.AID = [.04, .5, .03, .6]; /* 큰 반 맞춤: 한 명이 1분에 모으는 별(보통), 따라가는 정도, 가장 약할 때, 가장 셀 때, 단계별 힘 */ MW.FIT = [100, 1.8, .3, 4.5, [1.05, .95, 1.05, .85, .75]]; /* 협동전에서 8명이 넘을 때 상대 성과 탑이 더 튼튼해지는 정도(단계별) */ MW.BIG = [1.7, 1.4, 1.1, .8, .8]; MW.WAVE = [[8, 10.5, 12.2, 10, 15], [10, 13, 14, 12, 14.5], 1.25];
  function lane(l) { return l === 0 || l === 1 || l === 2 ? l : 1; }

  function Host(cfg, saved) {
    this.cfg = Object.assign({ mode: 'team', names: ['파랑팀', '빨강팀'], keys: [], cap: 'high', min: 10, map: 'fantasy', stage: 1, pick: 'auto', hpk: 1, bo: 0, ease: 0, eq: 0 }, cfg);   /* bo = 이 군단의 보스전이 열렸나, ease = 이어서 진 횟수(조금 쉬워진다) */
    this.code = saved ? saved.code : String(Math.floor(100000 + Math.random() * 900000)); this.P = {}; this.status = 'lobby'; this.left = this.cfg.min * 60; this.xp = [0, 0]; this.xpp = [0, 0]; this.ultLeft = [3, 3]; this.toLeft = [2, 2]; this.pause = 0; this.feed = []; this.count = 0; this.fid = 0; this.result = null; this.wave = 0; this.nx = null;
    this.sim = new MW.Sim({}); this.on = function () {}; this.acc = 0; if (saved) this.restore(saved);
  }
  Host.prototype = {
    ai: function () { return this.cfg.mode === 'solo' || this.cfg.mode === 'coop'; },
    list: function (s) { var P = this.P; return Object.keys(P).map(function (k) { return P[k]; }).filter(function (p) { return s === undefined || p.s === s; }); },
    /* 지금 연결된 학생만 (끊긴 학생은 인원·보너스 계산에서 뺀다) */
    live: function (s) { return this.list(s).filter(function (p) { return !p.off; }); },
    /* 같은 이름이 이미 있으면 7번-2 처럼 구별한다. 반 대항전은 반이 다르면 같은 번호를 써도 된다 */
    uniq: function (id, name, s) { var self = this, cl = this.cfg.mode === 'class', has = function (n) { return self.list().some(function (q) { return q.id !== id && q.n === n && (!cl || q.s === s); }); }, n = name, i = 2; while (has(n)) { var t = '-' + i++; n = name.slice(0, 7 - t.length) + t; } return n; },
    log: function (txt, side) { this.feed.push([++this.fid, txt, side]); if (this.feed.length > 6) this.feed.shift(); },
    join: function (id, name, side, hero) {
      var p = this.P[id], self2 = (this.cfg.mode === 'class' || this.cfg.pick === 'self') && (side === 0 || side === 1); name = clean(name) || '친구';
      if (!p) {
        if (Object.keys(this.P).length >= 70) return null; var a = this.live(0).length, b = this.live(1).length, s = this.ai() ? 0 : self2 ? side : a <= b ? 0 : 1; name = this.uniq(id, name, s);
        p = this.P[id] = { id: id, n: name, s: s, g: 20, ok: 0, no: 0, st: 0, best: 0, sm: 0, lv: 0, seq: 0, ln: [0, 0, 0], log: {}, seen: Date.now(), lastA: 0 }; this.log(name + ' 입장!', s);
      } else if (this.status === 'lobby') { if (self2 && !this.ai()) p.s = side; p.n = this.uniq(id, name, p.s); }
      p.seen = Date.now(); p.off = 0; if (hero !== undefined && MW.UNITS[hero] && MW.UNITS[hero].cost) p.h = hero; this.on('players'); return p;
    },
    kick: function (id) { var p = this.P[id]; if (!p) return; delete this.P[id]; (this.out = this.out || {})[id] = p; this.on('players'); },
    /* 실수로 내보낸 학생을 별과 기록 그대로 다시 받는다 */
    back: function (id) { var p = this.out && this.out[id]; if (!p) return; delete this.out[id]; p.off = 1; p.n = this.uniq(id, p.n, p.s); this.P[id] = p; this.on('players'); },
    /* 반 대항전은 반이 곧 팀이라 섞거나 옮기지 않는다 */
    move: function (id) { var p = this.P[id]; if (p && !this.ai() && this.cfg.mode !== 'class') { p.s = 1 - p.s; p.n = this.uniq(id, p.n, p.s); this.on('players'); } },
    shuffle: function () { if (this.cfg.mode === 'class') return; var l = this.list(); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; } l.sort(function (a, b) { return (a.off || 0) - (b.off || 0); }).forEach(function (p, i) { p.s = i % 2; }); this.on('players'); },
    /* 사람이 적거나 밀리는 편은 별을 조금 더 받아요. 반 대항전은 반마다 실력이 달라서 2점만 밀려도 조금씩, 많이 밀릴수록 더 받는다 */
    fair: function (s) { if (this.ai()) return 1; var d = this.sim.score(1 - s) - this.sim.score(s), up = this.cfg.mode === 'class' ? 1 + Math.min(MW.AID[1], Math.max(0, d - 2) * MW.AID[0]) : d > 18 ? 1.35 : 1, a = this.live(s).length || 1, b = this.live(1 - s).length || 1; return up * Math.min(1.6, Math.max(1, b / a)); },
    /* 어려운 문제는 별이 넉넉해서 별만으로는 도움이 안 된다. 반 대항전에서 밀리는 반은 새로 출격하는 친구의 힘도 세진다 */
    aid: function (s) { return this.cfg.mode === 'class' ? 1 + Math.min(MW.AID[3], Math.max(0, this.sim.score(1 - s) - this.sim.score(s) - 2) * MW.AID[2]) : 1; },
    /* 별을 많이 못 모은 학생은 조용히 조금 더 받는다 (반 가운데 학생의 65% 아래면 1.3배, 40% 아래면 1.6배) */
    boost: function (p) { var l = this.live(); if (l.length < 4 || this.cfg.min * 60 - this.left < 60) return 1; var a = l.map(function (q) { return q.got || 0; }).sort(function (x, y) { return x - y; }), m = a[Math.floor(a.length / 2)], r = m ? (p.got || 0) / m : 1; return r < .4 ? 1.6 : r < .65 ? 1.3 : 1; },
    pay: function (p, n) { n = Math.round(n * this.fair(p.s) * this.boost(p)); p.g += n; p.got = (p.got || 0) + n; },
    /* 특공 문제를 맞히면 번개가 공짜로 떨어진다. 그 길에 적이 없으면 적이 가장 많은 길로, 아무도 없으면 별로 받는다 */
    strike: function (p, l) {
      var n = [0, 0, 0]; this.sim.u.forEach(function (u) { if (u.s !== p.s && u.hp > 0) n[u.l]++; }); if (!n[l]) l = n.indexOf(Math.max.apply(0, n)); if (n[l] && this.sim.skill(p.s, 'bolt', l, p.id)) this.log(p.n + '의 특공 번개!', p.s); else p.g += 25;
    },
    /* 학생 행동. 번호(e[0])가 차례대로일 때만 받아들여 두 번 처리되지 않는다 */
    event: function (p, e) {
      if (!Array.isArray(e) || e[0] !== p.seq + 1) return; p.seq = e[0]; p.seen = Date.now(); var k = e[1]; if (this.status === 'raid') { this.rd.event(p, e); return; } if (this.status === 'end' && k === 'a') { this.lateAns(p, e); return; } if (this.status !== 'play' && this.status !== 'pause') return;   /* 멈추기 직전에 낸 답도 받아 준다 */
      if (k === 'a') {
        var now = Date.now(), diff = D.DIFF[e[3]] ? e[3] : 'low', unit = String(e[4] || '').slice(0, 12), ok = e[2] === 1 ? 1 : e[2] === 2 ? 2 : 0, L = p.log[unit] || (D.UNIT_MAP[unit] ? p.log[unit] = [0, 0] : [0, 0]);
        /* 인터넷이 밀려 정답 여러 개가 한꺼번에 와도 별을 다 준다. 사람이 풀 수 없을 만큼 빠른 연타만 막는다 */
        var x = e[6] === 1 && (p.rv || 0) < (p.w0 || 0) + (this.cfg.wrong || 0) ? 1 : e[6] === 2 && this.sim.t - (p.spT === undefined ? -99 : p.spT) > 15 && p.ok + p.no - (p.spN || 0) >= 4 ? 2 : 0;
        if (ok) { var vt = Math.max((p.lastA || 0) + 200, now - 6000); if (vt > now) return; p.lastA = vt; }
        if (ok === 1) {
          p.ok++; p.st++; p.best = Math.max(p.best, p.st); L[0]++; this.pay(p, D.starGain(diff, p.st) * (x === 1 ? 1.5 : 1)); if (x === 1) p.rv = (p.rv || 0) + 1; if (x === 2) this.strike(p, lane(e[5])); this.gainXp(p.s, { low: 1, mid: 1.7, high: 2.6 }[diff]);
          if (p.st % 10 === 3) this.bonus(p, 'kid', '3연속 정답', e[5]); else if (p.st % 5 === 0) this.bonus(p, 'chick', p.st + '연속 정답', e[5]);
        } else if (ok === 2) { p.ok++; p.st = 0; L[0]++; L[1]++; p.no++; this.pay(p, D.DIFF[diff].coin * .5); this.gainXp(p.s, .6); }
        else { p.no++; p.st = 0; L[1]++; p.w0 = (p.w0 || 0) + 1; } if (x === 2) { p.spT = this.sim.t; p.spN = p.ok + p.no; }
      } else if (k === 's') { var d = MW.UNITS[e[2]]; if (!d || !d.cost || p.g < d.cost) return; p.g -= d.cost; p.sm++; p.ln[lane(e[3])]++; this.sim.add(p.s, e[2], lane(e[3]), p.id, p.n, p.lv, this.aid(p.s)); }
      else if (k === 'k') { var K = Object.prototype.hasOwnProperty.call(MW.SKILL, e[2]) ? MW.SKILL[e[2]] : null, cd = p.cd = p.cd || {}; if (!K || p.g < K.cost || (cd[K.id] || 0) > this.sim.t || !this.sim.skill(p.s, K.id, lane(e[3]), p.id)) return; p.g -= K.cost; cd[K.id] = this.sim.t + K.cd; p.skn = (p.skn || 0) + 1; this.log(p.n + '의 ' + K.name + '!', p.s); }
      else if (k === 'u') { var c = MW.UPCOST(p.lv); if (p.lv >= MW.UPMAX || p.g < c) return; p.g -= c; p.lv++; }
      else if (k === 'h') { if (p.g < MW.FIXCOST) return; var r = this.sim.repair(p.s, lane(e[2]), 170 * (1 + (this.sim.lv[p.s] - 1) * .07)); if (!r) return; p.g -= MW.FIXCOST; this.log(p.n + ' ' + (r === 3 ? '성' : MW.LANE[lane(e[2])] + ' 탑') + ' 수리!', p.s); }
    },
    /* 인터넷이 느려 경기가 끝난 뒤에 도착한 답: 20초 안이면 '맞힌 문제'와 학생 현황에 넣는다. 별·병사·점수·승패는 바뀌지 않는다 */
    lateAns: function (p, e) {
      var now = Date.now(), r = e[2] === 1 ? 1 : e[2] === 2 ? 2 : 0, unit = String(e[4] || '').slice(0, 12), L = p.log[unit] || (D.UNIT_MAP[unit] ? p.log[unit] = [0, 0] : [0, 0]); if (!this.endT || now - this.endT > 20000) return;
      if (r) { var vt = Math.max((p.lastA || 0) + 200, now - 6000); if (vt > now) return; p.lastA = vt; p.ok++; L[0]++; } if (r === 1) { p.st++; p.best = Math.max(p.best, p.st); } else { p.st = 0; p.no++; L[1]++; } this.on('late', p);
    },
    /* ───── 우리 반 보스전: 반에서 가장 많이 틀린 단원으로 다 함께 마왕 곰을 잡는다 ───── */
    weak: function () {
      var T = {}, c = this.cfg.keys; this.list().forEach(function (p) { Object.keys(p.log).forEach(function (u) { var a = T[u] = T[u] || [0, 0]; a[0] += p.log[u][0]; a[1] += p.log[u][1]; }); });
      var l = Object.keys(T).filter(function (u) { return T[u][1] >= 2 && c.some(function (k) { return k.split('#')[0] === u; }); }).sort(function (a, b) { return T[b][1] / (T[b][0] + T[b][1]) - T[a][1] / (T[a][0] + T[a][1]); }).slice(0, 3), k = c.filter(function (k) { return l.indexOf(k.split('#')[0]) >= 0; }); return k.length ? k.slice(0, 24) : c;
    },
    /* 이번 보스전의 중간보스 둘: 약한 군단이 먼저, 지난 판과는 다른 짝으로 */
    /* 군단을 고르는 싸움(혼자 하기·협동전)은 그 군단의 보스 하나와 끝까지 싸운다: 중간보스는 돌격 두 번, 마왕 곰은 세 번 */
    bosses: function () { if (this.ai()) { var b = D.coopStage(this.cfg.stage).boss.t; return b === 'boss' ? [b, b, b] : [b, b]; } var M = D.MIDS, l = [], i, j, q; for (i = 0; i < M.length; i++) for (j = i + 1; j < M.length; j++) if (M[i] + M[j] !== this.mq) l.push([M[i], M[j]]); q = l[Math.floor(Math.random() * l.length)]; this.mq = q.join(''); return q.concat('boss'); },
    /* 규칙은 src/raid.js */
    raid: function () {
      if (['lobby', 'end'].indexOf(this.status) < 0 && !(this.status === 'raid' && this.rd.r) || !this.live().length || this.ai() && !this.cfg.bo) return false; var k = this.weak();
      this.list().forEach(function (p) { p.st = p.lastA = p.g = 0; }); this.feed = []; this.rd = new MW.Raid(this, k, k !== this.cfg.keys); this.status = 'raid'; this.on('status'); return true;
    },
    /* 연속 정답 보너스 친구는 공짜라서 힘이 절반이다 (앞서가는 학생만 너무 유리해지지 않게) */
    bonus: function (p, t, why, l) { this.sim.add(p.s, t, lane(l), p.id, p.n, p.lv, .5 * this.aid(p.s)); this.log(p.n + ' ' + why + '! ' + MW.UNITS[t].short + ' 출격', p.s); },
    gainXp: function (s, v) { var n = Math.max(1, this.live(s).length), need = 9 + n * 6, lv; this.xp[s] += v / need; lv = Math.min(12, 1 + Math.floor(this.xp[s] + 1e-9)); if (lv > this.sim.lv[s]) { var big = MW.castleStage && MW.castleStage(lv) > MW.castleStage(this.sim.lv[s]); this.sim.lv[s] = lv; this.log(this.cfg.names[s] + (big ? ' 성이 자랐다! 레벨 ' : ' 레벨 ') + lv + '!', s); this.on('level', s); } this.xpp[s] = lv >= 12 ? 1 : Math.max(0, this.xp[s] - lv + 1); },
    begin: function () {
      if (this.status !== 'lobby' && this.status !== 'end' && !(this.status === 'raid' && this.rd.r)) return; var c = this.cfg, a = this.live(0).length, b = this.live(1).length, n = Math.max(1, this.ai() ? a : (a + b) / 2), m = c.min, o, st = D.coopStage(c.stage);
      if (c.mode === 'solo') { var z = c.stage; o = { castle: [1500, [900, 1100, 1300, 1500, 1700][z - 1]], tower: [650, [330, 400, 480, 560, 620][z - 1]], guard: 1 }; }
      else if (c.mode === 'coop') { var q = n * m * c.hpk, big = Math.pow(Math.max(1, n / 8), MW.BIG[c.stage - 1]); o = { castle: [Math.round(900 + q * 60), Math.round(q * big * [60, 68, 76, 84, 92][c.stage - 1] + 700)], tower: [Math.round(420 + q * 26), Math.round(q * big * [32, 36, 40, 44, 48][c.stage - 1] + 300)], guard: 1 + Math.min(4, n / 7) }; }
      else { var v = n * m * c.hpk; o = { castle: [Math.round(900 + v * 40), Math.round(900 + v * 40)], tower: [Math.round(300 + v * 10), Math.round(300 + v * 10)], guard: 1 + Math.min(3, n / 6.5), pace: m * 60 }; }
      o.id = (this.sim.id || 1) + 500; o.fid = this.sim.fid; this.sim = new MW.Sim(o); var out = this.out || {}; this.list().concat(Object.keys(out).map(function (k) { return out[k]; })).forEach(function (p) { p.g = 20; p.ok = p.no = p.st = p.best = p.sm = p.lv = p.skn = p.got = p.rv = p.w0 = p.spN = 0; p.spT = undefined; p.cd = {}; p.ln = [0, 0, 0]; p.log = {}; });
      this.xp = [0, 0]; this.xpp = [0, 0]; this.ultLeft = [3, 3]; this.toLeft = [2, 2]; this.wave = 0; this.nx = null; this.left = m * 60; this.result = null; this.feed = []; this.status = 'count'; this.count = 3.4; this.stage = st; if (this.ai()) this.plan(6); this.on('status');
    },
    timeout: function (s) { if (this.status !== 'play' || this.toLeft[s] <= 0) return false; this.toLeft[s]--; this.status = 'pause'; this.pause = 60; this.pauseBy = s; this.on('status'); return true; },
    hold: function () { if (this.status === 'play') { this.status = 'pause'; this.pause = 0; this.pauseBy = -1; } else if (this.status === 'pause') this.status = 'play'; this.on('status'); },
    ultimate: function (s) { if (this.status !== 'play' || this.ultLeft[s] <= 0) return false; this.ultLeft[s]--; this.sim.ult(s); this.log(this.cfg.names[s] + ' 별똥별 궁극기!', s); this.on('ult', s); return true; },
    finish: function () {
      if (this.status === 'end' || this.status === 'lobby' || this.status === 'raid') return; var a = this.sim.score(0), b = this.sim.score(1), h = this.sim.hp, w = h[1] <= 0 ? 0 : h[0] <= 0 ? 1 : Math.abs(a - b) < .5 ? -1 : a > b ? 0 : 1; this.status = 'end'; this.endT = Date.now(); this.result = { w: w, p: [Math.round(a), Math.round(b)], ko: h[0] <= 0 || h[1] <= 0 ? 1 : 0 }; if (this.ai() && w === 0) this.cfg.bo = 1; this.on('status');
    },
    /* 시상: [이름, 편]. 반 대항전은 두 반에 같은 번호가 있어서 편을 꼭 함께 보낸다 */
    tops: function () {
      var l = this.list(), self = this, top = function (f) { var b = null; l.forEach(function (p) { if (f(p) > 0 && (!b || f(p) > f(b))) b = p; }); return b ? [b.n, b.s] : 0; };
      if (this.status === 'end') return { a: [top(function (p) { return p.ok; }), top(function (p) { return p.best; }), top(function (p) { return p.sm; }), top(function (p) { return self.sim.dmg[p.id] || 0; })], m: l.reduce(function (a, p) { return a + p.ok; }, 0) };
      if (this.status === 'raid' && this.rd.r) { var R = this.rd; return { h: l.filter(function (p) { return R.score(p.id) > 0; }).sort(function (a, b) { return R.score(b.id) - R.score(a.id); }).slice(0, 3).map(function (p) { return [p.n, p.s]; }) }; } return 0;
    },
    /* 다음 군단으로: 학생들은 그대로 대기실에 남는다 */
    next: function (bo, ease) { this.cfg.stage = Math.min(5, this.cfg.stage + 1); this.cfg.bo = bo; this.cfg.ease = ease; this.reset(); },
    reset: function () { this.status = 'lobby'; this.result = null; this.sim = new MW.Sim({ id: this.sim.id, fid: this.sim.fid }); this.nx = null; this.on('status'); },
    tick: function (dt) {
      if (this.status === 'count') { this.count -= dt; if (this.count <= 0) { this.status = 'play'; this.on('status'); } return; }
      if (this.status === 'pause' && this.pause > 0) { this.pause -= dt; if (this.pause <= 0) { this.status = 'play'; this.on('status'); } return; }
      if (this.status === 'raid') { this.racc = Math.min(2, (this.racc || 0) + dt); while (this.racc >= .05) { this.rd.step(.05); this.racc -= .05; } return; }
      if (this.status !== 'play') return; this.left -= dt; this.acc = Math.min(2, this.acc + dt); while (this.acc >= .05) { this.sim.step(.05); this.acc -= .05; }
      var self = this; this.sim.ev.splice(0).forEach(function (e) { if (e[0] === 'guard') { self.log(self.cfg.names[e[1]] + ' 성에 보호막! 지금 막아요!', e[1]); self.on('guard', e); return; } self.log(MW.LANE[e[2]] + '길 ' + (e[3] ? '바깥' : '안쪽') + ' 탑이 무너졌다!', 1 - e[1]); self.on('tower', e); });
      var r = this.left / (this.cfg.min * 60), ru = r < MW.RUSH[1] ? 3 : r < MW.RUSH[0] ? 2 : 1; if (ru !== this.sim.rush) { this.sim.rush = ru; if (ru > 1) { this.log(ru === 2 ? '돌격 시간! 탑과 성이 약해졌다!' : '마지막 돌격! 탑과 성이 더 약해졌다!', 0); this.on('rush', ru); } }
      if (this.ai()) this.waves(dt); if (this.sim.hp[0] <= 0 || this.sim.hp[1] <= 0 || this.left <= 0) this.finish();
    },
    /* 컴퓨터 편: 다음에 어느 길로 올지 미리 알려 주고(작전 시간), 우리 탑이 약한 길을 자주 노린다 */
    /* 큰 반(9명부터 조금씩, 12명부터 다) 협동전: 상대 병사 수가 우리 반이 별을 모으는 빠르기를 따라간다. 잘 푸는 반은 싱겁지 않게, 천천히 푸는 반은 막히지 않게 */
    fit: function () {
      var F = MW.FIT, l = this.live(0), n = l.length, w = this.cfg.mode === 'coop' ? Math.max(0, Math.min(1, (n - 8) / 4)) : 0; if (!w) return 1; var el = (this.cfg.min * 60 - this.left) / 60, g = l.reduce(function (a, p) { return a + (p.got || 0); }, 0) / n;
      return 1 + w * (Math.max(F[2], Math.min(F[3], F[4][this.cfg.stage - 1] * Math.pow((g + F[0] * .5) / (el + .5) / F[0], F[1]))) - 1);
    },
    plan: function (wait) {
      var c = this.cfg, st = this.stage || D.coopStage(c.stage), el = c.min * 60 - this.left, n = Math.max(1, this.list(0).length), self = this, l = Math.floor(Math.random() * 3);
      if (Math.random() < .35) { var w = [0, 1, 2].map(function (i) { var t = self.sim.tw[0][i]; return t[0] + t[1]; }); l = w.indexOf(Math.min.apply(0, w)); }
      else if (Math.random() < .3) { w = [0, 1, 2].map(function (i) { return self.sim.u.reduce(function (a, u) { return a + (u.s === 0 && u.l === i ? u.hp : 0); }, 0); }); l = w.indexOf(Math.max.apply(0, w)); }   /* 몰려오는 길 막기 */
      if (this.nx && l === this.nx.l && Math.random() < .5) l = (l + 1 + Math.floor(Math.random() * 2)) % 3;
      var k, L = [], pool, sum, solo = c.mode === 'solo', ramp = 1 + Math.min(1, el / (c.min * 60)) * (solo ? .9 : .7); pool = []; sum = 0; st.waves.forEach(function (x, i) { if (i <= self.wave) for (k = 0; k < x.n; k++) { pool.push(x.t); sum += MW.UNITS[x.t].cost || 60; } });
      /* 군단의 힘은 '별 예산'으로 정한다. 비싼 캐릭터가 나오는 단계는 수가 줄어 단계별 난이도가 고르게 오른다 */
      var num = (1 - .05 * (c.ease || 0)) * (solo ? MW.WAVE[0][c.stage - 1] : MW.WAVE[1][c.stage - 1] * this.fit() * 7.2 * Math.pow(n / 8, MW.WAVE[2])) * ramp * (st.waveInterval / 8000) * pool.length / sum + (this.carry || 0), cnt = num < -1 ? 0 : Math.floor(num); this.carry = num - cnt; if (!cnt && num >= -1) { cnt = 1; this.carry -= 1; }
      for (k = 0; k < Math.min(cnt, 40); k++) L.push(pool[Math.floor(Math.random() * pool.length)]);
      this.nx = { l: l, t: wait, u: L };
    },
    waves: function (dt) {
      var c = this.cfg, st = this.stage || D.coopStage(c.stage), n = Math.max(1, this.list(0).length), self = this, el = c.min * 60 - this.left; if (!this.nx) this.plan(4); this.nx.t -= dt; if (this.nx.t > 0) return;
      this.sim.lv[1] = c.mode === 'solo' ? 1 + Math.floor(el / 90) : Math.min(14, 1 + Math.floor(el / (c.min * 60) * 7)); var main = this.nx.l; this.wave++;
      this.nx.u.forEach(function (t, i) { var u = self.sim.add(1, t, i > 0 && i % 4 === 3 ? (main + 1 + i % 2) % 3 : main, '', '', 0), z = 1 - .08 * (c.ease || 0); u.hp *= z; u.mx *= z; u.atk *= z; });
      this.plan(st.waveInterval / 1000 * (c.mode === 'solo' ? 1.25 : 1));
    },
    snap: function () { var v = this.sim, fw = this.fw, x = this.nx, d = this.status === 'raid' ? this.rd : null; return { k: 's', s: this.status, l: Math.ceil(this.status === 'pause' ? this.pause : this.status === 'count' ? this.count : this.left), t: Math.ceil(this.left), c: [v.hp[0], v.max[0], v.hp[1], v.max[1]].map(Math.round), w: v.walls(), ru: v.rush, sh: v.sh, ul: v.ul, fx: v.fx.filter(function (f) { return v.t - f[6] < (fw || 2.5); }).map(function (f) { return f.slice(0, 6); }), lv: v.lv, xp: this.xpp.map(function (q) { return +q.toFixed(2); }), sc: [Math.round(v.score(0)), Math.round(v.score(1))], n: [this.live(0).length, this.live(1).length], gd: v.gd.map(Math.ceil), f: this.feed.slice(-3), r: this.result, nx: x && this.ai() ? [x.l, Math.max(0, Math.ceil(x.t)), MW.TY.indexOf(x.u[0] || 'bear'), x.u.length] : 0, u: d ? d.units() : v.pack(), rd: d ? d.pack() : 0 }; },
    info: function () { var c = this.cfg; return { k: 'i', mode: c.mode, names: c.names, keys: c.keys, cap: c.cap, map: c.map, pick: c.pick, stage: c.stage, min: c.min, eq: c.eq ? 1 : 0, marks: MW.marksOf ? MW.marksOf(c) : 0, v: MW.VER || 0 }; },
    me: function (p) { var self = this; return { k: 'm', q: p.seq, s: p.s, n: p.n, g: p.g, ok: p.ok, no: p.no, st: p.st, best: p.best, sm: p.sm, lv: p.lv, sk: p.skn || 0, cd: MW.SKO.map(function (k) { return Math.max(0, +(((p.cd || {})[k] || 0) - self.sim.t).toFixed(1)); }), d: Math.round(this.sim.dmg[p.id] || 0), x: +(this.status === 'raid' ? this.rd.boost(p) : this.fair(p.s) * this.boost(p)).toFixed(2), h: this.rd && this.status === 'raid' ? Math.round(this.rd.d[p.id] || 0) : 0, sh: this.rd && this.status === 'raid' ? this.rd.s[p.id] || 0 : 0 }; },
    save: function () { var v = this.sim; return { v: 3, mq: this.mq, rd: this.status === 'raid' && this.rd && !this.rd.r ? this.rd.save() : null, tb: this.tb, at: Date.now(), code: this.code, cfg: this.cfg, P: this.P, status: this.status, left: this.left, xp: this.xp, ultLeft: this.ultLeft, toLeft: this.toLeft, sim: { max: v.max, hp: v.hp, tm: v.tm, tw: v.tw, guard: v.guard, lv: v.lv, gd: v.gd, gn: v.gn, pace: v.pace, dmg: v.dmg, id: v.id, fid: v.fid, ul: v.ul }, wave: this.wave, result: this.result, u: v.u.map(function (a) { return [a.s, a.t, a.l, a.o, a.n, a.x, a.hp, a.mx, a.atk, a.k]; }) }; },
    restore: function (d) { var self = this, v = d.sim; this.tb = d.tb; this.cfg = d.cfg; this.P = d.P; this.left = d.left; this.xp = d.v >= 3 ? d.xp : v.lv.map(function (x) { return x - 1; }); this.ultLeft = d.ultLeft; this.toLeft = d.toLeft; this.result = d.result; this.wave = d.wave || 0; this.stage = D.coopStage(d.cfg.stage); Object.keys(this.P).forEach(function (k) { self.P[k].cd = {}; self.P[k].seen = Date.now(); }); this.sim = new MW.Sim({ castle: v.max, tower: v.tm, guard: v.guard, pace: v.pace, id: v.id + 50, fid: (v.fid || 0) + 50 }); ['hp', 'tw', 'lv', 'dmg', 'ul', 'gd', 'gn'].forEach(function (k) { if (v[k]) self.sim[k] = v[k]; }); d.u.forEach(function (a) { var x = self.sim.add(a[0], a[1], a[2], a[3], a[4], 0); x.x = a[5]; x.hp = a[6]; x.mx = a[7]; x.atk = a[8]; x.k = a[9]; }); this.status = d.status === 'play' || d.status === 'count' ? 'pause' : d.status === 'raid' ? d.rd && d.rd.q && MW.Raid ? 'raid' : 'lobby' : d.status; this.mq = d.mq; if (this.status === 'raid') this.rd = new MW.Raid(this, d.rd.k, d.rd.w, d.rd); if (this.status === 'pause') { this.pause = 0; this.pauseBy = -1; } }
  };
  MW.Host = Host;
})(typeof window !== 'undefined' ? window.MW : globalThis.MW);
