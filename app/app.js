(function () {
  const C = window.Core;
  const KEY = 'pdr-prep-state';
  const $view = document.getElementById('view');
  const $title = document.getElementById('title');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let state = load();
  let db = { topics: [], questions: [] }, byId = {}, checklist = [];
  let tab = 'topics';
  let session = null; // {mode:'practice', ids, i, picked} | {mode:'exam', ids, i, answers, end}
  let timerId = null;

  function load() { try { return Object.assign(C.emptyState(), JSON.parse(localStorage.getItem(KEY))); } catch { return C.emptyState(); } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} }

  async function loadData() {
    const get = u => fetch(u).then(r => r.ok ? r.json() : null).catch(() => null);
    const [q, ch] = await Promise.all([get('data/questions.json'), get('data/checklist.json')]);
    if (q && Array.isArray(q.questions)) db = q;
    if (ch && Array.isArray(ch.items)) checklist = ch.items;
    byId = Object.fromEntries(db.questions.map(x => [x.id, x]));
  }

  // ---------- навигация ----------
  document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
    if (session && session.mode === 'exam' && !confirmLeave()) return;
    stopTimer(); session = null; tab = b.dataset.tab; render();
  });
  function confirmLeave() { return confirm('Вийти з іспиту? Результат не збережеться.'); }

  function setTab() {
    document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    $title.textContent = { topics: 'Теми', exam: 'Іспит', drive: 'Водіння' }[tab];
  }

  function render() {
    setTab();
    if (session) return session.mode === 'exam' ? renderExamRun() : renderPractice();
    ({ topics: renderTopics, exam: renderExamHome, drive: renderDrive })[tab]();
    window.scrollTo(0, 0);
  }

  const noBase = () => `<div class="empty"><b>База питань ще не завантажена</b>Офіційні питання ГСЦ МВС з'являться тут після оновлення застосунку.</div>`;

  // ---------- Теми ----------
  function renderTopics() {
    if (!db.questions.length) { $view.innerHTML = noBase(); return; }
    const rep = C.repeatList(state, db.questions);
    let h = `<button class="btn" id="rep" ${rep.length ? '' : 'disabled style="opacity:.4"'}>Повторити помилки · ${rep.length}</button><h2>Теми</h2><div class="list">`;
    db.topics.forEach(t => {
      const s = C.topicStats(state, db.questions, t.id);
      const pct = s.total ? Math.round(s.learned / s.total * 100) : 0;
      h += `<button data-topic="${esc(t.id)}"><div style="flex:1"><div>${esc(t.title)}</div><div class="bar"><i style="width:${pct}%"></i></div></div><span class="num">${s.learned} з ${s.total}${s.learned === s.total && s.total ? ' ✓' : ''}</span></button>`;
    });
    $view.innerHTML = h + '</div>';
    $view.querySelector('#rep').onclick = () => rep.length && startPractice(C.shuffle(rep.map(q => q.id)), 'Повторення');
    $view.querySelectorAll('[data-topic]').forEach(b => b.onclick = () => {
      const t = db.topics.find(x => x.id === b.dataset.topic);
      const qs = db.questions.filter(q => q.topic === t.id);
      // спочатку невивчені, потім решта
      const notLearned = qs.filter(q => !(state.progress[q.id] && state.progress[q.id].last === true));
      const order = notLearned.concat(qs.filter(q => !notLearned.includes(q)));
      startPractice(order.map(q => q.id), t.title);
    });
  }

  function startPractice(ids, name) { session = { mode: 'practice', ids, i: 0, picked: null, name }; render(); }

  function qBlock(q) {
    return `${q.image ? `<img class="q-img" src="${esc(q.image)}" alt="">` : ''}<div class="q-text">${esc(q.text)}</div>`;
  }

  function renderPractice() {
    const s = session, q = byId[s.ids[s.i]];
    $title.textContent = s.name;
    let h = `<div class="row muted" style="margin-bottom:8px"><button id="back">‹ Назад</button><span>${s.i + 1} з ${s.ids.length}</span></div>${qBlock(q)}`;
    q.options.forEach((o, k) => {
      let cls = '';
      if (s.picked !== null) cls = k === q.answer ? 'ok' : (k === s.picked ? 'bad' : '');
      h += `<button class="opt ${cls}" data-k="${k}" ${s.picked !== null ? 'disabled' : ''}>${esc(o)}</button>`;
    });
    if (s.picked !== null) h += `<button class="btn" id="next" style="margin-top:12px">${s.i + 1 < s.ids.length ? 'Далі' : 'Завершити'}</button>`;
    $view.innerHTML = h;
    $view.querySelector('#back').onclick = () => { session = null; render(); };
    $view.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      s.picked = +b.dataset.k; C.answer(state, q.id, s.picked === q.answer); save(); renderPractice();
    });
    const n = $view.querySelector('#next');
    if (n) n.onclick = () => { if (s.i + 1 < s.ids.length) { s.i++; s.picked = null; renderPractice(); window.scrollTo(0, 0); } else { session = null; render(); } };
  }

  // ---------- Іспит ----------
  function renderExamHome() {
    if (!db.questions.length) { $view.innerHTML = noBase(); return; }
    const last = state.exams.slice(-5).reverse();
    const passed = state.exams.filter(e => e.passed).length;
    let h = `<div class="card"><div class="muted">Як у сервісному центрі МВС</div><div style="margin:6px 0 12px">${C.EXAM.count} питань · ${C.EXAM.minutes} хв · не більше ${C.EXAM.maxErrors} помилок</div><button class="btn" id="go">Почати іспит</button></div>`;
    if (last.length) {
      h += `<h2>Останні спроби · склав ${passed} з ${state.exams.length}</h2><div class="list">`;
      last.forEach(e => h += `<div><span>${new Date(e.at).toLocaleDateString('uk-UA')} · ${e.correct}/${e.total}</span><span class="pill ${e.passed ? 'ok' : 'bad'}">${e.passed ? 'склав' : 'не склав'}</span></div>`);
      h += '</div>';
    }
    $view.innerHTML = h;
    $view.querySelector('#go').onclick = () => {
      session = { mode: 'exam', ids: C.makeExam(db.questions), i: 0, answers: {}, end: Date.now() + C.EXAM.minutes * 60000 };
      startTimer(); render();
    };
  }

  function startTimer() {
    stopTimer();
    timerId = setInterval(() => {
      const t = document.getElementById('timer'); if (!session || session.mode !== 'exam') return stopTimer();
      const left = session.end - Date.now();
      if (left <= 0) return finishExam(true);
      if (t) { t.textContent = fmt(left); t.classList.toggle('low', left < 120000); }
    }, 500);
  }
  function stopTimer() { if (timerId) clearInterval(timerId); timerId = null; }
  const fmt = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  function renderExamRun() {
    const s = session, q = byId[s.ids[s.i]];
    $title.textContent = 'Іспит';
    let h = `<div class="row" style="margin-bottom:10px"><span class="muted">Питання ${s.i + 1} з ${s.ids.length}</span><span class="timer" id="timer">${fmt(s.end - Date.now())}</span></div><div class="dots">`;
    s.ids.forEach((id, k) => h += `<button data-go="${k}" class="${id in s.answers ? 'done' : ''} ${k === s.i ? 'cur' : ''}">${k + 1}</button>`);
    h += `</div>${qBlock(q)}`;
    q.options.forEach((o, k) => h += `<button class="opt ${s.answers[q.id] === k ? 'sel' : ''}" data-k="${k}">${esc(o)}</button>`);
    const all = s.ids.every(id => id in s.answers);
    h += `<button class="btn ${all ? '' : 'sec'}" id="fin" style="margin-top:12px">Завершити іспит</button>`;
    $view.innerHTML = h;
    $view.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { s.i = +b.dataset.go; renderExamRun(); });
    $view.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      s.answers[q.id] = +b.dataset.k;
      const nextFree = s.ids.findIndex((id, k) => k > s.i && !(id in s.answers));
      const anyFree = s.ids.findIndex(id => !(id in s.answers));
      if (nextFree >= 0) s.i = nextFree; else if (anyFree >= 0) s.i = anyFree;
      renderExamRun(); window.scrollTo(0, 0);
    });
    $view.querySelector('#fin').onclick = () => {
      const left = s.ids.filter(id => !(id in s.answers)).length;
      if (left && !confirm(`Без відповіді: ${left}. Вони зарахуються як помилки. Завершити?`)) return;
      finishExam(false);
    };
  }

  function finishExam(timeUp) {
    stopTimer();
    const s = session, g = C.gradeExam(s.ids, s.answers, byId, timeUp);
    s.ids.forEach(id => C.answer(state, id, s.answers[id] === byId[id].answer));
    state.exams.push({ at: Date.now(), correct: g.correct, total: g.total, passed: g.passed });
    save(); session = null; setTab();
    let h = `<div class="card" style="text-align:center"><div class="big" style="color:var(--${g.passed ? 'ok' : 'bad'})">${g.passed ? 'Склав' : 'Не склав'}</div><div class="muted">${g.correct} з ${g.total} правильно · помилок ${g.errors}${g.timeUp ? ' · час вийшов' : ''}</div></div>`;
    if (g.wrong.length) {
      h += `<h2>Помилки — вже додані в «Повторити»</h2>`;
      g.wrong.forEach(id => {
        const q = byId[id], a = s.answers[id];
        h += `<div class="card">${qBlock(q)}${a !== undefined ? `<div class="opt bad">${esc(q.options[a])}</div>` : '<div class="muted" style="margin-bottom:8px">Без відповіді</div>'}<div class="opt ok">${esc(q.options[q.answer])}</div></div>`;
      });
    }
    h += `<button class="btn" id="again">Ще раз</button><button class="btn sec" id="home">До іспитів</button>`;
    $view.innerHTML = h; window.scrollTo(0, 0);
    $view.querySelector('#again').onclick = () => { renderExamHome(); $view.querySelector('#go').click(); };
    $view.querySelector('#home').onclick = render;
  }

  // ---------- Водіння ----------
  function renderDrive() {
    const total = C.totalHours(state);
    const today = new Date().toISOString().slice(0, 10);
    let h = `<div class="card row"><div><div class="muted">Усього практики</div><div class="big">${total.toLocaleString('uk-UA')} год</div></div><div class="num">${state.lessons.length} ${plural(state.lessons.length)}</div></div>
    <div class="card"><div style="font-weight:600">Нове заняття</div>
      <div class="row"><div style="flex:1"><label>Дата</label><input type="date" id="d" value="${today}"></div><div style="width:110px"><label>Годин</label><input type="number" id="hrs" step="0.25" min="0.25" value="1.5" inputmode="decimal"></div></div>
      <label>Що відпрацював</label><input id="what" placeholder="місто, паркування">
      <label>Нотатка</label><input id="note" placeholder="глох на старті">
      <button class="btn" id="add" style="margin-top:12px">Додати</button></div>`;
    if (state.lessons.length) {
      h += '<h2>Заняття</h2><div class="list">';
      state.lessons.forEach(l => h += `<div><div><div>${new Date(l.date + 'T00:00').toLocaleDateString('uk-UA', { day: 'numeric', month: 'short' })} · ${esc(l.what || 'заняття')}</div>${l.note ? `<div class="muted">${esc(l.note)}</div>` : ''}</div><span class="row" style="gap:8px"><span class="num">${l.hours.toLocaleString('uk-UA')} год</span><button data-del="${l.id}" class="muted" aria-label="Видалити">✕</button></span></div>`);
      h += '</div>';
    }
    const done = checklist.filter(c => state.checks[c.id]).length;
    h += `<h2>Чек-лист практичного іспиту${checklist.length ? ` · ${done} з ${checklist.length}` : ''}</h2>`;
    if (!checklist.length) h += `<div class="card muted">Чек-лист ГСЦ МВС з'явиться разом з базою питань.</div>`;
    else { h += '<div class="list">'; checklist.forEach(c => h += `<label class="check" style="margin:0;color:var(--fg);font-size:16px"><input type="checkbox" data-c="${esc(c.id)}" ${state.checks[c.id] ? 'checked' : ''}><span><span class="muted" style="font-size:12px">${esc(c.group || '')}</span><br>${esc(c.title)}${c.hint ? `<br><span class="muted" style="font-size:13px">${esc(c.hint)}</span>` : ''}</span></label>`); h += '</div>'; }
    $view.innerHTML = h;
    $view.querySelector('#add').onclick = () => {
      try { C.addLesson(state, { date: v('d'), hours: v('hrs').replace(',', '.'), what: v('what').trim(), note: v('note').trim() }); save(); renderDrive(); }
      catch { alert('Вкажи дату і кількість годин'); }
    };
    $view.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
      if (!confirm('Видалити заняття?')) return;
      state.lessons = state.lessons.filter(l => l.id !== b.dataset.del); save(); renderDrive();
    });
    $view.querySelectorAll('[data-c]').forEach(b => b.onchange = () => { C.toggleCheck(state, b.dataset.c); save(); renderDrive(); });
  }
  const v = id => document.getElementById(id).value;
  const plural = n => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'заняття' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'заняття' : 'занять'; };

  // ---------- Меню: копія ----------
  document.getElementById('menuBtn').onclick = () => {
    const el = document.createElement('div'); el.className = 'sheet';
    el.innerHTML = `<div><div style="font-weight:600;margin-bottom:4px">Резервна копія</div><div class="muted" style="margin-bottom:12px">Прогрес зберігається лише на цьому телефоні. Збережи копію у Файли, щоб не втратити його.</div>
      <button class="btn" id="exp">Зберегти копію</button><button class="btn sec" id="imp">Відновити з копії</button><button class="btn sec" id="cl">Закрити</button></div>`;
    document.body.appendChild(el);
    const close = () => el.remove();
    el.onclick = e => { if (e.target === el) close(); };
    el.querySelector('#cl').onclick = close;
    el.querySelector('#exp').onclick = async () => {
      const name = `pdr-kopiya-${new Date().toISOString().slice(0, 10)}.json`;
      const file = new File([C.exportState(state)], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch {} }
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
      close();
    };
    el.querySelector('#imp').onclick = () => { close(); document.getElementById('importFile').click(); };
  };
  document.getElementById('importFile').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const s = C.importState(await f.text());
      if (!confirm('Замінити поточний прогрес даними з копії?')) return;
      state = s; save(); session = null; render(); alert('Прогрес відновлено');
    } catch (err) { alert(err.message || 'Не вдалося прочитати файл'); }
  };

  if ('serviceWorker' in navigator && location.protocol !== 'file:') { navigator.serviceWorker.register('sw.js').catch(() => {}); navigator.serviceWorker.ready.then(r => r.active && r.active.postMessage('cache-images')); }
  loadData().then(render);
})();
