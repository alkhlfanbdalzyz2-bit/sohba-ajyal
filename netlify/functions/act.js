// نشاط صفحتي لكل شاب (باسمه اللي اختاره) — عشان المشرفين يعرفون المهتمين ويشجعونهم
// يتخزن: act/<تاريخ>/<رمز الجهاز> = { n: الاسم, r: الصفة, k: { نوع: عدد } }
const { getStore, connectLambda } = require('@netlify/blobs');
const crypto = require('crypto');
const KINDS = ['wrd','hfz','adk','tsk','zad','read','open','srch','mem','ntf','vid'];
const { tooMany, big } = require('../lib/guard');
exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: '' };
  if (tooMany(event, 'act', 300)) return { statusCode: 429, body: '' };
  if (big(event, 4000)) return { statusCode: 413, body: '' };
  let b; try { b = JSON.parse(event.body || '{}'); } catch(_){ return { statusCode: 400, body: '' }; }
  try { connectLambda(event); } catch(_){}
  const t = String(b.t || ''), n = String(b.n || '').trim().slice(0, 40), k = String(b.k || '');
  if (!/^[A-Za-z0-9]{16,64}$/.test(t) || n.length < 2 || KINDS.indexOf(k) < 0) return { statusCode: 400, body: '' };
  const s = getStore('visits'), d = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10), dev = crypto.createHash('sha256').update(t).digest('hex').slice(0, 24);
  const key = 'act/' + d + '/' + dev, o = (await s.get(key, { type: 'json' })) || { k: {} };
  o.n = n; o.r = String(b.r || '').slice(0, 20); o.k[k] = Math.min(999, (o.k[k] || 0) + 1); o.at = Date.now();
  // ملف الشاب: أول وآخر دخول، أيام الدخول (آخر ٦٠ يوم)، مثبّت الموقع؟ مفعّل الإشعارات؟ — بدون أي بيانات صلاة أو اقتراحات
  const uk = 'u/' + dev, u = (await s.get(uk, { type: 'json' })) || { f: Date.now(), d: [] };
  u.n = n; u.r = o.r; u.l = Date.now(); if (u.d.indexOf(d) < 0){ u.d.push(d); u.d = u.d.slice(-60); }
  if (b.pwa !== undefined) u.pwa = b.pwa ? 1 : 0; if (b.pu !== undefined) u.pu = b.pu ? 1 : 0; u.c = Math.min(99999, (u.c || 0) + 1);
  await Promise.all([s.setJSON(key, o), s.setJSON(uk, u)]);
  return { statusCode: 204, body: '' };
};
