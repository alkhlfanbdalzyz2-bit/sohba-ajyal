// دخول لوحة التحكم: قفل بعد محاولات غلط، ورمز جديد يتغيّر من اللوحة وينحفظ مشفّر (scrypt) بقاعدة البيانات، مو بالكود
const crypto = require('crypto');
// بصمة الرمز القديم. المستودع عام، فأول ما يتغيّر الرمز من اللوحة ما عاد تنفع
const LEGACY = 'ec8ba1457c7f0046ac9afbcde66cbf4bd48ad3f102e254bcaf38f86010264a0b';
const MAX = 10, WIN = 15 * 60000;
const sha = (x) => crypto.createHash('sha256').update(String(x)).digest('hex');
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const scrypt = (k, s) => new Promise((ok, no) => crypto.scrypt(k, s, 32, (e, b) => (e ? no(e) : ok(b.toString('hex')))));
let cache = ''; // آخر رمز صح بهالنسخة من الخادم، عشان ما نعيد التشفير مع كل طلب
async function valid(ps, key) {
  if (!key || key.length > 200) return false;
  const rec = await ps.get('admin-auth', { type: 'json' });
  if (!rec) return same(sha(key), LEGACY);
  const c = rec.h + sha(key); if (cache && same(cache, c)) return true;
  if (!same(await scrypt(key, rec.s), rec.h)) return false;
  cache = c; return true;
}
async function check(ps, event) {
  const h = event.headers || {}, key = String(h['x-key'] || h['X-Key'] || '');
  const fk = 'adm-fail/' + sha('f:' + (h['x-nf-client-connection-ip'] || 'x')).slice(0, 24), t = Date.now();
  const f = await ps.get(fk, { type: 'json' }), live = f && t - f.t < WIN;
  if (live && f.n >= MAX) return 'locked';
  if (await valid(ps, key)) { if (f) await ps.delete(fk); return 'ok'; }
  if (key) { await ps.setJSON(fk, { t: live ? f.t : t, n: (live ? f.n : 0) + 1 }); console.warn('ADMIN_DENIED ' + ((live ? f.n : 0) + 1)); }
  return 'no';
}
async function setKey(ps, k) {
  k = String(k || '').trim(); if (k.length < 10 || k.length > 100) return false;
  const s = crypto.randomBytes(16).toString('hex'); await ps.setJSON('admin-auth', { s, h: await scrypt(k, s), at: Date.now() }); return true;
}
module.exports = { check, setKey, valid };
