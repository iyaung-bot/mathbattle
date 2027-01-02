/* src/ 와 assets/ 를 합쳐 index.html 한 파일로 만든다.  사용: node tools/build.cjs */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), R = path.join(__dirname, '..') + '/', rd = f => fs.readFileSync(R + f), tx = f => rd(f).toString('utf8'), z = f => zlib.deflateRawSync(rd('assets/' + f), { level: 9 }).toString('base64'), uri = f => 'data:image/webp;base64,' + rd('assets/' + f).toString('base64');
const names = ['bear', 'squirrel', 'cat', 'dino', 'slime', 'robot', 'penguin', 'bunny', 'kid', 'chick', 'fairy'], js = ['data', 'vis', 'fig', 'check', 'recheck', 'tips', 'mark', 'quiz', 'think', 'quick', 'qr', 'lanes', 'gl', 'sim', 'raid', 'host', 'sound', 'net', 'seat', 'learn', 'stage', 'view', 'cast', 'guard', 'touch', 'ui', 'book'].map(f => tx('src/' + f + '.js')).join('\n;\n');
// 선생님 큰 화면용 파일: 주소 뒤에 내용 표시(?v=)를 붙여, 새 게임이 저장돼 있던 옛 파일을 쓰는 일이 없게 한다
const h8 = b => require('crypto').createHash('sha256').update(b).digest('hex').slice(0, 8), BD = R + 'big/', BIG = {}; fs.mkdirSync(BD, { recursive: true });
[['world', zlib.deflateRawSync(rd('assets/big_world.bin'), { level: 9 }), 'bin'], ['fantasy', rd('assets/big_fantasy.webp'), 'webp'], ['snow', rd('assets/big_snow.webp'), 'webp'], ['raid_fantasy', rd('assets/big_raid_fantasy.webp'), 'webp'], ['raid_snow', rd('assets/big_raid_snow.webp'), 'webp']].forEach(([n, b, x]) => { fs.writeFileSync(BD + n + '.' + x, b); BIG[n] = `big/${n}.${x}?v=${h8(b)}`; });
const VER = h8(js + rd('assets/bank.json'));
const font = (n, f, r) => `@font-face{font-family:${n};font-display:swap;src:url(data:font/woff2;base64,${rd('assets/' + f).toString('base64')}) format("woff2");unicode-range:${r}}`;
const LAT = 'U+0-10FF', KOR = 'U+1100-11FF,U+2000-FFEF';
const boot = tx('src/boot.js'); if (/<\/script/i.test(js + boot)) throw new Error('</script> in source');
const html = `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#1a55d8"><meta name="color-scheme" content="light dark"><meta name="darkreader-lock"><title>배틀수학</title><link rel="icon" type="image/png" href="images/jjongdi_badge_256.png"><meta name="claude:search" content="초등 1~6학년 수학 문제를 풀어 별을 모으고 귀여운 3D 캐릭터를 위, 중앙, 아래 세 길로 보내 상대 성을 무너뜨리는 전략 게임. 다리, 탑, 미니맵이 있는 밝은 만화풍 전장. 혼자 하기와 학급 대전. Korean elementary math lane battle game.">
<style data-mw>${font('Jua', 'jua_latin.woff2', LAT)}${font('Jua', 'jua_korean.woff2', KOR)}${font('Bagel', 'bagel_latin.woff2', LAT)}${font('Bagel', 'bagel_korean.woff2', KOR)}
${tx('src/style.css')}</style></head><body><div id="app"></div><footer class="madeby"><img src="images/jjongdi_badge_256.png" width="18" height="18" alt=""><span>© 2027 쫑디쌤 · 교육 목적 무료 이용 (무단 재배포·상업적 이용 금지)</span></footer><div class="load"><span>전장을 준비하는 중…</span><i></i></div>
<script>window.PACK={models:"${z('models.bin')}",world:"${z('world.bin')}",bank:"${z('bank.json')}",faces:"${uri('faces.webp')}",weapons:"${uri('weapons.webp')}",ground:{fantasy:"${uri('ground_fantasy.webp')}",snow:"${uri('ground_snow.webp')}",raid_fantasy:"${uri('ground_raid_fantasy.webp')}",raid_snow:"${uri('ground_raid_snow.webp')}"},shade:"${uri('shade.webp')}",star:"${uri('star.webp')}",pic:{${names.map(n => n + ':"' + uri('pic_' + n + '.webp') + '"').join(',')}}};</script>
<script>window.BIG=${JSON.stringify(BIG)};(window.MW=window.MW||{}).VER="${VER}";</script>
<script>${tx('src/inflate.js')}</script>
<script>${js}</script>
<script>${boot}</script>
</body></html>
`; fs.writeFileSync(R + 'index.html', html); console.log('index.html', (html.length / 1048576).toFixed(2) + ' MB');
