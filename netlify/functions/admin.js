// لوحة تحكم بو عمر: الاقتراحات + الإشعارات + الإحصائيات + التحكم بالموقع (كلها بدون نشر)
const { getStore, connectLambda } = require('@netlify/blobs');
const { eff } = require('../lib/remkeys');
const { store, vapid } = require('../lib/store');
const { send } = require('../lib/push');
const { broadcast } = require('../lib/broadcast');
const CH = require('../lib/chal');
const AP = require('../lib/adminpush');
const MD = require('../lib/media');
const PL = require('../lib/poll');
const H = 'ec8ba1457c7f0046ac9afbcde66cbf4bd48ad3f102e254bcaf38f86010264a0b';
const URLOK = u => /^\.\/(\?sug=1)?(#\/[\w\/-]*)?$/.test(u);
const kd = off => new Date(Date.now() + 3 * 3600e3 - off * 864e5).toISOString().slice(0, 10);
// API فقط — الواجهة بموقع منفصل (sohba-admin.netlify.app)
const ORIG = 'https://sohba-admin.netlify.app';
const CORS = { 'Access-Control-Allow-Origin': ORIG, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, X-Key', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
const J = (o, c) => ({ statusCode: c || 200, headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }, CORS), body: JSON.stringify(o) });
async function logPush(ps, e){ const log = (await ps.get('admin-log', { type: 'json' })) || []; log.unshift(e); await ps.setJSON('admin-log', log.slice(0, 40)); }
async function loadAll(st, pre){ const { blobs } = await st.list({ prefix: pre });
  return (await Promise.all(blobs.map(async b => { const v = await st.get(b.key, { type: 'json' }); return v && Object.assign({ id: b.key.slice(pre.length) }, v); }))).filter(Boolean); }
async function data(event){
  const ps = store(event), ss = getStore('suggest'), vs = getStore('visits');
  const subs = (await ps.list({ prefix: 'sub/' })).blobs.length;
  const daily = []; let week = new Set();
  for (let i = 29; i >= 0; i--){ const k = (await vs.list({ prefix: 'day/' + kd(i) + '/' })).blobs; daily.push([kd(i), k.length]); if (i < 7) k.forEach(x => week.add(x.key.split('/')[2])); }
  const all = (await vs.list({ prefix: 'all/' })).blobs.length;
  const hours = Array(24).fill(0), from = kd(29);
  (await vs.list({ prefix: 'hr/' })).blobs.forEach(b => { const p = b.key.split('/'); if (p[2] >= from) hours[+p[1]]++; });
  const pages = {}, from7 = kd(6);
  (await vs.list({ prefix: 'pv/' })).blobs.forEach(b => { const p = b.key.split('/'); if (p[2] >= from7) pages[p[1]] = (pages[p[1]] || 0) + 1; });
  const clicks = {}; (await vs.list({ prefix: 'clk/' })).blobs.forEach(b => { const t = b.key.split('/')[1]; clicks[t] = (clicks[t] || 0) + 1; });
  const rem = {}; await Promise.all((await ps.list({ prefix: 'sub/' })).blobs.map(async b => { const p = eff(await ps.get('pref/' + b.key.slice(4), { type: 'json' })); Object.keys(p).forEach(k => rem[k] = (rem[k] || 0) + 1); }));
  const items = (await loadAll(ss, 'm/')).sort((a, b) => b.t - a.t).map(i => ({ id: i.id, m: i.m, t: i.t, r: i.r || null, rt: i.rt || null, reach: !!i.th, push: !!i.pk, et: i.et || null, c: i.c || [], ua: i.ua || null, nr: i.nr || null }));
  const trash = (await loadAll(ss, 'd/')).sort((a, b) => ((b.del && b.del.at) || 0) - ((a.del && a.del.at) || 0)).map(i => ({ id: i.id, m: i.m, t: i.t, r: i.r || null, del: i.del, h: i.h || [] }));
  const log = (await ps.get('admin-log', { type: 'json' })) || [];
  const remlog = (await ps.get('rem-log', { type: 'json' })) || [];
  const sched = (await loadAll(ps, 'sched/')).sort((a, b) => a.at - b.at);
  const cfg = (await ps.get('site-cfg', { type: 'json' })) || {};
  // مرة وحدة: نرجّع أي فيديو انرفع من الجوال وانحذف من القائمة (ملفاته باقية) — يرجع مؤرشف بمكتبة الفيديوهات
  if (!cfg.vidRec) { try { const ms = MD.ms(), V = cfg.vids = cfg.vids || [], have = new Set(V.map(v => v.y));
      for (const b of (await ms.list({ prefix: 'v/' })).blobs) { const m = b.key.match(/^v\/([a-z0-9]+)\/meta$/); if (!m || have.has('u_' + m[1])) continue;
        const th = await ms.getMetadata('t/' + m[1]); V.push({ y: 'u_' + m[1], t: '', w: 0, h: 0, th: th ? 1 : 0, at: Date.now(), arc: 1 }); }
      cfg.vidRec = 1; await ps.setJSON('site-cfg', cfg); } catch(e){ console.log('vidRec', String(e)); } }
  const chs = CH.cs(), chc = await CH.cur(chs), chst = CH.state(chc);
  const chal = { c: chc, st: chst, list: (await CH.people(chs, chc, 1)).map(p => ({ h: p.h, n: p.n, cnt: chst.days.filter(k => CH.has(p, k)).length, d: chst.days.filter(k => CH.has(p, k)), at: p.at, left: p.left ? 1 : 0 })).sort((x, y) => y.cnt - x.cnt) };
  const vk = (await vapid(ps)).publicKey, admN = (await ps.list({ prefix: 'adm/' })).blobs.length;
  const mx = await MD.idx(MD.ms());
  // المهتمين: نشاط صفحتي آخر ٧ أيام لكل جهاز (بالاسم اللي اختاره)
  const actM = {}; for (let i = 0; i < 7; i++){ const dd = new Date(Date.now() + 3 * 3600e3 - i * 864e5).toISOString().slice(0, 10);
    for (const b of (await vs.list({ prefix: 'act/' + dd + '/' })).blobs){ const dev = b.key.split('/')[2], o = await vs.get(b.key, { type: 'json' }); if (!o) continue;
      const m = actM[dev] = actM[dev] || { n: o.n, r: o.r || '', days: 0, k: {}, last: 0 }; m.days++; (m.dd = m.dd || []).push(dd); if (o.at > m.last){ m.last = o.at; m.n = o.n; m.r = o.r || ''; }
      Object.keys(o.k || {}).forEach(x => m.k[x] = (m.k[x] || 0) + o.k[x]); } }
  const active = Object.values(actM).map(m => Object.assign(m, { sc: m.days * 10 + Object.values(m.k).reduce((a, b) => a + b, 0) })).sort((a, b) => b.sc - a.sc);
  const people = (await Promise.all((await vs.list({ prefix: 'u/' })).blobs.map(async b => { const u = await vs.get(b.key, { type: 'json' }); if (!u) return null; const m = actM[b.key.slice(2)]; return { _id: b.key.slice(2), n: u.n, r: u.r || '', f: u.f, l: u.l, d: u.d || [], pwa: u.pwa || 0, pu: u.pu || 0, c: u.c || 0, k: m ? m.k : {} }; }))).filter(Boolean).sort((a, b) => b.l - a.l);
  const seen = new Set(people.map(p => p._id)); Object.keys(actM).forEach(id => { if (!seen.has(id)){ const m = actM[id]; people.push({ n: m.n, r: m.r, f: 0, l: m.last, d: (m.dd || []).slice().sort(), pwa: null, pu: null, c: 0, k: m.k }); } }); people.sort((a, b) => b.l - a.l); people.forEach(p => delete p._id);
  const devs = { all: (await vs.list({ prefix: 'all/' })).blobs.length };
  let poll = null; try { const p = await PL.cur(ps); poll = { cur: p ? Object.assign({}, p, { c: await PL.counts(ps, p) }) : null, hist: (await ps.get('poll-hist', { type: 'json' })) || [] }; } catch(_){}
  return { people, devs, poll, active, media: mx, vk, admN, chal, stats: { today: daily[29][1], week: week.size, all, subs }, daily, hours, pages, clicks, rem, remlog, items, trash, log, sched, cfg };
}
exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: CORS, body: '' };
  const hk = (event.headers || {})['x-key'] || (event.headers || {})['X-Key'] || '';
  if (require('crypto').createHash('sha256').update(String(hk)).digest('hex') !== H) return J({ err: 'key' }, 401);
  try { connectLambda(event); } catch(_){}
  if (event.httpMethod === 'GET') return J(await data(event));
  let b; try { b = JSON.parse((event.isBase64Encoded ? Buffer.from(event.body || '', 'base64').toString() : event.body) || '{}'); } catch(_){ return J({}, 400); }
  const ps = store(event), ss = getStore('suggest'), a = b.a;
  const sid = String(b.id || ''); const idOk = /^[0-9]+-[a-z0-9]+$/.test(sid);
  if (a === 'reply') {
    if (!idOk) return J({}, 400); const r = String(b.r || '').trim(); if (r.length > 2000) return J({}, 400);
    const rec = await ss.get('m/' + sid, { type: 'json' }); if (!rec) return J({}, 404);
    const first = !rec.r; if (r) { rec.r = r; rec.rt = Date.now(); } else { delete rec.r; delete rec.rt; }
    await ss.setJSON('m/' + sid, rec);
    let pushed = false;
    if (r && rec.pk) { const sub = await ps.get('sub/' + rec.pk, { type: 'json' });
      if (sub) { const st = await send(sub, JSON.stringify({ title: first ? '💬 ردّ بو عمر على اقتراحك' : '💬 عدّل بو عمر ردّه على اقتراحك', body: r.length > 120 ? r.slice(0, 117) + '…' : r, url: './?sug=1', tag: 'sug-' + sid }), await vapid(ps), 'https://wa.me/96597946974'); pushed = st >= 200 && st < 300; } }
    return J({ ok: true, pushed });
  }
  if (a === 'reply2') { // رد جديد داخل المحادثة
    if (!idOk) return J({}, 400); const r = String(b.r || '').trim(); if (!r || r.length > 2000) return J({}, 400);
    const rec = await ss.get('m/' + sid, { type: 'json' }); if (!rec) return J({}, 404);
    if (!rec.r){ rec.r = r; rec.rt = Date.now(); } else { (rec.c = rec.c || []).push({ by: 'a', m: r, at: Date.now() }); }
    delete rec.ua; await ss.setJSON('m/' + sid, rec);
    let pushed = false;
    if (rec.pk) { const sub = await ps.get('sub/' + rec.pk, { type: 'json' });
      if (sub) { const st = await send(sub, JSON.stringify({ title: '💬 ردّ جديد من بو عمر على اقتراحك', body: r.length > 120 ? r.slice(0, 117) + '…' : r, url: './?sug=1', tag: 'sug-' + sid + '-' + Date.now() }), await vapid(ps), 'https://wa.me/96597946974'); pushed = st >= 200 && st < 300; } }
    return J({ ok: true, pushed });
  }
  if (a === 'redit') { // تعديل رد من ردودك (i = -1 الرد الأول)
    if (!idOk) return J({}, 400); const r = String(b.r || '').trim(), i = +b.i; if (!r || r.length > 2000 || !Number.isInteger(i)) return J({}, 400);
    const rec = await ss.get('m/' + sid, { type: 'json' }); if (!rec) return J({}, 404);
    if (i === -1){ if (!rec.r) return J({}, 404); rec.r = r; } else { const c = (rec.c || [])[i]; if (!c || c.by !== 'a') return J({}, 404); c.m = r; c.et = Date.now(); }
    await ss.setJSON('m/' + sid, rec); return J({ ok: true });
  }
  if (a === 'seen') { if (!idOk) return J({}, 400); const rec = await ss.get('m/' + sid, { type: 'json' }); if (rec){ if (b.undo) delete rec.nr; else { delete rec.ua; if (!rec.r) rec.nr = Date.now(); } await ss.setJSON('m/' + sid, rec); } return J({ ok: true }); }
  if (a === 'del' || a === 'restore') {
    if (!idOk) return J({}, 400); const from = a === 'del' ? 'm/' : 'd/', to = a === 'del' ? 'd/' : 'm/';
    const rec = await ss.get(from + sid, { type: 'json' }); if (!rec) return J({}, 404);
    if (a === 'del') rec.del = { by: 'admin', at: Date.now() }; else delete rec.del;
    await ss.setJSON(to + sid, rec); await ss.delete(from + sid); return J({ ok: true });
  }
  if (a === 'send' || a === 'sched') {
    const title = String(b.title || '').trim().slice(0, 80), body = String(b.body || '').trim().slice(0, 240), url = String(b.url || './');
    if (!title || !URLOK(url)) return J({}, 400);
    if (a === 'sched') { const at = +b.at; if (!(at > Date.now() + 60e3) || at > Date.now() + 60 * 864e5) return J({ err: 'time' }, 400);
      const id = at + '-' + Math.random().toString(36).slice(2, 7); await ps.setJSON('sched/' + id, { title, body, url, at }); return J({ ok: true, id }); }
    const tag = 'adm-' + Date.now();
    const r = await broadcast(ps, JSON.stringify({ title, body, url, tag }));
    await logPush(ps, { title, body, url, tag, at: Date.now(), sent: r.sent }); return J(r);
  }
  if (a === 'unsched') { if (!/^[0-9]+-[a-z0-9]+$/.test(sid)) return J({}, 400); await ps.delete('sched/' + sid); return J({ ok: true }); }
  if (/^(m-|alb-)/.test(a)) { const r = await MD.act(a, b); if (r) return J(r[1], r[0]); }
  if (a === 'adm-sub') { const ok = await AP.addAdmin(event, b.sub); if (!ok) return J({}, 400); const n = await AP.notifyAdmins(event, '✅ تم تفعيل الإشعارات', 'بيوصلك إشعار هني كل ما يوصل اقتراح جديد', 'https://sohba-admin.netlify.app/?s=sug', 'adm-test'); return J({ ok: true, sent: n }); }
  if (a === 'adm-unsub') { await AP.delAdmin(event, b.ep); return J({ ok: true }); }
  if (a === 'wk-test') { const r = await require('../lib/weekly').report(); const n = await AP.notifyAdmins(event, r.title, r.body, 'https://sohba-admin.netlify.app/', 'adm-wk'); return J({ ok: true, n, r }); }
  if (a === 'adm-test') { const n = await AP.notifyAdmins(event, '🔔 تجربة', 'الإشعارات شغالة 👍', 'https://sohba-admin.netlify.app/?s=sug', 'adm-test'); return J({ ok: true, sent: n }); }
  if (a === 'chal-kick') { const h = String(b.h || ''); if (!/^[0-9a-f]{32}$/.test(h)) return J({}, 400); const chs = CH.cs(), c = await CH.cur(chs); await chs.delete('p/' + c.id + '/' + h); return J({ ok: true }); }
  if (a === 'chal-days') { const h = String(b.h || ''); if (!/^[0-9a-f]{32}$/.test(h) || !Array.isArray(b.d)) return J({}, 400); const chs = CH.cs(), c = await CH.cur(chs), st = CH.state(c), key = 'p/' + c.id + '/' + h, rec = await chs.get(key, { type: 'json' }); if (!rec) return J({}, 404);
    const want = new Set(b.d.map(String).filter(k => st.days.includes(k))), D = rec.d || {}; for (const k of st.days){ if (want.has(k)){ if (!CH.has(rec, k)) D[k] = 'adm'; } else delete D[k]; }
    rec.d = D; delete rec.left; await chs.setJSON(key, rec); return J({ ok: true }); }
  if (a === 'chal-end') { const chs = CH.cs(), c = await CH.cur(chs); if (b.undo) delete c.end; else c.end = Date.now(); await chs.setJSON('cur', c); return J({ ok: true, c }); }
  if (a === 'chal-set') { const t = String(b.t || '').trim().slice(0, 40), from = String(b.from || ''), days = Math.max(1, Math.min(30, +b.days || 7));
    if (!t || !/^\d{4}-\d{1,2}-\d{1,2}$/.test(from)) return J({ err: 'bad' }, 400);
    const chs = CH.cs(), old = await CH.cur(chs), f = from.split('-').map(Number).join('-');
    const c = { id: b.keep ? old.id : 'c' + Date.now().toString(36), t, from: f, days, act: String(b.act || '').trim().slice(0, 40) || 'أنجزتها اليوم', desc: String(b.desc || '').trim().slice(0, 160), win: b.win === 'day' ? 'day' : 'fajr' }; if (b.keep ? old.hide : b.hide) c.hide = 1;
    await chs.setJSON('cur', c); return J({ ok: true, c }); }
  if (a === 'v-chunk') { const id = String(b.id || ''), n = +b.n, buf = MD.toBuf(b.d);
    if (!MD.ID.test(id) || !(n >= 0 && n < MD.VMAXN) || !buf || !buf.length || buf.length > MD.VCS) return J({ err: 'bad' }, 400);
    await MD.ms().set('v/' + id + '/' + n, MD.ab(buf)); return J({ ok: true }); }
  if (a === 'v-done') { const id = String(b.id || ''), n = +b.n, size = +b.size, s = MD.ms();
    if (!MD.ID.test(id) || !(n >= 1 && n <= MD.VMAXN) || !(size > 0 && size <= n * MD.VCS)) return J({ err: 'bad' }, 400);
    for (let i = 0; i < n; i++) { const m = await s.getMetadata('v/' + id + '/' + i); if (!m) return J({ err: 'miss', i }, 400); }
    const type = /^video\/(mp4|quicktime|webm)$/.test(b.type || '') ? b.type : 'video/mp4';
    await s.setJSON('v/' + id + '/meta', { n, size, cs: MD.VCS, type: type === 'video/quicktime' ? 'video/mp4' : type });
    const th = MD.toBuf(b.th); if (th && MD.isImg(th) && th.length < 6e5) await s.set('t/' + id, MD.ab(th), { metadata: { type: 'image/jpeg' } });
    const c = (await ps.get('site-cfg', { type: 'json' })) || {}, V = c.vids = c.vids || [];
    if (!V.some(v => v.y === 'u_' + id)) V.push({ y: 'u_' + id, t: String(b.t || '').trim().slice(0, 80), w: Math.round(+b.w) || 0, h: Math.round(+b.h) || 0, th: th ? 1 : 0, at: Date.now() });
    await ps.setJSON('site-cfg', c); return J({ ok: true, vids: V }); }
  if (a === 'vid-ren') { const c = (await ps.get('site-cfg',{type:'json'}))||{}, V = c.vids = c.vids||[], v = V.find(x => x.y === String(b.y||'')); if (!v) return J({err:'nf'},404); v.t = String(b.t||'').trim().slice(0,80); await ps.setJSON('site-cfg', c); return J({ ok:true, vids:V }); }
  if (a === 'vid-arc') { const c = (await ps.get('site-cfg',{type:'json'}))||{}, V = c.vids = c.vids||[], v = V.find(x => x.y === String(b.y||'')); if (!v) return J({err:'nf'},404); if (v.arc) delete v.arc; else v.arc = 1; await ps.setJSON('site-cfg', c); return J({ ok:true, vids:V }); }
  if (a === 'vid-add' || a === 'vid-del' || a === 'vid-mv') {
    const c = (await ps.get('site-cfg', { type: 'json' })) || {}, V = c.vids = c.vids || [];
    if (a === 'vid-add') { const m = String(b.url || '').match(/(?:youtu\.be\/|v=|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{11})/) || String(b.url || '').match(/^([A-Za-z0-9_-]{11})$/);
      if (!m) return J({ err: 'url' }, 400); if (V.some(v => v.y === m[1])) return J({ err: 'dup' }, 409); V.push({ y: m[1], t: String(b.t || '').trim().slice(0, 80), at: Date.now() }); }
    if (a === 'vid-del') { const i = V.findIndex(v => v.y === String(b.y || '')); if (i < 0) return J({}, 404); V.splice(i, 1); }
    if (a === 'vid-mv') { const i = V.findIndex(v => v.y === String(b.y || '')), j = i + (b.dir > 0 ? 1 : -1); if (i < 0 || j < 0 || j >= V.length) return J({}, 400); [V[i], V[j]] = [V[j], V[i]]; }
    await ps.setJSON('site-cfg', c); return J({ ok: true, vids: V });
  }
  if (a === 'poll-set') { // تصويت جديد (يوقف القديم)
    const q = String(b.q || '').trim().slice(0, 120), opts = (Array.isArray(b.opts) ? b.opts : []).map(x => String(x || '').trim().slice(0, 40)).filter(Boolean).slice(0, 4);
    if (q.length < 3 || opts.length < 2) return J({ err: 'bad' }, 400);
    const old = await PL.cur(ps); if (old){ const H = (await ps.get('poll-hist', { type: 'json' })) || []; H.unshift(Object.assign({}, old, { on: 0, c: await PL.counts(ps, old) })); await ps.setJSON('poll-hist', H.slice(0, 10)); }
    const p = { id: Date.now().toString(36), q, opts, on: 1, at: Date.now() }; await ps.setJSON('poll-cur', p); return J({ ok: true, poll: p }); }
  if (a === 'poll-on') { const p = await PL.cur(ps); if (!p) return J({}, 404); p.on = b.on ? 1 : 0; await ps.setJSON('poll-cur', p); return J({ ok: true }); }
  if (a === 'cfg') {
    const c = (await ps.get('site-cfg', { type: 'json' })) || {};
    if ('pin' in b){ const p = b.pin; if (p && typeof p === 'object' && String(p.t || '').trim()){ const h = String(p.h || '').trim().slice(0, 300); c.pin = { t: String(p.t).trim().slice(0, 60), s: String(p.s || '').trim().slice(0, 90), e: String(p.e || '📌').trim().slice(0, 4), h: /^(#\/|https:\/\/)/.test(h) ? h : '#/', until: /^\d{4}-\d{2}-\d{2}$/.test(p.until || '') ? p.until : undefined, at: Date.now() }; } else delete c.pin; }
    if (b.evAdd && typeof b.evAdd === 'object'){ const v = b.evAdd; if (/^\d{4}-\d{2}-\d{2}$/.test(v.date || '') && String(v.t || '').trim()){ const E = c.events = (c.events || []).filter(x => x.date >= new Date(Date.now() + 3 * 3600e3 - 30 * 864e5).toISOString().slice(0, 10));
      const ev = { id: v.id && E.some(x => x.id === v.id) ? String(v.id) : 'e' + Date.now().toString(36), t: String(v.t).trim().slice(0, 60), date: v.date, time: /^\d{2}:\d{2}$/.test(v.time || '') ? v.time : undefined, place: String(v.place || '').trim().slice(0, 50) || undefined, note: String(v.note || '').trim().slice(0, 140) || undefined, rem: v.rem ? 1 : 0 };
      const i = E.findIndex(x => x.id === ev.id); if (i >= 0) E[i] = ev; else E.push(ev); E.sort((x, y) => (x.date + (x.time || '')).localeCompare(y.date + (y.time || ''))); } }
    if (b.evDel){ c.events = (c.events || []).filter(x => x.id !== String(b.evDel)); }
    if (b.tx && typeof b.tx === 'object'){ const T = c.tx || {}; ['heroP','crsT','crsS','chT','chS','moreT','moreS'].forEach(k => { if (k in b.tx){ const v = String(b.tx[k] || '').trim().slice(0, 140); if (v) T[k] = v; else delete T[k]; } }); c.tx = T; }
    if (b.hide && typeof b.hide === 'object'){ const H = c.hide || {}; ['srch','about','more'].forEach(k => { if (k in b.hide){ if (b.hide[k]) H[k] = 1; else delete H[k]; } }); c.hide = H; }
    if ('banner' in b) { const t = String(b.banner || '').trim().slice(0, 140); if (t) c.banner = { t, tone: b.tone === 'warn' ? 'warn' : 'info', at: Date.now() }; else delete c.banner; }
    if ('prog' in b) { const p = b.prog;
      if (p && typeof p === 'object') { const tm = x => /^\d{2}:\d{2}$/.test(x || '') ? x : undefined;
        c.prog = { date: /^\d{4}-\d{2}-\d{2}$/.test(p.date || '') ? p.date : undefined, arrive: tm(p.arrive), end: tm(p.end), place: String(p.place || '').trim().slice(0, 40) || undefined, note: String(p.note || '').trim().slice(0, 100) || undefined }; }
      else delete c.prog; }
    await ps.setJSON('site-cfg', c); return J({ ok: true, cfg: c });
  }
  return J({}, 400);
};
