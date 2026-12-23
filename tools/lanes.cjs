// 길 자리표(src/lanes.js)를 모델링 도구가 읽을 수 있게 내보낸다.
const fs = require('fs'), p = require('path').join(__dirname, '..'), L = (0, eval)(fs.readFileSync(p + '/src/lanes.js', 'utf8') + ';MWLanes');
fs.writeFileSync(p + '/assets/lanes.json', JSON.stringify({ p: [0, 1, 2].map(l => [...Array(181)].map((_, i) => { const q = L.at(l, i / 180); return [+q.x.toFixed(3), +q.z.toFixed(3)]; })), t: [0, 1].map(s => [0, 1, 2].map(l => [0, 1].map(k => L.tower(s, l, k)))), c: [L.castle(0), L.castle(1)] }));
