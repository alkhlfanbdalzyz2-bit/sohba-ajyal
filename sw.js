/* صحبة أجيال — يخلي الموقع يفتح بسرعة وبدون إنترنت */
var C = 'sohba-202612230100';
var CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './apple-touch-icon.png', './assets/ajyal.webp', './assets/shield.webp', './assets/sohba-d.webp', './assets/sohba-l.webp', './assets/hero.webp', './assets/shapes.png', './assets/khutah.webp', './assets/cv-dir3.webp', './assets/cv-group.webp', './assets/cv-khutah.webp', './assets/cv-awards.webp', './assets/cv-khutah-ph.webp', './assets/cv-designs.webp', './assets/cv-rattil.webp', './assets/cv-basira.webp'];
var INB = 'nw-inbox';
self.addEventListener('install', function(e){ e.waitUntil(caches.open(C).then(function(c){ return c.addAll(CORE); }).then(function(){ return self.skipWaiting(); })); });
self.addEventListener('activate', function(e){ e.waitUntil(caches.keys().then(function(ks){ return Promise.all(ks.filter(function(k){ return k !== C && k !== INB; }).map(function(k){ return caches.delete(k); })); }).then(function(){ return self.clients.claim(); })); });
self.addEventListener('fetch', function(e){
  var r = e.request; if (r.method !== 'GET') return;
  var u = new URL(r.url); if (u.origin !== location.origin) return;
  if (r.mode === 'navigate'){ // الشبكة أولاً، وإذا تأخرت أكثر من ٣ ثواني أو ما فيه نت نفتح النسخة المحفوظة على طول
    var net = fetch(r).then(function(res){ var cp = res.clone(); caches.open(C).then(function(c){ c.put('./index.html', cp); }); return res; });
    e.respondWith(new Promise(function(ok){ var done = false, t = setTimeout(function(){ caches.match('./index.html').then(function(h){ if (h && !done){ done = true; ok(h); } }); }, 3000);
      net.then(function(res){ if (!done){ done = true; clearTimeout(t); ok(res); } }).catch(function(){ caches.match('./index.html').then(function(h){ if (!done){ done = true; clearTimeout(t); ok(h || Response.error()); } }); }); }));
    return; }
  if (/\.(mp4|m3u8|ts)$/.test(u.pathname) || /\/m\/[^\/]+\/v$/.test(u.pathname) || r.headers.has('range') || u.pathname.indexOf('/.netlify/') === 0) return;
  e.respondWith(caches.match(r).then(function(hit){ return hit || fetch(r).then(function(res){ if (res.ok && /\/(assets|gal|m|q)\//.test(u.pathname)){ var cp = res.clone(); caches.open(C).then(function(c){ c.put(r, cp); }); } return res; }); }));
});
/* الإشعارات */
/* صندوق الإشعارات: كل إشعار يوصل الجهاز ينحفظ هني عشان يطلع بالجرس ويتحسب على أيقونة الموقع */
function inbGet(){ return caches.open(INB).then(function(c){ return c.match('./__inbox'); }).then(function(r){ return r ? r.json() : null; }).catch(function(){ return null; }).then(function(o){ o = o || {}; o.L = o.L || []; o.seen = o.seen || 0; o.del = o.del || []; return caches.open(INB).then(function(c){ return c.match('./__inbst'); }).then(function(r){ return r ? r.json() : null; }).then(function(t){ if (t){ o.seen = Math.max(o.seen, t.seen || 0); o.del = t.del || o.del; } return o; }).catch(function(){ return o; }); }); }
function inbPut(o){ return caches.open(INB).then(function(c){ return c.put('./__inbox', new Response(JSON.stringify(o), { headers: { 'Content-Type': 'application/json' } })); }); }
self.addEventListener('push', function(e){
  var d = {}; try { d = e.data ? e.data.json() : {}; } catch(_){ d = { title: 'صحبة أجيال', body: e.data ? e.data.text() : '' }; }
  var now = Date.now();
  var save = inbGet().then(function(o){ o.L.unshift({ t: d.title || 'صحبة أجيال', b: d.body || '', u: d.url || './', at: now, tag: d.tag || '' }); o.L = o.L.slice(0, 40);
    var n = o.L.filter(function(x){ return x.at > o.seen && o.del.indexOf(x.at) < 0; }).length;
    return inbPut(o).then(function(){ return self.navigator && self.navigator.setAppBadge ? self.navigator.setAppBadge(n).catch(function(){}) : 0; }); }).catch(function(){});
  e.waitUntil(Promise.all([self.registration.showNotification(d.title || 'صحبة أجيال', { body: d.body || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: d.tag || 'sohba', data: { url: d.url || './' }, dir: 'rtl', lang: 'ar' }).catch(function(){}), save]).then(function(){
    return self.clients.matchAll({ type: 'window' }).then(function(L){ L.forEach(function(c){ c.postMessage({ t: 'news' }); }); }); }));
});
self.addEventListener('notificationclick', function(e){
  e.notification.close(); var uo = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope); uo.searchParams.set('nt', '1'); var url = uo.href;
  try { fetch(new URL('.netlify/functions/visit', self.registration.scope).href, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ c: e.notification.tag || '' }), keepalive: true }).catch(function(){}); } catch(_){}
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(cs){
    for (var i = 0; i < cs.length; i++){ if ('focus' in cs[i]){ if (cs[i].navigate) cs[i].navigate(url); return cs[i].focus(); } }
    return self.clients.openWindow(url);
  }));
});
