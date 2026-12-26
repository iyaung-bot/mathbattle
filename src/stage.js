/* 배틀수학 — 군단 차례로 깨기: 전투에서 이기면 그 군단의 보스전이 열리고, 보스까지 물리치면 다음 군단이 열린다.
   혼자 하기는 기록 주인마다(MW.Rec), 협동전은 선생님 컴퓨터에 따로 적어 둔다 */
(function (MW) {
  'use strict';
  var KEY = 'mw4-prog', MAX = 5;
  function fix(a) { return Array.isArray(a) && a[0] >= 1 && a[0] <= MAX + 1 ? [Math.floor(a[0]), a[1] ? 1 : 0, Math.max(0, Math.floor(a[2]) || 0)] : [1, 0, 0]; }
  function read(mode) { if (mode === 'solo') return fix(MW.Rec.me().sg); try { return fix(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return [1, 0, 0]; } }
  function write(mode, a) { if (mode === 'solo') { MW.Rec.me().sg = a; MW.Rec.keep(); return; } try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { } }
  /* 기록 [열린 군단, 그 군단의 보스 차례인가, 이어서 진 횟수]. 열린 군단이 6이면 모두 이긴 것 */
  MW.Prog = {
    open: function (mode) { return Math.min(MAX, read(mode)[0]); },
    done: function (mode, s) { return s < read(mode)[0]; },
    boss: function (mode, s) { var a = read(mode); return s < a[0] || s === a[0] && !!a[1]; },
    /* 이어서 지면 조금씩 쉬워진다: 한 군단에서 막혀 다음으로 못 가는 아이가 없게 */
    ease: function (mode, s) { var a = read(mode); return s === a[0] ? Math.min(5, a[2]) : 0; },
    fought: function (mode, s, won) { var a = read(mode); if (s !== a[0]) return; if (won) { if (!a[1]) { a[1] = 1; a[2] = 0; } } else a[2]++; write(mode, a); },
    raided: function (mode, s, won) { var a = read(mode); if (s !== a[0] || !a[1]) return; if (won) a = [s + 1, 0, 0]; else a[2]++; write(mode, a); }
  };
})(typeof window !== 'undefined' ? window.MW : globalThis.MW);
