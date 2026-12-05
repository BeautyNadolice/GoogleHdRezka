# HDRezka Google UI handoff — пакет передачи

## Назначение
Полный комплект исходников и документов для следующего чата, в котором будет выполняться только перенос утверждённого дизайна в Google HtmlService. Пакет не предназначен для непосредственного деплоя.

## Структура
- `START_HERE_RU.md` — краткая карта пакета и порядок чтения.
- `START_CHAT_PROMPT_RU.md` — готовый prompt для нового чата.
- `DESIGN_SPEC_RU.md` — визуальная спецификация.
- `MIGRATION_CHECKLIST_RU.md` — чек-лист безопасного переноса.
- `RESTORE_ASSETS.py` — восстановление WEBP из base64.
- `reference/approved-ui-pr51/` — точные исходники утверждённого React UI, CSS, SyncManager, исходный handoff, две оригинальные artwork-иллюстрации и компактная копия утверждённого скриншота.
- `reference/APPROVED_UI_TARGET_SPEC_2026-12-05.md` — решения пользователя по визуальному виду и поведению интерфейса.
- `reference/google-baseline-0.1.7/` — первоначальный Google source до предыдущей визуальной подготовки.
- `reference/google-current/` — промежуточный snapshot GitHub main 0.1.8-dev после предыдущей подготовки; это не финальный порт дизайна.
- `GOOGLE_SOURCE_STATE_RU.md` — объясняет, какую контрольную точку для чего использовать.

## Версии и источники
- Approved UI: `BeautyNadolice/hdrezka-tracker`, PR #51, branch `fix/approved-artwork-icons-2026-12-05`, head `0c649092f505daeabbd07f38324121d577dce361`.
- Google source snapshot: `BeautyNadolice/GoogleHdRezka`, branch `main`, source version `0.1.8-dev` (проверь фактический текущий head перед изменениями).
- Этот handoff package: branch `handoff/approved-ui-google-transfer-2026-12-05`.

## Важное
- UI reference содержит React/Next.js код. Он не является drop-in Google Apps Script HTML.
- SVG иконки встроены в исходный код; отдельный npm icon package не нужен.
- Изображения находятся в base64 text form и восстанавливаются скриптом.
- Google backend snapshot приложен для анализа и сравнения. Не перезаписывать текущий backend по snapshot без проверки.
- Не включены реальные данные, cookies, OAuth tokens, private IDs, Script Properties или секреты.
- Никаких операций с Google Drive или публикаций этим пакетом не выполнялось.

## Быстрый старт
1. Распаковать ZIP.
2. Прочитать `START_HERE_RU.md`.
3. Прочитать `START_CHAT_PROMPT_RU.md` и вставить его в новый чат вместе с архивом.
4. При необходимости восстановить WEBP: `python RESTORE_ASSETS.py`.
