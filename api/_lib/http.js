function send(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}
function body(req) {
  const b = req.body;
  if (b && typeof b === 'object') return b;
  if (typeof b === 'string') { try { return JSON.parse(b); } catch (_) { return {}; } }
  return {};
}
function query(req) {
  if (req.query) return req.query;
  return Object.fromEntries(new URL(req.url, 'http://x').searchParams);
}
function wrap(fn) {
  return async (req, res) => {
    try { await fn(req, res); } catch (e) { console.error(e); send(res, 500, { error: 'Sunucuda bir hata oldu. Biraz sonra tekrar dene.' }); }
  };
}
module.exports = { send, body, query, wrap };
