// Чистая логика без DOM — тестируется в node.
(function (root) {
  const EXAM = { count: 20, minutes: 20, maxErrors: 2 }; // сверено с ГСЦ МВС: 20 питань, 20 хв, не більше 2 помилок
  const REPEAT_STREAK = 3;

  function emptyState() {
    return { v: 1, progress: {}, lessons: [], checks: {}, exams: [] };
  }

  // Ответ на вопрос: обновляет прогресс и очередь повтора.
  function answer(state, qid, correct) {
    const p = state.progress[qid] || { right: 0, wrong: 0, streak: 0, repeat: false, last: null };
    if (correct) {
      p.right++; p.streak++;
      if (p.repeat && p.streak >= REPEAT_STREAK) p.repeat = false;
    } else {
      p.wrong++; p.streak = 0; p.repeat = true;
    }
    p.last = correct;
    state.progress[qid] = p;
    return p;
  }

  function repeatList(state, questions) {
    return questions.filter(q => state.progress[q.id] && state.progress[q.id].repeat);
  }

  function topicStats(state, questions, topicId) {
    const qs = questions.filter(q => q.topic === topicId);
    const learned = qs.filter(q => { const p = state.progress[q.id]; return p && p.last === true && !p.repeat; }).length;
    return { learned, total: qs.length };
  }

  function shuffle(arr, rnd = Math.random) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function makeExam(questions, rnd) {
    return shuffle(questions, rnd).slice(0, Math.min(EXAM.count, questions.length)).map(q => q.id);
  }

  // answers: {qid: выбранный индекс}; timeUp: истекло ли время
  function gradeExam(ids, answers, byId, timeUp) {
    const wrong = ids.filter(id => answers[id] !== byId[id].answer);
    const errors = wrong.length;
    const passed = !timeUp && errors <= EXAM.maxErrors;
    return { errors, correct: ids.length - errors, total: ids.length, passed, wrong, timeUp: !!timeUp };
  }

  function addLesson(state, l) {
    const hours = Math.round(Number(l.hours) * 4) / 4;
    if (!l.date || !(hours > 0)) throw new Error('bad lesson');
    const lesson = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), date: l.date, hours, what: l.what || '', note: l.note || '' };
    state.lessons.push(lesson);
    state.lessons.sort((a, b) => b.date.localeCompare(a.date));
    return lesson;
  }

  function totalHours(state) {
    return state.lessons.reduce((s, l) => s + l.hours, 0);
  }

  function toggleCheck(state, id) { state.checks[id] = !state.checks[id]; if (!state.checks[id]) delete state.checks[id]; }

  function exportState(state) { return JSON.stringify({ app: 'pdr-prep', exported: new Date().toISOString(), state }); }

  function importState(text) {
    const o = JSON.parse(text);
    if (!o || o.app !== 'pdr-prep' || !o.state || typeof o.state.progress !== 'object') throw new Error('Це не копія цього застосунку');
    return Object.assign(emptyState(), o.state);
  }

  const api = { EXAM, REPEAT_STREAK, emptyState, answer, repeatList, topicStats, shuffle, makeExam, gradeExam, addLesson, totalHours, toggleCheck, exportState, importState };
  if (typeof module !== 'undefined') module.exports = api; else root.Core = api;
})(this);
