/* 수학전쟁 초1·초2 — 23개 단원 × 95개 차시 × 난이도 3 랜덤 문제 엔진 (v1.1) */
(function (global) {
  'use strict';
  var D = global.MWData, V = global.MWVis;
  var ri = function (a, b, r) { return a + Math.floor(r() * (Math.max(a, b) - a + 1)); };
  var pick = function (arr, r) { return arr[Math.floor(r() * arr.length)]; };
  var shuffle = function (a, r) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  function makeRng(seed) {
    var a = (seed >>> 0) || 1;
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function pickN(arr, n, r) { var c = arr.slice(); shuffle(c, r); return c.slice(0, n); }

  // ---------- 문제 객체 생성 ----------
  function N(q, ans, o) { o = o || {}; o.q = q; o.kind = 'num'; o.ans = String(ans); return o; }
  // opts: [{t, vis, ok}]
  function C(q, opts, r, o) {
    o = o || {}; o.q = q; o.kind = 'choice';
    var arr = opts.map(function (x) { return { t: x.t || '', vis: x.vis || '', ok: !!x.ok }; });
    shuffle(arr, r);
    o.choices = arr.map(function (x) { return { t: x.t, vis: x.vis }; });
    o.ans = 0; for (var i = 0; i < arr.length; i++) if (arr[i].ok) o.ans = i;
    return o;
  }
  function numChoice(q, ans, cands, fmt, r, o) {
    var seen = {}; seen[ans] = 1;
    var opts = [{ t: fmt ? fmt(ans) : String(ans), ok: true }];
    cands.forEach(function (c) { if (opts.length < 4 && c !== ans && !seen[c] && (typeof c !== 'number' || c >= 0)) { seen[c] = 1; opts.push({ t: fmt ? fmt(c) : String(c) }); } });
    return C(q, opts, r, o);
  }
  function deltaCands(ans, deltas) { return deltas.map(function (d) { return ans + d; }); }
  function shufNums(a, b, n, r) { var set = {}, arr = []; var guard = 0; while (arr.length < n && guard++ < 300) { var x = ri(a, b, r); if (!set[x]) { set[x] = 1; arr.push(x); } } return arr; }

  var EMO = ['🍎', '🍓', '🎈', '🐤', '⭐', '🍪', '🐟', '🌸', '🚗', '🍄', '🐞', '🍊', '🍌', '🐶'];
  var COUNT_OBJ = [['🍎', '사과', '개'], ['🍓', '딸기', '개'], ['🎈', '풍선', '개'], ['🐤', '병아리', '마리'], ['⭐', '별', '개'], ['🍪', '쿠키', '개'], ['🐟', '물고기', '마리'], ['🌸', '꽃', '송이'], ['🚗', '자동차', '대'], ['🍄', '버섯', '개'], ['🐞', '무당벌레', '마리'], ['🍊', '귤', '개']];
  var ORD = ['첫째', '둘째', '셋째', '넷째', '다섯째'];

  function korNum(n) {
    var t = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
    if (n === 0) return '영';
    var s = '', th = Math.floor(n / 1000), hu = Math.floor(n % 1000 / 100), te = Math.floor(n % 100 / 10), on = n % 10;
    if (th) s += (th === 1 ? '' : t[th]) + '천';
    if (hu) s += (hu === 1 ? '' : t[hu]) + '백';
    if (te) s += (te === 1 ? '' : t[te]) + '십';
    if (on) s += t[on];
    return s;
  }

  // ---------- 한국어 조사 (받침 판정) ----------
  function hasBatchimWord(w) { w = String(w); if (!w.length) return false; var c = w.charCodeAt(w.length - 1); if (c < 0xAC00 || c > 0xD7A3) return /[a-zA-Z0-9]/.test(w.slice(-1)); return ((c - 0xAC00) % 28) !== 0; }
  function josa(w, b, no) { return hasBatchimWord(w) ? b : no; }        // 단어 뒤 을/를, 이/가, 은/는, 와/과, 이에요/예요 …
  var DIG_BATCHIM = { 1: 1, 3: 1, 6: 1, 7: 1, 8: 1, 0: 1 };            // 일 삼 육 칠 팔 영(10·100·1000…) 받침 있음
  function numHasBatchim(n) { n = Math.abs(Number(n)); return n % 10 === 0 || !!DIG_BATCHIM[n % 10]; }
  function eul(n) { return numHasBatchim(n) ? '을' : '를'; }
  function iGa(n) { return numHasBatchim(n) ? '이' : '가'; }
  function eunNeun(n) { return numHasBatchim(n) ? '은' : '는'; }
  function gwa(n) { return numHasBatchim(n) ? '과' : '와'; }
  function euro(n) { n = Math.abs(Number(n)); return [0, 3, 6].indexOf(n % 10) >= 0 ? '으로' : '로'; }
  function keul(w) { return josa(w, '을', '를'); }
  function iGaW(w) { return josa(w, '이', '가'); }
  function eunNeunW(w) { return josa(w, '은', '는'); }
  function gwaW(w) { return josa(w, '과', '와'); }
  function euroW(w) { var c = String(w).charCodeAt(String(w).length - 1), b = (c - 0xAC00) % 28; return b === 0 || b === 8 ? '로' : '으로'; }
  function copula(w) { return w + (hasBatchimWord(w) ? '이에요' : '예요'); }

  // ---------- 템플릿 저장 구조 ----------
  var TL = {};   // unitId -> [lessonIdx] -> {low:[fn], mid:[fn], high:[fn]}
  var T = {};    // unitId -> diff -> [fn] (단원 전체 = 모든 차시 합본, 하위 호환)
  function defL(unit, li, diff, fns) {
    var arr = TL[unit] = TL[unit] || [];
    while (arr.length <= li) arr.push({ low: [], mid: [], high: [] });
    arr[li][diff] = (arr[li][diff] || []).concat(fns);
  }
  /* 3~6학년: 선생님 문제은행(assets/bank.json). 넣기 전에 tools/solve.cjs 로 모두 다시 풀어 본 문제들이다 */
  var BANK = {}, LV = { low: 0, mid: 1, high: 2 };
  var NEED = /graph|table|blocks|sequence/; /* 그림을 봐야만 풀 수 있는 문제 */
  function bankQ(q) {
    return function (r) {
      var o = [{ t: q[1], ok: true }].concat(q[2].map(function (t) { return { t: t }; })); shuffle(o, r);
      return { q: q[0], kind: 'choice', bank: true, choices: o.map(function (c) { return { t: c.t, vis: '' }; }), ans: o.findIndex(function (c) { return c.ok; }), vis: q[4] ? global.MWFig.draw(q[4], q[0]) : '', hint: '', sol: q[3], opt: !!q[4] && !NEED.test(q[4].kind) && !/각도기/.test(q[0]) };
    };
  }
  /* 첫 번째 힌트에는 정답이 보이면 안 된다 */
  function leaks(h, p) { var a = p.kind === 'choice' ? p.choices[p.ans].t : p.kind === 'num' ? p.ans : ''; if (!a || !h) return false; a = String(a).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); return new RegExp('(?<![\\d./가-힣])' + a + '(?![\\d/%]|\\.\\d|[가-힣]{2})').test(h) || a.length > 1 && /^[가-힣 ]+$/.test(a) && h.indexOf(a) >= 0; }
  var TIP0 = '아닌 것 같은 보기부터 하나씩 지워 봐요.';
  function loadBank(b) {
    b.u.forEach(function (u) { D.addUnit({ id: u[0], grade: u[1], sem: u[2], no: u[3], name: u[4] }, u[5]); UNIT_IDS.push(u[0]); BANK[u[0]] = b.q[u[0]]; });
  }
  function tplList(unit, diff, lesson) {
    if (BANK[unit]) { var o = []; BANK[unit].forEach(function (l, li) { if (lesson != null && lesson !== li) return; l[LV[diff]].forEach(function (q, j) { o.push({ li: li, j: j, fn: bankQ(q) }); }); }); return o; }
    var les = TL[unit]; if (!les) return null;
    if (lesson != null && lesson !== undefined) {
      var l = les[lesson]; if (!l || !l[diff] || !l[diff].length) return null;
      return l[diff].map(function (fn, j) { return { li: lesson, j: j, fn: fn }; });
    }
    var out = [];
    les.forEach(function (l, li) { (l[diff] || []).forEach(function (fn, j) { out.push({ li: li, j: j, fn: fn }); }); });
    return out;
  }

  // ============================================================
  // 1학년 1학기
  // ============================================================

  // 1. 9까지의 수 — ①1~5 ②6~9 ③순서 ④1 큰·1 작은 수 ⑤0과 크기 비교
  defL('g1_1_01', 0, 'low', [
    function (r) { var o = pick(COUNT_OBJ, r), n = ri(1, 5, r); return N(o[1] + eunNeunW(o[1]) + ' 모두 몇 ' + o[2] + '일까요?', n, { vis: V.emoji(o[0].repeat(n)), hint: '하나씩 짚어 세어 보세요.' }); }
  ]);
  defL('g1_1_01', 0, 'mid', [
    function (r) {
      var n = ri(1, 5, r), em = pick(EMO, r), cs = pickN([1, 2, 3, 4, 5].filter(function (x) { return x !== n; }), 3, r);
      var opts = [{ vis: V.emoji(em.repeat(n)), ok: true }].concat(cs.map(function (c) { return { vis: V.emoji(em.repeat(c)) }; }));
      return C('개수가 ' + n + '개인 것을 고르세요.', opts, r, { hint: '하나씩 세어 보세요.' });
    }
  ]);
  defL('g1_1_01', 0, 'high', [
    function (r) { var o = pick(COUNT_OBJ, r), n = ri(1, 5, r); return numChoice(o[0] + ' ' + o[1] + eunNeunW(o[1]) + ' 모두 몇 ' + o[2] + '일까요?', n, deltaCands(n, [-1, 1, 2]), null, r, { vis: V.emoji(o[0].repeat(n)), hint: '하나씩 짚어 세어 보세요.' }); }
  ]);
  defL('g1_1_01', 1, 'low', [
    function (r) { var o = pick(COUNT_OBJ, r), n = ri(6, 9, r); return N(o[1] + eunNeunW(o[1]) + ' 모두 몇 ' + o[2] + '일까요?', n, { vis: V.emoji(o[0].repeat(n)), hint: '다섯 개를 먼저 세고 나머지를 세어 보세요.' }); }
  ]);
  defL('g1_1_01', 1, 'mid', [
    function (r) {
      var n = ri(6, 9, r), em = pick(EMO, r), cs = pickN([5, 6, 7, 8, 9].filter(function (x) { return x !== n; }), 3, r);
      var opts = [{ vis: V.emoji(em.repeat(n)), ok: true }].concat(cs.map(function (c) { return { vis: V.emoji(em.repeat(c)) }; }));
      return C('개수가 ' + n + '개인 것을 고르세요.', opts, r, { hint: '하나씩 세어 보세요.' });
    }
  ]);
  defL('g1_1_01', 1, 'high', [
    function (r) {
      var o = pick(COUNT_OBJ, r), n = ri(6, 9, r), extra = ri(1, 3, r), others = pickN(EMO.filter(function (e) { return e !== o[0]; }), extra, r);
      var arr = []; for (var i = 0; i < n; i++) arr.push(o[0]); others.forEach(function (e) { arr.push(e); });
      shuffle(arr, r);
      return N(o[0] + ' ' + o[1] + eunNeunW(o[1]) + ' 모두 몇 ' + o[2] + '일까요?', n, { vis: '<div class="vis-row">' + arr.map(function (x) { return '<span class="vis-item">' + x + '</span>'; }).join('') + '</div>', hint: o[1] + '만 찾아서 세어 보세요.' });
    }
  ]);
  defL('g1_1_01', 2, 'low', [
    function (r) { var arr = pickN(EMO, 5, r), k = ri(0, 4, r); return C('앞에서 ' + ORD[k] + '에 있는 것은 어느 것일까요?', arr.map(function (e) { return { t: e, ok: e === arr[k] }; }), r, { vis: V.emoji(arr.join(' ')), hint: '맨 앞부터 하나씩 세어 보세요.' }); }
  ]);
  defL('g1_1_01', 2, 'mid', [
    function (r) { var arr = pickN(EMO, 5, r), k = ri(0, 4, r); return numChoice(arr[k] + ' 그림은 앞에서 몇째에 있을까요?', k + 1, shuffle([1, 2, 3, 4, 5], r), function (v) { return ORD[v - 1]; }, r, { vis: V.emoji(arr.join(' ')), hint: '맨 앞부터 하나씩 세어 보세요.' }); }
  ]);
  defL('g1_1_01', 2, 'high', [
    function (r) { var arr = pickN(EMO, 5, r), k = ri(0, 4, r); return numChoice(arr[k] + ' 그림은 뒤에서 몇째에 있을까요?', 5 - k, shuffle([1, 2, 3, 4, 5], r), function (v) { return ORD[v - 1]; }, r, { vis: V.emoji(arr.join(' ')), hint: '맨 뒤부터 거꾸로 세어 보세요.' }); }
  ]);
  defL('g1_1_01', 3, 'low', [
    function (r) { var n = ri(1, 8, r); return N(n + '보다 1 큰 수는 얼마일까요?', n + 1, { hint: n + ' 다음에 오는 수예요.' }); }
  ]);
  defL('g1_1_01', 3, 'mid', [
    function (r) {
      var n = ri(2, 9, r), big = r() < 0.5;
      if (big && n < 9) return N(n + '보다 1 큰 수는 얼마일까요?', n + 1, { hint: n + ' 다음에 오는 수예요.' });
      return N(n + '보다 1 작은 수는 얼마일까요?', n - 1, { hint: n + ' 바로 앞에 오는 수예요.' });
    }
  ]);
  defL('g1_1_01', 3, 'high', [
    function (r) { var k = ri(2, 9, r); return N('□보다 1 큰 수가 ' + k + (numHasBatchim(k) ? '이에요.' : '예요.') + ' □에 알맞은 수는 얼마일까요?', k - 1, { hint: k + '보다 1 작은 수를 찾아요.' }); }
  ]);
  defL('g1_1_01', 4, 'low', [
    function (r) {
      if (r() < 0.5) return N('아무것도 없을 때의 수는 얼마일까요?', 0, { hint: '1보다 1 작은 수를 떠올려 보세요.' });
      return C('0에 대한 설명으로 맞는 것은 어느 것일까요?', [
        { t: '아무것도 없는 것을 나타내요', ok: true }, { t: '가장 큰 수예요' }, { t: '1보다 큰 수예요' }, { t: '수를 셀 때 쓰지 않아요' }
      ], r, { hint: '빈 접시에 사과가 몇 개 있는지 떠올려 보세요.' });
    }
  ]);
  defL('g1_1_01', 4, 'mid', [
    function (r) { var a = ri(1, 9, r), b = ri(0, 9, r); while (a === b) b = ri(0, 9, r); var big = r() < 0.5; var ans = big ? Math.max(a, b) : Math.min(a, b); return N(a + gwa(a) + ' ' + b + ' 중에서 더 ' + (big ? '큰' : '작은') + ' 수는 얼마일까요?', ans, { hint: '두 수를 순서대로 놓고 비교해 보세요.' }); }
  ]);
  defL('g1_1_01', 4, 'high', [
    function (r) { var arr = shufNums(0, 9, 4, r); var big = r() < 0.5, ans = big ? Math.max.apply(null, arr) : Math.min.apply(null, arr); return C('다음 수 중에서 가장 ' + (big ? '큰' : '작은') + ' 수를 고르세요.', arr.map(function (x) { return { t: String(x), ok: x === ans }; }), r, { hint: '0부터 9까지 수의 순서를 떠올려 보세요.' }); }
  ]);

  // 2. 여러 가지 모양 — ①찾기 ②공 ③상자 ④기둥
  var SHAPE_OBJ = {
    ball: [['⚽', '축구공'], ['🏀', '농구공'], ['🎾', '테니스공'], ['🏐', '배구공']],
    box: [['📦', '종이 상자'], ['🎁', '선물 상자'], ['🧊', '네모난 얼음']],
    cyl: [['🥫', '통조림 캔'], ['🔋', '건전지'], ['🧻', '두루마리 휴지']]
  };
  var SHAPE_NM = { ball: '공', box: '상자', cyl: '둥근기둥' };
  function shapeItem(r, kind) { var o = pick(SHAPE_OBJ[kind], r); return { t: o[0] + ' ' + o[1], vis: V.emoji(o[0], true), kind: kind }; }
  function otherKind(r, k) { return pick(['ball', 'box', 'cyl'].filter(function (x) { return x !== k; }), r); }
  function countShapeInRow(r, kind) {
    var n = ri(2, 4, r), total = ri(5, 7, r), arr = [];
    for (var k = 0; k < n; k++) arr.push(kind);
    while (arr.length < total) arr.push(otherKind(r, kind));
    shuffle(arr, r);
    var vis = '<div class="vis-row">' + arr.map(function (k) { return '<span class="vis-item">' + pick(SHAPE_OBJ[k], r)[0] + '</span>'; }).join('') + '</div>';
    return N(SHAPE_NM[kind] + ' 모양은 모두 몇 개일까요?', n, { vis: vis, hint: SHAPE_NM[kind] + ' 모양을 찾아 세어 보세요.' });
  }
  function chooseShape(r, kind) {
    var others = { ball: ['box', 'cyl'], box: ['ball', 'cyl'], cyl: ['ball', 'box'] }[kind];
    var opts = [Object.assign(shapeItem(r, kind), { ok: true }), shapeItem(r, others[0]), shapeItem(r, others[1])];
    return C(SHAPE_NM[kind] + ' 모양인 물건을 고르세요.', opts, r, { hint: kind === 'ball' ? '어느 쪽이 굴러다닐 수 있을까요?' : kind === 'box' ? '면이 반듯반듯한 모양이에요.' : '위와 아래가 동그란 모양이에요.' });
  }
  function notShapeQ(r, kind) {
    var ok = shapeItem(r, otherKind(r, kind)); ok.ok = true;
    var two = pickN(SHAPE_OBJ[kind], 2, r).map(function (o) { return { t: o[0] + ' ' + o[1], vis: V.emoji(o[0], true) }; });
    return C(SHAPE_NM[kind] + ' 모양이 아닌 물건을 고르세요.', [ok].concat(two), r, { hint: kind === 'ball' ? '둥글고 굴러가는 것이 공 모양이에요.' : kind === 'box' ? '면이 반듯반듯한 것이 상자 모양이에요.' : '위와 아래가 동그랗고 길쭉한 것이 둥근기둥 모양이에요.' });
  }
  defL('g1_1_02', 0, 'low', [function (r) { return countShapeInRow(r, 'box'); }]);
  defL('g1_1_02', 0, 'mid', [function (r) { return countShapeInRow(r, 'ball'); }]);
  defL('g1_1_02', 0, 'high', [function (r) { return countShapeInRow(r, 'cyl'); }]);
  defL('g1_1_02', 1, 'low', [function (r) { return chooseShape(r, 'ball'); }]);
  defL('g1_1_02', 1, 'mid', [function (r) { return countShapeInRow(r, 'ball'); }]);
  defL('g1_1_02', 1, 'high', [
    function (r) { return notShapeQ(r, 'ball'); }
  ]);
  defL('g1_1_02', 2, 'low', [function (r) { return chooseShape(r, 'box'); }]);
  defL('g1_1_02', 2, 'mid', [function (r) { return countShapeInRow(r, 'box'); }]);
  defL('g1_1_02', 2, 'high', [
    function (r) { return notShapeQ(r, 'box'); }
  ]);
  defL('g1_1_02', 3, 'low', [function (r) { return chooseShape(r, 'cyl'); }]);
  defL('g1_1_02', 3, 'mid', [function (r) { return countShapeInRow(r, 'cyl'); }]);
  defL('g1_1_02', 3, 'high', [
    function (r) { return notShapeQ(r, 'cyl'); }
  ]);

  // 3. 덧셈과 뺄셈 — ①모으기·가르기 ②덧셈식 ③뺄셈식 ④0 ⑤문장제
  defL('g1_1_03', 0, 'low', [
    function (r) { var a = ri(1, 4, r), b = ri(1, 9 - a, r); return N(a + gwa(a) + ' ' + b + eul(b) + ' 모으면 얼마일까요?', a + b, { vis: V.seqBoxes([a, '＋', b, '=', null]), hint: a + '에서 ' + b + '만큼 더 세어 보세요.' }); }
  ]);
  defL('g1_1_03', 0, 'mid', [
    function (r) { var t = ri(3, 9, r), p = ri(1, t - 1, r); return N(t + eul(t) + ' ' + p + gwa(p) + ' □로 가를 수 있어요. □에 알맞은 수는 얼마일까요?', t - p, { vis: V.seqBoxes([t, '=', p, '+', null]), hint: t + '에서 ' + p + eul(p) + ' 빼면 돼요.' }); }
  ]);
  defL('g1_1_03', 0, 'high', [
    function (r) { var t = ri(3, 9, r), b = ri(1, t - 1, r); return N('□와 ' + b + eul(b) + ' 모으면 ' + t + iGa(t) + ' 돼요. □에 알맞은 수는 얼마일까요?', t - b, { vis: V.seqBoxes([null, '+', b, '=', t]), hint: t + '에서 ' + b + eul(b) + ' 빼 보세요.' }); }
  ]);
  defL('g1_1_03', 1, 'low', [
    function (r) { var a = ri(1, 5, r), b = ri(1, 9 - a, r); return N(a + ' + ' + b + ' = □', a + b, { vis: V.seqBoxes([a, '+', b, '=', null]), hint: a + '에서 ' + b + '만큼 더 세어 보세요.' }); }
  ]);
  defL('g1_1_03', 1, 'mid', [
    function (r) { var a = ri(1, 5, r), b = ri(1, 9 - a, r), em = pick(EMO, r); return N('한 묶음에 ' + a + '개, 다른 묶음에 ' + b + '개가 있어요. 모두 몇 개일까요?', a + b, { vis: V.emoji(em.repeat(a) + ' + ' + em.repeat(b)), hint: a + '에서 ' + b + '만큼 더 세어 보세요.' }); }
  ]);
  defL('g1_1_03', 1, 'high', [
    function (r) { var c = ri(3, 9, r), b = ri(1, c - 1, r), a = c - b; return N('□ + ' + b + ' = ' + c, a, { vis: V.seqBoxes([null, '+', b, '=', c]), hint: c + '에서 ' + b + eul(b) + ' 빼 보세요.' }); }
  ]);
  defL('g1_1_03', 2, 'low', [
    function (r) { var t = ri(3, 9, r), p = ri(1, t - 1, r); return N(t + ' - ' + p + ' = □', t - p, { vis: V.seqBoxes([t, '-', p, '=', null]), hint: t + '에서 ' + p + eul(p) + ' 덜어 내요.' }); }
  ]);
  defL('g1_1_03', 2, 'mid', [
    function (r) { var t = ri(3, 9, r), p = ri(1, t - 1, r), w = pick([['🍬', '사탕'], ['🍪', '쿠키'], ['🍓', '딸기'], ['🍊', '귤']], r); return N(w[1] + iGaW(w[1]) + ' ' + t + '개 있었어요. ' + p + '개를 먹었어요. 남은 ' + w[1] + eunNeunW(w[1]) + ' 몇 개일까요?', t - p, { vis: V.emoji(w[0].repeat(t)), hint: t + '에서 ' + p + eul(p) + ' 빼면 돼요.' }); }
  ]);
  defL('g1_1_03', 2, 'high', [
    function (r) { var t = ri(5, 9, r), a = ri(1, t - 1, r); return N(t + ' - □ = ' + a + '에서 □에 알맞은 수는 얼마일까요?', t - a, { vis: V.seqBoxes([t, '-', null, '=', a]), hint: t + '에서 ' + a + eul(a) + ' 빼면 돼요.' }); }
  ]);
  defL('g1_1_03', 3, 'low', [
    function (r) { var n = ri(1, 9, r); if (r() < 0.5) return N('0 + ' + n + ' = □', n, { hint: '0을 더하면 그대로예요.' }); return N(n + ' + 0 = □', n, { hint: '0을 더하면 그대로예요.' }); }
  ]);
  defL('g1_1_03', 3, 'mid', [
    function (r) { var n = ri(1, 9, r); if (r() < 0.5) return N(n + ' - ' + n + ' = □', 0, { hint: '같은 수끼리 빼면 0이에요.' }); return N(n + ' - 0 = □', n, { hint: '0을 빼면 그대로예요.' }); }
  ]);
  defL('g1_1_03', 3, 'high', [
    function (r) { var n = ri(1, 9, r); if (r() < 0.5) return N('□ + 0 = ' + n + '에서 □에 알맞은 수는?', n, { hint: '0을 더해도 수는 그대로예요.' }); return N('□ - 0 = ' + n + '에서 □에 알맞은 수는?', n, { hint: '0을 빼도 수는 그대로예요.' }); }
  ]);
  var WORD_ADD = [['🐤', '병아리가', '마리', '더 오면'], ['🍎', '사과가', '개', '더 생기면'], ['🚗', '자동차가', '대', '더 오면'], ['🎈', '풍선이', '개', '더 생기면'], ['🐶', '강아지가', '마리', '더 오면'], ['🍪', '쿠키가', '개', '더 생기면']];
  defL('g1_1_03', 4, 'low', [
    function (r) { var a = ri(2, 5, r), b = ri(1, 9 - a, r), w = pick(WORD_ADD, r); return N(w[1] + ' ' + a + w[2] + ' 있어요. ' + b + w[2] + '가 ' + w[3] + ' 모두 몇 ' + w[2] + '일까요?', a + b, { vis: V.emoji(w[0].repeat(a) + ' + ' + w[0].repeat(b)), hint: a + '에서 ' + b + '만큼 더 세어 보세요.' }); }
  ]);
  defL('g1_1_03', 4, 'mid', [
    function (r) { var t = ri(4, 9, r), p = ri(1, t - 1, r); return N('사탕이 ' + t + '개 있었어요. ' + p + '개를 먹었어요. 남은 사탕은 몇 개일까요?', t - p, { hint: t + '에서 ' + p + eul(p) + ' 빼요.' }); }
  ]);
  defL('g1_1_03', 4, 'high', [
    function (r) { var a = ri(3, 9, r), b = ri(1, a - 1, r), w = pick([['빨간 풍선', '파란 풍선', '개'], ['남학생', '여학생', '명'], ['강아지', '고양이', '마리'], ['노란 색종이', '초록 색종이', '장']], r); return N(w[0] + iGaW(w[0]) + ' ' + a + w[2] + ', ' + w[1] + iGaW(w[1]) + ' ' + b + w[2] + ' 있어요. ' + w[0] + eunNeunW(w[0]) + ' ' + w[1] + '보다 몇 ' + w[2] + ' 더 많을까요?', a - b, { hint: a + '에서 ' + b + eul(b) + ' 빼 보세요.' }); }
  ]);

  // 4. 비교하기 — ①길이 ②무게 ③넓이 ④들이
  defL('g1_1_04', 0, 'low', [
    function (r) { var a = ri(3, 5, r), b = a + ri(2, 4, r), ls = r() < 0.5 ? [a, b] : [b, a]; return C('더 긴 막대는 어느 것일까요?', [{ t: '가', vis: V.barSVG(ls[0], '#60a5fa'), ok: ls[0] > ls[1] }, { t: '나', vis: V.barSVG(ls[1], '#f472b6'), ok: ls[1] > ls[0] }], r, { hint: '왼쪽 끝을 맞추어 놓고 길이를 비교해요.' }); }
  ]);
  defL('g1_1_04', 0, 'mid', [
    function (r) { var ls = [ri(3, 5, r), ri(6, 8, r), ri(9, 11, r)]; var cs = shuffle(['가', '나', '다'], r); var opts = ls.map(function (L, i) { return { t: cs[i], vis: V.barSVG(L, V.COLORS[i]), ok: L === Math.max.apply(null, ls) }; }); return C('가장 긴 막대는 어느 것일까요?', opts, r, { hint: '세 막대의 길이를 모두 비교해 보세요.' }); }
  ]);
  defL('g1_1_04', 0, 'high', [
    function (r) { var ls = [ri(3, 5, r), ri(6, 8, r), ri(9, 11, r)]; var cs = shuffle(['가', '나', '다'], r); var opts = ls.map(function (L, i) { return { t: cs[i], vis: V.barSVG(L, V.COLORS[i]), ok: L === Math.min.apply(null, ls) }; }); return C('가장 짧은 막대는 어느 것일까요?', opts, r, { hint: '세 막대의 길이를 모두 비교해 보세요.' }); }
  ]);
  var WEIGHT_PAIRS = [['🐘 코끼리', '🪶 깃털'], ['🚌 버스', '🚲 자전거'], ['🍉 수박', '🍎 사과'], ['📚 책 10권', '✏️ 연필 1자루'], ['🐻 곰', '🐭 쥐'], ['🪨 돌', '🎈 풍선']];
  defL('g1_1_04', 1, 'low', [
    function (r) { var p = pick(WEIGHT_PAIRS, r); return C('더 무거운 것은 어느 것일까요?', [{ t: p[0], ok: true }, { t: p[1] }], r, { hint: '들어 올렸을 때 더 힘이 드는 것을 골라요.' }); }
  ]);
  defL('g1_1_04', 1, 'mid', [
    function (r) { var p = pick(WEIGHT_PAIRS, r); return C('더 가벼운 것은 어느 것일까요?', [{ t: p[0] }, { t: p[1], ok: true }], r, { hint: '들어 올렸을 때 힘이 덜 드는 것을 골라요.' }); }
  ]);
  defL('g1_1_04', 1, 'high', [
    function (r) { var p = pick([['가방', '풍선'], ['수박', '사과'], ['코끼리', '개미'], ['책', '깃털'], ['주전자', '숟가락']], r); return C(p[0] + eunNeunW(p[0]) + ' ' + p[1] + '보다 (     ).', [{ t: '더 무거워요', ok: true }, { t: '더 가벼워요' }], r, { hint: '더 무거운 쪽에 알맞은 말을 넣어요.' }); }
  ]);
  function rectAreaOpts(r, which) {
    var w1 = ri(2, 4, r), h1 = ri(3, 5, r), w2 = w1 + ri(1, 3, r), h2 = h1 + ri(1, 2, r);
    var opts = [{ t: '가', vis: V.rectAreaSVG(w1, h1, '#86efac') }, { t: '나', vis: V.rectAreaSVG(w2, h2, '#fca5a5') }];
    opts[which === 'big' ? 1 : 0].ok = true;
    return opts;
  }
  defL('g1_1_04', 2, 'low', [
    function (r) { return C('더 넓은 것은 어느 것일까요?', rectAreaOpts(r, 'big'), r, { hint: '두 모양을 겹쳐 놓으면 어느 쪽이 남을까요?' }); }
  ]);
  defL('g1_1_04', 2, 'mid', [
    function (r) { return C('더 좁은 것은 어느 것일까요?', rectAreaOpts(r, 'small'), r, { hint: '두 모양을 겹쳐 놓으면 어느 쪽이 남을까요?' }); }
  ]);
  defL('g1_1_04', 2, 'high', [
    function (r) { var w1 = ri(2, 4, r), h1 = ri(3, 5, r), w2 = w1 + ri(1, 3, r), h2 = h1 + ri(1, 2, r); return C('가는 나보다 (     ).', [{ t: '더 좁아요', ok: true }, { t: '더 넓어요' }], r, { vis: '<div class="vis-row"><div><b>가</b>' + V.rectAreaSVG(w1, h1, '#86efac') + '</div><div><b>나</b>' + V.rectAreaSVG(w2, h2, '#fca5a5') + '</div></div>', hint: '두 모양을 겹쳐 놓으면 어느 쪽이 남을까요?' }); }
  ]);
  var CAP_PAIRS = [['🥛 컵', '🪣 양동이'], ['🥛 컵', '🛁 욕조'], ['🥄 숟가락', '🍲 냄비'], ['🥄 숟가락', '🪣 양동이'], ['🍲 냄비', '🛁 욕조']];
  defL('g1_1_04', 3, 'low', [
    function (r) { var p = pick(CAP_PAIRS, r); return C('물을 더 많이 담을 수 있는 그릇은 어느 것일까요?', [{ t: p[0] }, { t: p[1], ok: true }], r, { hint: '크고 넓은 그릇에 물이 더 많이 담겨요.' }); }
  ]);
  defL('g1_1_04', 3, 'mid', [
    function (r) { var p = pick(CAP_PAIRS, r); return C('물을 더 적게 담을 수 있는 그릇은 어느 것일까요?', [{ t: p[0], ok: true }, { t: p[1] }], r, { hint: '작고 좁은 그릇에 물이 더 적게 담겨요.' }); }
  ]);
  defL('g1_1_04', 3, 'high', [
    function (r) { var p = pick([['양동이', '종이컵'], ['욕조', '숟가락'], ['냄비', '숟가락'], ['양동이', '컵']], r); return C(p[0] + eunNeunW(p[0]) + ' ' + p[1] + '보다 (     ).', [{ t: '물을 더 많이 담을 수 있어요', ok: true }, { t: '물을 더 적게 담을 수 있어요' }], r, { hint: '어느 그릇이 더 많이 담을 수 있을까요?' }); }
  ]);

  // 5. 50까지의 수 — ①10과 십몇 ②10개씩 묶어 세기 ③50까지 순서 ④크기 비교
  defL('g1_1_05', 0, 'low', [
    function (r) { var n = ri(1, 9, r); return N('10 + ' + n + ' = □', 10 + n, { vis: V.seqBoxes([10, '+', n, '=', null]), hint: '10 다음에 ' + n + '만큼 더 센 수예요.' }); }
  ]);
  defL('g1_1_05', 0, 'mid', [
    function (r) { var n = ri(1, 9, r); return N('10이 1개, 1이 ' + n + '개인 수는 얼마일까요?', 10 + n, { hint: '10 다음에 ' + n + '만큼 더 센 수예요.' }); }
  ]);
  defL('g1_1_05', 0, 'high', [
    function (r) { var n = ri(1, 9, r); return N('10 + □ = ' + (10 + n) + '에서 □에 알맞은 수는?', n, { vis: V.seqBoxes([10, '+', null, '=', 10 + n]), hint: (10 + n) + '에서 10을 빼요.' }); }
  ]);
  defL('g1_1_05', 1, 'low', [
    function (r) { var k = ri(2, 5, r); return N('10이 ' + k + '개이면 얼마일까요?', k * 10, { hint: '10씩 뛰어 세어 보세요.' }); }
  ]);
  defL('g1_1_05', 1, 'mid', [
    function (r) { var k = ri(2, 4, r), n = ri(1, 9, r); return N('10이 ' + k + '개, 1이 ' + n + '개인 수는 얼마일까요?', k * 10 + n, { hint: k + '0에서 ' + n + '만큼 더 간 수예요.' }); }
  ]);
  defL('g1_1_05', 1, 'high', [
    function (r) {
      var t = ri(2, 4, r), o = ri(1, 9, r), n = t * 10 + o, alt = [o, t], o2 = o < 9 ? o + 1 : o - 1;
      var opts = [{ t: '10이 ' + t + '개, 1이 ' + o + '개', ok: true }, { t: '10이 ' + alt[0] + '개, 1이 ' + alt[1] + '개' }, { t: '10이 ' + (t + 1) + '개, 1이 ' + o + '개' }, { t: '10이 ' + t + '개, 1이 ' + o2 + '개' }];
      var seen = {}, fl = []; opts.forEach(function (x) { if (!seen[x.t]) { seen[x.t] = 1; fl.push(x); } });
      return C(n + eunNeun(n) + ' 10이 몇 개, 1이 몇 개로 이루어졌을까요?', fl, r, { hint: '10개씩 묶음과 낱개로 나누어 보세요.' });
    }
  ]);
  defL('g1_1_05', 2, 'low', [
    function (r) { var n = ri(10, 48, r); return N(n + '보다 1 큰 수는 얼마일까요?', n + 1, { hint: n + ' 다음에 오는 수예요.' }); }
  ]);
  defL('g1_1_05', 2, 'mid', [
    function (r) { var m = ri(11, 48, r); if (r() < 0.5) return N(m + ', □, ' + (m + 2) + '에서 □에 알맞은 수는?', m + 1, { vis: V.seqBoxes([m, null, m + 2]), hint: m + gwa(m) + ' ' + (m + 2) + ' 사이의 수예요.' }); return N('' + m + '보다 1 작은 수는 얼마일까요?', m - 1, { hint: m + ' 바로 앞에 오는 수예요.' }); }
  ]);
  defL('g1_1_05', 2, 'high', [
    function (r) { var t = ri(1, 3, r) * 10; return N('10씩 뛰어 세기: ' + t + ', ' + (t + 10) + ', □', t + 20, { vis: V.seqBoxes([t, t + 10, null]), hint: '10씩 커지는 수예요.' }); }
  ]);
  defL('g1_1_05', 3, 'low', [
    function (r) { var a = ri(30, 48, r), b = ri(10, 29, r); var big = r() < 0.5; return N(a + gwa(a) + ' ' + b + ' 중에서 더 ' + (big ? '큰' : '작은') + ' 수는 얼마일까요?', big ? a : b, { hint: '10개씩 묶음의 수부터 비교해요.' }); }
  ]);
  defL('g1_1_05', 3, 'mid', [
    function (r) { var arr = shufNums(10, 49, 3, r); var big = r() < 0.5, ans = big ? Math.max.apply(null, arr) : Math.min.apply(null, arr); return C('세 수 중에서 가장 ' + (big ? '큰' : '작은') + ' 수를 고르세요.', arr.map(function (x) { return { t: String(x), ok: x === ans }; }), r, { hint: '10개씩 묶음의 수부터 비교해요.' }); }
  ]);
  defL('g1_1_05', 3, 'high', [
    function (r) { var arr = shufNums(1, 50, 4, r); var ans = Math.max.apply(null, arr); return C('네 수 중에서 가장 큰 수를 고르세요.', arr.map(function (x) { return { t: String(x), ok: x === ans }; }), r, { hint: '10개씩 묶음이 많은 수부터 찾아보세요.' }); }
  ]);

  // ============================================================
  // 1학년 2학기
  // ============================================================

  // 1. 100까지의 수 — ①60~90 ②99까지의 수와 순서 ③크기 비교 ④짝수와 홀수
  defL('g1_2_01', 0, 'low', [
    function (r) { var k = ri(6, 9, r); return N('10이 ' + k + '개인 수는 얼마일까요?', k * 10, { hint: '10씩 뛰어 세어 보세요.' }); }
  ]);
  defL('g1_2_01', 0, 'mid', [
    function (r) { var a = ri(6, 9, r), b = ri(1, 9, r); return N('10이 ' + a + '개, 1이 ' + b + '개인 수는 얼마일까요?', a * 10 + b, { hint: a + '0에서 ' + b + '만큼 더 간 수예요.' }); }
  ]);
  defL('g1_2_01', 0, 'high', [
    function (r) { var a = ri(5, 7, r); return N('10씩 뛰어 세기: ' + a * 10 + ', ' + (a + 1) * 10 + ', □', (a + 2) * 10, { vis: V.seqBoxes([a * 10, (a + 1) * 10, null]), hint: '10씩 커져요.' }); }
  ]);
  defL('g1_2_01', 1, 'low', [
    function (r) { var n = ri(60, 98, r); return N(n + '보다 1 큰 수는 얼마일까요?', n + 1, { hint: n + ' 다음 수예요.' }); }
  ]);
  defL('g1_2_01', 1, 'mid', [
    function (r) { var n = ri(61, 99, r); return N(n + '보다 1 작은 수는 얼마일까요?', n - 1, { hint: n + ' 바로 앞 수예요.' }); }
  ]);
  defL('g1_2_01', 1, 'high', [
    function (r) { var m = ri(61, 97, r); return N(m + ', □, ' + (m + 2) + '에서 □에 알맞은 수는?', m + 1, { vis: V.seqBoxes([m, null, m + 2]), hint: m + gwa(m) + ' ' + (m + 2) + ' 사이의 수예요.' }); }
  ]);
  defL('g1_2_01', 2, 'low', [
    function (r) { var a = ri(51, 99, r), b = ri(51, 99, r); while (a === b) b = ri(51, 99, r); var big = r() < 0.5; return N(a + gwa(a) + ' ' + b + ' 중에서 더 ' + (big ? '큰' : '작은') + ' 수는 얼마일까요?', big ? Math.max(a, b) : Math.min(a, b), { hint: '10개씩 묶음의 수부터 비교해요.' }); }
  ]);
  defL('g1_2_01', 2, 'mid', [
    function (r) { var arr = shufNums(12, 99, 4, r); var big = r() < 0.5, ans = big ? Math.max.apply(null, arr) : Math.min.apply(null, arr); return C('네 수 중에서 가장 ' + (big ? '큰' : '작은') + ' 수를 고르세요.', arr.map(function (x) { return { t: String(x), ok: x === ans }; }), r, { hint: '10개씩 묶음의 수부터 차례로 비교해 보세요.' }); }
  ]);
  defL('g1_2_01', 2, 'high', [
    function (r) { var a = ri(60, 90, r), ans = a + ri(1, 9, r); return numChoice(a + '보다 큰 수를 고르세요.', ans, [a, a - ri(1, 9, r), a - ri(10, 20, r)], null, r, { hint: '10개씩 묶음의 수부터 비교해요.' }); }
  ]);
  function evenOddQ(r, wantEven) {
    /* 1학년은 20까지의 수에서 짝수와 홀수를 배운다 */
    var ev = [], od = []; for (var x = 1; x <= 20; x++) (x % 2 ? od : ev).push(x);
    var n = pick(wantEven ? ev : od, r), cands = pickN(wantEven ? od : ev, 3, r);
    return numChoice((wantEven ? '짝수' : '홀수') + '인 수를 고르세요.', n, cands, null, r, { hint: wantEven ? '짝수는 둘씩 짝을 지으면 남는 것이 없어요.' : '홀수는 둘씩 짝을 지으면 하나가 남아요.' });
  }
  defL('g1_2_01', 3, 'low', [function (r) { return evenOddQ(r, true); }]);
  defL('g1_2_01', 3, 'mid', [function (r) { return evenOddQ(r, false); }]);
  defL('g1_2_01', 3, 'high', [
    function (r) { var n = ri(5, 10, r) * 2; return N('1부터 ' + n + '까지의 수 중에서 짝수는 모두 몇 개일까요?', n / 2, { hint: '2, 4, 6, …처럼 둘씩 묶어 세어 보세요.' }); }
  ]);

  // 2. 덧셈과 뺄셈(1) — ①세 수 ②10이 되는 더하기 ③10에서 빼기 ④10을 만들어 더하기
  defL('g1_2_02', 0, 'low', [
    function (r) { var a = ri(1, 3, r), b = ri(1, 3, r), c = ri(1, 9 - a - b, r); return N(a + ' + ' + b + ' + ' + c + ' = □', a + b + c, { vis: V.seqBoxes([a, '+', b, '+', c, '=', null]), hint: '앞의 두 수부터 차례로 더해요.' }); }
  ]);
  defL('g1_2_02', 0, 'mid', [
    function (r) { var a = ri(5, 10, r), b = ri(1, a - 2, r), c = ri(1, a - b - 1, r); return N(a + ' - ' + b + ' - ' + c + ' = □', a - b - c, { vis: V.seqBoxes([a, '-', b, '-', c, '=', null]), hint: '앞에서부터 차례로 빼요.' }); }
  ]);
  defL('g1_2_02', 0, 'high', [
    function (r) { var a = ri(2, 5, r), b = ri(1, 8 - a, r), c = ri(1, a + b - 1, r); return N(a + ' + ' + b + ' - ' + c + ' = □', a + b - c, { vis: V.seqBoxes([a, '+', b, '-', c, '=', null]), hint: '앞의 덧셈을 먼저 해요.' }); }
  ]);
  defL('g1_2_02', 1, 'low', [
    function (r) { var a = ri(1, 9, r); return N(a + ' + □ = 10', 10 - a, { vis: V.seqBoxes([a, '+', null, '=', 10]), hint: '10이 되는 짝을 찾아요.' }); }
  ]);
  defL('g1_2_02', 1, 'mid', [
    function (r) { var b = ri(1, 9, r); return N('□ + ' + b + ' = 10', 10 - b, { vis: V.seqBoxes([null, '+', b, '=', 10]), hint: '10이 되는 짝을 찾아요.' }); }
  ]);
  defL('g1_2_02', 1, 'high', [
    function (r) { var a = ri(1, 9, r), b = 10 - a; var seen = {}; var opts = [{ t: a + gwa(a) + ' ' + b, ok: true }, { t: a + gwa(a) + ' ' + (b - 1 > 0 ? b - 1 : b + 1) }, { t: (a + 1) + gwa(a + 1) + ' ' + b }, { t: a + gwa(a) + ' ' + (b + 1) }]; var fl = []; opts.forEach(function (x) { if (!seen[x.t]) { seen[x.t] = 1; fl.push(x); } }); while (fl.length < 4) { var x2 = ri(1, 9, r), y2 = ri(1, 9, r), t2 = x2 + gwa(x2) + ' ' + y2; if (!seen[t2] && x2 + y2 !== 10) { seen[t2] = 1; fl.push({ t: t2 }); } } return C('두 수의 합이 10이 되는 것을 고르세요.', fl, r, { hint: '10이 되는 두 수를 짝지어 보세요.' }); }
  ]);
  defL('g1_2_02', 2, 'low', [
    function (r) { var b = ri(1, 9, r); return N('10 - ' + b + ' = □', 10 - b, { vis: V.seqBoxes([10, '-', b, '=', null]), hint: '10을 ' + b + gwa(b) + ' 몇으로 가를 수 있는지 떠올려요.' }); }
  ]);
  defL('g1_2_02', 2, 'mid', [
    function (r) { var a = ri(1, 9, r); return N('10 - □ = ' + a, 10 - a, { vis: V.seqBoxes([10, '-', null, '=', a]), hint: '10을 ' + a + gwa(a) + ' 몇으로 가를 수 있는지 떠올려요.' }); }
  ]);
  defL('g1_2_02', 2, 'high', [
    function (r) { var b = ri(1, 8, r), c = ri(1, 9, r); return N('10 - ' + b + ' + ' + c + ' = □', 10 - b + c, { vis: V.seqBoxes([10, '-', b, '+', c, '=', null]), hint: '앞의 뺄셈을 먼저 해요.' }); }
  ]);
  defL('g1_2_02', 3, 'low', [
    function (r) { var a = ri(1, 9, r), c = ri(1, 9, r), b = 10 - a; return N(a + ' + ' + b + ' + ' + c + ' = □', 10 + c, { vis: V.seqBoxes([a, '+', b, '+', c, '=', null]), hint: a + gwa(a) + ' ' + b + eul(b) + ' 더해 10을 만들어요.' }); }
  ]);
  defL('g1_2_02', 3, 'mid', [
    function (r) { var a = ri(5, 9, r), b = ri(10 - a + 1, 9, r); return N(a + ' + ' + b + ' = □', a + b, { hint: a + eul(a) + ' 10으로 만들어 더해요.' }); }
  ]);
  defL('g1_2_02', 3, 'high', [
    function (r) { var a = ri(1, 9, r), b = ri(1, 9, r), c = 10 - b; return N(a + ' + ' + b + ' + ' + c + ' = □', a + 10, { vis: V.seqBoxes([a, '+', b, '+', c, '=', null]), hint: b + gwa(b) + ' ' + c + eul(c) + ' 더해 10을 만들어요.' }); }
  ]);

  // 3. 모양과 시각 — ①모양 찾기 ②모양 세기 ③몇 시 ④몇 시 30분
  function timeOpts(H, M, r) {
    var mk = function (h, m) { return (h % 12 || 12) + '시' + (m ? ' ' + m + '분' : ''); };
    var arr = [{ t: mk(H, M), ok: true }], used = {}; used[mk(H, M)] = 1;
    var cands = [[H + 1, M], [H - 1, M], [H + 2, M], [H, (M + 30) % 60], [H + 1, (M + 30) % 60], [H, M === 0 ? 30 : 0], [H - 2, M]];
    shuffle(cands, r);
    cands.forEach(function (c) { if (arr.length < 4) { var hh = ((c[0] - 1 + 12) % 12 + 12) % 12 + 1; var s = mk(hh, c[1]); if (!used[s]) { used[s] = 1; arr.push({ t: s }); } } });
    return arr;
  }
  var SHAPE3_NM = { tri: '세모', sq: '네모', circle: '동그라미' };
  defL('g1_2_03', 0, 'low', [
    function (r) { var t = pick(['tri', 'sq', 'circle'], r); return C('무슨 모양일까요?', ['tri', 'sq', 'circle'].map(function (k) { return { t: SHAPE3_NM[k], ok: k === t }; }), r, { vis: V.shapeSVG(t, pick(['#f87171', '#60a5fa', '#fbbf24', '#34d399'], r)), hint: '뾰족한 곳이 있는지, 몇 군데인지 살펴보세요.' }); }
  ]);
  defL('g1_2_03', 0, 'mid', [
    function (r) { var t = pick(['tri', 'sq', 'circle'], r), nm = SHAPE3_NM[t]; return C(nm + ' 모양은 어느 것일까요?', ['tri', 'sq', 'circle'].map(function (k, i) { return { t: '', vis: V.shapeSVG(k, V.COLORS[i]), ok: k === t }; }), r, { hint: '곧은 선이 몇 개인지 세어 보세요.' }); }
  ]);
  defL('g1_2_03', 0, 'high', [
    function (r) { var kinds = ['tri', 'sq', 'circle'], same = pick(kinds, r), diff = pick(kinds.filter(function (k) { return k !== same; }), r); var arr = [same, same, same, diff]; shuffle(arr, r); var labs = ['가', '나', '다', '라']; return C('모양이 다른 하나를 고르세요.', arr.map(function (k, i) { return { t: labs[i], vis: V.shapeSVG(k, V.COLORS[i]), ok: k === diff }; }), r, { hint: '같은 모양이 세 개, 다른 모양이 하나 있어요.' }); }
  ]);
  function shapeCountQ(r, kind) {
    var n = ri(5, 7, r), cnt = ri(2, 4, r), rest = ['tri', 'sq', 'circle'].filter(function (k) { return k !== kind; });
    var specs = []; for (var i = 0; i < cnt; i++) specs.push({ t: kind });
    while (specs.length < n) specs.push({ t: pick(rest, r) });
    shuffle(specs, r); specs.forEach(function (s) { s.c = pick(V.COLORS, r); });
    return N(SHAPE3_NM[kind] + ' 모양은 모두 몇 개일까요?', cnt, { vis: V.shapesRow(specs, 60), hint: SHAPE3_NM[kind] + ' 모양만 찾아서 세어 보세요.' });
  }
  defL('g1_2_03', 1, 'low', [function (r) { return shapeCountQ(r, 'sq'); }]);
  defL('g1_2_03', 1, 'mid', [function (r) { return shapeCountQ(r, 'tri'); }]);
  defL('g1_2_03', 1, 'high', [function (r) { return shapeCountQ(r, 'circle'); }]);
  defL('g1_2_03', 2, 'low', [
    function (r) { var h = ri(1, 12, r); return C('시계가 가리키는 시각은 몇 시일까요?', timeOpts(h, 0, r), r, { vis: V.clockSVG(h, 0), hint: '짧은바늘이 가리키는 숫자를 봐요.' }); }
  ]);
  defL('g1_2_03', 2, 'mid', [
    function (r) { var h = ri(1, 12, r), nx = (h % 12) + 1; return C('지금 ' + h + '시예요. 1시간 뒤는 몇 시일까요?', timeOpts(nx, 0, r), r, { vis: V.clockSVG(h, 0), hint: '1시간이 지나면 짧은바늘이 다음 숫자로 가요.' }); }
  ]);
  defL('g1_2_03', 2, 'high', [
    function (r) { var h = ri(1, 12, r), back = r() < 0.5, d = back ? 1 : 2; var target = ((h - 1 - (back ? d : -d) + 12 * 4) % 12) + 1; return C('지금 ' + h + '시예요. ' + d + '시간 ' + (back ? '전' : '뒤') + josa(back ? '전' : '뒤', '은', '는') + ' 몇 시일까요?', timeOpts(target, 0, r), r, { vis: V.clockSVG(h, 0), hint: '짧은바늘이 숫자 ' + d + '칸만큼 ' + (back ? '거꾸로 돌아가요.' : '더 가요.') }); }
  ]);
  defL('g1_2_03', 3, 'low', [
    function (r) { var h = ri(1, 12, r); return C('시계가 가리키는 시각은 몇 시 몇 분일까요?', timeOpts(h, 30, r), r, { vis: V.clockSVG(h, 30), hint: '긴바늘이 6을 가리키면 30분이에요.' }); }
  ]);
  defL('g1_2_03', 3, 'mid', [
    function (r) { var h = ri(1, 12, r); return N(h + '시 30분일 때 긴바늘은 몇을 가리킬까요?', 6, { vis: V.clockSVG(h, 30), hint: '그림에서 긴바늘을 찾아봐요. 긴바늘은 분을 나타내요.' }); }
  ]);
  defL('g1_2_03', 3, 'high', [
    function (r) { var h = ri(1, 12, r), nx = (h % 12) + 1; return C('지금 ' + h + '시 30분이에요. 1시간 뒤는 몇 시 몇 분일까요?', timeOpts(nx, 30, r), r, { vis: V.clockSVG(h, 30), hint: '1시간이 지나면 긴바늘은 한 바퀴 돌아 제자리로 와요.' }); }
  ]);

  // 4. 덧셈과 뺄셈(2) — ①받아올림 덧셈 ②받아내림 뺄셈 ③여러 방법 ④문장제
  defL('g1_2_04', 0, 'low', [
    function (r) { var a = ri(5, 9, r), b = ri(10 - a + 1, 9, r); return N(a + ' + ' + b + ' = □', a + b, { hint: a + eul(a) + ' 10으로 만들어 더해요.' }); }
  ]);
  defL('g1_2_04', 0, 'mid', [
    function (r) { var a = ri(5, 9, r), b = ri(10 - a + 1, 9, r), c = a + b; return N('□ + ' + b + ' = ' + c, a, { vis: V.seqBoxes([null, '+', b, '=', c]), hint: c + '에서 ' + b + eul(b) + ' 빼요.' }); }
  ]);
  defL('g1_2_04', 0, 'high', [
    function (r) { var a = ri(5, 9, r), b = ri(10 - a + 1, 9, r), w = pick([['🍬', '사탕', '개'], ['🍪', '쿠키', '개'], ['🎈', '풍선', '개'], ['🐤', '병아리', '마리']], r); return N(w[1] + ' ' + a + w[2] + '와 ' + b + w[2] + '가 있어요. 모두 몇 ' + w[2] + '일까요?', a + b, { vis: V.emoji(w[0].repeat(a) + ' + ' + w[0].repeat(b)), hint: a + eul(a) + ' 10으로 만들어 더해요.' }); }
  ]);
  defL('g1_2_04', 1, 'low', [
    function (r) { var a = ri(11, 18, r), b = ri(a - 9, 9, r); return N(a + ' - ' + b + ' = □', a - b, { hint: a + eul(a) + ' 10과 ' + (a - 10) + euro(a - 10) + ' 가르기해요.' }); }
  ]);
  defL('g1_2_04', 1, 'mid', [
    function (r) { var a = ri(11, 18, r), b = ri(a - 9, 9, r), c2 = a - b; return N(a + ' - □ = ' + c2, b, { vis: V.seqBoxes([a, '-', null, '=', c2]), hint: a + '에서 ' + c2 + eul(c2) + ' 빼요.' }); }
  ]);
  defL('g1_2_04', 1, 'high', [
    function (r) { var a = ri(11, 18, r), b = ri(a - 9, 9, r); return N('사탕이 ' + a + '개 있었어요. ' + b + '개를 먹었어요. 남은 사탕은 몇 개일까요?', a - b, { hint: a + eul(a) + ' 10과 ' + (a - 10) + euro(a - 10) + ' 가르기해서 빼요.' }); }
  ]);
  defL('g1_2_04', 2, 'low', [
    function (r) { var a1 = ri(6, 9, r), b1 = ri(3, 9, r), a2 = ri(6, 9, r), b2 = ri(3, 9, r); while (a1 + b1 === a2 + b2) b2 = ri(3, 9, r); var e1 = a1 + ' + ' + b1, e2 = a2 + ' + ' + b2, first = (a1 + b1) > (a2 + b2); return C('어느 식의 값이 더 클까요?', [{ t: e1, ok: first }, { t: e2, ok: !first }, { t: '두 식의 값이 같아요' }], r, { hint: '두 식을 각각 계산해 비교해요.' }); }
  ]);
  defL('g1_2_04', 2, 'mid', [
    function (r) { var a = ri(5, 9, r), b = ri(10 - a + 1, 9, r), c = ri(1, a + b - 2, r); return N(a + ' + ' + b + ' - ' + c + ' = □', a + b - c, { vis: V.seqBoxes([a, '+', b, '-', c, '=', null]), hint: '앞의 덧셈을 먼저 해요.' }); }
  ]);
  defL('g1_2_04', 2, 'high', [
    function (r) { var a = ri(11, 18, r), b = ri(a - 9, 9, r), c = ri(1, 9, r); return N(a + ' - ' + b + ' + ' + c + ' = □', a - b + c, { vis: V.seqBoxes([a, '-', b, '+', c, '=', null]), hint: '앞의 뺄셈을 먼저 해요.' }); }
  ]);
  defL('g1_2_04', 3, 'low', [
    function (r) { var a = ri(5, 9, r), b = ri(1, a - 1, r); return N('사탕이 ' + a + '개 있었어요. ' + b + '개를 먹으면 몇 개가 남을까요?', a - b, { hint: a + '에서 ' + b + eul(b) + ' 빼요.' }); }
  ]);
  defL('g1_2_04', 3, 'mid', [
    function (r) { var a = ri(5, 9, r), b = ri(10 - a + 1, 9, r); return N('운동장에 ' + a + '명이 놀고 있었어요. ' + b + '명이 더 오면 모두 몇 명일까요?', a + b, { hint: a + eul(a) + ' 10으로 만들어 더해요.' }); }
  ]);
  defL('g1_2_04', 3, 'high', [
    function (r) { var a = ri(11, 18, r), b = ri(a - 9, 9, r), c = ri(1, 5, r); return N('버스에 ' + a + '명이 타고 있었어요. 정류장에서 ' + b + '명이 내리고 ' + c + '명이 더 탔어요. 지금 버스에는 몇 명이 있을까요?', a - b + c, { hint: a + '에서 ' + b + eul(b) + ' 빼고 ' + c + eul(c) + ' 더해요.' }); }
  ]);

  // 5. 규칙 찾기 — ①반복 규칙 ②수 배열 ③규칙을 찾아 수 구하기 ④규칙 설명하기
  var PAT_SYM = ['⭐', '❤️', '🔵', '🔺', '🍎', '🍌', '🟡', '🟢', '🟣'];
  function patternQ(r, period) {
    var syms = pickN(PAT_SYM, period, r), seq = [];
    var n = period * 2 + ri(1, period - 1, r); // 규칙이 두 번 이상 온전히 보이게
    for (var i = 0; i < n; i++) seq.push(syms[i % period]);
    var ans = syms[n % period];
    var opts = syms.map(function (s) { return { t: s, ok: s === ans }; });
    return C('반복되는 규칙이에요. 다음에 올 것은 무엇일까요?', opts, r, { vis: '<div class="vis-emoji pattern">' + seq.join(' ') + ' <span class="qmark">?</span></div>', hint: '같은 모양이 몇 개마다 되풀이되는지 찾아보세요.' });
  }
  defL('g1_2_05', 0, 'low', [function (r) { return patternQ(r, 2); }]);
  defL('g1_2_05', 0, 'mid', [function (r) { return patternQ(r, 3); }]);
  defL('g1_2_05', 0, 'high', [function (r) { return patternQ(r, 4); }]);
  defL('g1_2_05', 1, 'low', [
    function (r) { var step = pick([2, 3], r), s = ri(1, 5, r), arr = [s, s + step, s + 2 * step, s + 3 * step, s + 4 * step]; var show = arr.slice(); show[3] = null; return N('수 배열의 빈칸에 알맞은 수는 얼마일까요?', arr[3], { vis: V.seqBoxes(show), hint: step + '씩 커지는 수예요.' }); }
  ]);
  defL('g1_2_05', 1, 'mid', [
    function (r) { var step = ri(3, 9, r), arr = [step, step * 2, step * 3, step * 4]; var show = arr.slice(); show[3] = null; return N(step + '씩 커지는 수: ' + arr[0] + ', ' + arr[1] + ', ' + arr[2] + ', □', arr[3], { vis: V.seqBoxes(show), hint: step + '씩 더해 가요.' }); }
  ]);
  defL('g1_2_05', 1, 'high', [
    function (r) { var step = ri(2, 4, r), s = ri(1, 6, r), arr = []; for (var i = 0; i < 6; i++) arr.push(s + i * step); var show = arr.slice(); show[4] = null; return N('수 배열의 빈칸에 알맞은 수는 얼마일까요?', arr[4], { vis: V.seqBoxes(show), hint: step + '씩 커지는 수예요.' }); }
  ]);
  defL('g1_2_05', 2, 'low', [
    function (r) { var s = ri(1, 3, r) * 5, arr = [s, s + 5, s + 10, s + 15]; var show = arr.slice(); show[3] = null; return N('5씩 뛰어 세어요. □에 알맞은 수는?', arr[3], { vis: V.seqBoxes(show), hint: '5씩 커지는 수예요.' }); }
  ]);
  defL('g1_2_05', 2, 'mid', [
    function (r) { var s = ri(1, 4, r) * 10, arr = [s, s + 10, s + 20, s + 30]; var show = arr.slice(); show[2] = null; return N('10씩 뛰어 세어요. □에 알맞은 수는?', arr[2], { vis: V.seqBoxes(show), hint: '10씩 커지는 수예요.' }); }
  ]);
  defL('g1_2_05', 2, 'high', [
    function (r) { var s = ri(20, 40, r), step = ri(3, 5, r), arr = [s, s - step, s - 2 * step, s - 3 * step]; var show = arr.slice(); show[3] = null; return N('수 배열의 빈칸에 알맞은 수는 얼마일까요?', arr[3], { vis: V.seqBoxes(show), hint: step + '씩 작아지는 수예요.' }); }
  ]);
  defL('g1_2_05', 3, 'low', [
    function (r) { var up = r() < 0.5, step = ri(2, 9, r), s = up ? ri(1, 5, r) : ri(step * 3 + 2, 40, r); var arr = [0, 1, 2, 3].map(function (i) { return up ? s + i * step : s - i * step; }); return C('수가 어떤 규칙으로 놓여 있을까요?', [{ t: step + '씩 커져요', ok: up }, { t: step + '씩 작아져요', ok: !up }, { t: (step - 1 > 0 ? step - 1 : step + 1) + '씩 커져요' }, { t: (step + 1) + '씩 작아져요' }], r, { vis: V.seqBoxes(arr), hint: '이웃한 두 수의 차를 구해 보세요.' }); }
  ]);
  defL('g1_2_05', 3, 'mid', [
    function (r) { var forUp = r() < 0.5, step = ri(3, 8, r), s = forUp ? ri(2, 8, r) : ri(step * 3 + 5, 50, r); var arr = [0, 1, 2, 3].map(function (i) { return forUp ? s + i * step : s - i * step; }); return C('수가 어떤 규칙으로 놓여 있을까요?', [{ t: step + '씩 커져요', ok: forUp }, { t: step + '씩 작아져요', ok: !forUp }, { t: (step - 2) + '씩 커져요' }, { t: (step + 2) + '씩 작아져요' }], r, { vis: V.seqBoxes(arr), hint: '이웃한 두 수의 차를 구해 보세요.' }); }
  ]);
  defL('g1_2_05', 3, 'high', [
    function (r) { var s = ri(1, 4, r), step = pick([3, 4, 5], r); return C(step + '씩 커지는 수 배열을 고르세요.', [{ t: [s, s + step, s + 2 * step, s + 3 * step].join(', '), ok: true }, { t: [s, s + step - 1, s + 2 * step - 2, s + 3 * step - 3].join(', ') }, { t: [s, s + step + 1, s + 2 * step + 2, s + 3 * step + 3].join(', ') }, { t: [s + 3 * step, s + 2 * step, s + step, s].join(', ') }], r, { hint: '이웃한 두 수의 차가 모두 같아야 해요.' }); }
  ]);

  // 6. 덧셈과 뺄셈(3) — ①(몇십몇)+(몇) ②(몇십)+(몇십) ③(몇십몇)-(몇십) ④문장제
  defL('g1_2_06', 0, 'low', [
    function (r) { var t = ri(2, 8, r), o = ri(1, 8, r), a = ri(1, 9 - o, r), n = t * 10 + o; return N(n + ' + ' + a + ' = □', n + a, { hint: '낱개끼리 더해요.' }); }
  ]);
  defL('g1_2_06', 0, 'mid', [
    function (r) { var t = ri(2, 9, r), o = ri(0, 8, r), a = ri(1, 9 - o, r), n = t * 10 + o; return N(n + ' + ' + a + ' = □', n + a, { hint: '10개씩 묶음은 그대로 두고 낱개끼리 더해요.' }); }
  ]);
  defL('g1_2_06', 0, 'high', [
    function (r) { var t = ri(1, 8, r), o = ri(0, 9, r), n = t * 10 + o, k = ri(1, 9 - t, r) * 10; return N(n + ' + ' + k + ' = □', n + k, { hint: '10개씩 묶음끼리 더해요.' }); }
  ]);
  defL('g1_2_06', 1, 'low', [
    function (r) { var a = ri(1, 4, r), b = ri(1, 9 - a, r); return N(a * 10 + ' + ' + b * 10 + ' = □', (a + b) * 10, { hint: '10이 모두 몇 개인지 세어요.' }); }
  ]);
  defL('g1_2_06', 1, 'mid', [
    function (r) { var t1 = ri(1, 4, r), t2 = ri(1, 8 - t1, r), o1 = ri(1, 8, r), o2 = ri(1, 9 - o1, r), a = t1 * 10 + o1, b = t2 * 10 + o2; return N(a + ' + ' + b + ' = □', a + b, { hint: '10개씩 묶음끼리, 낱개끼리 더해요.' }); }
  ]);
  defL('g1_2_06', 1, 'high', [
    function (r) { var t1 = ri(2, 6, r), t2 = ri(2, 9 - t1, r), o1 = ri(2, 7, r), o2 = ri(2, 9 - o1, r), a = t1 * 10 + o1, b = t2 * 10 + o2; return N(a + ' + ' + b + ' = □', a + b, { hint: '10개씩 묶음끼리, 낱개끼리 더해요.' }); }
  ]);
  defL('g1_2_06', 2, 'low', [
    function (r) { var t = ri(2, 9, r), o = ri(1, 9, r), n = t * 10 + o, k = ri(1, t - 1, r) * 10; return N(n + ' - ' + k + ' = □', n - k, { hint: '10개씩 묶음끼리 빼요.' }); }
  ]);
  defL('g1_2_06', 2, 'mid', [
    function (r) { var t = ri(2, 9, r), o = ri(1, 9, r), n = t * 10 + o, a = ri(1, o, r); return N(n + ' - ' + a + ' = □', n - a, { hint: '10개씩 묶음은 그대로 두고 낱개끼리 빼요.' }); }
  ]);
  defL('g1_2_06', 2, 'high', [
    function (r) { var t1 = ri(2, 9, r), t2 = ri(1, t1 - 1, r), o1 = ri(1, 9, r), o2 = ri(1, o1, r), a = t1 * 10 + o1, b = t2 * 10 + o2; return N(a + ' - ' + b + ' = □', a - b, { hint: '10개씩 묶음끼리, 낱개끼리 빼요.' }); }
  ]);
  defL('g1_2_06', 3, 'low', [
    function (r) { var t1 = ri(2, 5, r), t2 = ri(1, 9 - t1, r), o1 = ri(1, 5, r), o2 = ri(1, 9 - o1, r), a = t1 * 10 + o1, b = t2 * 10 + o2; return N('연필이 ' + a + '자루, 볼펜이 ' + b + '자루 있어요. 모두 몇 자루일까요?', a + b, { hint: '두 수를 더해요.' }); }
  ]);
  defL('g1_2_06', 3, 'mid', [
    function (r) { var t1 = ri(3, 9, r), t2 = ri(1, t1 - 1, r), o1 = ri(2, 9, r), o2 = ri(1, o1, r), c = t1 * 10 + o1, d = t2 * 10 + o2; return N('책이 ' + c + '권 있었어요. ' + d + '권을 읽었어요. 읽지 않은 책은 몇 권일까요?', c - d, { hint: '처음 수에서 읽은 수를 빼요.' }); }
  ]);
  defL('g1_2_06', 3, 'high', [
    function (r) { var t1 = ri(3, 6, r), t2 = ri(2, 9 - t1, r), o1 = ri(1, 4, r), o2 = ri(1, 9 - o1, r), a = t1 * 10 + o1, b = t2 * 10 + o2; return N('사과가 ' + a + '개, 귤이 ' + b + '개 있어요. 모두 몇 개일까요?', a + b, { hint: '10개씩 묶음끼리, 낱개끼리 더해요.' }); }
  ]);

  // ============================================================
  // 2학년 1학기
  // ============================================================

  // 1. 세 자리 수 — ①백과 몇백 ②세 자리 수 ③각 자리 숫자의 값 ④크기 비교
  defL('g2_1_01', 0, 'low', [
    function (r) { var k = ri(2, 9, r); return N(k + '백은 얼마일까요?', k * 100, { hint: '100이 ' + k + '개예요.' }); }
  ]);
  defL('g2_1_01', 0, 'mid', [
    function (r) { var a = ri(1, 7, r); return N('100씩 뛰어 세기: ' + a * 100 + ', ' + (a + 1) * 100 + ', □', (a + 2) * 100, { vis: V.seqBoxes([a * 100, (a + 1) * 100, null]), hint: '100씩 커져요.' }); }
  ]);
  defL('g2_1_01', 0, 'high', [
    function (r) { var n = ri(2, 8, r) * 100 + ri(0, 99, r); if (r() < 0.5) return N(n + '보다 100 큰 수는 얼마일까요?', n + 100, { hint: '백의 자리에 1을 더해요.' }); return N(n + '보다 100 작은 수는 얼마일까요?', n - 100, { hint: '백의 자리에서 1을 빼요.' }); }
  ]);
  defL('g2_1_01', 1, 'low', [
    function (r) { var h = ri(1, 9, r), t = ri(0, 9, r), o = ri(0, 9, r); if (t === 0 && o === 0) o = 5; var n = h * 100 + t * 10 + o; return N(korNum(n) + keul(korNum(n)) + ' 숫자로 쓰면 얼마일까요?', n, { hint: '백의 자리, 십의 자리, 일의 자리에 차례로 써요.' }); }
  ]);
  defL('g2_1_01', 1, 'mid', [
    function (r) { var n = ri(120, 980, r); var cands = [n + 100, n - 100, n + 10]; var seen = {}; var opts = [{ t: korNum(n), ok: true }]; cands.forEach(function (c) { if (c > 0 && !seen[korNum(c)] && korNum(c) !== korNum(n)) { seen[korNum(c)] = 1; opts.push({ t: korNum(c) }); } }); return C(n + eul(n) + ' 바르게 읽은 것은 어느 것일까요?', opts, r, { hint: '백의 자리부터 차례로 읽어요.' }); }
  ]);
  defL('g2_1_01', 1, 'high', [
    function (r) { var h = ri(1, 9, r), o = ri(1, 9, r), n = h * 100 + o; return N(korNum(n) + keul(korNum(n)) + ' 숫자로 쓰면 얼마일까요?', n, { hint: '십의 자리가 0이면 0은 읽지 않아요.' }); }
  ]);
    defL('g2_1_01', 2, 'low', [
    function (r) {
      var digs = pickN([1, 2, 3, 4, 5, 6, 7, 8, 9], 3, r), n = digs[0] * 100 + digs[1] * 10 + digs[2]; // 숫자 세 개가 모두 달라야 '3은 얼마?'가 하나로 정해져요
      var p = ri(0, 2, r); var val = digs[p] * Math.pow(10, 2 - p);
      return N(n + '에서 ' + digs[p] + eunNeun(digs[p]) + ' 얼마를 나타낼까요?', val, { hint: '몇의 자리에 있는 숫자인지 살펴보세요.' });
    }
  ]);
  defL('g2_1_01', 2, 'mid', [
    function (r) { var n = ri(120, 980, r); return N(n + '에서 백의 자리 숫자는 얼마일까요?', Math.floor(n / 100), { hint: '가장 왼쪽에 있는 숫자예요.' }); }
  ]);
  defL('g2_1_01', 2, 'high', [
    function (r) { var p = pick([1, 2], r), d = [ri(1, 9, r), ri(0, 9, r), ri(0, 9, r)]; d[p] = ri(1, 9, r); var n = d[0] * 100 + d[1] * 10 + d[2]; return N(n + '에서 ' + ['백', '십', '일'][p] + '의 자리 숫자가 나타내는 값은 얼마일까요?', d[p] * Math.pow(10, 2 - p), { hint: p === 1 ? '십의 자리 숫자는 10이 몇 개인지 나타내요.' : '일의 자리 숫자는 1이 몇 개인지 나타내요.' }); }
  ]);
  defL('g2_1_01', 3, 'low', [
    function (r) { var a = ri(100, 999, r), b = ri(100, 999, r); while (a === b) b = ri(100, 999, r); var big = r() < 0.5; return N(a + gwa(a) + ' ' + b + ' 중에서 더 ' + (big ? '큰' : '작은') + ' 수는 얼마일까요?', big ? Math.max(a, b) : Math.min(a, b), { hint: '백의 자리, 십의 자리, 일의 자리 순으로 비교해요.' }); }
  ]);
  defL('g2_1_01', 3, 'mid', [
    function (r) { var arr = shufNums(100, 999, 4, r); var big = r() < 0.5, ans = big ? Math.max.apply(null, arr) : Math.min.apply(null, arr); return C((big ? '가장 큰 수' : '가장 작은 수') + '를 고르세요.', arr.map(function (x) { return { t: String(x), ok: x === ans }; }), r, { hint: '백의 자리, 십의 자리, 일의 자리 순으로 비교해요.' }); }
  ]);
  defL('g2_1_01', 3, 'high', [
    function (r) { var a = ri(200, 800, r), ans = a + ri(10, 90, r); return numChoice(a + '보다 큰 수를 고르세요.', ans, [a, a - ri(10, 90, r), a - 100], null, r, { hint: '백의 자리부터 비교해요.' }); }
  ]);

  // 2. 여러 가지 도형 — ①삼각형·사각형·원 ②변과 꼭짓점 ③칠교판 ④쌓기나무
  var SHAPE_NM2 = { tri: '삼각형', sq: '사각형', pent: '오각형', hex: '육각형', circle: '원' };
  function shapeChoice(r, ask, okType, types) {
    types = types || ['tri', 'sq', 'pent', 'circle'];
    var opts = []; shuffle(types, r); types.forEach(function (k, i) { opts.push({ t: '', vis: V.shapeSVG(k, V.COLORS[i]), ok: k === okType }); });
    return C(ask, opts, r, { hint: '변과 꼭짓점의 수를 세어 보세요.' });
  }
  defL('g2_1_02', 0, 'low', [function (r) { return shapeChoice(r, '변이 3개인 도형은 어느 것일까요?', 'tri', ['tri', 'sq', 'pent', 'circle']); }]);
  defL('g2_1_02', 0, 'mid', [function (r) { return shapeChoice(r, '꼭짓점이 없는 도형은 어느 것일까요?', 'circle', ['circle', 'tri', 'sq', 'hex']); }]);
  defL('g2_1_02', 0, 'high', [function (r) { return shapeChoice(r, '변의 수가 4개인 도형은 어느 것일까요?', 'sq', ['tri', 'sq', 'pent', 'hex']); }]);
  defL('g2_1_02', 1, 'low', [
    function (r) { var t = pick(['tri', 'sq', 'pent', 'hex'], r), n = { tri: 3, sq: 4, pent: 5, hex: 6 }[t]; return N(SHAPE_NM2[t] + '의 변은 모두 몇 개일까요?', n, { vis: V.shapeSVG(t, pick(['#f87171', '#60a5fa', '#fbbf24', '#34d399'], r)), hint: '변의 수를 하나씩 세어 보세요.' }); }
  ]);
  defL('g2_1_02', 1, 'mid', [function (r) { return shapeChoice(r, '꼭짓점이 5개인 도형은 어느 것일까요?', 'pent', ['tri', 'sq', 'pent', 'hex']); }]);
  defL('g2_1_02', 1, 'high', [
    function (r) { var t = pick(['pent', 'hex'], r), n = t === 'pent' ? 5 : 6; return N(SHAPE_NM2[t] + '의 꼭짓점은 모두 몇 개일까요?', n, { vis: V.shapeSVG(t, pick(['#f87171', '#60a5fa', '#fbbf24', '#34d399'], r)), hint: '뾰족한 점의 수를 세어 보세요.' }); }
  ]);
  var TANGRAM = [{ t: 'tri', c: '#f87171' }, { t: 'tri', c: '#60a5fa' }, { t: 'tri', c: '#fbbf24' }, { t: 'tri', c: '#34d399' }, { t: 'tri', c: '#c084fc' }, { t: 'sq', c: '#fb923c' }, { t: 'para', c: '#2dd4bf' }];
  defL('g2_1_02', 2, 'low', [
    function (r) { var p = TANGRAM.slice(); shuffle(p, r); return N('칠교판 조각은 모두 몇 개일까요?', 7, { vis: V.shapesRow(p, 64), hint: '하나씩 세어 보세요.' }); }
  ]);
  defL('g2_1_02', 2, 'mid', [
    function (r) { var p = TANGRAM.slice(); shuffle(p, r); return N('칠교판 조각 중에서 삼각형은 모두 몇 개일까요?', 5, { vis: V.shapesRow(p, 64), hint: '세모난 조각만 세어 보세요.' }); }
  ]);
  defL('g2_1_02', 2, 'high', [
    function (r) { var p = TANGRAM.slice(); shuffle(p, r); return N('칠교판 조각 중에서 삼각형이 아닌 조각은 모두 몇 개일까요?', 2, { vis: V.shapesRow(p, 64), hint: '곧은 선이 4개인 조각을 세어 보세요.' }); }
  ]);
  var BLOCK_LAYOUTS = [[1, 1, 2], [1, 2, 1], [2, 1, 1], [1, 1, 1, 1], [2, 2], [2, 1, 2], [1, 2, 1, 1], [3, 1, 1], [1, 2, 2], [2, 2, 1], [1, 3, 1], [2, 1, 1, 2], [3, 2, 1], [2, 3, 2], [1, 2, 3, 1], [3, 1, 3], [2, 2, 2, 2]];
  defL('g2_1_02', 3, 'low', [function (r) { var cols = pick(BLOCK_LAYOUTS.slice(0, 6), r); return N('쌓기나무는 모두 몇 개일까요?', cols.reduce(function (a, b) { return a + b; }, 0), { vis: V.blocksSVG(cols), hint: '한 줄씩 위에서 아래로 차례차례 세어 보세요.' }); }]);
  defL('g2_1_02', 3, 'mid', [function (r) { var cols = pick(BLOCK_LAYOUTS.slice(6, 12), r); return N('쌓기나무는 모두 몇 개일까요?', cols.reduce(function (a, b) { return a + b; }, 0), { vis: V.blocksSVG(cols), hint: '한 줄씩 위에서 아래로 차례차례 세어 보세요.' }); }]);
  defL('g2_1_02', 3, 'high', [function (r) { var cols = pick(BLOCK_LAYOUTS.slice(12), r); return N('쌓기나무는 모두 몇 개일까요?', cols.reduce(function (a, b) { return a + b; }, 0), { vis: V.blocksSVG(cols), hint: '한 줄씩 위에서 아래로 차례차례 세어 보세요.' }); }]);

  // 3. 덧셈과 뺄셈 — ①받아올림 1번 ②받아올림 여러 번 ③받아내림 ④□ 구하기·세 수 ⑤문장제
  defL('g2_1_03', 0, 'low', [
    function (r) { var t = ri(1, 7, r), o = ri(5, 9, r), n = t * 10 + o, a = ri(10 - o, 9, r); if (n + a > 99) a = 99 - n; if (o + a < 10) a = 10 - o; return N(n + ' + ' + a + ' = □', n + a, { hint: '일의 자리에서 받아올림해요.' }); }
  ]);
  defL('g2_1_03', 0, 'mid', [
    function (r) { var o1 = ri(3, 9, r), o2 = ri(10 - o1, 9, r), t1 = ri(1, 4, r), t2 = ri(1, 8 - t1, r), a = t1 * 10 + o1, b = t2 * 10 + o2; return N(a + ' + ' + b + ' = □', a + b, { hint: '일의 자리끼리 더해 받아올림해요.' }); }
  ]);
  defL('g2_1_03', 0, 'high', [
    function (r) { var o1 = ri(4, 9, r), o2 = ri(10 - o1, 9, r), t1 = ri(2, 5, r), t2 = ri(2, 8 - t1, r), a = t1 * 10 + o1, b = t2 * 10 + o2; return N(a + ' + ' + b + ' = □', a + b, { hint: '일의 자리끼리 더해 받아올림해요.' }); }
  ]);
  defL('g2_1_03', 1, 'low', [
    function (r) { var t1 = ri(2, 5, r), t2 = ri(9 - t1, 8, r), o1 = ri(5, 9, r), o2 = ri(10 - o1, 9, r), a = t1 * 10 + o1, b = t2 * 10 + o2; return N(a + ' + ' + b + ' = □', a + b, { hint: '일의 자리와 십의 자리 모두 받아올림해요.' }); }
  ]);
  defL('g2_1_03', 1, 'mid', [
    function (r) { var t1 = ri(4, 7, r), t2 = ri(9 - t1, 9, r), o1 = ri(2, 9, r), o2 = ri(10 - o1, 9, r), a = t1 * 10 + o1, b = t2 * 10 + o2; return N(a + ' + ' + b + ' = □', a + b, { hint: '일의 자리에서 받아올림한 수를 십의 자리에도 더해요.' }); }
  ]);
  defL('g2_1_03', 1, 'high', [
    function (r) { var t1 = ri(5, 8, r), t2 = ri(9 - t1, 9, r), o1 = ri(3, 9, r), o2 = ri(10 - o1, 9, r), a = t1 * 10 + o1, b = t2 * 10 + o2; return N(a + ' + ' + b + ' = □', a + b, { hint: '일의 자리, 십의 자리 순서로 받아올림해요.' }); }
  ]);
  defL('g2_1_03', 2, 'low', [
    function (r) { var t = ri(4, 9, r), a = ri(2, 9, r); return N(t * 10 + ' - ' + a + ' = □', t * 10 - a, { hint: '십의 자리에서 10을 받아내려서 빼요.' }); }
  ]);
  defL('g2_1_03', 2, 'mid', [
    function (r) { var t = ri(2, 9, r), o = ri(1, 8, r), a = ri(o + 1, 9, r), n = t * 10 + o; return N(n + ' - ' + a + ' = □', n - a, { hint: '십의 자리에서 10을 받아내려서 빼요.' }); }
  ]);
  defL('g2_1_03', 2, 'high', [
    function (r) { var t1 = ri(4, 9, r), t2 = ri(1, 3, r), o1 = ri(1, 5, r), o2 = ri(o1 + 1, 9, r), c = t1 * 10 + o1, b = t2 * 10 + o2; return N(c + ' - ' + b + ' = □', c - b, { hint: '십의 자리에서 10을 받아내려서 빼요.' }); }
  ]);
  defL('g2_1_03', 3, 'low', [
    function (r) { var a = ri(21, 56, r), b = ri(14, 38, r); if (a + b > 99) b = 99 - a; return N('□ + ' + b + ' = ' + (a + b), a, { vis: V.seqBoxes([null, '+', b, '=', a + b]), hint: (a + b) + '에서 ' + b + eul(b) + ' 빼요.' }); }
  ]);
  defL('g2_1_03', 3, 'mid', [
    function (r) { var a = ri(36, 58, r), b = ri(18, 34, r); if (a + b > 99) b = 99 - a; var c = ri(11, Math.min(45, a + b - 2), r); return N(a + ' + ' + b + ' - ' + c + ' = □', a + b - c, { vis: V.seqBoxes([a, '+', b, '-', c, '=', null]), hint: '앞의 덧셈부터 계산해요.' }); }
  ]);
  defL('g2_1_03', 3, 'high', [
    function (r) { var a = ri(21, 50, r), b = ri(14, 30, r); if (r() < 0.5) return N(a + ' + □ = ' + (a + b), b, { vis: V.seqBoxes([a, '+', null, '=', a + b]), hint: (a + b) + '에서 ' + a + eul(a) + ' 빼요.' }); return N('□ - ' + b + ' = ' + a, a + b, { vis: V.seqBoxes([null, '-', b, '=', a]), hint: a + gwa(a) + ' ' + b + eul(b) + ' 더해요.' }); }
  ]);
  defL('g2_1_03', 4, 'low', [
    function (r) { var a = ri(28, 58, r), b = ri(16, 39, r); if (a + b > 99) b = 99 - a; return N('사과가 ' + a + '개 있어요. ' + b + '개를 더 받으면 모두 몇 개일까요?', a + b, { hint: '두 수를 더해요.' }); }
  ]);
  defL('g2_1_03', 4, 'mid', [
    function (r) { var c = ri(52, 95, r), d = ri(18, 39, r); return N('책이 ' + c + '권 있었는데 ' + d + '권을 빌려 갔어요. 남은 책은 몇 권일까요?', c - d, { hint: '처음 수에서 빌려 간 수를 빼요.' }); }
  ]);
  defL('g2_1_03', 4, 'high', [
    function (r) { var a = ri(50, 80, r), b = ri(18, 35, r), c = ri(5, 99 - (a - b), r); return N('사과가 ' + a + '개 있었어요. ' + b + '개를 먹고 ' + c + '개를 더 받았어요. 지금 사과는 몇 개일까요?', a - b + c, { hint: a + '에서 ' + b + eul(b) + ' 빼고 ' + c + eul(c) + ' 더해요.' }); }
  ]);

  // 4. 길이 재기 — ①1cm ②자로 재기 ③어림하기 ④합과 차
  defL('g2_1_04', 0, 'low', [
    function (r) { var k = ri(2, 9, r); return N('1cm가 ' + k + '개인 길이는 몇 cm일까요?', k, { hint: '1cm를 ' + k + '번 이어 붙인 길이예요.' }); }
  ]);
  defL('g2_1_04', 0, 'mid', [
    function (r) { var len = ri(2, 9, r); return N('자로 잰 길이는 몇 cm일까요?', len, { vis: V.rulerSVG(len, { color: pick(V.COLORS, r) }), hint: '0에서 시작해 끝나는 눈금을 읽어요.' }); }
  ]);
  defL('g2_1_04', 0, 'high', [
    function (r) { var len = ri(5, 9, r), a = ri(1, len - 1, r), more = r() < 0.5; return N(len + 'cm보다 ' + a + 'cm ' + (more ? '더 길면' : '더 짧으면') + ' 몇 cm일까요?', more ? len + a : len - a, { vis: V.rulerSVG(len, { color: pick(V.COLORS, r) }), hint: more ? len + ' + ' + a + eul(a) + ' 계산해요.' : len + '에서 ' + a + eul(a) + ' 빼요.' }); }
  ]);
  defL('g2_1_04', 1, 'low', [
    function (r) { var len = ri(3, 9, r); return N('자로 잰 길이는 몇 cm일까요?', len, { vis: V.rulerSVG(len, { color: pick(V.COLORS, r) }), hint: '0에서 시작해 끝나는 눈금을 읽어요.' }); }
  ]);
  defL('g2_1_04', 1, 'mid', [
    function (r) { var a = ri(4, 7, r), b = a + ri(2, 4, r); if (b > 14) b = 14; return N('두 막대의 길이의 차는 몇 cm일까요?', b - a, { vis: V.rulerTwoSVG(a, b), hint: '긴 막대에서 짧은 막대의 길이를 빼요.' }); }
  ]);
  defL('g2_1_04', 1, 'high', [
    function (r) { var a = ri(3, 6, r), b = ri(5, 9, r); if (a === b) b = a + 1; return N('두 막대의 길이의 합은 몇 cm일까요?', a + b, { vis: V.rulerTwoSVG(a, b), hint: '두 막대의 길이를 더해요.' }); }
  ]);
  var LEN_ITEMS = [['✏️ 새 연필', 17, [1, 170]], ['📱 휴대 전화', 15, [1, 150]], ['📕 수학 교과서 긴 쪽', 28, [2, 280]], ['🥄 어른 숟가락', 20, [2, 200]]];
  defL('g2_1_04', 2, 'low', [
    function (r) { var it = pick(LEN_ITEMS, r); return numChoice(it[0] + '의 길이로 알맞은 것은 어느 것일까요?', it[1], it[2], function (v) { return v + 'cm'; }, r, { hint: '실제로 얼마쯤 될지 생각해 보세요.' }); }
  ]);
  defL('g2_1_04', 2, 'mid', [
    function (r) { var list = [['교실 문의 높이', 200, [2, 20]], ['색연필의 길이', 17, [1, 170]], ['엄지손가락의 길이', 5, [50, 500]], ['작은 우유갑의 높이', 10, [1, 100]]]; var it = pick(list, r); return numChoice(it[0] + euroW(it[0]) + ' 알맞은 것은 어느 것일까요?', it[1], it[2], function (v) { return v + 'cm'; }, r, { hint: '실제로 얼마쯤 될지 생각해 보세요.' }); }
  ]);
  defL('g2_1_04', 2, 'high', [
    function (r) { var list = [['2학년 학생의 키', 125, [12, 900]], ['교실 책상의 높이', 60, [6, 600]], ['동화책의 긴 쪽 길이', 25, [2, 250]], ['침대의 긴 쪽 길이', 200, [2, 20]]]; var it = pick(list, r); return numChoice(it[0] + euroW(it[0]) + ' 알맞은 것은 어느 것일까요?', it[1], it[2], function (v) { return v + 'cm'; }, r, { hint: '실제로 얼마쯤 될지 생각해 보세요.' }); }
  ]);
  defL('g2_1_04', 3, 'low', [
    function (r) { var len = ri(3, 9, r), a = ri(2, 5, r); return N('자로 잰 길이보다 ' + a + 'cm 더 길면 몇 cm일까요?', len + a, { vis: V.rulerSVG(len, { color: pick(V.COLORS, r) }), hint: len + ' + ' + a + eul(a) + ' 계산해요.' }); }
  ]);
  defL('g2_1_04', 3, 'mid', [
    function (r) { var a = ri(12, 18, r), b = ri(3, 7, r); return N('길이가 ' + a + 'cm인 리본에서 ' + b + 'cm를 잘라 냈어요. 남은 리본은 몇 cm일까요?', a - b, { hint: a + ' - ' + b + eul(b) + ' 계산해요.' }); }
  ]);
  defL('g2_1_04', 3, 'high', [
    function (r) { var a = ri(13, 19, r), b = ri(4, 9, r); if (a - b < 2) b = a - 2; if (r() < 0.5) return N('길이가 ' + a + 'cm인 끈과 ' + b + 'cm인 끈이 있어요. 두 끈의 길이의 차는 몇 cm일까요?', a - b, { hint: '긴 끈에서 짧은 끈의 길이를 빼요.' }); return N('길이가 ' + a + 'cm인 끈과 ' + b + 'cm인 끈이 있어요. 두 끈의 길이의 합은 몇 cm일까요?', a + b, { hint: '두 끈의 길이를 더해요.' }); }
  ]);

  // 5. 분류하기 — ①기준 정하기 ②분류하기 ③분류하고 세기 ④결과 나타내기
  var CLS_ITEMS = [['🐶', '강아지', '동물'], ['🍎', '사과', '과일'], ['🐱', '고양이', '동물'], ['🍌', '바나나', '과일'], ['🐟', '물고기', '동물'], ['🍇', '포도', '과일'], ['🐰', '토끼', '동물'], ['🍓', '딸기', '과일']];
  // 분류 기준: 함께 나오는 보기는 그림에 절대 들어맞지 않는 것만 써요
  var CLS_SETS = [['🍎 🍓 🍇', '🚗 🚌 ✈️', '먹는 것과 타는 것'], ['🐶 🐱 🐰', '🌳 🌷 🌻', '동물과 식물'], ['🍎 🍓 🍒', '🥒 🥦 🥬', '빨간색과 초록색'], ['⚽ 🏀 🎾', '✏️ 📕 📏', '공과 학용품'], ['👕 👖 🧦', '🍚 🍞 🍜', '입는 것과 먹는 것']];
  function clsQ(r) { var s = pick(CLS_SETS, r), o = pickN(CLS_SETS.filter(function (x) { return x !== s; }), 2, r); return C('이렇게 나누었어요. 어떤 기준으로 분류했을까요?', [{ t: s[2], ok: true }, { t: o[0][2] }, { t: o[1][2] }], r, { vis: '<div class="vis-groups"><div class="vgroup wide">' + s[0] + '</div><div class="vgroup wide">' + s[1] + '</div></div>', hint: '같은 무리끼리 무엇이 같은지 찾아보세요.' }); }
  defL('g2_1_05', 0, 'low', [
    function (r) { var it = pick(CLS_ITEMS, r); return C(it[0] + ' ' + it[1] + eunNeunW(it[1]) + ' 어느 쪽에 들어갈까요?', [{ t: it[2], ok: true }, { t: it[2] === '동물' ? '과일' : '동물' }], r, { hint: '스스로 움직이는지, 맛있게 먹는 열매인지 생각해요.' }); }
  ]);
  defL('g2_1_05', 0, 'mid', [
    function (r) { var fruits = CLS_ITEMS.filter(function (x) { return x[2] === '과일'; }), animals = pickN(CLS_ITEMS.filter(function (x) { return x[2] === '동물'; }), 2, r); var fr = pick(fruits, r); return C('동물이 아닌 것을 고르세요.', [{ t: fr[0] + ' ' + fr[1], ok: true }, { t: animals[0][0] + ' ' + animals[0][1] }, { t: animals[1][0] + ' ' + animals[1][1] }], r, { hint: '과일은 동물이 아니에요.' }); }
  ]);
  defL('g2_1_05', 0, 'high', [
    clsQ
  ]);
  var CLS3 = [['🐶', '강아지', '동물'], ['🍎', '사과', '과일'], ['🚌', '버스', '탈것'], ['🌷', '튤립', '꽃'], ['🐱', '고양이', '동물'], ['🍌', '바나나', '과일'], ['✈️', '비행기', '탈것'], ['🌻', '해바라기', '꽃']];
  defL('g2_1_05', 1, 'low', [
    function (r) { var it = pick(CLS3, r); var cats = ['동물', '과일', '탈것', '꽃'].filter(function (c) { return c !== it[2]; }); var cs = pickN(cats, 2, r); return C(it[0] + ' ' + it[1] + eunNeunW(it[1]) + ' 어디에 들어갈까요?', [{ t: it[2], ok: true }, { t: cs[0] }, { t: cs[1] }], r, { hint: '무엇인지 떠올리고 종류를 골라요.' }); }
  ]);
  defL('g2_1_05', 1, 'mid', [
    function (r) { var plants = CLS3.filter(function (x) { return x[2] === '꽃'; }), animals = CLS3.filter(function (x) { return x[2] === '동물'; }); var an = pick(animals, r), ps = pickN(plants, 2, r); return C('동물과 식물로 나눌 때 식물이 아닌 것은?', [{ t: an[0] + ' ' + an[1], ok: true }, { t: ps[0][0] + ' ' + ps[0][1] }, { t: ps[1][0] + ' ' + ps[1][1] }], r, { hint: '동물은 스스로 움직여요.' }); }
  ]);
  defL('g2_1_05', 1, 'high', [
    clsQ
  ]);
  defL('g2_1_05', 2, 'low', [
    function (r) { var n = ri(3, 6, r), m = ri(2, 5, r), arr = []; for (var i = 0; i < n; i++) arr.push('🐶'); for (var j = 0; j < m; j++) arr.push('🐱'); shuffle(arr, r); return N('🐶 강아지는 모두 몇 마리일까요?', n, { vis: '<div class="vis-row">' + arr.map(function (x) { return '<span class="vis-item">' + x + '</span>'; }).join('') + '</div>', hint: '강아지만 찾아서 세어 보세요.' }); }
  ]);
  defL('g2_1_05', 2, 'mid', [
    function (r) { var kinds = [['🐶', '강아지'], ['🐱', '고양이'], ['🐰', '토끼']], ti = ri(0, 2, r), n = ri(2, 4, r), total = ri(6, 8, r), arr = []; for (var i = 0; i < n; i++) arr.push(kinds[ti][0]); while (arr.length < total) arr.push(pick(kinds.filter(function (k, i) { return i !== ti; }), r)[0]); shuffle(arr, r); return N(kinds[ti][1] + eunNeunW(kinds[ti][1]) + ' 모두 몇 마리일까요?', n, { vis: '<div class="vis-row">' + arr.map(function (x) { return '<span class="vis-item">' + x + '</span>'; }).join('') + '</div>', hint: kinds[ti][1] + '만 찾아서 세어 보세요.' }); }
  ]);
  defL('g2_1_05', 2, 'high', [
    function (r) { var kinds = [['🐶', '강아지'], ['🐱', '고양이'], ['🐰', '토끼']]; var cs = pickN([2, 3, 4, 5], 3, r); var arr = []; kinds.forEach(function (k, i) { for (var j = 0; j < cs[i]; j++) arr.push(k[0]); }); shuffle(arr, r); var most = r() < 0.5, ans = most ? Math.max.apply(null, cs) : Math.min.apply(null, cs); var ai = cs.indexOf(ans); return C('가장 ' + (most ? '많은' : '적은') + ' 동물은 어느 것일까요?', kinds.map(function (k, i) { return { t: k[0] + ' ' + k[1], ok: i === ai }; }), r, { vis: '<div class="vis-row">' + arr.map(function (x) { return '<span class="vis-item">' + x + '</span>'; }).join('') + '</div>', hint: '동물마다 하나씩 세어 보세요.' }); }
  ]);
  defL('g2_1_05', 3, 'low', [
    function (r) { var a = ri(3, 6, r), c = ri(2, 5, r), b = a + c + ri(2, 5, r); return N('모두 ' + b + '개예요. 표의 □에 알맞은 수는 얼마일까요?', b - a - c, { vis: V.tableHTML(['색깔', '빨강', '파랑', '초록'], [['개수', a, null, c]]) + '<div class="vis-note">모두 ' + b + '개</div>', hint: '전체에서 아는 수를 빼요.' }); }
  ]);
  defL('g2_1_05', 3, 'mid', [
    function (r) { var c = ri(2, 6, r), a = c + ri(2, 4, r), dog = r() < 0.5; return N('표를 보고 ' + (dog ? '강아지는 고양이' : '고양이는 강아지') + '보다 몇 마리 더 많은지 구하세요.', a - c, { vis: V.tableHTML(['동물', '강아지', '고양이'], [['마리 수', dog ? a : c, dog ? c : a]]), hint: a + '에서 ' + c + eul(c) + ' 빼요.' }); }
  ]);
  defL('g2_1_05', 3, 'high', [
    function (r) { var a = ri(3, 6, r), b = ri(2, 5, r), c = ri(2, 5, r); return N('표를 보고 모두 몇 마리인지 구하세요.', a + b + c, { vis: V.tableHTML(['동물', '강아지', '고양이', '토끼'], [['마리 수', a, b, c]]), hint: '세 수를 모두 더해요.' }); }
  ]);

  // 6. 곱셈 — ①여러 방법으로 세기 ②묶어 세기 ③곱셈식 ④문장제
  defL('g2_1_06', 0, 'low', [
    function (r) { var a = ri(2, 5, r), b = ri(2, 4, r), em = pick(['🍎', '🍪', '⭐', '🎈'], r); return N(a + '씩 ' + b + '묶음은 모두 몇 개일까요?', a * b, { vis: V.groupsHTML(b, a, em), hint: a + '씩 ' + b + '번 더해요.' }); }
  ]);
  defL('g2_1_06', 0, 'mid', [
    function (r) { var a = ri(2, 5, r), b = ri(2, 5, r), parts = []; for (var i = 0; i < b; i++) parts.push(a); return N(parts.join(' + ') + ' = □', a * b, { hint: a + eul(a) + ' ' + b + '번 더한 것과 같아요.' }); }
  ]);
  defL('g2_1_06', 0, 'high', [
    function (r) { var a = ri(3, 6, r), b = ri(3, 6, r), em = pick(['🍓', '🐤', '🌸', '🍄'], r); return N(a + '씩 ' + b + '묶음은 모두 몇 개일까요?', a * b, { vis: V.groupsHTML(b, a, em), hint: a + ' × ' + b + eul(b) + ' 계산해요.' }); }
  ]);
  defL('g2_1_06', 1, 'low', [
    function (r) { var a = ri(2, 5, r), b = ri(2, 5, r); return N(a + '개씩 ' + b + '묶음이면 모두 몇 개일까요?', a * b, { hint: a + '씩 ' + b + '번 더해요.' }); }
  ]);
  defL('g2_1_06', 1, 'mid', [
    function (r) { var a = ri(2, 6, r), b = ri(2, 5, r); return N(a + '의 ' + b + '배는 얼마일까요?', a * b, { hint: a + iGa(a) + ' ' + b + '번 있어요.' }); }
  ]);
  defL('g2_1_06', 1, 'high', [
    function (r) { var a = ri(3, 9, r), b = ri(3, 6, r); return N(a + '씩 ' + b + '번 뛰어 세면 마지막 수는 얼마일까요?', a * b, { hint: a + ' × ' + b + eul(b) + ' 계산해요.' }); }
  ]);
  defL('g2_1_06', 2, 'low', [
    function (r) { var a = ri(2, 5, r), b = ri(2, 4, r), parts = []; for (var i = 0; i < b; i++) parts.push(a); return C(parts.join(' + ') + eul(a) + ' 곱셈식으로 나타낸 것은 어느 것일까요?', [{ t: a + ' × ' + b, ok: true }, { t: a + ' × ' + (b + 1) }, { t: (a + 1) + ' × ' + b }, { t: (a + 1) + ' × ' + (b + 1) }], r, { hint: a + iGa(a) + ' ' + b + '번 있어요.' }); }
  ]);
  defL('g2_1_06', 2, 'mid', [
    function (r) { var a = ri(2, 5, r), b = ri(1, 5, r); return N(a + ' × ' + b + ' = □', a * b, { hint: a + '씩 ' + b + '묶음이에요.' }); }
  ]);
  defL('g2_1_06', 2, 'high', [
    function (r) { var a = ri(2, 5, r), b = ri(2, 5, r); var em = pick(['🍎', '🍪', '⭐', '🎈'], r); return C('그림에 알맞은 곱셈식은 어느 것일까요?', [{ t: a + ' × ' + b, ok: true }, { t: a + ' × ' + (b + 1) }, { t: (a + 1) + ' × ' + b }, { t: (a + 1) + ' × ' + (b + 1) }], r, { vis: V.groupsHTML(b, a, em), hint: a + '개씩 ' + b + '묶음이에요.' }); }
  ]);
  defL('g2_1_06', 3, 'low', [
    function (r) { var a = ri(2, 6, r), b = ri(3, 6, r); return N('한 봉지에 사탕이 ' + a + '개씩 ' + b + '봉지 있어요. 모두 몇 개일까요?', a * b, { hint: a + ' × ' + b + eul(b) + ' 계산해요.' }); }
  ]);
  defL('g2_1_06', 3, 'mid', [
    function (r) { var a = ri(3, 5, r), b = ri(3, 5, r); return N('친구 ' + b + '명에게 ' + a + '개씩 사탕을 나누어 주면 모두 몇 개일까요?', a * b, { hint: a + ' × ' + b + eul(b) + ' 계산해요.' }); }
  ]);
  defL('g2_1_06', 3, 'high', [
    function (r) { var a = ri(2, 9, r), ans = ri(2, 9, r); return N('□ × ' + a + ' = ' + a * ans, ans, { vis: V.seqBoxes([null, '×', a, '=', a * ans]), hint: a + '단에서 ' + (a * ans) + iGa(a * ans) + ' 되는 경우를 찾아요.' }); }
  ]);

  // ============================================================
  // 2학년 2학기
  // ============================================================

  // 1. 네 자리 수 — ①1000과 몇천 ②네 자리 수 ③각 자리 숫자의 값 ④뛰어 세기와 크기 비교
  defL('g2_2_01', 0, 'low', [
    function (r) { if (r() < 0.5) return N('100이 10개이면 얼마일까요?', 1000, { hint: '100, 200, 300처럼 100씩 열 번 세어 보세요.' }); var k = ri(2, 9, r); return N('1000이 ' + k + '개인 수는 얼마일까요?', k * 1000, { hint: '1000이 ' + k + '개예요.' }); }
  ]);
  defL('g2_2_01', 0, 'mid', [
    function (r) { var k = ri(2, 9, r); return N(k + '천은 얼마일까요?', k * 1000, { hint: '1000이 ' + k + '개예요.' }); }
  ]);
  defL('g2_2_01', 0, 'high', [
    function (r) { var th = ri(1, 8, r), n = th * 1000 + ri(0, 999, r); if (r() < 0.5 || th === 1) return N(n + '보다 1000 큰 수는 얼마일까요?', n + 1000, { hint: '천의 자리 수에 1을 더해요.' }); return N(n + '보다 1000 작은 수는 얼마일까요?', n - 1000, { hint: '천의 자리 수에서 1을 빼요.' }); }
  ]);
  defL('g2_2_01', 1, 'low', [
    function (r) { var th = ri(1, 9, r), hu = ri(0, 9, r), te = ri(0, 9, r), on = ri(0, 9, r); if (hu + te + on === 0) on = 3; var n = th * 1000 + hu * 100 + te * 10 + on; return N(korNum(n) + keul(korNum(n)) + ' 숫자로 쓰면 얼마일까요?', n, { hint: '천의 자리부터 차례로 써요.' }); }
  ]);
  defL('g2_2_01', 1, 'mid', [
    function (r) { var n = ri(1200, 9800, r); var cands = [n + 1000, n - 1000, n + 100]; var seen = {}; var opts = [{ t: korNum(n), ok: true }]; cands.forEach(function (c) { if (c > 0 && c < 10000 && korNum(c) !== korNum(n) && !seen[korNum(c)]) { seen[korNum(c)] = 1; opts.push({ t: korNum(c) }); } }); return C(n + eul(n) + ' 바르게 읽은 것은 어느 것일까요?', opts, r, { hint: '천의 자리부터 차례로 읽어요.' }); }
  ]);
  defL('g2_2_01', 1, 'high', [
    function (r) { var th = ri(1, 9, r), o = ri(1, 9, r); var n = r() < 0.5 ? th * 1000 + o : th * 1000 + ri(1, 9, r) * 10; return N(korNum(n) + keul(korNum(n)) + ' 숫자로 쓰면 얼마일까요?', n, { hint: '0이 있는 자리는 숫자로 쓸 때 0을 써 줘요.' }); }
  ]);
  defL('g2_2_01', 2, 'low', [
    function (r) {
      var d = pickN([1, 2, 3, 4, 5, 6, 7, 8, 9], 4, r); // 숫자 네 개가 모두 달라야 답이 하나예요
      var n = d[0] * 1000 + d[1] * 100 + d[2] * 10 + d[3], p = ri(0, 3, r); var val = d[p] * Math.pow(10, 3 - p);
      return N(n + '에서 ' + d[p] + eunNeun(d[p]) + ' 얼마를 나타낼까요?', val, { hint: '몇의 자리에 있는 숫자인지 살펴보세요.' });
    }
  ]);
  defL('g2_2_01', 2, 'mid', [
    function (r) { var n = ri(1200, 9800, r); return N(n + '에서 천의 자리 숫자는 얼마일까요?', Math.floor(n / 1000), { hint: '가장 왼쪽에 있는 숫자예요.' }); }
  ]);
  defL('g2_2_01', 2, 'high', [
    function (r) { var p = pick([1, 2, 3], r), d = [ri(1, 9, r), ri(0, 9, r), ri(0, 9, r), ri(0, 9, r)]; d[p] = ri(1, 9, r); var n = d[0] * 1000 + d[1] * 100 + d[2] * 10 + d[3], nm = ['천', '백', '십', '일'][p]; return N(n + '에서 ' + nm + '의 자리 숫자가 나타내는 값은 얼마일까요?', d[p] * Math.pow(10, 3 - p), { hint: nm + '의 자리 숫자는 ' + Math.pow(10, 3 - p) + '이 몇 개인지 나타내요.' }); }
  ]);
  defL('g2_2_01', 3, 'low', [
    function (r) { var th = ri(1, 7, r), hu = ri(1, 8, r), a = th * 1000 + hu * 100; return N('100씩 뛰어 세기: ' + a + ', ' + (a + 100) + ', □', a + 200, { vis: V.seqBoxes([a, a + 100, null]), hint: '100씩 커져요.' }); }
  ]);
  defL('g2_2_01', 3, 'mid', [
    function (r) { var set = {}, arr = []; while (arr.length < 4) { var n = ri(1000, 9999, r); if (!set[n]) { set[n] = 1; arr.push(n); } } var big = r() < 0.5, ans = big ? Math.max.apply(null, arr) : Math.min.apply(null, arr); return C((big ? '가장 큰 수' : '가장 작은 수') + '를 고르세요.', arr.map(function (x) { return { t: String(x), ok: x === ans }; }), r, { hint: '천의 자리부터 차례로 비교해요.' }); }
  ]);
  defL('g2_2_01', 3, 'high', [
    function (r) { var k = ri(1, 7, r); return N('1000씩 뛰어 세기: ' + k * 1000 + ', ' + (k + 1) * 1000 + ', □', (k + 2) * 1000, { vis: V.seqBoxes([k * 1000, (k + 1) * 1000, null]), hint: '1000씩 커지는 수예요.' }); }
  ]);

  // 2. 곱셈구구 — ①2~5단 ②6~9단 ③0과 1 ④곱셈표와 □ 구하기
  defL('g2_2_02', 0, 'low', [
    function (r) { var a = pick([2, 3, 4, 5], r), b = ri(1, 5, r); return N(a + ' × ' + b + ' = □', a * b, { hint: a + '단을 떠올려 보세요.' }); }
  ]);
  defL('g2_2_02', 0, 'mid', [
    function (r) { var a = pick([2, 3, 4, 5], r), b = ri(2, 9, r); return N(a + ' × ' + b + ' = □', a * b, { hint: a + '씩 ' + b + '번 뛰어 세어요.' }); }
  ]);
  defL('g2_2_02', 0, 'high', [
    function (r) { var a = pick([2, 3, 4, 5], r), ans = ri(2, 9, r); return N('□ × ' + a + ' = ' + a * ans, ans, { vis: V.seqBoxes([null, '×', a, '=', a * ans]), hint: a + '단에서 ' + (a * ans) + iGa(a * ans) + ' 되는 경우를 찾아요.' }); }
  ]);
  defL('g2_2_02', 1, 'low', [
    function (r) { var a = ri(6, 9, r), b = ri(1, 5, r); return N(a + ' × ' + b + ' = □', a * b, { hint: a + '단을 떠올려 보세요.' }); }
  ]);
  defL('g2_2_02', 1, 'mid', [
    function (r) { var a = ri(6, 9, r), b = ri(2, 9, r); return N(a + ' × ' + b + ' = □', a * b, { hint: a + '씩 ' + b + '번 뛰어 세어요.' }); }
  ]);
  defL('g2_2_02', 1, 'high', [
    function (r) { var a = ri(6, 9, r), ans = ri(2, 9, r); return N('□ × ' + a + ' = ' + a * ans, ans, { vis: V.seqBoxes([null, '×', a, '=', a * ans]), hint: a + '단에서 ' + (a * ans) + iGa(a * ans) + ' 되는 경우를 찾아요.' }); }
  ]);
  defL('g2_2_02', 2, 'low', [
    function (r) { var a = ri(2, 9, r); return N(a + ' × 0 = □', 0, { hint: '어떤 수에 0을 곱하면 0이에요.' }); }
  ]);
  defL('g2_2_02', 2, 'mid', [
    function (r) { var a = ri(2, 9, r); return N(a + ' × 1 = □', a, { hint: '어떤 수에 1을 곱하면 그대로예요.' }); }
  ]);
  defL('g2_2_02', 2, 'high', [
    function (r) { var a = ri(2, 9, r); if (r() < 0.5) return N('□ × 1 = ' + a, a, { hint: '1을 곱하면 수가 그대로예요.' }); return N('0 × ' + a + ' = □', 0, { hint: '0을 곱하면 항상 0이에요.' }); }
  ]);
  defL('g2_2_02', 3, 'low', [
    function (r) { var a = ri(2, 9, r), ans = ri(2, 9, r); return N('□ × ' + a + ' = ' + a * ans, ans, { vis: V.seqBoxes([null, '×', a, '=', a * ans]), hint: a + '단에서 ' + (a * ans) + iGa(a * ans) + ' 되는 경우를 찾아요.' }); }
  ]);
  defL('g2_2_02', 3, 'mid', [
    function (r) { var a1 = ri(2, 9, r), b1 = ri(2, 9, r), a2 = ri(2, 9, r), b2 = ri(2, 9, r); while (a1 * b1 === a2 * b2) b2 = ri(2, 9, r); var e1 = a1 + ' × ' + b1, e2 = a2 + ' × ' + b2, first = a1 * b1 > a2 * b2; return C('어느 식의 값이 더 클까요?', [{ t: e1, ok: first }, { t: e2, ok: !first }, { t: '두 식의 값이 같아요' }], r, { hint: '두 식을 각각 계산해 비교해요.' }); }
  ]);
  defL('g2_2_02', 3, 'high', [
    function (r) { var k = ri(3, 9, r), i = ri(4, 6, r), arr = []; for (var j = 1; j <= 6; j++) arr.push(k * j); var show = arr.slice(0, 5); show[i - 1] = null; return N(k + '단 곱셈표에서 □에 알맞은 수는?', arr[i - 1], { vis: V.seqBoxes(show) + '<div class="vis-note">' + k + ' × ' + i + '</div>', hint: k + eul(k) + ' ' + i + '번 더해요.' }); }
  ]);

  // 3. 길이 재기 — ①1m ②1m와 cm ③합과 차 ④어림하기
  defL('g2_2_03', 0, 'low', [
    function (r) { return N('1m는 몇 cm일까요?', 100, { hint: '30cm 자 세 개를 이어도 1m가 안 돼요.' }); }
  ]);
  defL('g2_2_03', 0, 'mid', [
    function (r) { var k = ri(2, 4, r); return N(k + 'm는 몇 cm일까요?', k * 100, { hint: '1m가 100cm예요.' }); }
  ]);
  defL('g2_2_03', 0, 'high', [
    function (r) { var k = ri(2, 6, r); return N(k * 100 + 'cm는 몇 m일까요?', k, { hint: '100cm가 1m예요.' }); }
  ]);
  defL('g2_2_03', 1, 'low', [
    function (r) { var k = ri(1, 9, r); return N('1m ' + k * 10 + 'cm는 모두 몇 cm일까요?', 100 + k * 10, { hint: '1m를 100cm로 바꿔서 더해요.' }); }
  ]);
  defL('g2_2_03', 1, 'mid', [
    function (r) { var a = ri(1, 9, r), n = 100 + a * 10; var opts = [{ t: '1m ' + a * 10 + 'cm', ok: true }, { t: '10m ' + a * 10 + 'cm' }, { t: '1m ' + (a < 9 ? a * 10 + 10 : a * 10 - 10) + 'cm' }, { t: a + 'm 1cm' }]; var seen = {}, fl = []; opts.forEach(function (x) { if (!seen[x.t]) { seen[x.t] = 1; fl.push(x); } }); return C(n + 'cm를 m와 cm로 바르게 나타낸 것은?', fl, r, { hint: '100cm는 1m예요.' }); }
  ]);
  defL('g2_2_03', 1, 'high', [
    function (r) { var a = ri(1, 8, r), b = ri(1, 4, r); return N('1m ' + a * 10 + 'cm보다 ' + b * 10 + 'cm 더 길면 모두 몇 cm일까요?', 100 + a * 10 + b * 10, { hint: '1m를 100cm로 바꿔요.' }); }
  ]);
  defL('g2_2_03', 2, 'low', [
    function (r) { var k = ri(2, 4, r), b = ri(2, 6, r) * 10; return N(k + 'm - ' + b + 'cm = □cm', k * 100 - b, { hint: k + 'm를 ' + k * 100 + 'cm로 바꿔요.' }); }
  ]);
  defL('g2_2_03', 2, 'mid', [
    function (r) { var a = ri(2, 4, r), b = ri(1, 4, r), c = ri(1, a - 1, r), d = ri(2, 5, r); if (b < d) { b += 5; } var ans = (a * 100 + b * 10) - (c * 100 + d * 10); return N(a + 'm ' + b * 10 + 'cm - ' + c + 'm ' + d * 10 + 'cm = □cm', ans, { hint: '둘 다 cm로 바꿔서 빼요.' }); }
  ]);
  defL('g2_2_03', 2, 'high', [
    function (r) { var a = ri(1, 2, r), b = ri(2, 8, r), c = ri(1, 2, r), d = ri(1, 9, r); return N(a + 'm ' + b * 10 + 'cm + ' + c + 'm ' + d * 10 + 'cm = □cm', (a * 100 + b * 10) + (c * 100 + d * 10), { hint: '둘 다 cm로 바꿔서 더해요.' }); }
  ]);
  defL('g2_2_03', 3, 'low', [
    function (r) { var list = [['교실 문의 높이', '2m', ['20m', '20cm', '200m']], ['칠판의 긴 쪽 길이', '4m', ['4cm', '40cm', '40m']], ['작은 우유갑의 높이', '10cm', ['10m', '1m', '1cm']], ['버스의 길이', '11m', ['11cm', '1m', '110m']]]; var it = pick(list, r); return numChoice(it[0] + euroW(it[0]) + ' 알맞은 것은 어느 것일까요?', it[1], it[2], function (v) { return v; }, r, { hint: '실제 길이를 떠올려 보세요.' }); }
  ]);
  defL('g2_2_03', 3, 'mid', [
    function (r) { var list = [['새 연필의 길이', '17cm', ['17m', '1m', '2m']], ['교실 긴 쪽의 길이', '9m', ['9cm', '90m', '900m']], ['학교 수영장의 길이', '25m', ['25cm', '2m', '2cm']], ['손가락 한 마디의 길이', '2cm', ['2m', '20m', '1m']]]; var it = pick(list, r); return numChoice(it[0] + euroW(it[0]) + ' 알맞은 것은 어느 것일까요?', it[1], it[2], function (v) { return v; }, r, { hint: '실제 길이를 떠올려 보세요.' }); }
  ]);
  defL('g2_2_03', 3, 'high', [
    function (r) { var list = [['아파트 한 층의 높이', '3m', ['3cm', '30cm', '300m']], ['침대 긴 쪽의 길이', '2m', ['2cm', '20m', '200m']], ['운동장 한 바퀴의 길이', '200m', ['200cm', '2m', '20cm']], ['2학년 학생의 키', '1m 25cm', ['12m 50cm', '12cm', '5m']]]; var it = pick(list, r); return numChoice(it[0] + euroW(it[0]) + ' 알맞은 것은 어느 것일까요?', it[1], it[2], function (v) { return v; }, r, { hint: '실제 길이를 떠올려 보세요.' }); }
  ]);

  // 4. 시각과 시간 — ①몇 시 몇 분 ②1시간과 분 ③걸린 시간 ④달력과 요일
  var WD = ['월', '화', '수', '목', '금', '토', '일'];
  var mkTime = function (h, m) { return (h % 12 || 12) + '시' + (m ? ' ' + m + '분' : ''); };
  defL('g2_2_04', 0, 'low', [
    function (r) { var h = ri(1, 12, r), m = ri(1, 11, r) * 5; return C('시계가 가리키는 시각은 몇 시 몇 분일까요?', timeOpts(h, m, r), r, { vis: V.clockSVG(h, m), hint: '긴바늘이 가리키는 숫자에 5를 곱해요.' }); }
  ]);
  defL('g2_2_04', 0, 'mid', [
    function (r) { var h = ri(1, 12, r), m = pick([0, 30], r); return C('시계를 보고 알맞은 시각을 고르세요.', timeOpts(h, m, r), r, { vis: V.clockSVG(h, m), hint: m === 30 ? '긴바늘이 6을 가리켜요.' : '긴바늘이 12를 가리켜요.' }); }
  ]);
  defL('g2_2_04', 0, 'high', [
    function (r) { var h = ri(1, 12, r), m = ri(1, 11, r) * 5; return N(h + '시 ' + m + '분일 때 긴바늘은 몇을 가리킬까요?', m / 5, { vis: V.clockSVG(h, m), hint: '긴바늘이 숫자 한 칸을 갈 때마다 5분씩 지나요. 5분씩 뛰어 세어 봐요.' }); }
  ]);
  defL('g2_2_04', 1, 'low', [
    function (r) { var w = pick([['1시간', 60], ['2시간', 120], ['1시간 30분', 90], ['2시간 30분', 150]], r); return N(w[0] + '은 몇 분일까요?', w[1], { hint: w[1] === 60 ? '긴바늘이 한 바퀴 도는 데 걸리는 시간이에요.' : '1시간은 60분이에요.' }); }
  ]);
  defL('g2_2_04', 1, 'mid', [
    function (r) { var k = pick([70, 80, 90, 100, 110, 130, 140, 150], r), h = Math.floor(k / 60), m = k % 60, m2 = m === 50 ? 40 : m + 10; return C(k + '분은 몇 시간 몇 분일까요?', [{ t: h + '시간 ' + m + '분', ok: true }, { t: (h + 1) + '시간 ' + m + '분' }, { t: h + '시간 ' + m2 + '분' }, { t: (h + 1) + '시간 ' + m2 + '분' }], r, { hint: '60분이 1시간이에요.' }); }
  ]);
  defL('g2_2_04', 1, 'high', [
    function (r) { var h = ri(2, 4, r), m = ri(1, 5, r) * 10; var ans = h * 60 + m; return numChoice(h + '시간 ' + m + '분은 몇 분일까요?', ans, [h * 100 + m, h * 60, ans - 60, ans + 60], function (v) { return v + '분'; }, r, { hint: '1시간은 60분이에요. ' + h + ' × 60에 ' + m + eul(m) + ' 더해요.' }); }
  ]);
  defL('g2_2_04', 2, 'low', [
    function (r) { var a = ri(1, 8, r), d = ri(1, Math.min(4, 12 - a), r), b = a + d; return N(a + '시부터 ' + b + '시까지 걸린 시간은 몇 시간일까요?', d, { vis: V.clockSVG(a, 0) + V.clockSVG(b, 0), hint: '끝나는 시에서 시작한 시를 빼요.' }); }
  ]);
  defL('g2_2_04', 2, 'mid', [
    function (r) { var h = ri(1, 11, r), m = pick([0, 10, 20, 30, 40, 50], r), k = pick([10, 20, 30, 40, 50, 60], r); var tot = h * 60 + m + k; var H = Math.floor(tot / 60) % 12 || 12, M = tot % 60; var opts = [{ t: mkTime(H, M), ok: true }, { t: mkTime(H, (M + 10) % 60) }, { t: mkTime(H + 1, M) }, { t: mkTime(H - 1 || 12, M) }]; var seen = {}, fl = []; opts.forEach(function (o) { if (!seen[o.t]) { seen[o.t] = 1; fl.push(o); } }); return C(h + '시' + (m ? ' ' + m + '분' : '') + '에서 ' + k + '분 뒤는 몇 시 몇 분일까요?', fl, r, { hint: '분이 60이 되면 1시간으로 올려요.' }); }
  ]);
  defL('g2_2_04', 2, 'high', [
    function (r) { var h1 = ri(1, 7, r), m1 = ri(0, 11, r) * 5, dur = ri(4, 16, r) * 5; var tot = h1 * 60 + m1 + dur; var h2 = Math.floor(tot / 60), m2 = tot % 60; var q = mkTime(h1, m1) + '부터 ' + mkTime(h2, m2) + '까지 걸린 시간은 몇 분일까요?'; return N(q, dur, { vis: V.clockSVG(h1, m1) + V.clockSVG(h2, m2), hint: '두 시각을 분으로 바꿔서 빼요.' }); }
  ]);
  defL('g2_2_04', 3, 'low', [
    function (r) { var d = ri(1, 20, r), wd = ri(0, 6, r); return C('어느 달 ' + d + '일은 ' + WD[wd] + '요일이에요. ' + (d + 1) + '일은 무슨 요일일까요?', WD.map(function (w, i) { return { t: w + '요일', ok: i === (wd + 1) % 7 }; }), r, { hint: '요일은 월, 화, 수, 목, 금, 토, 일 순서로 돌아가요.' }); }
  ]);
  defL('g2_2_04', 3, 'mid', [
    function (r) { var d = ri(1, 20, r), wd = ri(0, 6, r); return C('어느 달 ' + d + '일은 ' + WD[wd] + '요일이에요. ' + (d + 7) + '일은 무슨 요일일까요?', WD.map(function (w, i) { return { t: w + '요일', ok: i === wd }; }), r, { hint: '7일이 지나면 같은 요일로 돌아와요.' }); }
  ]);
  defL('g2_2_04', 3, 'high', [
    function (r) { var wd = ri(0, 6, r), n = ri(8, 25, r); return C('어느 달 1일은 ' + WD[wd] + '요일이에요. ' + n + '일은 무슨 요일일까요?', WD.map(function (w, i) { return { t: w + '요일', ok: i === (wd + n - 1) % 7 }; }), r, { hint: '7일마다 같은 요일이 돌아와요. 1일, 8일, 15일, 22일은 같은 요일이에요.' }); }
  ]);

  // 5. 표와 그래프 — ①표로 나타내기 ②그래프로 나타내기 ③내용 알아보기 ④문제 해결하기
  var G_TABLES = [
    { labels: ['자동차', '버스', '자전거'], em: ['🚗', '🚌', '🚲'], unit: '대' },
    { labels: ['사과', '바나나', '귤'], em: ['🍎', '🍌', '🍊'], unit: '개' },
    { labels: ['강아지', '고양이', '토끼'], em: ['🐶', '🐱', '🐰'], unit: '마리' }
  ];
  function randCounts(r) { var a = ri(2, 4, r), b = a + ri(1, 3, r), c = ri(2, 9, r); if (c === a || c === b) c = Math.min(9, Math.max(1, a + b > 8 ? a - 1 : a + 1)); if (c === a || c === b) c = 9; if (c === a || c === b) c = 1; return [a, b, c]; }
  function takeGraph(r) { var g = pick(G_TABLES, r), cs = randCounts(r); return { g: g, cs: cs, total: cs.reduce(function (a, b) { return a + b; }, 0) }; }
  defL('g2_2_05', 0, 'low', [
    function (r) { var g = pick(G_TABLES, r), cs = randCounts(r), bi = ri(0, 2, r), arr = []; cs.forEach(function (c, i) { for (var j = 0; j < c; j++) arr.push(g.em[i]); }); shuffle(arr, r); return N('그림을 보고 표로 나타냈어요. 표의 □에 알맞은 수는 얼마일까요?', cs[bi], { vis: '<div class="vis-row small">' + arr.map(function (x) { return '<span class="vis-item">' + x + '</span>'; }).join('') + '</div>' + V.tableHTML(['종류'].concat(g.labels), [['수'].concat(cs.map(function (c, i) { return i === bi ? null : c; }))]), hint: g.labels[bi] + '만 찾아서 하나씩 세어 보세요.' }); }
  ]);
  defL('g2_2_05', 0, 'mid', [
    function (r) { var g = pick(G_TABLES, r), cs = randCounts(r), tot = cs.reduce(function (a, b) { return a + b; }, 0); return N('표를 보고 모두 몇 ' + g.unit + '인지 구하세요.', tot, { vis: V.tableHTML(['종류'].concat(g.labels), [['수'].concat(cs)]), hint: '세 수를 모두 더해요.' }); }
  ]);
  defL('g2_2_05', 0, 'high', [
    function (r) { var g = pick(G_TABLES, r), cs = randCounts(r), tot = cs.reduce(function (a, b) { return a + b; }, 0), bi = ri(0, 2, r); return N('모두 ' + tot + g.unit + '일 때, 표의 □에 알맞은 수는 얼마일까요?', cs[bi], { vis: V.tableHTML(['종류'].concat(g.labels), [['수'].concat(cs.map(function (c, i) { return i === bi ? null : c; }))]) + '<div class="vis-note">모두 ' + tot + g.unit + '</div>', hint: '전체에서 아는 수를 빼요.' }); }
  ]);
  defL('g2_2_05', 1, 'low', [
    function (r) { var d = takeGraph(r); return N('그래프에서 ●는 모두 몇 개일까요?', d.total, { vis: V.graphHTML(d.g.labels, d.cs), hint: '세 줄의 ●를 모두 더해요.' }); }
  ]);
  defL('g2_2_05', 1, 'mid', [
    function (r) { var d = takeGraph(r), i = ri(0, 2, r); return N('그래프를 보고 ' + d.g.labels[i] + eunNeunW(d.g.labels[i]) + ' 모두 몇 ' + d.g.unit + '일까요?', d.cs[i], { vis: V.graphHTML(d.g.labels, d.cs), hint: '●의 개수를 세어 보세요.' }); }
  ]);
  defL('g2_2_05', 1, 'high', [
    function (r) { var d = takeGraph(r), most = r() < 0.5, ans = most ? Math.max.apply(null, d.cs) : Math.min.apply(null, d.cs), ai = d.cs.indexOf(ans); return C('그래프에서 ' + (most ? '가장 많은' : '가장 적은') + ' 것은 어느 것일까요?', d.g.labels.map(function (l, i) { return { t: l, ok: i === ai }; }), r, { vis: V.graphHTML(d.g.labels, d.cs), hint: '●가 가장 ' + (most ? '많이' : '적게') + ' 그려진 줄을 찾아요.' }); }
  ]);
  defL('g2_2_05', 2, 'low', [
    function (r) { var d = takeGraph(r), most = r() < 0.5, ans = most ? Math.max.apply(null, d.cs) : Math.min.apply(null, d.cs), ai = d.cs.indexOf(ans); return C('표를 보고 ' + (most ? '가장 많은' : '가장 적은') + ' 것을 고르세요.', d.g.labels.map(function (l, i) { return { t: l, ok: i === ai }; }), r, { vis: V.tableHTML(['종류'].concat(d.g.labels), [['수'].concat(d.cs)]), hint: '수가 가장 ' + (most ? '큰' : '작은') + ' 칸을 찾아요.' }); }
  ]);
  defL('g2_2_05', 2, 'mid', [
    function (r) { var d = takeGraph(r); return N('그래프에서 가장 많은 것과 가장 적은 것의 차는 몇 ' + d.g.unit + '일까요?', Math.max.apply(null, d.cs) - Math.min.apply(null, d.cs), { vis: V.graphHTML(d.g.labels, d.cs), hint: '가장 많은 수에서 가장 적은 수를 빼요.' }); }
  ]);
  defL('g2_2_05', 2, 'high', [
    function (r) { var d = takeGraph(r); return N('표에서 가장 많은 것과 가장 적은 것의 차는 몇 ' + d.g.unit + '일까요?', Math.max.apply(null, d.cs) - Math.min.apply(null, d.cs), { vis: V.tableHTML(['종류'].concat(d.g.labels), [['수'].concat(d.cs)]), hint: '가장 많은 수에서 가장 적은 수를 빼요.' }); }
  ]);
  defL('g2_2_05', 3, 'low', [
    function (r) { var d = takeGraph(r); if (d.cs[0] < d.cs[1]) d.cs = [d.cs[1], d.cs[0], d.cs[2]]; return N('그래프에서 ' + d.g.labels[0] + eunNeunW(d.g.labels[0]) + ' ' + d.g.labels[1] + '보다 몇 ' + d.g.unit + ' 더 많을까요?', d.cs[0] - d.cs[1], { vis: V.graphHTML(d.g.labels, d.cs), hint: '두 줄의 ● 개수를 빼요.' }); }
  ]);
  defL('g2_2_05', 3, 'mid', [
    function (r) { var d = takeGraph(r); if (d.cs[2] < d.cs[0]) d.cs = [d.cs[2], d.cs[1], d.cs[0]]; return N('그래프에서 ' + d.g.labels[2] + eunNeunW(d.g.labels[2]) + ' ' + d.g.labels[0] + '보다 몇 ' + d.g.unit + ' 더 많을까요?', d.cs[2] - d.cs[0], { vis: V.graphHTML(d.g.labels, d.cs), hint: '두 줄의 ● 개수를 빼요.' }); }
  ]);
  defL('g2_2_05', 3, 'high', [
    function (r) { var g = pick(G_TABLES, r), cs = randCounts(r), tot = cs.reduce(function (a, b) { return a + b; }, 0) + ri(2, 5, r); var bi = ri(0, 2, r); var shown = cs.map(function (c, i) { return i === bi ? null : c; }); var rest = tot - cs.filter(function (c, i) { return i !== bi; }).reduce(function (a, b) { return a + b; }, 0); if (rest < 1 || rest > 20) { rest = cs[bi]; tot = rest + cs.filter(function (c, i) { return i !== bi; }).reduce(function (a, b) { return a + b; }, 0); } return N('모두 ' + tot + g.unit + '일 때, 표의 □에 알맞은 수는 얼마일까요?', rest, { vis: V.tableHTML(['종류'].concat(g.labels), [['수'].concat(shown)]) + '<div class="vis-note">모두 ' + tot + g.unit + '</div>', hint: '전체에서 아는 수를 빼요.' }); }
  ]);

  // 6. 규칙 찾기 — ①반복 규칙 ②수 배열의 규칙 ③덧셈표·곱셈표의 규칙 ④규칙에 맞지 않는 수 찾기
  defL('g2_2_06', 0, 'low', [function (r) { return patternQ(r, 3); }]);
  defL('g2_2_06', 0, 'mid', [
    function (r) { var syms = pickN(PAT_SYM, 3, r), seq = [syms[0], syms[1], syms[2], syms[0], syms[1], syms[2], syms[0], syms[1]]; var ans = syms[2]; return C('반복되는 규칙이에요. 다음에 올 것은 무엇일까요?', syms.map(function (s) { return { t: s, ok: s === ans }; }), r, { vis: '<div class="vis-emoji pattern">' + seq.join(' ') + ' <span class="qmark">?</span></div>', hint: '세 개가 한 묶음으로 되풀이돼요.' }); }
  ]);
  defL('g2_2_06', 0, 'high', [function (r) { return patternQ(r, 4); }]);
  defL('g2_2_06', 1, 'low', [
    function (r) { var step = ri(3, 6, r), s = ri(1, 5, r), arr = [s, s + step, s + 2 * step, s + 3 * step, s + 4 * step]; var show = arr.slice(); show[3] = null; return N('수 배열의 빈칸에 알맞은 수는 얼마일까요?', arr[3], { vis: V.seqBoxes(show), hint: step + '씩 커지는 수예요.' }); }
  ]);
  defL('g2_2_06', 1, 'mid', [
    function (r) { var step = ri(4, 9, r), s = ri(1, 6, r), arr = [s, s + step, s + 2 * step, s + 3 * step]; var show = arr.slice(); show[3] = null; return N(step + '씩 커지는 수: ' + arr[0] + ', ' + arr[1] + ', ' + arr[2] + ', □', arr[3], { vis: V.seqBoxes(show), hint: step + '씩 더해 가요.' }); }
  ]);
  defL('g2_2_06', 1, 'high', [
    function (r) { var step = ri(3, 6, r), s = ri(30, 60, r), arr = [0, 1, 2, 3, 4].map(function (i) { return s - i * step; }); var show = arr.slice(); show[4] = null; return N('수 배열의 빈칸에 알맞은 수는 얼마일까요?', arr[4], { vis: V.seqBoxes(show), hint: step + '씩 작아지는 수예요.' }); }
  ]);
  defL('g2_2_06', 2, 'low', [
    function (r) { var k = ri(3, 9, r), i = ri(4, 6, r), arr = []; for (var j = 1; j <= 6; j++) arr.push(k * j); var show = arr.slice(0, 5); show[i - 1] = null; return N(k + '단 곱셈표에서 □에 알맞은 수는?', arr[i - 1], { vis: V.seqBoxes(show) + '<div class="vis-note">' + k + ' × ' + i + '</div>', hint: k + eul(k) + ' ' + i + '번 더해요.' }); }
  ]);
  defL('g2_2_06', 2, 'mid', [
    function (r) { var a = ri(3, 9, r), b = ri(3, 9, r); var opts = [{ t: (a + 1) + ' + ' + (b - 1), ok: true }, { t: (a + 1) + ' + ' + b }, { t: a + ' + ' + (b + 1) }, { t: (a - 1) + ' + ' + b }]; var vals = {}, fl = []; opts.forEach(function (x) { if (!vals[x.t]) { vals[x.t] = 1; fl.push(x); } }); return C(a + ' + ' + b + gwa(b) + ' 값이 같은 식은 어느 것일까요?', fl, r, { hint: '한쪽 수가 1 커지면 다른 쪽 수는 1 작아져야 해요.' }); }
  ]);
  defL('g2_2_06', 2, 'high', [
    function (r) { var n = pick([3, 4], r); var arr = []; for (var q = 1; q <= 6; q++) arr.push(q * (q + 1) / 2); var show = arr.slice(0, 5); show[n] = null; return N('쌓은 모양의 규칙이에요. □에 알맞은 수는?', arr[n], { vis: V.seqBoxes(show), hint: '1, 3, 6처럼 더해지는 수가 1씩 커져요.' }); }
  ]);
  defL('g2_2_06', 3, 'low', [
    function (r) { var step = pick([2, 3, 4], r), s = ri(1, 4, r), arr = [0, 1, 2, 3, 4].map(function (i) { return s + i * step; }); var bad = ri(1, 4, r); arr[bad] += 1; var ans = arr[bad]; return C('규칙에 맞지 않는 수는 무엇일까요?', arr.map(function (x) { return { t: String(x), ok: x === ans }; }), r, { hint: '이웃한 수의 차를 살펴보세요.' }); }
  ]);
  defL('g2_2_06', 3, 'mid', [
    function (r) { var step = ri(3, 6, r), s = ri(2, 6, r), arr = [0, 1, 2, 3].map(function (i) { return s + i * step; }); return N('규칙에 맞는 다음 수는 얼마일까요? ' + arr.join(', ') + ', □', s + 4 * step, { vis: V.seqBoxes(arr.concat([null])), hint: '이웃한 수의 차를 구해 보세요.' }); }
  ]);
  defL('g2_2_06', 3, 'high', [
    function (r) { var step = pick([5, 6, 7, 8, 9], r), s = ri(3, 9, r), arr = [0, 1, 2, 3, 4].map(function (i) { return s + i * step; }); var bad = ri(1, 4, r), d = pick([2, 3], r); arr[bad] += d; var ans = arr[bad]; return C('규칙에 맞지 않는 수는 무엇일까요?', arr.map(function (x) { return { t: String(x), ok: x === ans }; }), r, { hint: '이웃한 수의 차를 살펴보세요.' }); }
  ]);

  // ============================================================
  // 공개 API
  // ============================================================
  var UNIT_IDS = D.UNITS.map(function (u) { return u.id; });
  (function buildT() {
    Object.keys(TL).forEach(function (u) {
      T[u] = { low: [], mid: [], high: [] };
      ['low', 'mid', 'high'].forEach(function (d) {
        TL[u].forEach(function (l) { T[u][d] = T[u][d].concat(l[d] || []); });
      });
    });
  })();
  var TPL_COUNT = 0;
  Object.keys(T).forEach(function (u) { ['low', 'mid', 'high'].forEach(function (d) { TPL_COUNT += (T[u][d] || []).length; }); });
  var LESSON_COUNT = 0;
  Object.keys(D.LESSONS || {}).forEach(function (u) { LESSON_COUNT += D.LESSONS[u].length; });

  function parseSelKey(key) { return D.parseSelKey ? D.parseSelKey(key) : (D.UNIT_MAP[key] ? { key: key, unit: key, lesson: null } : null); }

  // 문제를 내보내기 전에, 따로 만든 채점기(check.js)가 아이가 보는 글과 그림만 보고 다시 풀어 봐요.
  // 답이 다르거나 보기가 겹치거나 정답이 둘이면 버리고 새로 만들어요.
  function generate(unitId, diff, rng, lessonIdx, used) {
    for (var i = 0; i < 40; i++) { var p = build(unitId, diff, rng, lessonIdx, used); if (p.bank || !global.MWCheck || !global.MWCheck.problem(p)) return p; }
    throw new Error('검산을 통과한 문제가 없어요: ' + unitId + ' ' + diff);
  }
  function build(unitId, diff, rng, lessonIdx, used) {
    var r = rng || Math.random;
    var li = (lessonIdx === null || lessonIdx === undefined) ? null : lessonIdx;
    var list = tplList(unitId, diff, li);
    if (!list || !list.length) throw new Error('no templates for ' + unitId + (li !== null ? '#' + li : '') + ' ' + diff);
    if (used && BANK[unitId]) { /* 한 번 나온 문제는 다 돌 때까지 다시 내지 않는다 */ var K = function (t) { return unitId + diff + t.li + '_' + t.j; }, left = list.filter(function (t) { return !used[K(t)]; }); if (!left.length) { list.forEach(function (t) { delete used[K(t)]; }); left = list; } list = left; }
    var it = list[Math.floor(r() * list.length)];
    if (K) used[K(it)] = 1;
    return make(unitId, diff, it.li, it, Math.floor(r() * 4294967296), li !== null);
  }
  /* 같은 번호와 씨앗이면 언제나 똑같은 문제가 나온다 → 틀린 문제를 번호만 적어 두고 다시 낼 수 있다 */
  function make(unitId, diff, li, it, seed, one) {
    var p = tag(it.fn(makeRng(seed)), unitId, diff, li, [it.j, seed]); p.tpl = unitId + (one ? '#l' + li : '') + '-' + diff + '-' + (one ? it.j : li + '_' + it.j);
    if (p.bank) { p.hint = ((global.MWTips || {})[unitId] || [])[li] || ''; if (!p.hint || leaks(p.hint, p) && !leaks(p.q, p)) p.hint = TIP0; } return p;
  }
  function tag(p, unitId, diff, usedLi, ref) {
    var u = D.UNIT_MAP[unitId], dd = D.DIFF[diff], les = D.LESSONS && D.LESSONS[unitId] && D.LESSONS[unitId][usedLi];
    p.unit = unitId; p.unitName = u ? u.name : unitId; p.unitFull = u ? (u.grade + '-' + u.sem + ' ' + u.name) : unitId; p.diff = diff; p.diffLabel = dd.label;
    p.lesson = usedLi; p.lessonName = les ? les.name : ''; p.lessonFull = les ? (p.unitFull + ' · ' + les.name) : p.unitFull;
    p.selKey = unitId + '#' + usedLi;
    p.ref = [unitId, usedLi, diff].concat(ref); p.tpl = unitId + diff + ref[0];
    if (!p.say) p.say = sayOf(p.q);
    return p;
  }
  /* ref 로 문제 다시 만들기. fresh=true 면 같은 종류의 새 숫자 문제(1·2학년)나 보기 순서만 바꾼 문제(3~6학년) */
  function remake(ref, fresh, r) {
    r = r || Math.random; var u = ref[0], l = ref[1], d = ref[2], T = global.MWThink, i; if (!D.UNIT_MAP[u] || !D.DIFF[d]) return null;
    try {
      if (/^x\d+$/.test(ref[3])) { if (!T) return null; var k = +ref[3].slice(1); return fresh ? T.make(u, l, d, r, 0, k) : T.build(u, k, d, ref[4]); }
      var it = (tplList(u, d, l) || [])[ref[3]]; if (!it) return null; if (!fresh) return make(u, d, l, it, ref[4], true);
      for (i = 0; i < 40; i++) { var p = make(u, d, l, it, Math.floor(r() * 4294967296), true); if (p.bank || !global.MWCheck || !global.MWCheck.problem(p)) return p; }
    } catch (e) { } return null;
  }
  /* 읽어 주기용 말: 기호와 단위를 말로 바꾼다 */
  function sayOf(q) {
    return q.replace(/(\d+) (\d+)\/(\d+)/g, '$1과 $3분의 $2').replace(/(\d+|□)\/(\d+|□)/g, '$2분의 $1').replace(/(\d),(?=\d{3})/g, '$1').replace(/□/g, ' 네모 ').replace(/○/g, ' 동그라미 ').replace(/△/g, ' 세모 ').replace(/×/g, ' 곱하기 ').replace(/÷/g, ' 나누기 ').replace(/ \+ /g, ' 더하기 ').replace(/ - /g, ' 빼기 ').replace(/=/g, ' 은 ').replace(/\(\s+\)/g, ' 무엇 ')
      .replace(/(\d) ?: ?(?=\d)/g, '$1 대 ').replace(/…/g, ' 나머지 ').replace(/°/g, '도 ').replace(/℃/g, '도 ').replace(/%/g, ' 퍼센트').replace(/cm²/g, ' 제곱센티미터').replace(/m²/g, ' 제곱미터').replace(/cm³/g, ' 세제곱센티미터').replace(/m³/g, ' 세제곱미터').replace(/km/g, ' 킬로미터').replace(/cm/g, ' 센티미터').replace(/mm/g, ' 밀리미터').replace(/mL/g, ' 밀리리터').replace(/kg/g, ' 킬로그램').replace(/(\d)\s*m(?![a-zA-Z])/g, '$1 미터').replace(/(\d)\s*L(?![a-zA-Z])/g, '$1 리터').replace(/(\d)\s*g(?![a-zA-Z])/g, '$1 그램').replace(/(\d)\s*t(?![a-zA-Z])/g, '$1 톤').replace(/\s+/g, ' ').trim();
  }
  function generateByKey(key, diff, rng) {
    var t = parseSelKey(key); if (!t) throw new Error('bad selection key ' + key);
    return generate(t.unit, diff, rng, t.lesson);
  }

  function QuizSession(opts) {
    opts = opts || {};
    var raw = (opts.units && opts.units.length ? opts.units : UNIT_IDS);
    var seen = {}, self = this; this.tokens = [];
    raw.forEach(function (k) { var t = parseSelKey(k); if (t && !seen[t.key]) { seen[t.key] = 1; self.tokens.push(t); } });
    if (!this.tokens.length) this.tokens = UNIT_IDS.map(function (u) { return { key: u, unit: u, lesson: null }; });
    this.units = this.tokens.map(function (t) { return t.key; });
    this.cap = opts.diffCap || 'high';
    this.diffs = D.DIFF_CAP[this.cap] || ['low', 'mid', 'high'];
    this.mode = opts.diffMode || 'mix'; // 'mix' | 'low' | 'mid' | 'high'
    this.grade = opts.grade || 2;
    this.rng = opts.rng || Math.random;
    this.last = {}; // token|diff -> tpl
    this.lastAns = {};
    this.used = {};
  }
  QuizSession.prototype.pickDiff = function () {
    if (this.mode !== 'mix') return this.diffs.indexOf(this.mode) >= 0 ? this.mode : this.diffs[this.diffs.length - 1];
    // 가중 랜덤: 하 0.4 / 중 0.35 / 상 0.25 (상한까지)
    var w = { low: 0.4, mid: 0.35, high: 0.25 }, av = this.diffs, tot = 0;
    av.forEach(function (d) { tot += w[d]; });
    var x = this.rng() * tot;
    for (var i = 0; i < av.length; i++) { x -= w[av[i]]; if (x <= 0) return av[i]; }
    return av[av.length - 1];
  };
  /* forcedDiff 는 난이도 또는 (고른 단원 → 난이도) 함수, choose 는 단원을 고르는 함수 */
  QuizSession.prototype.next = function (forcedDiff, choose) {
    var self = this, p = null;
    for (var attempt = 0; attempt < 12; attempt++) {
      var tk = choose ? choose(self.tokens) : self.tokens[Math.floor(self.rng() * self.tokens.length)], diff = (typeof forcedDiff === 'function' ? forcedDiff(tk) : forcedDiff) || self.pickDiff();
      if (self.diffs.indexOf(diff) < 0) diff = self.diffs[self.diffs.length - 1];
      var cand = generate(tk.unit, diff, self.rng, tk.lesson, self.used);
      var key = tk.key + '|' + diff, akey = key + '|ans';
      if (attempt < 9 && !cand.bank && (self.last[key] === cand.tpl || (self.last[akey] === cand.ans && self.last[key] === cand.tpl))) continue;
      if (attempt < 5 && self.last[akey] === cand.ans && cand.kind === 'num') continue;
      p = cand; self.last[key] = cand.tpl; self.last[akey] = cand.ans; break;
    }
    return p;
  };
  function tplCount(unitId, diff, lessonIdx) { var l = tplList(unitId, diff, lessonIdx); return l ? l.length : 0; }

  global.MWEngine = {
    T: T, TL: TL, UNIT_IDS: UNIT_IDS, TPL_COUNT: TPL_COUNT, LESSON_COUNT: LESSON_COUNT, DIFFS: ['low', 'mid', 'high'],
    loadBank: loadBank, remake: remake, tag: tag, leaks: leaks, sayOf: sayOf, generate: generate, build: build, generateByKey: generateByKey, parseSelKey: parseSelKey, tplCount: tplCount, tplList: tplList,
    QuizSession: QuizSession, makeRng: makeRng, korNum: korNum, shuffle: shuffle, josa: josa, eul: eul, iGa: iGa, eunNeun: eunNeun, gwa: gwa, euro: euro
  };
})(typeof window !== 'undefined' ? window : globalThis);
