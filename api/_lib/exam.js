// Deneme sınavı: sınıflar, bölümler, süreler ve puanlama.
const BUILTIN = require('./bank');
const { cmd } = require('./store');

const GRADES = [3, 4, 5];
const MAX_QUESTIONS = 71;
// Bölüm planı: her bölümün soru sayısı ve süresi (dakika). Toplam en çok 71 soru.
const PLAN = {
  3: [['Türkçe', 20, 25], ['Matematik', 20, 30], ['Hayat Bilgisi', 15, 18], ['Fen Bilimleri', 10, 12], ['İngilizce', 6, 8]],
  4: [['Türkçe', 20, 25], ['Matematik', 20, 30], ['Fen Bilimleri', 15, 18], ['Sosyal Bilgiler', 10, 12], ['İngilizce', 6, 8]],
  5: [['Türkçe', 20, 25], ['Matematik', 20, 30], ['Fen Bilimleri', 15, 18], ['Sosyal Bilgiler', 10, 12], ['İngilizce', 6, 8]],
};
const JOIN_LATE_MIN = 15; // başlangıçtan sonra en geç kaç dakika içinde sınava girilebilir
const GRACE_MS = 5000; // ağ gecikmesi payı
const TR_OFFSET_MS = 3 * 3600 * 1000; // Türkiye saati (UTC+3)
const DAILY_HOUR_TR = 20; // ayarlanmış deneme yoksa her gün bu saatte deneme
const KEEP_AFTER_MS = 3 * 3600 * 1000; // sonuçlar bitişten sonra 3 saat ön planda
const DEFAULT_PRIZE = 'Deneme sürümü: bu sınavda ödül verilmez.';

function rng(seed) {
  let s = 0;
  for (const ch of seed) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  return () => (s = (s * 1103515245 + 12345) >>> 0) / 4294967296;
}

async function bankFor(grade) {
  const raw = await cmd('GET', 'bank:' + grade);
  if (raw) { try { return JSON.parse(raw); } catch (_) {} }
  return BUILTIN[grade];
}

// Bankadan sınav oluşturur; sorular sınav kaydına kopyalanır, banka değişse de sınav değişmez.
async function createExam({ id, grade, title, startAt, mode, prize, sectionMinutes, joinLateMin, shuffle = true }) {
  const bank = await bankFor(grade);
  const rand = rng(id);
  const sections = [];
  let total = 0;
  for (const [name, count, minutes] of PLAN[grade]) {
    const pool = (bank[name] || []).slice();
    if (shuffle) for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const n = Math.min(count, pool.length, MAX_QUESTIONS - total);
    if (!n) continue;
    total += n;
    // Banka plandan azsa süre soru sayısıyla orantılı kısalır (en az 2 dk).
    let mins = n === count ? minutes : Math.max(2, Math.round((minutes * n) / count));
    if (sectionMinutes) mins = sectionMinutes; // yönetimden kısa deneme için
    sections.push({ name, minutes: mins, questions: pool.slice(0, n) });
  }
  return { id, grade, title, startAt, mode: mode === 'genel' ? 'genel' : 'bolum', prize: prize || DEFAULT_PRIZE, penalty: 0, joinLateMin: joinLateMin || JOIN_LATE_MIN, sections };
}

function totalMinutes(e) { return e.sections.reduce((a, s) => a + s.minutes, 0); }
const lateMin = (e) => e.joinLateMin || JOIN_LATE_MIN;
function closesAt(e) { return e.startAt + (lateMin(e) + totalMinutes(e)) * 60000; }

function publicInfo(e) {
  return {
    id: e.id, grade: e.grade, title: e.title, startAt: e.startAt, mode: e.mode, prize: e.prize, penalty: e.penalty,
    joinUntil: e.startAt + lateMin(e) * 60000, closesAt: closesAt(e), totalMinutes: totalMinutes(e),
    count: e.sections.reduce((a, s) => a + s.questions.length, 0),
    sections: e.sections.map((s) => ({ name: s.name, minutes: s.minutes, count: s.questions.length })),
  };
}


async function load(id) {
  const raw = await cmd('GET', 'exam:' + id);
  return raw ? JSON.parse(raw) : null;
}

async function ensureDaily(grade, day) {
  const d = new Date(day);
  const id = `g${grade}-${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
  let e = await load(id);
  if (e) return e;
  e = await createExam({
    id, grade,
    title: `${grade}. Sınıf Akşam Denemesi · ${String(d.getUTCDate()).padStart(2, '0')}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${d.getUTCFullYear()}`,
    startAt: day + DAILY_HOUR_TR * 3600000 - TR_OFFSET_MS,
  });
  await cmd('SET', 'exam:' + id, JSON.stringify(e), 'NX');
  return load(id);
}

// Bir sınıfın sıradaki ya da süren denemesi.
async function current(grade, now = Date.now()) {
  const nextId = await cmd('GET', 'next:' + grade);
  if (nextId) {
    const e = await load(nextId);
    if (e && now < closesAt(e) + KEEP_AFTER_MS) return e;
  }
  const tr = new Date(now + TR_OFFSET_MS);
  const day = Date.UTC(tr.getUTCFullYear(), tr.getUTCMonth(), tr.getUTCDate());
  const today = await ensureDaily(grade, day);
  if (now < closesAt(today) + KEEP_AFTER_MS) return today;
  return ensureDaily(grade, day + 86400000);
}

async function byId(id) {
  if (!/^[a-z0-9-]{3,40}$/.test(id || '')) return null;
  return load(id);
}

// Öğrencinin bir bölümdeki süresi. Bölüm süreli modda her bölümün kendi süresi vardır;
// genel modda tek bir toplam süre bütün bölümleri kapsar.
function deadline(e, starts, s) {
  if (e.mode === 'genel') return starts[0] ? starts[0] + totalMinutes(e) * 60000 : null;
  return starts[s] ? starts[s] + e.sections[s].minutes * 60000 : null;
}

function grade(e, answersBySection) {
  const per = e.sections.map((sec, s) => {
    const ans = (answersBySection && answersBySection[s]) || {};
    let d = 0, y = 0;
    sec.questions.forEach((q, i) => {
      const a = ans[i];
      if (a === undefined || a === null) return;
      if (a === q.a) d++; else y++;
    });
    return { name: sec.name, d, y, b: sec.questions.length - d - y };
  });
  const d = per.reduce((a, x) => a + x.d, 0), y = per.reduce((a, x) => a + x.y, 0);
  const b = per.reduce((a, x) => a + x.b, 0);
  const score = Math.round((d - y * (e.penalty || 0)) * 100) / 100;
  return { d, y, b, score, per };
}

module.exports = { GRADES, PLAN, MAX_QUESTIONS, GRACE_MS, JOIN_LATE_MIN, DEFAULT_PRIZE, createExam, current, byId, publicInfo, closesAt, totalMinutes, deadline, grade };
