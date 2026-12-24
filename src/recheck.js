/* 검산기 2 — think.js 의 생각하는 문제·움직이는 문제·특공 문제를 '글에 적힌 것만' 보고 처음부터 다시 푼다.
   만드는 쪽의 계산은 하나도 쓰지 않는다. 멀쩡하면 '' 를, 이상하면 까닭을 돌려준다. */
(function (g) {
  'use strict';
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function Q(n, d) { if (d < 0) { n = -n; d = -d; } var k = gcd(n, d); return [n / k, d / k]; }
  function eq(a, b) { return !!a && !!b && a[0] === b[0] && a[1] === b[1]; }
  function cmp(a, b) { return a[0] * b[1] - b[0] * a[1]; }
  /* 수 하나 읽기: 12, 1,234, 0.35, 3/4, 1 3/4 */
  function one(s) { s = String(s).trim().replace(/(\d),(?=\d{3})/g, '$1'); var m; if ((m = /^(\d+) (\d+)\/(\d+)$/.exec(s))) return Q(+m[1] * m[3] + +m[2], +m[3]); if ((m = /^(\d+)\/(\d+)$/.exec(s))) return +m[2] ? Q(+m[1], +m[2]) : null; if ((m = /^(\d+)(?:\.(\d+))?$/.exec(s))) { var p = Math.pow(10, (m[2] || '').length); return Q(+(m[1] + (m[2] || '')), p); } return null; }
  /* 식 계산: 괄호 → 곱셈·나눗셈 → 덧셈·뺄셈 (분수로 정확히) */
  function ev(s) {
    var T = String(s).replace(/(\d),(?=\d{3})/g, '$1').match(/\d+ \d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?|[+\-×÷()]/g), i = 0; if (!T) return null;
    function f() { if (T[i] === '(') { i++; var v = e(); if (T[i++] !== ')') return null; return v; } return one(T[i++] || ''); }
    function t() { var a = f(); while (a && (T[i] === '×' || T[i] === '÷')) { var o = T[i++], b = f(); if (!b || (o === '÷' && !b[0])) return null; a = o === '×' ? Q(a[0] * b[0], a[1] * b[1]) : Q(a[0] * b[1], a[1] * b[0]); } return a; }
    function e() { var a = t(); while (a && (T[i] === '+' || T[i] === '-')) { var o = T[i++], b = t(); if (!b) return null; a = Q(a[0] * b[1] + (o === '+' ? 1 : -1) * b[0] * a[1], a[1] * b[1]); } return a; }
    var r = e(); return i === T.length ? r : null;
  }
  /* 등식이 맞는가: "3 + 4 = 7", "17 ÷ 5 = 3 … 2", "4 : 6 = 2 : 3" */
  function holds(s) {
    var p = s.split(' = '), m; if (p.length !== 2) return false; if ((m = /^(\d+) … (\d+)$/.exec(p[1]))) { var d = /^(\d+) ÷ (\d+)$/.exec(p[0]); return !!d && +d[1] === d[2] * m[1] + +m[2] && +m[2] < +d[2]; }
    if (/:/.test(s)) { var a = p[0].split(' : ').map(Number), b = p[1].split(' : ').map(Number); return a[0] * b[1] === a[1] * b[0]; } return eq(ev(p[0]), ev(p[1]));
  }
  function fill(q, v) { var i = 0; return q.replace(/□/g, function () { return v[i++]; }); }
  /* 수 카드 식의 채점. 답이 여러 개일 수 있어서 식을 직접 계산한다 */
  function cardsOK(t, idx) { if (idx.length !== t.eq.split('□').length - 1 || idx.some(function (x, i) { return x === null || x === undefined || idx.indexOf(x) !== i; })) return false; var s = fill(t.eq, idx.map(function (i) { return t.cards[i]; })), n = s.split(' = ')[0]; if (/ - /.test(n) && !/[(×]/.test(n)) { var m = n.split(' - ').map(Number); if (m[0] < m[1]) return false; } return holds(s); }
  function clockT(s) { var m = /^(\d+)시(?: (\d+)분)?$/.exec(s); return m ? (m[1] % 12) * 60 + (+m[2] || 0) : null; }
  function dur(s) { var m = /^(?:(\d+)시간)? ?(?:(\d+)분)?$/.exec(s); return m ? (+m[1] || 0) * 60 + (+m[2] || 0) : null; }
  function touch(p) {
    var t = p.touch, m, v;
    if (t.type === 'line') {
      if ((m = /^(?:선 위에서|수직선에서) (.+?)의 자리를 눌러요\.$/.exec(p.q)) && !/값|반올림/.test(m[1])) v = one(m[1]); else if ((m = /^수직선에서 (.+)의 값이 있는 자리를 눌러요\.$/.exec(p.q))) v = ev(m[1]); else if ((m = /^(\d+)[을를] 반올림하여 (백|천)의 자리까지 나타낸 수의 자리를 눌러요\.$/.exec(p.q))) { var u = m[2] === '백' ? 100 : 1000; v = [Math.floor((+m[1] + u / 2) / u) * u, 1]; } else return '처음 보는 문장';
      var a = one(t.lab[0]), b = one(t.lab[1]); if (!v || !a || !b) return '수를 읽을 수 없음'; var k = Q((v[0] * a[1] - a[0] * v[1]) * b[1] * a[1] * t.n, v[1] * a[1] * (b[0] * a[1] - a[0] * b[1])); if (k[1] !== 1) return '눈금 위의 수가 아님'; if (k[0] < 0 || k[0] > t.n) return '선 밖의 수'; if (k[0] !== t.at) return '자리가 다름'; return eq(one(p.ans), v) ? '' : '정답 글이 다름';
    }
    if (t.type === 'color') {
      var r; if ((m = /^별을 (\d+)개 색칠해요\.$/.exec(p.q))) r = [+m[1], 1]; else if ((m = /^(\d+)[와과] (\d+)[을를] 모은 수만큼 별을 색칠해요\.$/.exec(p.q))) r = [+m[1] + +m[2], 1]; else if ((m = /^(\d+)의 (\d+)배만큼 별을 색칠해요\.$/.exec(p.q))) r = [m[1] * m[2], 1];
      else if ((m = /^(\d+)의 (\d+\/\d+)만큼 별을 색칠해요\.$/.exec(p.q))) { if (+m[1] !== t.n) return '전체 수가 다름'; r = ev(m[1] + ' × ' + m[2]); } else if ((m = /^(.+)만큼 별을 색칠해요\.$/.exec(p.q))) { r = ev(m[1]); if (/×/.test(m[1]) && parseInt(m[1], 10) !== t.n) return '전체 수가 다름'; }
      else if ((m = /^전체의 (\d+)%만큼 색칠해요\.$/.exec(p.q))) r = Q(m[1] * t.n, 100); else if ((m = /^전체를 1이라고 할 때 (0\.\d)만큼 색칠해요\.$/.exec(p.q))) { r = one(m[1]); r = Q(r[0] * t.n, r[1]); } else if ((m = /^전체의 (.+)만큼 색칠해요\.$/.exec(p.q))) { r = ev(m[1]); r = r && Q(r[0] * t.n, r[1]); } else return '처음 보는 문장';
      if (!r || r[1] !== 1) return '칸 수가 딱 떨어지지 않음'; if (r[0] < 1 || r[0] > t.n) return '칸 수가 넘침'; if (r[0] !== t.k) return '칸 수가 다름'; return new RegExp('(^|중 )' + r[0] + '칸$').test(p.ans) ? '' : '정답 글이 다름';
    }
    if (t.type === 'clock') {
      if ((m = /^시곗바늘을 돌려 (\d+시(?: \d+분)?)[을를] 만들어요\.$/.exec(p.q))) v = clockT(m[1]); else if ((m = /^시곗바늘을 돌려 (\d+시) (\d+)분 전을 만들어요\.$/.exec(p.q))) v = clockT(m[1]) - m[2]; else if ((m = /^(\d+시(?: \d+분)?)에서 (.+) (뒤|전)의 시각을 만들어요\.$/.exec(p.q))) { var d = dur(m[2]); if (!d) return '시간을 읽을 수 없음'; v = clockT(m[1]) + (m[3] === '뒤' ? d : -d); } else return '처음 보는 문장';
      v = (v + 720) % 720; if (v % t.st) return '바늘이 갈 수 없는 자리'; if ((t.h % 12) * 60 + t.m !== v || clockT(p.ans) !== v) return '시각이 다름'; return v === 0 ? '처음부터 맞춰져 있음' : '';
    }
    if (t.type === 'cards') {
      var s = {}, c = t.cards; if (c.some(function (x) { if (s[x] || !(x > 0)) return true; s[x] = 1; })) return '카드가 이상함'; var sol = p.ans, use = sol.split(' = ')[0].match(/\d+/g).map(Number); if (/\) ÷ 3$/.test(sol.split(' = ')[0])) use.pop(); if (!cardsOK(t, use.map(function (x) { return c.indexOf(x); }))) return '보여 줄 답이 틀림';
      var R = t.eq.split(' = ')[1]; if ((m = /답이 (\d+)[이가] 되는/.exec(p.q)) && m[1] !== R || (m = /값이 (\d+)[이가] 되는/.exec(p.q)) && m[1] !== R || (m = /평균이 (\d+)[이가] 되/.exec(p.q)) && m[1] !== R || (m = /으로 (\d+ : \d+)[와과] 비율/.exec(p.q)) && m[1] !== R) return '문제와 식이 다름'; return /답이|값이|평균이|비율이/.test(p.q) ? '' : '처음 보는 문장';
    }
    return '모르는 종류';
  }
  /* 특공 문제: 이야기를 식으로 바꾼다 */
  var S = [
    [/^적 \S+?[이가] (\d+)마리 있는데 (\d+)마리가 더 왔어요\. 적은 모두 몇 마리일까요\?$/, '$1 + $2'], [/^적 \S+?[이가] (\d+)마리 왔어요\. (\d+)마리를 물리치면 몇 마리가 남을까요\?$/, '$1 - $2'], [/^적 \S+?[이가] (\d+)마리 왔어요\. 위 길에서 (\d+)마리, 아래 길에서 (\d+)마리를 물리치면 몇 마리가 남을까요\?$/, '$1 - $2 - $3'],
    [/^적 \S+의 체력은 ([\d.]+)(?:이에요|예요)\. ([\d.]+)만큼 깎으면 (?:체력은 얼마가 될까요|얼마가 남을까요)\?$/, '$1 - $2'], [/^적 \S+의 체력은 (\d+)인데 (\d+)만큼 더 늘었어요\. 체력은 얼마가 되었을까요\?$/, '$1 + $2'], [/^적 \S+?[이가] (\d+)마리씩 (\d+)줄로 몰려와요\. 적은 모두 몇 마리일까요\?$/, '$1 × $2'],
    [/^적 \S+의 체력은 (\d+)(?:이에요|예요)\. 한 번에 ([\d.]+)씩 깎으면 몇 번 만에 쓰러질까요\?$/, '$1 ÷ $2', 1], [/^적 \S+의 체력이 전체의 (\d+\/\d+)만큼 남았어요\. 전체의 (\d+\/\d+)만큼 더 깎으면 전체의 얼마가 남을까요\?$/, '$1 - $2'],
    [/^우리 편이 한 번에 (\d+)씩 (\d+)번 때리고, 번개로 (\d+)만큼 더 깎았어요\. 적 \S+의 체력을 모두 얼마나 깎았을까요\?$/, '$1 × $2 + $3'], [/^적 \S+의 체력은 (\d+)(?:이에요|예요)\. 번개로 체력의 (\d+\/\d+)만큼 깎았어요\. 얼마나 깎았을까요\?$/, '$1 × $2'], [/^적 \S+에게 한 번에 ([\d.]+)씩 (\d+)번 때렸어요\. 체력을 모두 얼마나 깎았을까요\?$/, '$1 × $2'],
    [/^적 세 마리의 체력이 (\d+), (\d+), (\d+)(?:이에요|예요)\. 체력의 평균은 얼마일까요\?$/, '($1 + $2 + $3) ÷ 3'], [/^적 \S+의 체력은 (\d+)(?:이에요|예요)\. 메테오가 체력의 (\d+)%를 깎았어요\. 얼마나 깎았을까요\?$/, '$1 × $2 ÷ 100'], [/^적 \S+의 체력 ([\d.]+)[을를] (\d+)번 만에 똑같이 나누어 깎으려고 해요\. 한 번에 얼마씩 깎아야 할까요\?$/, '$1 ÷ $2'],
    [/^번개 (\d+)번으로 적 \S+의 체력을 (\d+)만큼 깎아요\. 같은 번개 (\d+)번이면 체력을 얼마나 깎을까요\?$/, '$2 × $3 ÷ $1']
  ];
  function story(q) {
    var i, m, a, b, k; for (i = 0; i < S.length; i++) if ((m = S[i][0].exec(q))) { var v = ev(S[i][1].replace(/\$(\d)/g, function (_, d) { return m[+d]; })); return S[i][2] && v ? [Math.ceil(v[0] / v[1]), 1] : v; }
    if ((m = /^우리 탑은 (\d+)초마다, 적 \S+?[은는] (\d+)초마다 공격해요\. 지금 함께 공격했다면 몇 초 뒤에 다시 함께 공격할까요\?$/.exec(q))) { a = +m[1]; b = +m[2]; for (k = a; k % b; k += a); return [k, 1]; }
    if ((m = /^곰 (\d+)마리와 토끼 (\d+)마리를 남김없이 똑같이 나누어 팀을 만들어요\. 팀은 가장 많이 몇 팀까지 만들 수 있을까요\?$/.exec(q))) { for (k = Math.min(+m[1], +m[2]); m[1] % k || m[2] % k; k--); return [k, 1]; } return null;
  }
  function extra(p) {
    try {
      if (/undefined|NaN|null|Infinity/.test(p.q + p.hint + p.ans + JSON.stringify(p.choices || p.touch || ''))) return '글자가 깨짐'; if (p.kind === 'touch') return touch(p);
      var m, c = p.choices, t = c && c.map(function (x) { return x.t; }); if (c && (c.length < 2 || t.some(function (x, i) { return t.indexOf(x) !== i; }))) return '보기가 겹침';
      if (p.q === '누가 잘못 계산했을까요?') { var w = t.map(function (x) { return !holds(x.replace(/^\S+: /, '')); }); if (w.filter(Boolean).length !== 1) return '틀린 친구가 한 명이 아님'; if (!holds(p.sol.replace('바르게 계산하면 ', '').replace(/(이에요|예요)\.$/, ''))) return '풀이가 틀림'; return w[p.ans] ? '' : '정답이 다름'; }
      if ((m = /^(.+)의 값은 어느 수에 가장 가까울까요\?$/.exec(p.q))) { var v = ev(m[1]), z = v[0] / v[1], d = t.map(function (x) { var n = one(x); return Math.abs(n[0] / n[1] - z); }), o = d.slice().sort(function (a, b) { return a - b; }); if (o[0] * 1.6 > o[1]) return '두 보기가 비슷하게 가까움'; return d.indexOf(o[0]) === p.ans ? '' : '정답이 다름'; }
      if (p.q === '체력이 가장 낮은 적을 먼저 잡아요. 누구일까요?') { var h = t.map(function (x) { return +/체력 (\d+)$/.exec(x)[1]; }), lo = Math.min.apply(0, h); if (h.filter(function (x) { return x === lo; }).length !== 1) return '가장 낮은 적이 둘'; return h.indexOf(lo) === p.ans ? '' : '정답이 다름'; }
      var r = story(p.q); if (!r) return '처음 보는 문장'; if (p.kind === 'num') return r[1] === 1 && r[0] >= 0 && r[0] < 100000 && r[0] === +p.ans ? '' : '답이 다름'; var ok = t.map(function (x) { return eq(one(x), r); }); if (ok.filter(Boolean).length !== 1) return '맞는 보기가 ' + ok.filter(Boolean).length + '개'; return ok[p.ans] ? '' : '정답 보기가 다름';
    } catch (e) { return '풀이 중 오류: ' + e.message; }
  }
  g.MWCheck.extra = extra; g.MWCheck.cardsOK = cardsOK; g.MWCheck.holds = holds;
})(typeof window !== 'undefined' ? window : globalThis);
