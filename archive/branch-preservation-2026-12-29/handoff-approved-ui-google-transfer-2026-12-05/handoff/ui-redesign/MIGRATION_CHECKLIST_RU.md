# План переноса дизайна в Google HtmlService

## A. До начала
- [ ] Прочитать START_HERE_RU.md и DESIGN_SPEC_RU.md.
- [ ] Прочитать исходный UI handoff из PR #51.
- [ ] Изучить весь Google Code.gs и Index.html в текущем рабочем проекте; snapshot в архиве использовать для сравнения.
- [ ] Установить фактический текущий head/версию Google-кода, не полагаться на старый snapshot.
- [ ] Составить список всех текущих DOM IDs, обработчиков, google.script.run calls и функций backend.
- [ ] Восстановить две WEBP иллюстрации из base64 и проверить, что файлы валидны.
- [ ] Не запускать никаких Google операций, изменяющих данные.

## B. Визуальный перенос
- [ ] Перенести палитру и дизайн-токены из globals.css.
- [ ] Перенести layout: sidebar 244px desktop, hero 146px desktop, gutters около 22px.
- [ ] Перенести две artwork-only иллюстрации.
- [ ] Перенести inline SVG icon map/helper из page.tsx.
- [ ] Перенести иконки в навигацию и статусы.
- [ ] Перенести иконки в семь KPI карточек.
- [ ] Перенести icons в analytics panels, update/continuation cards, library header, row actions.
- [ ] Перенести иконки в Settings / History / Sync controls из SyncManager.
- [ ] Кнопка «Додати тайтл» должна содержать иконку плюс и текст.
- [ ] Сохранить реальные connection indicators и реальные статусы.
- [ ] Сохранить существующие responsive CSS rules; не сломать mobile.
- [ ] Не создавать статические/фальшивые числа и записи.

## C. Обязательная защита функциональности
- [ ] Сохранить все backend function names и аргументы.
- [ ] Сохранить google.script.run call chains и success/failure handlers.
- [ ] Сохранить ID каждого существующего поля формы.
- [ ] Сохранить добавление, редактирование, удаление и ограничения удаления.
- [ ] Сохранить импорт HTML, preview, confirm import, JSON initial import.
- [ ] Сохранить историю операций, backup listing и restore.
- [ ] Сохранить блокировки, revision checks, backups и read-back verification.
- [ ] Не переименовывать внутренние значения статусов/типов/источников ради перевода.
- [ ] Если у Google Edition нет отдельного backend-функционала, не подменять его фальшивой кнопкой.

## D. Проверки без реальных записей
- [ ] Syntax check для Code.gs.
- [ ] Syntax check inline JS из Index.html.
- [ ] Проверка DOM IDs и event handlers.
- [ ] Проверка каждого control: add/edit/filter/search/sort/import/history/backup/restore.
- [ ] Проверка что ни одна декоративная кнопка не потеряла callback.
- [ ] Проверка что нет случайных запросов на Vercel/API/HDRezka.
- [ ] Проверка responsive desktop/tablet/mobile.
- [ ] Проверка загрузки изображений в HtmlService без внешней зависимости.
- [ ] Никаких Drive writes, sync, setup, import, restore или deploy для проверки дизайна.

## E. Завершение
- [ ] Показать diff и перечень изменённых функций/DOM IDs.
- [ ] Подготовить отчёт о совместимости.
- [ ] Оставить изменения в рабочей ветке/подготовленном виде.
- [ ] Не публиковать и не переносить в основной Apps Script deployment без отдельного разрешения пользователя.
