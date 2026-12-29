/* 배틀수학 — 학생 자리 지키기
   아이패드는 기억(메모리)이 모자라면 게임 페이지를 스스로 닫고 새로 연다. 앉아 있던 자리를 이 탭에 적어 두었다가, 새로 열리면 이름을 묻지 않고 바로 돌려보낸다.
   왜 새로 열렸는지도 센다: w = [보고 있는데 갑자기 닫힘(튕김), 다른 앱·탭에 가 있는 동안 닫힘, 새로고침·뒤로 가기] */
(function (MW) {
  'use strict'; var K = 'mw4-seat', KEEP = 20 * 60e3, SOON = 10 * 60e3, s = null, last = null;
  function put() { try { if (s) sessionStorage.setItem(K, JSON.stringify(s)); else sessionStorage.removeItem(K); } catch (e) { } }
  MW.Seat = {
    /* 페이지가 열릴 때 한 번: 조금 전까지 앉아 있던 자리. 다른 방 QR로 들어왔으면 없던 일로 한다 */
    back: function (room) {
      var o = null, now = Date.now(); try { o = JSON.parse(sessionStorage.getItem(K)); } catch (e) { } if (!o || !/^\d{6}$/.test(o.c) || !o.n || !Array.isArray(o.w) || !Array.isArray(o.b) || Math.abs(now - o.t) > KEEP || room && room !== o.c) { s = null; put(); return null; }
      var y = o.x ? 2 : o.v ? 1 : 0; o.w[y]++; if (!y) o.b.push(now); o.x = 0; o.v = document.hidden ? 1 : 0; o.t = now; s = o; put(); return s;
    },
    sit: function (c, side, n) { if (!s || s.c !== c || s.n !== n) s = { c: c, n: n, w: [0, 0, 0], b: [] }; s.s = side; s.x = 0; s.v = document.hidden ? 1 : 0; s.t = last = Date.now(); put(); },
    beat: function () { var now = Date.now(); if (s && !(now - last < 4000)) { s.t = last = now; put(); } },
    up: function () { s = null; put(); },
    side: function () { return s ? s.s : -1; },
    why: function () { return s ? s.w : undefined; },
    /* 10분 안에 튕긴 적이 있으면 1 = 가벼운 3D, 두 번 넘으면 2 = 2D 전장부터 (화면 복구 단추로 3D를 켤 수 있다) */
    lite: function () { var now = Date.now(); return s ? Math.min(2, s.b.filter(function (t) { return now - t < SOON; }).length) : 0; }
  };
  window.addEventListener('pagehide', function () { if (s) { s.x = 1; put(); } }); window.addEventListener('pageshow', function () { if (s && s.x) { s.x = 0; put(); } });
  document.addEventListener('visibilitychange', function () { if (s) { s.v = document.hidden ? 1 : 0; put(); } });
})(window.MW);
