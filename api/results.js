// GET /api/results?e=ID[&t=TOKEN]
// Sınav herkes için kapandıktan sonra: sıralama, öğrencinin bölüm bölüm sonucu ve cevap anahtarı.
// Sıralama önce doğru sayısına (ceza varsa nete), eşitlikte toplam kullanılan süreye göredir. Kura yoktur.
const { byId, closesAt, grade, totalMinutes, GRACE_MS } = require('./_lib/exam');
const { cmd, pipeline, hashToObject } = require('./_lib/store');
const { send, query, wrap } = require('./_lib/http');

module.exports = wrap(async (req, res) => {
  const qy = query(req);
  const e = await byId(qy.e);
  if (!e) return send(res, 404, { error: 'Deneme bulunamadı.' });
  const now = Date.now();
  if (now < closesAt(e) + GRACE_MS) return send(res, 425, { error: 'Sonuçlar sınav herkes için bitince açıklanacak.', closesAt: closesAt(e), serverNow: now });
  const key = `e:${e.id}:lb`;
  let rows = null;
  const cached = await cmd('GET', key);
  if (cached) rows = JSON.parse(cached);
  else {
    const [p, a] = await pipeline([['HGETALL', `e:${e.id}:players`], ['HGETALL', `e:${e.id}:ans`]]);
    const players = hashToObject(p), ans = hashToObject(a);
    const by = {};
    for (const [f, raw] of Object.entries(ans)) {
      const [tok, s] = f.split(':');
      let x; try { x = JSON.parse(raw); } catch (_) { continue; }
      const r = (by[tok] = by[tok] || { answers: {}, ms: 0 });
      r.answers[s] = x.answers;
      // Bitirmeden süresi dolan bölüm, bölümün tam süresi kadar sayılır.
      if (e.mode === 'genel') r.ms = Math.max(r.ms, x.final ? x.at : totalMinutes(e) * 60000);
      else r.ms += x.final ? x.at : e.sections[s].minutes * 60000;
    }
    rows = [];
    for (const [tok, v] of Object.entries(by)) {
      let pl; try { pl = JSON.parse(players[tok]); } catch (_) { continue; }
      const g = grade(e, v.answers);
      if (g.d + g.y === 0) continue;
      rows.push({ tok, name: pl.name, joined: pl.at, ms: v.ms, ...g, answers: v.answers });
    }
    rows.sort((x, y) => y.score - x.score || x.ms - y.ms || x.joined - y.joined);
    rows = rows.map(({ joined, ...r }, k) => ({ rank: k + 1, ...r }));
    await cmd('SET', key, JSON.stringify(rows));
  }
  const pub = ({ tok, answers, per, ...r }) => r;
  const me = qy.t ? rows.find((r) => r.tok === qy.t) : null;
  send(res, 200, {
    serverNow: now, total: rows.length, prize: e.prize, penalty: e.penalty,
    top: rows.slice(0, 50).map(pub),
    me: me ? { ...pub(me), per: me.per } : null,
    key: e.sections.map((sec, s) => ({
      name: sec.name,
      questions: sec.questions.map((q, i) => ({ q: q.q, o: q.o, a: q.a, mine: me && me.answers[s] ? me.answers[s][i] : undefined })),
    })),
  });
});
