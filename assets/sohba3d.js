/* مشهد الصحبة: صور الشباب تتجمع وتكوّن شعار أجيال، ومع النزول تصير نفق ذكريات ينتهي بالصورة الجماعية.
   WebGL2 خام بدون مكتبات. لو الجهاز ما يدعمه يبقى الشعار العادي. */
(function(){
var VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 q; layout(location=1) in vec2 lp; layout(location=2) in vec4 r; layout(location=3) in vec3 lc; layout(location=4) in vec2 cell;
uniform float T,A,S,B,asp,scl,cellW; uniform vec2 off,tilt,tap; 
out vec2 uv; out vec3 tint; out float mixv,fog,big,hl;
const float F=2.4, D=4.0;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
void main(){
  float a=smoothstep(r.x*.45,r.x*.45+.55,A); a=a*a*(3.-2.*a);
  float e=smoothstep(r.y*.10,.42+r.y*.10,S);
  float isBig=step(r.z,.075);
  // سحابة البداية
  float an=r.x*6.2831*3.+r.w*6.2831, rad=1.2+2.6*r.y;
  vec3 cloud=vec3(cos(an)*rad,sin(an)*rad*1.25,-5.5+7.2*r.z);
  cloud.xy=rot(T*.05)*cloud.xy;
  // الشعار
  float ph=fract(T*.045+r.w*7.31+r.x*3.7), pop=smoothstep(0.,.015,ph)*(1.-smoothstep(.045,.07,ph))*step(r.z,.13)*smoothstep(.97,1.,a)*(1.-e);
  vec3 logo=vec3(lp,0.);
  logo.z+=.035*sin(T*1.1+lp.x*3.+lp.y*2.)+pop*.55;
  float td=distance(lp,tap); vec2 dir=normalize(lp-tap+1e-4);
  float w=B*exp(-td*td*1.6); logo.xy+=dir*w*(.5+r.x*.9); logo.z+=w*(1.8*r.y+.2);
  vec3 p=mix(cloud,logo,a); p.xy=rot((1.-a)*a*3.2)*p.xy;
  // إمالة الشعار مع الحركة
  float k=1.-e; float cy=cos(tilt.x*k),sy=sin(tilt.x*k),cx=cos(tilt.y*k),sx=sin(tilt.y*k);
  p=vec3(cy*p.x+sy*p.z,p.y,-sy*p.x+cy*p.z); p=vec3(p.x,cx*p.y-sx*p.z,sx*p.y+cx*p.z);
  p.xy=p.xy*scl+off*k;
  // نفق الذكريات
  float ta=r.w*6.2831+r.x*2.; float tr=mix(.95+1.5*r.y,1.15+.95*r.y,isBig);
  vec3 tun=vec3(cos(ta)*tr*mix(1.,asp,.35),sin(ta)*tr*1.15,2.2-15.*r.x);
  p=mix(p,tun,e);
  float fly=smoothstep(.10,1.,S); p.z+=fly*15.5;
  float sz=cellW*scl*(1.+pop*4.6)*mix(1.6,1.,a);
  sz=mix(sz,mix(.012+.02*r.y,.62,isBig),e);
  float sp=(1.-a)*(r.y-.5)*9.+w*(r.y-.5)*8.;
  vec2 c=q*mix(vec2(1.08,1.02),vec2(1.12,.84),max(max(1.-a,e),min(1.,pop*2.)))*sz; c=rot(sp+e*(r.y-.5)*.5)*c;
  float yaw=(1.-a)*(r.w-.5)*7.+e*isBig*(-cos(ta))*.55; vec3 cp=vec3(c.x*cos(yaw),c.y,c.x*sin(yaw));
  p+=cp;
  float z=D-p.z; 
  gl_Position=vec4(p.x*F/asp,p.y*F,(z*1.004-.08),z);
  if(asp>1.) gl_Position.x=p.x*F/asp;
  uv=(cell+(q*vec2(1.,-1.)*.96+.5))/vec2(10.,8.);
  tint=lc; hl=pop; big=isBig*e;
  mixv=a*(1.-e)*(1.-pop)*.86 + e*(1.-isBig)*.95;
  fog=mix(smoothstep(11.,4.,z),smoothstep(15.,3.,z),e);
}`;
var FS = `#version 300 es
precision mediump float;
in vec2 uv; in vec3 tint; in float mixv,fog,big,hl; uniform sampler2D tx; out vec4 o;
void main(){ vec3 c=texture(tx,uv).rgb; float l=dot(c,vec3(.3,.59,.11));
  vec3 g=tint*(.62+l*.95); c=mix(c*1.06,g,mixv);
  c=mix(vec3(.008,.055,.145),c,clamp(fog,0.,1.)); o=vec4(c,1.); }`;
var cur = null;
function rnd(n){ var s = n; return function(){ s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
function img(u){ return new Promise(function(ok, no){ var i = new Image(); i.onload = function(){ ok(i); }; i.onerror = no; i.src = u; }); }
function stop(){ if (!cur) return; cur.dead = true; cancelAnimationFrame(cur.raf); cur.off.forEach(function(f){ f(); }); var x = cur.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); cur = null; }
window.sohba3d = function(host, opt){
  stop(); var cv = host.querySelector('canvas'), gl = cv && cv.getContext('webgl2', { alpha:true, antialias:true, powerPreference:'high-performance' });
  if (!gl) return Promise.reject(new Error('nogl'));
  var me = cur = { gl:gl, off:[], dead:false, raf:0 };
  return Promise.all([img('assets/ajyal.webp'), img('assets/sohba-atlas.webp')]).then(function(I){
    if (me.dead) return;
    // عيّنات الشعار: كل بلاطة = صورة
    var G = 84, c2 = document.createElement('canvas'); c2.width = c2.height = G * 4; var x2 = c2.getContext('2d', { willReadFrequently:true }); x2.drawImage(I[0], 0, 0, G * 4, G * 4);
    var px = x2.getImageData(0, 0, G * 4, G * 4).data, R = rnd(20261), D = [];
    for (var y = 0; y < G; y++) for (var x = 0; x < G; x++){ var s = 0, r = 0, g = 0, b = 0;
      for (var v = 0; v < 4; v++) for (var u = 0; u < 4; u++){ var k = ((y * 4 + v) * G * 4 + x * 4 + u) * 4, al = px[k + 3]; s += al; r += px[k] * al; g += px[k + 1] * al; b += px[k + 2] * al; }
      if (s / 16 < 118) continue; r /= s * 255; g /= s * 255; b /= s * 255;
      var blue = b > r, m = blue ? 1.22 : 1.04; var n = (R() * 80) | 0;
      D.push((x + .5) / G * 2 - 1, 1 - (y + .5) / G * 2, R(), R(), R(), R(), Math.min(1, r * m + (blue ? .03 : 0)), Math.min(1, g * m + (blue ? .05 : 0)), Math.min(1, b * m), n % 10, (n / 10) | 0); }
    var N = D.length / 11;
    function sh(t, src){ var o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
    var P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error('link'); gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.5,-.5,.5,-.5,-.5,.5,.5,.5]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(D), gl.STATIC_DRAW);
    [[1,2,0],[2,4,2],[3,3,6],[4,2,9]].forEach(function(a){ gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, 44, a[2] * 4); gl.vertexAttribDivisor(a[0], 1); });
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, I[1]); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LOD, 3); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
    var U = {}; ['T','A','S','B','asp','scl','cellW','off','tilt','tap'].forEach(function(n){ U[n] = gl.getUniformLocation(P, n); }); gl.uniform1f(U.cellW, 2 / G);
    var W = 0, H = 0, scl = 1, ox = 0, oy = 0, slot = host.querySelector('.hz-logo');
    // مكان وحجم الشعار ينقاس من عنصر الصفحة نفسه، فيضبط على كل الشاشات
    function fit(){ var r = host.getBoundingClientRect(), l = slot.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height; if (!W || !H) return; cv.width = W * d; cv.height = H * d; gl.viewport(0, 0, cv.width, cv.height);
      var wpp = 2 * 4 / 2.4 / H; scl = l.width * wpp / 2; ox = (l.left + l.width / 2 - r.left - W / 2) * wpp; oy = -(l.top + l.height / 2 - r.top - H / 2) * wpp; if (opt.still) draw(0); }
    var tx = 0, ty = 0, cx = 0, cy = 0, burst = 0, tap = [0, 0], t0 = 0, last = 0, sc = 0, vis = true, A = opt.still ? 1 : 0;
    function draw(now){ var t = now / 1000; gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(U.T, opt.still ? 0 : t); gl.uniform1f(U.A, A); gl.uniform1f(U.S, sc); gl.uniform1f(U.B, burst); gl.uniform1f(U.asp, W / H); gl.uniform1f(U.scl, scl); gl.uniform2f(U.off, ox, oy); gl.uniform2f(U.tilt, cx, cy); gl.uniform2f(U.tap, tap[0], tap[1]);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N); }
    function frame(now){ if (me.dead) return; if (!cv.isConnected){ stop(); return; } me.raf = requestAnimationFrame(frame); if (!vis || document.hidden){ last = now; return; }
      var dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
      if (opt.ready()){ if (!t0) t0 = now; var q = Math.min(1, (now - t0) / opt.dur); A = 1 - Math.pow(1 - q, 2.2); }
      var target = opt.scroll(); sc += (target - sc) * (1 - Math.exp(-dt * 11)); if (Math.abs(target - sc) < .0004) sc = target;
      cx += (tx + Math.sin(now / 2600) * .20 - cx) * (1 - Math.exp(-dt * 5)); cy += (ty + Math.cos(now / 3300) * .10 - cy) * (1 - Math.exp(-dt * 5)); burst *= Math.exp(-dt * 1.9);
      opt.onFrame(sc); draw(now); }
    function on(el, e, f, o){ el.addEventListener(e, f, o); me.off.push(function(){ el.removeEventListener(e, f, o); }); }
    fit(); var ro = new ResizeObserver(fit); ro.observe(host); me.off.push(function(){ ro.disconnect(); });
    on(cv, 'webglcontextlost', function(){ host.classList.remove('gl'); if (!me.dead) stop(); });
    host.classList.add('gl');
    if (opt.still) return;
    var io = new IntersectionObserver(function(E){ vis = E[0].isIntersecting; }); io.observe(host); me.off.push(function(){ io.disconnect(); });
    on(host, 'pointermove', function(e){ if (e.pointerType === 'mouse'){ var r = host.getBoundingClientRect(); tx = ((e.clientX - r.left) / W - .5) * .7; ty = ((e.clientY - r.top) / H - .5) * .45; } }, { passive:true });
    on(host, 'click', function(e){ if (e.target.closest('a')) return; var l = slot.getBoundingClientRect(); tap = [(e.clientX - l.left) / l.width * 2 - 1, 1 - (e.clientY - l.top) / l.height * 2]; if (Math.abs(tap[0]) < 1.2 && Math.abs(tap[1]) < 1.2 && sc < .1) burst = 1; });
    // إمالة الجوال (أندرويد — الآيفون يطلب إذن فما نزعجه)
    if (window.DeviceOrientationEvent && !DeviceOrientationEvent.requestPermission){ var g0 = null; on(window, 'deviceorientation', function(e){ if (e.gamma == null) return; if (!g0) g0 = [e.gamma, e.beta]; tx = Math.max(-.5, Math.min(.5, (e.gamma - g0[0]) / 45)); ty = Math.max(-.35, Math.min(.35, (e.beta - g0[1]) / 60)); }, { passive:true }); }
    me.raf = requestAnimationFrame(frame);
  }).catch(function(e){ stop(); throw e; });
};
})();
