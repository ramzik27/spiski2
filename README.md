# Наши списки

Общие списки для двоих: плитки-разделы, отметки о выполнении, подписи «Муж» и «Жена»,
ссылки, сроки. Хостинг Cloudflare Pages, хранение в Cloudflare D1.

## Структура

    public/              страница: index.html, styles.css, app.js
    functions/api/       серверный код: проверка кода, чтение и запись
    migrations/          создание таблицы в базе
    seed.sql             стартовые списки (по желанию)

## Установка через GitHub (без командной строки)

1. Загрузите содержимое этой папки в свой репозиторий на GitHub.
2. Cloudflare: Storage & Databases, D1, Create database, имя `nashi-spiski`.
   Во вкладке Console выполните `migrations/0001_init.sql`, затем `seed.sql`.
3. Cloudflare: Workers & Pages, Create, Pages, Connect to Git, выберите репозиторий.
   Команда сборки пустая. Build output directory: `public`.
4. В проекте: Settings, Bindings, добавьте D1-базу `nashi-spiski`, имя переменной `DB`.
5. Там же: Settings, Variables and Secrets, добавьте секрет `ACCESS_CODE` (ваш код доступа).
6. Deployments, Retry deployment. Дальше каждое изменение в GitHub выкладывается само.

При первом заходе страница спросит код доступа и «Муж» или «Жена». Оба выбора
запоминаются на устройстве.

## Как устроено

- Все данные лежат в одной таблице `docs` (`coll`, `id`, `data`): коллекции `lists` и `items`.
- Страница раз в 4 секунды спрашивает `/api/data`, пока она открыта, и сразу
  показывает свои правки, не дожидаясь ответа сервера.
- Все запросы к `/api/*` проверяются по заголовку `x-access-code`. Для входа по
  почте можно вместо этого включить Cloudflare Access на адрес проекта.
- Бесплатных лимитов Cloudflare для двоих с запасом хватает.
