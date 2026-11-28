// Veri deposu: Vercel'de "Upstash for Redis" bağlıysa onu kullanır,
// bağlı değilse sunucu belleğinde tutar (yalnızca deneme için, kalıcı değildir).

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

const persistent = Boolean(URL_ && TOKEN);

async function redis(path, body) {
  const res = await fetch(URL_ + path, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error('Depo hatası: ' + res.status);
  return res.json();
}

// ---- Bellek yedeği ----
const mem = globalThis.__bmMem || (globalThis.__bmMem = new Map());
function memCmd(args) {
  const [c, k, ...r] = args;
  const op = String(c).toUpperCase();
  switch (op) {
    case 'GET': { const v = mem.get(k); return typeof v === 'string' ? v : null; }
    case 'SET': {
      if (r.includes('NX') && mem.has(k)) return null;
      mem.set(k, String(r[0])); return 'OK';
    }
    case 'DEL': return mem.delete(k) ? 1 : 0;
    case 'HSETNX': {
      const h = mem.get(k) || new Map(); mem.set(k, h);
      if (h.has(r[0])) return 0; h.set(r[0], String(r[1])); return 1;
    }
    case 'HSET': {
      const h = mem.get(k) || new Map(); mem.set(k, h);
      for (let i = 0; i < r.length; i += 2) h.set(r[i], String(r[i + 1]));
      return 1;
    }
    case 'HMGET': { const h = mem.get(k); return r.map((f) => (h && h.has(f) ? h.get(f) : null)); }
    case 'HGET': { const h = mem.get(k); return h && h.has(r[0]) ? h.get(r[0]) : null; }
    case 'HLEN': { const h = mem.get(k); return h ? h.size : 0; }
    case 'HGETALL': {
      const h = mem.get(k); const out = [];
      if (h) for (const [a, b] of h) out.push(a, b);
      return out;
    }
    default: throw new Error('Desteklenmeyen komut: ' + op);
  }
}

async function cmd(...args) {
  if (!persistent) return memCmd(args);
  const j = await redis('', args);
  if (j.error) throw new Error(j.error);
  return j.result;
}

async function pipeline(list) {
  if (!list.length) return [];
  if (!persistent) return list.map(memCmd);
  const j = await redis('/pipeline', list);
  return j.map((x) => { if (x.error) throw new Error(x.error); return x.result; });
}

function hashToObject(flat) {
  const o = {};
  if (Array.isArray(flat)) for (let i = 0; i < flat.length; i += 2) o[flat[i]] = flat[i + 1];
  else if (flat && typeof flat === 'object') Object.assign(o, flat);
  return o;
}

module.exports = { cmd, pipeline, hashToObject, persistent };
