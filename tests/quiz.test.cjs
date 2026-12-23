/* 모든 차시 × 난이도의 문제를 대량으로 만들어 채점기로 다시 풀어 봐요.  node tests/quiz.test.cjs [칸마다 문제 수] [조각/전체] */
const fs = require('fs'), vm = require('vm'), path = require('path');
const N = +process.argv[2] || 1500, [part, of] = (process.argv[3] || '1/1').split('/').map(Number);
const ctx = vm.createContext({ console });
for (const f of ['data', 'vis', 'check', 'quiz']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../src/' + f + '.js'), 'utf8'), ctx);
const E = ctx.MWEngine, D = ctx.MWData, C = ctx.MWCheck; let made = 0, bad = 0, cell = 0, n = 0; const seen = {};
for (const u of D.UNITS) for (let l = 0; l < u.lessons.length; l++) for (const d of ['low', 'mid', 'high']) {
  if (n++ % of !== part - 1) continue; cell++;
  if (!E.tplCount(u.id, d, l)) { bad++; console.log('문제가 없는 칸', u.id, l, d); }
  const r = E.makeRng(9173 * n + 7);
  for (let i = 0; i < N; i++) { const p = E.build(u.id, d, r, l); made++; const w = C.problem(p); if (w) { bad++; const k = u.id + '#' + l + d + ' ' + w.replace(/\d+/g, '#'); if (!seen[k]) { seen[k] = 1; console.log(k, '|', p.q, '|', p.kind === 'num' ? p.ans : p.choices.map(c => c.t || '그림').join(' / ') + ' → ' + p.ans); } } }
}
console.log(`칸 ${cell}개, 문제 ${made}개 검산, 틀린 문제 ${bad}개`); process.exit(bad ? 1 : 0);
