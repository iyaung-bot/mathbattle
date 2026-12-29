/* 배틀수학 3D — 실시간 연결. 가입·서버 설정 없이 공개 중계(MQTT over WSS) 여러 곳에 동시에 붙고, 되는 곳을 골라 써요. */
(function (MW) {
  'use strict';
  MW.BROKERS = window.__MW_BROKERS || ['wss://mqtt.eclipseprojects.io:443/mqtt', 'wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
  var enc = new TextEncoder(), dec = new TextDecoder();
  function str(s) { var b = enc.encode(s); return [b.length >> 8, b.length & 255].concat(Array.from(b)); }
  function pack(type, head, body) { var n = head.length + (body ? body.length : 0), l = [], x = n; do { var d = x % 128; x = Math.floor(x / 128); if (x) d |= 128; l.push(d); } while (x); var u = new Uint8Array(1 + l.length + n); u[0] = type; u.set(l, 1); u.set(head, 1 + l.length); if (body) u.set(body, 1 + l.length + head.length); return u; }

  // 아주 작은 MQTT 3.1.1 클라이언트 (QoS 0)
  function Mqtt(url, subs, onMsg, onUp) { this.url = url; this.subs = subs; this.onMsg = onMsg; this.onUp = onUp; this.up = false; this.dead = false; this.back = 1500; this.open(); }
  Mqtt.prototype = {
    open: function () {
      if (this.dead) return; var self = this, ws; try { ws = new WebSocket(this.url, 'mqtt'); } catch (e) { this.failed = true; return; } this.ws = ws; ws.binaryType = 'arraybuffer'; var buf = new Uint8Array(0);
      var kill = setTimeout(function () { if (!self.up) try { ws.close(); } catch (e) {} }, 9000);
      ws.onopen = function () { ws.send(pack(0x10, str('MQTT').concat([4, 2, 0, 50], str('mw3' + Math.random().toString(36).slice(2, 14))))); };
      ws.onmessage = function (e) { self.mute = 0;
        var a = new Uint8Array(e.data), b = new Uint8Array(buf.length + a.length); b.set(buf); b.set(a, buf.length); buf = b;
        while (buf.length > 1) { var n = 0, m = 1, i = 1, c; do { if (i >= buf.length) return; c = buf[i++]; n += (c & 127) * m; m *= 128; } while (c & 128); if (buf.length < i + n) return; var h0 = buf[0], body = buf.slice(i, i + n); buf = buf.slice(i + n); /* 먼저 덜어 내고 처리한다: 처리하다 오류가 나도 같은 소식을 되풀이하지 않고 다음 소식으로 넘어간다 */ try { self.packet(h0, body); } catch (x) { console.warn(x); } }
      };
      ws.onclose = ws.onerror = function () { clearTimeout(kill); clearInterval(self.ping); var was = self.up; self.up = false; if (was) self.onUp(self); if (ws !== self.ws || self.dead) return; self.ws = null; self.back = Math.min(self.ok ? 5000 : 20000, self.back * 1.7);   /* 한 번이라도 되던 곳은 5초 안에 다시 붙는다 */ setTimeout(function () { self.open(); }, self.back); };
    },
    packet: function (h, d) {
      var t = h >> 4, self = this; if (t === 2) { if (d[1] !== 0) { this.ws.close(); return; } this.subs.forEach(function (s, i) { self.ws.send(pack(0x82, [0, i + 1].concat(str(s), [0]))); }); this.n = this.subs.length; clearInterval(this.ping); this.mute = 0; /* 세 번 물어도 아무 소식이 없으면 끊긴 줄 모르는 연결이다: 닫고 다시 붙는다 */ this.ping = setInterval(function () { try { if (++self.mute > 3) { self.ws.close(); return; } self.ws.send(new Uint8Array([0xC0, 0])); } catch (e) {} }, 10000); }
      else if (t === 9) { if (--this.n <= 0) { this.up = this.ok = true; this.back = 1500; this.onUp(this); } }
      else if (t === 3) { var l = d[0] << 8 | d[1], tp = dec.decode(d.subarray(2, 2 + l)), j; try { j = JSON.parse(dec.decode(d.subarray(2 + l))); } catch (e) { return; } this.onMsg(j, this, tp); }
    },
    pub: function (topic, obj) { if (!this.up) return; try { if (this.ws.bufferedAmount > 200000) return; this.ws.send(pack(0x30, str(topic), enc.encode(JSON.stringify(obj)))); } catch (e) {} },
    close: function () { this.dead = true; this.up = false; clearInterval(this.ping); try { this.ws && this.ws.close(); } catch (e) {} }
  };
  // 같은 브라우저 안 탭끼리는 인터넷 없이도 연결
  function Local(name, subs, onMsg, onUp) { var self = this; this.url = 'local'; try { this.bc = new BroadcastChannel('mw3d'); } catch (e) { return; } this.up = true; this.bc.onmessage = function (e) { if (subs.indexOf(e.data[0]) >= 0) onMsg(JSON.parse(e.data[1]), self, e.data[0]); }; setTimeout(function () { onUp(self); }, 0); }
  Local.prototype = { pub: function (t, o) { if (this.bc) this.bc.postMessage([t, JSON.stringify(o)]); }, close: function () { this.up = false; if (this.bc) this.bc.close(); this.bc = null; } };

  function base(code) { var h = 2166136261, s = 'mathwar3d:' + code; for (var r = 0; r < 3; r++) for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i) + r; h = Math.imul(h, 16777619); } return 'mw3d/' + (h >>> 0).toString(36) + code.slice(-2); }
  function all(subs, onMsg, onUp) { var l = MW.BROKERS.map(function (u) { return new Mqtt(u, subs, onMsg, onUp); }); l.push(new Local('', subs, onMsg, onUp)); return l; }

  // ───── 방장 쪽 ─────
  MW.HostNet = function (host, onStat) {
    var b = base(host.code), self = this; this.host = host; this.b = b; this.t = 0; this.it = 0; this.tvs = {}; this.re = {}; this.nm = {}; this.nmT = 0; this.boss = host.tb; this.bossT = Date.now(); this.st = onStat;
    this.L = all([b + '/c'], function (m, br) { self.msg(m, br); }, function () { onStat && onStat(self.ups()); });
  };
  MW.HostNet.prototype = {
    /* 옆 반 큰 화면: 대기실에 이름을 띄울 수 있게 들어온 친구들을 보내 준다. 학생 기기에는 보내지 않는다 */
    ros: function (id) { var h = this.host; return { k: 'r', c: id && id === this.boss ? 1 : 0, ul: h.ultLeft, to: h.toLeft, w: h.tops(), p: [0, 1].map(function (s) { return h.list(s).slice(0, 80).map(function (p) { return [p.n, p.off ? 1 : 0]; }); }) }; },
    /* 별똥별·작전 시간은 맨 먼저 연결된 옆 반 큰 화면 하나만 쓸 수 있다. 학생으로 들어온 기기는 안 된다. 그 화면이 1분 넘게 없으면 다음 화면이 이어받는다 */
    lead: function (id) { var now = Date.now(), T = this.tvs, h = this.host; if (h.cfg.mode !== 'class' || h.P[id]) return; if (this.boss && (T[this.boss] || now - this.bossT < 60000) && !h.P[this.boss]) return; this.boss = h.tb = id; this.bossT = now; },
    order: function (id, m) { var h = this.host, s = m.s === 0 || m.s === 1 ? m.s : -1; if (s < 0 || !this.tvs[id] || id !== this.boss || h.cfg.mode !== 'class' || h.P[id]) return; if (m.a === 'u') h.ultimate(s); else if (m.a === 't') h.timeout(s); },
    screens: function () { return Object.keys(this.tvs).length; },
    ups: function () { return this.L.filter(function (l) { return l.up && l.url !== 'local'; }).length; },
    msg: function (m, br) {
      var h = this.host, p, b = this.b, id = String(m && m.p || '').slice(0, 16); if (!/^[a-z0-9]{6,16}$/.test(id)) return; br.seen = Date.now(); if (m.k !== 'w' || m.tv) br.use = br.seen; if (m.z !== undefined) { br.zs = br.zs || {}; br.zs[id] = [m.z || this.lag(br, m.b) > 1500 ? 1 : 0, br.seen]; } if (m.k === 'l') { if (h.P[id] && !h.P[id].off) { h.P[id].off = 1; h.on('players'); } return; } if (h.out && h.out[id]) { br.pub(b + '/p/' + id, { k: 'out' }); return; }
      if (m.k === 'w') { br.pub(b + '/p/' + id, h.info()); if (m.tv) { var nw = !this.tvs[id]; this.tvs[id] = { t: Date.now(), br: br }; this.lead(id); if (id === this.boss) this.bossT = Date.now(); br.pub(b + '/p/' + id, this.ros(id)); if (nw && this.st) this.st(this.ups()); } return; }
      if (m.k === 'o') { this.order(id, m); return; }
      if (m.k === 'j') { p = h.join(id, m.n, m.s, m.h); if (p && Array.isArray(m.x) && m.x.length === 3) p.bx = m.x.map(function (v) { return Math.max(0, Math.min(99, v | 0)); }); br.pub(b + '/p/' + id, p ? h.info() : { k: 'full' }); }
      p = h.P[id]; if (!p) { if (m.k !== 'j') br.pub(b + '/p/' + id, { k: 'who' }); return; } p.seen = Date.now(); if (p.off) { p.off = 0; h.on('players'); }
      if (m.k === 'e' && Array.isArray(m.e)) m.e.slice(0, 30).forEach(function (e) { h.event(p, e); });
      this.reply(id, br, m.k === 'j'); if (m.q || m.k === 'j' && h.status !== 'lobby') this.one(id, br);
    },
    /* 학생이 마지막으로 받은 전장 소식 바로 다음 것을 보낸 지 얼마나 됐나 (ms): 길에서 밀려 있는 시간 */
    lag: function (br, n) { var B = br.bt, now = Date.now(); if (!n || !B) return 0; for (var i = 0; i < B.length; i++) if (B[i][0] > n) return Math.max(0, now - B[i][1]); return 0; },
    /* 학생에게 보내는 답은 1초에 네 번까지만. 중계소가 밀리면 1초에 한 번까지. 그 사이에 온 것은 모아서 한 번에 답한다 (느린 중계소가 더 밀리지 않게) */
    reply: function (id, br, now1) { var r = this.re[id] = this.re[id] || { t: 0 }, now = Date.now(); r.br = br; if (now1 || now - r.t >= 250 * Math.min(4, br.dv || 1) || now < r.t) { r.t = now; r.w = 0; var p = this.host.P[id]; if (p) br.pub(this.b + '/p/' + id, this.host.me(p)); } else r.w = 1; },
    /* 한 학생에게만 지금 전장을 보낸다: 막 들어왔거나, 모두에게 보내는 소식을 못 받고 있다고 할 때. 한 학생에게 1.2초에 한 번, 모두 합쳐 1초에 12번까지 */
    one: function (id, br) { var r = this.re[id] = this.re[id] || { t: 0 }; r.oq = br; this.ones(); },
    /* 한꺼번에 많이 물어보면 버리지 않고 줄을 세워, 가장 오래 못 받은 학생부터 보낸다 */
    ones: function () {
      var R = this.re, now = Date.now(), self = this, O = this.on1 = (this.on1 || []).filter(function (t) { return now - t < 1000 && t <= now; }), W = Object.keys(R).filter(function (k) { var r = R[k]; return r.oq && !(now - (r.o || 0) < 1200 && now >= r.o); }); if (!W.length) return;
      W.sort(function (a, b) { return (R[a].o || 0) - (R[b].o || 0); }).forEach(function (k) { var r = R[k], br = r.oq; if (O.length >= Math.max(2, 12 / (br.dv || 1))) return; r.oq = null; r.o = now; O.push(now); var s = self.host.snap(); s.o = 1; s.v = br.dv || 1; br.pub(self.b + '/p/' + k, s); });
    },
    replies: function () { this.ones(); var R = this.re, now = Date.now(), self = this; Object.keys(R).forEach(function (k) { if (R[k].w && now - R[k].t >= 250 * Math.min(4, R[k].br.dv || 1)) self.reply(k, R[k].br); }); },
    /* 병사 이름은 새로 나온 2초 동안과 3초에 한 번만 보낸다. 나머지는 0으로 비우고 받는 쪽이 기억한 이름을 쓴다 */
    slim: function (s) {
      var N = this.nm, M = {}, now = Date.now(), all = now - this.nmT >= 3000 || now < this.nmT || s.s !== this.nmS; if (all) this.nmT = now; this.nmS = s.s;
      s.u = s.u.map(function (a) { if (!a[9]) return a; var o = N[a[0]]; if (!o || o[0] !== a[9]) o = [a[9], now]; M[a[0]] = o; if (all || now - o[1] < 2000) return a; a = a.slice(); a[9] = 0; return a; }); this.nm = M; s.b = this.no = (this.no || 0) + 1; return s;
    },
    /* 중계소가 밀리면 전장 소식을 줄여서 답이 먼저 지나가게 한다: 넷 중 하나 넘게 '밀린다'고 하거나 5초 넘게 조용하면(소식이 아예 못 올라올 만큼 밀린 것) 2.5초마다 절반으로(4초에 한 번까지. 셋 중 둘이 그러면 바로 1초에 한 번). 1초에 한 번까지 줄인 뒤에는 14초씩 효과를 보고(쌓인 소식이 다 빠지는 데 그만큼 걸린다) 더 줄인다, 20초 동안 괜찮으면 다시 두 배로. 늘리자마자 또 밀리면 다음에는 더 오래 기다린다 */
    jam: function (l) { var now = Date.now(), a = 0, b = 0, Z = l.zs || {}; Object.keys(Z).forEach(function (k) { if (now - Z[k][1] > 9000) { delete Z[k]; return; } a++; if (Z[k][0]) b++; }); /* 잘 받는다는 학생이 셋 중 하나를 넘으면, 조용한 학생은 붐벼서가 아니라 저마다 끊긴 것이다 */ var R = this.re, P = this.host.P, g = Object.keys(Z).filter(function (k) { return !Z[k][0] && now - Z[k][1] < 5000; }).length; if (g <= Object.keys(R).filter(function (k) { return R[k].br === l; }).length / 3) Object.keys(R).forEach(function (k) { if (R[k].br !== l || Z[k] && now - Z[k][1] < 5000 || !P[k] || now - P[k].seen > 40000) return; if (!Z[k]) a++; if (!Z[k] || !Z[k][0]) b++; }); l.dv = l.dv || 1; l.zw = l.zw || 20000; if (b > a / 4) { l.zok = now; if (now - (l.zt || 0) > (l.dv < 4 ? 2500 : 14000)) { l.zw = l.zd && now - l.zd < 30000 ? Math.min(120000, l.zw * 2) : l.zw; l.zd = 0; l.zt = now; l.dv = Math.min(16, b > a * .66 && a > 3 ? Math.max(4, l.dv * 2) : l.dv * 2); } } else if (l.dv > 1 && now - Math.max(l.zok || 0, l.zt || 0) > l.zw) { l.zt = l.zd = now; l.dv /= 2; } return l.dv; },
    /* 13초 넘게 소식이 없으면 끊긴 학생으로 표시한다. 선생님 컴퓨터가 잠들었다 깨면 다시 센다 */
    check: function () {
      var h = this.host, now = Date.now(), slept = this.ck && now - this.ck > 5000, ch = 0; if (this.ck && now - this.ck < 1000) return; this.ck = now;
      h.list().forEach(function (p) { if (slept) { p.seen = now; return; } if (!p.off && now - p.seen > 13000) { p.off = 1; ch = 1; } }); if (ch) h.on('players');
      var T = this.tvs, gone = 0; Object.keys(T).forEach(function (k) { if (slept) T[k].t = now; else if (now - T[k].t > 13000) { delete T[k]; gone = 1; } }); if (gone && this.st) this.st(this.ups());
    },
    tick: function (dt) { this.check(); this.replies(); this.t -= dt; this.it -= dt; if (this.t > 0) return; var h = this.host, live = h.status === 'play' || h.status === 'count' || h.status === 'raid'; this.t = live ? .25 : 1; var now = Date.now(), s = null, b = this.b, i = this.it <= 0, T = this.tvs, j; if (this.screens() && (j = JSON.stringify([this.boss, this.ros()])) !== this.rj) { var self = this; this.rj = j; Object.keys(T).forEach(function (k) { T[k].br.pub(b + '/p/' + k, self.ros(k)); }); } if (i) this.it = 5; var N = this, tk = this.tk = (this.tk || 0) + 1, nw = h.status !== this.stt; this.stt = h.status; /* 줄여 보낼 때는 스킬 소식을 그만큼 오래 실어서 놓치지 않게 한다 (받는 쪽은 한 번만 그린다) */ h.fw = 2.5 + this.L.reduce(function (a, l) { return Math.max(a, l.dv > 4 ? l.dv / 4 : 0); }, 0); if (i) this.ik = (this.ik || 0) + 1; this.L.forEach(function (l) { if (!l.up || !(now - l.use < 20000 || now - l.seen < 6000)) { l.dv = 1; l.zw = 0; return; } var d = N.jam(l), f = i && N.ik % Math.min(4, d) === 0; /* 때가 바뀐 것(시작·끝)은 밀려도 바로 알린다 */ if (nw || !(tk % (live ? d : Math.min(4, d)))) { s = s || N.slim(h.snap()); s.v = d; /* 번호는 모든 중계소가 함께 쓰고(다른 곳이 더 잘 받는지 학생이 안다), 보낸 때는 중계소마다 따로 적는다 */ l.bt = (l.bt || []).concat([[s.b, now]]).slice(-80); l.pub(b + '/h', s); } if (f) l.pub(b + '/h', h.info()); }); },
    send: function (o) { var b = this.b; this.L.forEach(function (l) { if (l.up && l.seen) l.pub(b + '/h', o); }); },
    close: function () { this.send({ k: 'bye' }); this.L.forEach(function (l) { l.close(); }); }
  };

  // ───── 학생·두 번째 화면 쪽 ─────
  MW.pid = function (code) { var k = 'mw3-pid-' + code, v; try { v = sessionStorage.getItem(k) || localStorage.getItem(k); } catch (e) {} if (!v) { v = ''; while (v.length < 12) v += 'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 32)]; try { sessionStorage.setItem(k, v); localStorage.setItem(k, v); } catch (e) {} } return v; };
  MW.ClientNet = function (code, cb, tv) {
    this.code = code; this.tv = tv ? 1 : undefined; this.b = base(code); this.cb = cb; this.id = MW.pid(tv ? 'tv' + code : code); this.pend = []; this.seq = 0; this.me = null; this.name = null; this.last = 0; this.dead = false; this.bad = {}; this.rtt = 400; this.connect(); var self = this;
    this.iv = setInterval(function () { self.beat(); }, 300);
  };
  MW.ClientNet.prototype = {
    connect: function () { var self = this, id = this.id, b = this.b; if (this.L) this.L.forEach(function (l) { l.close(); }); this.stop(); this.ch = null; this.t0 = Date.now(); this.L = all([b + '/h', b + '/p/' + id], function (m, br) { self.msg(m, br); }, function (br) { if (br.up && !self.ch) br.pub(b + '/c', { k: 'w', p: id, tv: self.tv }); }); },
    /* 이 중계소를 쓰기로 한다 */
    take: function (br) { var now = Date.now(); this.ch = br; this.L.forEach(function (l) { if (l !== br) l.close(); }); this.L = [br]; this.stop(); this.chT = this.mT = this.bT = now; this.win = []; this.bN = 0; this.dv = 1; this.rto = 0; this.sick = 0; this.next = now + 6000 + Math.random() * 6000; if (this.name) this.join(this.name, this.side); },
    msg: function (m, br) {
      if (this.dead || !m) return; var now = Date.now(), pr = this.pr; if (!this.ch) { if (m.k !== 'i' && m.k !== 's') return; this.take(br); } if (br !== this.ch) { if (pr) this.trial(m, br); return; } if (now - this.last > 3000) { this.sT = 0; if (this.pT) this.pT = now; } /* 끊겼다 돌아온 시간은 '답이 늦음'으로 치지 않는다 */ this.last = this.got = now;
      if (m.k === 's') { this.fill(m); this.snT = now; this.askN = 0; this.dv = m.v || 1; if (!m.o) { this.bT = now; this.bN = m.b; } if (m.b) { this.win.push([now, m.b]); while (this.win.length && now - this.win[0][0] > 6000) this.win.shift(); } }
      if (m.k === 'm') { this.mT = now; if (now - Math.max(this.fT || 0, this.askT || 0) < 700) this.okT = now; var q = m.q, s0 = this.sT; this.pend = this.pend.filter(function (e) { return e[0] > q; }); if (this.pend.length && this.pend[0][0] !== q + 1) this.pend.forEach(function (e, i) { e[0] = q + 1 + i; }); if (s0 && q >= this.sQ) { this.rtt = this.rtt * .7 + Math.min(8000, now - s0) * .3; this.sT = 0; this.rto = 0; } if (!this.pend.length) this.pT = 0; else if (q > (this.q0 || 0)) this.pT = now; this.q0 = q; m.at = now; this.seq = this.pend.length ? this.pend[this.pend.length - 1][0] : q; this.me = m; }
      if (m.k === 'who' && this.name) { this.mT = now; this.seq = 0; this.join(this.name, this.side); return; } this.cb(m);
    },
    /* 이름이 비어 온 병사(0)는 기억해 둔 이름을 채운다 */
    fill: function (m) { var N = m.s === this.nmS && this.nm || {}, M = {}; this.nmS = m.s; (m.u || []).forEach(function (a) { if (a[9] === 0) a[9] = N[a[0]] || ''; if (a[9]) M[a[0]] = a[9]; }); this.nm = M; },
    join: function (n, s) { this.name = n; this.side = s; this.jT = Date.now(); if (this.ch) this.ch.pub(this.b + '/c', { k: 'j', p: this.id, n: n, s: s, h: this.hero, x: this.why, z: this.late(), b: this.mark() }); },
    ev: function (a) { this.pend.push([++this.seq].concat(a)); if (!this.pT) this.pT = Date.now(); /* 밀릴 때는 앞서 보낸 답의 확인을 기다렸다가 모아서 한 번에 보낸다. 시간이 정해진 방패 답(d)은 바로 보낸다 */ if (a[0] !== 'd' && this.pend.length > 1 && (this.rtt > 1000 || Date.now() - this.pT > 1000) && Date.now() - this.fT < (this.rto || 700)) return; this.flush(); },
    /* 옆 반 큰 화면의 별똥별(u)·작전 시간(t) */
    order: function (a, s) { if (this.ch) this.ch.pub(this.b + '/c', { k: 'o', p: this.id, a: a, s: s }); },
    flush: function () { if (this.ch && this.pend.length) { var now = Date.now(), l = this.pend.slice(0, 20); this.fT = now; if (!this.sT) { this.sT = now; this.sQ = l[l.length - 1][0]; } this.ch.pub(this.b + '/c', { k: 'e', p: this.id, e: l, z: this.late(), b: this.mark() }); } },
    /* 지금 중계소가 괜찮은지. 0 좋음, 1 밀림(소식이 반 넘게 빠지거나 답이 늦음), 2 멈춤(답이나 소식이 아예 안 옴), 0.5 선생님 화면이 일부러 줄여 보내서 적게 옴(옮길 곳은 찾아보되 '밀려요'라고 하지 않는다), 3 답장은 오는데 전장 소식만 안 옴(붐비는 것이 아니다) */
    ill: function (now) {
      var W = this.win, n = W.length, wait = this.name && this.pT ? now - this.pT : 0; if (!this.ch.up && now - this.last > 1000 || now - this.last > Math.max(3000, (this.dv || 1) * 500) || wait > 4500 || this.name && now - this.mT > (this.me ? 10000 : 4000)) return 2; if ((this.me && this.name || this.tv) && now - this.bT > Math.max(6000, (this.dv || 1) * 700)) return 3;   /* 답장은 오는데 전장 소식만 안 온다 */
      if (wait > 2500 || this.rtt > 2500) return 1; if (n > 1) { var r = W[n - 1][1] - W[0][1]; if (r >= 10 && (n - 1) / r < .5) return this.dv > 1 ? .5 : 1; } return 0;
    },
    /* 선생님 화면에 알리는 '밀려요': 옮길 만큼 나쁘지 않아도 답이 1.2초 넘게 걸리면 알린다 */
    late: function () { return this.sick >= 1 && this.sick < 3 || this.rtt > 1200 || this.pT && Date.now() - this.pT > 1200 ? 1 : 0; },
    /* 마지막으로 받은 전장 번호. 조금 전에 답장이 바로 왔으면 길은 빠른 것이니 보내지 않는다 */
    mark: function () { return this.sick !== 3 && !(Date.now() - this.okT < 4000) ? this.bN : 0; },
    /* 다른 중계소를 알아본다. 지금 것은 새것이 나을 때까지 그대로 쓴다. 모두 한꺼번에 옮겨 가지 않게 때를 조금씩 다르게 한다 */
    seek: function (now) {
      var self = this, id = this.id, b = this.b, tv = this.tv, cur = this.ch.url, l = MW.BROKERS.filter(function (u) { return u !== cur && !(now - self.bad[u] < 45000); }); if (!l.length) l = MW.BROKERS.filter(function (u) { return u !== cur; }); if (!l.length) return;
      this.pr = { t: now, n0: this.win.length ? this.win[this.win.length - 1][1] : 0, L: l.map(function (u) { return new Mqtt(u, [b + '/h', b + '/p/' + id], function (m, br) { self.msg(m, br); }, function (br) { if (br.up && self.pr) { br.askT = Date.now(); br.pub(b + '/c', { k: 'w', p: id, tv: tv }); } }); }) };
    },
    trial: function (m, br) {
      if (this.pr.L.indexOf(br) < 0) return; var now = Date.now(); if (m.k === 'i' && br.askT) { br.ans = br.ans || now - br.askT; } if (m.k === 's' && m.b) { br.b0 = br.b0 || [now, m.b, 0]; br.b1 = m.b; br.b0[2]++; }
      if (!br.ans || br.ans > 2500) return; var ill = this.ill(now); if (ill < 2) { /* 밀리기만 하는 때에는 2초쯤 견주어 보고 나을 때만 옮긴다 */ if (!br.b0 || now - br.b0[0] < 1800) return; var t0 = br.b0[0], mine = this.win.filter(function (w) { return w[0] >= t0; }).length; if (this.rtt < 2500 && br.b0[2] < mine * 1.4 + 1) return; }
      this.bad[this.ch.url] = now; this.pr.L = this.pr.L.filter(function (l) { return l !== br; }); this.rtt = Math.min(2000, br.ans); this.sT = 0; if (this.pT) this.pT = now; this.last = this.got = now; var old = this.ch; this.L = [old]; this.take(br); this.flush(); if (!this.pend.length && !this.name) this.ch.pub(this.b + '/c', { k: 'w', p: this.id, tv: this.tv }); this.moved = (this.moved || 0) + 1;
    },
    /* 전장 소식이 끊긴 지 얼마나 됐나 (ms). 한 번도 못 받았으면 들어온 때부터 */
    stale: function () { return this.me ? Date.now() - Math.max(this.snT || 0, this.jT || 0) : 0; },
    ask: function () { this.askT = Date.now(); this.askN = (this.askN || 0) + 1; if (this.ch) this.ch.pub(this.b + '/c', { k: 'b', p: this.id, q: 1, z: this.late(), b: this.mark() }); },
    /* '다시 확인' 단추: 바로 물어보고, 2초 안에 답이 없으면 처음부터 다시 연결한다 */
    again: function () { var self = this, t = Date.now(); this.ask(); setTimeout(function () { if (!self.dead && !(self.snT >= t)) self.connect(); }, 2000); },
    stop: function () { if (this.pr) { this.pr.L.forEach(function (l) { l.close(); }); this.pr = null; } },
    beat: function () {
      var now = Date.now(), c = this.b + '/c', b, id = this.id, tv = this.tv; this.n = (this.n || 0) + 1;
      if (this.ch) {
        if (now - this.last > 9000 && (!this.pr || now - this.pr.t > 6000)) { this.cb({ k: 'lost' }); this.connect(); return; }
        /* 답이 없으면 다시 보낸다. 늦는 만큼 기다렸다 보내고, 보낼 때마다 더 기다린다 (최대 4초) */
        if (this.pend.length) { if (!this.rto) this.rto = Math.max(700, Math.min(3000, this.rtt * 2.2)); if (now - this.fT >= this.rto) { this.rto = Math.min(this.dv > 4 ? 7000 : 4000, this.rto * 1.7); this.flush(); } }
        else if (this.n % 14 === 0) this.ch.pub(c, { k: this.name ? 'b' : 'w', p: id, tv: tv, z: this.late(), b: this.mark() });
        if (this.name && this.stale() > Math.max(2500, (this.dv || 1) * 400) && now - (this.askT || 0) > Math.min(6000, 1500 * Math.pow(1.6, this.askN || 0))) this.ask();
        if (this.name && !this.me && now - this.jT > 2000) this.join(this.name, this.side);
        if (this.ch.url === 'local') return; var ill = this.ill(now); this.sick = ill; if (this.pr) { if (now - this.pr.t > 12000 || !ill) { this.stop(); this.next = now + 5000 + Math.random() * 5000; } return; }
        if (!ill) { this.go = 0; return; } if (!this.go || ill > 1 && this.go > now + 1200) this.go = now + Math.random() * (ill > 1 ? 1200 : 5000); if (now >= this.go && (now >= this.next || ill > 1 && now >= this.chT + 4000)) { this.go = 0; this.seek(now); }
      } else { if (this.n % 6 === 1) this.L.forEach(function (l) { l.up && l.pub(c, { k: 'w', p: id, tv: tv }); }); if (now - this.t0 > 12000) { this.cb({ k: 'none', up: this.L.some(function (l) { return l.up && l.url !== 'local'; }) }); if (now - this.t0 > 30000) this.connect(); } }
    },
    /* 선생님 화면에서 마지막으로 소식이 온 뒤 지난 시간(ms), 그리고 내 인터넷이 살아 있는지 */
    quiet: function () { return this.got ? Date.now() - this.got : 0; },
    /* 끊긴 것으로 볼까: 5초 넘게 조용할 때. 붐벼서 소식을 줄여 보내는 동안에는 8초까지 기다린다 */
    cut: function () { return this.quiet() > (this.dv > 4 ? 8000 : 5000); },
    up: function () { return this.ch ? this.ch.up : this.L.some(function (l) { return l.up && l.url !== 'local'; }); },
    close: function () { if (this.ch && this.name) this.ch.pub(this.b + '/c', { k: 'l', p: this.id }); this.dead = true; clearInterval(this.iv); this.stop(); this.L.forEach(function (l) { l.close(); }); }
  };
})(window.MW);
