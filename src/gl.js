/* 가벼운 WebGL2 입체 화면: 캐릭터(뼈대 7개) + 그림판(지도·탑·효과) */
var MWGL = (function () {
  'use strict';
  var VS = '#version 300 es\nprecision highp float;layout(location=0)in vec3 p;layout(location=1)in float g;layout(location=2)in vec3 n;layout(location=3)in float ao;layout(location=4)in vec4 c;layout(location=5)in vec2 uv;layout(location=6)in uvec4 b;' +
    'uniform mat4 uVP;uniform vec4 uM[3];uniform vec4 uB[21];uniform vec3 uO;out vec3 vN,vC;out vec2 vU;out float vG,vA;flat out int vM;flat out float vS;' +
    'void main(){vec4 q=vec4(p/8192.,1.);vec3 nn=normalize(n);int i=int(b.x)*3,j=int(b.y)*3;float w=float(b.z)/255.;' +
    'vec4 r0=mix(uB[j],uB[i],w),r1=mix(uB[j+1],uB[i+1],w),r2=mix(uB[j+2],uB[i+2],w);vec4 l=vec4(dot(r0,q),dot(r1,q),dot(r2,q),1.);vec3 m=vec3(dot(r0.xyz,nn),dot(r1.xyz,nn),dot(r2.xyz,nn));' +
    'vec3 W=vec3(dot(uM[0],l),dot(uM[1],l),dot(uM[2],l));vN=vec3(dot(uM[0].xyz,m),dot(uM[1].xyz,m),dot(uM[2].xyz,m));vN=normalize(vN);' +
    'gl_Position=uVP*vec4(W,1.);if(uO.z>0.){vec2 d=(uVP*vec4(vN,0.)).xy;d=normalize(d*vec2(uO.y,1.)+1e-5)*uO.z/vec2(uO.y,1.);gl_Position.xy+=d*gl_Position.w;gl_Position.z+=.0002*gl_Position.w;}' +
    'vC=c.rgb;vU=uv;vG=g;vA=ao;int k=int(c.a*255.+.5);vM=k/32;vS=float(k%32)/31.;}';
  var FS = '#version 300 es\nprecision highp float;in vec3 vN,vC;in vec2 vU;in float vG,vA;flat in int vM;flat in float vS;uniform sampler2D uT;uniform vec3 uV,uO;uniform vec4 uF,uL,uN;uniform float uGl;out vec4 o;' +
    'void main(){if(uO.z>0.){o=uL;return;}vec3 N=normalize(vN);vec3 s=vC;float e=0.;float gl=vS;vec4 t=texture(uT,vU);t*=smoothstep(.02,.14,vG);s=s*(1.-t.a)+t.rgb;float lu=dot(s,vec3(.35,.5,.15));s=mix(s,mix(uN.rgb*lu*(.8+lu*1.45),vec3(1.),smoothstep(.72,1.05,lu)*.55),uN.a);e=t.a*uGl;' +
    'vec3 b=pow(s,vec3(2.2));vec3 L=normalize(vec3(-.42,.78,.6));float nl=dot(N,L),nv=max(dot(N,uV),0.);float ao=mix(.42,1.,vA);' +
    'float d=smoothstep(-.35,1.,nl);vec3 sky=mix(vec3(.52,.44,.5),vec3(.72,.8,.95),N.y*.5+.5);vec3 col=b*(sky*.5*ao+vec3(.74,.68,.6)*d*mix(.6,1.,vA));' +
    'vec3 R=reflect(-uV,N);float rl=max(dot(R,L),0.);float sp=pow(rl,mix(8.,90.,gl))*mix(.05,.85,gl*gl);float win=smoothstep(.93,.965,rl)*gl*gl*.55;float fr=pow(1.-nv,3.);' +
    'if(vM==1){float y=R.y*.5+.5;vec3 env=mix(vec3(.22,.12,.05),vec3(1.25,1.1,.85),smoothstep(.25,.95,y))+vec3(.9)*smoothstep(.9,.97,rl);col=b*env*ao*1.25+b*d*.35;}' +
    'else if(vM==2){col+=b*vec3(1.1,.75,.4)*(fr*.9+.22)*ao;col+=(sp*.8+win*1.2)*vec3(1.,.97,.9);}' +
    'else if(vM==3){col=b*1.35+vec3(.25,.12,.02)*(1.-nv);}else if(vM==4){col*=.98;col+=b*fr*.3;}else if(vM==5){float h=dot(N,L)*.5+.5;col=b*mix(vec3(.8,.8,.9),vec3(1.16,1.12,1.04),h*h*(3.-2.*h))+b*fr*.35;}' +
    'else{col+=(sp+win)*vec3(1.);col+=mix(vec3(.55,.65,.85),b,.45)*fr*.45*ao;}' +
    'col=mix(col,pow(t.rgb/max(t.a,.01),vec3(2.2)),e);col=mix(col,uF.rgb,uF.a);col=col/(1.+max(max(col.r,max(col.g,col.b))-1.,0.)*.6);o=vec4(pow(min(col,vec3(1.)),vec3(1./2.2)),1.);}';
  var VS2 = '#version 300 es\nprecision highp float;layout(location=0)in vec3 p;layout(location=1)in vec2 uv;layout(location=2)in vec4 c;uniform mat4 uVP;out vec2 u;out vec4 v;void main(){gl_Position=uVP*vec4(p,1.);u=uv;v=c;}';
  var FS2 = '#version 300 es\nprecision highp float;in vec2 u;in vec4 v;uniform sampler2D uT;uniform float uCut;out vec4 o;void main(){vec4 t=texture(uT,u)*vec4(v.rgb*v.a,v.a);if(t.a<uCut)discard;o=t;}';
  var BX = [-1, 1, 1, -1], BY = [1, 1, -1, -1];
  /* 싸움터(땅·소품·건물) */
  var VS3 = '#version 300 es\nprecision highp float;layout(location=0)in vec3 p;layout(location=2)in vec3 n;layout(location=3)in float ao;layout(location=4)in vec4 c;uniform mat4 uVP;uniform float uSc;uniform vec4 uP;uniform vec2 uQ;out vec3 vN,vC,vW;out float vA;flat out int vM;flat out float vS;void main(){vec3 l=p*uSc*uP.w;l.y*=uQ.y;float a=cos(uQ.x),b=sin(uQ.x);l.xy=vec2(a*l.x-b*l.y,b*l.x+a*l.y);vW=l+uP.xyz;vN=n;vC=c.rgb;vA=ao;int k=int(c.a*255.+.5);vM=k/32;vS=float(k%32)/31.;gl_Position=uVP*vec4(vW,1.);}';
  var FS3 = '#version 300 es\nprecision highp float;in vec3 vN,vC,vW;in float vA;flat in int vM;flat in float vS;uniform sampler2D uT;uniform vec3 uV,uTm,uFog;uniform vec4 uF,uG;out vec4 o;void main(){vec3 c;if(vM==6)c=texture(uT,(vW.xz-uG.xy)*uG.zw).rgb*1.06;else{vec3 b=vC;if(vM==5)b*=uTm;b*=b;vec3 N=normalize(vN),L=normalize(vec3(-.52,.8,.26));float d=clamp(dot(N,L)*.8+.2,0.,1.);float A=mix(.3,1.08,vA);vec3 q=b*(mix(vec3(.4,.36,.42),vec3(.5,.56,.68),N.y*.5+.5)+vec3(.86,.78,.64)*d)*A;vec3 R=reflect(-uV,N);float r=max(dot(R,L),0.);if(vM==1)q=b*mix(vec3(.4,.26,.14),vec3(1.5,1.35,1.05),smoothstep(-.3,.9,R.y))*A+vec3(.7)*smoothstep(.9,.97,r);else if(vM==2)q+=b*.35+vec3(.9)*pow(r,14.)*.6;else if(vM==3)q=b*1.25+.12;else q+=pow(r,mix(10.,50.,vS))*vS*vS*.7;c=sqrt(min(q,vec3(1.3)));}' +
    'c=mix(c,uFog,clamp((-vW.z-22.5)*.075,0.,.75)+clamp((abs(vW.x)-39.5)*.11,0.,.5));c=mix(c,uF.rgb,uF.a);o=vec4(min(c,vec3(1.)),1.);}';
  var VS4 = '#version 300 es\nprecision highp float;layout(location=0)in vec2 p;uniform mat4 uVP;out vec2 w;void main(){w=p;gl_Position=uVP*vec4(p.x,-.66,p.y,1.);}';
  var FS4 = '#version 300 es\nprecision highp float;in vec2 w;uniform float uTime,uSnow;out vec4 o;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}vec2 h2(vec2 p){return vec2(h(p),h(p+7.7));}float vo(vec2 p){vec2 i=floor(p),f=fract(p);float a=8.,b=8.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),q=h2(i+g);q=.5+.38*sin(uTime*.9+6.28*q);float d=length(g+q-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}' +
    'void main(){float c=1.1*sin(w.y*.18+.4),r=2.75+.35*sin(w.y*.35+1.);float d=r-abs(w.x-c);vec2 q=vec2(w.x-c,w.y-uTime*.5);float v=vo(q*vec2(1.2,.85)),v2=vo(q*vec2(.8,.6)+9.);vec3 k=mix(mix(vec3(.16,.66,.78),vec3(.33,.68,.92),uSnow),mix(vec3(.05,.42,.66),vec3(.16,.46,.78),uSnow),smoothstep(.1,1.3,d));k=mix(k,vec3(.75,.96,1.),smoothstep(.09,.02,v)*.55*smoothstep(.5,.1,v2));float e=d+.06*sin(w.y*5.+uTime*1.6)+.05*sin(w.y*11.-uTime*2.1);k=mix(k,vec3(.95,1.,1.),smoothstep(.17,.08,e)*.9);k=mix(k,vec3(.95,1.,1.),smoothstep(.035,.0,abs(e-.3+.05*sin(uTime)))*.5);o=vec4(k,1.);}';
  var ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  function mul(a, b, o, k) { for (var r = 0; r < 3; r++) { var x = a[r * 4], y = a[r * 4 + 1], z = a[r * 4 + 2]; for (var c = 0; c < 4; c++) o[k + r * 4 + c] = x * b[c] + y * b[4 + c] + z * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0); } return o; }
  /* p를 중심으로 (rx,ry,rz) 만큼 돌리고 t만큼 옮기는 3x4 행렬 */
  function pivot(p, rx, ry, rz, tx, ty, tz, sy) {
    var a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz), s = sy || 1;
    var m = [e * c, e * d * b - f * a, e * d * a + f * b, 0, f * c, f * d * b + e * a, f * d * a - e * b, 0, -d, c * b, c * a, 0];
    for (var r = 0; r < 3; r++) { m[r * 4 + 1] *= s; m[r * 4 + 3] = p[r] + [tx || 0, ty || 0, tz || 0][r] - (m[r * 4] * p[0] + m[r * 4 + 1] * p[1] + m[r * 4 + 2] * p[2]); }
    return m;
  }
  /* 카메라는 늘 남쪽 위에서 내려다본다. 어느 각도에서도 등지고 있는 면은 미리 뺀다 */
  var DIR = []; [12, 30, 50, 70, 88].forEach(function (p) { [0, -.5, .5].forEach(function (x) { DIR.push([x, Math.sin(p * Math.PI / 180), Math.cos(p * Math.PI / 180)]); }); });
  function faces2(x, y, z) { for (var i = 0; i < 15; i++) { var d = DIR[i]; if (d[0] * x + d[1] * y + d[2] * z > 0) return true; } return false; }
  function create(canvas, bin, faces, opt) {
    opt = opt || {}; var gl;
    try { gl = canvas.getContext('webgl2', { alpha: !!opt.alpha, antialias: opt.aa !== false, premultipliedAlpha: true, preserveDrawingBuffer: !!opt.keep, powerPreference: 'high-performance' }); } catch (e) { }
    if (!gl || gl.isContextLost()) return null;
    function prog(v, f) { var P = gl.createProgram();[[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(P, s); }); gl.linkProgram(P); return P; }
    function locs(P, names) { var o = {}; names.forEach(function (n) { o[n] = gl.getUniformLocation(P, n); }); return o; }
    var P1, U1, P2, U2, tex, models = {}, qv, qi, qa, white, dead = false, off = false;
    function texture(src, mip) {
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D); return t;
    }
    var MAXQ = 2048, Q = new ArrayBuffer(MAXQ * 4 * 24), QF = new Float32Array(Q), QU = new Uint32Array(Q), nq = 0, qt = null, qcut = 0;
    function init() {
      P1 = prog(VS, FS); U1 = locs(P1, ['uVP', 'uM', 'uB', 'uO', 'uT', 'uV', 'uF', 'uL', 'uGl', 'uN']); P2 = prog(VS2, FS2); U2 = locs(P2, ['uVP', 'uT', 'uCut']);
      tex = texture(faces, true); var dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength), hl = dv.getUint32(0, true), meta = JSON.parse(new TextDecoder().decode(bin.subarray(4, 4 + hl))), base = 4 + hl;
      Object.keys(meta).forEach(function (k) {
        models[k] = meta[k].map(function (m) {
          var va = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, bin.subarray(base + m[0], base + m[0] + m[1] * 24), gl.STATIC_DRAW);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, bin.subarray(base + m[2], base + m[2] + m[3] * 6), gl.STATIC_DRAW);
          [[0, 3, gl.SHORT, false, 0], [1, 1, gl.SHORT, true, 6], [2, 3, gl.BYTE, true, 8], [3, 1, gl.UNSIGNED_BYTE, true, 11], [4, 4, gl.UNSIGNED_BYTE, true, 12], [5, 2, gl.UNSIGNED_SHORT, true, 16]].forEach(function (a) { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], a[2], a[3], 24, a[4]); });
          gl.enableVertexAttribArray(6); gl.vertexAttribIPointer(6, 4, gl.UNSIGNED_BYTE, 24, 20); return { va: va, n: m[3] * 3 };
        });
      });
      qa = gl.createVertexArray(); gl.bindVertexArray(qa); qv = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qv); gl.bufferData(gl.ARRAY_BUFFER, Q.byteLength, gl.DYNAMIC_DRAW); qi = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, qi);
      var ix = new Uint16Array(MAXQ * 6); for (var i = 0; i < MAXQ; i++) ix.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 24, 20); gl.bindVertexArray(null);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    var sees = null, P3, U3, P4, U4, world = {}, worldBin, groundImg, themeName, gtex, wq, cw = 1, chh = 1, junk = [], arena = 0, rimg = null, rtex = null, fl0 = [], fl1 = [];
    function vao(bin, off, nv, io, ni, ib2) {
      var va = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, bin.subarray(off, off + nv * 24), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, (ib2 || bin).subarray(io, io + ni * 2), gl.STATIC_DRAW); junk.push(va, vb, ib);
      [[0, 3, gl.SHORT, false, 0], [2, 3, gl.BYTE, true, 8], [3, 1, gl.UNSIGNED_BYTE, true, 11], [4, 4, gl.UNSIGNED_BYTE, true, 12]].forEach(function (a) { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], a[2], a[3], 24, a[4]); }); return { va: va, n: ni };
    }
    /* 소품은 한 번씩만 저장되어 있다. 배치표대로 심어 한 덩어리로 합친다. */
    function merge(meta, base, list) {
      var SC = 700, nv = 0, ni = 0, parts = [], cur, i; function open() { cur = { l: [], nv: 0, ni: 0 }; parts.push(cur); } open();
      list = list.slice().sort(function (a, b) { return a[1] - b[1]; });   /* 왼쪽부터 묶어 두면 안 보이는 묶음은 그리지 않아도 된다 */
      list.forEach(function (p) { var m = meta['p' + p[0]][0][0]; if (cur.nv + m[1] > 14000) open(); cur.l.push([p, m, cur.nv, cur.ni, meta['p' + p[0]][1]]); cur.nv += m[1]; cur.ni += m[3]; });
      return { s: SC, c: parts.map(function (q) {
        var buf = new ArrayBuffer(q.nv * 24), dv = new DataView(buf), u = new Uint8Array(buf), ix = new Uint16Array(q.ni), nx3 = 0, src = new DataView(worldBin.buffer, worldBin.byteOffset);
        q.l.forEach(function (e) {
          var p = e[0], m = e[1], a = p[4] * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), k = p[5] / e[4] * SC, o = base + m[0], w = e[2] * 24, sh = .45 + .55 * Math.min(1, p[7] * 1.25), tm = p[8] ? (p[8] === 1 ? [.18, .49, .94] : [.94, .25, .24]) : null;
          for (var i = 0; i < m[1]; i++, o += 24, w += 24) {
            var x = src.getInt16(o, true) * k, y = src.getInt16(o + 2, true) * k, z = src.getInt16(o + 4, true) * k, nx = src.getInt8(o + 8), nz = src.getInt8(o + 10); dv.setInt16(w, c * x + s * z + p[1] * SC, true); dv.setInt16(w + 2, y + p[2] * SC, true); dv.setInt16(w + 4, -s * x + c * z + p[3] * SC, true);
            dv.setInt8(w + 8, c * nx + s * nz); dv.setInt8(w + 9, src.getInt8(o + 9)); dv.setInt8(w + 10, -s * nx + c * nz); u[w + 11] = src.getUint8(o + 11) * sh; var mt = src.getUint8(o + 15), t = tm && (mt >> 5) === 5;
            for (var j = 0; j < 3; j++) u[w + 12 + j] = Math.min(255, src.getUint8(o + 12 + j) * p[6] * (t ? tm[j] : 1)); u[w + 15] = t ? mt & 31 : mt; u[w + 22] = 255;
          }
          o = base + m[2]; for (i = 0; i < m[3]; i += 3) {
            var i0 = src.getUint16(o + i * 2, true) + e[2], i1 = src.getUint16(o + i * 2 + 2, true) + e[2], i2 = src.getUint16(o + i * 2 + 4, true) + e[2], x0 = dv.getInt16(i0 * 24, true), y0 = dv.getInt16(i0 * 24 + 2, true), z0 = dv.getInt16(i0 * 24 + 4, true), ax = dv.getInt16(i1 * 24, true) - x0, ay = dv.getInt16(i1 * 24 + 2, true) - y0, az = dv.getInt16(i1 * 24 + 4, true) - z0, bx = dv.getInt16(i2 * 24, true) - x0, by = dv.getInt16(i2 * 24 + 2, true) - y0, bz = dv.getInt16(i2 * 24 + 4, true) - z0;
            if (faces2(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx)) { ix[nx3++] = i0; ix[nx3++] = i1; ix[nx3++] = i2; }
          }
        }); var V0 = vao(u, 0, q.nv, 0, nx3, new Uint8Array(ix.buffer)); V0.x0 = q.l[0][0][1] - 3; V0.x1 = q.l[q.l.length - 1][0][1] + 3; return V0;
      }) };
    }
    var build = null; function gtexOf(im) { var t = texture(im, true), x = gl.getExtension('EXT_texture_filter_anisotropic'); junk.push(t); if (x) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; }
    function initWorld() {
      junk.forEach(function (b) { if (b instanceof WebGLVertexArrayObject) gl.deleteVertexArray(b); else if (b instanceof WebGLTexture) gl.deleteTexture(b); else gl.deleteBuffer(b); }); junk = [];
      if (!P3) { P3 = prog(VS3, FS3); U3 = locs(P3, ['uVP', 'uSc', 'uP', 'uQ', 'uT', 'uV', 'uTm', 'uFog', 'uF', 'uG']); P4 = prog(VS4, FS4); U4 = locs(P4, ['uVP', 'uTime', 'uSnow']); } gtex = gtexOf(groundImg);
      var dv = new DataView(worldBin.buffer, worldBin.byteOffset, worldBin.byteLength), hl = dv.getUint32(0, true), meta = JSON.parse(new TextDecoder().decode(worldBin.subarray(4, 4 + hl))), base = 4 + hl; world = {};
      var place = meta.place; delete meta.place; Object.keys(meta).forEach(function (k) { if (/^p\d/.test(k)) return; world[k] = { s: meta[k][1], c: meta[k][0].map(function (c) { return vao(worldBin, base + c[0], c[1], base + c[2], c[3]); }) }; });
      function flags(l) { return l.filter(function (p) { return p[8]; }).map(function (p) { return [p[8] - 1, p[1], p[2], p[3], p[5]]; }); }
      fl0 = []; fl1 = []; if (place[themeName]) { world.props = merge(meta, base, place[themeName]); fl0 = flags(place[themeName]); } rtex = null;
      /* 보스전 전장은 처음 들어갈 때만 짓는다 */
      build = function () { build = null; var l = place['raid_' + themeName]; if (!l) return; world.rprops = merge(meta, base, l); fl1 = flags(l); gl.bindVertexArray(null); }; if (arena) { build(); if (rimg) rtex = gtexOf(rimg); } R.flags = arena ? fl1 : fl0;
      gl.bindVertexArray(null); if (wq && gl.isVertexArray(wq)) return; wq = gl.createVertexArray(); gl.bindVertexArray(wq); var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-5.4, -33, 5.4, -33, -5.4, 25, 5.4, 25]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    }
    try { init(); } catch (e) { console.warn(e); return null; }
    canvas.addEventListener('webglcontextlost', function (e) { dead = true; if (off) return; e.preventDefault(); if (R.onlost) R.onlost(); });
    canvas.addEventListener('webglcontextrestored', function () { if (off) return; models = {}; init(); junk = []; P3 = wq = null; if (worldBin) initWorld(); dead = false; if (R.onrestore) R.onrestore(); });
    var VP = new Float32Array(16), aspect = 1, V = [0, .7, .7], H = 1;
    var R = {
      gl: gl, texture: texture, dead: function () { return dead || gl.isContextLost(); },
      /* 방금 그린 화면이 한 가지 색뿐인가 (땅도 캐릭터도 안 그려졌다) */
      blank: function () { var p = new Uint8Array(4), a = null, i, w = gl.drawingBufferWidth, h = gl.drawingBufferHeight; for (i = 0; i < 12; i++) { gl.readPixels(Math.floor(w * (.12 + .25 * (i % 4))), Math.floor(h * (.2 + .27 * Math.floor(i / 4))), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); if (!a) a = [p[0], p[1], p[2]]; else if (Math.abs(p[0] - a[0]) + Math.abs(p[1] - a[1]) + Math.abs(p[2] - a[2]) > 6) return false; } return true; },
      /* 다 쓴 화면: 그림 기억을 바로 돌려준다 (아이패드는 기억이 모자라면 3D 화면을 꺼 버린다) */
      close: function () { off = dead = true; var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); canvas.width = canvas.height = 1; },
      /* 싸움터 카메라: 기준점들이 화면 안쪽(여백 뺀 네모)에 꼭 맞게 들어오도록 거리와 위치를 맞춘다 */
      fit: function (w, h, ins, pitchDeg, pts, zoom) {
        var p = pitchDeg * Math.PI / 180, fov = 24 * Math.PI / 180, asp = w / h, d = 50, f = 1 / Math.tan(fov / 2), s = Math.sin(p), c = Math.cos(p), k, i, L = -1 + 2 * ins[3] / w, Rr = 1 - 2 * ins[1] / w, B = -1 + 2 * ins[2] / h, T = 1 - 2 * ins[0] / h, b;
        for (k = 0; k < 24; k++) { b = [9, -9, 9, -9]; for (i = 0; i < pts.length; i++) { var q = pts[i], vz = d - q[1] * s - q[2] * c, x = q[0] * f / asp / vz, y = (q[1] * c - q[2] * s) * f / vz; b[0] = Math.min(b[0], x); b[1] = Math.max(b[1], x); b[2] = Math.min(b[2], y); b[3] = Math.max(b[3], y); } d *= Math.max((b[1] - b[0]) / (Rr - L), (b[3] - b[2]) / (T - B)); }
        d *= zoom || 1; return { p: p, d: d, f: f, ox: (L + Rr) / 2 - (b[0] + b[1]) / 2, oy: (B + T) / 2 - (b[2] + b[3]) / 2 };
      },
      camera: function (C, w, h, shx, shy) {
        sees = C.sees || null; var s = Math.sin(C.p), c = Math.cos(C.p), n = 6, fr = 420, a = C.f / (w / h), f = C.f, A = -(fr + n) / (fr - n), Bz = -2 * fr * n / (fr - n), ox = C.ox + (shx || 0), oy = C.oy + (shy || 0); V = [0, s, c]; aspect = w / h; H = canvas.height; cw = w; chh = h;
        /* 보기행렬: vx=x, vy=y*c-z*s, vz=y*s+z*c-d */
        VP.set([a, 0, 0, 0, -ox * s, f * c - oy * s, A * s, -s, -ox * c, -f * s - oy * c, A * c, -c, ox * C.d, oy * C.d, -A * C.d + Bz, C.d]); if (C.tx || C.tz) for (var i = 0; i < 4; i++) VP[12 + i] -= (C.tx || 0) * VP[i] + (C.tz || 0) * VP[8 + i]; gl.viewport(0, 0, canvas.width, canvas.height);
      },
      clear: function (c) { gl.depthMask(true); gl.clearColor(c[0], c[1], c[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); },
      /* 입체 위치 → 화면 좌표(css px) */
      project: function (x, y, z, o) { var q = VP[3] * x + VP[7] * y + VP[11] * z + VP[15]; o = o || {}; o.x = ((VP[0] * x + VP[4] * y + VP[8] * z + VP[12]) / q * .5 + .5) * cw; o.y = (.5 - (VP[1] * x + VP[5] * y + VP[9] * z + VP[13]) / q * .5) * chh; o.k = VP[5] / q * chh * .5; return o; },
      loadWorld: function (bin2, ground, theme) { worldBin = bin2; groundImg = ground; themeName = theme; initWorld(); },
      /* 보스전 전장으로 바꾸기(땅 그림을 넘긴다)·되돌리기(0) */
      arena: function (im) { arena = im ? 1 : 0; if (im && (im !== rimg || !rtex)) { if (rtex && im !== rimg) gl.deleteTexture(rtex); rimg = im; rtex = gtexOf(im); } if (arena && build) build(); R.flags = arena ? fl1 : fl0; },
      worldStart: function (t, fog) { gl.useProgram(P3); gl.uniformMatrix4fv(U3.uVP, false, VP); gl.uniform1i(U3.uT, 0); gl.activeTexture(gl.TEXTURE0); var rd = arena && rtex; gl.bindTexture(gl.TEXTURE_2D, rd ? rtex : gtex); if (rd) gl.uniform4fv(U3.uG, MWLanes.RAID.W); else gl.uniform4f(U3.uG, -46, -33, 1 / 92, 1 / 58); gl.uniform3f(U3.uV, V[0], V[1], V[2]); gl.uniform3f(U3.uFog, fog[0], fog[1], fog[2]); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.disable(gl.BLEND); },
      /* 건물·소품: x,y,z, 크기, 기울기, 번쩍임, 편 색 */
      prop: function (name, x, y, z, k, tilt, flash, team, sy) { var m = world[name]; if (!m) return; gl.uniform1f(U3.uSc, 1 / m.s); gl.uniform4f(U3.uP, x, y, z, k || 1); gl.uniform2f(U3.uQ, tilt || 0, sy || 1); gl.uniform4f(U3.uF, 1, 1, 1, flash || 0); if (team) gl.uniform3f(U3.uTm, team[0], team[1], team[2]); m.c.forEach(function (c) { if (sees && c.x1 !== undefined && (c.x0 > sees[1] || c.x1 < sees[0])) return; gl.bindVertexArray(c.va); gl.drawElements(gl.TRIANGLES, c.n, gl.UNSIGNED_SHORT, 0); }); },
      water: function (t, snow) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE); gl.useProgram(P4); gl.uniformMatrix4fv(U4.uVP, false, VP); gl.uniform1f(U4.uTime, t); gl.uniform1f(U4.uSnow, snow ? 1 : 0); gl.bindVertexArray(wq); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null); },
      /* 전시장: 캐릭터 하나를 정면 가까이에서 */
      stage: function (vw, vh, cy, p, clear, cx) {
        gl.viewport(0, 0, canvas.width, canvas.height); H = canvas.height; aspect = vw / vh; p = p || .16; var s = Math.sin(p), c = Math.cos(p), sx = 2 / vw, sy = 2 / vh, D = 1 / 20; V = [0, s, c]; cx = cx || 0;
        VP.set([sx, 0, 0, 0, 0, c * sy, -s * D, 0, 0, -s * sy, -c * D, 0, -cx * sx, -cy * c * sy, 0, 1]);
        gl.depthMask(true); gl.clearColor.apply(gl, clear || [0, 0, 0, 0]); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
      },
      unitsStart: function () {
        gl.useProgram(P1); gl.uniformMatrix4fv(U1.uVP, false, VP); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(U1.uT, 0); gl.uniform3f(U1.uV, V[0], V[1], V[2]); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND);
      },
      /* o: {x,z,y,s(크기),yaw,lod,pose(뼈),flash,line:[r,g,b],lw(px)} */
      unit: function (name, o) {
        var m = models[name]; if (!m) return; m = m[Math.min(o.lod || 0, m.length - 1)]; var c = Math.cos(o.yaw || 0), s = Math.sin(o.yaw || 0), k = (o.s || 1) * (SZ[name] || 1), sq = o.sq || 1, kx = k / Math.sqrt(sq), l = o.lean || 0, mx = o.mx || 1, cl = Math.cos(l), sl = Math.sin(l);
        /* 크기 → 뒤로 눕기(lean) → 방향 → 자리 */
        gl.uniform4fv(U1.uM, [c * kx * mx, s * sl * k * sq, s * cl * kx, o.x || 0, 0, cl * k * sq, -sl * kx, o.y || 0, -s * kx * mx, c * sl * k * sq, c * cl * kx, o.z || 0]);
        gl.uniform4fv(U1.uB, o.pose || rest); gl.uniform1f(U1.uGl, 0); var tn = o.tint; gl.uniform4f(U1.uN, tn ? tn[0] : 0, tn ? tn[1] : 0, tn ? tn[2] : 0, tn ? tn[3] : 0);   /* 겉색을 이 색으로 물들인다(보스) */
        var f = o.flash || 0; gl.uniform4f(U1.uF, o.fc ? o.fc[0] : 1, o.fc ? o.fc[1] : 1, o.fc ? o.fc[2] : 1, f); gl.bindVertexArray(m.va);
        gl.uniform3f(U1.uO, 0, aspect, 0); gl.cullFace(mx < 0 ? gl.FRONT : gl.BACK); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
        if (o.line) { gl.uniform3f(U1.uO, 0, aspect, o.lw * 2 / H); gl.uniform4f(U1.uL, o.line[0], o.line[1], o.line[2], 1); gl.cullFace(mx < 0 ? gl.BACK : gl.FRONT); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); }
      },
      unitsEnd: function () { gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.bindVertexArray(null); },
      /* 그림판 묶음 그리기 */
      quads: function (t, o) { o = o || {}; qt = t; nq = 0; qcut = o.cut || 0; gl.useProgram(P2); gl.uniformMatrix4fv(U2.uVP, false, VP); gl.uniform1i(U2.uT, 0); gl.uniform1f(U2.uCut, qcut); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); if (o.test === false) gl.disable(gl.DEPTH_TEST); else gl.enable(gl.DEPTH_TEST); gl.depthMask(!!o.write); gl.blendFunc(gl.ONE, o.add ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); },
      quad4: function (a, uv, rgba) { if (nq >= MAXQ) this.flush(); var k = nq * 24; for (var i = 0; i < 4; i++) { QF[k] = a[i * 3]; QF[k + 1] = a[i * 3 + 1]; QF[k + 2] = a[i * 3 + 2]; QF[k + 3] = (i === 1 || i === 2) ? uv[2] : uv[0]; QF[k + 4] = i > 1 ? uv[3] : uv[1]; QU[k + 5] = rgba; k += 6; } nq++; },
      floor: function (x, y, z, hw, hd, uv, rgba) { this.quad4([x - hw, y, z - hd, x + hw, y, z - hd, x + hw, y, z + hd, x - hw, y, z + hd], uv, rgba); },
      /* 화면을 바라보는 그림: 가운데 (x,y,z), 반너비·반높이(세계 단위), 회전 */
      board: function (x, y, z, hw, hh, uv, rgba, ang) { var c = Math.cos(ang || 0), s = Math.sin(ang || 0), uy = V[2], uz = -V[1], a = [], i; for (i = 0; i < 4; i++) { var px = BX[i] * hw, py = BY[i] * hh, u = px * c - py * s, v = px * s + py * c; a.push(x + u, y + v * uy, z + v * uz); } this.quad4(a, uv, rgba); },
      /* 펄럭이는 깃발: (x,y,z)=깃대에 묶인 위쪽 끝, d=날리는 쪽(1 오른쪽, -1 왼쪽) */
      cloth: function (x, y, z, w, h, d, uv, t) {
        var n = 9, i, X = [], Z = [], Y = [], o = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; for (i = 0; i <= n; i++) { var u = i / n, a = u * 5.6 - t * 5; X.push(x + d * w * u * .97); Z.push(z + Math.sin(a) * .1 * w * u); Y.push(y - .05 * w * u * u + Math.cos(a) * .025 * w * u); }
        for (i = 0; i < n; i++) { var s = .87 + .17 * Math.cos((i + .5) / n * 5.6 - t * 5) * Math.min(1, i / 3), k = Math.min(1, s), a0 = uv[0] + (uv[2] - uv[0]) * i / n, a1 = uv[0] + (uv[2] - uv[0]) * (i + 1) / n; o[0] = X[i]; o[1] = Y[i]; o[2] = Z[i]; o[3] = X[i + 1]; o[4] = Y[i + 1]; o[5] = Z[i + 1]; o[6] = X[i + 1]; o[7] = Y[i + 1] - h; o[8] = Z[i + 1]; o[9] = X[i]; o[10] = Y[i] - h; o[11] = Z[i]; this.quad4(o, [a0, uv[1], a1, uv[3]], rgba(k, k, k, 1)); }
      },
      flush: function () { if (!nq) return; gl.bindVertexArray(qa); gl.bindBuffer(gl.ARRAY_BUFFER, qv); gl.bufferSubData(gl.ARRAY_BUFFER, 0, QF.subarray(0, nq * 24)); gl.drawElements(gl.TRIANGLES, nq * 6, gl.UNSIGNED_SHORT, 0); nq = 0; gl.bindVertexArray(null); },
      done: function () { gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
    };
    return R;
  }
  var rest = new Float32Array(84); for (var i = 0; i < 7; i++) rest.set(ID, i * 12);
  function rgba(r, g, b, a) { return ((a * 255 & 255) << 24 | (b * 255 & 255) << 16 | (g * 255 & 255) << 8 | (r * 255 & 255)) >>> 0; }

  /* ── 움직임 ─────────────────────────────────────────────── */
  var NECK = [0, 1.02, 0], TAILP = [0, .5, -.3], tmp = new Float32Array(12);
  var SZ = { bear: .979, squirrel: .941, cat: .941, dino: .968, slime: .853, robot: .899, penguin: 1.014, bunny: 1.012, kid: 1.037, chick: .961, fairy: .928 };   /* 캐릭터별 크기 맞춤 */
  var HAND = { bear: [3, .6, .6, .1], slime: [3, .62, .55, 0], robot: [2, -.55, .6, 0], kid: [2, -.55, .7, .1] };   /* [팔, 손 위치] */
  var FLIP = { kid: 1, fairy: 1, bunny: 1, robot: 1 };   /* 무기가 잘 보이도록 반대쪽을 보여 주는 캐릭터 */
  var TWO = { cat: 1, penguin: 1, dino: 1, kid: 1, bunny: 1 };   /* 두 손이 함께 움직이는 캐릭터 */
  /* st: {t(초), walk(0~1), atk(0~1 진행, -1=없음), happy, hit} → 뼈 7개 행렬 */
  function pose(name, st, out) {
    out = out || new Float32Array(84); var t = st.t, w = st.walk || 0, ph = t * (st.rate || 9), s = Math.sin(ph) * w, a = st.atk >= 0 ? st.atk : -1, h = st.happy || 0, idle = 1 - w;
    var breath = Math.sin(t * 2.6) * .02 * idle, br = [0, 0, s * .07], bt = [0, Math.abs(Math.cos(ph)) * .07 * w, 0], hd = [Math.sin(t * 2.6 - .6) * .03 * idle, Math.sin(t * .9) * .1 * idle, -s * .1], la = [s * .55, 0, 0], lb = [-s * .55, 0, 0], lg = [-s * .75, 0, 0], lh = [s * .75, 0, 0], tl = [0, Math.sin(t * 3.1) * .22 + s * .2, 0];
    if (a >= 0) {
      var wind = a < .3 ? a / .3 : 1 - Math.min(1, (a - .3) / .16), hitk = a > .3 ? Math.max(0, 1 - Math.abs(a - .5) / .22) : 0;
      if (name === 'kid') { la = [-1.35 * wind + .95 * hitk, 0, 0]; lb = la; br[0] += -.16 * wind + .28 * hitk; }
      else if (name === 'bear') { la = [-.2 * wind, .5 * hitk, 0]; lb = [.1 * wind, 0, 0]; br[1] += .5 * wind - .75 * hitk; br[0] += .15 * hitk; bt[2] += .16 * hitk; }
      else if (name === 'fairy') { la = [-1 * wind + .3 * hitk, 0, 0]; lb = [.25 * wind, 0, 0]; br[0] += -.1 * wind + .14 * hitk; bt[1] += .1 * wind; }
      else if (name === 'slime') { lb = [.7 * wind - 1.25 * hitk, 0, 0]; br[1] += -.45 * wind + .5 * hitk; bt[1] -= .03 * wind; bt[2] += .14 * hitk; }
      else if (name === 'chick') { la = [0, 0, -1.1 * wind]; lb = [0, 0, 1.1 * wind]; br[0] += -.2 * wind + .5 * hitk; bt[1] += .22 * wind + .1 * hitk; bt[2] += .18 * hitk; tl = [.5 * wind, 0, 0]; }
      else if (name === 'robot') { la = [-.9 * hitk, .3 * hitk, 0]; lb = [-.9 * hitk, -.3 * hitk, 0]; bt[2] += .12 * hitk; }
      else if (name === 'squirrel') { lb = [-1.7 * wind + .7 * hitk, 0, 0]; br[1] += -.3 * wind + .4 * hitk; }
      else { la = [-.35 * hitk, 0, 0]; lb = la; br[0] -= .16 * hitk; bt[2] -= .08 * hitk; }   /* 쏘기: 반동 */
    }
    if (name === 'fairy') tl = [0, Math.sin(t * 11) * .16, 0];   /* 날개 파닥파닥 */
    if (h) { var j = Math.abs(Math.sin(t * 6)); bt[1] += j * .22 * h; if (!TWO[name]) { la = [0, 0, -1.3 * h * (.7 + .3 * j)]; lb = [0, 0, 1.3 * h * (.7 + .3 * j)]; } else { la = [-.5 * h * j, 0, 0]; lb = la; } hd[2] = Math.sin(t * 6) * .12 * h; }
    if (TWO[name]) { var m = (la[0] + lb[0]) / 2; if (a < 0 && !h) m = s * .12; la = lb = [m, 0, 0]; }
    if (st.hit) { hd[0] -= .25 * st.hit; br[0] -= .12 * st.hit; }
    var B = pivot([0, .35, 0], br[0], br[1], br[2], bt[0], bt[1] + breath, bt[2]); out.set(B, 0);
    function sub(i, p, r) { mul(B, pivot(p, r[0], r[1], r[2]), out, i * 12); }
    sub(1, NECK, hd); sub(2, [-.36, .88, 0], la); sub(3, [.36, .88, 0], lb); sub(6, TAILP, tl);
    /* 손에 든 무기: 팔을 따라가다가, 공격할 때 크게 그린 무기로 바뀌는 동안 숨는다 */
    var H = HAND[name]; if (H) { var z = a >= 0 ? Math.min(1, Math.max(.0002, .1 - a, a - .9) * 12) : 1, o = H[0] * 12; for (var r = 0; r < 12; r += 4) { var q0 = out[o + r], q1 = out[o + r + 1], q2 = out[o + r + 2]; out[72 + r] = q0 * z; out[73 + r] = q1 * z; out[74 + r] = q2 * z; out[75 + r] = out[o + r + 3] + (1 - z) * (q0 * H[1] + q1 * H[2] + q2 * H[3]); } }
    out.set(pivot([-.2, .4, 0], lg[0], 0, 0, 0, Math.max(0, -Math.cos(ph)) * .08 * w + bt[1] * h, 0), 48); out.set(pivot([.2, .4, 0], lh[0], 0, 0, 0, Math.max(0, Math.cos(ph)) * .08 * w + bt[1] * h, 0), 60);
    return out;
  }
  /* 모형 위의 한 점(총구 등)이 지금 화면 세계의 어디인지: unit()과 같은 셈 */
  function point(name, o, p) {
    var B = o.pose, b = (o.bone || 0) * 12, q = [0, 1, 2].map(function (i) { return B[b + i * 4] * p[0] + B[b + i * 4 + 1] * p[1] + B[b + i * 4 + 2] * p[2] + B[b + i * 4 + 3]; }), c = Math.cos(o.yaw || 0), s = Math.sin(o.yaw || 0), k = (o.s || 1) * (SZ[name] || 1), l = o.lean || 0, mx = o.mx || 1, cl = Math.cos(l), sl = Math.sin(l), sq = o.sq || 1; q[0] /= Math.sqrt(sq); q[1] *= sq; q[2] /= Math.sqrt(sq);
    return [c * k * mx * q[0] + s * sl * k * q[1] + s * cl * k * q[2] + o.x, cl * k * q[1] - sl * k * q[2] + o.y, -s * k * mx * q[0] + c * sl * k * q[1] + c * cl * k * q[2] + o.z];
  }
  return { create: create, pose: pose, point: point, rgba: rgba, FLIP: FLIP };
})();
