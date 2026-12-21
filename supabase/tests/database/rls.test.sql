begin;

set local search_path = app, extensions;
create extension if not exists pgtap with schema extensions;

select no_plan();

-- Fixtures: direct inserts as postgres (bypasses RLS).
insert into auth.users (id, email, raw_user_meta_data)
values
  ('11111111-1111-1111-1111-111111111111', 'owner@test.local', '{"username":"owner"}'),
  ('22222222-2222-2222-2222-222222222222', 'editor@test.local', '{"username":"editor"}'),
  ('33333333-3333-3333-3333-333333333333', 'viewer@test.local', '{"username":"viewer"}'),
  ('44444444-4444-4444-4444-444444444444', 'outsider@test.local', '{"username":"outsider"}'),
  ('66666666-6666-6666-6666-666666666666', 'constanta@test.local', '{"username":"moderator"}');

insert into app.workspaces (id, name, slug, created_by)
overriding system value
values (
  1001,
  'Shared',
  'shared',
  '11111111-1111-1111-1111-111111111111'
);

insert into app.workspace_members (workspace_id, user_id, role)
values
  (1001, '22222222-2222-2222-2222-222222222222', 'editor'),
  (1001, '33333333-3333-3333-3333-333333333333', 'viewer'),
  ((select id from app.workspaces where is_official), '66666666-6666-6666-6666-666666666666', 'owner');

insert into app.sections (id, workspace_id, name, slug, color, position)
overriding system value
values
  (2001, 1001, 'Mechanics', 'mechanics', '#ff0000', 0),
  (2002, 1001, 'Hidden', 'hidden', '#00ff00', 1);

insert into app.tags (id, workspace_id, name, slug)
overriding system value
values
  (3001, 1001, 'Important', 'important'),
  (3002, 1001, 'Hidden tag', 'hidden-tag'),
  (3099,
   (select id from app.workspaces where is_personal and created_by = '44444444-4444-4444-4444-444444444444'),
   'Foreign', 'foreign');

insert into app.symbols (id, workspace_id, created_by, latex, name, section_id, notes_md)
overriding system value
values
  (4001, 1001,
   '11111111-1111-1111-1111-111111111111', '\hbar', 'Reduced Planck', 2001, 'secret notes'),
  (4002, 1001,
   '11111111-1111-1111-1111-111111111111', 'k_B', 'Boltzmann', 2001, 'public notes'),
  (4003, 1001,
   '11111111-1111-1111-1111-111111111111', 'x', 'Deleted soon', 2001, 'deleted notes'),
  (4010, (select id from app.workspaces where is_official),
   null, 'c', 'Speed of light', null, 'official notes');

insert into app.symbol_tags (workspace_id, symbol_id, tag_id)
values
  (1001, 4001, 3001),
  (1001, 4001, 3002),
  (1001, 4002, 3001);

insert into app.collections (id, workspace_id, created_by, name, slug, visibility)
overriding system value
values
  (5001, 1001,
   '11111111-1111-1111-1111-111111111111', 'Private set', 'private-set', 'private'),
  (5002, 1001,
   '11111111-1111-1111-1111-111111111111', 'Public set', 'public-set', 'public'),
  (5003, (select id from app.workspaces where is_official),
   null, 'Official set', 'official-set', 'public'),
  (5004,
   (select id from app.workspaces where is_personal and created_by = '44444444-4444-4444-4444-444444444444'),
   '44444444-4444-4444-4444-444444444444', 'First set', 'first-set', 'private'),
  (5005,
   (select id from app.workspaces where is_personal and created_by = '44444444-4444-4444-4444-444444444444'),
   '44444444-4444-4444-4444-444444444444', 'Second set', 'second-set', 'private');

insert into app.collection_symbols (workspace_id, collection_id, symbol_id, position)
values
  (1001, 5001, 4001, 0),
  (1001, 5002, 4002, 0),
  (1001, 5002, 4003, 1),
  ((select id from app.workspaces where is_official), 5003, 4010, 0);

-- Registration trigger.
select is(
  (select slug from app.workspaces
   where created_by = '11111111-1111-1111-1111-111111111111' and is_personal),
  'owner',
  'registration stores the login as the personal workspace handle'
);
select ok(
  exists (
    select 1 from app.workspaces
    where created_by = '11111111-1111-1111-1111-111111111111' and is_personal
  ),
  'registration creates a personal workspace'
);
select ok(
  exists (
    select 1
    from app.workspace_members m
    join app.workspaces w on w.id = m.workspace_id
    where m.user_id = '11111111-1111-1111-1111-111111111111'
      and m.role = 'owner'
      and w.is_personal
  ),
  'registration makes the user owner of the personal workspace'
);
select throws_ok(
  $$ insert into auth.users (id, email, raw_user_meta_data)
     values (
       '55555555-5555-5555-5555-555555555555',
       'dup@test.local',
       '{"username":"owner"}'
     ) $$,
  '23505', null,
  'login is unique across personal and shared workspaces'
);
select throws_ok(
  $$ insert into auth.users (id, email, raw_user_meta_data)
     values (
       '55555555-5555-5555-5555-555555555556',
       'shared-user@test.local',
       '{"username":"shared"}'
     ) $$,
  '23505', null,
  'shared workspace handle cannot be used as a login'
);
select throws_ok(
  $$ insert into auth.users (id, email, raw_user_meta_data)
     values (
       '55555555-5555-5555-5555-555555555557',
       'bad@test.local',
       '{"username":"Upper Case"}'
     ) $$,
  '22023', null,
  'registration rejects invalid handles'
);
select throws_ok(
  $$ update app.workspaces set slug = '  '
     where created_by = '11111111-1111-1111-1111-111111111111' and is_personal $$,
  '23514', null,
  'handle cannot be blank'
);

insert into auth.users (id, email, raw_user_meta_data)
values (
  '77777777-7777-7777-7777-777777777777',
  'admin@test.local',
  '{}'
);
select ok(
  exists (
    select 1 from app.workspaces
    where created_by = '77777777-7777-7777-7777-777777777777'
      and is_personal
      and slug = 'admin-2'
  ),
  'generated login skips reserved handles'
);
select ok(
  not exists (
    select 1
    from app.workspace_members m
    join app.workspaces w on w.id = m.workspace_id
    where m.user_id = '77777777-7777-7777-7777-777777777777'
      and not w.is_personal
  ),
  'new user is not added to any organization workspace'
);

-- Editor permissions.
reset role;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);
select set_config('request.jwt.claims', '', true);
set local role authenticated;

select lives_ok(
  $$ insert into app.symbols (workspace_id, latex, name)
     values (1001, 'E=mc^2', 'Energy') $$,
  'editor can create a symbol'
);
select lives_ok(
  $$ insert into app.collections (workspace_id, name, slug)
     values (1001, 'Editor set', 'editor-set') $$,
  'editor can create a private collection'
);
select is_empty(
  $$ update app.workspaces set name = 'Hacked'
     where id = 1001 returning id $$,
  'editor cannot update workspace settings'
);
select throws_ok(
  $$ insert into app.workspace_members (workspace_id, user_id, role)
     values (1001, '44444444-4444-4444-4444-444444444444', 'viewer') $$,
  '42501', null,
  'editor cannot manage members'
);
select results_eq(
  $$ update app.collections set visibility = 'public'
     where workspace_id = 1001 and slug = 'editor-set'
     returning slug $$,
  $$ values ('editor-set'::text) $$,
  'editor can publish a collection when editors_can_publish is true'
);
select results_eq(
  $$ update app.collections set visibility = 'private'
     where workspace_id = 1001 and slug = 'editor-set'
     returning slug $$,
  $$ values ('editor-set'::text) $$,
  'editor can unpublish a collection when editors_can_publish is true'
);

reset role;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
select set_config('request.jwt.claims', '', true);
set local role authenticated;

select results_eq(
  $$ update app.workspaces set editors_can_publish = false
     where id = 1001
     returning editors_can_publish $$,
  $$ values (false) $$,
  'owner can update workspace settings'
);

reset role;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);
select set_config('request.jwt.claims', '', true);
set local role authenticated;

select throws_ok(
  $$ update app.collections set visibility = 'public'
     where workspace_id = 1001 and slug = 'editor-set' $$,
  '42501', null,
  'editor cannot publish when editors_can_publish is false'
);
select results_eq(
  $$ update app.collections set name = 'Editor set renamed'
     where workspace_id = 1001 and slug = 'editor-set'
     returning name $$,
  $$ values ('Editor set renamed'::text) $$,
  'editor can still edit a private collection when publishing is restricted'
);

-- Viewer permissions.
reset role;
select set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', true);
select set_config('request.jwt.claims', '', true);
set local role authenticated;

select throws_ok(
  $$ insert into app.symbols (workspace_id, latex, name)
     values (1001, 'v', 'Viewer symbol') $$,
  '42501', null,
  'viewer cannot create a symbol'
);
select is_empty(
  $$ update app.symbols set name = 'Changed'
     where id = 4001 returning id $$,
  'viewer cannot update a symbol'
);
select ok(
  exists (
    select 1 from app.collections
    where id = 5001
  ),
  'viewer reads workspace content'
);

-- Outsider cannot read private workspace content.
reset role;
select set_config('request.jwt.claim.sub', '44444444-4444-4444-4444-444444444444', true);
select set_config('request.jwt.claims', '', true);
set local role authenticated;

select is_empty(
  $$ select id from app.collections where id = 5001 $$,
  'outsider cannot read a private collection'
);
select is_empty(
  $$ select id from app.symbols where id = 4001 $$,
  'outsider cannot read a private symbol'
);
select ok(
  exists (select 1 from app.symbols where id = 4002),
  'outsider can read a symbol in a public collection'
);
select is_empty(
  $$ select id from app.sections where id = 2002 $$,
  'outsider cannot read a section used only by private symbols'
);
select ok(
  exists (select 1 from app.sections where id = 2001),
  'outsider can read a section of a public symbol'
);
select is_empty(
  $$ select id from app.tags where id = 3002 $$,
  'outsider cannot read a tag used only by private symbols'
);
select ok(
  exists (select 1 from app.tags where id = 3001),
  'outsider can read a tag of a public symbol'
);

-- Cross-workspace constraints.
reset role;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);
select set_config('request.jwt.claims', '', true);
set local role authenticated;

select throws_ok(
  $$ insert into app.symbol_tags (workspace_id, symbol_id, tag_id)
     values (1001,
             4002,
             3099) $$,
  '23503', null,
  'cannot link a tag from another workspace'
);

-- Official workspace is read-only through the API.
reset role;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
select set_config('request.jwt.claims', '', true);
set local role authenticated;

select throws_ok(
  $$ insert into app.symbols (workspace_id, latex, name)
     values ((select id from app.workspaces where is_official), 'o', 'Official write') $$,
  '42501', null,
  'cannot write into the official workspace'
);
select throws_ok(
  $$ insert into app.collections (workspace_id, name, slug)
     values ((select id from app.workspaces where is_official), 'Hack', 'official-hack') $$,
  '42501', null,
  'cannot create collections in the official workspace'
);
select is_empty(
  $$ update app.collections set name = 'Hacked'
     where id = 5003 returning id $$,
  'cannot update official collections through the API'
);

-- Official workspace owner can curate content but cannot manage the workspace.
reset role;
select set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', true);
select set_config('request.jwt.claims', '', true);
set local role authenticated;

select ok(
  exists (select 1 from app.workspaces
          where id = (select id from app.workspaces where is_official)),
  'any signed-in user can read the official workspace'
);

reset role;
select set_config('request.jwt.claim.sub', '66666666-6666-6666-6666-666666666666', true);
select set_config('request.jwt.claims', '', true);
set local role authenticated;

select lives_ok(
  $$ insert into app.symbols (workspace_id, latex, name)
     values ((select id from app.workspaces where is_official), 'F', 'Force') $$,
  'official owner can create symbols in the official workspace'
);
select lives_ok(
  $$ insert into app.collections (workspace_id, name, slug, visibility)
     values ((select id from app.workspaces where is_official), 'Admin set', 'admin-set', 'public') $$,
  'official owner can create public collections in the official workspace'
);
select results_eq(
  $$ update app.collections set name = 'Official set renamed'
     where id = 5003 returning name $$,
  $$ values ('Official set renamed'::text) $$,
  'official owner can update official collections'
);
select is_empty(
  $$ update app.workspaces set name = 'Hacked'
     where id = (select id from app.workspaces where is_official) returning id $$,
  'official owner cannot change official workspace settings'
);
select throws_ok(
  $$ insert into app.workspace_members (workspace_id, user_id, role)
     values ((select id from app.workspaces where is_official),
             '44444444-4444-4444-4444-444444444444', 'editor') $$,
  '42501', null,
  'official owner cannot add members to the official workspace'
);

-- Workspace invitations and leaving.
reset role;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
select set_config('request.jwt.claims', '', true);
set local role authenticated;

select lives_ok(
  $$ insert into app.workspace_invites (workspace_id, invitee_id, role)
     values (1001,
             '44444444-4444-4444-4444-444444444444', 'editor') $$,
  'owner can invite a user by profile id'
);
select throws_ok(
  $$ insert into app.workspace_invites (workspace_id, invitee_id, role)
     values (1001,
             '44444444-4444-4444-4444-444444444444', 'viewer') $$,
  '23505', null,
  'cannot send a duplicate invitation'
);
select throws_ok(
  $$ insert into app.workspace_invites (workspace_id, invitee_id, role)
     values ((select id from app.workspaces
              where is_personal and created_by = auth.uid()),
             '66666666-6666-6666-6666-666666666666', 'viewer') $$,
  '42501', null,
  'cannot invite users to a personal account'
);

reset role;
select set_config('request.jwt.claim.sub', '66666666-6666-6666-6666-666666666666', true);
select set_config('request.jwt.claims', '', true);
set local role authenticated;

select throws_ok(
  $$ insert into app.workspace_invites (workspace_id, invitee_id, role)
     values ((select id from app.workspaces where is_official),
             '44444444-4444-4444-4444-444444444444', 'editor') $$,
  '42501', null,
  'cannot invite users to the official workspace'
);

reset role;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);
select set_config('request.jwt.claims', '', true);
set local role authenticated;

select throws_ok(
  $$ insert into app.workspace_invites (workspace_id, invitee_id, role)
     values (1001,
             '66666666-6666-6666-6666-666666666666', 'viewer') $$,
  '42501', null,
  'editor cannot invite users to a workspace'
);

reset role;
select set_config('request.jwt.claim.sub', '44444444-4444-4444-4444-444444444444', true);
select set_config('request.jwt.claims', '', true);
set local role authenticated;

select is(
  (select count(*) from app.workspace_invites
   where invitee_id = '44444444-4444-4444-4444-444444444444'),
  1::bigint,
  'invitee can read their invitation'
);
select ok(
  exists (select 1 from app.workspaces
          where id = 1001),
  'invitee can read the workspace they were invited to'
);
select results_eq(
  $$ select app.accept_workspace_invite(
       (select id from app.workspace_invites
        where invitee_id = '44444444-4444-4444-4444-444444444444')
     ) $$,
  $$ values ('shared'::text) $$,
  'invitee can accept an invitation'
);
select is(
  (select role::text from app.workspace_members
   where workspace_id = 1001
     and user_id = '44444444-4444-4444-4444-444444444444'),
  'editor',
  'accepted invitation grants the requested role'
);
select is_empty(
  $$ select id from app.workspace_invites
     where invitee_id = '44444444-4444-4444-4444-444444444444' $$,
  'accepted invitation is removed'
);
select ok(
  exists (select 1 from app.collections
          where id = 5001),
  'accepted member can read private workspace collections'
);

reset role;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
select set_config('request.jwt.claims', '', true);
set local role authenticated;

select results_eq(
  $$ update app.workspace_members set role = 'viewer'
     where workspace_id = 1001
       and user_id = '44444444-4444-4444-4444-444444444444'
     returning role::text $$,
  $$ values ('viewer'::text) $$,
  'owner can change a member role'
);
select lives_ok(
  $$ insert into app.workspace_invites (workspace_id, invitee_id, role)
     values (1001,
             '66666666-6666-6666-6666-666666666666', 'viewer') $$,
  'owner can invite another user'
);
select results_eq(
  $$ delete from app.workspace_members
     where workspace_id = 1001
       and user_id = '44444444-4444-4444-4444-444444444444'
     returning user_id $$,
  $$ values ('44444444-4444-4444-4444-444444444444'::uuid) $$,
  'owner can remove a member'
);

reset role;
select set_config('request.jwt.claim.sub', '66666666-6666-6666-6666-666666666666', true);
select set_config('request.jwt.claims', '', true);
set local role authenticated;

select results_eq(
  $$ delete from app.workspace_invites
     where invitee_id = '66666666-6666-6666-6666-666666666666'
     returning invitee_id $$,
  $$ values ('66666666-6666-6666-6666-666666666666'::uuid) $$,
  'invitee can decline an invitation'
);

reset role;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);
select set_config('request.jwt.claims', '', true);
set local role authenticated;

select results_eq(
  $$ delete from app.workspace_members
     where workspace_id = 1001
       and user_id = '22222222-2222-2222-2222-222222222222'
     returning user_id $$,
  $$ values ('22222222-2222-2222-2222-222222222222'::uuid) $$,
  'member can leave an ordinary workspace'
);

reset role;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
select set_config('request.jwt.claims', '', true);
set local role authenticated;

select throws_ok(
  $$ delete from app.workspace_members
     where workspace_id = 1001
       and user_id = '11111111-1111-1111-1111-111111111111' $$,
  '23514', null,
  'last owner cannot leave the workspace'
);

-- Anonymous public reads.
reset role;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '', true);
set local role anon;

select ok(
  exists (select 1 from app.collections where id = 5002),
  'anon reads a public collection'
);
select is_empty(
  $$ select id from app.collections where id = 5001 $$,
  'anon cannot read a private collection'
);
select ok(
  exists (select 1 from app.symbols where id = 4002),
  'anon reads a symbol in a public collection including notes'
);
select is_empty(
  $$ select id from app.symbols where id = 4001 $$,
  'anon cannot read a private symbol'
);
select ok(
  exists (select 1 from app.symbols where id = 4003),
  'anon sees a public symbol before soft deletion'
);
select ok(
  exists (select 1 from app.sections where id = 2001),
  'anon reads a public section'
);
select is_empty(
  $$ select id from app.sections where id = 2002 $$,
  'anon cannot read a private section'
);
select ok(
  exists (select 1 from app.tags where id = 3001),
  'anon reads a public tag'
);
select is_empty(
  $$ select id from app.tags where id = 3002 $$,
  'anon cannot read a private tag'
);
select ok(
  exists (select 1 from app.symbols where id = 4010),
  'anon reads symbols from the official public collection'
);
select throws_ok(
  $$ insert into app.symbols (workspace_id, latex, name)
     values (1001, 'a', 'Anon symbol') $$,
  '42501', null,
  'anon cannot create symbols'
);

-- Soft-deleted symbols disappear from public view.
reset role;
update app.symbols
set deleted_at = now()
where id = 4003;

select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '', true);
set local role anon;

select is_empty(
  $$ select id from app.symbols where id = 4003 $$,
  'soft-deleted symbol disappears from public symbols'
);
select is_empty(
  $$ select symbol_id from app.collection_symbols
     where symbol_id = 4003 $$,
  'soft-deleted symbol link disappears from public collections'
);

-- Collection favorites and public imports.
reset role;
select set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', true);
select set_config('request.jwt.claims', '', true);
set local role authenticated;

select throws_ok(
  $$ insert into app.collection_stars (collection_id)
     values (5002) $$,
  '42501', null,
  'member cannot favorite a collection in their workspace'
);

reset role;
select set_config('request.jwt.claim.sub', '44444444-4444-4444-4444-444444444444', true);
select set_config('request.jwt.claims', '', true);
set local role authenticated;

select lives_ok(
  $$ insert into app.collection_stars (collection_id)
     values (5002) $$,
  'outsider can favorite a foreign public collection'
);
select ok(
  exists (
    select 1 from app.collection_stars
    where user_id = '44444444-4444-4444-4444-444444444444'
      and collection_id = 5002
  ),
  'favorite is visible to its owner'
);
select throws_ok(
  $$ insert into app.collection_stars (collection_id)
     values (5001) $$,
  '42501', null,
  'cannot favorite an unreadable private collection'
);
select throws_ok(
  $$ insert into app.collection_stars (collection_id)
     values (5004) $$,
  '42501', null,
  'cannot favorite a collection from own workspace'
);

select throws_ok(
  $$ select app.import_public_symbol(4001) $$,
  '42501', null,
  'cannot import a symbol outside public collections'
);
select lives_ok(
  $$ select app.import_public_symbol(4002) $$,
  'outsider can import a public symbol without collections'
);
select ok(
  exists (
    select 1
    from app.symbols s
    join app.workspaces w on w.id = s.workspace_id
    where w.is_personal
      and w.created_by = '44444444-4444-4444-4444-444444444444'
      and s.origin_symbol_id = 4002
      and not exists (
        select 1 from app.collection_symbols cs where cs.symbol_id = s.id
      )
  ),
  'import copies the symbol into the personal workspace without collections'
);
select lives_ok(
  $$ select app.import_public_symbol(
       4002,
       array[5004::bigint, 5005::bigint]
     ) $$,
  'import can copy and place a symbol into several collections'
);
select is(
  (select count(*)
   from app.symbols s
   join app.workspaces w on w.id = s.workspace_id
   where w.is_personal
     and w.created_by = '44444444-4444-4444-4444-444444444444'
     and s.origin_symbol_id = 4002),
  1::bigint,
  'repeat import reuses the existing copy'
);
select is(
  (select count(*)
   from app.collection_symbols cs
   join app.symbols s on s.id = cs.symbol_id
   where s.origin_symbol_id = 4002),
  2::bigint,
  'imported symbol is placed into the selected collections'
);
select lives_ok(
  $$ select app.import_public_symbol(
       4002,
       array[5004::bigint]
     ) $$,
  'import can update the collection selection'
);
select is(
  (select array_agg(cs.collection_id order by cs.collection_id)
   from app.collection_symbols cs
   join app.symbols s on s.id = cs.symbol_id
   where s.origin_symbol_id = 4002),
  array[5004::bigint],
  'unchecked collections are removed from the imported symbol'
);
select throws_ok(
  $$ select app.import_public_symbol(
       4002,
       array[5002::bigint]
     ) $$,
  '42501', null,
  'cannot place an imported symbol into a collection outside the personal workspace'
);
select throws_ok(
  $$ select app.set_symbol_collections(
       4002,
       '{}'::bigint[]
     ) $$,
  '42501', null,
  'cannot change collections of a symbol outside editable workspaces'
);

select lives_ok(
  $$ select app.set_symbol_collections(
       (select s.id
        from app.symbols s
        join app.workspaces w on w.id = s.workspace_id
        where w.is_personal
          and w.created_by = '44444444-4444-4444-4444-444444444444'
          and s.origin_symbol_id = 4002),
       array[5005::bigint]
     ) $$,
  'owner can change collections of a symbol in the personal workspace'
);
select is(
  (select array_agg(cs.collection_id order by cs.collection_id)
   from app.collection_symbols cs
   join app.symbols s on s.id = cs.symbol_id
   where s.origin_symbol_id = 4002),
  array[5005::bigint],
  'owner can replace the symbol collection selection'
);

-- Fork collection.
select lives_ok(
  $$ select app.fork_collection(
       5002,
       (select id from app.workspaces
        where is_personal and created_by = '44444444-4444-4444-4444-444444444444')
     ) $$,
  'outsider can fork a public collection into their workspace'
);
select ok(
  exists (
    select 1
    from app.collections c
    join app.workspaces w on w.id = c.workspace_id
    where c.forked_from = 5002
      and w.created_by = '44444444-4444-4444-4444-444444444444'
      and c.visibility = 'private'
  ),
  'fork creates a private collection with forked_from'
);
select ok(
  exists (
    select 1
    from app.symbols s
    join app.workspaces w on w.id = s.workspace_id
    where s.origin_symbol_id = 4002
      and w.created_by = '44444444-4444-4444-4444-444444444444'
  ),
  'fork copies symbols and keeps origin_symbol_id'
);
select is_empty(
  $$ select s.id
     from app.symbols s
     join app.workspaces w on w.id = s.workspace_id
     where s.origin_symbol_id = 4003
       and w.created_by = '44444444-4444-4444-4444-444444444444' $$,
  'fork skips soft-deleted source symbols'
);
select ok(
  exists (
    select 1
    from app.sections sec
    join app.workspaces w on w.id = sec.workspace_id
    where sec.slug = 'mechanics'
      and w.created_by = '44444444-4444-4444-4444-444444444444'
  ),
  'fork copies missing sections'
);
select ok(
  exists (
    select 1
    from app.tags t
    join app.workspaces w on w.id = t.workspace_id
    where t.slug = 'important'
      and w.created_by = '44444444-4444-4444-4444-444444444444'
  ),
  'fork copies missing tags'
);

select lives_ok(
  $$ select app.fork_collection(
       5002,
       (select id from app.workspaces
        where is_personal and created_by = '44444444-4444-4444-4444-444444444444')
     ) $$,
  'public collection can be forked again'
);
select is(
  (select count(*)
   from app.collections c
   join app.workspaces w on w.id = c.workspace_id
   where c.forked_from = 5002
     and w.created_by = '44444444-4444-4444-4444-444444444444'),
  2::bigint,
  'second fork creates a separate collection'
);
select is(
  (select count(*)
   from app.symbols s
   join app.workspaces w on w.id = s.workspace_id
   where s.origin_symbol_id = 4002
     and w.created_by = '44444444-4444-4444-4444-444444444444'),
  1::bigint,
  'repeat fork reuses symbols already copied from the same origin'
);
select is(
  (select count(*)
   from app.sections sec
   join app.workspaces w on w.id = sec.workspace_id
   where sec.slug = 'mechanics'
     and w.created_by = '44444444-4444-4444-4444-444444444444'),
  1::bigint,
  'repeat fork reuses sections by slug'
);
select is(
  (select count(*)
   from app.tags t
   join app.workspaces w on w.id = t.workspace_id
   where t.slug = 'important'
     and w.created_by = '44444444-4444-4444-4444-444444444444'),
  1::bigint,
  'repeat fork reuses tags by slug'
);
select throws_ok(
  $$ select app.fork_collection(
       5001,
       (select id from app.workspaces
        where is_personal and created_by = '44444444-4444-4444-4444-444444444444')
     ) $$,
  '42501', null,
  'cannot fork an unreadable private collection'
);

-- Account deletion: personal space goes away, shared space survives.
reset role;
insert into app.workspaces (id, name, slug, created_by)
overriding system value
values (
  1002,
  'Temp shared',
  'temp-shared',
  '22222222-2222-2222-2222-222222222222'
);
insert into app.workspace_members (workspace_id, user_id, role)
values (
  1002,
  '33333333-3333-3333-3333-333333333333',
  'owner'
);

delete from auth.users where id = '22222222-2222-2222-2222-222222222222';

select is_empty(
  $$ select id from app.workspaces
     where created_by = '22222222-2222-2222-2222-222222222222'
       and is_personal $$,
  'deleting an account removes its personal workspace'
);
select ok(
  exists (
    select 1 from app.workspaces
    where id = 1002
      and created_by is null
  ),
  'shared workspace survives account deletion with created_by cleared'
);
select ok(
  exists (
    select 1 from app.workspace_members
    where workspace_id = 1002
      and user_id = '33333333-3333-3333-3333-333333333333'
      and role = 'owner'
  ),
  'other members keep access after an account is deleted'
);

-- Last owner protection and workspace deletion.
reset role;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
select set_config('request.jwt.claims', '', true);
set local role authenticated;

select throws_ok(
  $$ update app.workspace_members set role = 'editor'
     where workspace_id = 1001
       and user_id = '11111111-1111-1111-1111-111111111111' $$,
  '23514', null,
  'cannot demote the last workspace owner'
);
select throws_ok(
  $$ delete from app.workspace_members
     where workspace_id = 1001
       and user_id = '11111111-1111-1111-1111-111111111111' $$,
  '23514', null,
  'cannot remove the last workspace owner'
);
select throws_ok(
  $$ select app.delete_workspace((select id from app.workspaces where is_official)) $$,
  '42501', null,
  'official workspace cannot be deleted'
);
select throws_ok(
  $$ select app.delete_workspace(
       (select id from app.workspaces where is_personal and created_by = auth.uid())
     ) $$,
  '22023', null,
  'personal workspace cannot be deleted separately'
);
select lives_ok(
  $$ select app.delete_workspace(1001) $$,
  'owner can soft-delete a shared workspace'
);

reset role;
select ok(
  exists (
    select 1 from app.workspaces
    where id = 1001
      and deleted_at is not null
  ),
  'deleted workspace is soft-deleted'
);

select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '', true);
set local role anon;

select is_empty(
  $$ select id from app.collections where id = 5002 $$,
  'public collection disappears when its workspace is deleted'
);
select is_empty(
  $$ select id from app.symbols where id = 4002 $$,
  'public symbol disappears when its workspace is deleted'
);

select * from finish();
rollback;
