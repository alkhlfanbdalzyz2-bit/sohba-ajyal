const { store, keyOf, vapid } = require('../lib/store');
const { send } = require('../lib/push');
const { okSub, tooMany, big } = require('../lib/guard');
exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: '' };
  if (tooMany(event, 'sub', 60)) return { statusCode: 429, body: '' };
  if (big(event, 8000)) return { statusCode: 413, body: '' };
  let sub; try { sub = JSON.parse(event.body || '{}'); } catch(_){ return { statusCode: 400, body: '' }; }
  if (!okSub(sub)) return { statusCode: 400, body: '' };
  const s = store(event), k = 'sub/' + keyOf(sub.endpoint);
  if (sub.test){ // إشعار تجربة لهالجهاز بس — مرة كل دقيقة
    const rec = await s.get(k, { type: 'json' }); if (!rec) return { statusCode: 404, body: '' };
    const tk = 'tst/' + keyOf(sub.endpoint), last = +(await s.get(tk)) || 0; if (Date.now() - last < 60000) return { statusCode: 429, body: '' };
    await s.set(tk, String(Date.now()));
    const st = await send(rec, JSON.stringify({ title: '🔔 تجربة الإشعارات', body: 'إذا طلع رقم على الجرس وعلى أيقونة الموقع، فكل شي شغال 👍', url: './', tag: 'test-' + Date.now() }), await vapid(s), 'https://wa.me/96597946974');
    return { statusCode: 200, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ok: true, st }) }; }
  if (sub.remove) await s.delete(k);
  else await s.setJSON(k, { endpoint: sub.endpoint, keys: { p256dh: String(sub.keys.p256dh).slice(0, 200), auth: String(sub.keys.auth).slice(0, 100) }, t: Date.now() });
  return { statusCode: 200, headers: { 'Content-Type': 'application/json' }, body: '{"ok":true}' };
};
