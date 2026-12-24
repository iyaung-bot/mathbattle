/* 깃발 마크와 자라는 성, 선생님용 자세한 그림 파일 확인.  사용: node tests/marks.test.cjs */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), assert = require('assert'), R = path.join(__dirname, '..') + '/', ok = (n, v) => { assert.ok(v, n); console.log('✓', n); };
global.window = global; (0, eval)(fs.readFileSync(R + 'src/mark.js', 'utf8')); const MW = global.MW, ids = MW.MARKS.map(m => m[0]);
ok('마크 20가지, 이름이 모두 다르다', ids.length === 20 && new Set(ids).size === 20 && new Set(MW.MARKS.map(m => m[1])).size === 20);
ok('부탁한 마크가 모두 있다', ['독수리', '개구리', '용', '단무지', '보들이'].every(n => MW.MARKS.some(m => m[1] === n)));
ok('그림이 온전하다', ids.every(i => { const s = MW.mark(i, 64), o = (s.match(/<[a-z]/g) || []).length, c = (s.match(/<\/|\/>/g) || []).length; return o === c && !/undefined|NaN|<script|href/.test(s); }));
ok('모르는 마크가 와도 안전하다', ['x', '', null, undefined, 3, 'constructor', '__proto__', '<b>'].every(v => MW.markId(v, 0) === 'eagle' && MW.markId(v, 1) === 'dragon' && !/undefined/.test(MW.mark(v))));
ok('마크가 없는 옛 방은 독수리와 용', MW.marksOf({}).join() === 'eagle,dragon' && MW.marksOf(null).join() === 'eagle,dragon' && MW.marksOf({ marks: ['frog', 'gimbap'] }).join() === 'frog,gimbap');
const view = fs.readFileSync(R + 'src/view.js', 'utf8'); (0, eval)('MW.castleStage = ' + view.match(/MW\.castleStage = (function[^\n]*?\});/)[1].replace(/;$/, ''));
ok('성은 레벨 3과 5에서 자란다', [1, 2, 3, 4, 5, 6, 9].map(MW.castleStage).join('') === '1122333');
const lite = fs.readFileSync(R + 'assets/world.bin'), html = fs.readFileSync(R + 'index.html', 'utf8'), big = JSON.parse(html.match(/window\.BIG=(\{.*?\});/)[1]);
const h8 = b => require('crypto').createHash('sha256').update(b).digest('hex').slice(0, 8);
ok('자세한 그림 파일이 모두 있고 표시가 맞다', Object.values(big).every(u => { const [f, v] = u.split('?v='); return h8(fs.readFileSync(R + f)) === v || h8(fs.readFileSync(R + f)).startsWith(v); }));
const hv = zlib.inflateRawSync(fs.readFileSync(R + big.world.split('?')[0])); ok('자세한 성을 풀 수 있다', hv.length === fs.statSync(R + 'assets/big_world.bin').size);
const has = b => { const s = b.toString('latin1'); return ['castle1', 'castle2', 'castle3', 'ruin', 'tower', 'rubble', 'pole', 'ground'].every(n => s.includes('"' + n + '"')); }; ok('두 벌 모두 같은 건물이 들어 있다', has(lite) && has(hv));
ok('학생용이 훨씬 가볍다', lite.length * 3 < hv.length); console.log('  학생용', (lite.length / 1e6).toFixed(1) + 'MB, 선생님용', (hv.length / 1e6).toFixed(1) + 'MB');
