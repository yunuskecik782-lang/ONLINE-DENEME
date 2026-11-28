// POST /api/join {examId, name} : ücretsiz kayıt, öğrenci anahtarı döner.
const crypto = require('crypto');
const { byId, publicInfo } = require('./_lib/exam');
const { cmd } = require('./_lib/store');
const { send, body, wrap } = require('./_lib/http');

function cleanName(s) {
  return String(s || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);
}

module.exports = wrap(async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'Yalnızca POST.' });
  const b = body(req);
  const name = cleanName(b.name);
  if (name.length < 2) return send(res, 400, { error: 'Ad en az 2 harf olmalı.' });
  const e = await byId(b.examId);
  if (!e) return send(res, 404, { error: 'Deneme bulunamadı.' });
  if (Date.now() > publicInfo(e).joinUntil) return send(res, 400, { error: 'Bu denemenin giriş süresi doldu.' });
  const token = crypto.randomBytes(16).toString('hex');
  await cmd('HSET', `e:${e.id}:players`, token, JSON.stringify({ name, at: Date.now() }));
  send(res, 200, { token, name, examId: e.id });
});
