// أوقات الآيات داخل تسجيل السورة الكاملة (mp3quran ayat_timing) لقرّاء محددين — تنجاب مرة وتنحفظ
const { getStore, connectLambda } = require('@netlify/blobs');
const READS = { 259: 'ahmad-nufais/r1', 123: 'mishary-alafasy/r1', 92: 'yasser-dosari/r1', 86: 'nasser-qatami/r1', 12: 'idrees-abkar/r1', 20: 'khalid-jalil/r1',
  245: 'mansour-salimi/r1', 81: 'fares-abbad/r1', 273: 'haitham-dukhain/r1', 30: 'saad-ghamdi/r1', 54: 'abdulrahman-sudais/r1', 112: 'muhammad-minshawi/r1', 118: 'mahmoud-husary/r1', 53: 'abdulbasit-abdulsamad/r3',
  4: 'abubakr-shatri/r1', 5: 'ahmad-ajmi/r1', 31: 'saud-shuraim/r1', 43: 'salah-budair/r1', 46: 'salah-bukhatir/r1', 49: 'abdulbari-thubaiti/r1', 60: 'abdullah-basfar/r1', 62: 'abdullah-juhani/r1', 74: 'ali-hudhaifi/r1', 76: 'ali-jaber/r1', 106: 'muhammad-tablawi/r1', 109: 'muhammad-ayyub/r1', 139: 'majed-zamil/r1', 159: 'khalid-mohanna/r1', 181: 'jamaan-osaimi/r1', 217: 'bandar-baleela/r1', 225: 'abdulrahman-oosi/r1', 232: 'ibrahim-dosari/r2', 236: 'abdulrahman-majed/r1', 244: 'abdullah-khalaf/r1', 250: 'muhammad-bukhait/r1', 265: 'ahmad-deeban/r1', 282: 'abdulaziz-turki/r1', 21: 'khalid-qahtani/r1', 89: 'hani-rifai/r1', 314: 'anas-emadi/r1', 10905: 'hassan-daghriri/r1' };
const J = (o, c, cache) => ({ statusCode: c || 200, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': cache ? 'public, max-age=2592000' : 'no-store', 'Netlify-CDN-Cache-Control': cache ? 'public, max-age=31536000, durable' : 'no-store' }, body: JSON.stringify(o) });
exports.handler = async (event) => {
  try { connectLambda(event); } catch(_){}
  const q = event.queryStringParameters || {}, s = parseInt(q.s, 10), r = parseInt(q.r || '259', 10);
  if (!(s >= 1 && s <= 114) || !READS[r]) return J({ err: 'bad' }, 400);
  const src = 'https://cdn.mp3quran.net/audio/' + READS[r] + '/' + String(s).padStart(3, '0') + '.mp3';
  if (q.full) return J({ s, read: r, src, t: [] }, 200, 1); // سورة كاملة: يكفي رابط الملف
  const st = getStore('media'), key = 'ayt/' + r + '/' + s;
  let t = await st.get(key, { type: 'json' });
  if (!t) {
    try {
      const res = await fetch('https://mp3quran.net/api/v3/ayat_timing?surah=' + s + '&read=' + r, { headers: { 'User-Agent': 'sohba-ajyal' } });
      if (!res.ok) return J({ err: 'up', st: res.status }, 502);
      const d = await res.json(), L = Array.isArray(d) ? d : (d.data || d.ayat || []);
      t = L.map(a => [+a.ayah, +a.start_time, +a.end_time]).filter(a => a.every(Number.isFinite));
      if (!t.length) return J({ err: 'empty' }, 502);
      await st.setJSON(key, t);
    } catch (e) { console.log('ayt fail', r, s, String(e)); return J({ err: 'fetch' }, 502); }
  }
  return J({ s, read: r, src, t }, 200, 1);
};
