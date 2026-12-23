// 얼굴 그림(SVG)을 한 장의 투명 그림으로 굽는다.
const { chromium } = require('playwright'), path = require('path'), out = process.env.BAKE_OUT || path.join(__dirname, '../../assets');
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 2560, height: 1280 } });
  await p.goto('file://' + path.resolve(out, '.bake/faces.html')); await p.screenshot({ path: path.join(out, '.bake/faces.png'), omitBackground: true }); await b.close(); })();
