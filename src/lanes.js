/* 입체 싸움터의 자리표. 가로 x: 파랑 성 -32 … 빨강 성 +32, 앞뒤 z: 위 길 -14.5 · 중앙 0 · 아래 길 +14.5
   길 진행도 t = 0(파랑 성) → 1(빨강 성). tools/model/world.py 도 같은 값을 쓴다 (assets/lanes.json) */
var MWLanes = (function () {
  'use strict';
  var KT = [0, .15, .35, .5, .65, .85, 1], N = 240, Z = [-14.5, 0, 14.5], LX = [23, 12.5], R = 4.6, path;
  function half(l) {   /* 성문 → 안쪽 탑 → 바깥 탑 → 다리 */
    if (l === 1) return [[[-27, 0], [-21.5, 0]], [[-21.5, 0], [-LX[1], 0]], [[-LX[1], 0], [0, 0]]];
    var s = l ? 1 : -1, p = [[-29.4, s * 3.4]], z = Z[l]; for (var i = 0; i <= 8; i++) { var a = i / 8 * Math.PI / 2; p.push([-29.4 + R * (1 - Math.cos(a)), z - s * R * (1 - Math.sin(a))]); }
    p.push([-LX[0] + .1, z]); return [p, [[-LX[0] + .1, z], [-LX[1], z]], [[-LX[1], z], [0, z]]];
  }
  path = [0, 1, 2].map(function (l) {
    var h = half(l), parts = h.concat(h.slice().reverse().map(function (p) { return p.slice().reverse().map(function (q) { return [-q[0], q[1]]; }); })), tab = new Float32Array((N + 1) * 2);
    for (var q = 0; q <= N; q++) {
      var t = q / N, g = 0; while (g < 5 && t > KT[g + 1]) g++; var f = Math.min(1, (t - KT[g]) / (KT[g + 1] - KT[g])), p = parts[g], L = 0, d = [], i;
      for (i = 1; i < p.length; i++) { d.push(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); L += d[i - 1]; } var r = f * L; for (i = 0; i < d.length - 1 && r > d[i]; i++) r -= d[i]; r = d[i] ? Math.min(1, r / d[i]) : 0;
      tab[q * 2] = p[i][0] + (p[i + 1][0] - p[i][0]) * r; tab[q * 2 + 1] = p[i][1] + (p[i + 1][1] - p[i][1]) * r;
    } return tab;
  });
  function bridge(x) { var a = Math.abs(x); return a < 4.19 ? .135 + 1.01 * Math.cos(a / 4.19 * Math.PI / 2) : a < 4.52 ? .135 * (4.52 - a) / .33 : 0; }
  return {
    at: function (l, t, o) { var a = path[l], q = Math.max(0, Math.min(1, t)) * N, i = Math.min(N - 1, q | 0), f = q - i; o = o || {}; o.x = a[i * 2] + (a[i * 2 + 2] - a[i * 2]) * f; o.z = a[i * 2 + 1] + (a[i * 2 + 3] - a[i * 2 + 1]) * f; o.dx = a[i * 2 + 2] - a[i * 2]; o.dz = a[i * 2 + 3] - a[i * 2 + 1]; o.y = bridge(o.x); return o; },
    bridge: bridge, Z: Z, K: { tower: 1.7, castle: 1.9, unit: 1.22 }, W: { x: 46, z0: -33, z1: 25 },
    /* 보스전 전용 전장 (tools/model/world.py 의 BOSS·CR·RX 와 같다) */
    RAID: { boss: [9.5, .3], castle: [16.2, -10.2], X0: -18, XW: 30, W: [-27, -27, 1 / 54, 1 / 46] },
    tower: function (s, l, k) { var x = l === 1 && !k ? 21.5 : LX[k]; return [s ? x : -x, Z[l] - 3.1]; }, castle: function (s) { return [s ? 32 : -32, -.8]; }
  };
})();
