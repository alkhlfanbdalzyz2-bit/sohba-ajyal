// تفضيلات التذكيرات لكل جهاز مشترك بالإشعارات (مربوطة بعنوان الإشعارات، بدون أي اسم)
const { store, keyOf } = require('../lib/store');
const { KEYS, TKEYS, eff } = require('../lib/remkeys');
const J = (c, o) => ({ statusCode: c, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, body: JSON.stringify(o) });
const { tooMany, big } = require('../lib/guard');
exports.handler = async (event) => {
  if (tooMany(event, 'rem', 200)) return J(429, {});
  if (big(event, 8000)) return J(413, {});
  let b = {}; if (event.httpMethod === 'POST') { try { b = JSON.parse(event.body || '{}'); } catch(_){ return J(400, {}); } }
  const ep = String(b.ep || (event.queryStringParameters || {}).e || '');
  if (!/^https:\/\//.test(ep) || ep.length > 1000) return J(400, {});
  const s = store(event), k = keyOf(ep);
  if (!(await s.get('sub/' + k))) return J(404, { err: 'nosub' });
  if (event.httpMethod === 'POST') {
    const p = {}; KEYS.forEach(x => { if (b.p && b.p[x]) p[x] = 1; });
    // أوقات يختارها الشخص (دقايق من نص الليل بتوقيت الكويت) — اللي ما يختاره يرجع للافتراضي
    const t = {}; TKEYS.forEach(x => { const v = b.t && b.t[x]; if (typeof v === 'string' && /^\d{1,2}:\d{2}$/.test(v)){ const [hh, mm] = v.split(':').map(Number); if (hh < 24 && mm < 60) t[x] = hh * 60 + mm; } });
    const old = (await s.get('pref/' + k, { type: 'json' })) || {}, keepT = b.t === undefined ? (old.t || {}) : t;
    const rec = Object.assign({ v: 2, k: KEYS }, p, { slv: 1, ov: 1 }); if (Object.keys(keepT).length) rec.t = keepT;
    await s.setJSON('pref/' + k, rec); // v:2 = الشخص اختار بنفسه
    try { const ix = (await s.get('pref-t', { type: 'json' })) || {}; if (Object.keys(keepT).length) ix[k] = keepT; else delete ix[k]; await s.setJSON('pref-t', ix); } catch(_){}
    return J(200, { ok: true, p, t: keepT });
  }
  const pr = await s.get('pref/' + k, { type: 'json' });
  return J(200, { p: eff(pr), t: (pr && pr.t) || {} });
};
