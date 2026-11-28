// Yönetim panelindeki düz metin soru biçimi:
//
//   # Türkçe
//   1. Soru metni
//   A) birinci şık
//   B) ikinci şık
//   C) üçüncü şık
//   Cevap: B
//
// "#" ile başlayan satır bölüm adıdır. Şıklar 3 ya da 4 tane olabilir (A-D).
const LETTERS = 'ABCD';
const norm = (s) => s.toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim();

function parseBank(text, sectionNames) {
  const bank = Object.fromEntries(sectionNames.map((n) => [n, []]));
  const errors = [];
  let section = null, cur = null, curLine = 0;
  const finish = () => {
    if (!cur) return;
    const where = `${curLine}. satırdaki soru`;
    if (cur.o.length < 3 || cur.o.length > 4) errors.push(`${where}: 3 ya da 4 şık olmalı (${cur.o.length} var).`);
    else if (cur.a === null) errors.push(`${where}: "Cevap: B" gibi bir cevap satırı yok.`);
    else if (cur.a >= cur.o.length) errors.push(`${where}: cevap ${LETTERS[cur.a]} ama o şık yok.`);
    else bank[section].push({ q: cur.q.trim(), o: cur.o, a: cur.a });
    cur = null;
  };
  text.split(/\r?\n/).forEach((raw, idx) => {
    const line = raw.trim();
    const no = idx + 1;
    if (!line) return;
    if (line.startsWith('#')) {
      finish();
      const name = line.replace(/^#+/, '').trim();
      section = sectionNames.find((n) => norm(n) === norm(name)) || null;
      if (!section) errors.push(`${no}. satır: "${name}" bölümü bu sınıfta yok. Olanlar: ${sectionNames.join(', ')}.`);
      return;
    }
    const opt = /^([A-Da-d])\s*[).\-:]\s*(.+)$/.exec(line);
    const ans = /^(cevap|doğru cevap|yanıt)\s*[:=\-]\s*([A-Da-d])\s*\)?$/i.exec(line);
    const q = /^(\d+)\s*[.)\-]\s*(.+)$/.exec(line);
    if (ans) { if (cur) cur.a = LETTERS.indexOf(ans[2].toUpperCase()); else errors.push(`${no}. satır: cevap satırı bir sorunun altında değil.`); return; }
    if (opt && cur && cur.a === null) {
      const k = LETTERS.indexOf(opt[1].toUpperCase());
      if (k !== cur.o.length) errors.push(`${no}. satır: şıklar A, B, C, D sırasıyla yazılmalı.`);
      cur.o.push(opt[2].trim());
      return;
    }
    if (q) {
      finish();
      if (!section) { errors.push(`${no}. satır: sorudan önce "# Türkçe" gibi bir bölüm adı yazılmalı.`); return; }
      cur = { q: q[2], o: [], a: null };
      curLine = no;
      return;
    }
    if (cur && !cur.o.length) { cur.q += '\n' + line; return; } // çok satırlı soru metni
    errors.push(`${no}. satır anlaşılamadı: "${line.slice(0, 40)}"`);
  });
  finish();
  return { bank, errors };
}

function bankToText(bank, sectionNames) {
  const out = [];
  for (const name of sectionNames) {
    out.push('# ' + name, '');
    (bank[name] || []).forEach((q, i) => {
      out.push(`${i + 1}. ${q.q}`);
      q.o.forEach((o, k) => out.push(`${LETTERS[k]}) ${o}`));
      out.push(`Cevap: ${LETTERS[q.a]}`, '');
    });
  }
  return out.join('\n');
}

module.exports = { parseBank, bankToText };
