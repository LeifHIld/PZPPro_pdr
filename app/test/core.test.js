const assert = require('assert');
const C = require('../core.js');

const qs = Array.from({ length: 30 }, (_, i) => ({ id: 'q' + i, topic: i < 10 ? 't1' : 't2', text: 'Тест ' + i, options: ['a', 'b', 'c'], answer: i % 3 }));
const byId = Object.fromEntries(qs.map(q => [q.id, q]));

// повтор ошибок
let s = C.emptyState();
C.answer(s, 'q0', false);
assert.deepStrictEqual(C.repeatList(s, qs).map(q => q.id), ['q0']);
C.answer(s, 'q0', true); C.answer(s, 'q0', true);
assert.strictEqual(C.repeatList(s, qs).length, 1, 'ещё в повторе после 2 правильных');
C.answer(s, 'q0', true);
assert.strictEqual(C.repeatList(s, qs).length, 0, 'ушёл после 3 подряд');
C.answer(s, 'q1', false); C.answer(s, 'q1', true); C.answer(s, 'q1', false);
assert.strictEqual(s.progress.q1.streak, 0);

// прогресс темы
C.answer(s, 'q2', true);
assert.deepStrictEqual(C.topicStats(s, qs, 't1'), { learned: 2, total: 10 }); // q0, q2
assert.deepStrictEqual(C.topicStats(s, qs, 't2'), { learned: 0, total: 20 });

// экзамен
const ids = C.makeExam(qs);
assert.strictEqual(ids.length, 20);
assert.strictEqual(new Set(ids).size, 20);
const ans = Object.fromEntries(ids.map(id => [id, byId[id].answer]));
assert.strictEqual(C.gradeExam(ids, ans, byId).passed, true);
ans[ids[0]] = 9; ans[ids[1]] = 9;
let g = C.gradeExam(ids, ans, byId);
assert.ok(g.passed && g.errors === 2);
ans[ids[2]] = 9;
g = C.gradeExam(ids, ans, byId);
assert.ok(!g.passed && g.errors === 3 && g.wrong.length === 3);
assert.strictEqual(C.gradeExam(ids, {}, byId).errors, 20, 'без ответа = ошибка');
const full = Object.fromEntries(ids.map(id => [id, byId[id].answer]));
assert.strictEqual(C.gradeExam(ids, full, byId, true).passed, false, 'время вышло');

// журнал и чек-лист
C.addLesson(s, { date: '2027-03-12', hours: 1.5, what: 'місто' });
C.addLesson(s, { date: '2027-03-15', hours: '2' });
assert.strictEqual(C.totalHours(s), 3.5);
assert.strictEqual(s.lessons[0].date, '2027-03-15');
assert.throws(() => C.addLesson(s, { date: '2027-03-16', hours: 0 }));
C.toggleCheck(s, 'c1'); assert.ok(s.checks.c1); C.toggleCheck(s, 'c1'); assert.ok(!('c1' in s.checks));

// копия
const back = C.importState(C.exportState(s));
assert.deepStrictEqual(back, s);
assert.throws(() => C.importState('{"a":1}'));

console.log('core: все проверки прошли');
