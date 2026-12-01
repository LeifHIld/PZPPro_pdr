// Проверка официальной базы: структура, ответы в пределах вариантов, картинки на месте.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const app = path.join(__dirname, '..');
const db = require('../data/questions.json');
const ch = require('../data/checklist.json');

assert.ok(db.topics.length >= 40, 'тем');
assert.strictEqual(db.questions.length, 1762, 'питань категорії B');
const ids = new Set();
const topicIds = new Set(db.topics.map(t => t.id));
for (const q of db.questions) {
  assert.ok(!ids.has(q.id), 'дубль ' + q.id); ids.add(q.id);
  assert.ok(topicIds.has(q.topic), 'тема ' + q.id);
  assert.ok(q.text && q.text.length > 5, 'текст ' + q.id);
  assert.ok(Array.isArray(q.options) && q.options.length >= 2 && q.options.length <= 5, 'варіанти ' + q.id);
  assert.ok(q.options.every(o => o.trim()), 'порожній варіант ' + q.id);
  assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length, 'відповідь ' + q.id);
  if (q.image) assert.ok(fs.existsSync(path.join(app, q.image)), 'картинка ' + q.id);
}
for (const t of db.topics) assert.ok(db.questions.some(q => q.topic === t.id), 'порожня тема ' + t.id);
// выборочная сверка с PDF ГСЦ (вопрос → вариант)
const spot = { '1-1': 3, '1-2': 1, '1-3': 4, '1-4': 1, '20-27': 4, '33-346': 1, '16.2-52': 4, '35-168': 1, '25-1': 4, '45-33': 3 };
for (const [id, a] of Object.entries(spot)) assert.strictEqual(db.questions.find(q => q.id === id).answer + 1, a, 'сверка ' + id);
assert.ok(ch.items.length >= 5 && ch.items.every(c => c.id && c.title), 'чек-лист');
console.log('data ok:', db.questions.length, 'питань,', db.topics.length, 'тем,', db.questions.filter(q => q.image).length, 'картинок,', ch.items.length, 'пунктів чек-листа');
