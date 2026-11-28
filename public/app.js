(() => {
  const $ = (id) => document.getElementById(id);
  const VIEWS = ['loading', 'home', 'lobby', 'exam', 'between', 'done', 'results'];
  let view = null;
  const show = (id) => {
    if (view === id) return;
    view = id;
    for (const s of VIEWS) $(s).classList.toggle('hidden', s !== id);
    window.scrollTo(0, 0);
  };
  const L = ['A', 'B', 'C', 'D'];
  const grade = parseInt(new URLSearchParams(location.search).get('sinif'), 10);

  let offset = 0, all = null, exam = null, me = null, prog = null;
  let active = null; // {deadline, sections:[{s,name,questions}]}
  let answers = {}; // {bölüm: {soru: şık}}
  let busy = false, resultsLoaded = false, saveTimer = null, saving = false, dirty = false;

  const now = () => Date.now() + offset;
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
  };
  async function api(path, data) {
    const t0 = Date.now();
    const opts = data ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) } : undefined;
    const r = await fetch(path, opts);
    const j = await r.json().catch(() => ({}));
    if (j.serverNow) offset = j.serverNow - (t0 + Date.now()) / 2;
    return { ok: r.ok, status: r.status, data: j };
  }
  function fmt(ms, hours) {
    const s = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    const p = (n) => String(n).padStart(2, '0');
    return hours || h ? `${p(h)}:${p(m)}:${p(x)}` : `${p(m)}:${p(x)}`;
  }
  const tr = (t, o) => new Date(t).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', ...o });
  const hm = (t) => tr(t, { hour: '2-digit', minute: '2-digit' });
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- Ana sayfa ----------
  function renderHome() {
    show('home');
    const box = $('grades');
    box.innerHTML = '';
    for (const e of all.exams) {
      const t = now();
      const state = t < e.startAt ? `${tr(e.startAt, { weekday: 'long', hour: '2-digit', minute: '2-digit' })} başlıyor`
        : t < e.joinUntil ? 'Şu an sürüyor, girişler açık' : t < e.closesAt ? 'Sürüyor, girişler kapandı' : 'Bitti, sonuçlar açık';
      const a = document.createElement('a');
      a.className = 'grade card';
      a.href = '/?sinif=' + e.grade;
      a.innerHTML = `<span class="gnum">${e.grade}.</span><span class="gname">sınıf</span>
        <span class="gmeta">${e.count} soru · ${e.totalMinutes} dk</span>
        <span class="gsec">${e.sections.map((s) => esc(s.name)).join(' · ')}</span>
        <span class="gstate">${esc(state)}</span>`;
      box.appendChild(a);
    }
    if (!all.persistent) $('storage-note').textContent = 'Not: kalıcı veri deposu henüz bağlı değil.';
  }

  // ---------- Bekleme ----------
  function renderLobbyStatic() {
    $('lobby-title').textContent = exam.title;
    $('lobby-head').textContent = `${exam.grade}. sınıf deneme sınavı`;
    $('facts').innerHTML = `<span><b>${exam.count}</b> soru</span><span><b>${exam.totalMinutes}</b> dakika</span><span>${exam.mode === 'genel' ? 'Tek toplam süre' : 'Her bölümün kendi süresi var'}</span>${exam.penalty ? '<span>4 yanlış 1 doğruyu götürür</span>' : '<span>Yanlış doğruyu götürmez</span>'}`;
    $('sections').innerHTML = exam.sections.map((s) => `<li><span>${esc(s.name)}</span><span class="muted">${s.count} soru${exam.mode === 'genel' ? '' : ' · ' + s.minutes + ' dk'}</span></li>`).join('');
    $('start-at').textContent = tr(exam.startAt, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + ' (Türkiye saati)';
    $('prize').textContent = exam.prize;
    $('players').textContent = exam.players;
    $('joined').classList.toggle('hidden', !me);
    $('join-form').classList.toggle('hidden', Boolean(me));
    if (me) $('joined-name').textContent = me.name;
  }

  function lobbyTick(t) {
    show('lobby');
    if (t < exam.startAt) {
      $('count-label').textContent = 'Başlamasına';
      $('countdown').textContent = fmt(exam.startAt - t, true);
      $('start-btn').classList.add('hidden');
      $('start-hint').classList.remove('hidden');
    } else if (t < exam.joinUntil) {
      $('count-label').textContent = 'Sınava girmek için kalan süre';
      $('countdown').textContent = fmt(exam.joinUntil - t);
      $('start-btn').classList.toggle('hidden', !me);
      $('start-hint').classList.add('hidden');
    } else {
      $('count-label').textContent = 'Giriş süresi doldu. Sonuçlar';
      $('countdown').textContent = fmt(exam.closesAt - t);
      $('join-form').classList.add('hidden');
      $('start-btn').classList.add('hidden');
      $('start-hint').classList.add('hidden');
    }
  }

  $('join-form').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    $('join-error').textContent = '';
    const btn = $('join-form').querySelector('button');
    btn.disabled = true;
    const { ok, data } = await api('/api/join', { examId: exam.id, name: $('name').value });
    btn.disabled = false;
    if (!ok) { $('join-error').textContent = data.error || 'Kayıt olunamadı, tekrar dene.'; return; }
    me = { token: data.token, name: data.name };
    store.set('od-' + exam.id, me);
    exam.players++;
    prog = exam.sections.map((s, i) => ({ s: i, started: null, final: false, expired: false }));
    renderLobbyStatic();
    tick();
  });

  // ---------- İlerleme ----------
  async function loadProgress() {
    const { ok, status, data } = await api(`/api/progress?e=${encodeURIComponent(exam.id)}&t=${me.token}`);
    if (ok) prog = data.sections;
    else if (status === 403) { me = null; store.set('od-' + exam.id, null); renderLobbyStatic(); }
  }

  // Öğrencinin şu anki yeri: {kind: 'start'|'active'|'next'|'done', s}
  function where(t) {
    if (!prog) return null;
    const over = (p) => p.final || (p.deadline && t > p.deadline);
    if (exam.mode === 'genel') {
      const p = prog[0];
      if (!p.started) return { kind: 'start', s: 0 };
      return over(p) ? { kind: 'done' } : { kind: 'active', s: 0 };
    }
    for (const p of prog) {
      if (!p.started) return p.s === 0 ? { kind: 'start', s: 0 } : { kind: 'next', s: p.s };
      if (!over(p)) return { kind: 'active', s: p.s };
    }
    return { kind: 'done' };
  }

  async function openSection(s) {
    if (busy) return;
    busy = true;
    $('lobby-error').textContent = '';
    const { ok, data } = await api('/api/section', { examId: exam.id, token: me.token, s });
    busy = false;
    if (!ok) {
      if (data.done) { await loadProgress(); return; }
      $('lobby-error').textContent = data.error || 'Bölüm açılamadı.';
      return;
    }
    active = data;
    const saved = store.get(`od-ans-${exam.id}`) || {};
    for (const sec of data.sections) answers[sec.s] = { ...sec.answers, ...(saved[sec.s] || {}) };
    for (const sec of data.sections) { const p = prog[sec.s]; p.started = p.started || Date.now(); p.deadline = data.deadline; }
    renderSection();
    tick();
  }
  $('start-btn').addEventListener('click', () => openSection(0));
  $('next-btn').addEventListener('click', () => { const w = where(now()); if (w && w.kind === 'next') openSection(w.s); });

  // ---------- Sorular ----------
  function renderSection() {
    const wrap = $('qwrap');
    wrap.innerHTML = '';
    const secs = active.sections;
    $('sec-title').textContent = exam.mode === 'genel' ? exam.title : `${secs[0].s + 1}. bölüm: ${secs[0].name}`;
    const last = exam.mode === 'genel' || secs[0].s === exam.sections.length - 1;
    $('finish').textContent = last ? 'Sınavı bitir' : 'Bölümü bitir';
    $('confirm').classList.add('hidden');
    $('finish').classList.remove('hidden');
    for (const sec of secs) {
      if (secs.length > 1) { const h = document.createElement('h2'); h.className = 'section-title'; h.textContent = sec.name; wrap.appendChild(h); }
      const ol = document.createElement('ol');
      ol.className = 'qlist';
      sec.questions.forEach((q, i) => {
        const li = document.createElement('li');
        li.className = 'q';
        li.innerHTML = `<p class="qt"><span class="qn">${i + 1}.</span> <span class="qtext"></span></p><div class="opts"></div>`;
        li.querySelector('.qtext').textContent = q.q;
        const box = li.querySelector('.opts');
        q.o.forEach((text, k) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'opt';
          b.innerHTML = `<span class="letter">${L[k]}</span><span class="otext"></span>`;
          b.querySelector('.otext').textContent = text;
          b.addEventListener('click', () => pick(sec.s, i, k, box));
          box.appendChild(b);
        });
        paint(box, answers[sec.s][i]);
        ol.appendChild(li);
      });
      wrap.appendChild(ol);
    }
    $('save-state').textContent = '';
    updateProgress();
    show('exam');
  }
  function paint(box, sel) {
    [...box.children].forEach((b, j) => { b.classList.toggle('picked', sel === j); b.setAttribute('aria-pressed', sel === j ? 'true' : 'false'); });
  }
  function pick(s, i, k, box) {
    if (answers[s][i] === k) delete answers[s][i]; else answers[s][i] = k; // aynı şıkka yeniden basınca boş bırakır
    paint(box, answers[s][i]);
    store.set(`od-ans-${exam.id}`, answers);
    updateProgress();
    dirty = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => save(false), 700);
  }
  function counts() {
    let n = 0, total = 0;
    for (const sec of active.sections) { total += sec.questions.length; n += Object.keys(answers[sec.s] || {}).length; }
    return { n, total };
  }
  function updateProgress() { const c = counts(); $('progress').textContent = ` · ${c.n}/${c.total} cevaplandı`; }

  async function save(final) {
    if (!me || !active) return false;
    if (saving && !final) { clearTimeout(saveTimer); saveTimer = setTimeout(() => save(false), 500); return false; }
    saving = true; dirty = false;
    const payload = {};
    for (const sec of active.sections) payload[sec.s] = answers[sec.s] || {};
    $('save-state').textContent = 'Kaydediliyor…';
    let ok = false;
    try {
      const r = await api('/api/submit', { examId: exam.id, token: me.token, answers: payload, final: Boolean(final) });
      ok = r.ok;
      $('save-state').textContent = ok ? `Cevapların kaydedildi (${tr(Date.now(), { hour: '2-digit', minute: '2-digit', second: '2-digit' })}).` : (r.data.error || 'Kaydedilemedi, tekrar denenecek.');
      if (r.status === 409) ok = true; // bölüm zaten kapanmış
    } catch (_) {
      $('save-state').textContent = 'Bağlantı yok. Cevapların tarayıcıda duruyor, tekrar denenecek.';
    }
    saving = false;
    if (!ok) { dirty = true; clearTimeout(saveTimer); saveTimer = setTimeout(() => save(false), 3000); }
    return ok;
  }

  $('finish').addEventListener('click', () => {
    const c = counts();
    const empty = c.total - c.n;
    const last = $('finish').textContent === 'Sınavı bitir';
    $('confirm-text').textContent = (last ? 'Bitirdikten sonra cevaplarını değiştiremezsin.' : 'Bu bölüme geri dönemezsin.') + (empty ? ` ${empty} soru boş.` : '');
    $('confirm').classList.remove('hidden');
    $('finish').classList.add('hidden');
  });
  $('finish-no').addEventListener('click', () => { $('confirm').classList.add('hidden'); $('finish').classList.remove('hidden'); });
  $('finish-yes').addEventListener('click', async () => {
    $('finish-yes').disabled = true;
    clearTimeout(saveTimer);
    if (await save(true)) {
      for (const sec of active.sections) prog[sec.s].final = true;
      active = null;
      tick();
    }
    $('finish-yes').disabled = false;
  });

  // ---------- Sonuçlar ----------
  async function loadResults() {
    resultsLoaded = true;
    const t = me ? '&t=' + me.token : '';
    const { ok, data } = await api(`/api/results?e=${encodeURIComponent(exam.id)}${t}`);
    if (!ok) { setTimeout(() => { resultsLoaded = false; }, 4000); return; }
    show('results');
    $('results-title').textContent = exam.title;
    const board = $('board');
    board.innerHTML = data.top.length ? '' : '<li class="empty">Bu denemeye kimse cevap vermedi.</li>';
    for (const r of data.top) {
      const li = document.createElement('li');
      li.innerHTML = '<span class="rank"></span><span class="pname"></span><span class="sc"></span>';
      li.querySelector('.rank').textContent = r.rank;
      li.querySelector('.pname').textContent = r.name;
      li.querySelector('.sc').textContent = `${r.score} ${data.penalty ? 'net' : 'doğru'} · ${fmt(r.ms)}`;
      if (data.me && data.me.rank === r.rank) li.classList.add('me');
      board.appendChild(li);
    }
    if (data.me) {
      const g = data.me;
      $('my-score').classList.remove('hidden');
      $('my-score').innerHTML = `<div><b>${g.d}</b><span>doğru</span></div><div><b>${g.y}</b><span>yanlış</span></div><div><b>${g.b}</b><span>boş</span></div><div><b>${g.rank}.</b><span>sıra</span></div>`;
      $('my-result').textContent = `${g.name}, ${data.total} öğrenci içinde ${g.rank}. oldun.`;
      $('per').classList.remove('hidden');
      $('per').querySelector('tbody').innerHTML = g.per.map((p) => `<tr><td>${esc(p.name)}</td><td>${p.d}</td><td>${p.y}</td><td>${p.b}</td></tr>`).join('');
    } else {
      $('my-result').textContent = me ? 'Hiç cevap vermediğin için sıralamaya girmedin.' : `${data.total} öğrenci sıralamaya girdi.`;
    }
    $('results-note').textContent = `Sıralama önce ${data.penalty ? 'nete' : 'doğru sayısına'}, eşitlikte sınavda harcanan toplam süreye göredir. ${data.prize}`;
    const rv = $('review');
    rv.innerHTML = '';
    for (const sec of data.key) {
      const h = document.createElement('h3'); h.className = 'section-title'; h.textContent = sec.name; rv.appendChild(h);
      const ol = document.createElement('ol'); ol.className = 'qlist review';
      sec.questions.forEach((q, i) => {
        const li = document.createElement('li');
        li.className = 'q';
        li.innerHTML = `<p class="qt"><span class="qn">${i + 1}.</span> <span class="qtext"></span></p><div class="opts"></div>`;
        li.querySelector('.qtext').textContent = q.q;
        q.o.forEach((text, k) => {
          const d = document.createElement('div');
          const picked = q.mine === k;
          d.className = 'opt' + (k === q.a ? ' right' : picked ? ' wrong' : '');
          d.innerHTML = `<span class="letter">${L[k]}</span><span class="otext"></span>${picked ? '<span class="tag">Senin cevabın</span>' : ''}`;
          d.querySelector('.otext').textContent = text;
          li.querySelector('.opts').appendChild(d);
        });
        ol.appendChild(li);
      });
      rv.appendChild(ol);
    }
  }

  // ---------- Saat ----------
  function tick() {
    if (!exam) return;
    const t = now();
    if (t >= exam.closesAt + 6000) {
      if (dirty) save(false);
      if (!resultsLoaded) loadResults();
      if (view !== 'results') { show('done'); $('done-title').textContent = exam.title; $('done-text').textContent = 'Sonuçlar hesaplanıyor…'; $('done-count').textContent = '00:00'; }
      return;
    }
    if (!me || !prog) { lobbyTick(t); return; }
    const w = where(t);
    if (w.kind === 'start') { lobbyTick(t); return; }
    if (w.kind === 'active') {
      if (!active || active.sections[0].s !== w.s) { if (!busy) openSection(w.s); return; }
      const left = active.deadline - t;
      $('timer').textContent = fmt(left);
      $('timer').classList.toggle('low', left < 60000);
      return;
    }
    // Süre bittiyse son cevapları gönder.
    if (active) { if (dirty) save(false); active = null; }
    if (w.kind === 'next') {
      show('between');
      const prev = exam.sections[w.s - 1], next = exam.sections[w.s];
      $('between-title').textContent = exam.title;
      $('between-head').textContent = `${prev.name} bölümü bitti.`;
      $('between-text').textContent = `Sıradaki bölüm: ${next.name} (${next.count} soru, ${next.minutes} dakika). Hazır olduğunda başla; süre sen başlayınca işlemeye başlar.`;
      return;
    }
    show('done');
    $('done-title').textContent = exam.title;
    $('done-text').textContent = `Sonuçlar ve cevap anahtarı, sınav herkes için bitince ${hm(exam.closesAt)}'de açıklanacak. Bu sayfayı açık bırakabilirsin.`;
    $('done-count').textContent = fmt(exam.closesAt + 6000 - t);
  }

  async function load() {
    const { ok, data } = await api('/api/exams');
    if (!ok) { $('loading').innerHTML = '<p>Bağlantı kurulamadı. Sayfayı yenile.</p>'; show('loading'); return; }
    all = data;
    exam = all.exams.find((e) => e.grade === grade);
    if (!exam) { renderHome(); setInterval(() => renderHome(), 30000); return; }
    document.title = `${exam.grade}. sınıf · Online Deneme`;
    me = store.get('od-' + exam.id);
    answers = {};
    exam.sections.forEach((_, i) => { answers[i] = {}; });
    renderLobbyStatic();
    if (me) await loadProgress();
    tick();
    setInterval(tick, 250);
  }

  window.addEventListener('pagehide', () => {
    if (dirty && me && active && navigator.sendBeacon) {
      const payload = {};
      for (const sec of active.sections) payload[sec.s] = answers[sec.s] || {};
      navigator.sendBeacon('/api/submit', new Blob([JSON.stringify({ examId: exam.id, token: me.token, answers: payload })], { type: 'application/json' }));
    }
  });
  show('loading');
  load();
})();
