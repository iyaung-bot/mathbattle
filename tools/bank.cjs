/* 선생님 문제은행(all_questions_g1_6.jsonl)의 3~6학년 문제를 다시 풀어 보고, 맞는 것만 assets/bank.json 으로 묶는다.
   사용: node tools/bank.cjs <all_questions_g1_6.jsonl 의 위치>
   모양: { u: [[단원 id, 학년, 학기, 번호, 이름, [차시 이름…]]…], q: { 단원 id: [차시마다 [하, 중, 상]] } }, 문제 = [글, 정답, 오답 셋, 풀이, 그림] */
'use strict';
const fs = require('fs'), path = require('path'), S = require('./solve.cjs'), R = path.join(__dirname, '..');
globalThis.window = globalThis; require('../src/vis.js'); require('../src/fig.js');
const L = fs.readFileSync(process.argv[2], 'utf8').trim().split('\n').map(JSON.parse).filter(q => q.grade[0] >= '3'), LV = { '하': 0, '중': 1, '상': 2 };
/* 풀이 글 속 계산이 맞는지: '식 = 수'를 모두 다시 계산한다 */
function why(q) {
  const N = '[\\d,]*\\d(?:\\.\\d+)?(?: \\d+\\/\\d+|\\/\\d+)?', X = '\\(*' + N + '\\)*(?: [+\\-×÷] \\(*' + N + '\\)*)*', C = new RegExp('(?<![/\\d])(?<!\\/ ?)' + X + '(?:' + '(?:cm|m|km|mm|mL|L|kg|g|°|%)?(?:[²³])? = ' + X + ')+(…)?( … \\d+)?', 'g');
  for (const m of q.explain.replace(/(\d+)×(?=\d)/g, '$1 × ').replace(/(\d)\/\(/g, '$1 ÷ (').matchAll(C)) { if (!/ [+\-×÷] /.test(m[0].split(' = ')[0])) continue; const p = m[0].replace(/…$/, '').replace(/ … \d+$/, '').split(' = ').map(x => x.replace(/(?:cm|km|mm|mL|kg|m|L|g|°|%)[²³]?$/, '')); let v; try { v = p.map(x => S.calc(x).v); } catch (x) { return '식 ' + m[0]; }
    if (m[2]) { const [x, y] = p[0].split(' ÷ ').map(Number); if (Math.floor(x / y) !== v[1].num() || x % y !== +m[2].slice(3)) return m[0]; } else if (m[1]) { const d = (p[1].split('.')[1] || '').length; if (Math.abs(v[0].num() - v[1].num()) >= Math.pow(10, -d)) return m[0]; } else if (!v.every(x => x.eq(v[0]))) { return m[0]; } }
  return ''; }
const U = new Map(), seen = new Map(), again = [], n = { all: 0, bad: 0, dup: 0, why: 0, ok: 0 }, bad = [];
for (const q of L) {
  n.all++; let r = null, er = ''; try { r = S.solve(q); } catch (e) { er = e.message; }
  if (!r || r.length !== 1 || q.choices[r[0]] !== q.answer || new Set(q.choices).size !== 4) { n.bad++; bad.push(q.id + ' ' + q.stem + ' ' + (er || JSON.stringify(r))); continue; }
  const [g, s] = q.grade.split('-').map(Number), id = 'g' + g + '_' + s + '_0' + q.unitNo; if (!U.has(id)) U.set(id, { h: [id, g, s, q.unitNo, q.unit, []], q: [] });
  const u = U.get(id), li = q.lessonNo - 1; u.h[5][li] = q.lesson; const fig = q.visual && globalThis.MWFig.draw(q.visual, q.stem) ? q.visual : null, k = [id, li, q.stem, fig && /graph|table|blocks|sequence|angle/.test(fig.kind) ? JSON.stringify(fig) : '', q.answer].join('|');
  const lv = LV[q.level], had = seen.get(k) || []; if (had.includes(lv)) { n.dup++; continue; } seen.set(k, had.concat(lv)); let w = q.explain; const x = why(q); if (x) { n.why++; bad.push('풀이 ' + q.id + ' ' + x + ' / ' + w); w = ''; }
  const c = (u.q[li] = u.q[li] || [[], [], []])[lv], row = [q.stem, q.answer, q.choices.filter(c => c !== q.answer), w].concat(fig ? [fig] : []);
  if (had.length) again.push([c, row]); else { c.push(row); n.ok++; }
}
/* 다른 난이도와 겹치는 문제는 그 칸이 8문제보다 적을 때만 남긴다 */
for (const [c, row] of again) if (c.length < 8) { c.push(row); n.ok++; } else n.dup++;
const out = { u: [...U.values()].map(u => u.h), q: Object.fromEntries([...U].map(([k, u]) => [k, u.q])) }, js = JSON.stringify(out);
fs.writeFileSync(path.join(R, 'assets/bank.json'), js); console.log(n, js.length, 'bytes', require('zlib').deflateRawSync(js, { level: 9 }).length, 'packed'); bad.slice(0, 40).forEach(x => console.log(' -', x));
let lo = []; for (const [k, u] of U) u.q.forEach((l, i) => l.forEach((d, j) => { if (d.length < 6) lo.push(k + '#' + i + '하중상'[j] + d.length); })); console.log('적은 칸', lo.join(' ') || '없음');
