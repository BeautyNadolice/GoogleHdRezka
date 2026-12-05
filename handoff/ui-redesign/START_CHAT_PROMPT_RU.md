# Готовый текст для нового чата проекта HDRezka Tracker

Скопируй весь текст ниже в новый чат внутри проекта, а также приложи ZIP-архив этой передачи.

---

Продолжаем существующий проект **HDRezka Tracker**. Этот чат посвящён переносу утверждённого нового дизайна сайта в Google Apps Script Edition.

Я приложил архив `HDREZKA_GOOGLE_UI_HANDOFF_2026-12-05`. Сначала полностью изучи его, не начинай сразу менять код. В пакете есть две контрольные точки Google source: оригинальная 0.1.7-dev до предыдущей попытки визуальной подготовки и промежуточная 0.1.8-dev после неё. Прочитай `GOOGLE_SOURCE_STATE_RU.md` и не перепутай их.

## Цель
Нужно перенести утверждённый внешний вид из React/Next.js версии HDRezka Tracker в существующую Google Apps Script страницу на HtmlService (`Index.html`), сохранив текущий Google backend (`Code.gs`) и все существующие функции.

Это не новый проект и не новая библиотека. Это визуальное обновление уже существующей Google Edition.

## Обязательное чтение
1. `START_HERE_RU.md`
2. `DESIGN_SPEC_RU.md`
3. `MIGRATION_CHECKLIST_RU.md`
4. `reference/approved-ui-pr51/docs/HDREZKA_TRACKER_UI_HANDOFF_2026-12-05.md`
5. `reference/approved-ui-pr51/app/page.tsx`
6. `reference/approved-ui-pr51/app/globals.css`
7. `reference/approved-ui-pr51/components/SyncManager.tsx`
8. `GOOGLE_SOURCE_STATE_RU.md`
9. `reference/google-baseline-0.1.7/Code.gs` и `Index.html` — исходная контрольная точка 0.1.7-dev.
10. `reference/google-current/Code.gs` и `Index.html` — промежуточный snapshot 0.1.8-dev; не считать финальным UI port.
11. `reference/google-current/PROJECT_INSTRUCTION.md` и `AUDIT.md`

## Источник дизайна
Точный эталон — GitHub:
- repo: `BeautyNadolice/hdrezka-tracker`
- PR: #51
- branch: `fix/approved-artwork-icons-2026-12-05`
- pinned head на момент архива: `0c649092f505daeabbd07f38324121d577dce361`

В архиве лежат полные исходники UI, CSS, SyncManager и две оригинальные artwork-иллюстрации в Base64. Если нужно восстановить изображения, выполни локально `python RESTORE_ASSETS.py` из каталога `handoff/ui-redesign`.

## Что переносить визуально
- тёмный navy/violet интерфейс;
- sidebar шириной 244px на desktop;
- header/hero высотой 146px на desktop;
- полная фоновая иллюстрация сакура / луна / пагода в header;
- отдельная иллюстрация Fuji / torii / sakura в нижней части sidebar;
- единая система outline SVG icons: навигация, KPI, аналитика, обновления, продолжения, заголовок библиотеки, статусы, row menu, Settings, History, Sync;
- семь KPI карточек;
- панели распределения по статусам и типам;
- teaser-карточки обновлений и продолжений;
- таблица библиотеки;
- у кнопки `Додати тайтл` должны быть иконка плюс и видимый текст;
- стили, размеры, отступы и desktop overrides брать из исходного `globals.css`, не придумывать заново.

## Как работать с кодом
React/Next.js `page.tsx` — это визуальный и функциональный референс, а не файл для прямой замены Google `Index.html`. Нельзя вставлять JSX в Apps Script HtmlService.

Нужно портировать HTML/CSS/inline SVG в актуальный `Index.html`, сначала установив фактическую версию активного Apps Script проекта. `google-baseline-0.1.7` — исходная контрольная точка; `google-current` — промежуточный снимок репозитория после предыдущей подготовки, а не доказательство состояния live deployment. Сохранить `google.script.run`, все backend-функции, DOM IDs и текущие контракты. Не копировать старый UI draft целиком и не перезаписывать backend по архивному snapshot.

Не переносить Next.js API routes, fetch endpoints, OAuth или Vercel backend в Apps Script. Не заменять текущий Google backend React-логикой.

## Что категорически нельзя менять
- существующий Google Apps Script project и его deployment identity;
- Google Drive library и её данные;
- Script Properties, Drive IDs, токены и секреты;
- backend handlers, revision checks, ScriptLock, backup/restore, read-back;
- HTML import, JSON import, operation history и backup controls;
- реальные действия всех кнопок и ограничения удаления;
- внутренние значения статусов/типов/источников.

Отдельно проверь семантику статусов: в React PR #51 видимая подпись `Брошено` отображалась как «Не зацікавило», а в Google Edition текущая логика разделяет старый `Брошено` и новый `Не зацікавило`. Не объединять эти статусы и не мигрировать сохранённые значения без отдельного согласования.

## Порядок работы
1. Сначала составь карту различий между React UI и Google HtmlService.
2. Составь таблицу соответствия всех кнопок, DOM IDs и backend handlers.
3. Подготовь план переноса и список рисков.
4. После этого портируй только визуальный слой.
5. Проверь синтаксис Code.gs и inline JS, все DOM references, все callbacks, формы, импорт, историю, резервные копии и восстановление.
6. Проведи визуальную проверку desktop и responsive без записи в Drive.
7. Подготовь diff и подробный отчёт.

## Ограничения на этом этапе
**Не публиковать, не деплоить, не синхронизировать, не импортировать и не выполнять Drive write.** Не запускать `setupGoogleEdition()`, sync, cron, restore или тестовые записи. Не менять Vercel Production. Сначала подготовить код и показать результат мне для проверки.

Если какого-то файла или контекста не хватает, сообщи точно, что недоступно. Не додумывай и не подменяй исходный дизайн общими шаблонами.
