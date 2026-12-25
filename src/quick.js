/* 방패 문제: 마왕의 큰 공격 앞 10초 동안 빨리 푸는 한 자리 셈. 고른 단원까지 배운 것으로만 만든다 */
(function (MW) {
  'use strict';
  /* 단원 번호를 차례 숫자로: g2_1_06 → 216 */
  function at(k) { var m = /^g(\d)_(\d)_(\d+)/.exec(k); return m ? m[1] * 100 + m[2] * 10 + Math.min(9, +m[3]) : 0; }
  MW.quickLv = function (keys) { return Math.max.apply(0, (keys && keys.length ? keys : ['g1_1_03']).map(at)); };
  /* 돌려주는 값: q 물음, a 답(0~99의 수) */
  MW.quick = function (keys, rng, last) {
    var R = rng || Math.random, v = MW.quickLv(keys), I = function (a, b) { return a + Math.floor(R() * (b - a + 1)); }, K = [], x, y, o, i;
    if (v < 113) K = ['next', 'prev', 'one', 'less1'];                                     /* 1-1: 9까지의 수만 배운 때 */
    else if (v < 124) K = ['add9', 'sub9'];                                               /* 9까지의 덧셈·뺄셈 */
    else if (v < 126) K = ['add9', 'sub9', 'ten', 'from10'];                              /* 10 만들기·10에서 빼기 */
    else if (v < 216) K = ['ten', 'from10', 'add18', 'sub18', 'add9'];                    /* 받아올림·받아내림 */
    else if (v < 222) K = ['add18', 'sub18', 'x25'];                                      /* 곱셈을 처음 배운 때: 2단과 5단 */
    else if (v < 313) K = ['add18', 'sub18', 'x25', 'x9', 'x9'];                          /* 곱셈구구 */
    else K = ['add18', 'x9', 'x9', 'x9', 'div'];                                          /* 나눗셈까지 */
    for (i = 0; i < 9; i++) {
      switch (K[I(0, K.length - 1)]) {
        case 'next': x = I(1, 8); o = { q: x + ' 다음 수는?', a: x + 1 }; break;
        case 'prev': x = I(2, 9); o = { q: x + ' 바로 앞의 수는?', a: x - 1 }; break;
        case 'one': x = I(1, 8); o = { q: x + '보다 1만큼 더 큰 수', a: x + 1 }; break;
        case 'less1': x = I(2, 9); o = { q: x + '보다 1만큼 더 작은 수', a: x - 1 }; break;
        case 'add9': x = I(1, 8); y = I(1, 9 - x); o = { q: x + ' + ' + y, a: x + y }; break;
        case 'sub9': x = I(2, 9); y = I(1, x - 1); o = { q: x + ' - ' + y, a: x - y }; break;
        case 'ten': x = I(1, 9); o = { q: x + ' + ' + (10 - x), a: 10 }; break;
        case 'from10': x = I(1, 9); o = { q: '10 - ' + x, a: 10 - x }; break;
        case 'add18': x = I(2, 9); y = I(Math.max(2, 11 - x), 9); o = { q: x + ' + ' + y, a: x + y }; break;
        case 'sub18': y = I(2, 9); x = I(11, 9 + y); o = { q: x + ' - ' + y, a: x - y }; break;
        case 'x25': x = R() < .5 ? 2 : 5; y = I(1, 9); o = { q: x + ' × ' + y, a: x * y }; break;
        case 'x9': x = I(2, 9); y = I(2, 9); o = { q: x + ' × ' + y, a: x * y }; break;
        case 'div': x = I(2, 9); y = I(2, 9); o = { q: x * y + ' ÷ ' + x, a: y }; break;
      }
      if (o.q !== last) break;
    }
    return o;
  };
})(typeof window !== 'undefined' ? window.MW : globalThis.MW);
