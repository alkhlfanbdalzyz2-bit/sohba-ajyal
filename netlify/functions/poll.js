// التصويت للشباب: يجيب التصويت الشغّال + صوتي + النتائج (بعد ما أصوّت)، ويسجّل الصوت
const { store } = require('../lib/store');
const P = require('../lib/poll');
const J = (c, o) => ({ statusCode: c, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, body: JSON.stringify(o) });
const { tooMany, big } = require('../lib/guard');
exports.handler = async (event) => {
  if (tooMany(event, 'poll', 300)) return J(429, {});
  if (big(event, 4000)) return J(413, {});
  const s = store(event), p = await P.cur(s);
  if (event.httpMethod === 'POST') { let b = {}; try { b = JSON.parse(event.body || '{}'); } catch(_){ return J(400, {}); }
    if (!p || !p.on || b.id !== p.id) return J(409, { err: 'closed' });
    const c = await P.vote(s, p, String(b.t || ''), +b.i); if (!c) return J(400, {});
    return J(200, { ok: true, my: +b.i, c }); }
  if (!p) return J(200, { poll: null });
  const t = String((event.queryStringParameters || {}).t || ''), my = await P.mine(s, p, t);
  return J(200, { poll: { id: p.id, q: p.q, opts: p.opts, on: !!p.on }, my, c: my !== null || !p.on ? await P.counts(s, p) : null });
};
