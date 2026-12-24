/* 자동 중계 확인: 20 대 20 경기를 빠르게 돌리며 카메라와 해설이 맞는지 본다.  사용: node tests/cast.test.cjs */
const { game } = require('./battle.test.cjs'), fs = require('fs'), path = require('path'), assert = require('assert'), ok = (n, v) => { assert.ok(v, n); console.log('✓', n); };
for (const f of ['lanes.js', 'cast.js']) (0, eval)(fs.readFileSync(path.join(__dirname, '../src', f), 'utf8') + (f === 'lanes.js' ? ';window.MWLanes = MWLanes' : ''));
const run = n => {
  const V = {}, C = new MW.Cast(V, null, ['파랑팀', '빨강팀'], null), log = [], T = MW.Host.prototype.tick; let t = 0, k = 0, last = null, cur = '', names = {}, G, wrong = 0, bad = 0, falls = 0, told = 0, near = 0, shots = 0;
  C.talk = a => { cur = a ? a.join(' / ') : ''; if (a) { log.push([t, cur, V.shot]); if (/undefined|NaN|null/.test(cur)) bad++; if (/무너졌어요/.test(a[0])) told++; } };
  MW.Host.prototype.tick = function (d) {
    T.call(this, d); t += d; if (++k % 4) return; C.h = G = this; const s = this.snap(); C.update(s, t); if (s.s !== 'play') return; Object.keys(C.said).forEach(x => { if (x[0] !== '*') names[x] = 1; });
    const w = s.w.flat(2).filter(x => x > 0).length; if (last !== null && w < last) falls += last - w; last = w;
    const m = cur.match(/탑 체력 (\d+)%/); if (m && log[log.length - 1][0] === t) { const q = C.now.spot; if (s.w[q.d][q.l][q.i] !== +m[1] || !cur.includes(['위', '중앙', '아래'][q.l] + ' 길')) wrong++; }
    if (V.shot && C.now.spot && log[log.length - 1][0] === t) { shots++; const p = {}; if (MW.unpackU(s.u).some(u => { MWLanes.at(u.l, u.x, p); return Math.abs(p.x - V.shot.x) < 11 && Math.abs(p.z - V.shot.z) < 7; })) near++; else if (process.argv[2]) console.log('빈 곳', cur, V.shot); }
  };
  try { game({ mode: 'team', n, min: 10, skill: () => ({ acc: .82, sec: 8.5, diff: 'low', lane: 'smart' }) }); } finally { MW.Host.prototype.tick = T; }
  C.update(G.snap(), t + 1); return { log, wrong, bad, falls, told, near, shots, said: Object.keys(names).length, end: t, C, V };
};
const r = run(40), gaps = r.log.slice(1).map((x, i) => x[0] - r.log[i][0]); if (process.argv[2]) r.log.forEach(x => console.log(x[0].toFixed(0).padStart(4), x[1]));
console.log('  장면', r.log.length + '개, 불린 친구', r.said + '명, 무너진 탑', r.falls + '개 중 중계', r.told + '개');
ok('화면이 너무 빨리 바뀌지 않는다', gaps.filter(g => g < 2.4).length === 0); ok('해설이 멈추지 않는다', Math.max(...gaps) < 9); ok('빈 글자가 없다', !r.bad && !r.wrong);
ok('비추는 곳에는 언제나 캐릭터가 있다', r.shots > 15 && r.near === r.shots); ok('세 길을 골고루 비춘다', [0, 1, 2].every(l => r.log.filter(x => x[2] && x[2].l === l).length >= 4));
ok('전체 모습도 보여 준다', r.log.filter(x => !x[2]).length >= r.log.length / 5); ok('거의 모든 친구 이름이 나온다', r.said >= 36); ok('무너진 탑을 알려 준다', r.told >= r.falls * .6); ok('끝나면 멈춘다', r.C.now === null && r.V.shot === null);
{ const q = run(4); ok('4명만 해도 된다', q.log.length > 20 && !q.bad && !q.wrong); r.C.set(false); ok('끄면 전체 화면으로 돌아간다', r.V.auto === false && r.V.shot === null); }
