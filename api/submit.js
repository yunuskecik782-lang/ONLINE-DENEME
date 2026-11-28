// POST /api/submit {examId, token, answers: {bölüm: {soru: şık}}, final}
// Cevaplar her işaretlemede kaydedilir. "final" bölümü (genel modda bütün sınavı) bitirir ve kilitler.
const { byId, deadline, GRACE_MS } = require('./_lib/exam');
const { pipeline } = require('./_lib/store');
const { player, progress } = require('./_lib/player');
const { send, body, wrap } = require('./_lib/http');

module.exports = wrap(async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'Yalnızca POST.' });
  const b = body(req);
  const e = await byId(b.examId);
  if (!e) return send(res, 404, { error: 'Deneme bulunamadı.' });
  const token = String(b.token || '');
  if (!(await player(e, token))) return send(res, 403, { error: 'Önce denemeye kayıt ol.' });
  const now = Date.now();
  const pr = await progress(e, token);
  const starts = pr.map((x) => x.started);
  const src = b.answers && typeof b.answers === 'object' ? b.answers : {};
  const writes = [];
  const errors = [];
  for (const [sk, ans] of Object.entries(src)) {
    const s = parseInt(sk, 10);
    if (!(s >= 0 && s < e.sections.length)) continue;
    const st = e.mode === 'genel' ? starts[0] : starts[s];
    if (!st) { errors.push(`${e.sections[s].name} bölümü başlamadı.`); continue; }
    const dl = deadline(e, starts, s);
    if (pr[s].final) { errors.push(`${e.sections[s].name} bölümünü bitirdin.`); continue; }
    if (now > dl + GRACE_MS) { errors.push(`${e.sections[s].name} bölümünün süresi doldu.`); continue; }
    const clean = {};
    const n = e.sections[s].questions.length;
    if (ans && typeof ans === 'object') for (const [k, v] of Object.entries(ans)) {
      const i = parseInt(k, 10), c = parseInt(v, 10);
      if (i >= 0 && i < n && c >= 0 && c < e.sections[s].questions[i].o.length) clean[i] = c;
    }
    const used = Math.min(now, dl) - st;
    writes.push(['HSET', `e:${e.id}:ans`, `${token}:${s}`, JSON.stringify({ answers: clean, final: Boolean(b.final), at: used })]);
  }
  if (writes.length) await pipeline(writes);
  if (!writes.length && errors.length) return send(res, 409, { error: errors[0] });
  send(res, 200, { saved: writes.length, final: Boolean(b.final), errors });
});
