// Öğrenci durumunu okuma yardımcıları.
const { cmd, pipeline, hashToObject } = require('./store');
const { deadline } = require('./exam');

async function player(e, token) {
  if (!token || !/^[a-f0-9]{32}$/.test(token)) return null;
  const raw = await cmd('HGET', `e:${e.id}:players`, token);
  return raw ? JSON.parse(raw) : null;
}

// Her bölüm için başlangıç, kayıtlı cevaplar ve bitirme bilgisi.
async function progress(e, token) {
  const n = e.sections.length;
  const fields = [...Array(n).keys()].map((s) => `${token}:${s}`);
  const [st, an] = await pipeline([['HMGET', `e:${e.id}:st`, ...fields], ['HMGET', `e:${e.id}:ans`, ...fields]]);
  const starts = (st || []).map((x) => (x ? Number(x) : null));
  const now = Date.now();
  return e.sections.map((sec, s) => {
    let rec = null;
    try { rec = an && an[s] ? JSON.parse(an[s]) : null; } catch (_) {}
    const dl = deadline(e, starts, s);
    const final = Boolean(rec && rec.final);
    return { s, name: sec.name, started: starts[s], deadline: dl, answers: (rec && rec.answers) || {}, final, at: rec ? rec.at : null, expired: Boolean(dl && now > dl) };
  });
}

module.exports = { player, progress };
