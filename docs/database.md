# Схема базы данных

Документ описывает текущую схему Postgres/Supabase для Constanta: таблицы, связи, ограничения, RLS-политики, триггеры и RPC-функции. Источник правды — миграции в `supabase/migrations/`: `20261222000000_init.sql` создаёт схему, а `20261222000001_official_catalog.sql` наполняет официальный каталог. TypeScript-типы генерируются в `src/types/database.ts`.

## Принятые решения

- Владелец данных — **рабочее пространство** (`workspaces`), а не пользователь. При регистрации триггер создаёт личное пространство с ролью `owner`.
- Роли участников: `owner`, `editor`, `viewer`. `editor` может создавать и править контент, а также публиковать коллекции, пока в пространстве включён `editors_can_publish` (по умолчанию включён). `owner` управляет участниками, настройками и может публиковать всегда.
- Коллекции и каталоги — одна сущность `collections`. Видимость: `private` (только участники пространства) и `public` (все, включая анонимов). Видимость `unlisted` не реализована.
- Публичные коллекции работают по **живым ссылкам**: правки символов сразу видны читателям. `notes_md` символа, входящего в публичную коллекцию, тоже становится публичным.
- Официальное пространство (`slug = 'official'`) и его публичный каталог создаются миграциями. Контент можно читать всем, а курировать через API — только участнику с ролью не ниже `editor` (в локальном seed это пользователь `constanta`; в продакшене куратора добавляют вручную после регистрации). Настройки, участники и приглашения официального пространства через API недоступны; обычные пользователи писать в него не могут.
- Названия сущностей хранятся в одном поле `name`: пользователь пишет на любом языке. `aliases` у символа — необязательные варианты для поиска, не локализация.
- Логин пользователя не хранится отдельным полем в `profiles`: это `slug` (и `name`) его личного пространства. Логин уникален среди всех активных пространств, поэтому его нельзя занять как адрес общего пространства.
- Избранное — личные звёзды `collection_stars` на **чужие публичные** коллекции. Отдельной таблицы избранных символов нет.
- Мягкое удаление через `deleted_at` используется у `workspaces`, `symbols` и `collections`. Разделы и теги удаляются физически.

## Общие соглашения

- Таблицы, enum-типы и RPC приложения лежат в схеме `app`; она включена в `api.schemas`.
- Служебные функции и helper-функции RLS лежат в схеме `private`. Она не включена в `api.schemas`, поэтому не экспонируется через PostgREST. Все `security definer` функции имеют `set search_path = ''`.
- Первичные ключи рабочих сущностей — `bigint generated always as identity` (`workspaces`, `collections`, `sections`, `tags`, `symbols`, `workspace_invites`). `profiles.id` и пользовательские ссылки — `uuid` из `auth.users`.
- Время — `timestamptz`, по умолчанию `now()`.
- У таблиц, на которые ссылаются составные внешние ключи, есть `unique (workspace_id, id)`. Это гарантирует на уровне схемы, что связанные сущности принадлежат одному пространству.
- `created_by`, `invited_by`, `published_by`, `user_id` и `invitee_id` ссылаются на `auth.users` или `app.profiles` с `on delete cascade` или `on delete set null` по смыслу.
- `updated_at` обновляется триггером `private.set_updated_at()`.
- Slug генерируется на сервере в нижнем регистре по формату `^[a-z0-9]+(?:-[a-z0-9]+)*$`. Для `workspaces.slug` дополнительно действует `private.is_valid_handle`: длина 2–50, зарезервированные значения `admin`, `api`, `new`, `login`, `signup`, `auth`, `settings`. При переименовании сущности slug не меняется автоматически.
- Доступ через API ограничен не только RLS, но и колоночными `GRANT`: клиент не может напрямую менять служебные поля вроде `workspace_id`, `created_by`, `is_official`, `published_at`, `forked_from`.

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
auth.users 1 ── * collections.created_by / published_by (set null)
auth.users 1 ── * symbols.created_by (set null)
auth.users 1 ── * collection_stars

workspaces 1 ── * sections
workspaces 1 ── * tags
workspaces 1 ── * symbols        symbols.section_id ──> sections (set null)
workspaces 1 ── * collections
workspaces 1 ── * workspace_invites
workspaces 1 ── * workspace_members

profiles 1 ── * workspace_invites.invitee_id (cascade)
profiles 1 ── * workspace_invites.invited_by (set null)

symbols * ── * tags              через symbol_tags
collections * ── * symbols       через collection_symbols
collections.forked_from ──> collections (set null)
symbols.origin_symbol_id ──> symbols (set null)
```

## Таблицы

### `profiles`

Публичный профиль пользователя. Почта и логин в него не копируются; логин отображается из личного пространства.

| Колонка                    | Тип / ограничения                                          |
| -------------------------- | ---------------------------------------------------------- |
| `id`                       | `uuid pk`, ссылка на `auth.users(id)`, `on delete cascade` |
| `avatar_url`               | `text`, до 500 символов или `null`                         |
| `locale`                   | `text not null default 'ru'`, 2–16 символов                |
| `theme`                    | `text not null default 'system'`, `light / dark / system`  |
| `default_view`             | `text not null default 'list'`, `list / cards`             |
| `created_at`, `updated_at` | `timestamptz not null`                                     |

Создаётся триггером регистрации `private.handle_new_user()`. Пользователь может через API менять только `avatar_url`, `locale`, `theme` и `default_view` своего профиля. INSERT и DELETE через API недоступны.

### `workspaces`

Рабочее пространство: личное, общее или официальное.

| Колонка                                  | Тип / ограничения                                                                                       |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `id`                                     | `bigint pk generated always as identity`                                                                |
| `name`                                   | `text not null`, 1–100 символов после `trim`                                                            |
| `slug`                                   | `text not null`, валидный handle (2–50), уникален среди неудалённых; резервированные значения запрещены |
| `is_personal`                            | `boolean not null default false`                                                                        |
| `is_official`                            | `boolean not null default false`                                                                        |
| `editors_can_publish`                    | `boolean not null default true`                                                                         |
| `katex_macros`                           | `text not null default ''`, до 10 000 символов                                                          |
| `description`                            | `text not null default ''`, до 2000 символов                                                            |
| `created_by`                             | `uuid default auth.uid()`, ссылка на `auth.users(id)`, `on delete set null`                             |
| `created_at`, `updated_at`, `deleted_at` | `timestamptz not null` / nullable `deleted_at`                                                          |

Ограничения и триггеры:

- `id`, `is_personal`, `is_official`, `created_by` неизменяемы после создания. Исключение: `created_by` может стать `null` при удалении аккаунта автора.
- После вставки строки с непустым `created_by` и `is_official = false` триггер `private.add_workspace_owner()` добавляет `created_by` в `workspace_members` с ролью `owner`.
- Пользователь может создать общее пространство через API (`name`, `slug`, `description`); остальные поля заполняются по умолчанию. Личное пространство создаётся только триггером регистрации.
- Официальное пространство `Constanta` со slug `official` создаётся миграцией `20261222000000_init.sql`, а его стартовые публичные коллекции — миграцией `20261222000001_official_catalog.sql`.
- Мягкое удаление — через RPC `app.delete_workspace()`; после установки `deleted_at` slug освобождается, так как уникальный индекс частичный (`where deleted_at is null`).

### `workspace_members`

Членство пользователя в пространстве.

| Колонка        | Тип / ограничения                                       |
| -------------- | ------------------------------------------------------- |
| `workspace_id` | `bigint`, `on delete cascade`                           |
| `user_id`      | `uuid`, ссылка на `auth.users(id)`, `on delete cascade` |
| `role`         | `app.member_role not null default 'editor'`             |
| `created_at`   | `timestamptz not null`                                  |

PK — `(workspace_id, user_id)`, индекс по `user_id`. Триггер `private.protect_last_owner()` запрещает удалить или понизить последнего `owner` пространства (кроме каскадного удаления самого пространства). При удалении аккаунта, если пользователь — единственный owner общего пространства, удаление блокируется: сначала нужно передать права или удалить пространство.

### `workspace_invites`

Приглашения в общие пространства.

| Колонка        | Тип / ограничения                                                             |
| -------------- | ----------------------------------------------------------------------------- |
| `id`           | `bigint pk generated always as identity`                                      |
| `workspace_id` | `bigint not null`, `on delete cascade`                                        |
| `invitee_id`   | `uuid not null`, ссылка на `app.profiles(id)`, `on delete cascade`            |
| `role`         | `app.member_role not null default 'editor'`                                   |
| `invited_by`   | `uuid default auth.uid()`, ссылка на `app.profiles(id)`, `on delete set null` |
| `created_at`   | `timestamptz not null`                                                        |

Ограничения:

- `check`: приглашающий не может пригласить сам себя.
- Уникальный индекс `(workspace_id, invitee_id)` не даёт создать два приглашения одному пользователю в одно пространство.
- Индексы по `invited_by` и `invitee_id`.

Приглашение адресовано существующему пользователю (по логину через `app.find_user_by_username()`); токенов, сроков действия и отправки писем нет. Приглашённый принимает его через `app.accept_workspace_invite()`, отклоняет удалением записи; владелец может отменить приглашение.

### `sections`

Разделы пространства (например, «Механика»).

| Колонка                    | Тип / ограничения                            |
| -------------------------- | -------------------------------------------- |
| `id`                       | `bigint pk generated always as identity`     |
| `workspace_id`             | `bigint not null`, `on delete cascade`       |
| `name`                     | `text not null`, 1–100 символов после `trim` |
| `slug`                     | `text not null`, до 50 символов, формат slug |
| `color`                    | `text`, hex `#RRGGBB` или `null`             |
| `position`                 | `integer not null default 0`                 |
| `created_at`, `updated_at` | `timestamptz not null`                       |

Уникальны: `(workspace_id, id)`, `(workspace_id, slug)`, `(workspace_id, lower(name))`. Удаляются физически.

### `tags`

Теги пространства. Структура как у `sections`, но без `position`.

| Колонка                    | Тип / ограничения                            |
| -------------------------- | -------------------------------------------- |
| `id`                       | `bigint pk generated always as identity`     |
| `workspace_id`             | `bigint not null`, `on delete cascade`       |
| `name`                     | `text not null`, 1–100 символов после `trim` |
| `slug`                     | `text not null`, до 50 символов, формат slug |
| `color`                    | `text`, hex `#RRGGBB` или `null`             |
| `created_at`, `updated_at` | `timestamptz not null`                       |

Уникальны: `(workspace_id, id)`, `(workspace_id, slug)`, `(workspace_id, lower(name))`. Удаляются физически.

### `symbols`

Физические константы, обозначения и подписи.

| Колонка                                  | Тип / ограничения                                                           |
| ---------------------------------------- | --------------------------------------------------------------------------- |
| `id`                                     | `bigint pk generated always as identity`                                    |
| `workspace_id`                           | `bigint not null`, `on delete cascade`                                      |
| `created_by`                             | `uuid default auth.uid()`, ссылка на `auth.users(id)`, `on delete set null` |
| `latex`                                  | `text not null`, 1–2000 символов после `trim`                               |
| `name`                                   | `text not null`, 1–200 символов после `trim`                                |
| `aliases`                                | `text[] not null default '{}'`, не более 20 элементов                       |
| `section_id`                             | `bigint`, может быть `null`                                                 |
| `kind`                                   | `app.symbol_kind`, может быть `null`                                        |
| `value`                                  | `text`, до 200 символов                                                     |
| `unit`                                   | `text`, до 100 символов                                                     |
| `notes_md`                               | `text not null default ''`, до 50 000 символов                              |
| `metadata`                               | `jsonb not null default '{}'`, только объект, до 10 КБ (`pg_column_size`)   |
| `origin_symbol_id`                       | `bigint`, ссылка на `symbols(id)`, `on delete set null`                     |
| `created_at`, `updated_at`, `deleted_at` | `timestamptz not null` / nullable `deleted_at`                              |

Ключевые детали:

- Составной FK `(workspace_id, section_id)` на `sections(workspace_id, id)` с `on delete set null (section_id)`: при удалении раздела обнуляется только `section_id`.
- Частичный уникальный индекс `(workspace_id, origin_symbol_id) where origin_symbol_id is not null and deleted_at is null` не даёт держать две активные копии одного исходного символа в одном пространстве.
- Индексы: `(workspace_id, updated_at desc) where deleted_at is null`, `(workspace_id, section_id)`, `created_by`, `origin_symbol_id`.
- Мягкое удаление — установка `deleted_at`; право на это есть у `editor+`. Отдельного `DELETE` через API нет.

### `symbol_tags`

Связь многие-ко-многим символов и тегов.

| Колонка        | Тип / ограничения |
| -------------- | ----------------- |
| `workspace_id` | `bigint not null` |
| `symbol_id`    | `bigint not null` |
| `tag_id`       | `bigint not null` |

PK — `(symbol_id, tag_id)`. Составные FK `(workspace_id, symbol_id)` и `(workspace_id, tag_id)` гарантируют, что символ и тег из одного пространства. Удаление символа или тега каскадно удаляет связь. Триггер `private.enforce_symbol_tags_limit()` ограничивает число тегов у символа — не более 20. Индексы по `tag_id` и `workspace_id`.

### `collections`

Именованные наборы символов (коллекции/каталоги).

| Колонка                                  | Тип / ограничения                                                           |
| ---------------------------------------- | --------------------------------------------------------------------------- |
| `id`                                     | `bigint pk generated always as identity`                                    |
| `workspace_id`                           | `bigint not null`, `on delete cascade`                                      |
| `created_by`                             | `uuid default auth.uid()`, ссылка на `auth.users(id)`, `on delete set null` |
| `name`                                   | `text not null`, 1–100 символов после `trim`                                |
| `slug`                                   | `text not null`, до 80 символов, формат slug                                |
| `description`                            | `text not null default ''`, до 2000 символов                                |
| `visibility`                             | `app.collection_visibility not null default 'private'`                      |
| `is_official`                            | `boolean not null default false`                                            |
| `forked_from`                            | `bigint`, ссылка на `collections(id)`, `on delete set null`                 |
| `published_by`                           | `uuid`, ссылка на `auth.users(id)`, `on delete set null`                    |
| `published_at`                           | `timestamptz`                                                               |
| `created_at`, `updated_at`, `deleted_at` | `timestamptz not null` / nullable `deleted_at`                              |

Ограничения и триггеры:

- Уникальность `(workspace_id, slug)` среди неудалённых коллекций.
- `is_official` синхронизируется с флагом пространства триггером `private.enforce_collection_flags()`.
- `published_by` / `published_at` заполняются при переводе коллекции в `public` и очищаются при возврате в `private`; при повторном обновлении уже публичной коллекции они сохраняются. Check-ограничение связывает `visibility = 'public'` с непустым `published_at`.
- `forked_from` хранит источник при копировании коллекции.
- Мягкое удаление через `deleted_at`. Публичную коллекцию может менять только тот, у кого есть право публикации (`can_publish`).

### `collection_symbols`

Состав коллекции с ручным порядком.

| Колонка         | Тип / ограничения                    |
| --------------- | ------------------------------------ |
| `workspace_id`  | `bigint not null`                    |
| `collection_id` | `bigint not null`                    |
| `symbol_id`     | `bigint not null`                    |
| `position`      | `integer not null default 0`, `>= 0` |
| `added_at`      | `timestamptz not null default now()` |

PK — `(collection_id, symbol_id)`. Составные FK на `collections(workspace_id, id)` и `symbols(workspace_id, id)` с `on delete cascade`. Индексы по `symbol_id` и `workspace_id`. Триггер `private.enforce_collection_symbols_limit()` ограничивает размер коллекции — не более 500 символов. Через API разрешено менять только `position`; остальные поля задаются при вставке.

### `collection_stars`

Личные звёзды на чужие публичные коллекции.

| Колонка         | Тип / ограничения                                       |
| --------------- | ------------------------------------------------------- |
| `user_id`       | `uuid not null default auth.uid()`, `on delete cascade` |
| `collection_id` | `bigint not null`, `on delete cascade`                  |
| `created_at`    | `timestamptz not null default now()`                    |

PK — `(user_id, collection_id)`, индекс по `collection_id`. Поставить звезду можно только на публичную активную коллекцию пространства, в котором пользователь **не** состоит (`private.can_favorite_collection`).

## Права доступа и RLS

RLS включён на всех таблицах. Права по умолчанию у `anon` и `authenticated` отозваны, выданы только нужные таблицы и колонки. `service_role` имеет полный доступ и обходит RLS — используется для загрузки официальных каталогов и серверных задач.

### Роли пространства

| Действие                                                        | `viewer`                                                  | `editor`                       | `owner` |
| --------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------ | ------- |
| Читать приватный контент пространства                           | да                                                        | да                             | да      |
| Создавать/править/мягко удалять символы, разделы, теги          | нет                                                       | да                             | да      |
| Создавать приватные коллекции и наполнять их                    | нет                                                       | да                             | да      |
| Менять видимость коллекции и наполнять публичную коллекцию      | нет                                                       | да, если `editors_can_publish` | да      |
| Управлять участниками, приглашениями и настройками пространства | нет                                                       | нет                            | да      |
| Удалить общее пространство                                      | нет                                                       | нет                            | да      |
| Избранное и звёзды                                              | личные данные, доступны любому залогиненному пользователю |                                |         |

`viewer` может покинуть общее пространство самостоятельно, если он не последний `owner`. Официальное пространство: его участник с ролью `editor+` может создавать и править контент, но не может менять настройки, участников или приглашения; для обычных пользователей запись в него запрещена.

### Что читается публично

Доступ к публичному контенту дают helper-функции:

- `private.collection_is_public(id)` — коллекция `public`, не удалена, пространство не удалено;
- `private.symbol_is_public(id)` — символ не удалён и входит хотя бы в одну публичную неудалённую коллекцию неудалённого пространства;
- `private.section_is_public(id)` / `private.tag_is_public(id)` — используются хотя бы одним публичным символом;
- `private.workspace_is_public(id)` — в пространстве есть хотя бы одна публичная активная коллекция.

Публично доступны: пространство с публичной коллекцией, сама коллекция, `collection_symbols` (если и коллекция, и символ публичны), символы, их разделы и теги, а также профили. `workspace_members`, приглашения и звёзды анонимам не видны. Авторизованный приглашённый может читать пространство, в которое его пригласили, до принятия приглашения.

### Политики по таблицам

| Таблица              | SELECT                                                                                                          | INSERT                                                                                           | UPDATE                                     | DELETE                                                                        |
| -------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------ | ----------------------------------------------------------------------------- |
| `profiles`           | все (`anon`, `authenticated`)                                                                                   | только через триггер регистрации                                                                 | свой профиль                               | нет                                                                           |
| `workspaces`         | участник, публичное пространство, официальное (для `authenticated`) или приглашённый; `anon` — только публичное | `authenticated`, свой `created_by`, не personal/official, не удалено                             | `owner` через `can_manage` (не official)   | нет (мягкое удаление через RPC)                                               |
| `workspace_members`  | участник пространства                                                                                           | `owner` (`can_manage`)                                                                           | `owner` (`can_manage`)                     | `owner` (`can_manage`) или сам пользователь для активного общего пространства |
| `workspace_invites`  | `owner` (`can_invite`) или приглашённый                                                                         | `can_invite`, `invited_by = auth.uid()`, не сам себя, приглашаемый ещё не состоит в пространстве | нет                                        | `can_invite` или приглашённый                                                 |
| `sections`           | участник или публичный раздел; `anon` — публичный                                                               | `editor+` (`can_edit`)                                                                           | `editor+`                                  | `editor+` (физически)                                                         |
| `tags`               | участник или публичный тег; `anon` — публичный                                                                  | `editor+`                                                                                        | `editor+`                                  | `editor+` (физически)                                                         |
| `symbols`            | участник или публичный символ; `anon` — публичный                                                               | `editor+`, `created_by = auth.uid()`                                                             | `editor+`                                  | нет (мягкое через `deleted_at`)                                               |
| `symbol_tags`        | участник или публичный символ; `anon` — публичный символ                                                        | `editor+`                                                                                        | нет                                        | `editor+`                                                                     |
| `collections`        | участник или публичная коллекция; `anon` — публичная                                                            | `can_edit`, свой `created_by`, не удалено, `private` или `can_publish`                           | `can_edit` и (`private` или `can_publish`) | нет (мягкое через `deleted_at`)                                               |
| `collection_symbols` | участник или (публичная коллекция и публичный символ); `anon` — оба условия                                     | `can_write_collection`                                                                           | `can_write_collection` (только `position`) | `can_write_collection`                                                        |
| `collection_stars`   | свои                                                                                                            | свой `user_id` и `can_favorite_collection`                                                       | нет                                        | свои                                                                          |

`private.can_write_collection(collection_id)` разрешает запись, если коллекция активна, у пользователя есть `editor+` в её пространстве и либо коллекция приватная, либо у пользователя есть право публикации. `private.can_manage(workspace_id)` требует активное неофициальное пространство и роль `owner`; `private.can_publish(workspace_id)` — роль `owner` или `editor` при включённом `editors_can_publish`; `private.can_invite` дополнительно запрещает личные и официальные пространства. `private.can_edit` требует активное пространство и роль `editor+`.

### Колоночные права

Через API нельзя напрямую менять служебные поля; доступны только следующие колонки:

- `profiles`: UPDATE `avatar_url`, `locale`, `theme`, `default_view`.
- `workspaces`: INSERT `name`, `slug`, `description`; UPDATE `name`, `slug`, `description`, `editors_can_publish`, `katex_macros`.
- `workspace_members`: INSERT `workspace_id`, `user_id`, `role`; UPDATE `role`; DELETE.
- `workspace_invites`: INSERT `workspace_id`, `invitee_id`, `role`; SELECT/DELETE.
- `sections`: INSERT `workspace_id`, `name`, `slug`, `color`, `position`; UPDATE `name`, `slug`, `color`, `position`; DELETE.
- `tags`: INSERT `workspace_id`, `name`, `slug`, `color`; UPDATE `name`, `slug`, `color`; DELETE.
- `symbols`: INSERT `workspace_id`, `latex`, `name`, `aliases`, `section_id`, `kind`, `value`, `unit`, `notes_md`, `metadata`; UPDATE те же поля и `deleted_at`.
- `symbol_tags`: INSERT `workspace_id`, `symbol_id`, `tag_id`; DELETE.
- `collections`: INSERT `workspace_id`, `name`, `slug`, `description`, `visibility`; UPDATE `name`, `slug`, `description`, `visibility`, `deleted_at`.
- `collection_symbols`: INSERT `workspace_id`, `collection_id`, `symbol_id`, `position`; UPDATE `position`; DELETE.
- `collection_stars`: INSERT `collection_id`; SELECT/DELETE.

В частности, через API недоступны для изменения `workspace_id`, `created_by`, `origin_symbol_id`, `is_official`, `published_by` / `published_at`, `forked_from`, `is_personal`, служебные таймстемпы и `workspaces.deleted_at`.

## Триггеры и служебные функции

| Функция / триггер                            | Назначение                                                                                                                                                                                                                        |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `private.set_updated_at()`                   | Обновляет `updated_at` у `profiles`, `workspaces`, `sections`, `tags`, `symbols`, `collections`.                                                                                                                                  |
| `private.handle_new_user()`                  | После вставки в `auth.users` создаёт `profiles` и личное пространство. Логин берётся из `raw_user_meta_data ->> 'username'`; если его нет — генерируется из email с суффиксами `-2`, `-3`, …; невалидный явный логин отклоняется. |
| `private.handle_user_deleted()`              | Перед удалением `auth.users` удаляет личные пространства пользователя. Общие пространства остаются; удаление блокируется триггером последнего owner.                                                                              |
| `private.add_workspace_owner()`              | После вставки workspace добавляет `created_by` как `owner` (кроме официального пространства).                                                                                                                                     |
| `private.enforce_workspace_immutability()`   | Запрещает менять `id`, `is_personal`, `is_official`, `created_by` (кроме обнуления `created_by` по FK при удалении аккаунта).                                                                                                     |
| `private.protect_last_owner()`               | Не даёт удалить или понизить последнего `owner` пространства; допускает каскад при удалении самого пространства.                                                                                                                  |
| `private.enforce_collection_flags()`         | Синхронизирует `is_official` с пространством и управляет `published_by` / `published_at` при смене видимости.                                                                                                                     |
| `private.enforce_symbol_tags_limit()`        | Не более 20 тегов на символ.                                                                                                                                                                                                      |
| `private.enforce_collection_symbols_limit()` | Не более 500 символов в коллекции.                                                                                                                                                                                                |
| `private.is_valid_handle(text)`              | Проверяет формат и зарезервированные значения handle/slug.                                                                                                                                                                        |
| `private.personal_workspace_id(uuid)`        | Возвращает id активного личного пространства пользователя.                                                                                                                                                                        |
| `private.copy_symbol_to_workspace(...)`      | Копирует активный символ в другое пространство: переиспользует активную копию с тем же `origin_symbol_id`, иначе создаёт символ, переносит/создаёт раздел и теги.                                                                 |

Helper-функции для политик: `is_member`, `is_member_symbol`, `can_edit`, `can_manage`, `can_publish`, `can_invite`, `can_favorite_collection`, `can_read_collection`, `can_write_collection`, `collection_is_public`, `symbol_is_public`, `section_is_public`, `tag_is_public`, `workspace_is_public`, `personal_workspace_id`, `copy_symbol_to_workspace`, `sync_symbol_collections`. Все они `security definer` с `set search_path = ''` и лежат в `private`; `sync_symbol_collections` дополнительно проверяет права на коллекции целевого пространства.

## RPC

Все RPC приложения лежат в схеме `app` и доступны только роли `authenticated` (кроме `is_handle_available`, доступной также `anon`).

### `app.accept_workspace_invite(p_invite_id bigint) returns text`

- Требует авторизацию и приглашение, адресованное текущему пользователю, для активного общего (не personal/official) пространства.
- Добавляет пользователя в `workspace_members` с ролью из приглашения (`on conflict do nothing`), удаляет приглашение.
- Возвращает `slug` пространства.

### `app.delete_workspace(p_workspace_id bigint) returns void`

- Требует роль `owner` в пространстве.
- Запрещена для официального пространства и для личного пространства.
- Мягко удаляет пространство (`deleted_at = now()`); после этого пространство и весь его контент скрываются от участников и из публичного доступа, slug освобождается.

### `app.find_user_by_username(p_username text) returns uuid`

- Ищет активное личное пространство со `slug = p_username` и возвращает его `created_by` (id пользователя).
- Используется для приглашения по логину; отдельного поля `username` в профиле нет.

### `app.get_usernames(p_user_ids uuid[]) returns table (user_id uuid, username text)`

- Возвращает логины (slug личных пространств) для переданных пользователей; используется для отображения участников и приглашений.

### `app.is_handle_available(p_handle text) returns boolean`

- Проверяет формат handle и отсутствие активного пространства с таким slug. Доступна `anon` и `authenticated` для проверки логина при регистрации и адреса пространства.

### `app.fork_collection(p_collection_id bigint, p_target_workspace_id bigint) returns bigint`

- Копирует читаемую коллекцию (публичную или доступную участнику пространства) в целевое пространство в одной транзакции.
- Требует право редактирования в целевом пространстве.
- Создаёт новую **приватную** коллекцию с `forked_from = p_collection_id`, тем же названием/описанием и уникальным slug (при коллизии добавляет `-2`, `-3`, …).
- Копирует только неудалённые символы в порядке `position`/`added_at`. Если символ уже скопирован в целевое пространство (`origin_symbol_id` совпадает и копия активна), он переиспользуется, а не дублируется.
- Разделы и теги ищет в целевом пространстве по slug (затем по имени без учёта регистра), а при отсутствии — создаёт и связывает с новыми символами.
- Возвращает `id` новой коллекции.

### `app.import_public_symbol(p_symbol_id bigint, p_collection_ids bigint[] default '{}', p_section_id bigint default null) returns bigint`

- Требует авторизацию; исходный символ должен быть публичным.
- Копирует символ в личное пространство пользователя (через `copy_symbol_to_workspace`), при необходимости заменяя раздел на `p_section_id` (или очищая раздел, если передан `null`).
- Синхронизирует вхождение символа в переданные коллекции личного пространства.
- Возвращает `id` символа в личном пространстве.

### `app.set_symbol_collections(p_symbol_id bigint, p_collection_ids bigint[] default '{}') returns void`

- Требует авторизацию; меняет состав коллекций символа в его собственном пространстве.
- Проверяет право редактирования пространства и право записи в каждую из указанных коллекций; удаляет старые связи, добавляет новые в конец коллекций.

### `app.set_symbol_collections_in_workspace(p_symbol_id bigint, p_target_workspace_id bigint, p_collection_ids bigint[] default '{}', p_section_id bigint default null, p_override_section boolean default false) returns bigint`

- Требует авторизацию и право редактирования целевого пространства.
- Исходный символ должен быть активным; при копировании между пространствами — публичным или доступным участнику исходного пространства.
- Все коллекции должны принадлежать целевому пространству, быть активными и доступными для записи.
- Если пространства совпадают, обновляет коллекции исходного символа; иначе копирует/переиспользует копию в целевом пространстве (раздел берётся из `p_section_id`, `null` очищает раздел) и синхронизирует её коллекции.
- Возвращает `id` символа в целевом пространстве.

### `app.search_workspace_symbols(...) returns jsonb`

Серверный поиск, фильтрация, сортировка и пагинация символов пространства. Функция не `security definer`, выполняется с правами вызывающего, поэтому RLS ограничивает выборку доступными ему символами. Доступна только `authenticated`.

- Параметры: `p_workspace_id`, `p_q` (поиск без учёта регистра по `name`, `latex` и `aliases`), `p_sections text[]` (имена разделов), `p_kinds text[]`, `p_tags text[]` (имена тегов), `p_tags_all boolean` (по умолчанию `false` — достаточно любого выбранного тега), `p_sections_none`, `p_kinds_none`, `p_tags_none` (учитывать символы без раздела/типа/тегов), `p_sort` (`updated`/`created`/`name`), `p_dir` (`asc`/`desc`), `p_limit` (1–100, по умолчанию 30), `p_offset` (≥ 0).
- Возвращает `{ items, total, allCount, facetTotals, facets }`:
  - `items` — страница символов с разделом, тегами и `collection_ids`;
  - `total` — количество после всех фильтров;
  - `allCount` — общее количество активных символов в пространстве;
  - `facets` — счётчики по разделам, типам, тегам и `unassigned` (без раздела/типа/тегов), рассчитанные с учётом остальных фильтров;
  - `facetTotals` — итоговые количества для групп фильтров.

## Мягкое удаление и удаление аккаунта

- `symbols.deleted_at` скрывает символ из списков и публичных выборок, но запись остаётся для восстановления. Уникальный индекс активных копий по `origin_symbol_id` позволяет после мягкого удаления создать новую копию.
- `collections.deleted_at` скрывает коллекцию и её публичные ссылки; содержимое коллекции остаётся в `collection_symbols`.
- `workspaces.deleted_at` скрывает пространство, его контент и публичные коллекции; slug освобождается.
- Удаление пользователя через `auth.admin.deleteUser` (серверный маршрут пока не реализован) запускает каскады: профиль, членства, звёзды и приглашения удаляются; `created_by`, `invited_by`, `published_by` у созданных сущностей обнуляются; личное пространство удаляется триггером. Если пользователь — единственный `owner` общего пространства, БД блокирует удаление аккаунта.

## Лимиты и индексы

- До 20 тегов у символа, до 500 символов в коллекции, до 20 `aliases`.
- Длины: `latex` ≤ 2000, `name` ≤ 200, `notes_md` ≤ 50 000, `description` коллекции и пространства ≤ 2000, `metadata` ≤ 10 КБ, `katex_macros` ≤ 10 000.
- Основные индексы: `workspace_id` и внешние ключи во всех таблицах пространства, частичные индексы по активным коллекциям/символам и slug, `collection_symbols(symbol_id)`, `symbol_tags(tag_id)`, `workspace_members(user_id)`, уникальные индексы slug и имён.
- Полнотекстовый поиск (`tsvector`, `pg_trgm`) пока не включён: поиск по символам выполняется подстрокой через `position(lower(...) ...)`, а публичные каталоги в UI фильтруются в памяти. При росте данных стоит перейти на индексы/серверный поиск.

## Локальная разработка

```bash
supabase start
supabase db reset          # применить миграции и локальный seed.sql
supabase gen types typescript --local --schema app > src/types/database.ts
supabase db advisors       # проверить безопасность и производительность
supabase test db           # pgTAP-тесты RLS и поиска
```

Тесты лежат в `supabase/tests/database/rls.test.sql` и `supabase/tests/database/symbol_search.test.sql`. Если Docker-образ `pg_prove` недоступен, те же файлы можно прогнать через `psql` по локальной строке подключения.

Локальный seed создаёт только демо-пользователей (в продакшене не применяется):

- `demo@constanta.local` / `password123` (логин `demo`);
- `colleague@constanta.local` / `password123` (логин `colleague`);
- `constanta@constanta.local` / `password123` (логин `constanta`, локальный владелец официального пространства).

Официальные публичные коллекции с примерами символов создаются миграцией `20261222000001_official_catalog.sql`: «Классическая механика», «Термодинамика», «Электродинамика», «Квантовая динамика» и «Крупные формулы».

В продакшене после регистрации куратора нужно добавить владельцем официального пространства вручную (Supabase Dashboard → SQL Editor):

```sql
insert into app.workspace_members (workspace_id, user_id, role)
select w.id, u.id, 'owner'
from app.workspaces w
join auth.users u on lower(u.email) = lower('you@example.com')
where w.slug = 'official'
  and w.is_official
  and w.deleted_at is null
on conflict (workspace_id, user_id) do update set role = excluded.role;
```

## Что отложено

- Видимость `unlisted` с отдельным токеном.
- Отправка писем-уведомлений о приглашениях (сейчас приглашения только внутри приложения).
- Загрузчик официальных каталогов из YAML/JSON; сейчас стартовый каталог задаётся миграцией, а дальнейшие правки можно вносить через UI или `service_role`.
- Серверный маршрут удаления аккаунта через `auth.admin.deleteUser`.
- История изменений, экспорт/импорт.
- Интерфейс для `workspaces.katex_macros`, `symbols.metadata` и настроек профиля (`avatar_url`, `locale`, `theme`, `default_view`).
- Серверный поиск по публичным коллекциям и избранному (сейчас фильтрация в памяти).
