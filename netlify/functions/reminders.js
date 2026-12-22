// يشتغل بروحه كل ١٠ دقايق: يرسل التذكيرات اللي اختارها كل شخص بوقتها (حسب مواقيت الصلاة بالكويت)
const { store, vapid } = require('../lib/store');
const { send } = require('../lib/push');
const { broadcast } = require('../lib/broadcast');
const RK = require('../lib/remkeys');
const { times, kwNow } = require('../lib/prayer');
const ZAD = require('../lib/zad');
// زادك اليوم: «سورة X» + حديث اليوم (يتقصّ إذا طويل)
let PINV = null; // فيديو مثبّت لليوم (ينذكر بإشعار الزاد)
function zadMsg(){ const z = ZAD.today(), h = z.h; let t = h[0]; if (t.length > 120){ t = t.slice(0, 120); t = t.slice(0, t.lastIndexOf(' ')) + '…'; }
  if (PINV) return { title: '📖 زادك اليوم + 🎬 فيديو جديد', body: 'آية اليوم من سورة ' + z.a[4] + ' وحديث اليوم، ومعاهم فيديو «' + PINV.t.split('|')[0].trim() + '»' + (PINV.t.includes('|') ? (n => ' ' + (n.startsWith('ال') ? 'لل' + n.slice(2) : 'ل' + n))(PINV.t.split('|')[1].trim()) : '') + ' 🤍', url: './#/me' };
  return { title: '📖 زادك اليوم', body: 'آية اليوم من سورة ' + z.a[4] + '، وحديث اليوم: ' + (h[2] ? t : '«' + t + '»') + ' 🤍', url: './#/me' }; }
// فيديوهات تنضاف للمكتبة تلقائياً (d = يوم يكون فيه «فيديو اليوم»)
const SEEDV = [{ y: 'yrSdVsbPlBw', t: 'كيف يحبنا الله ونحبه | الشيخ فهد واصل المطيري', d: '2026-12-01' }];
async function seedVids(ps, day){ const c = (await ps.get('site-cfg', { type: 'json' })) || {}, V = c.vids = c.vids || []; let ch = false;
  for (const v of SEEDV){ if (!V.some(x => x.y === v.y)){ V.push({ y: v.y, t: v.t, d: v.d, at: Date.now() }); ch = true; } }
  // شريط تنبيه ينحط مرة وحدة (بعدها يتحكم فيه بو عمر من اللوحة)
  const BANS = [{ id: 'ban-fbh', t: '🎥 جاري رفع تغطية رحلة «فبهداهم اقتده» 🔥 ترقّبوها قريب!' }, { id: 'ban-fbh2', t: '🎥 جاري رفع تغطية رحلة «فبهداهم اقتده» 🔥' }, { id: 'ban-fbh3', t: '🎥 تغطية رحلة «فبهداهم اقتده» بتنزل بالذكريات ← كورس على خطاه ﷺ ← الرحلة الختامية' }];
  c.seeded = c.seeded || []; for (const b of BANS){ if (!c.seeded.includes(b.id)){ c.banner = { t: b.t, tone: 'info', at: Date.now() }; c.seeded.push(b.id); ch = true; } }
  if (!c.seeded.includes('poll-notif')){ c.seeded.push('poll-notif'); ch = true;
    if (!(await ps.get('poll-cur'))) await ps.setJSON('poll-cur', { id: 'notif1201', q: 'شرايك بالإشعارات؟', opts: ['🔥 مفيدة وأبي أكثر', '👍 زينة جذي', '😅 كثيرة شوي', '🔕 مزعجة'], on: 1, at: Date.now() }); }
  if (ch) await ps.setJSON('site-cfg', c);
  PINV = V.find(x => x.d === day && !x.arc) || null; }
// تذكير الصلوات (وقت الأذان) — نص يتغيّر كل يوم
const SLN = { sl_fajr: 'الفجر', sl_dhuhr: 'الظهر', sl_asr: 'العصر', sl_maghrib: 'المغرب', sl_isha: 'العشاء' };
const SLB = ['اترك ما بيدك، فالصلاة أولى 🤍', 'سُئل ﷺ: أيّ العمل أحبّ إلى الله؟ قال: «الصلاة على وقتها» 🤍', 'أدركِ الجماعة 🕌 «صلاة الجماعة أفضل من صلاة الفذّ بسبعٍ وعشرين درجة»'];
function slMsg(k, day){ const b = k === 'sl_fajr' ? 'حيّ على الصلاة 💪 «من صلّى الصبح فهو في ذمة الله»، ولا تنسَ ركعتي السنة' : k === 'sl_asr' ? '«من صلّى البردين دخل الجنة» 🤍 حافظ على الفجر والعصر' : SLB[(day + ['sl_dhuhr', 'sl_maghrib', 'sl_isha'].indexOf(k)) % SLB.length];
  return { title: (k === 'sl_fajr' ? '🌅' : '🕌') + ' أذان ' + SLN[k], body: b, url: './?slt=1#/me' }; }
// الصلاة على النبي ﷺ: مرتين باليوم (١ ظهرًا و٨ مساءً) والنص يتغيّر كل مرة
const SALW = ['«من صلّى عليّ واحدةً صلّى الله عليه عشرًا»', 'اللهم صلِّ وسلّم على نبينا محمد، ثوانٍ تملأ بها ميزانك', 'عطّر لسانك بالصلاة على النبي ﷺ', 'في طريقك أو انتظارك، أكثِر من الصلاة على النبي ﷺ'];
const salMsg = (day, sh) => ({ title: '🤍 صلِّ على النبي ﷺ', body: SALW[(day * 2 + (sh >= 20 ? 1 : 0)) % SALW.length], url: './' });
// صيام الاثنين والخميس: العنوان باسم اليوم
const siyMsg = (dow) => ({ title: '🌙 غدًا ' + (dow === 0 ? 'الاثنين' : 'الخميس'), body: 'يومٌ تُعرض فيه الأعمال 🤍 انوِ الصيام، ولا تنسَ السحور', url: './' });
const R = {
  fajr:     { title: '🌅 أذان الفجر', body: 'حيّ على الصلاة 💪 «من صلّى الصبح فهو في ذمة الله»، ولا تنسَ ركعتي السنة', url: './#/me' },
  duha:     { title: '🌤️ صلاة الضحى', body: 'ركعتان تُجزئان عن صدقة كل مفصل في جسدك 🤍 «ويُجزئ من ذلك ركعتان يركعهما من الضحى»', url: './#/me' },
  sabah:    { title: '☀️ أذكار الصباح', body: 'دقائق تحصّن بها يومك كله 🤍', url: './#/adhkar/sabah' },
  masa:     { title: '🌇 أذكار المساء', body: 'اختم نهارك محصّنًا بذكر الله 🤍', url: './#/adhkar/masa' },
  kahf:     { title: '📖 يوم الجمعة', body: 'اقرأ سورة الكهف، وأكثِر من الصلاة على النبي ﷺ 🤍', url: './' },
  istijaba: { title: '🤲 آخر ساعة من يوم الجمعة', body: 'فيه ساعة لا يُردّ فيها الدعاء، ومن أرجاها آخر ساعة قبل المغرب 🤍', url: './' },
  siyam:    { title: '🌙 صيام الغد', body: 'يومٌ تُعرض فيه الأعمال 🤍 انوِ الصيام، ولا تنسَ السحور', url: './' },
  witr:     { title: '🌙 الثلث الأخير من الليل', body: 'ينزل ربنا الآن إلى السماء الدنيا فيقول: «من يدعوني فأستجيب له» 🤍', url: './#/me' },
  salawat:  { title: '🤍 صلِّ على النبي ﷺ', body: '«من صلّى عليّ واحدةً صلّى الله عليه عشرًا»', url: './' },
  wird:     { title: '📖 وردك اليوم', body: 'صفحة واحدة بركة في يومك 🤍 «أحبّ الأعمال إلى الله أدومها وإن قلّ»', url: './#/me/wird' },
  nawm:     { title: '🛏️ قبل النوم', body: 'أوتر قبل أن تنام، واقرأ أذكار النوم وآية الكرسي 🤍 تصبح على خير', url: './#/adhkar/nawm' }
};
// إشعارات لمرة وحدة بوقت محدد (للكل، بدون تفضيلات)
const ONCE = [ // تذكير الورد: نسخة اليوم للتأكد إنه شغال (والتذكير اليومي يبدأ من باجر ١١ الصبح)
  { id: 'fbh-full-1205', date: '2026-12-05', h: 22, title: '🎥 الرحلة الختامية «فبهداهم اقتده»', body: 'تم رفع ٥٩ صورة و١٧٠ فيديو 🔥 شوفوها بكورس على خطاه ﷺ', url: './#/khutah/trip' },
  { id: 'chal-end-1202', date: '2026-12-02', h: 19.5, title: '🏆 انتهى تحدي رجال الفجر', body: 'شكرًا لكل من شاركنا 🤍 وترقّبوا التحدي القادم 🔥', url: './#/challenge' },
  { id: 'upd-full-1201', date: '2026-12-01', h: 22.5, title: 'تحديث شامل 🔥', body: 'تم تحديث الموقع بالكامل، تصفحوا واستمتعوا، ونستقبل اقتراحاتكم لتطوير صحبتكم وموقعكم 🌹', url: './#/' },
  { id: 'poll-ann-1201', date: '2026-12-01', h: 19.5, title: '📊 نبي رأيك!', body: 'الإشعارات مفيدة لك ولا كثيرة؟ صوّت بضغطة وحدة 🤍', url: './#/' },
  { id: 'slt-ann-1201', date: '2026-12-01', h: 18, title: '🕌 ميزة جديدة: تذكير الصلوات', body: 'تبي يوصلك تنبيه وقت أذان كل صلاة؟ شغّله من صفحتي ← الإشعارات، واختار الصلوات اللي تبيها 🤍', url: './#/me/rem' },
  { id: 'rain-1201', date: '2026-12-01', h: 16.5, title: '🌧️ اللهم صيّباً نافعاً', body: 'كان ﷺ إذا رأى المطر قال: «اللهم صيّباً نافعاً» 🤍 قولها، وادعُ بما تحب، فالدعاء وقت المطر مستجاب', url: './' },
  { id: 'fbh-cov-1201', date: '2026-12-01', h: 11.5, title: '🎥 تغطية «فبهداهم اقتده» 🔥', body: 'جاري رفع تغطية الرحلة الختامية ترقبوا🔥', url: './' },
  { id: 'wird-ann-1201', date: '2026-12-01', h: 10.5, title: '📖 تذكير جديد: وردك اليومي', body: 'من اليوم يوصلك تذكير بوردك من القرآن كل يوم الساعة ١١ الصبح 🤍 وتقدر تغيّر وقته من صفحتي ← الإشعارات', url: './#/me/rem' },
  { id: 'wird-1130', date: '2026-11-30', h: 10, title: '📖 وردك من القرآن', body: 'قال ﷺ: «اقرؤوا القرآن فإنه يأتي يوم القيامة شفيعًا لأصحابه» 🤍', url: './#/me/wird' }
];
async function runOnce(s, n, date){ const out = [];
  for (const o of ONCE){ if (o.date !== date || n.h < o.h || n.h >= o.h + 3) continue;
    const mark = 'rem-sent/once/' + o.id; if (await s.get(mark)) continue;
    if (o.after){ const pm = 'rem-sent/once/' + o.after; if (!(await s.get(pm)) || (await s.get(pm + '/v2'))) continue; } // التصحيح بس إذا انرسلت النسخة القديمة
    await s.set(mark, '1'); if (!o.after) await s.set(mark + '/v2', '1');
    const r = await broadcast(s, JSON.stringify({ title: o.title, body: o.body, url: o.url, tag: 'once-' + o.id }));
    const log = (await s.get('admin-log', { type: 'json' })) || []; log.unshift({ title: o.title, body: o.body, url: o.url, tag: 'once-' + o.id, at: Date.now(), sent: r.sent, sched: 1 }); await s.setJSON('admin-log', log.slice(0, 40));
    out.push(r); }
  return out; }
async function runSched(s){
  const { blobs } = await s.list({ prefix: 'sched/' }); const out = [];
  for (const b of blobs){ const it = await s.get(b.key, { type: 'json' }); if (!it || it.at > Date.now()) continue;
    await s.delete(b.key); const tag = 'sch-' + it.at;
    const r = await broadcast(s, JSON.stringify({ title: it.title, body: it.body, url: it.url, tag }));
    const log = (await s.get('admin-log', { type: 'json' })) || []; log.unshift({ title: it.title, body: it.body, url: it.url, tag, at: Date.now(), sent: r.sent, sched: 1 }); await s.setJSON('admin-log', log.slice(0, 40));
    out.push(r); }
  return out;
}
// تذكيرات بأوقات اختارها الشخص بنفسه (فهرس pref-t: مفتاح الجهاز ← { نوع: دقيقة من اليوم })
async function runCustom(s, n, date, TIX){
  const now = n.h * 60, keys = Object.keys(TIX); let v = null, sent = 0;
  for (const uk of keys){ const tm = TIX[uk] || {};
    for (const K of Object.keys(tm)){ const m = tm[K];
      if (!(now >= m && now < m + 30) || (K === 'kahf' && n.dow !== 5) || (K === 'wird' && date === '2026-11-30') || !R[K] || K === 'zad') continue;
      const mark = 'rem-sent/u/' + uk + '/' + K + '/' + date; if (await s.get(mark)) continue;
      const pr = await s.get('pref/' + uk, { type: 'json' }); if (!RK.on(pr, K)) continue;
      const sub = await s.get('sub/' + uk, { type: 'json' }); if (!sub) continue;
      await s.set(mark, '1'); v = v || await vapid(s);
      const r = K === 'siyam' ? siyMsg(n.dow) : R[K];
      const st = await send(sub, JSON.stringify({ title: r.title, body: r.body, url: r.url, tag: 'rem-' + K }), v, 'https://wa.me/96597946974');
      if (st === 404 || st === 410) await s.delete('sub/' + uk); else if (st >= 200 && st < 300) sent++;
    } }
  return sent; }
exports.handler = async (event) => {
  try { await runSched(store(event)); } catch(_){}
  const n = kwNow(), t = times(n.y, n.m, n.d), date = n.y + '-' + n.m + '-' + n.d;
  try { await seedVids(store(event), n.y + '-' + String(n.m).padStart(2, '0') + '-' + String(n.d).padStart(2, '0')); } catch(e){ console.log('seedv', String(e)); }
  try { if (n.y === 2026 && n.m === 12 && n.d === 2){ const CH = require('../lib/chal'), chs = CH.cs(); if (!(await chs.get('end-once-1202'))){ const c = await CH.cur(chs); if (!c.end){ c.end = Date.now(); await chs.setJSON('cur', c); } await chs.set('end-once-1202', '1'); } } } catch(e){ console.log('chal end', String(e)); } // إنهاء تحدي رجال الفجر اليوم بطلب بو عمر
  // التقرير الأسبوعي: الجمعة ٨ بالليل لجهاز بو عمر بس
  try { if (n.dow === 5 && n.h >= 20 && n.h < 21){ const ps = store(event), mk = 'rem-sent/wk/' + date; if (!(await ps.get(mk))){ await ps.set(mk, '1'); const W = require('../lib/weekly'), r = await W.report(); await require('../lib/adminpush').notifyAdmins(event, r.title, r.body, 'https://sohba-admin.netlify.app/', 'adm-wk'); } } } catch(e){ console.log('weekly', String(e)); }
  // تذكير مواعيد التقويم: قبل الموعد بيوم الساعة ٨ بالليل (للموعد اللي مفعّل له التذكير)
  try { if (n.h >= 20 && n.h < 21){ const ps = store(event), c = (await ps.get('site-cfg', { type: 'json' })) || {}, tmr = require('../lib/weekly').kd(-1);
    for (const ev of (c.events || [])){ if (!ev.rem || ev.date !== tmr) continue; const mk = 'rem-sent/ev/' + ev.id; if (await ps.get(mk)) continue; await ps.set(mk, '1');
      const tm = /^\d{2}:\d{2}$/.test(ev.time || '') ? (() => { const [h, m] = ev.time.split(':').map(Number); return '🕐 الساعة ' + ((h % 12) || 12) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' صباحًا' : ' مساءً'); })() : '';
      const body = [tm, ev.place ? '📍 ' + ev.place : ''].filter(Boolean).join(' · ') + (tm || ev.place ? '، ' : '') + 'نلقاكم هناك 🤍';
      const r = await broadcast(ps, JSON.stringify({ title: '📅 غدًا: ' + ev.t, body, url: './#/calendar', tag: 'ev-' + ev.id }));
      const log = (await ps.get('admin-log', { type: 'json' })) || []; log.unshift({ title: '📅 غدًا: ' + ev.t, body, url: './#/calendar', tag: 'ev-' + ev.id, at: Date.now(), sent: r.sent, sched: 1 }); await ps.setJSON('admin-log', log.slice(0, 40)); } } } catch(e){ console.log('ev rem', String(e)); }
  try { await runOnce(store(event), n, n.y + '-' + String(n.m).padStart(2, '0') + '-' + String(n.d).padStart(2, '0')); } catch(e){ console.log('once err', String(e)); }
  let TIX = {}; try { TIX = (await store(event).get('pref-t', { type: 'json' })) || {}; await runCustom(store(event), n, date, TIX); } catch(e){ console.log('custom err', String(e)); }
  // dow: 0 الأحد ... 5 الجمعة
  const due = [];
  const win = (h) => n.h >= h && n.h < h + 0.5; // نافذة نص ساعة عشان لو تأخر التشغيل
  if (win(t.fajr)) due.push('sl_fajr'); // سنة الفجر صارت داخل إشعار أذان الفجر
  if (win(t.dhuhr)) due.push('sl_dhuhr');
  if (win(t.asr)) due.push('sl_asr');
  if (win(t.maghrib)) due.push('sl_maghrib');
  if (win(t.isha)) due.push('sl_isha');
  if (win(t.fajr + 0.5)) due.push('sabah');
  if (win((t.sunrise + t.dhuhr) / 2)) due.push('duha');
  if (win(t.asr + 0.5)) due.push('masa');
  if (n.dow === 5 && win(9)) due.push('kahf');
  if (n.dow === 5 && win(t.maghrib - 1)) due.push('istijaba');
  if ((n.dow === 0 || n.dow === 3) && win(21)) due.push('siyam');
  if (win(22.5)) due.push('nawm');
  if (win(11) && date !== '2026-11-30') due.push('wird'); // ورد القرآن: الساعة ١١ الصبح (يبدأ من ١ ديسمبر · ويقدر يغيّر وقته)
  // (زادك اليوم: انشال إشعاره بطلب بو عمر — يظل بصفحتي)
  if (false) due.push('zad'); // آية وحديث اليوم: الساعة ١٠ الصبح (ولو تأخر التشغيل يرسل أول ما يقدر لين ١٠ الليل، مرة باليوم)
  const sh = Math.floor(n.h); if ((sh === 13 || sh === 20) && n.h < sh + 0.5) due.push('salawat'); // مرتين باليوم: ١ ظهرًا و٨ مساءً
  const lastThird = t.fajr - (t.fajr + 24 - t.maghrib) / 3; // بداية الثلث الأخير (بعد نص الليل)
  if (win(lastThird)) due.push('witr');
  const chDue = win(t.fajr + 40/60); // تحدي رجال الفجر: بعد الأذان بـ٤٠ دقيقة للمشاركين اللي ما سجّلوا يومهم
  const s = store(event), out = {};
  // يشتغل كل دقيقة عشان أوقات الصلاة والثلث الأخير تكون دقيقة — فنشيل اللي انرسل قبل ما نحمّل المشتركين
  const markOf = (k) => 'rem-sent/' + k + '/' + date + (k === 'salawat' ? '/' + sh : '');
  const pending = [];
  for (const k of due) if (!(await s.get(markOf(k)))) pending.push(k);
  due.length = 0; due.push(...pending);
  if (!due.length && !chDue) return { statusCode: 200, body: 'nothing' };
  const { blobs } = await s.list({ prefix: 'pref/' });
  const prefs = {}; await Promise.all(blobs.map(async b => { prefs[b.key.slice(5)] = (await s.get(b.key, { type: 'json' })) || {}; }));
  for (const k of due) {
    const mark = 'rem-sent/' + k + '/' + date + (k === 'salawat' ? '/' + sh : '');
    if (await s.get(mark)) { out[k] = 'already'; continue; }
    await s.set(mark, '1');
    const r = SLN[k] ? slMsg(k, n.d) : k === 'salawat' ? salMsg(n.d, sh) : k === 'siyam' ? siyMsg(n.dow) : R[k], payload = JSON.stringify({ title: r.title, body: r.body, url: r.url, tag: 'rem-' + k });
    out[k] = await broadcast(s, payload, async key => RK.on(prefs[key], k) && !(TIX[key] && TIX[key][k] != null) && !(k === 'fajr' && RK.on(prefs[key], 'sl_fajr'))); // اللي مشغّل تذكير صلاة الفجر يوصله إشعار واحد فيه السنة بعد // الافتراضي: كله مفعّل · اللي اختار وقته يوصله بوقته
    try { const lg = (await s.get('rem-log', { type: 'json' })) || []; lg.unshift({ k, at: Date.now(), sent: (out[k] && out[k].sent) || 0 }); await s.setJSON('rem-log', lg.slice(0, 40)); } catch(_){}
  }
  if (chDue) { try { out.chal = await chalFajr(s, date); } catch(e){ out.chal = 'err'; } }
  return { statusCode: 200, body: JSON.stringify(out) };
};
async function chalFajr(s, date){
  const CH = require('../lib/chal'), cs = CH.cs(), c = await CH.cur(cs), st = CH.state(c);
  if (st.idx < 0) return 'no-chal';
  const mark = 'rem-sent/chfajr/' + date; if (await s.get(mark)) return 'already'; await s.set(mark, '1');
  const P = await CH.people(cs, c), want = new Set(P.filter(p => p.pk && !CH.has(p, st.today)).map(p => p.pk));
  if (!want.size) return 'none';
  const fj = /فجر/.test(c.t), payload = JSON.stringify(fj ? { title: '🌅 يا رجال الفجر', body: 'هل صلّيت الفجر؟ سجّلها في التحدي ✅ وحافظ على سلسلتك 💪', url: './#/challenge', tag: 'chfajr-' + date } : { title: '🏆 ' + c.t, body: 'سجّل يومك قبل أن يفوتك ✅ كل يوم يُحسب لك', url: './#/challenge', tag: 'chfajr-' + date });
  const r = await broadcast(s, payload, async key => want.has(key));
  try { const lg = (await s.get('rem-log', { type: 'json' })) || []; lg.unshift({ k: 'chfajr', at: Date.now(), sent: (r && r.sent) || 0 }); await s.setJSON('rem-log', lg.slice(0, 40)); } catch(_){}
  return r;
}
