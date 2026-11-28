// GET /api/exams : 3, 4 ve 5. sınıfların sıradaki ya da süren denemeleri.
const { GRADES, current, publicInfo } = require('./_lib/exam');
const { pipeline, persistent } = require('./_lib/store');
const { send, wrap } = require('./_lib/http');

module.exports = wrap(async (req, res) => {
  const exams = await Promise.all(GRADES.map((g) => current(g)));
  const counts = await pipeline(exams.map((e) => ['HLEN', `e:${e.id}:players`]));
  send(res, 200, {
    serverNow: Date.now(), persistent,
    exams: exams.map((e, i) => ({ ...publicInfo(e), players: counts[i] || 0 })),
  });
});
