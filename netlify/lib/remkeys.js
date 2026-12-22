// مفاتيح التذكيرات + القيمة الفعلية: اللي ما اختار بنفسه (ما عنده v:2) = كل التذكيرات مفعّلة تلقائياً
// وأي تذكير جديد ينضاف بعد ما الشخص حفظ اختياره يكون مفعّل له تلقائياً (k = المفاتيح اللي كانت موجودة وقت الحفظ)
const KEYS = ['fajr', 'duha', 'sabah', 'masa', 'kahf', 'istijaba', 'siyam', 'nawm', 'witr', 'salawat', 'zad', 'wird', 'sl_fajr', 'sl_dhuhr', 'sl_asr', 'sl_maghrib', 'sl_isha'];
const OFFDEF = ['duha', 'witr']; // من ٢٢ ديسمبر: الضحى والثلث الأخير مطفية للكل، واللي يبيها يشغّلها بنفسه (ov)
const SLK = ['sl_fajr', 'sl_dhuhr', 'sl_asr', 'sl_maghrib', 'sl_isha']; // من ٢ ديسمبر: الصلوات مفعّلة للكل، إلا اللي يطفيها بنفسه بعد هالتاريخ (slv)
const OLD = ['fajr', 'duha', 'sabah', 'masa', 'kahf', 'istijaba', 'siyam', 'nawm', 'witr'];
const on = (x, k) => SLK.includes(k) ? (x && x.slv ? !!x[k] : true) : OFFDEF.includes(k) ? !!(x && x.ov && x[k]) : (!x || x.v !== 2 || !!x[k] || (x.k || OLD).indexOf(k) < 0);
const eff = (x) => { const o = {}; KEYS.forEach(k => { if (on(x, k)) o[k] = 1; }); return o; };
const TKEYS = ['sabah','masa','duha','nawm','kahf','wird']; // التذكيرات اللي يقدر الشخص يغيّر وقتها
module.exports = { TKEYS, KEYS, OFFDEF, eff, on };
