/* 수학전쟁 3D — 소리 (파일 없이 합성) */
(function (MW) {
  'use strict';
  var ac, out, on = true, bgm = null; try { on = localStorage.getItem('mw3-snd') !== '0'; } catch (e) {}
  function ctx() { if (!ac) { var A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination); } if (ac.state === 'suspended') ac.resume(); return ac; }
  function tone(f, t, d, ty, v, f2) { var a = ctx(); if (!a || !on) return; var o = a.createOscillator(), g = a.createGain(), n = a.currentTime + t; o.type = ty || 'triangle'; o.frequency.setValueAtTime(f, n); if (f2) o.frequency.exponentialRampToValueAtTime(f2, n + d); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v || .25, n + .012); g.gain.exponentialRampToValueAtTime(.001, n + d); o.connect(g); g.connect(out); o.start(n); o.stop(n + d + .03); }
  function noise(t, d, v, fr) { var a = ctx(); if (!a || !on) return; var b = a.createBuffer(1, a.sampleRate * d, a.sampleRate), x = b.getChannelData(0); for (var i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / x.length, 2); var s = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = fr || 900; s.buffer = b; g.gain.value = v; s.connect(f); f.connect(g); g.connect(out); s.start(a.currentTime + t); }
  MW.snd = {
    wake: function () { ctx(); }, isOn: function () { return on; }, set: function (v) { on = v; try { localStorage.setItem('mw3-snd', v ? '1' : '0'); } catch (e) {} if (!v) MW.snd.bgm(false); },
    tap: function () { tone(520, 0, .06, 'square', .05); }, ok: function () { [659, 784, 1047].forEach(function (f, i) { tone(f, i * .07, .22, 'triangle', .26); }); }, no: function () { tone(300, 0, .2, 'sine', .22, 210); },
    combo: function () { [784, 988, 1175, 1568].forEach(function (f, i) { tone(f, i * .06, .25, 'square', .09); }); }, spawn: function () { tone(280, 0, .2, 'triangle', .22, 760); noise(0, .15, .1, 2400); }, level: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, i * .08, .3, 'triangle', .2); }); },
    boom: function () { noise(0, .9, .7, 420); tone(110, 0, .7, 'sine', .5, 36); }, horn: function () { [196, 196, 262, 330].forEach(function (f, i) { tone(f, i * .17, i === 3 ? .7 : .2, 'sawtooth', .12); }); }, beep: function () { tone(880, 0, .12, 'square', .1); },
    win: function () { [523, 523, 523, 698, 880, 784, 698, 880, 1047].forEach(function (f, i) { tone(f, i * .14, i === 8 ? .9 : .2, 'square', .09); tone(f / 2, i * .14, .22, 'triangle', .16); }); }, pop: function () { noise(0, .3, .16, 1800); },
    bgm: function (v) { if (!v) { clearInterval(bgm); bgm = null; return; } if (bgm || !on) return; var st = 0, B = [131, 175, 196, 147], M = [523, 659, 784, 659, 587, 698, 880, 698, 659, 784, 988, 784, 587, 698, 784, 587]; bgm = setInterval(function () { if (document.hidden) return; var b = Math.floor(st / 8) % 4; if (st % 4 === 0) tone(B[b], 0, .3, 'triangle', .1); if (st % 4 === 2) noise(0, .05, .05, 6000); if (st % 2 === 0) tone(M[(Math.floor(st / 2) + b * 4) % 16], 0, .16, 'square', .022); st++; }, 170); }
  };
  MW.say = function (t) { try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(t); u.lang = 'ko-KR'; u.rate = .92; speechSynthesis.speak(u); } catch (e) {} };
})(window.MW);
