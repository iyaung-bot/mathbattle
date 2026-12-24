/* 휴대폰의 다크 모드 확장 기능이 글자·테두리 색을 뒤집으면 알아채고 되돌린다.
   다른 창에 갔다 돌아올 때 잘 생긴다. 게임은 늘 밝은 색으로만 그린다. */
(function (MW) {
  'use strict';
  var PROPS = ['color', 'background', 'background-color', 'background-image', 'border-color', 'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color', 'box-shadow', 'text-shadow', 'filter', '-webkit-text-fill-color'];
  MW.guard = function (app, warn) {
    var H = '<button class="mb" tabindex="-1" style="--c:#ffc21f"><b class="o">.</b></button>', box = document.createElement('div'), told = false, fails = 0;
    box.setAttribute('aria-hidden', 'true'); box.style.cssText = 'position:absolute;left:0;top:0;width:1px;height:1px;overflow:hidden;opacity:.01;pointer-events:none'; box.innerHTML = H; document.body.appendChild(box);
    function look() { var e = box.firstChild, s = getComputedStyle(e), t = getComputedStyle(e.querySelector('b')); return [s.borderTopColor, s.backgroundColor, s.filter, t.color].join(); }
    var good = look();
    function each(sel, f) { Array.prototype.forEach.call(document.querySelectorAll(sel), f); }
    function bad() {
      if (look() !== good) return true; var hit = false;
      each('#app .mb,#app .btn', function (b) { if (getComputedStyle(b).borderTopColor !== 'rgb(16, 20, 42)') hit = true; });
      each('#app .o', function (b) { if (b.closest('.ck') || hit) return; var c = getComputedStyle(b).color.match(/\d+/g); if (c && +c[0] + +c[1] + +c[2] < 330) hit = true; }); return hit;
    }
    function fix() {
      /* 우리가 넣지 않은 스타일을 끈다 */
      each('style:not([data-mw])', function (e) { e.textContent = ''; }); each('link[rel~=stylesheet]', function (e) { e.disabled = true; });
      try { if (document.adoptedStyleSheets && document.adoptedStyleSheets.length) document.adoptedStyleSheets = []; } catch (e) { }
      [document.documentElement, document.body].forEach(function (e) { e.removeAttribute('class'); e.removeAttribute('style'); Array.prototype.slice.call(e.attributes).forEach(function (a) { if (/dark|theme|night|noir|invert/i.test(a.name)) e.removeAttribute(a.name); }); });
      /* 요소마다 직접 써 넣은 색을 지운다 (문제 그림의 색은 건드리지 않는다) */
      each('#app,#app *', function (e) { if (!e.style || !e.getAttribute('style') || e.closest('svg,.qb,.chs') || e.style.background === 'none') return; PROPS.forEach(function (k) { if (e.style.getPropertyValue(k)) e.style.removeProperty(k); }); }); box.innerHTML = H;
    }
    function run() { if (document.hidden || !app.firstChild) return; if (!bad()) { fails = 0; return; } fix(); if (bad() && ++fails >= 3 && !told) { told = true; warn(); } }
    function soon() { [60, 400, 1200, 2500].forEach(function (t) { setTimeout(run, t); }); }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) soon(); }); addEventListener('pageshow', soon); addEventListener('focus', soon); setInterval(run, 3000); return run;
  };
})(window.MW);
