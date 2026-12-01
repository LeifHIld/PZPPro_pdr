# Сборка базы из PDF ГСЦ

Скрипты, которыми собрана `app/data/questions.json` (наказ ГСЦ № 225 від 29.10.2025, категорія B).
Аргумент `S` — рабочая папка с `src/nakaz.pdf`, `src/answers.pdf`, `src/checklist.pdf` и `out/`.
Нужен venv с `pymupdf`, `rapidocr_onnxruntime`, `opencv`.

1. `parse.py S` — строки текста и картинки из PDF вопросов → `out/items.json`
2. `qparse.py S` — разделы, вопросы, варианты → `out/qs.json`
3. `ocr_ans.py S`, затем `deskew.py S` — рендер и OCR таблицы ответов (скан)
4. `bands.py S` → `asm8.py S` — строки таблицы, сопоставление с номерами вопросов → `out/ansmap.json`
5. `uncertain.py S` → `shape.py S` — неуверенные ячейки, листы для проверки на глаз (`out/ones_*.png`, `out/other_*.png`)
6. `final_ans.py S` — итоговые ответы; здесь вписаны ячейки, прочитанные вручную по листам
7. `build.py S <project>` — `app/data/questions.json` и `app/data/img/*.webp`
8. `sample.py S` — лист из 30 случайных ответов для выборочной сверки

После сборки: `node app/test/data.test.js`.
