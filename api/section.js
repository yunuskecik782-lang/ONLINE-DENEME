// POST /api/section {examId, token, s} : bölümü başlatır ya da kaldığı yerden açar.
// Bölüm süreli modda bölümler sırayla açılır; önceki bölüm bitmeden sonrakine geçilemez,
// biten bölüme geri dönülemez. Süre, öğrencinin bölümü ilk açtığı andan itibaren sunucuda tutulur.
const { byId, publicInfo, deadline, GRACE_MS } = require('./_lib/exam');
const { cmd } = require('./_lib/store');
const { player, progress } = require('./_lib/player');
const { send, body, wrap } = require('./_lib/http');

const strip = (q) => ({ q: q.q, o: q.o });

module.exports = wrap(async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'Yalnızca POST.' });
  const b = body(req);
  const e = await byId(b.examId);
  if (!e) return send(res, 404, { error: 'Deneme bulunamadı.' });
  const token = String(b.token || '');
  if (!(await player(e, token))) return send(res, 403, { error: 'Önce denemeye kayıt ol.' });
  const info = publicInfo(e);
  const now = Date.now();
  if (now < e.startAt) return send(res, 425, { error: 'Deneme henüz başlamadı.', serverNow: now });
  const pr = await progress(e, token);
  const s = e.mode === 'genel' ? 0 : parseInt(b.s, 10);
  if (!(s >= 0 && s < e.sections.length)) return send(res, 400, { error: 'Böyle bir bölüm yok.' });

  if (!pr[s].started) {
    const firstStart = !pr.some((x) => x.started);
    if (firstStart && now > info.joinUntil) return send(res, 400, { error: 'Sınava giriş süresi doldu.' });
    if (e.mode !== 'genel' && s > 0 && !(pr[s - 1].final || pr[s - 1].expired)) return send(res, 409, { error: 'Önce önceki bölümü bitirmelisin.' });
    await cmd('HSETNX', `e:${e.id}:st`, `${token}:${s}`, String(now));
    pr[s].started = Number(await cmd('HGET', `e:${e.id}:st`, `${token}:${s}`));
    pr[s].deadline = deadline(e, pr.map((x) => x.started), s);
  }
  const dl = pr[s].deadline;
  if (pr[s].final || now > dl + GRACE_MS) return send(res, 409, { error: 'Bu bölüm bitti.', done: true });

  const list = e.mode === 'genel' ? e.sections.map((_, i) => i) : [s];
  send(res, 200, {
    serverNow: Date.now(), deadline: dl, mode: e.mode,
    sections: list.map((i) => ({ s: i, name: e.sections[i].name, questions: e.sections[i].questions.map(strip), answers: pr[i].answers })),
  });
});
