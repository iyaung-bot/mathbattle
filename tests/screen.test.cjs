/* 옆 반 큰 화면 연결 확인: 인터넷 없이 같은 컴퓨터 안에서 방장·학생·옆 반 화면을 이어 본다.  사용: node tests/screen.test.cjs */
require('./battle.test.cjs'); const fs = require('fs'), path = require('path'), assert = require('assert'), ok = (n, v) => { assert.ok(v, n); console.log('✓', n); }, zz = t => new Promise(r => setTimeout(r, t));
window.__MW_BROKERS = []; for (const f of ['mark.js', 'net.js']) (0, eval)(fs.readFileSync(path.join(__dirname, '../src', f), 'utf8'));
(async () => {
  const mem = {}; global.sessionStorage = { getItem: k => mem[k] || null, setItem: (k, v) => { mem[k] = v; } }; let up = 0;
  const h = new MW.Host({ mode: 'class', min: 10, names: ['1반', '2반'], marks: ['frog', 'whale'] }), H = new MW.HostNet(h, () => up++), iv = setInterval(() => H.tick(.1), 100);
  const T = [], tv = new MW.ClientNet(h.code, m => T.push(m), 1); await zz(700); const last = () => T.filter(m => m.k === 'r').pop();
  ok('옆 반 화면이 방 정보와 이름을 받는다', T.some(m => m.k === 'i' && m.mode === 'class' && m.marks.join() === 'frog,whale') && last() && last().p.join() === ','); ok('방장이 연결된 것을 안다', H.screens() === 1 && up > 0);
  const S = []; mem['mw3-pid-' + h.code] = 'student000001'; const st = new MW.ClientNet(h.code, m => S.push(m)); await zz(300); st.join('7번', 1); h.join('student000002', '3번', 0); await zz(1500);
  ok('들어온 이름이 1~2초 안에 뜬다', JSON.stringify(last().p) === '[[["3번",0]],[["7번",0]]]'); ok('학생 기기에는 이름 목록을 보내지 않는다', S.length > 2 && !S.some(m => m.k === 'r')); ok('큰 화면은 학생으로 세지 않는다', h.list().length === 2);
  h.P.student000002.off = 1; await zz(1300); ok('끊긴 친구를 알려 준다', last().p[0][0][1] === 1); const n = T.filter(m => m.k === 'r').length; h.begin(); h.status = 'play'; await zz(1200); ok('전투 중에는 전투 소식이 온다', T.some(m => m.k === 's' && m.s === 'play') && T.filter(m => m.k === 'r').length <= n + 1);
  // 옆 반 큰 화면의 별똥별·작전 시간, 시상
  ok('첫 옆 반 화면이 단추를 쓸 수 있다', last().c === 1 && last().ul.join() === '3,3' && last().to.join() === '2,2'); tv.order('u', 1); await zz(500); ok('옆 반에서 별똥별을 쓴다', h.ultLeft.join() === '3,2' && last().ul.join() === '3,2');
  mem['mw3-pid-tv' + h.code] = 'screen000002'; const T2 = [], tv2 = new MW.ClientNet(h.code, m => T2.push(m), 1); await zz(700); tv2.order('u', 1); tv2.order('t', 0); st.order('u', 1); await zz(400); ok('다른 화면이나 학생 기기는 쓸 수 없다', T2.filter(m => m.k === 'r').pop().c === 0 && h.ultLeft.join() === '3,2' && h.toLeft.join() === '2,2' && h.status === 'play');
  tv.order('t', 1); await zz(400); ok('옆 반에서 작전 시간을 쓴다', h.status === 'pause' && h.toLeft.join() === '2,1'); h.status = 'play'; h.P.student000001.ok = 9; h.P.student000002.sm = 4; h.finish(); await zz(1300); const W = last().w; ok('시상을 반과 함께 보낸다', JSON.stringify(W.a) === '[["7번",1],0,["3번",0],0]' && W.m === 9);
  tv2.close(); { const r = new MW.Host(h.cfg, JSON.parse(JSON.stringify(h.save()))); ok('방장 화면을 새로 열어도 그 화면이 이어서 쓴다', r.tb === tv.id); }
  tv.close(); Object.values(H.tvs).forEach(t => { t.t -= 14000; }); H.ck = Date.now() - 1500; H.check(); ok('닫으면 연결됨 표시가 사라진다', H.screens() === 0);
  const w = []; new MW.ClientNet('000000', m => w.push(m), 1); await zz(500); ok('다른 방 소식은 섞이지 않는다', !w.length); clearInterval(iv); process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
