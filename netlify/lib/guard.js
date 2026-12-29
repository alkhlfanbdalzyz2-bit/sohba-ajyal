// خوادم الإشعارات المعروفة فقط (قوقل، أبل، موزيلا، مايكروسوفت): غيرها ممكن يستغل خادمنا لإرسال طلبات لأي عنوان
const PUSH_HOSTS = /^(fcm\.googleapis\.com|android\.googleapis\.com|jmt17\.google\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)+notify\.windows\.com)$/;
function okSub(s) {
  try {
    const u = new URL(s.endpoint), n = (x) => (typeof x === 'string' && x.length < 200 ? Buffer.from(x, 'base64url').length : 0);
    return typeof s.endpoint === 'string' && s.endpoint.length <= 1000 && u.protocol === 'https:' && !u.port && !u.username && !u.password && PUSH_HOSTS.test(u.hostname) && n(s.keys.p256dh) === 65 && n(s.keys.auth) === 16;
  } catch (_) { return false; }
}
// حد للطلبات من نفس العنوان بالدقيقة (بذاكرة الخادم بس، ما نخزن أي عنوان)
const hits = new Map();
function tooMany(event, name, max, ms) {
  const h = (event && event.headers) || {}, ip = h['x-nf-client-connection-ip'] || h['client-ip'] || '';
  if (!ip) return false;
  const k = name + '|' + ip, t = Date.now(), r = hits.get(k);
  if (hits.size > 5000) hits.clear();
  if (!r || t - r.t > (ms || 60000)) { hits.set(k, { t, n: 1 }); return false; }
  return ++r.n > max;
}
const big = (event, max) => String((event && event.body) || '').length > max;
module.exports = { okSub, tooMany, big };
