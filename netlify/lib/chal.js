// التحدي الأسبوعي (مثل رجال الفجر): إعداد التحدي + المشاركين (بدون أي بيانات غير الاسم اللي كتبه الشخص)
const { getStore } = require('@netlify/blobs');
const { times, kwNow } = require('./prayer');
const DEF = { id: 'fajr-1', t: 'رجال الفجر', from: '2026-11-26', days: 7, act: 'صليت الفجر بوقتها', win: 'day', desc: '' };
const cs = () => getStore('chal');
async function cur(s){ return (await s.get('cur', { type: 'json' })) || DEF; }
const dk = (y, m, d) => y + '-' + m + '-' + d;
function dayList(c){ const [y, m, d] = c.from.split('-').map(Number), out = [];
  for (let i = 0; i < c.days; i++){ const t = new Date(Date.UTC(y, m - 1, d + i)); out.push(dk(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate())); } return out; }
function state(c, ms){ const n = kwNow(ms), today = dk(n.y, n.m, n.d), L = dayList(c), idx = L.indexOf(today), t = times(n.y, n.m, n.d);
  const ts = k => { const a = k.split('-').map(Number); return Date.UTC(a[0], a[1] - 1, a[2]); }, bef = ts(today) < ts(L[0]);
  if (c.end) return { today, days: L, idx: -1, win: c.win === 'day' ? 'day' : 'fajr', open: false, early: 0, before: 0, ended: 1, fajr: t.fajr, dhuhr: t.dhuhr };
  return { today, days: L, idx, win: c.win === 'day' ? 'day' : 'fajr', open: idx >= 0 && n.h >= t.fajr && (c.win === 'day' || n.h < t.dhuhr), early: idx >= 0 && n.h < t.fajr ? 1 : 0, before: idx < 0 && bef ? 1 : 0, ended: idx < 0 && !bef ? 1 : 0, fajr: t.fajr, dhuhr: t.dhuhr }; }
// يُحسب اليوم فقط إذا انسجّل بعد أذان فجر نفس اليوم (أي تسجيل قبل الأذان ما ينحسب)
const fajrMs = k => { const a = k.split('-').map(Number); return Date.UTC(a[0], a[1] - 1, a[2]) - 3 * 3600e3 + times(a[0], a[1], a[2]).fajr * 3600e3; };
const has = (p, k) => !!(p && p.d && p.d[k] && (typeof p.d[k] !== 'number' || p.d[k] >= fajrMs(k)));
const th = tok => require('crypto').createHash('sha256').update('ch:' + tok).digest('hex').slice(0, 32);
async function people(s, c, all){ const { blobs } = await s.list({ prefix: 'p/' + c.id + '/' });
  return (await Promise.all(blobs.map(async b => { const v = await s.get(b.key, { type: 'json' }); return v && Object.assign({ h: b.key.split('/')[2] }, v); }))).filter(p => p && (all || !p.left)); }
module.exports = { DEF, cs, cur, dayList, state, th, people, has };
