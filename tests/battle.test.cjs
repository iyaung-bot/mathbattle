/* 전투 균형 확인: 컴퓨터 학생(봇)끼리 여러 판을 빠르게 돌려 본다.  사용: node tests/battle.test.cjs */
const fs = require('fs'), path = require('path'), S = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');
globalThis.window = globalThis; let clock = 1e6; const RD = Date.now; Date.now = () => clock; (0, eval)(S('data.js')); (0, eval)(S('sim.js')); (0, eval)(S('host.js')); const D = MWData;
function game(o) {
  const h = new MW.Host({ mode: o.mode, min: o.min, stage: o.stage || 1 }); const ps = []; for (let i = 0; i < o.n; i++) { const p = h.join('player' + i, '봇' + i, i % 2); p.sk = (o.skill || (() => ({ acc: .8, sec: 7, diff: 'low' })))(p, i); p.next = 2 + Math.random() * p.sk.sec; p.q = 0; ps.push(p); }
  h.begin(); let t = 0, fallT = null, deployed = 0, spells = 0; const ev = (p, ...a) => h.event(p, [p.seq + 1, ...a]), laneN = [0, 0, 0];
  while (h.status !== 'end' && t < o.min * 60 + 20) {
    h.tick(.1); t += .1; clock += 100; if (h.status !== 'play') continue; if (fallT === null && h.feed.some(f => /무너/.test(f[1]))) fallT = t;
    for (const p of ps) { p.next -= .1; if (p.next > 0) continue; p.next = p.sk.sec * (.6 + Math.random() * .8); const T = lane(h, p); ev(p, 'a', Math.random() < p.sk.acc ? 1 : 0, p.sk.diff, 'g1_1_03', T);
      if (p.sk.spell && Math.random() < .8) { const ks = MW.SKO.filter(k => p.g >= MW.SKILL[k].cost), sp = MW.SKO[Math.random() * 3 | 0]; let use = null, L = 0; if (p.sk.spell === 'wild') { if (ks.includes(sp)) { use = sp; L = Math.random() * 3 | 0; } } else for (const k of ks) for (let l = 0; l < 3; l++) { const x = h.sim.aim(p.s, l, MW.SKILL[k].r || .5); if (x === null) continue; const v = h.sim.u.filter(u => u.s !== p.s && u.l === l && u.hp > 0 && Math.abs(u.x - x) <= (MW.SKILL[k].r || 1)).map(u => (u.d.cost || 150) * u.k * u.hp / u.mx).sort((a, b) => b - a).slice(0, MW.SKILL[k].n || 99).reduce((a, b) => a + b, 0); if (v > MW.SKILL[k].cost * 1.6) { use = k; L = l; } } if (use) { const g0 = p.g; ev(p, 'k', use, L); if (p.g < g0) { spells++; continue; } } }
      const ab = p.sk.buy || ['bear', 'squirrel', 'cat', 'dino', 'slime', 'penguin', 'bunny', 'robot', 'kid', 'fairy', 'chick']; if (!p.want) p.want = ab[Math.random() * ab.length | 0]; if (p.g >= MW.UNITS[p.want].cost) { deployed++; laneN[T]++; ev(p, 's', p.want, T); p.want = null; } } }
  function lane(h, p) { const st = p.sk.lane || 'smart'; if (st === 'random') return Math.random() * 3 | 0; if (st === 'one') return 1; if (st === 'follow' && h.nx) return h.nx.l;
    let best = 0, bv = 1e9; for (let l = 0; l < 3; l++) { let mine = 0, foe = 0; h.sim.u.forEach(u => { if (u.l === l) { if (u.s === p.s) mine += u.hp * u.atk; else foe += u.hp * u.atk * (1 + 1.2 * (p.s ? u.x : 1 - u.x)); } }); const v = mine - foe * 1.2 + Math.random() * 1500; if (v < bv) { bv = v; best = l; } } return best; }
  return { w: h.result ? h.result.w : 9, ko: h.result && h.result.ko, t: Math.round(t), p: h.result && h.result.p, fallT: fallT && Math.round(fallT), deployed, spells, laneN, h };
}
module.exports = { game, D };
if (require.main === module) {
  const R = (name, o, k) => { const r = []; for (let i = 0; i < k; i++) r.push(game(o)); const win = r.filter(x => x.w === 0).length, avg = f => (r.reduce((a, x) => a + (f(x) || 0), 0) / k); console.log(name.padEnd(34), '승', (win / k * 100).toFixed(0) + '%', '| 성파괴', (r.filter(x => x.ko).length / k * 100).toFixed(0) + '%', '| 평균', avg(x => x.t).toFixed(0) + '초', '| 첫 탑', avg(x => x.fallT).toFixed(0) + '초', '| 출격', avg(x => x.deployed).toFixed(0), '| 점수', avg(x => x.p[0]).toFixed(0), avg(x => x.p[1]).toFixed(0)); };
  const sk = (acc, sec, diff, lane, spell) => () => ({ acc, sec, diff, lane, spell });
  const P = process.argv[2] || 'all', on = k => P === 'all' || P === k;
  if (on('solo')) for (let s = 1; s <= 5; s++) { R(`혼자 ${s}단계 느린 학생(하 10초 75%)`, { mode: 'solo', n: 1, min: 5, stage: s, skill: sk(.75, 10, 'low') }, 40); R(`혼자 ${s}단계 보통(하 6초 85%)`, { mode: 'solo', n: 1, min: 5, stage: s, skill: sk(.85, 6, 'low', 'smart', 'smart') }, 40); }
  if (on('solo')) R('혼자 2단계 보통·한 길만', { mode: 'solo', n: 1, min: 5, stage: 2, skill: sk(.85, 6, 'low', 'one') }, 24); R('혼자 2단계 보통·예고 길 막기', { mode: 'solo', n: 1, min: 5, stage: 2, skill: sk(.85, 6, 'low', 'follow') }, 24);
  if (on('coop')) for (const s of [1, 2, 3, 4, 5]) for (const n of [8, 24]) R(`협동 ${n}명 ${s}단계`, { mode: 'coop', n, min: 10, stage: s, skill: p => ({ acc: .8, sec: 8, diff: 'low', spell: +p.id.slice(6) % 2 ? 'smart' : null }) }, 24);
  if (on('team')) { for (const n of [4, 12, 24]) R(`팀전 ${n}명`, { mode: 'team', n, min: 10, skill: sk(.8, 8, 'low') }, 40);
  R('팀전 12명 전략팀 대 무작위팀', { mode: 'team', n: 12, min: 10, skill: p => ({ acc: .8, sec: 8, diff: 'low', lane: p.s ? 'random' : 'smart' }) }, 40);
  R('팀전 12명 실력팀 대 느린팀', { mode: 'team', n: 12, min: 10, skill: p => ({ acc: p.s ? .7 : .85, sec: p.s ? 10 : 7, diff: 'low' }) }, 40);
  }
}
