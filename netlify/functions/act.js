// نشاط صفحتي لكل شاب (باسمه اللي اختاره) — عشان المشرفين يعرفون المهتمين ويشجعونهم
// يتخزن: act/<تاريخ>/<رمز الجهاز> = { n: الاسم, r: الصفة, k: { نوع: عدد } }
const { getStore, connectLambda } = require('@netlify/blobs');
const crypto = require('crypto');
const KINDS = ['wrd','hfz','adk','tsk','zad','read','open'];
exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: '' };
  let b; try { b = JSON.parse(event.body || '{}'); } catch(_){ return { statusCode: 400, body: '' }; }
  try { connectLambda(event); } catch(_){}
  const t = String(b.t || ''), n = String(b.n || '').trim().slice(0, 40), k = String(b.k || '');
  if (!/^[A-Za-z0-9]{16,64}$/.test(t) || n.length < 2 || KINDS.indexOf(k) < 0) return { statusCode: 400, body: '' };
  const s = getStore('visits'), d = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10), dev = crypto.createHash('sha256').update(t).digest('hex').slice(0, 24);
  const key = 'act/' + d + '/' + dev, o = (await s.get(key, { type: 'json' })) || { k: {} };
  o.n = n; o.r = String(b.r || '').slice(0, 20); o.k[k] = Math.min(999, (o.k[k] || 0) + 1); o.at = Date.now();
  await s.setJSON(key, o);
  return { statusCode: 204, body: '' };
};
