// قص مقطع من ملف MP3 بالوقت، بقراءة الإطارات وحدة وحدة (دقيق حتى لو الملف متغير الجودة VBR)
const BR = { // [نسخة][طبقة3] kbps
  1: [0,32,40,48,56,64,80,96,112,128,160,192,224,256,320,0],
  2: [0,8,16,24,32,40,48,56,64,80,96,112,128,144,160,0] };
const SR = { 3: [44100,48000,32000], 2: [22050,24000,16000], 0: [11025,12000,8000] };
function frameAt(b, i){
  if (b[i] !== 0xFF || (b[i+1] & 0xE0) !== 0xE0) return null;
  const ver = (b[i+1] >> 3) & 3, layer = (b[i+1] >> 1) & 3; if (ver === 1 || layer !== 1) return null; // Layer III بس
  const bri = (b[i+2] >> 4) & 15, sri = (b[i+2] >> 2) & 3, pad = (b[i+2] >> 1) & 1; if (bri === 0 || bri === 15 || sri === 3) return null;
  const v1 = ver === 3, br = (v1 ? BR[1] : BR[2])[bri] * 1000, sr = SR[ver][sri];
  const len = Math.floor((v1 ? 144 : 72) * br / sr) + pad, dur = (v1 ? 1152 : 576) / sr;
  return len > 4 ? { len, dur } : null;
}
// يقرأ من الرابط لين يوصل لنهاية المقطع، ويرجع الإطارات بين start و end (بالثواني)
async function cut(url, start, end, maxBytes){
  const res = await fetch(url, { headers: { 'User-Agent': 'sohba-ajyal' } });
  if (!res.ok || !res.body) throw new Error('src ' + res.status);
  const rd = res.body.getReader(); let buf = Buffer.alloc(0), pos = 0, t = 0, started = false, skipped = false; const out = []; let outLen = 0;
  const done = async () => { try { await rd.cancel(); } catch(_){} };
  for (;;) {
    // نحتاج بايتات كفاية للإطار الجاي
    while (buf.length - pos < 10 + 2000) { const r = await rd.read(); if (r.done) break; buf = Buffer.concat([buf.subarray(pos), Buffer.from(r.value)]); pos = 0; }
    if (!skipped) { skipped = true; if (buf.slice(pos, pos + 3).toString('latin1') === 'ID3') { const sz = ((buf[pos+6] & 127) << 21) | ((buf[pos+7] & 127) << 14) | ((buf[pos+8] & 127) << 7) | (buf[pos+9] & 127); let need = 10 + sz;
        while (buf.length - pos < need) { const r = await rd.read(); if (r.done) break; buf = Buffer.concat([buf.subarray(pos), Buffer.from(r.value)]); pos = 0; } pos += need; continue; } }
    if (buf.length - pos < 4) break;
    const f = frameAt(buf, pos);
    if (!f) { pos++; continue; } // نرجع نلقى بداية إطار
    if (buf.length - pos < f.len) { const r = await rd.read(); if (r.done) break; buf = Buffer.concat([buf.subarray(pos), Buffer.from(r.value)]); pos = 0; continue; }
    if (t + f.dur > start && t < end) { started = true; out.push(buf.subarray(pos, pos + f.len)); outLen += f.len; if (outLen > maxBytes) { await done(); throw new Error('big'); } }
    t += f.dur; pos += f.len;
    if (t >= end) { await done(); break; }
  }
  if (!started) throw new Error('empty');
  return Buffer.concat(out);
}
module.exports = { cut, frameAt };
