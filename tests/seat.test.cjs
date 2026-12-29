/* 학생 자리 지키기: 페이지가 새로 열려도 제자리로 돌아오는지.  사용: node tests/seat.test.cjs */
const fs = require('fs'), path = require('path'), assert = require('assert'), src = fs.readFileSync(path.join(__dirname, '../src/seat.js'), 'utf8'), ok = (n, v) => { assert.ok(v, n); console.log('✓', n); };
const mem = {}; let now = 1e12; Date.now = () => now;
/* 새 페이지 하나 */
const page = () => { const W = {}, D = {}, doc = { hidden: false, addEventListener: (k, f) => D[k] = f }, MW = {}, win = { MW, addEventListener: (k, f) => W[k] = f }; new Function('window', 'document', 'sessionStorage', src)(win, doc, { getItem: k => mem[k] || null, setItem: (k, v) => { mem[k] = v; }, removeItem: k => { delete mem[k]; } }); return { S: MW.Seat, leave: () => W.pagehide(), hide: v => { doc.hidden = v; D.visibilitychange(); } }; };
let p = page(); ok('앉은 적이 없으면 돌아갈 자리도 없다', p.S.back('') === null && p.S.lite() === 0 && p.S.why() === undefined);
p.S.sit('123456', 1, '유주'); now += 60000; p.S.beat(); now += 3000; p = page(); let b = p.S.back('');
ok('갑자기 닫히면 방·이름·편을 그대로 돌려준다', b.c === '123456' && b.n === '유주' && b.s === 1); ok('튕김으로 세고 가벼운 화면을 쓴다', p.S.why().join() === '1,0,0' && p.S.lite() === 1);
p.S.sit('123456', 1, '유주'); ok('다시 앉아도 센 것이 남는다', p.S.why().join() === '1,0,0'); p = page(); p.S.back('123456'); ok('두 번 튕기면 2D부터', p.S.lite() === 2); now += 11 * 60000; ok('10분 동안 괜찮으면 원래 화면으로', p.S.lite() === 0);
p.S.sit('123456', 1, '유주'); p.hide(true); p = page(); p.S.back(''); ok('다른 앱에 간 동안 닫힌 것은 따로 센다', p.S.why().join() === '2,1,0' && p.S.lite() === 0); p.S.sit('123456', 1, '유주'); p.hide(true); p.leave(); p = page(); p.S.back(''); ok('새로고침도 따로 센다', p.S.why().join() === '2,1,1');
p = page(); ok('다른 방 QR로 들어오면 옛 자리로 가지 않는다', p.S.back('654321') === null && p.S.back('') === null); p.S.sit('123456', 0, '7번'); p.S.up(); p = page(); ok('나가기를 누르면 자리가 없어진다', p.S.back('') === null);
p.S.sit('123456', 0, '7번'); now += 21 * 60000; p = page(); ok('20분이 지난 자리는 잊는다', p.S.back('') === null); mem['mw4-seat'] = '{"c":1'; ok('깨진 기록은 버린다', page().S.back('') === null);
