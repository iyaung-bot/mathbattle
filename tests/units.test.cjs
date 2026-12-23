/* 캐릭터 균형: 별을 똑같이 쓰면서 한쪽만 그 캐릭터를 많이 뽑았을 때 얼마나 유리한지 본다 (50%가 딱 공평).
   사용: node tests/units.test.cjs [판수]  /  node tests/units.test.cjs tune [초]  → 공평해지는 배수 계산 */
const fs = require('fs'), path = require('path'), S = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8'); globalThis.window = globalThis; ['data', 'sim'].forEach(f => (0, eval)(S(f + '.js')));
const U = MW.UNITS, K = MWData.SHOP_ORDER, SC = [{ R: 2, tw: 520, g: 1, T: 150 }, { R: 5, tw: 2400, g: 3, T: 150 }];
/* 한 길 싸움. 이득(-1~1)을 돌려준다 */
function fight(x, sc, side) {
  const s = new MW.Sim({ castle: [1e9, 1e9], tower: [sc.tw, sc.tw], guard: sc.g }), g = [0, 0], want = [0, 0], others = K.filter(k => k !== x), sp = [0, 0];
  const pick = i => { if (i === side && sp[0] <= sp[1]) return x; let r = Math.random() * others.reduce((a, k) => a + 1 / U[k].cost, 0); for (const k of others) if ((r -= 1 / U[k].cost) < 0) return k; return others[0]; };
  for (let t = 0; t < sc.T; t += .05) { for (const i of [0, 1]) { g[i] += sc.R * .05; if (!want[i]) want[i] = pick(i); if (g[i] >= U[want[i]].cost) { const c = U[want[i]].cost; g[i] -= c; if (i === side) sp[want[i] === x ? 0 : 1] += c; s.add(i, want[i], 1); want[i] = 0; } } s.step(.05); if (s.tw[0][1][0] <= 0 || s.tw[1][1][0] <= 0) break; }
  const f = 1 - side, tw = q => (s.tw[q][1][0] + s.tw[q][1][1]) / sc.tw, un = q => s.u.reduce((a, u) => a + (u.s === q ? u.hp / u.mx * u.k * u.d.cost : 0), 0); return Math.tanh((tw(side) - tw(f)) * 1.2 + (un(side) - un(f)) / (sc.R * 40));
}
function adv(x, n) { let a = [0, 0]; SC.forEach((sc, j) => { for (let i = 0; i < n; i++) a[j] += fight(x, sc, i % 2) / n; }); return a; }
module.exports = { adv, U, K };
if (require.main === module) {
  if (process.argv[2] === 'tune') {
    const M = {}, O = {}; K.forEach(k => { M[k] = 1; O[k] = [U[k].hp, U[k].atk, U[k].heal]; }); const t0 = Date.now(), lim = (+process.argv[3] || 45) * 1000; let it = 0; const avg = {}; K.forEach(k => avg[k] = [0, 0]);
    while (Date.now() - t0 < lim) { const st = 1.2 / (1 + it / 12); K.forEach(k => { const a = adv(k, 4), v = (a[0] + a[1]) / 2; M[k] *= Math.exp(-st * v); }); const f = M.bear; K.forEach(k => { M[k] /= f; if (Date.now() - t0 > lim * .5) { avg[k][0] += Math.log(M[k]); avg[k][1]++; } U[k].hp = O[k][0] * M[k]; U[k].atk = O[k][1] * M[k]; U[k].heal = O[k][2] * M[k]; }); it++; }
    console.log('반복', it); K.forEach(k => { const m = avg[k][1] ? Math.exp(avg[k][0] / avg[k][1]) : M[k]; console.log(U[k].short.padEnd(6), U[k].cost, '배수', m.toFixed(2), '체력', Math.round(O[k][0] * m), '공격', (O[k][1] * m).toFixed(1)); });
  } else { let bad = 0; const n = +process.argv[2] || 60; K.forEach(k => { const a = adv(k, n).map(v => Math.round(50 + v * 50)); const ok = (a[0] + a[1]) / 2 >= 38 && (a[0] + a[1]) / 2 <= 62; if (!ok) bad++; console.log((ok ? '✓ ' : '✗ ') + U[k].short.padEnd(6), '별', String(U[k].cost).padStart(2), '| 혼자 하기', a[0] + '%', '| 20명 전장', a[1] + '%'); }); if (bad) process.exitCode = 1; }
}
