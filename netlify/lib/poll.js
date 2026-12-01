// التصويت: تصويت واحد شغّال بكل وقت · بدون أسماء: كل جوال له بصمة رقم عشوائي
const crypto = require('crypto');
const th = t => /^[A-Za-z0-9_-]{16,64}$/.test(t || '') ? crypto.createHash('sha256').update('poll:' + t).digest('hex').slice(0, 32) : null;
async function cur(s){ return (await s.get('poll-cur', { type: 'json' })) || null; }
async function counts(s, p){ if (!p) return []; const c = (await s.get('poll-c/' + p.id, { type: 'json' })) || {}; return p.opts.map((_, i) => c[i] || 0); }
async function vote(s, p, tok, i){ const h = th(tok); if (!h || !p || !p.on || !(i >= 0 && i < p.opts.length)) return null;
  const vk = 'poll-v/' + p.id + '/' + h, old = await s.get(vk); const c = (await s.get('poll-c/' + p.id, { type: 'json' })) || {};
  if (old !== null && old !== undefined && old !== '' && +old !== i) c[+old] = Math.max(0, (c[+old] || 0) - 1);
  if (old === null || old === undefined || old === '' || +old !== i) c[i] = (c[i] || 0) + 1;
  await s.set(vk, String(i)); await s.setJSON('poll-c/' + p.id, c); return p.opts.map((_, k) => c[k] || 0); }
async function mine(s, p, tok){ const h = th(tok); if (!h || !p) return null; const v = await s.get('poll-v/' + p.id + '/' + h); return v === null || v === undefined || v === '' ? null : +v; }
module.exports = { cur, counts, vote, mine };
