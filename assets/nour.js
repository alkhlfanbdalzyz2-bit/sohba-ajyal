/* «النور» — نقاط ضوء تتشكل: مصحف مفتوح، أبراج الكويت، شعار أجيال، كأس. WebGL2 خام بدون مكتبات.
   nour(host, { seq:[['mushaf',3.5],...], n, slot, scroll, ready, intro, drag, once, onStep }) => { stop, go } */
(function(){
var VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 p0; layout(location=1) in vec3 p1; layout(location=2) in vec4 c0; layout(location=3) in vec4 c1; layout(location=4) in vec4 r;
uniform float M,T,I,S,asp,scl,px,ts,L,ps; uniform vec2 off,rA,rB,tch; uniform vec3 wv; out vec4 col; out float vG;
const float P=3.14159265;
vec3 turn(vec3 p,vec2 a){ float c=cos(a.x),s=sin(a.x); p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z); c=cos(a.y);s=sin(a.y); return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z); }
void main(){
  float k=clamp(M*1.55-r.x*.55,0.,1.); k=k*k*(3.-2.*k);
  vec3 a=turn(p0,rA), b=turn(p1,rB), p=mix(a,b,k); float m=sin(k*P);
  // الانتقال: دوامة نور
  float an=m*(1.1+1.5*(r.y-.5)); float c=cos(an),s=sin(an); p.xz=mat2(c,-s,s,c)*p.xz;
  p+=m*(.22+.5*r.w)*vec3(sin(r.z*6.28+p.y*3.),cos(r.w*6.28+p.x*3.)+.35,sin(r.y*6.28+p.y*2.));
  p+=.009*sin(T*1.7+r.xyz*6.2831);
  float dust=step(.955,r.z);
  p=mix(p,vec3(cos(T*.18*(r.x-.5)*2.+r.y*6.28)*(.45+1.4*r.x),(r.w-.5)*2.7,sin(T*.2+r.y*6.28)*(.6+r.x)),dust);
  // البداية: مجرة تتجمع
  float ik=clamp(I*1.7-r.x*.7,0.,1.); ik=1.-pow(1.-ik,3.); float ga=r.y*6.2831+(1.-ik)*5.+r.x*4., gr=.25+4.2*r.x;
  p=mix(vec3(cos(ga)*gr,(r.w-.5)*.5+sin(ga)*gr*.75,sin(ga)*gr*.5-2.*r.z),p,ik);
  // الإصبع يفرّق النور، والضغطة موجة
  vec2 d=p.xy-tch; float f=ts*exp(-dot(d,d)*7.); p.xy+=normalize(d+1e-4)*f*(.22+.3*r.x); p.z+=f*(.2+.7*r.y);
  vec2 e=p.xy-wv.xy; float dl=length(e), q=(1.-wv.z)*exp(-pow((dl-wv.z*2.6)*4.2,2.)); p.xy+=normalize(e+1e-4)*q*.42; p.z+=q*(.3+.8*r.y);
  // النزول: النور ينفجر باتجاهك
  float sx=S*S; p.xy*=1.+sx*(1.5+5.*r.x); p.z+=sx*(1.+4.5*r.y);
  p.xy=p.xy*scl+off; float z=4.-p.z*max(scl,.6);
  gl_Position=vec4(p.x*2.4/asp,p.y*2.4,z*1.004-.08,z);
  vec4 cc=mix(c0,c1,k); float tw=pow(.5+.5*sin(T*(1.2+2.*r.x)+r.y*40.),10.);
  float big=step(.985,r.w)*(1.-dust*.5);
  float br=exp(-pow((p.x*.8+p.y*.5-(mod(T*.55,5.)-2.5)*scl)*3.4/scl,2.));
  float nz=clamp((4.-z)/max(scl,.3),-1.,1.); vec3 g=cc.rgb*(.86+.26*nz+.34*br-m*.22+f*.7+q*.9)+vec3(1.,.9,.7)*(tw*.30+br*.10);
  float al=cc.a*mix(1.,.55,dust)*mix(.0,1.,smoothstep(0.,.18,I))*(1.-smoothstep(.55,1.,S))*smoothstep(.25,1.1,z);
  gl_PointSize=px*(.62+.62*r.y+tw*.5)*mix(1.,8.,big)*(1.+.5*m+dust*.4)*4./max(z,.3); vG=big;
  col=vec4(g,al*mix(1.,.15,big));
  // دورتين: الأجسام بعمق حقيقي، ثم التوهج فوقها
  float soft=max(max(big,dust),step(cc.a,.9)); if(abs(soft-ps)>.5) gl_Position=vec4(9.,9.,9.,1.); }`;
var FS = `#version 300 es
precision highp float; in vec4 col; in float vG; uniform float ad; uniform float ps; out vec4 o;
void main(){ float d=length(gl_PointCoord-.5)*2.; float a=mix(1.-smoothstep(.55,1.,d),pow(max(0.,1.-d),2.2),vG)*col.a; if(a<(ps<.5?.42:.004)) discard; if(ps<.5) a=1.; o=vec4(col.rgb*a,a*ad); }`;
function rnd(n){ var s = n; return function(){ s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
var OR = [.98,.60,.13], OR2 = [.95,.42,.10], BL = [.16,.67,.90], BL2 = [.10,.42,.86], CR = [1,.95,.84], GD = [1,.80,.40];
var CACHE = {};
/* كل شكل يرجع [x,y,z,r,g,b,a] لكل نقطة */
var SHAPES = {
  mushaf: function(N, R){ var D = [], put = function(x, y, z, c, a){ var t = -.62, cy = Math.cos(t), sy = Math.sin(t); D.push(x, cy * y - sy * z - .30, sy * y + cy * z, c[0], c[1], c[2], a); };
    var H = .66, W = 1.04, curve = function(u){ return .30 * Math.sin(Math.pow(u, .62) * 3.14159) * (1 - u * .35) - .02; };
    for (var i = 0; i < N; i++){ var q = R(), side = R() < .5 ? -1 : 1, u, v;
      if (q < .46){ /* سطور الصفحة */ var ln = Math.floor(R() * 11); v = .80 - ln * .16; u = .13 + R() * .74; if (Math.floor(u * 23 + ln * 7.3) % 5 === 0) u += .02; put(side * u * W, v * H, curve(u), R() < .16 ? GD : CR, .95); }
      else if (q < .60){ /* إطار ذهبي */ var e = R(); if (e < .5){ u = .07 + R() * .86; v = (R() < .5 ? -1 : 1) * .92; } else { u = R() < .5 ? .07 : .93; v = R() * 1.84 - .92; } put(side * u * W, v * H, curve(u) + .004, OR, 1); }
      else if (q < .72){ /* سطح الصفحة */ u = R(); v = R() * 2 - 1; put(side * u * W, v * H, curve(u) - .01, BL, .34); }
      else if (q < .84){ /* سماكة الورق والغلاف */ var k = R(); if (R() < .5){ u = 1; v = R() * 2 - 1; } else { u = R(); v = -1; } put(side * u * (W + .02), v * (H + .02), curve(u) - k * .13, k > .72 ? BL2 : CR, k > .72 ? 1 : .6); }
      else { /* نور يصعد من بين الصفحات */ var h = Math.pow(R(), 1.5), sp = (R() - .5) * (.16 + h * 1.5); D.push(sp, -.22 + h * 1.35, (R() - .5) * .25, h > .5 ? OR[0] : GD[0], h > .5 ? OR[1] : GD[1], h > .5 ? OR[2] : GD[2], .75 * (1 - h) + .04); } }
    return D; },
  towers: function(N, R){ var D = [], rev = function(cx, cz, y, r, c, a){ var t = R() * 6.28318; D.push(cx + Math.cos(t) * r, y, cz + Math.sin(t) * r, c[0], c[1], c[2], a); };
    var ball = function(cx, cz, y0, r){ var v = R() * 2 - 1, t = R() * 6.28318, s = Math.sqrt(1 - v * v), b = Math.floor((v + 1) * 7), g = Math.floor(t * 3 + b) % 3; var c = g === 0 ? OR : g === 1 ? BL : BL2; D.push(cx + Math.cos(t) * s * r, y0 + v * r, cz + Math.sin(t) * s * r, c[0], c[1], c[2], 1); };
    for (var i = 0; i < N; i++){ var q = R(), h;
      if (q < .30) ball(-.08, 0, .02, .30); else if (q < .39) ball(-.08, 0, .47, .15); else if (q < .56) ball(.62, -.2, -.32, .215);
      else if (q < .70){ h = R(); rev(-.08, 0, -.95 + h * 1.95, .095 * Math.pow(1 - h, .8) + .004, CR, .95); }
      else if (q < .80){ h = R(); rev(.62, -.2, -.95 + h * 1.42, .075 * Math.pow(1 - h, .8) + .004, CR, .95); }
      else if (q < .87){ h = R(); rev(-.72, .1, -.95 + h * 1.18, .055 * Math.pow(1 - h, .8) + .004, GD, .95); }
      else { /* البحر */ var x = (R() * 2 - 1) * 1.15, z = (R() * 2 - 1) * .55, w = Math.sin(x * 9 + z * 6) * .012; D.push(x, -.96 + w - R() * .02, z, BL[0], BL[1], BL[2], .75 * (1 - Math.abs(x) * .7)); } }
    return D; },
  cup: function(N, R){ var D = [], C = function(k){ return k > .80 ? CR : k > .52 ? GD : k > .26 ? [.96,.62,.14] : [.74,.38,.06]; };
    var prof = function(t){ /* من الأسفل للأعلى: [نصف القطر، الارتفاع] */
      if (t < .10) return [.36, -.98 + t * 1.6]; if (t < .14) return [.36 - (t - .10) * 3.2, -.82]; if (t < .30){ var a = (t - .14) / .16; return [.23 - .15 * Math.pow(a, .6), -.82 + a * .34]; } if (t < .35) return [.08 + .07 * Math.sin((t - .30) / .05 * 3.14159), -.48 + (t - .30) * 2];
      var b = (t - .35) / .65; return [.09 + .49 * Math.pow(b, .46), -.38 + b * 1.20]; };
    for (var i = 0; i < N; i++){ var q = R();
      if (q < .70){ var t = Math.pow(R(), .72), p = prof(t), an = R() * 6.28318, fl = t > .35 && t < .72 ? 1 + .035 * Math.cos(an * 12) : 1; var lit = .30 + .42 * Math.pow(Math.max(0, Math.cos(an - .7)), 6) * 1.5 + .30 * Math.pow(Math.max(0, Math.cos(an - 3.6)), 10) + .16 * Math.cos(an * 12) + (R() - .5) * .22; var c = t < .10 ? (R() < .75 ? BL2 : BL) : C(lit); D.push(Math.cos(an) * p[0] * fl, p[1], Math.sin(an) * p[0] * fl, c[0], c[1], c[2], .95); }
      else if (q < .76){ var a2 = R() * 6.28318, k2 = (R() - .5) * .05; D.push(Math.cos(a2) * (.585 + k2 * .4), .82 + k2, Math.sin(a2) * (.585 + k2 * .4), CR[0], CR[1], CR[2], 1); }
      else if (q < .93){ /* المقابض */ var sd = R() < .5 ? -1 : 1, u = R() * 3.5 - 1.95, tb = R() * 6.28318, rr = .05, X = .56 + Math.cos(u) * .32, Y = .36 + Math.sin(u) * .34; D.push(sd * (X + Math.cos(tb) * rr * Math.cos(u)), Y + Math.cos(tb) * rr * Math.sin(u), Math.sin(tb) * rr, GD[0], GD[1], GD[2], 1); }
      else { /* نور داخل الكأس */ var h = Math.pow(R(), 1.6); D.push((R() - .5) * (.7 + h * .5), .82 + h * .62, (R() - .5) * .6, OR[0], OR[1], OR[2], .7 * (1 - h)); } }
    return D; },
  logo: function(N, R, im){ var G = 240, c = document.createElement('canvas'); c.width = c.height = G; var x = c.getContext('2d', { willReadFrequently:true }); x.drawImage(im, 0, 0, G, G); var d = x.getImageData(0, 0, G, G).data, L = [], D = [];
    for (var i = 0; i < G * G; i++) if (d[i * 4 + 3] > 110) L.push(i);
    /* توزيع متساوي بدل العشوائي عشان الحواف تطلع نظيفة */
    var st = L.length / N, o = R() * st; for (var k = 0; k < N; k++){ var j = L[Math.min(L.length - 1, Math.floor(o + (k * 7919 % N) * st))], u = (j % G + R()) / G * 2 - 1, v = 1 - (Math.floor(j / G) + R()) / G * 2, r = d[j * 4] / 255, g = d[j * 4 + 1] / 255, b = d[j * 4 + 2] / 255, bl = b > r; D.push(u, v, (R() - .5) * .10, bl ? Math.min(1, r * .9 + .04) : Math.min(1, r * 1.02), bl ? Math.min(1, g * 1.12 + .06) : g * .98, bl ? Math.min(1, b * 1.18 + .08) : b * .9, 1); }
    return D; }
};
/* ميلان كل شكل الثابت */
var TILT = { mushaf:[0,.06], towers:[0,.10], cup:[0,.14], logo:[0,0] }, SWAY = { mushaf:.32, towers:.5, cup:0, logo:.34 }, SPIN = { cup:.55 };
function img(u){ return new Promise(function(ok, no){ var i = new Image(); i.onload = function(){ ok(i); }; i.onerror = no; i.src = u; }); }
window.nour = function(host, o){
  var cv = document.createElement('canvas'); cv.className = 'nrc'; cv.setAttribute('aria-hidden', 'true');
  var gl = cv.getContext('webgl2', { alpha:true, antialias:false, powerPreference:'high-performance', premultipliedAlpha:true });
  if (!gl) return Promise.reject(new Error('nogl'));
  var me = { dead:false }, off = [], raf = 0, seq = o.seq, names = []; seq.forEach(function(x){ if (names.indexOf(x[0]) < 0) names.push(x[0]); });
  me.stop = function(){ if (me.dead) return; me.dead = true; cancelAnimationFrame(raf); off.forEach(function(f){ f(); }); var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); cv.remove(); };
  return (names.indexOf('logo') >= 0 ? img('assets/ajyal.webp') : Promise.resolve()).then(function(im){
    if (me.dead) return me; host.insertBefore(cv, host.firstChild);
    var N = o.n || 26000, buf = {};
    var B = function(d){ var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
    names.forEach(function(k, ix){ var key = k + N, C = CACHE[key]; if (!C){ var D = SHAPES[k](N, rnd(77 + ix * 13), im), P = new Float32Array(N * 3), Q = new Uint8Array(N * 4); for (var i = 0; i < N; i++){ P[i*3] = D[i*7]; P[i*3+1] = D[i*7+1]; P[i*3+2] = D[i*7+2]; for (var j = 0; j < 4; j++) Q[i*4+j] = Math.max(0, Math.min(255, D[i*7+3+j] * 255)); } C = CACHE[key] = [P, Q]; } buf[k] = [B(C[0]), B(C[1])]; });
    var R = rnd(4242), rr = new Float32Array(N * 4); for (var i = 0; i < N * 4; i++) rr[i] = R(); var rb = B(rr);
    function sh(t, s){ var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }
    var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link'); gl.useProgram(pr);
    var U = {}; ['M','T','I','S','asp','scl','px','ts','off','rA','rB','tch','wv','ad','ps'].forEach(function(n){ U[n] = gl.getUniformLocation(pr, n); });
    var at = function(l, b, n, t){ gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t || gl.FLOAT, !!t, 0, 0); };
    at(4, rb, 4); var bind = function(a, b){ at(0, buf[a][0], 3); at(1, buf[b][0], 3); at(2, buf[a][1], 4, gl.UNSIGNED_BYTE); at(3, buf[b][1], 4, gl.UNSIGNED_BYTE); };
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0); gl.enable(gl.DEPTH_TEST);
    var N1 = N, slow = 0, seen = 0, W = 0, H = 0, scl = 1, ox = 0, oy = 0, slot = o.slot || host;
    function fit(){ var r = host.getBoundingClientRect(), l = slot.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); if (!r.width || !r.height) return; W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; gl.viewport(0, 0, cv.width, cv.height);
      var w = 2 * 4 / 2.4 / H, side = Math.min(l.width, l.height) * (o.fill || 1); scl = side * w / 2; ox = (l.left + l.width / 2 - r.left - W / 2) * w; oy = -(l.top + l.height / 2 - r.top - H / 2) * w; gl.uniform1f(U.px, Math.max(1.5 * d, side * d * .0125 * Math.sqrt(26000 / N1))); }
    var from = 0, to = 0, M = 1, hold = 0, I = 0, last = 0, t0 = 0, sc = 0, vis = true, mx = 0, my = 0, cx = 0, cy = 0, spin = 0, vs = 0, ts = 0, tt = 0, tc = [9, 9], wv = [9, 9, 1], drag = null, began = false;
    bind(seq[0][0], seq[0][0]);
    var rot = function(k, t){ var T = TILT[k], w = SPIN[k] ? spin : Math.sin(t * .55) * SWAY[k] + cx; return [T[0] + w, T[1] + Math.cos(t * .42) * .07 + cy]; };
    me.go = function(i){ if (i === to && M >= 1) return; from = to; to = i; M = 0; hold = 0; bind(seq[from][0], seq[to][0]); if (o.onStep) o.onStep(seq[to][0]); };
    function frame(now){ if (me.dead) return; if (!cv.isConnected){ me.stop(); return; } raf = requestAnimationFrame(frame); if (!vis || document.hidden){ last = now; return; }
      var raw = now - last, dt = Math.min(.05, raw / 1000 || 0), t = now / 1000; last = now;
      /* جوال ضعيف: نخفف النقاط ونكبّرها بدل ما يعلّق */
      if (began && raw < 400 && N1 > 9000){ seen++; if (raw > 27) slow++; if (seen >= 45){ if (slow > 22){ N1 = Math.floor(N1 * .62); fit(); } seen = slow = 0; } }
      if (o.ready && !began){ if (!o.ready()) return; } if (!began){ began = true; host.classList.add('nr'); if (o.onStep) o.onStep(seq[0][0]); }
      I = Math.min(1, I + dt / (o.intro || 1.6)); if (I >= .8 && o.onIn){ o.onIn(); o.onIn = null; }
      if (M < 1) M = Math.min(1, M + dt / (o.morph || 1.5)); else if (I >= .92 && seq.length > 1 && sc < .02 && !drag){ hold += dt; if (hold > seq[to][1] && !(o.once && to === seq.length - 1)) me.go((to + 1) % seq.length); }
      var g = o.scroll ? o.scroll() : 0; sc += (g - sc) * (1 - Math.exp(-dt * 11)); if (o.scroll && sc > .995 && g >= 1){ gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); return; }
      var e5 = 1 - Math.exp(-dt * 5); cx += (mx - cx) * e5; cy += (my - cy) * e5; if (!drag) vs += ((SPIN.cup) - vs) * (1 - Math.exp(-dt * 1.4)); spin += vs * dt; ts += (tt - ts) * (1 - Math.exp(-dt * (tt ? 12 : 3))); wv[2] = Math.min(1, wv[2] + dt / 1.15);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); var a = rot(seq[from][0], t), b = rot(seq[to][0], t);
      gl.uniform1f(U.M, M); gl.uniform1f(U.T, t % 1000); gl.uniform1f(U.I, I); gl.uniform1f(U.S, sc); gl.uniform1f(U.asp, W / H); gl.uniform1f(U.scl, scl); gl.uniform1f(U.ts, ts); gl.uniform2f(U.off, ox, oy); gl.uniform2f(U.rA, a[0], a[1]); gl.uniform2f(U.rB, b[0], b[1]); gl.uniform2f(U.tch, tc[0], tc[1]); gl.uniform3f(U.wv, wv[0], wv[1], wv[2]);
      gl.depthMask(true); gl.uniform1f(U.ps, 0); gl.uniform1f(U.ad, 1); gl.drawArrays(gl.POINTS, 0, N1); gl.depthMask(false); gl.uniform1f(U.ps, 1); gl.uniform1f(U.ad, .5); gl.drawArrays(gl.POINTS, 0, N1); gl.depthMask(true); }
    function on(el, ev, f, q){ el.addEventListener(ev, f, q); off.push(function(){ el.removeEventListener(ev, f, q); }); }
    var loc = function(e){ var l = slot.getBoundingClientRect(), s = Math.min(l.width, l.height) * (o.fill || 1) / 2; return [(e.clientX - l.left - l.width / 2) / s, -(e.clientY - l.top - l.height / 2) / s]; };
    fit(); var ro = new ResizeObserver(fit); ro.observe(host); off.push(function(){ ro.disconnect(); });
    var io = new IntersectionObserver(function(E){ vis = E[0].isIntersecting; }); io.observe(host); off.push(function(){ io.disconnect(); });
    on(cv, 'webglcontextlost', function(){ if (!me.dead){ me.stop(); if (o.onLost) o.onLost(); } });
    if (o.drag){ on(host, 'pointerdown', function(e){ drag = { x:e.clientX, t:performance.now() }; vs = 0; }); on(window, 'pointermove', function(e){ if (!drag) return; var n = performance.now(), dx = e.clientX - drag.x; spin += dx * .011; vs = dx * .011 / Math.max(.008, (n - drag.t) / 1000); vs = Math.max(-9, Math.min(9, vs)); drag = { x:e.clientX, t:n }; }, { passive:true }); ['pointerup','pointercancel'].forEach(function(k){ on(window, k, function(){ drag = null; }); }); }
    else { on(host, 'pointermove', function(e){ tc = loc(e); tt = 1; if (e.pointerType === 'mouse'){ mx = tc[0] * .22; my = -tc[1] * .14; } }, { passive:true }); on(host, 'pointerdown', function(e){ tc = loc(e); tt = 1; }, { passive:true }); ['pointerup','pointercancel','pointerleave'].forEach(function(k){ on(host, k, function(){ tt = 0; }, { passive:true }); });
      on(host, 'click', function(e){ if (e.target.closest('a,button')) return; var l = loc(e); if (sc < .05) wv = [l[0], l[1], 0]; }); }
    raf = requestAnimationFrame(frame); return me;
  }).catch(function(e){ me.stop(); throw e; });
};
})();
