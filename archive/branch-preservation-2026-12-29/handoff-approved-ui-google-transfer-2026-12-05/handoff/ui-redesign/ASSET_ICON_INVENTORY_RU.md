# Инвентарь дизайна: изображения, SVG, шрифты и зависимости

Источник: `BeautyNadolice/hdrezka-tracker`, PR #51, branch `fix/approved-artwork-icons-2026-12-05`, commit `0c649092f505daeabbd07f38324121d577dce361`.

## 1. Изображения

| Файл | Размер исходника | Назначение |
|---|---:|---|
| `hdrezka-desktop-header.webp` | 5 642 bytes | Чистая фоновая иллюстрация: сакура, полная луна, пагода; используется в верхнем hero/header |
| `hdrezka-desktop-sidebar.webp` | 2 930 bytes | Чистая фоновая иллюстрация: Fuji, torii, sakura; нижняя часть desktop sidebar |
| `approved-ui-target-reference-480px.webp` | 9 694 bytes | Уменьшенная копия утверждённого скриншота всего интерфейса для визуального ориентира |

Оригинальный полный скриншот высокого разрешения остаётся в ChatGPT Library: `HDREZKA_TRACKER_APPROVED_UI_TARGET_2026-12-05.webp`. В архив включена компактная копия, чтобы сохранить общий вид целевого интерфейса. Полная спецификация решений находится в `reference/APPROVED_UI_TARGET_SPEC_2026-12-05.md`.

**Не использовать полный скриншот как CSS background.** В нём есть интерфейс и текст. В качестве декоративных background layers использовать только две отдельные artwork-only WEBP иллюстрации.

## 2. SVG-иконки

Отдельного каталога PNG/SVG иконок нет: основные иконки реализованы как inline SVG прямо в коде.

### В `app/page.tsx`
Объект `iconPaths` и helper `UiIcon` содержат:
- `play` — Дивлюся;
- `star` — Нові серії;
- `check` — Переглянуто;
- `clock` — Очікую нові серії;
- `bookmark` — На потім;
- `ban` — Не зацікавило / status marker;
- `layers` — Усього и распределение типов;
- `chart` — распределение по статусам;
- `film`, `tv`, `clapper`, `gamepad` — типы контента;
- `bell` — Оновлення;
- `rocket` — Продовження;
- `grid`, `list` — навигация;
- `plus` — добавление;
- `settings`, `history`, `refresh`, `info`, `search`, `more`, `library` — действия и элементы библиотеки.

### В `components/SyncManager.tsx`
Inline SVG icons добавлены для:
- Налаштування;
- Історія;
- Синхронізувати.

SVG используют единый outline стиль: viewBox 24×24, stroke currentColor, linecap/linejoin round. Точные paths находятся в сохранённых исходниках, не перерисовывать вручную без необходимости.

## 3. Шрифты и внешние зависимости
- В CSS нет `@import` и нет `@font-face`.
- Шрифт использует системный стек: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif.
- Внешняя библиотека иконок не подключается; отдельный npm icon package не нужен.
- Для Google HtmlService не добавлять внешнюю загрузку шрифта/иконок, если она не нужна. Предпочтительно сохранить inline SVG и system font stack.
- Не делать Vercel asset host обязательной зависимостью Google Edition: сами изображения находятся в handoff package и должны быть локально встроены/размещены в рамках существующего Apps Script проекта безопасным способом.

## 4. Геометрия и ключевые стили
Точные CSS правила — в `reference/approved-ui-pr51/app/globals.css`.
- desktop sidebar: 244px;
- desktop header: 146px;
- content gutters: около 22px;
- artwork header: полноразмерный hero layer;
- artwork sidebar: отдельный нижний scenic layer;
- responsive breakpoints и исходные mobile rules нужно сохранить и проверить.

## 5. Никаких браузерных расширений для UI
В утверждённом UI пакете нет обязательного браузерного расширения, стороннего икон-пака, отдельного font pack или runtime CDN. Вся необходимая графика UI — это два WEBP artwork-файла и inline SVG paths в исходниках.
