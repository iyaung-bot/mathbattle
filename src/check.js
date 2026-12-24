/* 수학전쟁 — 채점기(검산기)
   출제 코드(quiz.js)가 알려 준 정답을 믿지 않고, 아이 눈에 보이는 글·그림·보기만 읽어서 처음부터 다시 풀어요.
   problem(p) 는 문제가 멀쩡하면 '' 를, 이상하면 까닭을 돌려줘요. 모르는 모양의 문제도 '이상함'으로 봐요. */
(function (global) {
  'use strict';
  var PIC = /\p{Extended_Pictographic}/gu;
  function pics(h) { return String(h || '').replace(/<[^>]*>/g, ' ').match(PIC) || []; }
  function count(a, x) { return a.filter(function (y) { return y === x; }).length; }
  function text(h) { return String(h || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(); }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  var max = function (a) { return Math.max.apply(null, a); }, min = function (a) { return Math.min.apply(null, a); };

  // ── 사실표 (출제 코드와 따로 적어 둔 것) ──
  var NAME = { 사과: '🍎', 딸기: '🍓', 풍선: '🎈', 병아리: '🐤', 별: '⭐', 쿠키: '🍪', 물고기: '🐟', 꽃: '🌸', 자동차: '🚗', 버섯: '🍄', 무당벌레: '🐞', 귤: '🍊', 강아지: '🐶', 고양이: '🐱', 토끼: '🐰', 버스: '🚌', 자전거: '🚲', 바나나: '🍌', 사탕: '🍬' };
  var SOLID = { '⚽': '공', '🏀': '공', '🎾': '공', '🏐': '공', '📦': '상자', '🎁': '상자', '🧊': '상자', '🥫': '둥근기둥', '🔋': '둥근기둥', '🧻': '둥근기둥' };
  var HEAVY = { 코끼리: 5000000, 버스: 10000000, 곰: 200000, 자전거: 12000, 수박: 6000, 돌: 3000, '책 10권': 4000, 가방: 1500, 주전자: 900, 책: 400, 사과: 250, 쥐: 25, 숟가락: 40, '연필 1자루': 6, 풍선: 3, 깃털: 1, 개미: 0.01 };
  var HOLD = { 욕조: 200000, 양동이: 10000, 냄비: 3000, 컵: 250, 종이컵: 180, 숟가락: 12 };
  var LONG = { '새 연필': [16, 19], '휴대 전화': [13, 17], '수학 교과서 긴 쪽': [25, 31], '어른 숟가락': [18, 23], '교실 문의 높이': [180, 230], 색연필: [13, 19], 엄지손가락: [4, 7], '작은 우유갑의 높이': [8, 12], '2학년 학생의 키': [115, 140], '교실 책상의 높이': [52, 72], '동화책의 긴 쪽': [20, 32], '침대의 긴 쪽': [190, 215], '칠판의 긴 쪽': [300, 500], 버스: [800, 1250], '교실 긴 쪽': [750, 1000], '학교 수영장': [2400, 5000], '손가락 한 마디': [1.5, 3], '아파트 한 층의 높이': [250, 330], '침대 긴 쪽': [190, 215], '운동장 한 바퀴': [15000, 40000] };
  var KIND = { '🐶': '동물', '🐱': '동물', '🐟': '동물', '🐰': '동물', '🍎': '과일', '🍌': '과일', '🍇': '과일', '🍓': '과일', '🚌': '탈것', '✈': '탈것', '🌷': '꽃', '🌻': '꽃' };
  var GROUP = { '먹는 것': '🍎🍓🍇🍚🍞🍜🍒🥒🥦🥬', '타는 것': '🚗🚌✈', 동물: '🐶🐱🐰', 식물: '🌳🌷🌻🍎🍓🍒🥒🥦🥬🍇', 빨간색: '🍎🍓🍒', 초록색: '🥒🥦🥬🌳', 공: '⚽🏀🎾', 학용품: '✏📕📏', '입는 것': '👕👖🧦' };
  var ORD = ['첫째', '둘째', '셋째', '넷째', '다섯째'], WD = '월화수목금토일';

  // ── 그림 읽기 ──
  function boxes(h) { var m, o = [], re = /class="sbox( blank)?">([^<]*)</g; while ((m = re.exec(h || ''))) o.push(m[1] ? '□' : m[2]); return o; }
  function clocks(h) { // 바늘 끝점의 각도로 시각 읽기
    var o = []; String(h || '').split('<svg').forEach(function (s) {
      if (s.indexOf('vis-clock') < 0) return; var hh = /stroke="#33265c" stroke-width="11"/, L = s.match(/<line x1="100" y1="100"[^>]*>/g); if (!L || L.length !== 2) return;
      var ang = L.map(function (l) { var x = +/x2="([-\d.]+)"/.exec(l)[1] - 100, y = 100 - +/y2="([-\d.]+)"/.exec(l)[1]; return (Math.atan2(x, y) * 180 / Math.PI + 360) % 360; }), H = hh.test(L[0]) ? 0 : 1;
      var m = Math.round(ang[1 - H] / 6) % 60, h2 = Math.round((ang[H] - m / 2) / 30); if (Math.abs(ang[H] - m / 2 - h2 * 30) > 2.5) return; o.push([(h2 + 11) % 12 + 1, m]);
    }); return o;
  }
  function figs(h) { // 도형: 변의 수 (원 0)
    return (String(h || '').match(/<(polygon|rect|circle|ellipse)\b[^>]*>/g) || []).map(function (t) { if (/^<rect/.test(t)) return 4; if (/^<polygon/.test(t)) return /points="([^"]+)"/.exec(t)[1].trim().split(/\s+/).length; return 0; });
  }
  function bars(h) { return (String(h || '').match(/<rect x="24" y="(8|14|38)"[^>]*>/g) || []).map(function (t) { return Math.round(+/ width="([\d.]+)"/.exec(t)[1] / 19); }); }
  function table(h) { var th = (String(h).match(/<th>[^<]*/g) || []).slice(1).map(function (x) { return x.slice(4); }), td = (String(h).match(/<td>.*?<\/td>/g) || []).slice(1).map(function (x) { return x.indexOf('□') >= 0 ? null : +text(x); }); return { k: th, v: td }; }
  function graph(h) { var k = [], v = []; String(h).split('class="g-row"').slice(1).forEach(function (r) { k.push(/g-lab">([^<]*)/.exec(r)[1]); v.push((r.match(/●/g) || []).length); }); return { k: k, v: v }; }
  function data(p) { return p.vis && p.vis.indexOf('g-row') >= 0 ? graph(p.vis) : table(p.vis || ''); }

  // ── 식 풀기 ──
  function calc(s) { // + - × 만 있는 식의 값
    s = s.replace(/\s/g, '').replace(/＋/g, '+'); if (!/^\d+([+\-×]\d+)*$/.test(s)) return NaN;
    return (s.match(/[+\-]?[^+\-]+/g) || []).reduce(function (a, t) { var sg = t[0] === '-' ? -1 : 1; return a + sg * t.replace(/^[+\-]/, '').split('×').reduce(function (x, y) { return x * +y; }, 1); }, 0);
  }
  function solveEq(s) { // □ 하나짜리 식: 넣어 보며 찾기
    var e = s.replace(/\s/g, '').split('='); if (e.length !== 2 || s.split('□').length !== 2) return NaN; if (e[1] === '□') return calc(e[0]);
    var f = NaN, n = 0; for (var x = 0; x <= 1000; x++) if (calc(e[0].replace('□', x)) === calc(e[1].replace('□', x))) { f = x; n++; } return n === 1 ? f : NaN;
  }
  function solveSeq(a) { // 일정하게 변하는 수의 빈칸 (또는 1, 3, 6, 10, 15)
    var i = a.indexOf('□'), k = a.map(Number); if (i < 0) return NaN; var c = []; for (var x = 0; x <= 10000; x++) { k[i] = x; var ok = true, tri = a.length >= 5; for (var j = 2; j < k.length; j++) { var d1 = k[j] - k[j - 1], d0 = k[j - 1] - k[j - 2]; if (d1 !== d0) ok = false; if (d1 !== d0 + 1) tri = false; } if (ok || tri) c.push(x); } return c.length === 1 ? c[0] : NaN;
  }
  function read(s) { // 한글로 쓴 수 읽기
    var D = '일이삼사오육칠팔구', U = { 천: 1000, 백: 100, 십: 10 }, n = 0, d = 0; for (var i = 0; i < s.length; i++) { var c = s[i], q = D.indexOf(c); if (q >= 0) d = q + 1; else if (U[c]) { n += (d || 1) * U[c]; d = 0; } else return NaN; } return n + d;
  }
  function cm(s) { var m = /^(?:(\d+)m)?\s*(?:(\d+)cm)?$/.exec(String(s).trim()); return m && (m[1] || m[2]) ? (+m[1] || 0) * 100 + (+m[2] || 0) : NaN; }
  function tm(s) { var m = /^(\d+)시(?: (\d+)분)?$/.exec(s); return m && +m[1] >= 1 && +m[1] <= 12 && (+m[2] || 0) < 60 ? [+m[1], +m[2] || 0] : null; }
  function dur(s) { var m = /^(?:(\d+)시간)?\s*(?:(\d+)분)?$/.exec(s); return m && (m[1] || m[2]) ? (+m[1] || 0) * 60 + (+m[2] || 0) : NaN; }
  function at(t) { return function (c) { var x = tm(c.t); return !!x && x[0] === t[0] && x[1] === t[1]; }; }
  function plus(t, m) { var x = ((t[0] % 12) * 60 + t[1] + m + 1440) % 720; return [Math.floor(x / 60) || 12, x % 60]; }
  function numIs(v) { return function (c) { return /^\d+$/.test(c.t) && +c.t === v; }; }
  function word(c) { return text(c.t).replace(PIC, '').replace(/\uFE0F/g, '').trim(); }
  function look(tab, s) { var b = null; Object.keys(tab).forEach(function (k) { if (s.indexOf(k) >= 0 && (!b || k.length > b.length)) b = k; }); return b === null ? NaN : tab[b]; }
  function big(w, a) { return w === '큰' ? max(a) : min(a); }
  function nums(cs) { return cs.map(function (c) { return +c.t; }); }

  // [문장 모양, 푸는 법] — 수를 돌려주면 답, 함수를 돌려주면 '이 보기가 맞는가'
  var R = [
    [/^(?:\p{Extended_Pictographic}\uFE0F? )?([가-힣]+)[은는] 모두 몇 (개|마리|송이|대)일까요\?$/u, function (m, p) { if (!NAME[m[1]] || p.vis.indexOf('g-row') >= 0) return undefined; var n = count(pics(p.vis), NAME[m[1]]); return p.kind === 'num' ? n : numIs(n); }],
    [/^개수가 (\d+)개인 것을 고르세요\.$/, function (m) { return function (c) { return pics(c.vis).length === +m[1]; }; }],
    [/^앞에서 (.+)에 있는 것은 어느 것일까요\?$/, function (m, p) { var a = pics(p.vis); return function (c) { return pics(c.t)[0] === a[ORD.indexOf(m[1])]; }; }],
    [/그림은 (앞|뒤)에서 몇째에 있을까요\?$/, function (m, p) { var a = pics(p.vis), i = a.indexOf(pics(p.q)[0]); if (m[1] === '뒤') i = a.length - 1 - i; return function (c) { return c.t === ORD[i]; }; }],
    [/^(\d+)보다 (\d+) (큰|작은) 수는 얼마일까요\?$/, function (m) { return +m[1] + (m[3] === '큰' ? 1 : -1) * m[2]; }],
    [/^□보다 1 큰 수가 (\d+)(이에요|예요)\./, function (m) { return m[1] - 1; }],
    [/^아무것도 없을 때의 수는/, function () { return 0; }],
    [/^0에 대한 설명으로 맞는 것은/, function () { return function (c) { return c.t === '아무것도 없는 것을 나타내요'; }; }],
    [/^(\d+)[과와] (\d+) 중에서 더 (큰|작은) 수는/, function (m) { return big(m[3], [+m[1], +m[2]]); }],
    [/^(?:다음 수 중에서|세 수 중에서|네 수 중에서|)\s*가장 (큰|작은) 수를 고르세요\.$/, function (m, p) { return numIs(big(m[1], nums(p.choices))); }],
    [/^(\d+)보다 큰 수를 고르세요\.$/, function (m) { return function (c) { return +c.t > +m[1]; }; }],
    [/^(짝수|홀수)인 수를 고르세요\.$/, function (m) { return function (c) { return +c.t % 2 === (m[1] === '홀수' ? 1 : 0); }; }],
    [/^1부터 (\d+)까지의 수 중에서 짝수는/, function (m) { var n = 0; for (var i = 1; i <= +m[1]; i++) if (i % 2 === 0) n++; return n; }],
    // 모양
    [/^(공|상자|둥근기둥) 모양은 모두 몇 개일까요\?$/, function (m, p) { return pics(p.vis).filter(function (e) { return SOLID[e] === m[1]; }).length; }],
    [/^(공|상자|둥근기둥) 모양(인|이 아닌) 물건을 고르세요\.$/, function (m) { return function (c) { var k = SOLID[pics(c.vis)[0]]; return !!k && (k === m[1]) === (m[2] === '인'); }; }],
    [/^(세모|네모|동그라미) 모양은 모두 몇 개일까요\?$/, function (m, p) { return count(figs(p.vis), { 세모: 3, 네모: 4, 동그라미: 0 }[m[1]]); }],
    [/^무슨 모양일까요\?$/, function (m, p) { var n = figs(p.vis)[0]; return function (c) { return c.t === { 3: '세모', 4: '네모', 0: '동그라미' }[n]; }; }],
    [/^(세모|네모|동그라미) 모양은 어느 것일까요\?$/, function (m) { return function (c) { return figs(c.vis)[0] === { 세모: 3, 네모: 4, 동그라미: 0 }[m[1]]; }; }],
    [/^모양이 다른 하나를 고르세요\.$/, function (m, p) { var a = p.choices.map(function (c) { return figs(c.vis)[0]; }); return function (c) { return count(a, figs(c.vis)[0]) === 1; }; }],
    [/^변(?:의 수)?이? ?(\d)개인 도형은|^변의 수가 (\d)개인 도형은|^꼭짓점이 (\d)개인 도형은/, function (m) { return function (c) { return figs(c.vis)[0] === +(m[1] || m[2] || m[3]); }; }],
    [/^꼭짓점이 없는 도형은/, function () { return function (c) { return figs(c.vis)[0] === 0; }; }],
    [/^(삼각형|사각형|오각형|육각형)의 (변|꼭짓점)은 모두 몇 개일까요\?$/, function (m, p) { var n = { 삼각형: 3, 사각형: 4, 오각형: 5, 육각형: 6 }[m[1]]; return figs(p.vis)[0] === n ? n : null; }],
    [/^칠교판 조각은 모두 몇 개/, function (m, p) { return figs(p.vis).length; }],
    [/^칠교판 조각 중에서 삼각형은/, function (m, p) { return count(figs(p.vis), 3); }],
    [/^칠교판 조각 중에서 삼각형이 아닌/, function (m, p) { return figs(p.vis).length - count(figs(p.vis), 3); }],
    [/^쌓기나무는 모두 몇 개일까요\?$/, function (m, p) { return (p.vis.match(/<rect/g) || []).length; }],
    // 비교하기
    [/^더 긴 막대는|^가장 (긴|짧은) 막대는/, function (m, p) { var w = function (c) { return +/ width="(\d+)" height="28"/.exec(c.vis)[1]; }, a = p.choices.map(w), t = m[1] === '짧은' ? min(a) : max(a); return function (c) { return w(c) === t; }; }],
    [/^더 (무거운|가벼운) 것은/, function (m, p) { var a = p.choices.map(function (c) { return look(HEAVY, word(c)); }), t = m[1] === '무거운' ? max(a) : min(a); return function (c) { return look(HEAVY, word(c)) === t; }; }],
    [/^더 (넓은|좁은) 것은/, function (m, p) { var w = function (c) { var x = / width="(\d+)" height="(\d+)" rx="5"/.exec(c.vis); return x[1] * x[2]; }, a = p.choices.map(w), t = m[1] === '넓은' ? max(a) : min(a); return function (c) { return w(c) === t; }; }],
    [/^가는 나보다/, function (m, p) { var a = p.vis.match(/ width="\d+" height="\d+" rx="5"/g).map(function (x) { var q = x.match(/\d+/g); return q[0] * q[1]; }); return function (c) { return c.t === (a[0] < a[1] ? '더 좁아요' : '더 넓어요'); }; }],
    [/^(.+?)[은는] (.+)보다 \(\s+\)\.$/, function (m, p) { if (/담을/.test(p.choices[0].t)) return function (c) { return c.t === (HOLD[m[1]] > HOLD[m[2]] ? '물을 더 많이 담을 수 있어요' : '물을 더 적게 담을 수 있어요'); }; return HEAVY[m[1]] && HEAVY[m[2]] ? function (c) { return c.t === (HEAVY[m[1]] > HEAVY[m[2]] ? '더 무거워요' : '더 가벼워요'); } : null; }],
    [/^물을 더 (많이|적게) 담을 수 있는/, function (m, p) { var a = p.choices.map(function (c) { return HOLD[word(c)]; }), t = m[1] === '많이' ? max(a) : min(a); return function (c) { return HOLD[word(c)] === t; }; }],
    // 모으기·가르기·문장제
    [/^(\d+)[과와] (\d+)[을를] 모으면 얼마/, function (m) { return +m[1] + +m[2]; }],
    [/^(\d+)[을를] (\d+)[과와] □로 가를/, function (m) { return m[1] - m[2]; }],
    [/^□와 (\d+)[을를] 모으면 (\d+)[이가]/, function (m) { return m[2] - m[1]; }],
    [/^한 묶음에 (\d+)개, 다른 묶음에 (\d+)개가 있어요\. 모두/, function (m) { return +m[1] + +m[2]; }],
    [/(\d+)(?:개|마리|대) 있어요\. (\d+)(?:개|마리|대)[가를] 더 (?:오면|생기면|받으면) 모두/, function (m) { return +m[1] + +m[2]; }],
    [/^\S+ (\d+)(?:개|마리)와 (\d+)(?:개|마리)가 있어요\. 모두/, function (m) { return +m[1] + +m[2]; }],
    [/^\S+[이가] (\d+)개 있었어요\. (\d+)개를 (?:먹었어요\. 남은|먹으면 몇 개가 남을까요)/, function (m) { return m[1] - m[2]; }],
    [/^운동장에 (\d+)명이 놀고 있었어요\. (\d+)명이 더 오면/, function (m) { return +m[1] + +m[2]; }],
    [/^버스에 (\d+)명이 타고 있었어요\. 정류장에서 (\d+)명이 내리고 (\d+)명이 더/, function (m) { return m[1] - m[2] + +m[3]; }],
    [/^연필이 (\d+)자루, 볼펜이 (\d+)자루 있어요\. 모두|^사과가 (\d+)개, 귤이 (\d+)개 있어요\. 모두/, function (m) { return +(m[1] || m[3]) + +(m[2] || m[4]); }],
    [/^책이 (\d+)권 있었(?:어요\. |는데 )(\d+)권을 (?:읽었어요\. 읽지 않은|빌려 갔어요\. 남은)/, function (m) { return m[1] - m[2]; }],
    [/^사과가 (\d+)개 있었어요\. (\d+)개를 먹고 (\d+)개를 더 받았어요/, function (m) { return m[1] - m[2] + +m[3]; }],
    // 수의 구성
    [/^(10+)이 (\d+)개, 1이 (\d+)개인 수는/, function (m) { return m[1] * m[2] + +m[3]; }],
    [/^(10+)이 (\d+)개(?:이면|인 수는) 얼마/, function (m) { return m[1] * m[2]; }],
    [/^(\d+)[은는] 10이 몇 개, 1이 몇 개로/, function (m) { return function (c) { var x = /^10이 (\d+)개, 1이 (\d+)개$/.exec(c.t); return !!x && x[1] * 10 + +x[2] === +m[1] && +x[2] < 10; }; }],
    [/^(\d)(백|천)은 얼마/, function (m) { return m[1] * (m[2] === '백' ? 100 : 1000); }],
    [/^([일이삼사오육칠팔구십백천]+)[을를] 숫자로 쓰면/, function (m) { return read(m[1]); }],
    [/^(\d+)[을를] 바르게 읽은 것은/, function (m) { return function (c) { return read(c.t) === +m[1]; }; }],
    [/^(\d+)에서 (천|백|십|일)의 자리 숫자는 얼마/, function (m) { return Math.floor(m[1] / { 천: 1000, 백: 100, 십: 10, 일: 1 }[m[2]]) % 10; }],
    [/^(\d+)에서 (천|백|십|일)의 자리 숫자가 나타내는 값은/, function (m) { var u = { 천: 1000, 백: 100, 십: 10, 일: 1 }[m[2]], d = Math.floor(m[1] / u) % 10; return d ? d * u : null; }],
    [/^(\d+)에서 (\d)[은는] 얼마를 나타낼까요/, function (m) { var i = m[1].indexOf(m[2]); return i >= 0 && m[1].lastIndexOf(m[2]) === i && m[2] !== '0' ? m[2] * Math.pow(10, m[1].length - 1 - i) : null; }],
    // 덧셈·곱셈 고르기
    [/^두 수의 합이 10이 되는 것을/, function () { return function (c) { var x = c.t.match(/\d+/g); return +x[0] + +x[1] === 10; }; }],
    [/^어느 식의 값이 더 클까요\?$/, function (m, p) { var a = p.choices.map(function (c) { return calc(c.t); }), v = a.filter(function (x) { return !isNaN(x); }), eq = v[0] === v[1]; return function (c) { var x = calc(c.t); return isNaN(x) ? eq : !eq && x === max(v); }; }],
    [/^(\d+ \+ \d+)[과와] 값이 같은 식은/, function (m) { return function (c) { return calc(c.t) === calc(m[1]); }; }],
    [/^(\d+(?: \+ \d+)+)[을를] 곱셈식으로/, function (m) { var a = m[1].split(' + '); return function (c) { return c.t === a[0] + ' × ' + a.length; }; }],
    [/^그림에 알맞은 곱셈식은/, function (m, p) { var g = p.vis.split('class="vgroup"').slice(1).map(function (x) { return pics(x).length; }); if (uniq(g).length !== 1) return null; return function (c) { return c.t === g[0] + ' × ' + g.length; }; }],
    [/^(\d+)개?씩 (\d+)묶음(?:은|이면) 모두/, function (m, p) { if (p.vis) { var g = p.vis.split('class="vgroup"').slice(1).map(function (x) { return pics(x).length; }); if (g.length !== +m[2] || uniq(g)[0] !== +m[1] || uniq(g).length !== 1) return null; } return m[1] * m[2]; }],
    [/^(\d+)의 (\d+)배는 얼마|^(\d+)씩 (\d+)번 뛰어 세면 마지막/, function (m) { return (m[1] || m[3]) * (m[2] || m[4]); }],
    [/^한 봉지에 사탕이 (\d+)개씩 (\d+)봉지|^친구 (\d+)명에게 (\d+)개씩 사탕을/, function (m) { return (m[1] || m[3]) * (m[2] || m[4]); }],
    [/^(\d+)단 곱셈표에서 □/, function (m, p) { var b = boxes(p.vis), i = b.indexOf('□') + 1, nt = /(\d+) × (\d+)/.exec(text(p.vis)); return b.every(function (x, j) { return x === '□' || +x === m[1] * (j + 1); }) && +nt[1] === +m[1] && +nt[2] === i ? m[1] * i : null; }],
    // 규칙
    [/^반복되는 규칙이에요/, function (m, p) { var a = pics(p.vis), ok = []; for (var k = 2; k <= 4; k++) if (a.length >= k * 2 && a.every(function (x, i) { return x === a[i % k]; })) ok.push(a[a.length % k]); ok = uniq(ok); return ok.length === 1 ? function (c) { return pics(c.t)[0] === ok[0]; } : null; }],
    [/^수가 어떤 규칙으로 놓여 있을까요/, function (m, p) { var b = boxes(p.vis).map(Number), d = b[1] - b[0]; if (b.some(function (x, i) { return i && x - b[i - 1] !== d; })) return null; return function (c) { var x = /^(\d+)씩 (커|작아)져요$/.exec(c.t); return !!x && (x[2] === '커' ? 1 : -1) * x[1] === d; }; }],
    [/^(\d+)씩 커지는 수 배열을 고르세요/, function (m) { return function (c) { var a = c.t.split(', ').map(Number); return a.every(function (x, i) { return !i || x - a[i - 1] === +m[1]; }); }; }],
    [/^규칙에 맞지 않는 수는/, function (m, p) { var a = nums(p.choices).sort(function (x, y) { return x - y; }), hit = []; a.forEach(function (_, i) { for (var x = 0; x < 200; x++) { if (x === a[i]) continue; var b = a.slice(); b[i] = x; if (b.every(function (y, j) { return j < 2 || y - b[j - 1] === b[1] - b[0]; }) && b[1] > b[0]) hit.push(a[i]); } }); hit = uniq(hit); return hit.length === 1 ? numIs(hit[0]) : null; }],
    [/^(?:(\d+)씩 (?:뛰어 세기|커지는 수): |(\d+)씩 뛰어 세어요|수 배열의 빈칸|\d+, □, \d+에서|규칙에 맞는 다음 수는|쌓은 모양의 규칙)/, function (m, p) { var b = boxes(p.vis), st = m[1] || m[2], v = solveSeq(b); if (st) { b[b.indexOf('□')] = v; if (b.some(function (x, i) { return i && x - b[i - 1] !== +st; })) return null; } var q = p.q.match(/\d+(?=,)/g); if (q && !q.every(function (x) { return b.map(String).indexOf(x) >= 0; })) return null; return v; }],
    // 시각과 시간
    [/^시계가 가리키는 시각은|^시계를 보고 알맞은 시각을/, function (m, p) { return at(clocks(p.vis)[0]); }],
    [/^지금 (\d+)시(?: (\d+)분)?이?예?에?요\. (\d+)시간 (전|뒤)[은는] /, function (m, p) { var t = [+m[1], +m[2] || 0], c = clocks(p.vis)[0]; if (c[0] !== t[0] || c[1] !== t[1]) return null; return at(plus(t, (m[4] === '뒤' ? 60 : -60) * m[3])); }],
    [/^(\d+)시 (\d+)분일 때 긴바늘은/, function (m, p) { var c = clocks(p.vis)[0]; return c[0] === +m[1] && c[1] === +m[2] ? m[2] / 5 : null; }],
    [/^(\d+시간(?: \d+분)?)은 몇 분일까요/, function (m, p) { var v = dur(m[1]); return p.kind === 'num' ? v : function (c) { return dur(c.t) === v; }; }],
    [/^(\d+)분은 몇 시간 몇 분/, function (m) { return function (c) { var x = /(\d+)분/.exec(c.t); return dur(c.t) === +m[1] && (!x || +x[1] < 60); }; }],
    [/^(\d+)시부터 (\d+)시까지 걸린 시간은 몇 시간/, function (m, p) { var c = clocks(p.vis); return c[0][0] === +m[1] && c[1][0] === +m[2] && !c[0][1] && !c[1][1] ? (m[2] - m[1] + 12) % 12 : null; }],
    [/^(\d+시(?: \d+분)?)에서 (\d+)분 뒤는/, function (m) { return at(plus(tm(m[1]), +m[2])); }],
    [/^(\d+시(?: \d+분)?)부터 (\d+시(?: \d+분)?)까지 걸린 시간은 몇 분/, function (m, p) { var a = tm(m[1]), b = tm(m[2]), c = clocks(p.vis); if (String(c) !== String([a, b])) return null; return ((b[0] % 12) * 60 + b[1] - (a[0] % 12) * 60 - a[1] + 720) % 720; }],
    [/^어느 달 (\d+)일은 (.)요일이에요\. (\d+)일은/, function (m) { return +m[3] <= 28 ? function (c) { return c.t === WD[(WD.indexOf(m[2]) + (m[3] - m[1])) % 7] + '요일'; } : null; }],
    // 길이
    [/^1cm가 (\d+)개인 길이는/, function (m) { return +m[1]; }],
    [/^자로 잰 길이는 몇 cm/, function (m, p) { return bars(p.vis)[0]; }],
    [/^(\d+)cm보다 (\d+)cm 더 (길면|짧으면)/, function (m, p) { return bars(p.vis)[0] === +m[1] ? +m[1] + (m[3] === '길면' ? 1 : -1) * m[2] : null; }],
    [/^자로 잰 길이보다 (\d+)cm 더 길면/, function (m, p) { return bars(p.vis)[0] + +m[1]; }],
    [/^두 막대의 길이의 (차|합)은|^두 막대의 길이의 (차)는/, function (m, p) { var b = bars(p.vis); return b.length !== 2 ? null : (m[1] || m[2]) === '합' ? b[0] + b[1] : Math.abs(b[0] - b[1]); }],
    [/^길이가 (\d+)cm인 리본에서 (\d+)cm를 잘라/, function (m) { return m[1] - m[2]; }],
    [/^길이가 (\d+)cm인 끈과 (\d+)cm인 끈이 있어요\. 두 끈의 길이의 (합|차)/, function (m) { return m[3] === '합' ? +m[1] + +m[2] : Math.abs(m[1] - m[2]); }],
    [/^(.+?)(?:의 길이)?(?: 길이)?(?:으로|로) 알맞은 것은 어느 것일까요\?$/, function (m) { var r = look(LONG, m[1]); return r && r.length ? function (c) { var v = cm(c.t); return v >= r[0] && v <= r[1]; } : null; }],
    [/^(\d+)m는 몇 cm/, function (m) { return m[1] * 100; }],
    [/^(\d+)cm는 몇 m/, function (m) { return m[1] % 100 ? null : m[1] / 100; }],
    [/^(1m \d+cm)는 모두 몇 cm/, function (m) { return cm(m[1]); }],
    [/^(\d+)cm를 m와 cm로/, function (m) { return function (c) { return cm(c.t) === +m[1]; }; }],
    [/^(1m \d+cm)보다 (\d+)cm 더 길면/, function (m) { return cm(m[1]) + +m[2]; }],
    [/^((?:\d+m)?(?: ?\d+cm)?) ([+-]) ((?:\d+m)?(?: ?\d+cm)?) = □cm$/, function (m) { return cm(m[1]) + (m[2] === '+' ? 1 : -1) * cm(m[3]); }],
    // 분류·표·그래프
    [/어느 쪽에 들어갈까요|어디에 들어갈까요/, function (m, p) { var k = KIND[pics(p.q)[0]]; return k ? function (c) { return c.t === k; } : null; }],
    [/^동물이 아닌 것을/, function () { return function (c) { return KIND[pics(c.t)[0]] !== '동물'; }; }],
    [/^동물과 식물로 나눌 때 식물이 아닌/, function () { return function (c) { return KIND[pics(c.t)[0]] === '동물'; }; }],
    [/^이렇게 나누었어요/, function (m, p) { var g = p.vis.split('class="vgroup wide"').slice(1).map(pics); return function (c) { var k = c.t.split(/[과와] /); return [0, 1].every(function (i) { return g[i].every(function (e) { return (GROUP[k[i]] || '').indexOf(e) >= 0; }); }); }; }],
    [/^가장 (많은|적은) 동물은/, function (m, p) { var a = pics(p.vis), n = p.choices.map(function (c) { return count(a, pics(c.t)[0]); }), t = m[1] === '많은' ? max(n) : min(n); return function (c) { return count(a, pics(c.t)[0]) === t; }; }],
    [/^모두 (\d+)(?:개|명|마리|대)(?:예요\.|일 때,) 표의 □/, function (m, p) { var v = table(p.vis).v; return count(v, null) === 1 && text(p.vis).indexOf('모두 ' + m[1]) >= 0 ? m[1] - v.reduce(function (a, b) { return a + (b || 0); }, 0) : null; }],
    [/^그림을 보고 표로 나타냈어요/, function (m, p) { var t = table(p.vis), a = pics(p.vis), i = t.v.indexOf(null); return t.v.every(function (v, j) { return j === i || v === count(a, NAME[t.k[j]]); }) ? count(a, NAME[t.k[i]]) : null; }],
    [/^(.+?)[이가] (\d+)(개|명|마리|장), (.+?)[이가] (\d+)\3 있어요\. (.+?)[은는] (.+)보다 몇 \3 더 많을까요\?$/, function (m) { return m[1] === m[6] && m[4] === m[7] && +m[2] > +m[5] ? m[2] - m[5] : null; }],
    [/^(?:표를 보고|그래프에서) (?:(\S+)[은는] )(\S+)보다 몇 (?:마리|개|대|명) 더 많/, function (m, p) { var t = data(p), a = t.v[t.k.indexOf(m[1])] - t.v[t.k.indexOf(m[2])]; return a > 0 ? a : null; }],
    [/^표를 보고 모두 몇|^그래프에서 ●는 모두 몇/, function (m, p) { return data(p).v.reduce(function (a, b) { return a + b; }, 0); }],
    [/^그래프를 보고 (\S+)[은는] 모두 몇/, function (m, p) { var t = graph(p.vis); return t.v[t.k.indexOf(m[1])]; }],
    [/^(?:그래프에서|표를 보고) 가장 (많은|적은) 것(?:은|을)/, function (m, p) { var t = data(p), x = m[1] === '많은' ? max(t.v) : min(t.v); return function (c) { return t.v[t.k.indexOf(c.t)] === x; }; }],
    [/에서 가장 많은 것과 가장 적은 것의 차는/, function (m, p) { var t = data(p); return max(t.v) - min(t.v); }]
  ];

  function solve(p) {
    var q = p.q.replace(/에서 □에 알맞은 수는(?: 얼마일까요)?\?$/, ''), box = boxes(p.vis);
    if (/^[\d\s+\-×=□]+$/.test(q) && q.indexOf('=') > 0) { var v = solveEq(q); if (box.length && solveEq(box.join(' ')) !== v) return null; return v; }
    for (var i = 0; i < R.length; i++) { var m = R[i][0].exec(p.q); if (m) { var r = R[i][1](m, p); if (r === undefined) continue; if (r !== null && typeof r !== 'function' && box.indexOf('=') > 0 && solveEq(box.join('').replace('＋', '+')) !== r) return null; return r; } }
    return undefined;
  }
  function problem(p) {
    var s; try { s = solve(p); } catch (e) { return '풀이 중 오류: ' + e.message; }
    if (s === undefined) return '처음 보는 모양의 문제'; if (s === null || (typeof s === 'number' && isNaN(s))) return '답을 하나로 정할 수 없음';
    if (/undefined|NaN|null/.test(p.q + (p.hint || '') + (p.vis || ''))) return '글자가 깨짐';
    if (p.kind === 'num') { if (typeof s !== 'number') return '문제 종류가 맞지 않음'; if (!/^\d{1,5}$/.test(p.ans)) return '자연수 답이 아님'; return s === +p.ans ? '' : '답이 다름: 내준 답 ' + p.ans + ', 검산 ' + s; }
    if (typeof s !== 'function') return '문제 종류가 맞지 않음'; var c = p.choices; if (!c || c.length < 2) return '보기가 모자람';
    if (uniq(c.map(function (x) { return x.t + '|' + x.vis; })).length !== c.length) return '똑같은 보기가 있음';
    var ok = []; c.forEach(function (x, i) { if (s(x)) ok.push(i); }); if (ok.length !== 1) return '맞는 보기가 ' + ok.length + '개'; return ok[0] === p.ans ? '' : '정답 보기가 다름';
  }
  global.MWCheck = { solve: solve, problem: problem };
})(typeof window !== 'undefined' ? window : globalThis);
