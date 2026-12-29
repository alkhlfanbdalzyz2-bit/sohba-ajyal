const { getStore, connectLambda } = require('@netlify/blobs');
const crypto = require('crypto');
// صندوق الاقتراحات: نحفظ نص الرسالة ووقتها + بصمة رقم سري عشوائي من جوال المرسل (عشان يوصله الرد) — بدون اسم أو رقم أو IP
const { tooMany, big } = require('../lib/guard');
exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: '' };
  if (tooMany(event, 'sug', 15)) return { statusCode: 429, body: '' };
  if (big(event, 20000)) return { statusCode: 413, body: '' };
  let b; try { b = JSON.parse(event.body || '{}'); } catch(_){ return { statusCode: 400, body: '' }; }
  if (b.hp) return { statusCode: 200, body: '{"ok":true}' };
  const m = String(b.m || '').replace(/\s+$/,'').trim();
  if (m.length < 2 || m.length > 1500) return { statusCode: 400, body: '' };
  const tok = String(b.tok || '');
  const th = /^[A-Za-z0-9_-]{16,64}$/.test(tok) ? crypto.createHash('sha256').update(tok).digest('hex') : null;
  try { connectLambda(event); } catch(_){}
  const s = getStore('suggest'), t = Date.now();
  const rec = { m, t }; if (th) rec.th = th;
  const ep = String(b.ep || ''); if (th && /^https:\/\//.test(ep) && ep.length < 1000) rec.pk = require('../lib/store').keyOf(ep);
  await s.setJSON('m/' + t + '-' + Math.random().toString(36).slice(2, 8), rec);
  console.log('SUG ' + JSON.stringify({ m, t }));
  try { await require('../lib/adminpush').notifyAdmins(event, '📮 اقتراح جديد', m.length > 110 ? m.slice(0, 110) + '…' : m, 'https://sohba-admin.netlify.app/?s=sug', 'sug-' + t); } catch(_){}
  return { statusCode: 200, headers: { 'Content-Type': 'application/json' }, body: '{"ok":true}' };
};
