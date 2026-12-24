/* 배틀수학 — 자동 중계: 싸움이 큰 곳, 위험한 탑과 성, 친구들이 많이 모인 곳을 골라 큰 화면 카메라로 비추고 한 줄 해설을 보여 준다 */
(function (MW) {
  'use strict';
  var L3 = MW.LANE, NEAR = .1;
  function sum(a) { return a.reduce(function (n, u) { return n + Math.max(1, Math.round(u.k)); }, 0); }
  /* V: 전장 화면(없어도 된다), box: 해설 자리, names: 두 팀 이름, h: 방장(두 번째 큰 화면에는 없다) */
  function Cast(V, box, names, h) { this.V = V; this.box = box; this.names = names; this.h = h; this.on = true; this.reset(); }
  Cast.prototype = {
    reset: function () { this.now = null; this.begun = 0; this.close = 0; this.used = {}; this.said = {}; this.prev = null; this.wait = []; this.line = 0; this.talk(null); this.aim(null); },
    set: function (on) { this.on = on; if (this.V) this.V.auto = on; if (!on) { this.now = null; this.talk(null); } this.aim(null); },
    aim: function (l, x) { if (!this.V) return; var p = l === null || l === undefined ? null : window.MWLanes.at(l, x); this.V.shot = p ? { x: p.x, z: p.z, l: l } : null; },
    talk: function (a) { var b = this.box; if (!b) return; var k = a ? a.join('|') : ''; if (b._k === k) return; b._k = k; b.hidden = !a; if (!a) return; b.innerHTML = '<b class="o"></b><span></span>'; b.firstChild.textContent = a[0]; b.lastChild.textContent = a[1]; },
    /* 이름은 아직 덜 불린 친구부터: 누구나 한 번씩 중계에 나온다 */
    call: function (us, n) {
      var said = this.said, seen = {}, l = []; us.forEach(function (u) { if (u.n && !seen[u.n]) { seen[u.n] = 1; l.push(u); } }); l.sort(function (a, b) { return (said[a.n] || 0) - (said[b.n] || 0) || b.k - a.k; });
      /* 두 팀을 번갈아 */
      var t = [l.filter(function (u) { return !u.s; }), l.filter(function (u) { return u.s; })], o = []; while (o.length < n && (t[0].length || t[1].length)) { if (t[0].length) o.push(t[0].shift().n); if (o.length < n && t[1].length) o.push(t[1].shift().n); } o.forEach(function (x) { said[x] = (said[x] || 0) + 1; }); return o.join(', ');
    },
    place: function (l, x) { var N = this.names; return L3[l] + ' 길 ' + (x < .2 ? N[0] + ' 성 앞' : x < .42 ? N[0] + ' 쪽' : x <= .58 ? '다리' : x <= .8 ? N[1] + ' 쪽' : N[1] + ' 성 앞'); },
    /* 한 길에서 캐릭터가 가장 많이 몰린 자리 */
    knot: function (us, l, at) {
      var a = us.filter(function (u) { return u.l === l; }), best = null; a.forEach(function (c) { if (at !== undefined && Math.abs(c.x - at) > .16) return; var g = a.filter(function (u) { return Math.abs(u.x - c.x) <= NEAR; }), b = g.filter(function (u) { return !u.s; }), r = g.filter(function (u) { return u.s; }), n = [sum(b), sum(r)], v = 3 * Math.min(b.length, r.length) + g.length; if (!best || v > best.v) best = { l: l, x: g.reduce(function (s, u) { return s + u.x; }, 0) / g.length, us: g, n: n, c: [b.length, r.length], v: v }; }); return best;
    },
    /* 비출 만한 곳들에 점수를 매긴다 */
    spots: function (s, us) {
      var o = [], N = this.names, self = this;
      [0, 1, 2].forEach(function (l) {
        var k = self.knot(us, l); if (!k) return; var both = Math.min(k.c[0], k.c[1]) > 0; k.kind = both ? 'fight' : 'crowd'; if (!both) k.v = k.us.length * .8; if (k.us.length >= 3) o.push(k);
        [0, 1].forEach(function (d) {
          var w = s.w[d][l], i = w[1] > 0 ? 1 : w[0] > 0 ? 0 : -1; if (i < 0) return; var tx = MW.TT[d][i], foe = us.filter(function (u) { return u.l === l && u.s !== d && Math.abs(u.x - tx) < NEAR; }); if (foe.length && w[i] <= 45) o.push({ kind: 'tower', l: l, x: tx, us: foe, v: 9 + (45 - w[i]) / 6 + foe.length * .5, d: d, i: i, hp: w[i] });
        });
      });
      [0, 1].forEach(function (d) {
        if (s.w[d].filter(function (t) { return t[0] + t[1] <= 0; }).length < 2 || s.c[d * 2] <= 0) return; var foe = us.filter(function (u) { return u.s !== d && (d ? 1 - u.x : u.x) < .14; }); if (foe.length < 2) return; var hp = Math.ceil(s.c[d * 2] / s.c[d * 2 + 1] * 100), n = [0, 0, 0]; foe.forEach(function (u) { n[u.l]++; }); o.push({ kind: 'castle', l: n.indexOf(Math.max.apply(0, n)), x: d ? .94 : .06, us: foe, v: 13 + (100 - hp) / 8, d: d, hp: hp });
      });
      return o;
    },
    words: function (q, s) {
      var N = this.names, n = q.n, who = this.call(q.us, 4), w = who ? who + ' 출동!' : '';
      if (q.kind === 'tower') return [N[q.d] + ' ' + L3[q.l] + ' 길 ' + (q.i ? '바깥' : '안쪽') + ' 탑이 위험해요!', '탑 체력 ' + q.hp + '%' + (who ? ' · 공격하는 친구 ' + who : '')];
      if (q.kind === 'castle') return [N[q.d] + ' 성이 공격받고 있어요!', '성 체력 ' + q.hp + '%' + (who ? ' · 공격하는 친구 ' + who : '')];
      if (q.kind === 'crowd') { var d = q.c[1] ? 1 : 0; return [N[d] + ', ' + L3[q.l] + ' 길로 돌격!', '캐릭터 ' + n[d] + '명' + (w ? ' · ' + w : '')]; }
      var t = n[0] + n[1], big = n[0] > n[1] * 2.5 ? 0 : n[1] > n[0] * 2.5 ? 1 : -1; var home = big === 0 ? q.x < .42 : q.x > .58; return [big >= 0 ? this.place(q.l, q.x) + ', ' + N[big] + (home ? ' 힘을 모아 막는 중!' : ' 총공격!') : this.place(q.l, q.x) + (t >= 16 ? ' 대격돌!' : t >= 8 ? ' 큰 싸움!' : ' 맞대결!'), N[0] + ' ' + n[0] + ' 대 ' + n[1] + ' ' + N[1] + (w ? ' · ' + w : '')];
    },
    /* 전체 화면일 때: 점수, 뜨거운 친구, 빈 길 같은 이야깃거리를 돌아가며 */
    wide: function (s, us) {
      var N = this.names, a = s.sc[0], b = s.sc[1], d = Math.abs(a - b), up = a > b ? 0 : 1, sc = N[0] + ' ' + a + ' 대 ' + b + ' ' + N[1], o = [], h = this.h, coop = h && h.ai(); o.push(d < 5 ? ['막상막하! 누가 먼저 앞서 갈까요?', sc] : [N[up] + (d > 25 ? ', 크게 앞서는 중!' : ', 조금 앞서는 중!'), sc + (coop && up ? ' · 힘을 모아요!' : coop ? '' : ' · ' + N[1 - up] + ', 아직 역전할 수 있어요!')]);
      if (h) { var P = h.live(), hot = P.filter(function (p) { return p.st >= 4; }).sort(function (x, y) { return y.st - x.st; }), said = this.said; hot = hot.slice(0, 6).sort(function (x, y) { return (said['*' + x.n] || 0) - (said['*' + y.n] || 0); })[0]; if (hot) o.push([hot.n + ', 지금 ' + hot.st + '연속 정답!', N[hot.s] + '의 뜨거운 친구예요', hot.n]); var ok = P.reduce(function (n, p) { return n + p.ok; }, 0); if (ok >= 20) o.push(['우리 모두 함께 맞힌 문제 ' + ok + '개!', '한 문제 한 문제가 힘이 돼요']); }
      var c = [0, 1, 2].map(function (l) { return us.filter(function (u) { return u.l === l; }); }), n = c.map(sum), m = n.indexOf(Math.max.apply(0, n)); if (n[m] >= 6) o.push(['지금 가장 붐비는 곳은 ' + L3[m] + ' 길!', L3.map(function (x, l) { return x + ' ' + n[l] + '명'; }).join(' · ')]);
      [0, 1].forEach(function (d) { if (coop && d) return; for (var l = 0; l < 3; l++) { var mine = c[l].filter(function (u) { return u.s === d; }).length; if (!mine && c[l].length >= 3) { o.push([N[d] + ', ' + L3[l] + ' 길이 비었어요!', '누가 막으러 가 볼까요?']); break; } } });
      var r = o[this.line++ % o.length]; if (r[2]) this.said['*' + r[2]] = (this.said['*' + r[2]] || 0) + 1; return [r[0], r[1]];
    },
    /* 갑자기 생긴 큰일: 하던 것을 멈추고 바로 비춘다 */
    news: function (s, us) {
      var p = this.prev, N = this.names, e = null, sc = N[0] + ' ' + s.sc[0] + ' 대 ' + s.sc[1] + ' ' + N[1]; this.prev = { w: s.w, gd: s.gd || [0, 0], ru: s.ru, ul: (s.ul || [0])[0] }; if (!p) return null;
      if (this.prev.ul !== p.ul) return { all: 1, t: [N[s.ul[1]] + ' 별똥별!', '하늘에서 별이 쏟아져요'] }; if (s.ru > p.ru) return { all: 1, t: [s.ru > 2 ? '마지막 돌격!' : '돌격 시간!', '탑과 성이 약해졌어요. 지금이 기회!'] };
      [0, 1].forEach(function (d) { if (this.prev.gd[d] > 0 && !p.gd[d]) e = { l: 1, x: d ? .93 : .07, t: [N[d] + ' 성에 보호막!', this.prev.gd[d] + '초 동안 성을 지켜 줘요. 지금 힘을 모아요!'] }; if (e) return; for (var l = 0; l < 3; l++) for (var k = 0; k < 2; k++) if (p.w[d][l][k] > 0 && s.w[d][l][k] <= 0) e = { l: l, x: MW.TT[d][k], t: [N[d] + ' ' + L3[l] + ' 길 ' + (k ? '바깥' : '안쪽') + ' 탑이 무너졌어요!', sc] }; }, this); return e;
    },
    /* 상태를 받을 때마다 부른다. now: 초 */
    update: function (s, now) {
      if (!this.on) return; if (s.s === 'pause') return; if (s.s !== 'play' || s.rd) { if (this.now) this.reset(); return; }
      var us = MW.unpackU(s.u), q = this.now, e = this.news(s, us), self = this; if (e) { e.t0 = now; this.wait.push(e); } e = null;
      /* 화면이 바뀐 지 2.5초는 지나야 다음으로 넘어간다. 그동안 생긴 큰일은 줄을 세워 둔다 */
      if (!q || now - q.t >= 2.5) { this.wait = this.wait.filter(function (w) { return now - w.t0 < 9; }); e = this.wait.shift(); }
      if (e) { this.now = { news: 1, t: now, end: now + 5, all: e.all }; this.close = e.all ? 0 : this.close + 1; this.talk(e.t); if (e.all) this.aim(null); else this.aim(e.l, e.x); return; }
      if (q && now < q.end) { if (q.spot && !q.news) { var k = this.knot(us, q.spot.l, q.x); if (k && (q.spot.kind === 'fight' || q.spot.kind === 'crowd')) { q.x += Math.max(-.02, Math.min(.02, k.x - q.x)); this.aim(q.spot.l, q.x); } else if (!k && now - q.t > 3) q.end = now; } return; }
      var best = null; if (q && this.close < 2) this.spots(s, us).forEach(function (o) { var id = o.kind[0] + o.l + (o.d === undefined ? '' : o.d), ago = now - (self.used[id] === undefined ? -99 : self.used[id]), la = q.spot && q.spot.l === o.l ? .6 : 1, v = o.v * la * (ago < 14 ? .45 : ago < 28 ? .75 : 1); if (!best || v > best.r) { best = o; best.r = v; best.id = id; } });
      if (best && best.r >= 2.4) { this.used[best.id] = now; this.close++; this.now = { spot: best, x: best.x, t: now, end: now + 7 }; this.aim(best.l, best.x); this.talk(this.words(best, s)); }
      else { this.close = 0; this.now = { all: 1, t: now, end: now + (q ? 5.5 : 7) }; this.aim(null); this.talk(q || this.begun || us.length > 8 || s.sc[0] + s.sc[1] < 200 ? this.wide(s, us) : ['전투 시작!', this.names[0] + ' 대 ' + this.names[1]]); this.begun = 1; }
    }
  };
  MW.Cast = Cast;
})(window.MW);
