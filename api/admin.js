// POST /api/admin {key, action, ...}
// Vercel'de ADMIN_KEY ortam değişkeni tanımlı değilse yönetim kapalıdır.
const crypto = require('crypto');
const { GRADES, PLAN, MAX_QUESTIONS, createExam, current, publicInfo } = require('./_lib/exam');
const BUILTIN = require('./_lib/bank');
const { cmd } = require('./_lib/store');
const { persistent } = require('./_lib/store');
const { parseBank, bankToText } = require('./_lib/parse');
const { send, body, wrap } = require('./_lib/http');

function same(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
async function bank(g) {
  const raw = await cmd('GET', 'bank:' + g);
  return raw ? { custom: true, data: JSON.parse(raw) } : { custom: false, data: BUILTIN[g] };
}

module.exports = wrap(async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'Yalnızca POST.' });
  const KEY = process.env.ADMIN_KEY;
  if (!KEY) return send(res, 503, { error: "Yönetim kapalı: Vercel'de ADMIN_KEY tanımlanmamış." });
  const b = body(req);
  if (!same(b.key || '', KEY)) return send(res, 403, { error: 'Yönetici şifresi yanlış.' });
  const g = parseInt(b.grade, 10);
  const grades = b.grade === 'all' ? GRADES : GRADES.includes(g) ? [g] : null;

  if (b.action === 'status') {
    const out = [];
    for (const gr of GRADES) {
      const bk = await bank(gr);
      out.push({
        grade: gr, custom: bk.custom,
        sections: PLAN[gr].map(([name, count, minutes]) => ({ name, plan: count, minutes, have: (bk.data[name] || []).length })),
        exam: publicInfo(await current(gr)),
      });
    }
    return send(res, 200, { persistent, max: MAX_QUESTIONS, grades: out });
  }
  if (b.action === 'bank-text') {
    if (!GRADES.includes(g)) return send(res, 400, { error: 'Sınıf seç.' });
    return send(res, 200, { text: bankToText((await bank(g)).data, PLAN[g].map((x) => x[0])) });
  }
  if (b.action === 'bank-save') {
    if (!GRADES.includes(g)) return send(res, 400, { error: 'Sınıf seç.' });
    const r = parseBank(String(b.text || ''), PLAN[g].map((x) => x[0]));
    if (r.errors.length) return send(res, 400, { error: 'Sorularda hata var.', errors: r.errors.slice(0, 30) });
    await cmd('SET', 'bank:' + g, JSON.stringify(r.bank));
    return send(res, 200, { ok: true, counts: Object.fromEntries(Object.entries(r.bank).map(([k, v]) => [k, v.length])) });
  }
  if (b.action === 'bank-reset') {
    if (!GRADES.includes(g)) return send(res, 400, { error: 'Sınıf seç.' });
    await cmd('DEL', 'bank:' + g);
    return send(res, 200, { ok: true });
  }
  if (!grades) return send(res, 400, { error: 'Sınıf seç.' });
  if (b.action === 'cancel') {
    for (const gr of grades) await cmd('DEL', 'next:' + gr);
    return send(res, 200, { ok: true, exams: await Promise.all(grades.map(async (gr) => publicInfo(await current(gr)))) });
  }
  if (b.action === 'start') {
    const minutes = Math.max(0, Math.min(30 * 24 * 60, parseInt(b.minutes, 10) || 0));
    const startAt = b.startAt ? Number(b.startAt) : Math.ceil((Date.now() + minutes * 60000) / 60000) * 60000;
    if (!(startAt > Date.now() - 60000)) return send(res, 400, { error: 'Başlangıç zamanı geçmişte olamaz.' });
    const out = [];
    for (const gr of grades) {
      const id = `m${gr}-${startAt.toString(36)}`;
      const e = await createExam({
        id, grade: gr, startAt, mode: b.mode,
        title: String(b.title || `${gr}. Sınıf Denemesi`).replace('{sinif}', gr).slice(0, 60),
        prize: String(b.prize || '').slice(0, 200),
        sectionMinutes: b.sectionMinutes ? Math.max(0.25, Math.min(120, Number(b.sectionMinutes) || 0)) : undefined,
        joinLateMin: b.joinLate ? Math.max(0.5, Math.min(120, Number(b.joinLate) || 0)) : undefined,
      });
      await cmd('SET', 'exam:' + id, JSON.stringify(e));
      await cmd('SET', 'next:' + gr, id);
      out.push(publicInfo(e));
    }
    return send(res, 200, { ok: true, exams: out });
  }
  send(res, 400, { error: 'Bilinmeyen işlem.' });
});
