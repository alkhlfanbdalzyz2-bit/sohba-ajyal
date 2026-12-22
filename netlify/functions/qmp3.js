// تحميل مقطع قرآن MP3: قارئ + سورة + من آية لين آية (من تسجيل mp3quran الكامل، مقصوص بأوقات الآيات)
const { getStore, connectLambda } = require('@netlify/blobs');
const { cut } = require('../lib/mp3cut');
const AYT = require('./ayt');
const MAX = 4.3 * 1024 * 1024; // حد حجم الرد بنتلفاي
const { tooMany } = require('../lib/guard');
exports.handler = async (event) => {
  if (tooMany(event, 'qmp3', 30)) return { statusCode: 429, body: '' };
  try { connectLambda(event); } catch(_){}
  const q = event.queryStringParameters || {}, r = parseInt(q.r, 10), s = parseInt(q.s, 10), a = parseInt(q.a, 10), b = parseInt(q.b || q.a, 10);
  if (!(s >= 1 && s <= 114 && a >= 1 && b >= a && b - a < 300)) return { statusCode: 400, body: 'bad' };
  // نجيب أوقات الآيات من نفس دالة ayt (تنحفظ بالـ blobs)
  const tr = await AYT.handler({ queryStringParameters: { s: String(s), r: String(r) }, blobs: event.blobs, headers: event.headers });
  if (tr.statusCode !== 200) return { statusCode: tr.statusCode, body: 'timing' };
  const d = JSON.parse(tr.body), A = d.t.find(x => x[0] === a), B = d.t.find(x => x[0] === b);
  if (!A || !B) return { statusCode: 404, body: 'ayah' };
  const mx = Math.max(...d.t.map(x => x[2])), k = mx / Math.max(1, d.t.length) > 200 ? 1000 : 1, t0 = A[1] / k, t1 = B[2] / k;
  if (t1 - t0 > 600) return { statusCode: 413, body: 'long' };
  let mp3;
  try { mp3 = await cut(d.src, t0, t1, MAX); } catch (e) { console.log('qmp3', r, s, a, b, String(e)); return { statusCode: String(e).includes('big') ? 413 : 502, body: String(e.message || e) }; }
  const name = encodeURIComponent('سورة-' + s + '-' + a + (b > a ? '-' + b : '') + '.mp3');
  return { statusCode: 200, isBase64Encoded: true, body: mp3.toString('base64'),
    headers: { 'Content-Type': 'audio/mpeg', 'Content-Length': String(mp3.length), 'Content-Disposition': "attachment; filename*=UTF-8''" + name,
      'Cache-Control': 'public, max-age=2592000', 'Netlify-CDN-Cache-Control': 'public, max-age=31536000, durable' } };
};
