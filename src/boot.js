/* 묶어 둔 자료를 풀고 게임을 연다 */
(function () {
  'use strict'; var P = window.PACK, bar = document.querySelector('.load i'), step = function (p) { bar.style.setProperty('--p', p + '%'); };
  function bytes(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function open(s) { return unzip(bytes(s)); }
  function unzip(u) { try { if (window.DecompressionStream) return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer().then(function (a) { return new Uint8Array(a); }); } catch (e) { } return Promise.resolve(MWInflate(u)); }
  function img(s) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = s; }); }
  /* 선생님 큰 화면만 쓰는 자세한 성과 선명한 땅: 따로 있는 파일이라 학생 기기는 받지 않는다 */
  var B = window.BIG, got = {}; function get(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u); return r; }); }
  function big(th) { return got[th] = got[th] || Promise.all([get(B.world).then(function (r) { return r.arrayBuffer(); }).then(function (a) { return unzip(new Uint8Array(a)); }), get(B[th]).then(function (r) { return r.blob(); }).then(function (b) { var u = URL.createObjectURL(b); return img(u).then(function (i) { URL.revokeObjectURL(u); return i; }); })]).then(function (r) { return { world: r[0], ground: r[1] }; }).catch(function (e) { got[th] = null; throw e; }); }
  step(15); Promise.all([open(P.models), open(P.world), img(P.faces), img(P.ground.fantasy), img(P.ground.snow), document.fonts && document.fonts.load ? Promise.all([document.fonts.load('20px Jua', '가'), document.fonts.load('20px Bagel', '가')]).catch(function () { }) : 0, img(P.weapons), open(P.bank), img(P.shade)]).then(function (r) { step(90); MWEngine.loadBank(JSON.parse(new TextDecoder().decode(r[7]))); MW.start({ models: r[0], world: r[1], faces: r[2], weapons: r[6], ground: { fantasy: r[3], snow: r[4] }, shade: r[8], big: B && /^http/.test(location.protocol) ? big : null }, P.pic, P.star); document.querySelector('.load').remove(); }).catch(function (e) { console.error(e); document.querySelector('.load span').textContent = '열지 못했어요. 새로고침 해 주세요.'; });
})();
