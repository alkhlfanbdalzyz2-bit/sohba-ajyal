// التقرير الأسبوعي لبو عمر (يوصل جهاز لوحة التحكم بس، كل جمعة ٨ بالليل) + تذكير مواعيد التقويم قبل بيوم
const { getStore } = require('@netlify/blobs');
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const kd = o => new Date(Date.now() + 3 * 3600e3 - (o || 0) * 864e5).toISOString().slice(0, 10);
async function report(){
  const vs = getStore('visits'), ss = getStore('suggest'), from = kd(6);
  const U = (await Promise.all((await vs.list({ prefix: 'u/' })).blobs.map(b => vs.get(b.key, { type: 'json' })))).filter(Boolean);
  const wk = U.filter(u => (u.d || []).some(d => d >= from)), away = U.filter(u => Date.now() - (u.l || 0) > 7 * 864e5);
  const top = wk.map(u => ({ n: u.n, k: (u.d || []).filter(d => d >= from).length })).sort((a, b) => b.k - a.k).slice(0, 3).map(x => String(x.n || '').split(' ').slice(0, 2).join(' '));
  let sug = 0; try { const S = (await ss.list({ prefix: 'm/' })).blobs; const cut = Date.now() - 7 * 864e5; for (const b of S){ const v = await ss.get(b.key, { type: 'json' }); if (v && v.t >= cut) sug++; } } catch(_){}
  const parts = ['👥 دخل ' + AR(wk.length) + ' من الشباب هالأسبوع'];
  if (top.length) parts.push('🌟 الأنشط: ' + top.join('، '));
  parts.push('📮 ' + AR(sug) + ' اقتراح جديد');
  if (away.length) parts.push('🔴 ' + AR(away.length) + ' غايبين أكثر من أسبوع');
  return { title: '📊 تقرير الصحبة الأسبوعي', body: parts.join(' · ') };
}
module.exports = { report, kd };
