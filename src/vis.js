/* 배틀수학 문제용 그림 헬퍼 (SVG / HTML) */
(function (global) {
  'use strict';
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function emoji(str, big) { return '<div class="vis-emoji' + (big ? ' big' : '') + '">' + str + '</div>'; }

  function clockSVG(h, m, opts) {
    opts = opts || {};
    var cx = 100, cy = 100, r = 92, s = '';
    var face = opts.plain ? '#fffdf5' : '#fffdf5';
    s += '<circle cx="100" cy="100" r="92" fill="' + face + '" stroke="#4b3a7a" stroke-width="7"/>';
    s += '<circle cx="100" cy="100" r="84" fill="none" stroke="#e6ddf7" stroke-width="3"/>';
    for (var i = 1; i <= 12; i++) {
      var a = i * 30 * Math.PI / 180;
      var x1 = cx + Math.sin(a) * 86, y1 = cy - Math.cos(a) * 86, x2 = cx + Math.sin(a) * 78, y2 = cy - Math.cos(a) * 78;
      s += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="#4b3a7a" stroke-width="' + (i % 3 === 0 ? 5 : 3) + '" stroke-linecap="round"/>';
      var tx = cx + Math.sin(a) * 64, ty = cy - Math.cos(a) * 64 + 7;
      s += '<text x="' + tx.toFixed(1) + '" y="' + ty.toFixed(1) + '" text-anchor="middle" font-size="19" font-weight="800" fill="#33265c" font-family="Jua, Pretendard, sans-serif">' + i + '</text>';
    }
    var ma = (m % 60) * 6 * Math.PI / 180, ha = (((h % 12) + m / 60) * 30) * Math.PI / 180;
    s += '<line x1="100" y1="100" x2="' + (100 + Math.sin(ha) * 46).toFixed(1) + '" y2="' + (100 - Math.cos(ha) * 46).toFixed(1) + '" stroke="#33265c" stroke-width="11" stroke-linecap="round"/>';
    s += '<line x1="100" y1="100" x2="' + (100 + Math.sin(ma) * 70).toFixed(1) + '" y2="' + (100 - Math.cos(ma) * 70).toFixed(1) + '" stroke="#ef4444" stroke-width="7" stroke-linecap="round"/>';
    s += '<circle cx="100" cy="100" r="8" fill="#33265c"/><circle cx="100" cy="100" r="3" fill="#fff"/>';
    return '<svg class="vis-svg vis-clock" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="시계">' + s + '</svg>';
  }

  var SHAPE_BOX = {
    tri: { poly: '<polygon points="60,14 108,98 12,98" fill="FILL" stroke="#33265c" stroke-width="5" stroke-linejoin="round"/>' },
    sq: { poly: '<rect x="18" y="18" width="84" height="84" rx="4" fill="FILL" stroke="#33265c" stroke-width="5"/>' },
    rect: { poly: '<rect x="8" y="30" width="104" height="60" rx="4" fill="FILL" stroke="#33265c" stroke-width="5"/>' },
    pent: { poly: '<polygon points="60,10 108,44 90,100 30,100 12,44" fill="FILL" stroke="#33265c" stroke-width="5" stroke-linejoin="round"/>' },
    hex: { poly: '<polygon points="60,8 106,34 106,86 60,112 14,86 14,34" fill="FILL" stroke="#33265c" stroke-width="5" stroke-linejoin="round"/>' },
    circle: { poly: '<circle cx="60" cy="60" r="46" fill="FILL" stroke="#33265c" stroke-width="5"/>' },
    oval: { poly: '<ellipse cx="60" cy="60" rx="52" ry="34" fill="FILL" stroke="#33265c" stroke-width="5"/>' },
    para: { poly: '<polygon points="26,18 112,18 94,102 8,102" fill="FILL" stroke="#33265c" stroke-width="5" stroke-linejoin="round"/>' }
  };
  function shapeSVG(type, color, size) {
    var sz = size || 110;
    var body = SHAPE_BOX[type].poly.replace(/FILL/g, color || '#93c5fd');
    return '<svg class="vis-svg vis-shape" width="' + sz + '" height="' + sz + '" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="도형">' + body + '</svg>';
  }
  // 여러 도형 한 줄 (SVG)
  function shapesRow(specs, size) {
    var sz = size || 78, gap = 8, w = specs.length * (sz + gap) + gap, h = sz + 16, inner = '';
    specs.forEach(function (sp, i) {
      var x = gap + i * (sz + gap), sc = sz / 120;
      inner += '<g transform="translate(' + x + ',' + 8 + ') scale(' + sc.toFixed(3) + ')">' + SHAPE_BOX[sp.t].poly.replace(/FILL/g, sp.c || '#93c5fd') + '</g>';
    });
    return '<svg class="vis-svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="도형들">' + inner + '</svg>';
  }

  function barSVG(len, color, opts) {
    // len: 1..10 (단위 길이), 가로 막대 하나 (비교하기 선택용)
    opts = opts || {};
    var w = 20 + len * 26, h = 46;
    return '<svg class="vis-svg" viewBox="0 0 300 46" width="100%" height="46" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="막대">' +
      '<rect x="6" y="9" width="' + (len * 26) + '" height="28" rx="14" fill="' + (color || '#60a5fa') + '" stroke="#33265c" stroke-width="4"/></svg>';
  }
  function rectAreaSVG(w, h, color) {
    return '<svg class="vis-svg" viewBox="0 0 130 122" width="116" height="109" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="넓이">' +
      '<rect x="' + (65 - w * 8) + '" y="' + (61 - h * 8) + '" width="' + (w * 16) + '" height="' + (h * 16) + '" rx="5" fill="' + (color || '#86efac') + '" stroke="#33265c" stroke-width="4"/></svg>';
  }

  var PXCM = 19, RULER_X = 24;
  function rulerSVG(len, opts) {
    opts = opts || {};
    var inner = '', i;
    // object bar
    inner += '<rect x="' + RULER_X + '" y="14" width="' + (len * PXCM) + '" height="30" rx="12" fill="' + (opts.color || '#fb7185') + '" stroke="#33265c" stroke-width="4"/>';
    if (opts.label) inner += '<text x="' + (RULER_X + len * PXCM / 2) + '" y="36" text-anchor="middle" font-size="18" font-weight="800" fill="#fff" font-family="Jua, Pretendard, sans-serif">' + esc(opts.label) + '</text>';
    inner += '<rect x="' + (RULER_X - 10) + '" y="70" width="' + (16 * PXCM + 20) + '" height="50" rx="6" fill="#fde68a" stroke="#92400e" stroke-width="4"/>';
    for (i = 0; i <= 16; i++) {
      var x = RULER_X + i * PXCM;
      inner += '<line x1="' + x + '" y1="70" x2="' + x + '" y2="' + (i % 5 === 0 ? 94 : 84) + '" stroke="#92400e" stroke-width="' + (i % 5 === 0 ? 3 : 2) + '"/>';
      if (i % 1 === 0) inner += '<text x="' + x + '" y="112" text-anchor="middle" font-size="13" font-weight="700" fill="#78350f">' + i + '</text>';
    }
    return '<svg class="vis-svg vis-ruler" viewBox="0 0 340 126" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="자">' + inner + '<text x="' + (RULER_X + 16 * PXCM - 4) + '" y="66" text-anchor="end" font-size="13" font-weight="800" fill="#78350f">cm</text></svg>';
  }
  function rulerTwoSVG(a, b) {
    var inner = '', i;
    inner += '<rect x="' + RULER_X + '" y="8" width="' + (a * PXCM) + '" height="24" rx="9" fill="#60a5fa" stroke="#33265c" stroke-width="3"/>';
    inner += '<rect x="' + RULER_X + '" y="38" width="' + (b * PXCM) + '" height="24" rx="9" fill="#f472b6" stroke="#33265c" stroke-width="3"/>';
    inner += '<rect x="' + (RULER_X - 10) + '" y="84" width="' + (16 * PXCM + 20) + '" height="46" rx="5" fill="#fde68a" stroke="#92400e" stroke-width="4"/>';
    for (i = 0; i <= 16; i++) {
      var x = RULER_X + i * PXCM;
      inner += '<line x1="' + x + '" y1="84" x2="' + x + '" y2="' + (i % 5 === 0 ? 106 : 96) + '" stroke="#92400e" stroke-width="' + (i % 5 === 0 ? 3 : 2) + '"/>';
      inner += '<text x="' + x + '" y="124" text-anchor="middle" font-size="13" font-weight="700" fill="#78350f">' + i + '</text>';
    }
    return '<svg class="vis-svg vis-ruler" viewBox="0 0 340 136" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="자와 두 막대">' + inner + '</svg>';
  }

  // 쌓기나무: columns = [높이, 높이, ...] 한 줄
  function blocksSVG(cols) {
    var S = 42, body = '', ox = 46, baseY = 150;
    for (var i = 0; i < cols.length; i++) {
      for (var j = 0; j < cols[i]; j++) {
        var x = ox + i * S, y = baseY - (j + 1) * S;
        body += '<polygon points="' + x + ',' + y + ' ' + (x + 15) + ',' + (y - 15) + ' ' + (x + S + 15) + ',' + (y - 15) + ' ' + (x + S) + ',' + y + '" fill="#fde68a" stroke="#92400e" stroke-width="3"/>';
        body += '<polygon points="' + (x + S) + ',' + y + ' ' + (x + S + 15) + ',' + (y - 15) + ' ' + (x + S + 15) + ',' + (y + S - 15) + ' ' + (x + S) + ',' + (y + S) + '" fill="#f59e0b" stroke="#92400e" stroke-width="3"/>';
        body += '<rect x="' + x + '" y="' + y + '" width="' + S + '" height="' + S + '" fill="#fcd34d" stroke="#92400e" stroke-width="3"/>';
      }
    }
    var w = ox + cols.length * S + 40;
    return '<svg class="vis-svg" viewBox="0 0 ' + w + ' 165" width="' + Math.min(w, 320) + '" height="' + (165 * Math.min(w, 320) / w) + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="쌓기나무">' + body + '</svg>';
  }

  function seqBoxes(arr, opts) {
    opts = opts || {};
    var h = '<div class="vis-seq' + (opts.small ? ' small' : '') + '">';
    arr.forEach(function (v) {
      if (v === null || v === undefined) h += '<span class="sbox blank">□</span>';
      else h += '<span class="sbox">' + esc(v) + '</span>';
    });
    return h + '</div>';
  }

  function groupsHTML(groups, per, emojiCh) {
    var h = '<div class="vis-groups">';
    for (var g = 0; g < groups; g++) {
      h += '<div class="vgroup">';
      for (var i = 0; i < per; i++) h += '<span>' + emojiCh + '</span>';
      h += '</div>';
    }
    return h + '</div>';
  }

  function tableHTML(headers, rows) {
    var h = '<table class="vis-table"><thead><tr>';
    headers.forEach(function (x) { h += '<th>' + esc(x) + '</th>'; });
    h += '</tr></thead><tbody>';
    rows.forEach(function (r) {
      h += '<tr>';
      r.forEach(function (c) { h += '<td>' + (c === null || c === undefined ? '<span class="tblank">□</span>' : esc(c)) + '</td>'; });
      h += '</tr>';
    });
    return h + '</tbody></table>';
  }

  // 그림그래프(○) HTML
  function graphHTML(labels, counts, symbol) {
    symbol = symbol || '●';
    var h = '<div class="vis-graph">';
    labels.forEach(function (lab, i) {
      var dots = '';
      for (var k = 0; k < counts[i]; k++) dots += '<span class="gdot" style="animation-delay:' + (k * 0.03) + 's">' + symbol + '</span>';
      h += '<div class="g-row"><span class="g-lab">' + esc(lab) + '</span><span class="g-dots">' + dots + '</span></div>';
    });
    return h + '</div>';
  }

  var COLORS = ['#f87171', '#60a5fa', '#34d399', '#fbbf24', '#c084fc', '#fb923c', '#2dd4bf', '#f472b6'];

  global.MWVis = {
    esc: esc, emoji: emoji, clockSVG: clockSVG, shapeSVG: shapeSVG, shapesRow: shapesRow, barSVG: barSVG,
    rectAreaSVG: rectAreaSVG, rulerSVG: rulerSVG, rulerTwoSVG: rulerTwoSVG, blocksSVG: blocksSVG,
    seqBoxes: seqBoxes, groupsHTML: groupsHTML, tableHTML: tableHTML, graphHTML: graphHTML, COLORS: COLORS
  };
})(typeof window !== 'undefined' ? window : globalThis);
