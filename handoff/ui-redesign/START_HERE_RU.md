# Передача дизайна HDRezka Tracker в чат Google Edition

**Назначение:** этот пакет подготовлен для продолжения переноса утверждённого внешнего вида HDRezka Tracker в существующую Google Apps Script Edition. Это пакет передачи исходников и спецификации, а не публикация и не синхронизация.

## Что является источником дизайна

- Основной эталонный источник: GitHub PR #51 в `BeautyNadolice/hdrezka-tracker`.
- Ветка: `fix/approved-artwork-icons-2026-12-05`.
- Зафиксированный HEAD на момент упаковки: `0c649092f505daeabbd07f38324121d577dce361`.
- Исходный handoff: `reference/approved-ui-pr51/docs/HDREZKA_TRACKER_UI_HANDOFF_2026-12-05.md`.
- Исходные React/Next.js файлы сохранены в `reference/approved-ui-pr51/`.
- Текущий Google Apps Script исходник сохранён в `reference/google-current/`.

PR #51 открыт и не слит в main. Он является визуальным источником. Не следует считать его опубликованной Production-версией.

## Состав

### `reference/approved-ui-pr51/` — утверждённый UI
- `app/page.tsx` — React/Next.js эталон страницы, структура, названия классов, состояния, иконки SVG и видимые подписи.
- `app/globals.css` — точные стили, сетки, размеры, фоновые слои, desktop/mobile media queries.
- `components/SyncManager.tsx` — эталон иконок и кнопок Настройки / История / Синхронизировать.
- `assets/*.webp` — две оригинальные WEBP-иллюстрации; также сохранены Base64-копии.
- `assets/approved-ui-target-reference-480px.webp` — компактная копия утверждённого скриншота целевого интерфейса. Оригинал высокого разрешения остаётся в ChatGPT Library под именем `HDREZKA_TRACKER_APPROVED_UI_TARGET_2026-12-05.webp`.
- `reference/APPROVED_UI_TARGET_SPEC_2026-12-05.md` — полная спецификация решений пользователя.
- `docs/HDREZKA_TRACKER_UI_HANDOFF_2026-12-05.md` — исходная инструкция из PR #51.

### `reference/google-baseline-0.1.7/` — исходная Google Edition до предыдущей визуальной подготовки
- Commit `1f32dbfdf342a36e53767bcde5b869b248952e04`, version `0.1.7-dev`.
- Первоначальные Code.gs, Index.html, manifest, README и baseline tests.

### `reference/google-current/` — снимок Google main после предыдущей подготовки
- `Code.gs` — действующий исходный backend snapshot.
- `Index.html` — действующий исходный Google HtmlService frontend snapshot.
- `appsscript.json` — manifest.
- Остальные документы и тесты — инструкции/аудит/план проверок, созданные при предыдущей подготовке. Это промежуточный снимок, а не утверждённый окончательный порт UI.

Сначала прочитай `GOOGLE_SOURCE_STATE_RU.md`, чтобы не перепутать две контрольные точки.

## Что требуется сделать в принимающем чате

1. Сначала прочитать этот файл, исходный UI handoff и `DESIGN_SPEC_RU.md`.
2. Сравнить `reference/google-current/Index.html` и `reference/google-current/Code.gs` с текущими файлами рабочего Google-проекта. Snapshot — контрольная точка, но не обязательно более новый источник.
3. Взять визуальную структуру, классы, CSS-переменные, SVG icon paths и иллюстрации из PR #51.
4. Перенести дизайн на Google HtmlService. Это отдельная реализация: JSX/React не вставлять в `Index.html` напрямую.
5. Сохранить все существующие Google-функции, `google.script.run` вызовы, backend handlers, Drive IDs, Script Properties, revision checks, backup/restore, operation logs, import/export и реальные данные.
6. Все кнопки должны сохранить смысл и реальное действие. Не создавать декоративные кнопки, которые ничего не делают.
7. Проверить DOM ID и все обработчики, включая add/edit/delete, фильтры, историю, резервные копии, импорт и восстановление.
8. Проверять только локально/статически и на изолированной копии интерфейса. Не выполнять Drive write, import, restore, sync или setup ради визуальной проверки.
9. Подготовить diff и подробный отчёт; ждать подтверждения пользователя до записи в основной Google-проект.

## Критически важно

- Не публиковать и не деплоить.
- Не менять Production, Vercel, Google Apps Script deployment или URL.
- Не запускать `setupGoogleEdition()`.
- Не создавать второй Apps Script project, второй Drive folder, test library или отдельную базу.
- Не выполнять синхронизацию HDRezka, OAuth, cron или запросы, которые меняют данные.
- Не подменять реальные записи тестовыми данными.
- Не менять внутренние значения статусов/источников только ради перевода подписей.
- Не переносить Next.js backend или API-роуты из React-проекта в Google Edition.

## Что не входит в эту передачу

- Секреты, cookies, OAuth refresh/access tokens, Script Properties и реальные Drive IDs.
- Полная библиотека пользователя `library.json`.
- Рабочий Vercel backend, API routes или production environment.
- Фактическая проверка визуального совпадения в браузере: она должна быть выполнена в принимающем чате после реализации.

## Смысл передачи

Нужно не «переделать Google-приложение с нуля», а аккуратно перенести утверждённый визуальный слой на существующую Google Edition, сохранив её backend и реальные функции.
