/* 첫 번째 힌트에 정답이 보이지 않는지 모든 문제에서 확인한다.  node tests/hint.test.cjs */
const fs = require('fs'), path = require('path'), S = f => fs.readFileSync(path.join(__dirname, '../' + f), 'utf8');
globalThis.window = globalThis; for (const f of ['data', 'vis', 'fig', 'check', 'recheck', 'tips', 'quiz', 'think']) (0, eval)(S('src/' + f + '.js')); const bank = JSON.parse(S('assets/bank.json')); MWEngine.loadBank(bank);
const E = MWEngine; let n = 0, bad = 0, gen = 0; const seen = {};
/* "8에서 4를 빼요"처럼 계산할 수를 말한 것과 "0부터 9까지" 같은 말은 정답을 알려 준 것이 아니다 */
const plain = h => h.replace(/\d+에서 \d+[을를] /g, '').replace(/\d+씩 (커|작아)지는|1cm를 \d+번|0부터 9까지|10개씩|2, 4, 6|일의 자리 숫자는 1이|십의 자리 숫자는 10이|백의 자리 숫자는 100이|천의 자리 숫자는 1000이/g, '');
for (const u of E.UNIT_IDS) MWData.LESSONS[u].forEach((_, l) => ['low', 'mid', 'high'].forEach(d => E.tplList(u, d, l).forEach((t, j) => { for (let i = 0; i < (bank.q[u] ? 1 : 60); i++) { const p = E.remake([u, l, d, t.j, i * 7919 + 13]); n++; if (!p || !p.hint) { bad++; console.log('힌트 없음', u, l, d, j); break; }
  if (p.bank && !p.sol) { bad++; console.log('풀이 없음', p.q); } if (/보기부터 하나씩/.test(p.hint)) gen++; const h = Object.assign({}, p, { hint: plain(p.hint) }); if (E.leaks(h.hint, p) && !E.leaks(p.q, p)) { bad++; const k = u + l + d + j; if (!seen[k]) { seen[k] = 1; console.log('정답이 보임', k, '|', p.q, '|', p.kind === 'num' ? p.ans : p.choices[p.ans].t, '|', p.hint); } } } })));
console.log(`문제 ${n}개, 힌트에 정답이 보이는 문제 ${bad}개, 공통 힌트 ${gen}개`); process.exit(bad ? 1 : 0);
