// Yerel deneme sunucusu: node dev-server.js  ->  http://localhost:3000
const http = require('http');
const fs = require('fs');
const path = require('path');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript' };
http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname.startsWith('/api/')) {
    const file = path.join(__dirname, 'api', path.basename(u.pathname) + '.js');
    if (!fs.existsSync(file) || path.basename(u.pathname).startsWith('_')) { res.statusCode = 404; return res.end(); }
    let raw = ''; for await (const ch of req) raw += ch;
    req.query = Object.fromEntries(u.searchParams);
    try { req.body = raw ? JSON.parse(raw) : {}; } catch (_) { req.body = {}; }
    return require(file)(req, res);
  }
  let p = u.pathname === '/' ? '/index.html' : u.pathname;
  if (!path.extname(p)) p += '.html';
  const root = path.join(__dirname, 'public');
  const file = path.join(root, path.normalize(p));
  if (!file.startsWith(root) || !fs.existsSync(file)) { res.statusCode = 404; return res.end('Yok'); }
  res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
}).listen(process.env.PORT || 3000, () => console.log('http://localhost:' + (process.env.PORT || 3000)));
