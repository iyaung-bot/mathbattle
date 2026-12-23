/* 캐릭터 3D 모델을 찍어 카드 그림(assets/pic_*.webp)을 만든다.  사용: node tools/portraits.cjs */
const { chromium } = require('playwright'), fs = require('fs'), R = require('path').join(__dirname, '..') + '/', b64 = f => fs.readFileSync(R + 'assets/' + f).toString('base64');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', e => { console.error(String(e)); process.exitCode = 1; }); await p.setContent('<body></body>'); await p.addScriptTag({ path: R + 'src/gl.js' });
  const names = ['bear', 'squirrel', 'cat', 'dino', 'slime', 'robot', 'penguin', 'bunny', 'kid', 'chick'];
  const out = await p.evaluate(async ([bin, faces, names]) => { const i = new Image(); i.src = 'data:image/webp;base64,' + faces; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 440; const r = MWGL.create(c, Uint8Array.from(atob(bin), x => x.charCodeAt(0)), i, { alpha: true, keep: true }), o = {};
    for (const n of names) { const tall = n === 'bunny' ? 2.95 : 2.6; r.stage(tall, tall, tall / 2 - .12, .1, [0, 0, 0, 0]); r.unitsStart(); r.unit(n, { yaw: n === 'kid' ? -.32 : .32, pose: MWGL.pose(n, { t: .4, walk: 0 }), line: [.06, .08, .17], lw: 5 }); r.unitsEnd(); const d = document.createElement('canvas'); d.width = d.height = 200; const g = d.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, 200, 200); o[n] = d.toDataURL('image/webp', .86); } return o; }, [b64('models.bin'), b64('faces.webp'), names]);
  for (const n of names) fs.writeFileSync(R + 'assets/pic_' + n + '.webp', Buffer.from(out[n].split(',')[1], 'base64')); await b.close();
})();
