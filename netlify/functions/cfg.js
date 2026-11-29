// إعدادات الموقع اللي يتحكم فيها بو عمر من لوحة التحكم بدون نشر
const { getStore, connectLambda } = require('@netlify/blobs');
exports.handler = async (event) => {
  try { connectLambda(event); } catch(_){}
  const c = (await getStore('push').get('site-cfg', { type: 'json' })) || {};
  try { c.media = await require('../lib/media').pub(); } catch(_){}
  // آخر الإشعارات اللي انرسلت للكل (عشان اللي فاته إشعار يشوفه من الجرس)
  try { const L = (await getStore('push').get('admin-log', { type: 'json' })) || []; c.news = L.filter(x => x && x.title && (x.sent > 0 || x.sched) && !/^adm-|test/.test(x.tag || '')).slice(0, 15).map(x => ({ t: x.title, b: x.body || '', u: x.url || '', at: x.at || 0 })); } catch(_){}
  return { statusCode: 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=30' }, body: JSON.stringify(c) };
};
