/* 3~6학년 문제은행: 게임에 실제로 들어간 문제를 모두 꺼내 다시 풀고, 화면에 나오는 모양까지 살핀다.  node tests/bank.test.cjs */
const fs = require('fs'), vm = require('vm'), path = require('path'), zlib = require('zlib'), S = require('../tools/solve.cjs'), R = path.join(__dirname, '..');
const ctx = vm.createContext({ console }); for (const f of ['data', 'vis', 'fig', 'check', 'quiz']) vm.runInContext(fs.readFileSync(path.join(R, 'src/' + f + '.js'), 'utf8'), ctx);
/* 완성된 index.html 안에 든 것을 그대로 쓴다 */
const b64 = fs.readFileSync(path.join(R, 'index.html'), 'utf8').match(/,bank:"([^"]+)"/)[1], bank = JSON.parse(zlib.inflateRawSync(Buffer.from(b64, 'base64')).toString('utf8'));
const E = ctx.MWEngine, D = ctx.MWData; E.loadBank(bank); let n = 0, bad = 0, figs = 0, few = [], per = {}; const say = (...a) => { if (bad++ < 40) console.log(...a); };
if (D.UNITS.length !== 71) say('단원 수', D.UNITS.length);
for (const u of D.UNITS) {
  if (u.grade < 3) continue; per[u.grade] = per[u.grade] || 0; if (!u.lessons.length || u.lessons.some(l => !l.name)) say('차시 이름 없음', u.id);
  for (const l of u.lessons) for (const [k, d] of ['low', 'mid', 'high'].entries()) {
    const T = E.tplList(u.id, d, l.idx); if (!T || !T.length) { say('빈 칸', u.id, l.idx, d); continue; } if (T.length < 8) few.push(l.id + d + T.length);
    for (const t of T) {
      const p = t.fn(Math.random), raw = bank.q[u.id][l.idx][k][t.j], w = u.id + '#' + l.idx + d + ' ' + p.q; n++; per[u.grade]++;
      let r = null; try { r = S.solve({ stem: p.q, choices: p.choices.map(c => c.t), visual: raw[4] || null }); } catch (e) { r = e.message; }
      if (!Array.isArray(r) || r.length !== 1 || r[0] !== p.ans) say('답이 다름', w, p.choices.map(c => c.t).join(' / '), '→', p.ans, r);
      if (new Set(p.choices.map(c => c.t)).size !== 4 || p.choices.some(c => !c.t.trim())) say('보기 이상', w);
      if (/undefined|NaN|null/.test(p.q + p.vis + p.hint + p.choices.map(c => c.t))) say('깨진 글자', w); if (raw[4]) { if (!p.vis) say('그림 없음', w); figs++; }
      const y = E.sayOf(p.q); if (/[²³°℃%÷×□○△]|(\d)\/(\d)/.test(y)) say('읽기 기호 남음', w, '|', y);
      /* 그림에 적힌 글자가 묻는 답을 알려 주면 안 된다 (그래프·표·입체 세기는 읽는 문제라 뺀다) */
      if (p.opt && /^\d+(cm|°|m)$/.test(p.choices[p.ans].t)) { const a = p.choices[p.ans].t, tx = (p.vis.match(/>[^<>]+<\/text>/g) || []).map(x => x.slice(1, -7)); if (tx.includes(a) && !p.q.includes(a)) say('그림이 답을 알려 줌', w, a, tx); }
    }
  }
}
/* 한 차시를 골라 풀면 다 나올 때까지 같은 문제가 다시 나오지 않는다 */
for (const key of ['g3_1_01#0', 'g5_2_06#4', 'g6_1_05']) { const q = new E.QuizSession({ units: [key], diffCap: 'high' }), N = E.tplList(key.split('#')[0], 'mid', key.includes('#') ? +key.split('#')[1] : null).length, s = new Set(); for (let i = 0; i < N; i++) s.add(q.next('mid').tpl); if (s.size !== N) say('되풀이', key, s.size, N); }
console.log(`3~6학년 ${n}문제(그림 ${figs}) 다시 풀기, 이상 ${bad}개`, JSON.stringify(per)); if (few.length) console.log('8문제보다 적은 칸:', few.join(' ')); process.exit(bad ? 1 : 0);
