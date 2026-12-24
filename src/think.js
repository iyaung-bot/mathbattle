/* 생각하는 문제 · 직접 움직이는 문제 · 특공 문제
   X[단원] = [{l:차시, d:난이도들, f:만드는 함수, b:특공이면 1}]. 고른 단원과 차시에서만 나오고, 내보내기 전에 recheck.js 가 글만 보고 다시 푼다. */
(function (g) {
  'use strict';
  var E = g.MWEngine, D = g.MWData, X = {}, eul = E.eul, iGa = E.iGa, gwa = E.gwa, josa = E.josa;
  function ri(a, b, r) { return a + Math.floor(r() * (b - a + 1)); }
  function pick(a, r) { return a[Math.floor(r() * a.length)]; }
  function add(u, ls, ds, f, b) { [].concat(ls).forEach(function (l) { (X[u] = X[u] || []).push({ l: l, d: ds, f: f, b: b || 0 }); }); }
  function comma(n) { return n >= 10000 ? String(n).replace(/\B(?=(\d{3})+$)/g, ',') : String(n); }
  function ye(n) { return iGa(n) === '이' ? '이에요. ' : '예요. '; }
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function fr(a, b) { return a + '/' + b; }
  /* 값을 기약분수·대분수로 */
  function val(a, b) { var k = gcd(a, b); a /= k; b /= k; if (b === 1) return String(a); return a > b ? Math.floor(a / b) + ' ' + (a % b) + '/' + b : a + '/' + b; }
  function dec(n, p) { return (n / Math.pow(10, p)).toFixed(p); }
  function num(q, a, h, o) { return Object.assign({ q: q, kind: 'num', ans: String(a), hint: h }, o); }
  function cho(q, ok, bad, h, r, o) { var s = {}, l = [{ t: ok, k: 1 }]; s[ok] = 1; bad.forEach(function (b) { if (!s[b] && l.length < 4) { s[b] = 1; l.push({ t: b }); } }); E.shuffle(l, r); return Object.assign({ q: q, kind: 'choice', choices: l.map(function (c) { return { t: c.t, vis: '' }; }), ans: l.findIndex(function (c) { return c.k; }), hint: h }, o); }
  function touch(q, t, ans, h, o) { return Object.assign({ q: q, kind: 'touch', touch: t, ans: String(ans), hint: h }, o); }

  // ───── 수직선에 점 찍기 ─────  at: 눈금 번호
  function line(q, lab, n, at, ans, h, mid) { return touch(q, { type: 'line', n: n, lab: lab, at: at, mid: mid || 0 }, ans, h); }
  function nline(lo, step, r, n, w) { n = n || 10; var k = ri(1, n - 1, r), v = lo + k * step; return line((w || '선 위에서') + ' ' + comma(v) + '의 자리를 눌러요.', [comma(lo), comma(lo + n * step)], n, k, comma(v), '눈금 한 칸이 얼마인지 먼저 알아봐요.'); }
  add('g1_1_01', 2, 'low mid', function (r) { return nline(0, 1, r, 9); });
  add('g1_1_05', 2, 'low mid', function (r) { return nline(ri(1, 4, r) * 10, 1, r); });
  add('g1_2_01', 1, 'low mid', function (r) { return nline(ri(5, 9, r) * 10, 1, r); });
  add('g2_1_01', 1, 'low mid', function (r) { return nline(ri(1, 9, r) * 100, 10, r); });
  add('g2_2_01', 3, 'low', function (r) { return nline(ri(1, 8, r) * 1000, 100, r); });
  add('g2_2_01', 3, 'mid high', function (r) { return nline(ri(11, 98, r) * 100, 10, r); });
  add('g3_1_06', [0, 2], 'low mid', function (r) { var n = ri(3, 9, r), k = ri(1, n - 1, r); return line('수직선에서 ' + fr(k, n) + '의 자리를 눌러요.', ['0', '1'], n, k, fr(k, n), '0과 1 사이를 똑같이 몇 칸으로 나누었는지 세어 봐요.'); });
  function dline(lo, p, r) { var k = ri(1, 9, r), v = lo * 10 + k; return line('수직선에서 ' + dec(v, p) + '의 자리를 눌러요.', [p === 1 ? String(lo) : dec(lo, p - 1), p === 1 ? String(lo + 1) : dec(lo + 1, p - 1)], 10, k, dec(v, p), '눈금 한 칸이 얼마인지 먼저 알아봐요.'); }
  add('g3_1_06', 3, 'low', function (r) { return dline(0, 1, r); }); add('g3_1_06', [3, 4], 'mid high', function (r) { return dline(ri(1, 9, r), 1, r); });
  add('g4_1_01', [0, 1], 'low mid', function (r) { return nline(ri(1, 9, r) * 10000, 1000, r, 10, '수직선에서'); });
  add('g4_2_03', 0, 'low mid', function (r) { return dline(ri(1, 48, r), 2, r); }); add('g4_2_03', 1, 'mid high', function (r) { return dline(ri(11, 380, r), 3, r); });
  add('g4_2_01', 0, 'mid high', function (r) { var n = ri(5, 9, r), a = ri(1, n - 2, r), b = ri(1, n - 1 - a, r); return line('수직선에서 ' + fr(a, n) + ' + ' + fr(b, n) + '의 값이 있는 자리를 눌러요.', ['0', '1'], n, a + b, fr(a + b, n), '분모가 같으면 분자끼리 더해요.'); });
  add('g4_2_01', 2, 'mid high', function (r) { var n = ri(5, 9, r), a = ri(3, n - 1, r), b = ri(1, a - 1, r); return line('수직선에서 ' + fr(a, n) + ' - ' + fr(b, n) + '의 값이 있는 자리를 눌러요.', ['0', '1'], n, a - b, fr(a - b, n), '분모가 같으면 분자끼리 빼요.'); });
  add('g5_1_04', 0, 'mid high', function (r) { var b = pick([2, 3, 4, 5], r), m = b < 4 ? ri(2, 4, r) : 2, a = ri(1, b - 1, r), k = gcd(a, b); return line('수직선에서 ' + fr(a / k, b / k) + '의 자리를 눌러요.', ['0', '1'], b * m, a * m, fr(a / k, b / k), '전체 칸 수가 분모가 되도록 크기가 같은 분수로 바꾸어요.'); });
  add('g5_2_01', 3, 'mid', function (r) { var v = ri(110, 949, r); if (v % 100 === 0) v += 37; var k = Math.round(v / 100); return line(v + eul(v) + ' 반올림하여 백의 자리까지 나타낸 수의 자리를 눌러요.', ['0', '1000'], 10, k, k * 100, '백의 자리 바로 아래인 십의 자리 숫자를 봐요.'); });
  add('g5_2_01', 3, 'high', function (r) { var v = ri(1100, 9449, r); if (v % 1000 === 0) v += 370; var k = Math.round(v / 1000); return line(v + eul(v) + ' 반올림하여 천의 자리까지 나타낸 수의 자리를 눌러요.', ['0', '10,000'], 10, k, k * 1000, '천의 자리 바로 아래인 백의 자리 숫자를 봐요.'); });

  // ───── 칸 색칠하기 ─────  k: 색칠할 칸 수
  function color(q, n, k, ans, h, sh, c) { return touch(q, { type: 'color', n: n, k: k, sh: sh || 'grid', c: c || 0 }, ans, h); }
  add('g1_1_01', 0, 'low', function (r) { var k = ri(1, 5, r); return color('별을 ' + k + '개 색칠해요.', 10, k, k + '칸', '하나씩 세면서 눌러요.', 'star', 5); });
  add('g1_1_01', 1, 'low mid', function (r) { var k = ri(6, 9, r); return color('별을 ' + k + '개 색칠해요.', 10, k, k + '칸', '다섯을 먼저 색칠하고 이어서 세어요.', 'star', 5); });
  add('g1_1_03', 0, 'low mid', function (r) { var a = ri(1, 6, r), b = ri(1, 9 - a, r); return color(a + gwa(a) + ' ' + b + eul(b) + ' 모은 수만큼 별을 색칠해요.', 10, a + b, a + b + '칸', a + '만큼 먼저 색칠하고 ' + b + '만큼 더 색칠해요.', 'star', 5); });
  add('g1_2_04', 0, 'low mid', function (r) { var a = ri(6, 9, r), b = ri(11 - a, 6, r); return color(a + ' + ' + b + '만큼 별을 색칠해요.', 20, a + b, a + b + '칸', '열 칸짜리 한 줄을 먼저 채우고, 남은 만큼 아랫줄에 색칠해요.', 'star', 10); });
  add('g2_1_06', [1, 2], 'low mid', function (r) { var a = ri(2, 4, r), b = ri(2, a === 4 ? 3 : 4, r); return color(a + '의 ' + b + '배만큼 별을 색칠해요.', a * 5, a * b, a * b + '칸', '한 줄에 ' + a + '개씩 있어요. 몇 줄이면 될까요?', 'star', a); });
  add('g3_1_06', [0, 1], 'low', function (r) { var n = ri(2, 8, r), k = ri(1, n - 1, r); return color('전체의 ' + fr(k, n) + '만큼 색칠해요.', n, k, n + '칸 중 ' + k + '칸', '전체가 몇 칸인지 세고, 분자만큼 눌러요.', pick(['pie', 'bar'], r)); });
  add('g3_1_06', 3, 'low', function (r) { var k = ri(1, 9, r); return color('전체를 1이라고 할 때 0.' + k + '만큼 색칠해요.', 10, k, '10칸 중 ' + k + '칸', '똑같이 10칸으로 나눈 한 칸이 0.1이에요.', 'bar'); });
  add('g3_2_05', [0, 1], 'mid high', function (r) { var b = ri(2, 6, r), m = b < 4 ? ri(3, 5, r) : ri(2, 3, r), a = ri(1, b - 1, r), n = b * m; if (a * m > 12) a = 1; return color(n + '의 ' + fr(a, b) + '만큼 별을 색칠해요.', n, a * m, a * m + '칸', '한 줄이 한 묶음이에요. 전체가 몇 묶음인지 봐요.', 'star', m); });
  add('g5_1_04', 0, 'low mid', function (r) { var b = pick([2, 3, 4], r), m = b === 4 ? 2 : ri(2, 4, r), a = ri(1, b - 1, r), k = gcd(a, b); return color('전체의 ' + fr(a / k, b / k) + '만큼 색칠해요.', b * m, a * m, b * m + '칸 중 ' + a * m + '칸', '전체 칸 수가 분모가 되도록 크기가 같은 분수로 바꾸어요.', pick(['pie', 'bar'], r)); });
  add('g5_1_05', 0, 'mid high', function (r) { var t = pick([[1, 2, 1, 3, 6], [1, 2, 1, 4, 8], [1, 3, 1, 6, 6], [1, 4, 1, 3, 12], [1, 2, 2, 5, 10], [1, 6, 1, 4, 12], [1, 4, 5, 8, 8], [1, 5, 1, 2, 10], [2, 3, 1, 6, 6], [1, 3, 1, 2, 6]], r), n = t[4], k = t[0] * n / t[1] + t[2] * n / t[3]; return color('전체의 ' + fr(t[0], t[1]) + ' + ' + fr(t[2], t[3]) + '만큼 색칠해요.', n, k, n + '칸 중 ' + k + '칸', '두 분수의 분모를 전체 칸 수로 똑같이 만들어요.', 'bar'); });
  add('g5_2_02', 1, 'mid', function (r) { var b = ri(3, 6, r), m = b > 4 ? 3 : ri(3, 4, r), a = ri(1, Math.min(b - 1, Math.floor(12 / m)), r); return color(b * m + ' × ' + fr(a, b) + '만큼 별을 색칠해요.', b * m, a * m, a * m + '칸', '전체를 분모만큼 똑같이 나누고, 분자만큼 색칠해요.', 'star', m); });
  add('g6_1_01', 1, 'mid high', function (r) { var c = ri(2, 4, r), k = ri(1, c === 2 ? 4 : 2, r), n = ri(c * k + 1, c * k + 3, r); return color('전체의 ' + fr(c * k, n) + ' ÷ ' + c + '만큼 색칠해요.', n, k, n + '칸 중 ' + k + '칸', '분자를 나누는 수로 나누어 봐요.', 'bar'); });
  add('g6_1_04', 2, 'low mid', function (r) { var n = pick([10, 20], r), k = ri(1, n === 10 ? 9 : 12, r); return color('전체의 ' + k * 100 / n + '%만큼 색칠해요.', n, k, n + '칸 중 ' + k + '칸', '전체가 100%예요. 한 칸은 몇 %일까요?', 'grid', 10); });

  // ───── 시곗바늘 돌리기 ─────
  function tm(t) { t = (t + 720) % 720; var h = Math.floor(t / 60) || 12, m = t % 60; return h + '시' + (m ? ' ' + m + '분' : ''); }
  function clock(q, t, st, h) { t = (t + 720) % 720; return touch(q, { type: 'clock', h: Math.floor(t / 60) || 12, m: t % 60, st: st }, tm(t), h); }
  add('g1_2_03', 2, 'low mid high', function (r) { var h = ri(1, 11, r); return clock('시곗바늘을 돌려 ' + h + '시를 만들어요.', h * 60, 30, '몇 시일 때 긴바늘은 12를 가리켜요.'); });
  add('g1_2_03', 3, 'low mid high', function (r) { var h = ri(1, 12, r); return clock('시곗바늘을 돌려 ' + h + '시 30분을 만들어요.', h * 60 + 30, 30, '30분일 때 긴바늘이 어디를 가리키는지 떠올려요.'); });
  add('g2_2_04', 0, 'low mid', function (r) { var t = ri(1, 12, r) * 60 + ri(1, 11, r) * 5; return clock('시곗바늘을 돌려 ' + tm(t) + '을 만들어요.', t, 5, '긴바늘이 숫자 한 칸을 가면 5분이에요.'); });
  add('g2_2_04', 0, 'high', function (r) { var h = ri(2, 12, r), b = pick([5, 10, 15], r); return clock('시곗바늘을 돌려 ' + h + '시 ' + b + '분 전을 만들어요.', h * 60 - b, 5, h + '시가 되려면 아직 ' + b + '분이 남은 시각이에요.'); });
  add('g2_2_04', [1, 2], 'mid high', function (r) { var t = ri(1, 9, r) * 60 + pick([0, 10, 20, 30], r), d = pick([20, 30, 60, 90, 120], r), w = d >= 60 ? Math.floor(d / 60) + '시간' + (d % 60 ? ' ' + d % 60 + '분' : '') : d + '분'; return clock(tm(t) + '에서 ' + w + ' 뒤의 시각을 만들어요.', t + d, 5, '1시간이 지나면 긴바늘이 한 바퀴 돌아요.'); });
  add('g3_1_05', 4, 'mid high', function (r) { var t = ri(1, 9, r) * 60 + ri(2, 11, r) * 5, d = ri(5, 21, r) * 5, w = d >= 60 ? Math.floor(d / 60) + '시간' + (d % 60 ? ' ' + d % 60 + '분' : '') : d + '분'; return r() < .6 ? clock(tm(t) + '에서 ' + w + ' 뒤의 시각을 만들어요.', t + d, 5, '분끼리 더해서 60이 넘으면 1시간으로 바꾸어요.') : clock(tm(t) + '에서 ' + w + ' 전의 시각을 만들어요.', t - d, 5, '분끼리 뺄 수 없으면 1시간을 60분으로 바꾸어요.'); });

  // ───── 수 카드로 식 만들기 ─────  답이 여러 개여도 식이 맞으면 모두 정답
  function cards(q, eq, tgt, list, h, r, sol) { E.shuffle(list, r); return touch(q, { type: 'cards', eq: eq, cards: list, sol: sol }, sol, h); }
  function deck(use, more, n, r) { var l = use.slice(), i = 0; while (l.length < n && i++ < 99) { var v = more(); if (v > 0 && l.indexOf(v) < 0) l.push(v); } return l; }
  function mk(eq, a, res) { var i = 0; return eq.replace(/□/g, function () { return a[i++]; }) + ' = ' + res; }
  function card2(op, a, b, res, n, more, h, r) { var eq = '□ ' + op + ' □'; return cards('카드 두 장으로 답이 ' + res + iGa(res) + ' 되는 식을 만들어요.', eq + ' = ' + res, res, deck([a, b], more, n, r), h, r, mk(eq, [a, b], res)); }
  function two(lo, hi, r) { var a = ri(lo, hi, r), b = ri(lo, hi, r); while (b === a) b = ri(lo, hi, r); return [a, b]; }
  add('g1_1_03', 1, 'high', function (r) { var a = ri(1, 6, r), b = ri(1, 9 - a, r); if (a === b) b === 1 ? b++ : b--; return card2('+', a, b, a + b, 4, function () { return ri(1, 8, r); }, '카드를 하나 고르고, 남은 수가 있는지 찾아요.', r); });
  add('g1_1_03', 2, 'high', function (r) { var a = ri(4, 9, r), b = ri(1, a - 1, r); if (a === 2 * b) b--; return card2('-', a, b, a - b, 4, function () { return ri(1, 9, r); }, '큰 수를 앞에 놓아요. 뒤집어 놓으면 뺄 수 없어요.', r); });
  add('g1_2_02', 1, 'mid high', function (r) { var a = pick([1, 2, 3, 4, 6, 7, 8, 9], r); return card2('+', a, 10 - a, 10, 5, function () { return ri(1, 9, r); }, '10이 되는 짝꿍 수를 찾아요.', r); });
  add('g1_2_04', 0, 'mid high', function (r) { var c = two(3, 9, r); while (c[0] + c[1] < 11) c = two(3, 9, r); return card2('+', c[0], c[1], c[0] + c[1], 5, function () { return ri(2, 9, r); }, '큰 카드부터 골라 보고, 남은 수가 있는지 찾아요.', r); });
  add('g1_2_04', 1, 'high', function (r) { var a = ri(11, 17, r), b = ri(a - 9, 9, r); return card2('-', a, b, a - b, 4, function () { return ri(2, 17, r); }, '십몇에서 몇을 빼면 될지 하나씩 넣어 봐요.', r); });
  add('g2_1_03', 0, 'high', function (r) { var c = two(14, 48, r); return card2('+', c[0], c[1], c[0] + c[1], 4, function () { return ri(13, 49, r); }, '일의 자리끼리 더한 수를 먼저 맞추어 봐요.', r); });
  add('g2_1_03', 2, 'high', function (r) { var a = ri(41, 92, r), b = ri(13, a - 12, r); if (a === 2 * b) b++; return card2('-', a, b, a - b, 4, function () { return ri(13, 92, r); }, '일의 자리끼리 뺀 수를 먼저 맞추어 봐요.', r); });
  add('g2_2_02', 0, 'mid high', function (r) { var a = ri(2, 5, r), b = ri(2, 9, r); while (a === b) b = ri(2, 9, r); return card2('×', a, b, a * b, 5, function () { return ri(2, 9, r); }, '곱셈구구에서 그 수가 나오는 곳을 찾아요.', r); });
  add('g2_2_02', [1, 3], 'mid high', function (r) { var a = ri(6, 9, r), b = ri(2, 9, r); while (a === b) b = ri(2, 9, r); return card2('×', a, b, a * b, 5, function () { return ri(2, 9, r); }, '곱셈구구에서 그 수가 나오는 곳을 찾아요.', r); });
  add('g3_1_03', 3, 'mid high', function (r) { var b = ri(2, 9, r), q = ri(2, 9, r); return card2('÷', b * q, b, q, 5, function () { return r() < .5 ? ri(2, 9, r) : ri(12, 72, r); }, '몫과 나누는 수를 곱하면 나누어지는 수가 돼요.', r); });
  add('g3_1_04', [1, 2], 'high', function (r) { var a = ri(12, 29, r), b = ri(3, 6, r); return card2('×', a, b, a * b, 4, function () { return r() < .5 ? ri(2, 9, r) : ri(12, 29, r); }, '일의 자리 곱을 먼저 맞추어 봐요.', r); });
  add('g5_1_01', [2, 4], 'high', function (r) { var a = ri(3, 9, r), b = ri(2, 6, r), c = ri(2, 9, r); while (b === a) b = ri(2, 6, r); while (c === a || c === b) c = ri(2, 9, r); var v = a + b * c; return cards('카드 세 장으로 계산한 값이 ' + v + iGa(v) + ' 되는 식을 만들어요.', '□ + □ × □ = ' + v, v, deck([a, b, c], function () { return ri(2, 9, r); }, 5, r), '곱셈을 먼저 계산해요. 곱하는 두 수부터 골라요.', r, a + ' + ' + b + ' × ' + c + ' = ' + v); });
  add('g5_2_06', 0, 'high', function (r) { var m = ri(5, 14, r), a = m - ri(1, 4, r), b = m + ri(1, 5, r), c = 3 * m - a - b; while (c === a || c === b || c < 1) { b = m + ri(1, 6, r); a = m - ri(1, 4, r); c = 3 * m - a - b; } return cards('카드 세 장의 평균이 ' + m + iGa(m) + ' 되게 골라요.', '(□ + □ + □) ÷ 3 = ' + m, m, deck([a, b, c], function () { return ri(1, 20, r); }, 5, r), '세 수의 합이 평균의 3배가 되어야 해요.', r, '(' + a + ' + ' + b + ' + ' + c + ') ÷ 3 = ' + m); });
  add('g6_2_04', 0, 'mid high', function (r) { var a = ri(1, 6, r), b = ri(2, 7, r); while (gcd(a, b) > 1 || a === b) { a = ri(1, 6, r); b = ri(2, 7, r); } var k = ri(2, 6, r); return cards('카드 두 장으로 ' + a + ' : ' + b + gwa(b) + ' 비율이 같은 비를 만들어요.', '□ : □ = ' + a + ' : ' + b, 0, deck([a * k, b * k], function () { return ri(2, 40, r); }, 5, r), '비의 앞과 뒤에 같은 수를 곱해 봐요.', r, a * k + ' : ' + b * k + ' = ' + a + ' : ' + b); });

  // ───── 누가 잘못 풀었을까? ─────  셋 중 하나만 틀린다. 틀린 답은 아이들이 자주 하는 실수로 만든다
  var WHO = ['곰', '고양이', '토끼', '펭귄', '공룡', '다람쥐'];
  function who(r, f, h) {
    var l = [], s = {}, i = 0; while (l.length < 3 && i++ < 80) { var x = f(r); if (!s[x[0]] && x[2] !== x[1]) { s[x[0]] = 1; l.push(x); } }
    var w = E.shuffle(WHO.slice(), r), b = ri(0, 2, r), c = l.map(function (x, i) { return { t: w[i] + ': ' + x[0] + ' = ' + (i === b ? x[2] : x[1]), vis: '' }; });
    return { q: '누가 잘못 계산했을까요?', kind: 'choice', choices: c, ans: b, hint: h, sol: '바르게 계산하면 ' + l[b][0] + ' = ' + l[b][1] + '예요.' };
  }
  function W(u, ls, ds, f, h) { add(u, ls, ds, function (r) { return who(r, f, h); }); }
  function addI(a, b) { return [a + ' + ' + b, String(a + b)]; }
  var H1 = '세 친구의 식을 하나씩 직접 계산해 봐요.', HC = '받아올림이나 받아내림을 빠뜨린 친구가 있는지 봐요.';
  W('g1_1_03', 1, 'mid', function (r) { var a = ri(1, 6, r), b = ri(1, 9 - a, r); return addI(a, b).concat(String(a + b + (r() < .5 || a + b > 8 ? -1 : 1))); }, H1);
  W('g1_1_03', 2, 'mid', function (r) { var a = ri(3, 9, r), b = ri(1, a - 1, r); return [a + ' - ' + b, String(a - b), String(a - b + 1)]; }, H1);
  W('g1_2_04', 0, 'mid high', function (r) { var a = ri(5, 9, r), b = ri(11 - a, 9, r); return addI(a, b).concat(String(a + b + pick([-1, 1], r))); }, H1);
  W('g1_2_04', 1, 'mid high', function (r) { var a = ri(11, 17, r), b = ri(a - 9, 9, r); return [a + ' - ' + b, String(a - b), String(a - b + pick([-1, 1], r))]; }, H1);
  W('g1_2_06', [0, 1], 'mid high', function (r) { var a = ri(2, 6, r) * 10 + ri(1, 5, r), b = ri(1, 4, r); return addI(a, b).concat(String(a + b * 10)); }, '낱개는 낱개끼리 더했는지 봐요.');
  W('g2_1_03', [0, 1], 'mid', function (r) { var a = ri(1, 5, r) * 10 + ri(4, 9, r), b = ri(1, 3, r) * 10 + ri(6, 9, r); return addI(a, b).concat(String(a + b - 10)); }, HC);
  W('g2_1_03', 2, 'mid high', function (r) { var a = ri(4, 9, r) * 10 + ri(0, 4, r), b = ri(1, 2, r) * 10 + ri(5, 9, r); return [a + ' - ' + b, String(a - b), String(a - b + 10)]; }, HC);
  W('g2_2_02', 0, 'mid high', function (r) { var a = ri(2, 5, r), b = ri(3, 9, r); return [a + ' × ' + b, String(a * b), String(a * b + pick([-1, 1], r) * a)]; }, '몇 단인지 보고 차례로 외워 봐요.');
  W('g2_2_02', 1, 'mid high', function (r) { var a = ri(6, 9, r), b = ri(3, 9, r); return [a + ' × ' + b, String(a * b), String(a * b + pick([-1, 1], r) * a)]; }, '몇 단인지 보고 차례로 외워 봐요.');
  W('g3_1_01', 1, 'mid high', function (r) { var a = ri(125, 468, r), b = ri(135, 478, r); while (a % 10 + b % 10 < 10 && a % 100 + b % 100 < 100) { a = ri(125, 468, r); b = ri(135, 478, r); } return addI(a, b).concat(String(a + b - (a % 10 + b % 10 > 9 ? 10 : 100))); }, HC);
  W('g3_1_01', 3, 'mid high', function (r) { var a = ri(402, 853, r), b = ri(125, 379, r); while (a % 10 >= b % 10 || a - b < 60) { a = ri(402, 853, r); b = ri(125, 379, r); } return [a + ' - ' + b, String(a - b), String(a - b + 10)]; }, HC);
  W('g3_1_03', 3, 'mid', function (r) { var b = ri(3, 9, r), q = ri(3, 9, r); return [b * q + ' ÷ ' + b, String(q), String(q + pick([-1, 1], r))]; }, '몫과 나누는 수를 곱해서 확인해요.');
  W('g3_1_04', [1, 2], 'mid high', function (r) { var a = ri(1, 4, r) * 10 + ri(4, 8, r), b = ri(3, 6, r), c = Math.floor(a % 10 * b / 10) * 10; return [a + ' × ' + b, String(a * b), String(a * b - c)]; }, '올림한 수를 더했는지 봐요.');
  W('g3_2_01', 0, 'mid high', function (r) { var a = ri(1, 4, r) * 100 + ri(1, 4, r) * 10 + ri(4, 8, r), b = ri(3, 4, r), c = Math.floor(a % 10 * b / 10) * 10; return [a + ' × ' + b, String(a * b), String(a * b - c)]; }, '올림한 수를 더했는지 봐요.');
  W('g3_2_03', 1, 'mid high', function (r) { var b = ri(3, 8, r), q = ri(3, 9, r), m = ri(1, b - 1, r), n = b * q + m; return [n + ' ÷ ' + b, q + ' … ' + m, q - 1 + ' … ' + (m + b)]; }, '나머지가 나누는 수보다 작은지 확인해요.');
  W('g4_1_03', 1, 'mid', function (r) { var a = ri(112, 298, r), b = ri(1, 3, r) * 10 + ri(2, 4, r); return [a + ' × ' + b, comma(a * b), comma(a * (b % 10) + a * Math.floor(b / 10))]; }, '몇십을 곱한 자리를 바르게 맞추었는지 봐요.');
  W('g4_2_01', 0, 'mid high', function (r) { var n = ri(5, 11, r), a = ri(1, n - 3, r), b = ri(1, n - 1 - a, r); return [fr(a, n) + ' + ' + fr(b, n), fr(a + b, n), fr(a + b, 2 * n)]; }, '분모는 그대로 두고 분자끼리만 계산해요.');
  W('g4_2_01', 2, 'mid high', function (r) { var n = ri(5, 11, r), a = ri(3, n - 1, r), b = ri(1, a - 1, r); return [fr(a, n) + ' - ' + fr(b, n), fr(a - b, n), fr(a - b + 1, n)]; }, '분모는 그대로 두고 분자끼리만 계산해요.');
  W('g4_2_03', 3, 'mid high', function (r) { var a = ri(12, 48, r), b = ri(112, 487, r); while (b % 10 === 0) b++; return [dec(a, 1) + ' + ' + dec(b, 2), dec(a * 10 + b, 2), dec(a + b, 2)]; }, '소수점의 자리를 맞추어 더했는지 봐요.');
  W('g5_1_01', [2, 4], 'mid high', function (r) { var a = ri(3, 12, r), b = ri(2, 9, r), c = ri(2, 6, r); return [a + ' + ' + b + ' × ' + c, String(a + b * c), String((a + b) * c)]; }, '곱셈을 먼저 계산했는지 봐요.');
  W('g5_1_05', 0, 'mid high', function (r) { var b = ri(2, 5, r), d = ri(3, 7, r); while (b === d) d = ri(3, 7, r); var a = 1, c = ri(1, d - 1, r); return [fr(a, b) + ' + ' + fr(c, d), val(a * d + c * b, b * d), fr(a + c, b + d)]; }, '분모를 같게 만든 뒤에 더했는지 봐요.');
  W('g5_2_02', 2, 'mid high', function (r) { var b = ri(2, 7, r), d = ri(3, 8, r), a = ri(1, b - 1, r), c = ri(1, d - 1, r); var bad = val(a * c, b + d); return [fr(a, b) + ' × ' + fr(c, d), val(a * c, b * d), bad]; }, '분모끼리, 분자끼리 곱했는지 봐요.');
  W('g5_2_04', 2, 'mid high', function (r) { var a = ri(3, 29, r), b = ri(3, 9, r); while (a * b % 10 === 0 || a % 10 === 0) { a = ri(3, 29, r); b = ri(3, 9, r); } return [dec(a, 1) + ' × ' + dec(b, 1), dec(a * b, 2), dec(a * b, 1)]; }, '두 소수의 소수점 아래 자릿수를 더해 봐요.');
  W('g6_1_01', 0, 'mid', function (r) { var a = ri(2, 9, r), b = ri(3, 11, r); while (gcd(a, b) > 1 || a > b) { a = ri(2, 9, r); b = ri(3, 11, r); } return [a + ' ÷ ' + b, fr(a, b), val(b, a)]; }, '나누어지는 수가 분자가 되어야 해요.');
  W('g6_2_01', 1, 'mid high', function (r) { var a = ri(2, 8, r), d = ri(3, 7, r), c = ri(2, d - 1, r); while (gcd(c, d) > 1) c--; return [a + ' ÷ ' + fr(c, d), val(a * d, c), val(a * c, d)]; }, '나누는 분수의 분모와 분자를 바꾸어 곱했는지 봐요.');
  W('g6_2_03', 0, 'mid high', function (r) { var b = ri(3, 9, r), q = ri(4, 18, r); return [dec(b * q, 1) + ' ÷ ' + dec(b, 1), String(q), dec(q, 1)]; }, '두 수의 소수점을 똑같이 옮겼는지 봐요.');

  // ───── 어림하기 ─────
  function near(e, v, step, r, h) { var ok = Math.round(v / step) * step, s = pick([0, 1, 2], r), l = [ok - step * s, ok + step * (1 - s), ok + step * (2 - s)].filter(function (x) { return x > 0 && x !== ok; }); if (l.length < 2) l = [ok + step, ok + 2 * step]; return cho(e + '의 값은 어느 수에 가장 가까울까요?', comma(ok), l.map(comma), h, r); }
  function off(v, s) { var m = v % s / s; return m < .28 || m > .72; }
  add('g3_1_01', 4, 'mid high', function (r) { var a, b; do { a = ri(188, 612, r); b = ri(189, 394, r); } while (!off(a + b, 100) || !off(a, 100) || !off(b, 100)); return near(a + ' + ' + b, a + b, 100, r, '두 수를 몇백에 가까운 수로 바꾸어 어림해요.'); });
  add('g3_2_01', [1, 3], 'high', function (r) { var a, b; do { a = pick([19, 21, 29, 31, 39, 41, 49, 51], r); b = pick([19, 21, 29, 31, 39], r); } while (!off(a * b, 300)); return near(a + ' × ' + b, a * b, 300, r, '두 수를 몇십에 가까운 수로 바꾸어 곱해요.'); });
  add('g4_1_03', 4, 'mid high', function (r) { var a, b; do { a = pick([198, 203, 297, 304, 396, 402, 495, 501], r); b = pick([19, 21, 29, 31, 39, 41], r); } while (!off(a * b, 2000)); return near(a + ' × ' + b, a * b, 2000, r, '몇백과 몇십에 가까운 수로 바꾸어 곱해요.'); });
  add('g5_1_05', [0, 1], 'high', function (r) { var b = ri(7, 12, r), d = ri(7, 12, r), u = r() < .5, a = b - 1, c = u ? d - 1 : 1, v = a / b + c / d; return cho(fr(a, b) + ' + ' + fr(c, d) + '의 값은 어느 수에 가장 가까울까요?', u ? '2' : '1', ['1', '2', '3'].filter(function (x) { return x !== (u ? '2' : '1'); }), '각 분수가 거의 하나인지, 거의 없는 것인지 봐요.', r, { v: v }); });
  add('g5_2_04', [0, 1], 'high', function (r) { var a = pick([29, 31, 39, 41, 49, 51, 59, 61, 69, 71, 79], r), b = ri(3, 9, r); return cho(dec(a, 1) + ' × ' + b + '의 값은 어느 수에 가장 가까울까요?', String(Math.round(a / 10) * b), [String(Math.round(a / 10) * b * 10), String(Math.round(a / 10) + b)], '소수를 가까운 자연수로 바꾸어 곱해요.', r); });

  // ═════ 특공 문제: 싸움 이야기 속 수학 ═════
  var FOE = [['bear', '곰'], ['cat', '고양이'], ['bunny', '토끼'], ['penguin', '펭귄'], ['dino', '공룡'], ['slime', '슬라임'], ['robot', '로봇'], ['squirrel', '다람쥐']];
  function B(u, ls, ds, f) { add(u, ls, ds, function (r) { var e = pick(FOE, r), p = f(r, e[1], josa(e[1], '이', '가'), josa(e[1], '을', '를')); p.foe = e[0]; return p; }, 1); }
  var ALL = 'low mid high';
  function plus(a, b, n, i, h) { return num('적 ' + n + i + ' ' + a + '마리 있는데 ' + b + '마리가 더 왔어요. 적은 모두 몇 마리일까요?', a + b, h || '처음 수에 더 온 수를 더해요.'); }
  function minus(a, b, n, i) { return num('적 ' + n + i + ' ' + a + '마리 왔어요. ' + b + '마리를 물리치면 몇 마리가 남을까요?', a - b, '처음 수에서 물리친 수를 빼요.'); }
  function dmg(a, b, n) { return num('적 ' + n + '의 체력은 ' + a + ye(a) + b + '만큼 깎으면 체력은 얼마가 될까요?', a - b, '처음 체력에서 깎은 만큼 빼요.'); }
  function heal(a, b, n) { return num('적 ' + n + '의 체력은 ' + a + '인데 ' + b + '만큼 더 늘었어요. 체력은 얼마가 되었을까요?', a + b, '처음 체력에 늘어난 만큼 더해요.'); }
  B('g1_1_01', 3, ALL, function (r, n, i) { return plus(ri(1, 8, r), 1, n, i, '1 큰 수를 떠올려요.'); });
  B('g1_1_03', [1, 4], ALL, function (r, n, i) { var a = ri(1, 7, r); return plus(a, ri(1, 9 - a, r), n, i); });
  B('g1_1_03', [2, 4], ALL, function (r, n, i) { var a = ri(3, 9, r); return minus(a, ri(1, a - 1, r), n, i); });
  function weak(lo, hi) { return function (r) { var w = E.shuffle(FOE.slice(), r), v = [], s = {}; while (v.length < 3) { var x = ri(lo, hi, r); if (!s[x]) { s[x] = 1; v.push(x); } } var m = Math.min.apply(0, v), l = v.map(function (x, i) { return w[i][1] + ': 체력 ' + x; }); return cho('체력이 가장 낮은 적을 먼저 잡아요. 누구일까요?', l[v.indexOf(m)], l.filter(function (_, i) { return v[i] !== m; }), '가장 높은 자리의 수부터 비교해요.', r); }; }
  B('g1_1_05', 3, ALL, weak(11, 50)); B('g1_2_01', 2, ALL, weak(51, 99)); B('g2_1_01', 3, ALL, weak(102, 998)); B('g2_2_01', 3, ALL, weak(1005, 9990));
  B('g1_2_02', 2, ALL, function (r, n, i) { return minus(10, ri(1, 9, r), n, i); }); B('g1_2_02', 3, ALL, function (r, n, i) { var a = ri(6, 9, r); return plus(a, ri(11 - a, 9, r), n, i); });
  B('g1_2_02', 0, ALL, function (r, n, i) { var a = ri(6, 9, r), b = ri(1, 3, r), c = ri(1, a - b - 1, r); return num('적 ' + n + i + ' ' + a + '마리 왔어요. 위 길에서 ' + b + '마리, 아래 길에서 ' + c + '마리를 물리치면 몇 마리가 남을까요?', a - b - c, '앞에서부터 차례로 빼요.'); });
  B('g1_2_04', [0, 3], ALL, function (r, n, i) { var a = ri(5, 9, r); return plus(a, ri(11 - a, 9, r), n, i); }); B('g1_2_04', [1, 3], ALL, function (r, n, i) { var a = ri(11, 18, r); return minus(a, ri(a - 9, 9, r), n, i); });
  B('g1_2_06', [0, 3], ALL, function (r, n) { var a = ri(2, 8, r) * 10 + ri(1, 5, r); return heal(a, ri(1, 4, r), n); }); B('g1_2_06', [2, 3], ALL, function (r, n) { var t = ri(3, 9, r); return dmg(t * 10 + ri(1, 9, r), ri(1, t - 1, r) * 10, n); });
  B('g2_1_03', [0, 4], ALL, function (r, n) { return heal(ri(15, 58, r), ri(13, 39, r), n); }); B('g2_1_03', [2, 4], ALL, function (r, n) { var a = ri(41, 95, r); return dmg(a, ri(13, a - 8, r), n); });
  function rows(a, b, n, i) { return num('적 ' + n + i + ' ' + a + '마리씩 ' + b + '줄로 몰려와요. 적은 모두 몇 마리일까요?', a * b, '한 줄의 수에 줄의 수를 곱해요.'); }
  function hits(h, k, n, hint) { return num('적 ' + n + '의 체력은 ' + h + ye(h) + '한 번에 ' + k + '씩 깎으면 몇 번 만에 쓰러질까요?', Math.ceil(h / k), hint || '한 번에 깎는 수를 몇 번 더하면 체력이 되는지 생각해요.'); }
  B('g2_1_06', [2, 3], ALL, function (r, n, i) { return rows(ri(2, 6, r), ri(2, 5, r), n, i); }); B('g2_2_02', 0, ALL, function (r, n, i) { return rows(ri(2, 5, r), ri(3, 9, r), n, i); }); B('g2_2_02', 1, ALL, function (r, n, i) { return rows(ri(6, 9, r), ri(2, 9, r), n, i); });
  B('g2_2_02', 3, ALL, function (r, n) { var k = ri(2, 9, r); return hits(k * ri(2, 9, r), k, n); });
  B('g3_1_01', [0, 1], ALL, function (r, n) { return heal(ri(125, 480, r), ri(118, 460, r), n); }); B('g3_1_01', [2, 3], ALL, function (r, n) { var a = ri(420, 960, r); return dmg(a, ri(115, a - 105, r), n); });
  B('g3_1_03', 3, ALL, function (r, n) { var k = ri(3, 9, r); return hits(k * ri(3, 9, r), k, n, '체력을 한 번에 깎는 수로 나누어요.'); });
  B('g3_1_04', 3, ALL, function (r, n, i) { return rows(ri(12, 34, r), ri(2, 6, r), n, i); }); B('g3_2_01', 0, ALL, function (r, n, i) { return rows(ri(112, 324, r), ri(2, 5, r), n, i); }); B('g3_2_01', 3, ALL, function (r, n, i) { return rows(ri(13, 38, r), ri(12, 29, r), n, i); });
  B('g3_2_03', 0, ALL, function (r, n) { var k = ri(2, 6, r); return hits(k * ri(11, 16, r), k, n, '체력을 한 번에 깎는 수로 나누어요.'); }); B('g3_2_03', 1, ALL, function (r, n) { var k = ri(4, 9, r), q = ri(3, 9, r); return hits(k * q + ri(1, k - 1, r), k, n, '나누고 나머지가 있으면 한 번 더 때려야 해요.'); });
  B('g4_1_03', 1, ALL, function (r, n, i) { return rows(ri(112, 245, r), ri(12, 32, r), n, i); }); B('g4_1_03', 3, ALL, function (r, n) { var k = ri(12, 34, r); return hits(k * ri(6, 24, r), k, n, '체력을 한 번에 깎는 수로 나누어요.'); });
  B('g4_2_01', 2, ALL, function (r, n) { var d = ri(5, 11, r), a = ri(3, d - 1, r), b = ri(1, a - 1, r); return cho('적 ' + n + '의 체력이 전체의 ' + fr(a, d) + '만큼 남았어요. 전체의 ' + fr(b, d) + '만큼 더 깎으면 전체의 얼마가 남을까요?', fr(a - b, d), [fr(a + b, d), fr(a - b, 2 * d), a - b + 1 < d ? fr(a - b + 1, d) : fr(1, 2 * d)], '분모는 그대로 두고 분자끼리 빼요.', r); });
  B('g4_2_03', 4, ALL, function (r, n) { var a = ri(312, 958, r), b = ri(115, a - 105, r); if (a % 10 === 0) a++; if (b % 10 === 0) b++; if (a === b) a += 13; return cho('적 ' + n + '의 체력은 ' + dec(a, 2) + ye(a) + dec(b, 2) + '만큼 깎으면 얼마가 남을까요?', dec(a - b, 2), [dec(a - b + 10, 2), dec(a - b + 100, 2), dec(a + b, 2)], '소수점의 자리를 맞추어 빼요.', r); });
  B('g5_1_01', [2, 4], ALL, function (r, n) { var a = ri(3, 9, r), b = ri(3, 9, r), c = ri(4, 30, r); return num('우리 편이 한 번에 ' + a + '씩 ' + b + '번 때리고, 번개로 ' + c + '만큼 더 깎았어요. 적 ' + n + '의 체력을 모두 얼마나 깎았을까요?', a * b + c, '곱셈을 먼저 하고 번개로 깎은 만큼 더해요.'); });
  B('g5_1_02', 1, ALL, function (r, n) { var a = ri(4, 12, r), b = ri(4, 15, r); while (a === b || a % b === 0 || b % a === 0) b = ri(4, 15, r); return num('우리 탑은 ' + a + '초마다, 적 ' + n + josa(n, '은', '는') + ' ' + b + '초마다 공격해요. 지금 함께 공격했다면 몇 초 뒤에 다시 함께 공격할까요?', a * b / gcd(a, b), '두 수의 최소공배수를 구해요.'); });
  B('g5_1_02', 0, ALL, function (r) { var k = ri(3, 8, r), a = ri(2, 5, r), b = ri(3, 7, r); while (gcd(a, b) > 1) b = ri(3, 7, r); return num('곰 ' + a * k + '마리와 토끼 ' + b * k + '마리를 남김없이 똑같이 나누어 팀을 만들어요. 팀은 가장 많이 몇 팀까지 만들 수 있을까요?', k, '두 수의 최대공약수를 구해요.'); });
  B('g5_1_05', 2, ALL, function (r, n) { var b = ri(2, 6, r), d = ri(3, 8, r); while (d <= b) { b = ri(2, 6, r); d = ri(3, 8, r); } var a = b - 1, c = 1; return cho('적 ' + n + '의 체력이 전체의 ' + fr(a, b) + '만큼 남았어요. 전체의 ' + fr(c, d) + '만큼 더 깎으면 전체의 얼마가 남을까요?', val(a * d - c * b, b * d), [val(a * d + c * b, b * d), a > c ? fr(a - c, d - b) : fr(1, b + d), fr(c, b * d)], '분모를 같게 만든 뒤에 빼요.', r); });
  B('g5_2_02', 1, ALL, function (r, n) { var b = ri(3, 8, r), a = ri(1, b - 1, r), h = b * ri(5, 15, r); return num('적 ' + n + '의 체력은 ' + h + ye(h) + '번개로 체력의 ' + fr(a, b) + '만큼 깎았어요. 얼마나 깎았을까요?', h * a / b, '전체 체력에 분수를 곱해요.'); });
  B('g5_2_04', 0, ALL, function (r, n) { var a = ri(12, 48, r), b = ri(3, 9, r); if (a % 10 === 0) a++; var v = a * b; return cho('적 ' + n + '에게 한 번에 ' + dec(a, 1) + '씩 ' + b + '번 때렸어요. 체력을 모두 얼마나 깎았을까요?', v % 10 ? dec(v, 1) : String(v / 10), [String(v), dec(v, 2), dec(a + b * 10, 1)], '자연수처럼 곱한 뒤 소수점을 찍어요.', r); });
  B('g5_2_06', 0, ALL, function (r) { var m = ri(20, 80, r), a = m - ri(1, 9, r), b = m + ri(1, 9, r), c = 3 * m - a - b; return num('적 세 마리의 체력이 ' + a + ', ' + b + ', ' + c + ye(c) + '체력의 평균은 얼마일까요?', m, '모두 더한 다음 3으로 나누어요.'); });
  B('g6_1_04', [2, 3], ALL, function (r, n) { var p = pick([10, 20, 25, 30, 40, 50, 60, 75], r), h = ri(2, 12, r) * 20; return num('적 ' + n + '의 체력은 ' + h + ye(h) + '메테오가 체력의 ' + p + '%를 깎았어요. 얼마나 깎았을까요?', h * p / 100, '백분율을 분수나 소수로 바꾸어 곱해요.'); });
  B('g6_1_03', 0, ALL, function (r, n) { var k = ri(3, 8, r), q = ri(12, 48, r); if (q % 10 === 0) q++; var v = k * q; return cho('적 ' + n + '의 체력 ' + dec(v, 1) + josa('영일이삼사오육칠팔구'.charAt(v % 10), '을', '를') + ' ' + k + '번 만에 똑같이 나누어 깎으려고 해요. 한 번에 얼마씩 깎아야 할까요?', dec(q, 1), [String(q), dec(q, 2), dec(q + 10, 1)], '자연수처럼 나누고 소수점의 자리를 맞추어요.', r); });
  B('g6_2_03', 1, ALL, function (r, n) { var b = pick([2, 4, 5, 6, 8, 12, 15, 25], r), q = ri(3, 30, r); while (b * q % 10) q++; return hits(b * q / 10, dec(b, 1), n, '두 수의 소수점을 똑같이 옮겨 자연수로 만든 다음 나누어요.'); });
  B('g6_2_04', 2, ALL, function (r, n) { var a = ri(2, 6, r), b = ri(5, 25, r), k = ri(2, 7, r); return num('번개 ' + a + '번으로 적 ' + n + '의 체력을 ' + b + '만큼 깎아요. 같은 번개 ' + a * k + '번이면 체력을 얼마나 깎을까요?', b * k, '번개의 수가 몇 배가 되었는지 봐요.'); });

  // ───── 내보내기 ─────
  function list(unit, lesson, diff, b) { return (X[unit] || []).map(function (t, i) { return { t: t, i: i }; }).filter(function (o) { return (o.t.b === 1) === !!b && (lesson === null || lesson === undefined || o.t.l === lesson) && o.t.d.indexOf(diff) >= 0; }); }
  function build(unit, i, diff, seed) {
    var t = (X[unit] || [])[i]; if (!t) return null; var p = t.f(E.makeRng(seed)); p.vis = p.vis || ''; p.extra = 1; if (t.b) p.battle = 1; return E.tag(p, unit, diff, t.l, ['x' + i, seed]);
  }
  /* 검산을 통과할 때까지 새로 만든다. 끝내 안 되면 null (보통 문제를 낸다) */
  function make(unit, lesson, diff, r, b, only) { var l = only === undefined ? list(unit, lesson, diff, b) : [{ i: only }]; if (!l.length) return null; for (var n = 0; n < 20; n++) { var o = pick(l, r), p = build(unit, o.i, diff, Math.floor(r() * 4294967296)); if (p && !g.MWCheck.extra(p)) return p; } return null; }
  g.MWThink = { X: X, list: list, build: build, make: make };
})(typeof window !== 'undefined' ? window : globalThis);
