# Схема базы данных

Документ описывает схему Postgres/Supabase для Constanta: таблицы, связи, ограничения, RLS-политики, триггеры и RPC-функции. Источник правды — миграции в `supabase/migrations/`, типы TypeScript генерируются в `src/types/database.ts`.

## Принятые решения

- Владелец данных — **рабочее пространство** (`workspaces`), а не пользователь. У каждого пользователя при регистрации создаётся личное пространство с ролью `owner`.
- Роли участников: `owner`, `editor`, `viewer`. `editor` может создавать и править контент, а также публиковать коллекции, пока в пространстве включён `editors_can_publish` (по умолчанию включён). `owner` управляет участниками, настройками и может публиковать всегда.
- Коллекции и каталоги — одна сущность `collections`. Видимость: `private` (только участники пространства) и `public` (все, включая анонимов). `unlisted` отложен.
- Публичные коллекции работают по **живым ссылкам**: правки символов сразу видны читателям. `notes_md` публичного символа тоже становится публичным.
- Официальное пространство (`slug = 'official'`, фиксированный `id = 00000000-0000-0000-0000-000000000001`) доступно только для чтения через API. Контент официальных каталогов загружается скриптом с `service_role`.
- Названия сущностей хранятся в одном поле `name`: пользователь пишет на любом языке. `aliases` у символа — необязательные варианты для поиска, не локализация.
- Избранное и звёзды личные: `symbol_favorites` и `collection_stars` привязаны к пользователю, а не к пространству.
- Мягкое удаление через `deleted_at` используется у `workspaces`, `symbols` и `collections`. Разделы и теги удаляются физически.

## Общие соглашения

- Первичные ключи — `uuid` (`gen_random_uuid()`), время — `timestamptz`, по умолчанию `now()`.
- У таблиц, на которые ссылаются составные внешние ключи, есть `unique (workspace_id, id)`. Это гарантирует на уровне схемы, что связанные сущности принадлежат одному пространству.
- `created_by` / `invited_by` / `user_id` ссылаются на `auth.users` с `on delete cascade` или `on delete set null` в зависимости от смысла.
- `updated_at` обновляется триггером `private.set_updated_at()`.
- Slug хранится в нижнем регистре по формату `^[a-z0-9]+(?:-[a-z0-9]+)*$`, генерируется на сервере. При переименовании сущности slug не меняется автоматически.
- Таблицы, enum-типы и RPC приложения лежат в схеме `app`, она включена в `api.schemas`.
- Служебные функции и helper-функции RLS лежат в схеме `private`. Она не включена в `api.schemas`, поэтому не экспонируется через PostgREST. Все `security definer` функции имеют `set search_path = ''`.

## Перечисления

| Тип                         | Значения                                                     | Где используется                                   |
| --------------------------- | ------------------------------------------------------------ | -------------------------------------------------- |
| `app.member_role`           | `owner`, `editor`, `viewer`                                  | `workspace_members.role`, `workspace_invites.role` |
| `app.collection_visibility` | `private`, `public`                                          | `collections.visibility`                           |
| `app.symbol_kind`           | `constant`, `variable`, `label`, `operator`, `unit`, `other` | `symbols.kind` (необязательное поле)               |

## Связи

```text
auth.users 1 ── 1 profiles
auth.users 1 ── * workspace_members * ── 1 workspaces
auth.users 1 ── * workspaces.created_by (set null)
auth.users 1 ── * symbol_favorites
auth.users 1 ── * collection_stars

workspaces 1 ── * sections
workspaces 1 ── * tags
workspaces 1 ── * symbols        symbols.section_id ──> sections (set null)
workspaces 1 ── * collections
workspaces 1 ── * workspace_invites

symbols * ── * tags              через symbol_tags
collections * ── * symbols       через collection_symbols
collections.forked_from ──> collections (set null)
symbols.origin_symbol_id ──> symbols (set null)
```

## Таблицы

### `profiles`

Публичный профиль пользователя. Почта в него не копируется.

| Колонка                    | Тип / ограничения                                                         |
| -------------------------- | ------------------------------------------------------------------------- |
| `id`                       | `uuid pk`, ссылка на `auth.users(id)`, `on delete cascade`                |
| `username`                 | `text not null`, 2–100 символов после `trim`, уникален без учёта регистра |
| `avatar_url`               | `text`, до 500 символов или `null`                                        |
| `locale`                   | `text not null default 'ru'`, 2–16 символов                               |
| `theme`                    | `text not null default 'system'`, `light / dark / system`                 |
| `default_view`             | `text not null default 'list'`, `list / cards`                            |
| `created_at`, `updated_at` | `timestamptz not null`                                                    |

Создаётся триггером регистрации. `username` приходит из метаданных регистрации (`raw_user_meta_data ->> 'username'`), а при их отсутствии или слишком коротком значении берётся из email. Пользователь может менять только свои поля профиля (кроме `id` и таймстемпов).

### `workspaces`

Рабочее пространство: личное, общее или официальное.

| Колонка                                  | Тип / ограничения                                                                                                                         |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                                     | `uuid pk`                                                                                                                                 |
| `name`                                   | `text not null`, 1–100 символов после `trim`                                                                                              |
| `slug`                                   | `text not null`, уникален среди неудалённых, до 50 символов, зарезервированы `admin`, `api`, `new`, `login`, `signup`, `auth`, `settings` |
| `is_personal`                            | `boolean not null default false`                                                                                                          |
| `is_official`                            | `boolean not null default false`                                                                                                          |
| `editors_can_publish`                    | `boolean not null default true`                                                                                                           |
| `katex_macros`                           | `text not null default ''`, до 10 000 символов                                                                                            |
| `created_by`                             | `uuid default auth.uid()`, ссылка на `auth.users(id)`, `on delete set null`                                                               |
| `created_at`, `updated_at`, `deleted_at` | `timestamptz`                                                                                                                             |

Ограничения и триггеры:

- `id`, `is_personal`, `is_official`, `created_by` неизменяемы после создания. Исключение: `created_by` может стать `null` при удалении аккаунта автора.
- После вставки строки с непустым `created_by` (и `is_official = false`) триггер добавляет `created_by` в `workspace_members` с ролью `owner`.
- Официальное пространство создаётся миграцией. Пользователь может создать общее пространство через API: `name` и `slug`, остальное заполняется по умолчанию.

### `workspace_members`

Членство пользователя в пространстве.

| Колонка        | Тип / ограничения                                       |
| -------------- | ------------------------------------------------------- |
| `workspace_id` | `uuid`, `on delete cascade`                             |
| `user_id`      | `uuid`, ссылка на `auth.users(id)`, `on delete cascade` |
| `role`         | `app.member_role not null default 'editor'`             |
| `created_at`   | `timestamptz not null`                                  |

PK — `(workspace_id, user_id)`. Индекс по `user_id`. Триггер запрещает удалить или понизить последнего `owner` пространства. При удалении аккаунта, если пользователь — единственный owner общего пространства, удаление аккаунта блокируется: сначала нужно передать права или удалить пространство.

### `workspace_invites`

Таблица под будущие приглашения. Логика принятия приглашения пока не реализована.

| Колонка        | Тип / ограничения                                                 |
| -------------- | ----------------------------------------------------------------- |
| `id`           | `uuid pk`                                                         |
| `workspace_id` | `uuid not null`, `on delete cascade`                              |
| `email`        | `text not null`, нижний регистр, валидный формат, до 254 символов |
| `role`         | `app.member_role not null default 'editor'`                       |
| `token_hash`   | `text not null`, 32–200 символов; хранится хэш, не сырой токен    |
| `expires_at`   | `timestamptz not null default now() + interval '7 days'`          |
| `invited_by`   | `uuid default auth.uid()`, `on delete set null`                   |
| `accepted_at`  | `timestamptz`                                                     |
| `created_at`   | `timestamptz not null`                                            |

Уникальный частичный индекс `(workspace_id, email) where accepted_at is null` не даёт создать два ожидающих приглашения на одну почту в одном пространстве.

### `sections`

Разделы пространства (например, «Механика»).

| Колонка                    | Тип / ограничения                            |
| -------------------------- | -------------------------------------------- |
| `id`                       | `uuid pk`                                    |
| `workspace_id`             | `uuid not null`, `on delete cascade`         |
| `name`                     | `text not null`, 1–100 символов              |
| `slug`                     | `text not null`, до 50 символов, формат slug |
| `color`                    | `text`, hex `#RRGGBB` или `null`             |
| `position`                 | `integer not null default 0`                 |
| `created_at`, `updated_at` | `timestamptz not null`                       |

Уникальны: `(workspace_id, id)`, `(workspace_id, slug)`, `(workspace_id, lower(name))`.

### `tags`

Теги пространства. Структура как у `sections`, но без `position`; `color` тоже необязателен.

| Колонка                    | Тип / ограничения                            |
| -------------------------- | -------------------------------------------- |
| `id`                       | `uuid pk`                                    |
| `workspace_id`             | `uuid not null`, `on delete cascade`         |
| `name`                     | `text not null`, 1–100 символов              |
| `slug`                     | `text not null`, до 50 символов, формат slug |
| `color`                    | `text`, hex `#RRGGBB` или `null`             |
| `created_at`, `updated_at` | `timestamptz not null`                       |

Уникальны: `(workspace_id, id)`, `(workspace_id, slug)`, `(workspace_id, lower(name))`.

### `symbols`

Физические константы, обозначения и подписи.

| Колонка                                  | Тип / ограничения                                      |
| ---------------------------------------- | ------------------------------------------------------ |
| `id`                                     | `uuid pk`                                              |
| `workspace_id`                           | `uuid not null`, `on delete cascade`                   |
| `created_by`                             | `uuid default auth.uid()`, `on delete set null`        |
| `latex`                                  | `text not null`, 1–500 символов после `trim`           |
| `name`                                   | `text not null`, 1–200 символов                        |
| `aliases`                                | `text[] not null default '{}'`, не более 20 элементов  |
| `section_id`                             | `uuid`, может быть `null`                              |
| `kind`                                   | `app.symbol_kind`, может быть `null`                   |
| `value`                                  | `text`, до 200 символов                                |
| `unit`                                   | `text`, до 100 символов                                |
| `notes_md`                               | `text not null default ''`, до 50 000 символов         |
| `metadata`                               | `jsonb not null default '{}'`, только объект, до 10 КБ |
| `origin_symbol_id`                       | `uuid`, ссылка на `symbols(id)`, `on delete set null`  |
| `created_at`, `updated_at`, `deleted_at` | `timestamptz`                                          |

Ключевые детали:

- Составной FK `(workspace_id, section_id)` на `sections(workspace_id, id)` с `on delete set null (section_id)`: при удалении раздела обнуляется только `section_id`, а `workspace_id` остаётся.
- Частичный уникальный индекс `(workspace_id, origin_symbol_id) where origin_symbol_id is not null and deleted_at is null` не даёт держать две активные копии одного исходного символа в одном пространстве.
- Индексы: `(workspace_id, updated_at desc) where deleted_at is null`, `(workspace_id, section_id)`, `created_by`, `origin_symbol_id`.
- Мягкое удаление — установка `deleted_at`; право на это есть у `editor+`. Отдельного `DELETE` через API нет.

### `symbol_tags`

Связь многие-ко-многим символов и тегов.

| Колонка        | Тип / ограничения |
| -------------- | ----------------- |
| `workspace_id` | `uuid not null`   |
| `symbol_id`    | `uuid not null`   |
| `tag_id`       | `uuid not null`   |

PK — `(symbol_id, tag_id)`. Два составных FK `(workspace_id, symbol_id)` и `(workspace_id, tag_id)` гарантируют, что символ и тег из одного пространства. Удаление символа или тега каскадно удаляет связь. Триггер ограничивает число тегов у символа — не более 20.

### `collections`

Именованные наборы символов (коллекции/каталоги).

| Колонка                                  | Тип / ограничения                                         |
| ---------------------------------------- | --------------------------------------------------------- |
| `id`                                     | `uuid pk`                                                 |
| `workspace_id`                           | `uuid not null`, `on delete cascade`                      |
| `created_by`                             | `uuid default auth.uid()`, `on delete set null`           |
| `name`                                   | `text not null`, 1–100 символов                           |
| `slug`                                   | `text not null`, до 80 символов, формат slug              |
| `description`                            | `text not null default ''`, до 2000 символов              |
| `visibility`                             | `app.collection_visibility not null default 'private'`    |
| `is_official`                            | `boolean not null default false`                          |
| `forked_from`                            | `uuid`, ссылка на `collections(id)`, `on delete set null` |
| `published_by`                           | `uuid`, ссылка на `auth.users(id)`, `on delete set null`  |
| `published_at`                           | `timestamptz`                                             |
| `created_at`, `updated_at`, `deleted_at` | `timestamptz`                                             |

Ограничения и триггеры:

- Уникальность `(workspace_id, slug)` среди неудалённых коллекций.
- `is_official` всегда синхронизируется с флагом пространства триггером.
- `published_by` / `published_at` заполняются при переводе коллекции в `public` и очищаются при возврате в `private`. Check-ограничение связывает `visibility = 'public'` с непустым `published_at`.
- `forked_from` хранит источник при копировании коллекции.
- Мягкое удаление через `deleted_at`. Если коллекция публичная, а `editors_can_publish = false`, менять её может только owner.

### `collection_symbols`

Состав коллекции с ручным порядком.

| Колонка         | Тип / ограничения                    |
| --------------- | ------------------------------------ |
| `workspace_id`  | `uuid not null`                      |
| `collection_id` | `uuid not null`                      |
| `symbol_id`     | `uuid not null`                      |
| `position`      | `integer not null default 0`, `>= 0` |
| `added_at`      | `timestamptz not null`               |

PK — `(collection_id, symbol_id)`. Составные FK на `collections(workspace_id, id)` и `symbols(workspace_id, id)` с `on delete cascade`. Индексы по `symbol_id` (нужен для проверки публичности) и `workspace_id`. Триггер ограничивает размер коллекции — не более 500 символов.

### `symbol_favorites`

Личное избранное.

| Колонка      | Тип / ограничения                                       |
| ------------ | ------------------------------------------------------- |
| `user_id`    | `uuid not null default auth.uid()`, `on delete cascade` |
| `symbol_id`  | `uuid not null`, `on delete cascade`                    |
| `created_at` | `timestamptz not null`                                  |

PK — `(user_id, symbol_id)`. Добавить в избранное можно только неудалённый символ из пространства, где пользователь является участником.

### `collection_stars`

Личные звёзды на коллекции.

| Колонка         | Тип / ограничения                                       |
| --------------- | ------------------------------------------------------- |
| `user_id`       | `uuid not null default auth.uid()`, `on delete cascade` |
| `collection_id` | `uuid not null`, `on delete cascade`                    |
| `created_at`    | `timestamptz not null`                                  |

PK — `(user_id, collection_id)`. Звезду можно поставить на коллекцию, доступную для чтения: публичную или из своего пространства.

## Права доступа и RLS

RLS включён на всех таблицах. Права по умолчанию у `anon` и `authenticated` отозваны, выданы только нужные таблицы и колонки. `service_role` имеет полный доступ и обходит RLS — используется для загрузки официальных каталогов и серверных задач.

### Роли пространства

| Действие                                                        | viewer                                                    | editor                         | owner |
| --------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------ | ----- |
| Читать приватный контент пространства                           | да                                                        | да                             | да    |
| Создавать/править/мягко удалять символы, разделы, теги          | нет                                                       | да                             | да    |
| Создавать приватные коллекции и наполнять их                    | нет                                                       | да                             | да    |
| Менять видимость коллекции и наполнять публичную коллекцию      | нет                                                       | да, если `editors_can_publish` | да    |
| Управлять участниками, приглашениями и настройками пространства | нет                                                       | нет                            | да    |
| Удалить пространство                                            | нет                                                       | нет                            | да    |
| Избранное и звёзды                                              | личные данные, доступны любому залогиненному пользователю |                                |       |

### Что читается публично

Доступ к публичному контенту дают helper-функции:

- `private.collection_is_public(id)` — коллекция `public`, не удалена, пространство не удалено;
- `private.symbol_is_public(id)` — символ не удалён и входит хотя бы в одну публичную коллекцию;
- `private.section_is_public(id)` / `private.tag_is_public(id)` — используются хотя бы одним публичным символом;
- `private.workspace_is_public(id)` — в пространстве есть хотя бы одна публичная активная коллекция.

Публично доступны: пространство с публичной коллекцией, сама коллекция, `collection_symbols` (если и коллекция, и символ публичны), символы, их разделы и теги. Профили авторов читаются всем для отображения атрибуции. `workspace_members`, приглашения, избранное и звёзды анонимам не видны.

### Политики по таблицам

| Таблица              | SELECT                                                                      | INSERT                                                   | UPDATE                                     | DELETE                          |
| -------------------- | --------------------------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------ | ------------------------------- |
| `profiles`           | все (`anon`, `authenticated`)                                               | только через триггер регистрации                         | свой профиль                               | нет                             |
| `workspaces`         | участник или публичное пространство; `anon` — только публичное              | `authenticated`, свой `created_by`, не personal/official | `owner`, не official                       | нет (мягкое удаление через RPC) |
| `workspace_members`  | участник пространства                                                       | `owner` пространства                                     | `owner` пространства                       | `owner` пространства            |
| `workspace_invites`  | `owner` пространства                                                        | `owner`, `invited_by = auth.uid()`                       | `owner`                                    | `owner`                         |
| `sections`           | участник или публичный раздел; `anon` — публичный                           | `editor+`                                                | `editor+`                                  | `editor+` (физически)           |
| `tags`               | участник или публичный тег; `anon` — публичный                              | `editor+`                                                | `editor+`                                  | `editor+` (физически)           |
| `symbols`            | участник или публичный символ; `anon` — публичный                           | `editor+`                                                | `editor+`                                  | нет (мягкое через `deleted_at`) |
| `symbol_tags`        | участник или публичный символ; `anon` — публичный символ                    | `editor+`                                                | нет                                        | `editor+`                       |
| `collections`        | участник или публичная коллекция; `anon` — публичная                        | `editor+`, `private` или `can_publish`                   | `editor+`, с проверкой публикации          | нет (мягкое через `deleted_at`) |
| `collection_symbols` | участник или (публичная коллекция и публичный символ); `anon` — оба условия | `can_write_collection`                                   | `can_write_collection` (только `position`) | `can_write_collection`          |
| `symbol_favorites`   | свои                                                                        | свой `user_id` + символ из своего пространства           | нет                                        | свои                            |
| `collection_stars`   | свои                                                                        | свой `user_id` + читаемая коллекция                      | нет                                        | свои                            |

`private.can_write_collection(collection_id)` разрешает запись, если коллекция активна, у пользователя есть `editor+` в её пространстве и либо коллекция приватная, либо у пользователя есть право публикации. `can_edit`, `can_manage` и `can_publish` дополнительно требуют, чтобы пространство было активным и не было официальным. Запись в официальное пространство через API запрещена для всех ролей, включая его участников (их у него нет).

Права на колонки также ограничены: через API нельзя сменить `workspace_id`, `created_by`, `origin_symbol_id`, `is_official`, `published_by` / `published_at`, `forked_from` и служебные таймстемпы.

## Триггеры и служебные функции

| Функция / триггер                            | Назначение                                                                                                                                                       |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `private.set_updated_at()`                   | Обновляет `updated_at` у `profiles`, `workspaces`, `sections`, `tags`, `symbols`, `collections`.                                                                 |
| `private.handle_new_user()`                  | После вставки в `auth.users` создаёт `profiles` с логином, личное пространство со свободным slug и членство `owner`.                                             |
| `private.handle_user_deleted()`              | Перед удалением `auth.users` удаляет личные пространства пользователя. Общие пространства остаются; удаление блокируется, если пользователь — последний `owner`. |
| `private.add_workspace_owner()`              | После вставки workspace добавляет `created_by` как `owner` (кроме официального пространства).                                                                    |
| `private.enforce_workspace_immutability()`   | Запрещает менять `id`, `is_personal`, `is_official`, `created_by` (кроме обнуления `created_by` по FK при удалении аккаунта).                                    |
| `private.protect_last_owner()`               | Не даёт удалить или понизить последнего `owner` пространства.                                                                                                    |
| `private.enforce_collection_flags()`         | Синхронизирует `is_official` с пространством и управляет `published_by` / `published_at` при смене видимости.                                                    |
| `private.enforce_symbol_tags_limit()`        | Не более 20 тегов на символ.                                                                                                                                     |
| `private.enforce_collection_symbols_limit()` | Не более 500 символов в коллекции.                                                                                                                               |

Helper-функции для политик: `is_member`, `can_edit`, `can_manage`, `can_publish`, `is_member_symbol`, `collection_is_public`, `symbol_is_public`, `section_is_public`, `tag_is_public`, `workspace_is_public`, `can_write_collection`, `can_read_collection`. Все они `security definer`, `stable`, с `set search_path = ''` и лежат в `private`.

## RPC

### `app.fork_collection(p_collection_id uuid, p_target_workspace_id uuid) returns uuid`

Копирует читаемую коллекцию в целевое пространство в одной транзакции. Доступна только `authenticated`.

- Проверяет, что исходная коллекция активна и публична либо пользователь — участник её пространства.
- Проверяет, что у пользователя есть `editor+` в целевом пространстве; официальное пространство целью быть не может.
- Создаёт новую **приватную** коллекцию с `forked_from = p_collection_id` и уникальным slug (при коллизии добавляет `-2`, `-3`, …).
- Копирует только неудалённые символы. Если символ уже был скопирован в целевое пространство (`origin_symbol_id` совпадает и копия активна), он переиспользуется, а не дублируется.
- Разделы и теги ищет в целевом пространстве по slug (при отсутствии — по имени без учёта регистра), а если не находит — создаёт.
- Новым символам копирует теги; `section_id`, `latex`, `name`, `aliases`, `kind`, `value`, `unit`, `notes_md`, `metadata` переносятся.
- Возвращает `id` новой коллекции.

### `app.search_workspace_symbols(...) returns jsonb`

Серверный поиск, фильтрация, сортировка и пагинация символов пространства (`workspace page`). Доступна только `authenticated`; выполняется с правами вызывающего, поэтому RLS ограничивает выборку доступными ему символами.

- Параметры: `p_workspace_id`, `p_q` (поиск по `name`, `latex` и `aliases` без учёта регистра), `p_sections text[]`, `p_kinds text[]`, `p_tags text[]` (`null` — без фильтра, пустой массив — ничего не выбрано), `p_sort` (`updated`/`created`/`name`), `p_dir` (`asc`/`desc`), `p_limit` (1–100), `p_offset`.
- Возвращает `{ items, total, allCount, facets }`: страницу символов с разделами, тегами и `collection_ids`, количество найденных, общее количество активных символов и счётчики для фильтров по разделам, типам и тегам.

### `app.delete_workspace(p_workspace_id uuid) returns void`

Мягко удаляет пространство (`deleted_at = now()`). Доступна только `authenticated`.

- Требует роль `owner` в пространстве.
- Запрещена для официального пространства и для личного пространства (личное удаляется вместе с аккаунтом).
- После мягкого удаления пространство и весь его контент скрываются от участников и из публичного доступа, slug освобождается.

## Мягкое удаление и удаление аккаунта

- `symbols.deleted_at` скрывает символ из списков и публичных выборок, но запись остаётся для восстановления.
- `collections.deleted_at` скрывает коллекцию и её публичные ссылки; содержимое коллекции остаётся в `collection_symbols`.
- `workspaces.deleted_at` скрывает пространство, его контент и публичные коллекции.
- Удаление пользователя через `auth.admin.deleteUser` (серверный маршрут, будет добавлен позже) запускает каскады: профиль, членства, избранное и звёзды удаляются; `created_by` у созданных сущностей обнуляется; личное пространство удаляется. Если пользователь — единственный `owner` общего пространства, БД блокирует удаление аккаунта.

## Лимиты и индексы

- До 20 тегов у символа, до 500 символов в коллекции, до 20 `aliases`.
- Длины: `latex` ≤ 500, `name` ≤ 200, `notes_md` ≤ 50 000, `description` коллекции ≤ 2000, `metadata` ≤ 10 КБ.
- Основные индексы: `workspace_id` и внешние ключи во всех таблицах пространства, частичные индексы по активным коллекциям/символам, `collection_symbols(symbol_id)`, `symbol_tags(tag_id)`, `workspace_members(user_id)`, уникальные индексы slug и имён.
- Полнотекстовый поиск (`tsvector`, `pg_trgm`) пока не включён; поля `name`, `aliases`, `latex`, `notes_md` уже подходят для него. Масштаб на старте небольшой — фильтрация может жить на клиенте или в обычных запросах.

## Локальная разработка

```bash
supabase start
supabase db reset          # применить миграции и seed.sql
supabase gen types typescript --local --schema app > src/types/database.ts
supabase db advisors       # проверить безопасность и производительность
```

Тесты RLS лежат в `supabase/tests/database/rls.test.sql` и запускаются через `supabase test db`. Если Docker-образ `pg_prove` недоступен, тот же файл можно прогнать через `psql` по локальной строке подключения.

Seed создаёт пользователей:

- `demo@constanta.local` / `password123`
- `colleague@constanta.local` / `password123`

и общее пространство «Лаборатория» с примерами разделов, тегов, символов и публичной коллекции.

## Что отложено

- Принятие приглашений и отправка писем (таблица `workspace_invites` уже есть).
- Загрузчик официальных каталогов из YAML/JSON в официальное пространство.
- Серверный маршрут удаления аккаунта через `auth.admin.deleteUser`.
- `unlisted`-видимость с отдельным токеном.
- История изменений, экспорт/импорт.
- UI-подтверждение публикации и индикатор «символ опубликован» (данные для индикатора уже доступны через `collection_symbols`).
