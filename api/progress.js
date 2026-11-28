// GET /api/progress?e=ID&t=TOKEN : öğrencinin hangi bölümde olduğu (sayfa yenilenince kaldığı yerden devam için).
const { byId } = require('./_lib/exam');
const { player, progress } = require('./_lib/player');
const { send, query, wrap } = require('./_lib/http');

module.exports = wrap(async (req, res) => {
  const qy = query(req);
  const e = await byId(qy.e);
  if (!e) return send(res, 404, { error: 'Deneme bulunamadı.' });
  const p = await player(e, String(qy.t || ''));
  if (!p) return send(res, 403, { error: 'Kayıt bulunamadı.' });
  const pr = await progress(e, String(qy.t));
  send(res, 200, { serverNow: Date.now(), name: p.name, sections: pr.map(({ answers, ...x }) => ({ ...x, answered: Object.keys(answers).length })) });
});
