/* 생각하는 문제·움직이는 문제·특공 문제를 대량으로 만들어 따로 만든 검산기로 다시 푼다.  node tests/think.test.cjs [칸마다 수] */
const fs = require('fs'), path = require('path'), S = f => fs.readFileSync(path.join(__dirname, '../' + f), 'utf8'), N = +process.argv[2] || 1500;
globalThis.window = globalThis; for (const f of ['data', 'vis', 'fig', 'check', 'recheck', 'tips', 'quiz', 'think']) (0, eval)(S('src/' + f + '.js')); MWEngine.loadBank(JSON.parse(S('assets/bank.json')));
const E = MWEngine, X = MWThink.X, D = MWData, seen = {}; let n = 0, bad = 0, cells = 0, slow = 0;
for (const u in X) X[u].forEach((t, i) => { if (!D.UNIT_MAP[u] || !D.LESSONS[u][t.l]) { bad++; console.log('없는 차시', u, t.l); return; }
  for (const d of t.d.split(' ')) { cells++; const r = E.makeRng(n + 77); let fail = 0;
    for (let k = 0; k < N; k++) { n++; let p, w; try { p = MWThink.build(u, i, d, Math.floor(r() * 4294967296)); w = MWCheck.extra(p); } catch (e) { w = '오류 ' + e.message; p = p || { q: '?' }; }
      if (!w && (E.leaks(p.hint, p) && !E.leaks(p.q, p))) w = '힌트에 정답'; if (!w && !p.say) w = '읽기 없음'; if (!w && JSON.stringify(E.remake(p.ref)) !== JSON.stringify(p)) w = '다시 만들면 다름';
      if (w === '두 보기가 비슷하게 가까움' || w === '처음부터 맞춰져 있음') { fail++; continue; }   /* 실제 게임에서는 버리고 새로 만든다 */
      if (w) { bad++; const key = u + '#' + t.l + ' ' + w; if (!seen[key]) { seen[key] = 1; console.log(key, '|', p.q, '|', p.ans, '|', JSON.stringify(p.choices ? p.choices.map(c => c.t) : p.touch || ''), '|', p.hint); } } }
    if (fail > N * .4) { slow++; console.log('버리는 문제가 너무 많음', u, t.l, d, fail / N); } } });
console.log(`종류 ${cells}칸, 문제 ${n}개 검산, 이상 ${bad}개`); process.exit(bad || slow ? 1 : 0);
