/* «كوكب الصحبة» — hero: نفق من صور الشباب ينفتح على الشعار الأصلي. globe: كوكب كامل يلف بالإصبع. WebGL2 خام بدون مكتبات.
   kawkab({ mode:'hero'|'globe', host, slot, intro, from, scroll, onUp, onPick, onReady }) => { attach, stop, filter, ... } */
(function(){
var VT = `#version 300 es
precision highp float; layout(location=0) in vec2 q; layout(location=1) in vec4 p; layout(location=2) in vec4 n; layout(location=3) in vec4 r; layout(location=4) in vec2 e;
uniform float asp; out vec3 uv; out vec2 v,hs; out float br;
void main(){ vec3 N=normalize(n.xyz), X=normalize(cross(vec3(0.,1.,0.),N)+vec3(1e-5,0.,0.)), Y=cross(N,X); hs=vec2(p.w*.5*e.x,p.w*.5); v=q*2.*hs;
  vec3 w=p.xyz+X*v.x+Y*v.y; float z=4.-w.z; gl_Position=vec4(w.x*2.4/asp,w.y*2.4,z*1.004-.08,z); if(p.w<.0005) gl_Position=vec4(9.,9.,9.,1.);
  uv=vec3(r.xy+vec2(q.x+.5,.5-q.y)*r.zw,e.y); br=n.w; }`;
var FT = `#version 300 es
precision highp float; precision highp sampler2DArray; in vec3 uv; in vec2 v,hs; in float br; uniform sampler2DArray tx; uniform vec3 fog; uniform float al; out vec4 o;
void main(){ float R=min(hs.x,hs.y)*.16; vec2 d=abs(v)-hs+R; float s=length(max(d,0.))+min(max(d.x,d.y),0.)-R, a=1.-smoothstep(-fwidth(s)*1.2,0.,s); if(a<.02) discard;
  vec3 c=texture(tx,uv).rgb; float g=smoothstep(-R*.55,-R*.1,s); c=mix(c,vec3(1.,.96,.9),g*.35); c=mix(fog,c,clamp(br,0.,1.)); o=vec4(c*max(1.,br),1.)*a*al; }`;
/* الشعار كرة: نقش بارز فوق زجاج كحلي */
var VJ = `#version 300 es
precision highp float; layout(location=0) in vec2 q; uniform float asp,R; uniform vec3 c; out vec2 u; void main(){ u=q*2.*1.9; vec3 w=c+vec3(u*R,0.); float z=4.-w.z; gl_Position=vec4(w.x*2.4/asp,w.y*2.4,z*1.004-.08,z); }`;
var FJ = `#version 300 es
precision highp float; in vec2 u; uniform sampler2D lg; uniform mat3 Q; uniform float T,op,R,glow; uniform vec3 c; uniform vec2 lt; out vec4 o;
float hA(vec2 p,float b){ return texture(lg,vec2(p.x*.5+.5,.5-p.y*.5),b).a; }
vec3 env(vec3 d){ vec3 k=mix(vec3(.012,.045,.15),vec3(.10,.30,.66),smoothstep(-.7,.9,d.y)); float a=smoothstep(.36,.10,length((d.xy-vec2(-.42+lt.x,.62+lt.y))*vec2(.85,1.5)))*step(0.,d.z); float b=smoothstep(.22,.02,abs(d.x-.78-lt.x*.5))*smoothstep(.75,.2,abs(d.y-.05)); float w=smoothstep(.55,.0,length(d.xy-vec2(.1,-.95)));
  return k+vec3(1.,.97,.92)*a*1.5+vec3(.55,.80,1.)*b*.75+vec3(1.,.52,.12)*w*.6; }
void main(){ float r=length(u); vec3 V=vec3(0.,0.,1.);
  float hl=exp(-max(r-1.,0.)*3.6)*.34*glow; vec3 hc=mix(vec3(.10,.42,.86),vec3(1.,.56,.14),smoothstep(-.9,.9,u.y));
  if(r>=1.02){ o=vec4(hc*hl,hl*.25)*op*smoothstep(1.9,1.35,r); gl_FragDepth=.99999; return; }
  float z=sqrt(max(0.,1.-r*r)); vec3 N=vec3(u,z), L=N*Q; float s=L.z<0.?-1.:1.; vec2 p=vec2(L.x*s,L.y)*1.015; float ed=smoothstep(0.,.16,abs(L.z));
  vec4 t=texture(lg,vec2(p.x*.5+.5,.5-p.y*.5)); float m=smoothstep(.30,.70,t.a)*ed; vec3 col=t.rgb/max(t.a,.02);
  float E=.011; vec2 gr=vec2(hA(p+vec2(E,0.),1.6)-hA(p-vec2(E,0.),1.6),hA(p+vec2(0.,E),1.6)-hA(p-vec2(0.,E),1.6)); vec3 bl=vec3(-gr.x*s,-gr.y,0.)*.62*ed; vec3 M=normalize(N+Q*bl);
  float fr=pow(1.-z,3.2);
  vec3 H=normalize(normalize(vec3(-.45+lt.x,.75+lt.y,.8))+V); float df=max(0.,dot(M,normalize(vec3(-.45+lt.x,.8+lt.y,.7))));
  vec3 gls=mix(vec3(.010,.040,.135),vec3(.030,.115,.33),z*.55+.45*df)+env(reflect(-V,N))*(.10+.75*fr)+vec3(1.,.5,.1)*pow(max(0.,-u.y),3.)*.10;
  vec3 mt=col*(.42+.78*df)+col*env(reflect(-V,M))*.62+vec3(1.,.95,.86)*pow(max(0.,dot(M,H)),64.)*.55; mt+=vec3(1.)*fr*.12;
  float sw=exp(-pow((dot(u,vec2(.8,.55))-(mod(T*.38,5.)-2.5))*3.4,2.)); mt+=col*sw*.38;
  vec3 x=mix(gls,mt,m); float a=1.-smoothstep(1.-fwidth(r)*1.6,1.,r); vec3 rim=vec3(.45,.72,1.)*pow(1.-z,6.)*.55; x+=rim;
  o=vec4(mix(hc*hl,x,a),mix(hl*.25,1.,a))*op; float zz=4.-(c.z+z*R); gl_FragDepth=a>.5?((zz*1.004-.08)/zz)*.5+.5:.99999; }`;
var VD = `#version 300 es
precision highp float; layout(location=0) in vec3 p; uniform float asp,T,k; uniform vec2 m; out float a; out vec3 c; void main(){ vec3 w=p; w.x+=m.x*(.1+.2*p.z*.2); w.y=mod(w.y+T*.012*(1.+p.x*.1)+m.y*.1+2.4,4.8)-2.4; float z=4.-w.z; gl_Position=vec4(w.x*2.4/asp*max(asp,.6),w.y*2.4,z*1.004-.08,z); gl_PointSize=k*(5./z); a=.30+.25*sin(p.x*40.+T*.5); c=fract(p.x*17.3)>.5?vec3(1.,.72,.38):vec3(.45,.75,1.); }`;
var FD = `#version 300 es
precision mediump float; in float a; in vec3 c; uniform float op; out vec4 o; void main(){ float d=length(gl_PointCoord-.5)*2.; float k=pow(max(0.,1.-d),2.)*a*op; o=vec4(c*k,k*.3); }`;
/* النفق: الصورة نفسها، وأثرها الضوئي وهي مسرعة */
var VW = `#version 300 es
precision highp float; layout(location=0) in vec2 q; layout(location=1) in vec4 p; layout(location=2) in vec4 n; layout(location=3) in vec4 r;
uniform float asp,L,stk; uniform vec2 vp; out vec2 uv,v,hs; out float br,al,vy,g; out vec2 k;
void main(){ float ca=cos(n.x), sa=sin(n.x); vec3 w; hs=vec2(p.w*.5*n.w,p.w*.5); v=q*2.*hs; k=q+.5; g=fract(n.x*7.31);
  if(stk>.5){ w=p.xyz+vec3(-sa,ca,0.)*q.x*p.w*.85-vec3(0.,0.,1.)*k.y*L; }
  else { vec3 N=normalize(vec3(-ca*.62,-sa*.36,1.)), X=normalize(cross(vec3(0.,1.,0.),N)), Y=cross(N,X); w=p.xyz+X*v.x+Y*v.y; }
  float z=4.-w.z; gl_Position=vec4(w.x*2.4/asp+vp.x*z,w.y*2.4+vp.y*z,0.,z); vy=gl_Position.y/max(z,.05); uv=r.xy+vec2(k.x,1.-k.y)*r.zw; if(stk>.5) uv=r.xy+vec2(k.x*.9+.05,.45)*r.zw; br=n.y; al=n.z; }`;
var FW = `#version 300 es
precision highp float; precision highp sampler2DArray; in vec2 uv,v,hs,k; in float br,al,vy,g; uniform sampler2DArray tx; uniform float stk,dy,dk; out vec4 o;
void main(){ float dim=mix(1.,smoothstep(dy-.34,dy+.04,vy)*.90+.10,dk);
  if(stk>.5){ vec3 c=textureLod(tx,vec3(uv,0.),3.).rgb; float l=dot(c,vec3(.3,.59,.11)); vec3 b=g>.5?vec3(1.,.56,.14):vec3(.16,.56,1.); c=mix(c*c*1.3,b*(.55+l*.9),.66); float x=abs(k.x-.5)*2., e=(exp(-x*x*90.)*1.5+exp(-x*x*9.)*.55*(1.-x))*pow(1.-k.y,1.3)*smoothstep(0.,.04,k.y); o=vec4(min(c*e*al*dim,vec3(.92,.80,.88)),0.); return; }
  float R=min(hs.x,hs.y)*.15; vec2 d=abs(v)-hs+R; float s=length(max(d,0.))+min(max(d.x,d.y),0.)-R, a=1.-smoothstep(-fwidth(s)*1.4,0.,s); if(a<.01) discard;
  vec3 c=texture(tx,vec3(uv,0.)).rgb; c=mix(vec3(.012,.055,.165),c,clamp(br,0.,1.))*max(1.,br); o=vec4(c*dim,1.)*a*al*mix(1.,.55+.45*dim,dk); }`;
/* الشعار الأصلي: نفس الرسمة، وراه نور هادي */
var VL = `#version 300 es
precision highp float; layout(location=0) in vec2 q; uniform float asp,R; uniform vec2 c; out vec2 u; void main(){ u=q*2.*2.6; gl_Position=vec4((c.x*2.4/4.+u.x*R*.6)/asp,c.y*.6+u.y*R*.6,0.,1.); }`;
var FL = `#version 300 es
precision highp float; in vec2 u; uniform sampler2D lg; uniform float T,op,hal,sw; out vec4 o;
void main(){ float r=length(u); float dk=smoothstep(1.62,.95,r)*.93*op; vec3 hc=mix(vec3(.10,.44,.95),vec3(1.,.55,.13),smoothstep(-.8,.9,u.y+.25*sin(T*.5)));
  float h=exp(-r*r*.95)*hal*smoothstep(2.6,1.7,r); vec3 bg=vec3(.010,.045,.15)*dk+hc*h; float ba=dk+h*.25;
  vec2 p=u*1.0; vec4 t=vec4(0.); if(max(abs(p.x),abs(p.y))<1.) t=texture(lg,p*vec2(.5,-.5)+.5,-.6); float s=exp(-pow((dot(p,vec2(.86,.5))-sw)*4.2,2.)); t.rgb+=t.rgb*s*.75+vec3(1.,.96,.88)*t.a*s*.22; t.rgb*=1.10; t*=op; o=vec4(bg*(1.-t.a)+t.rgb,ba*(1.-t.a)+t.a); }`;
function rnd(n){ var s = n; return function(){ s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
function img(u){ return new Promise(function(ok, no){ var i = new Image(); i.decoding = 'async'; i.onload = function(){ ok(i); }; i.onerror = no; i.src = u; }); }
function js(u){ return fetch(u).then(function(r){ if (!r.ok) throw 0; return r.json(); }); }
function cl(v){ return v < 0 ? 0 : v > 1 ? 1 : v; } function sm(a, b, v){ v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); } function eo(v){ return 1 - Math.pow(1 - cl(v), 3); }
/* ماتريكس دوران: يمين/يسار ثم فوق/تحت */
function yp(y, x, z){ var a = Math.cos(y), b = Math.sin(y), c = Math.cos(x), d = Math.sin(x), M = [a,0,b, b*d,c,-a*d, -b*c,d,a*c]; if (z){ var e = Math.cos(z), f = Math.sin(z), N = M.slice(); for (var i = 0; i < 3; i++){ M[i] = e*N[i] - f*N[3+i]; M[3+i] = f*N[i] + e*N[3+i]; } } return M; }
function mul(A, B){ var C = []; for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) C.push(A[r*3]*B[c] + A[r*3+1]*B[3+c] + A[r*3+2]*B[6+c]); return C; }
window.kawkab = function(o){
  var cv = document.createElement('canvas'); cv.className = 'kwc'; cv.setAttribute('aria-hidden', 'true');
  var gl = cv.getContext('webgl2', { alpha:true, antialias:false, powerPreference:'high-performance', premultipliedAlpha:true }); if (!gl) return Promise.reject(new Error('nogl'));
  var globe = o.mode === 'globe', host = o.host, me = { dead:false, cv:cv }, off = [], loc = [], raf = 0;
  me.stop = function(){ if (me.dead) return; me.dead = true; cancelAnimationFrame(raf); off.concat(loc).forEach(function(f){ f(); }); var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); cv.remove(); };
  return Promise.all([img('assets/ajyal.webp'), o.pack ? o.pack.d : js(globe ? 'assets/kw/data.json?v=2' : 'assets/kw/hero.json'), o.pack ? o.pack.c : img(globe ? 'assets/kw/a0.webp' : 'assets/kw/hero.webp')]).then(function(I){
    if (me.dead) return me; var D = I[1], R = rnd(91), TI = [];
    if (o.pack) D.t.forEach(function(t, i){ TI.push({ i:i, al:0, m:t.m, a:t.a, u:t.u, l:0 }); }); else if (globe) D.t.forEach(function(t, i){ var c = i % 256, C = 128 / 2048; TI.push({ i:i, al:t[0], k:t[1], a:t[2] / t[3], u:[(c % 16) * C + 1 / 2048, Math.floor(c / 16) * C + 1 / 2048, t[2] / 2048, t[3] / 2048], l:Math.floor(i / 256) }); });
    else D.t.forEach(function(t, i){ TI.push({ i:i, a:t[2] / t[3], u:[t[0] / D.s[0], t[1] / D.s[1], t[2] / D.s[0], t[3] / D.s[1]], l:0 }); });
    var N = TI.length; TI.forEach(function(t){ t.r = [R(), R(), R(), R()]; t.x = t.y = t.z = t.s = 0; });
    function sh(k, s){ var x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }
    function pg(a, b, un){ var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, a)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, b)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link ' + gl.getProgramInfoLog(p)); var U = { p:p }; un.split(' ').forEach(function(n){ U[n] = gl.getUniformLocation(p, n); }); return U; }
    var PT = pg(VT, FT, 'asp tx fog al'), PJ = pg(VJ, FJ, 'asp R c lg Q T op lt glow'), PD = pg(VD, FD, 'asp T k m op'), PW = globe ? null : pg(VW, FW, 'asp L stk vp tx dy dk'), PL = globe ? null : pg(VL, FL, 'asp R c lg T op hal sw');
    var qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.5,-.5,.5,-.5,-.5,.5,.5,.5]), gl.STATIC_DRAW);
    var aT = gl.createVertexArray(); gl.bindVertexArray(aT); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    var dy = new Float32Array(N * 8), db = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, db); gl.bufferData(gl.ARRAY_BUFFER, dy.byteLength, gl.DYNAMIC_DRAW); [[1,0],[2,16]].forEach(function(x){ gl.enableVertexAttribArray(x[0]); gl.vertexAttribPointer(x[0], 4, gl.FLOAT, false, 32, x[1]); gl.vertexAttribDivisor(x[0], 1); });
    var st = new Float32Array(N * 6); TI.forEach(function(t, i){ st.set(t.u, i * 6); st[i*6+4] = t.a; st[i*6+5] = t.l; }); var sb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, sb); gl.bufferData(gl.ARRAY_BUFFER, st, gl.STATIC_DRAW); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 24, 0); gl.vertexAttribDivisor(3, 1); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 2, gl.FLOAT, false, 24, 16); gl.vertexAttribDivisor(4, 1);
    var aQ = gl.createVertexArray(); gl.bindVertexArray(aQ); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    var ND = 150, du = new Float32Array(ND * 3); for (var i = 0; i < ND; i++){ du[i*3] = (R() - .5) * 4.4; du[i*3+1] = (R() - .5) * 4.8; du[i*3+2] = R() * 3.4 - 2.6; } var aD = gl.createVertexArray(); gl.bindVertexArray(aD); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, du, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    /* الصور */
    var W0 = I[2].width, H0 = I[2].height, LN = globe ? Math.ceil(N / 256) : 1, on = []; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture()); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 8, gl.RGBA8, W0, H0, LN);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAX_LOD, 3); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function(w){ gl.texParameteri(gl.TEXTURE_2D_ARRAY, w, gl.CLAMP_TO_EDGE); }); var af = gl.getExtension('EXT_texture_filter_anisotropic'); if (af) gl.texParameterf(gl.TEXTURE_2D_ARRAY, af.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    function put(k, im){ if (me.dead) return; gl.activeTexture(gl.TEXTURE0); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, k, im.width, im.height, 1, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); on[k] = performance.now(); }
    put(0, I[2]); if (globe) for (var k = 1; k < LN; k++) (function(k){ img('assets/kw/a' + k + '.webp' + (k === 2 ? '?v=2' : '')).then(function(m){ put(k, m); }).catch(function(){}); })(k);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, I[0]); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function(w){ gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); });
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
    var W = 0, H = 0, dpr = 1, wpp = 1, sx = 0, sy = 0, sr = .4, bx = 0, by = -.6, lite = 0;
    function fit(){ var r = host.getBoundingClientRect(); if (!r.width || !r.height) return; dpr = Math.min(lite ? 1.25 : 2, window.devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; gl.viewport(0, 0, cv.width, cv.height); wpp = 2 * 4 / 2.4 / H; var sl = o.slot && o.slot(); if (sl){ var l = sl.getBoundingClientRect(); sr = Math.min(l.width, l.height) * wpp / 2; sx = (l.left + l.width / 2 - r.left - W / 2) * wpp; sy = -(l.top + l.height / 2 - r.top - H / 2) * wpp; } var f = o.from && o.from(); bx = sx; by = sy; if (f){ var b = f.getBoundingClientRect(); bx = (b.left + b.width / 2 - r.left - W / 2) * wpp; by = -(b.top + b.height * .45 - r.top - H / 2) * wpp; } }
    me.fit = fit;
    /* النفق: كل صورة بمكان ثابت على الجدار، والنفق كله يمشي صوبك */
    var K = 189, DP = 21.6, TW = [], tb = null, wb = null, aW = null; if (!globe){ for (var i = 0; i < K; i++){ var t = TI[(i * 37) % N]; var rg = Math.floor(i / 7); TW.push({ t:t, a:((i % 7) + (rg % 2) * .5) / 7 * 6.28318 + rg * .12, r:1.42 + .10 * R(), z:rg * .8 + (i % 7) * .05, s:.56 }); } /* ٢٧ حلقة × ٧ صور بترتيب منتظم */
      wb = new Float32Array(K * 12); aW = gl.createVertexArray(); gl.bindVertexArray(aW); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); tb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tb); gl.bufferData(gl.ARRAY_BUFFER, wb.byteLength, gl.DYNAMIC_DRAW); [1,2,3].forEach(function(x){ gl.enableVertexAttribArray(x); gl.vertexAttribPointer(x, 4, gl.FLOAT, false, 48, (x - 1) * 16); gl.vertexAttribDivisor(x, 1); }); }
    /* الكوكب: توزيع متساوي */
    var sel = -1, cnt = N; function spread(al){ sel = al; var L = TI.filter(function(t){ return al < 0 || t.al === al; }); cnt = L.length; var ga = Math.PI * (3 - Math.sqrt(5)); TI.forEach(function(t){ t.on = 0; }); L.forEach(function(t, i){ var y = 1 - (i + .5) / cnt * 2, r = Math.sqrt(1 - y * y), a = i * ga; t.v = [Math.cos(a) * r, y, Math.sin(a) * r]; t.on = 1; }); }
    if (globe){ spread(-1); TI.forEach(function(t){ t.c = t.v.slice(); t.g = 0; }); }
    me.filter = function(a){ spread(a); zT = a < 0 ? 1 : cnt < 60 ? .9 : 1; };
    me.albums = D.al; me.tiles = TI;
    var M = yp(.4, .18), wx = 0, wy = .0016, zoom = .35, zT = 1, spinJ = 0, vJ = 0, tw = 0, sc = 0, t0 = 0, last = 0, T = 0, vis = true, lx = 0, ly = 0, pick = null, slow = 0, seen = 0, up = 0, idle = 0;
    var ptr = {}, drag = null, pinch = 0, moved = 0;
    function frame(now){ if (me.dead) return; raf = requestAnimationFrame(frame); if (!cv.isConnected){ if (++idle > 90) me.stop(); return; } idle = 0; if (!vis || document.hidden){ last = now; return; }
      var raw = now - last, dt = Math.min(.05, raw / 1000 || 0); last = now; if (o.wait && o.wait()) return; if (!t0) t0 = now; T += dt; var t = (now - t0) / 1000;
      if (raw < 300 && !lite){ seen++; if (raw > 28) slow++; if (seen > 60){ if (slow > 34){ lite = 1; fit(); } seen = slow = 0; } }
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); var asp = W / H;
      if (!globe){ dHero(t, dt, asp); return; } dGlobe(t, dt);
      gl.bufferSubData && gl.bindBuffer(gl.ARRAY_BUFFER, db); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dy);
      gl.useProgram(PD.p); gl.bindVertexArray(aD); gl.depthMask(false); gl.uniform1f(PD.asp, asp); gl.uniform1f(PD.T, T); gl.uniform1f(PD.k, 5 * dpr); gl.uniform2f(PD.m, lx, ly); gl.uniform1f(PD.op, me.dop); gl.drawArrays(gl.POINTS, 0, ND); gl.depthMask(true);
      if (me.j[3] > .002 && me.jo > .01){ gl.useProgram(PJ.p); gl.bindVertexArray(aQ); gl.uniform1f(PJ.asp, asp); gl.uniform1f(PJ.R, me.j[3]); gl.uniform3f(PJ.c, me.j[0], me.j[1], me.j[2]); gl.uniform1i(PJ.lg, 1); gl.uniformMatrix3fv(PJ.Q, true, me.jq); gl.uniform1f(PJ.T, T); gl.uniform1f(PJ.op, me.jo); gl.uniform1f(PJ.glow, me.gl); gl.uniform2f(PJ.lt, lx * .5, ly * .4); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      gl.useProgram(PT.p); gl.bindVertexArray(aT); gl.uniform1f(PT.asp, asp); gl.uniform1i(PT.tx, 0); gl.uniform3f(PT.fog, .012, .055, .165); gl.uniform1f(PT.al, me.ta); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N); }
    function setT(i, x, y, z, s, nx, ny, nz, b){ var k = i * 8; dy[k] = x; dy[k+1] = y; dy[k+2] = z; dy[k+3] = s; dy[k+4] = nx; dy[k+5] = ny; dy[k+6] = nz; dy[k+7] = b; }
    /* مشهد الافتتاحية والرئيسية: نفق يتسارع، ينفتح على الشعار، ويكمل بهدوء. النزول يطلقه من جديد */
    var trv = 0, vel = 0, kk = 0; me.kick = function(){ kk = 1; };
    function dHero(t, dt, asp){ var q = t + (o.at || 0), g = o.scroll ? o.scroll() : 0, p0 = sc; sc += (g - sc) * (1 - Math.exp(-dt * 9)); if (Math.abs(g - sc) < .0003) sc = g;
      if (!drag){ vJ *= Math.exp(-dt * 1.5); } spinJ += vJ * dt; if (!up && q > 3.75){ up = 1; o.onUp && o.onUp(); }
      /* السرعة: وحدة بالثانية */
      kk *= Math.exp(-dt * 1.5); if (kk < .01) kk = 0; var warp = Math.pow(sm(1.2, 2.3, q), 2) * (1 - eo((q - 3.0) / 1.3)), v0 = .62 + 30 * warp + 20 * kk * kk, ds = (sc - p0) * 28; trv += v0 * dt + ds; var vi = v0 + Math.abs(ds) / Math.max(dt, .008); vel += (Math.min(34, vi) - vel) * (1 - Math.exp(-dt * 12)); var fast = sm(2.2, 16, vel);
      me.ang = (me.ang || 0) + dt * (.045 + warp * .9) + (sc - p0) * 1.5; var ang = me.ang + spinJ * .5;
      var mv = sm(1.2, 2.7, q), jx = bx + (sx - bx) * mv, jy = by + (sy - by) * mv, k3 = sm(.015, .30, sc), on1 = sm(1.72, 2.2, q), end = 1 - sm(.90, 1, sc);
      var vx = jx * .6 / asp, vy = jy * .6, vq = 1 - k3 * .75; vx *= vq; vy *= vq; lx = Math.sin(T * .5) * .5; ly = Math.cos(T * .37) * .3;
      var ex = W < H ? .66 + .06 * k3 : Math.min(1.7, W / H * .82), far = 6.4 + 5.6 * Math.max(fast, k3), n = K, f0 = ((trv % DP) + DP) % DP, m = 0, L = [];
      for (var i = 0; i < n; i++){ var c = TW[i], d = c.z - f0; if (d < 0) d += DP; if (d > .35 && d < far + 4) L.push([d, c]); } L.sort(function(a, b){ return b[0] - a[0]; });
      L.forEach(function(e){ var d = e[0], c = e[1], a = c.a + ang + d * .035 * (1 + fast * 1.5), rr = c.r, x = Math.cos(a) * rr * ex, y = Math.sin(a) * rr * 1.10, fo = 1 - sm(far * .55, far + 4, d), ne = sm(.4, fast > .3 ? .9 : 1.9, d), gl2 = Math.exp(-Math.pow((d - 4.6) / 1.1, 2)) * .22, k = m * 12;
        wb[k] = x; wb[k+1] = y; wb[k+2] = 4 - d; wb[k+3] = c.s * (W < H ? .84 : 1.1); wb[k+4] = Math.atan2(y, x); wb[k+5] = (.06 + .96 * fo * fo + gl2) * (1 - .12 * fast); wb[k+6] = ne * sm(far + 4, far + .5, d) * on1 * end * (1 - .30 * fast); wb[k+7] = c.t.a; var u = c.t.u; wb[k+8] = u[0]; wb[k+9] = u[1]; wb[k+10] = u[2]; wb[k+11] = u[3]; m++; });
      gl.bindBuffer(gl.ARRAY_BUFFER, tb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, wb); gl.disable(gl.DEPTH_TEST);
      gl.useProgram(PD.p); gl.bindVertexArray(aD); gl.uniform1f(PD.asp, asp); gl.uniform1f(PD.T, T); gl.uniform1f(PD.k, 5 * dpr); gl.uniform2f(PD.m, lx, ly); gl.uniform1f(PD.op, Math.min(1, t) * (1 - sc * .7)); gl.drawArrays(gl.POINTS, 0, ND);
      gl.useProgram(PW.p); gl.bindVertexArray(aW); gl.uniform1f(PW.asp, asp); gl.uniform2f(PW.vp, vx, vy); gl.uniform1i(PW.tx, 0); gl.uniform1f(PW.dy, (jy - sr * 1.12) * .6); gl.uniform1f(PW.dk, sm(3.0, 4.0, q) * (1 - k3)); gl.uniform1f(PW.L, .25 + vel * .24);
      gl.uniform1f(PW.stk, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, m);
      if (fast > .02){ gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); gl.uniform1f(PW.stk, 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, m); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
      /* الشعار يوصل من عمق النفق */
      var ar = eo((q - 2.75) / 1.35), zd = (1 - ar) * 26 , ls = sr * 4 / (4 + zd) * (1 - k3 * .35), lo = sm(2.75, 3.15, q) * (1 - sm(.05, .26, sc)), hl = .42 * warp + (.30 + .05 * Math.sin(T * .9)) * lo + .22 * Math.exp(-Math.pow((q - 3.6) / .45, 2)), sp = q < 5.6 ? (q - 3.7) * 2.6 - 1.6 : ((T % 6.5) - 1) * 1.9;
      if (hl > .005 || lo > .005){ gl.useProgram(PL.p); gl.bindVertexArray(aQ); gl.uniform1f(PL.asp, asp); gl.uniform1f(PL.R, Math.max(ls, warp * sr * .75)); gl.uniform2f(PL.c, jx, jy + Math.sin(T * .8) * .008); gl.uniform1i(PL.lg, 1); gl.uniform1f(PL.T, T); gl.uniform1f(PL.op, lo); gl.uniform1f(PL.hal, hl * end); gl.uniform1f(PL.sw, sp); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      gl.enable(gl.DEPTH_TEST); }
    /* الكوكب الكامل */
    function dGlobe(t, dt){ if (!drag && !pick){ var f = Math.exp(-dt * 1.5); wx *= f; wy = wy * f + .0016 * (1 - f); } if (!pick || pick.k < 0) M = mul(yp(wy, wx), M);
      zoom += (zT - zoom) * (1 - Math.exp(-dt * 6)); var Rg = .98 * zoom * Math.max(.82, Math.min(1.35, W / H * 1.55 + .2)), dens = Math.min(.62, Math.sqrt(12.566 / cnt)), big0 = o.pack ? 1.75 : 1.55, inn = eo(t / 1.6); lx = wy * 6; ly = wx * 6;
      me.j = [0, 0, 0, Rg * .52 * inn]; me.jq = M; me.jo = 1; me.gl = .9; me.dop = 1; me.ta = 1; var e8 = 1 - Math.exp(-dt * 5);
      for (var i = 0; i < N; i++){ var c = TI[i], v = c.v, u = c.c; if (c.on){ for (var j = 0; j < 3; j++) u[j] += (v[j] - u[j]) * e8; } var L = Math.hypot(u[0], u[1], u[2]) || 1, x = u[0]/L, y = u[1]/L, z = u[2]/L;
        var ld = on[c.l] ? eo((performance.now() - on[c.l]) / 900) : 0, tg = (c.on ? dens * .92 / Math.sqrt(c.a) : 0) * ld * (c.m < 0 ? .5 : 1); c.g += (tg - c.g) * e8; var e = eo((t - c.r[0] * .9) / 1.3), X = M[0]*x + M[1]*y + M[2]*z, Y = M[3]*x + M[4]*y + M[5]*z, Z = M[6]*x + M[7]*y + M[8]*z, rr = Rg * (.5 + .5 * e), b = .20 + .85 * sm(-.55, .55, Z), s = c.g * Rg * e, nx = X, ny = Y, nz = Z; X *= rr; Y *= rr; Z *= rr;
        if (pick && pick.t === c){ pick.k = Math.max(0, Math.min(1, pick.k + dt * (pick.back ? -2.4 : 2.1))); var p = pick.k * pick.k * (3 - 2 * pick.k), big = Math.min(big0 * W / H * 1.05 / c.a * 1.02, 1.5); X += (0 - X) * p; Y += (0 - Y) * p; Z += (1.9 - Z) * p; s += (big * .55 - s) * p; nx *= 1 - p; ny *= 1 - p; nz += (1 - nz) * p; b += (1.02 - b) * p; if (pick.k >= 1 && !pick.done){ pick.done = 1; o.onPick && o.onPick(c); } if (pick.back && pick.k <= 0) pick = null; }
        else if (pick) b *= 1 - .55 * pick.k;
        c.x = X; c.y = Y; c.z = Z; c.s = s; setT(i, X, Y, Z, s, nx, ny, nz, b); } }
    me.back = function(){ if (pick){ pick.back = 1; pick.done = 1; } };
    function lis(el, ev, f, q, L){ el.addEventListener(ev, f, q); (L || off).push(function(){ el.removeEventListener(ev, f, q); }); }
    function xy(e){ var r = host.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    function hit(e){ var p = xy(e), best = null, bz = -9; TI.forEach(function(c){ if (!c.s || c.z < .1) return; var z = 4 - c.z, k = 2.4 / z * H / 2, X = W / 2 + c.x * k, Y = H / 2 - c.y * k, h = c.s * k / 2, w = h * c.a; if (Math.abs(p[0] - X) < w && Math.abs(p[1] - Y) < h && c.z > bz){ bz = c.z; best = c; } }); return best; }
    /* ربط باللمس */
    me.attach = function(h){ loc.forEach(function(f){ f(); }); loc = []; host = h; host.insertBefore(cv, host.firstChild); fit(); var ro = new ResizeObserver(fit); ro.observe(host); loc.push(function(){ ro.disconnect(); }); vis = true; if (window.IntersectionObserver){ var io = new IntersectionObserver(function(E){ vis = E[E.length - 1].isIntersecting; }); io.observe(host); loc.push(function(){ io.disconnect(); }); }
      lis(host, 'pointerdown', function(e){ if (e.target.closest('a,button')) return; ptr[e.pointerId] = [e.clientX, e.clientY]; var P = Object.keys(ptr); moved = P.length > 1 ? 99 : 0; drag = { x:e.clientX, y:e.clientY, t:performance.now() }; pinch = 0; if (globe && !pick){ wx = wy = 0; } }, { passive:true }, loc);
      lis(window, 'pointermove', function(e){ if (!ptr[e.pointerId]) return; ptr[e.pointerId] = [e.clientX, e.clientY]; var P = Object.keys(ptr), n = performance.now();
        if (globe && P.length > 1){ var a = ptr[P[0]], b = ptr[P[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zT = Math.max(.62, Math.min(2.75, zT * d / pinch)); pinch = d; return; } if (!drag) return;
        var dx = e.clientX - drag.x, dy2 = e.clientY - drag.y, dd = Math.max(8, n - drag.t) / 1000; moved += Math.abs(dx) + Math.abs(dy2);
        if (globe){ if (!pick){ var k = 2.1 / (H * .5) / Math.max(.75, zoom); wy = dx * k; wx = dy2 * k; M = mul(yp(wy, wx), M); wy *= .9; wx *= .9; me.sk = 1; } }
        else { spinJ += dx * .0085; vJ = Math.max(-8, Math.min(8, dx * .0085 / dd)); tw = Math.max(-3, Math.min(3, -dx * .004 / dd)); }
        drag = { x:e.clientX, y:e.clientY, t:n }; }, { passive:true }, loc);
      ['pointerup','pointercancel'].forEach(function(k){ lis(window, k, function(e){ if (!ptr[e.pointerId]) return; delete ptr[e.pointerId]; pinch = 0; var P = Object.keys(ptr); drag = P.length ? { x:ptr[P[0]][0], y:ptr[P[0]][1], t:performance.now() } : null; if (P.length) return; if (globe && k === 'pointerup' && moved < 9){ if (pick) return; var c = hit(e); if (c){ pick = { t:c, k:0 }; o.onTap && o.onTap(c); } } }, { passive:true }, loc); });
      if (globe && !o.inl) lis(host, 'wheel', function(e){ e.preventDefault(); zT = Math.max(.62, Math.min(2.75, zT * Math.exp(-e.deltaY * .0014))); }, { passive:false }, loc); };
    lis(cv, 'webglcontextlost', function(){ if (!me.dead){ me.stop(); o.onLost && o.onLost(); } });
    me.zoom = function(f){ zT = Math.max(.62, Math.min(2.75, zT * f)); };
    me.set = function(x){ for (var k in x) o[k] = x[k]; fit(); };
    me.attach(host); raf = requestAnimationFrame(frame); return me;
  }).catch(function(e){ me.stop(); throw e; });
};
})();
