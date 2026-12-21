/**
 * Teste local da migration 20261212000002 (PGlite/WASM PostgreSQL).
 * Uso: npm i @electric-sql/pglite && copie 20261212000002_service_areas.sql
 * para ./migration.sql ao lado deste arquivo e rode: node <este-arquivo>.mjs
 * Resultado esperado: 21/21 PASS (índice, RLS +/-, RBAC service_areas.*,
 * autoria anti-forja e gate de publicação/descrição).
 */
import { PGlite } from '@electric-sql/pglite';
import { existsSync, readFileSync } from 'node:fs';

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
};

const db = new PGlite();
const exec = (sql) => db.exec(sql);
const one = async (sql) => (await db.query(sql)).rows;

// ---- Stub harness replicating canonical contracts (minimal columns) ----
await exec(`
create role anon nologin;
create role authenticated nologin;
create schema auth;
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('test.uid', true), '')::uuid $$;

create table public.tenants (id uuid primary key default gen_random_uuid());
create table public.people (id uuid primary key default gen_random_uuid(), auth_user_id uuid unique);
create table public.tenant_memberships (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id),
  person_id uuid not null references public.people(id),
  status text not null default 'active');
create table public.roles (id uuid primary key default gen_random_uuid(), name text not null);
-- Fiél ao remoto confirmado: code+resource+action, uniques em code e
-- (resource, action), SEM name/module.
create table public.permissions (
  id uuid primary key default gen_random_uuid(),
  code text unique, resource text, action text, description text,
  unique (resource, action));
create table public.role_permissions (role_id uuid references public.roles(id), permission_id uuid references public.permissions(id));
create table public.role_assignments (
  id uuid primary key default gen_random_uuid(),
  person_id uuid references public.people(id),
  role_id uuid references public.roles(id),
  tenant_id uuid references public.tenants(id));
create table public.services (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id),
  slug text, status text);

-- Canonical definitions copied from the real migrations.
create or replace function public.is_tenant_member(p_tenant_id uuid)
returns boolean as $$
  SELECT EXISTS (
    SELECT 1 FROM public.people p
    JOIN public.tenant_memberships tm ON tm.person_id = p.id
    WHERE p.auth_user_id = auth.uid() AND tm.tenant_id = p_tenant_id AND tm.status = 'active');
$$ language sql security definer stable;
grant execute on function public.is_tenant_member(uuid) to authenticated;

create or replace function public.update_updated_at()
returns trigger as $$ begin new.updated_at = now(); return new; end;
$$ language plpgsql security definer;
`);

// ---- Seed: tenants A/B, people, memberships, RBAC, services ----
const seed = await one(`
insert into public.tenants values
  ('11111111-1111-1111-1111-111111111111'),
  ('22222222-2222-2222-2222-222222222222') returning id`);
const TA = seed[0].id, TB = seed[1].id;
await exec(`
insert into public.people values
  ('a1111111-1111-1111-1111-111111111111','a0000000-0000-0000-0000-000000000001'),  -- editor A (tenant_admin)
  ('a2222222-2222-2222-2222-222222222222','a0000000-0000-0000-0000-000000000002'),  -- member A no perm
  ('a3333333-3333-3333-3333-333333333333','a0000000-0000-0000-0000-000000000003'),  -- publisher A (só publish)
  ('b1111111-1111-1111-1111-111111111111','b0000000-0000-0000-0000-000000000001')   -- editor B (tenant_admin, tenant B)
returning id;
insert into public.tenant_memberships (tenant_id, person_id) values
  ('${TA}','a1111111-1111-1111-1111-111111111111'),
  ('${TA}','a2222222-2222-2222-2222-222222222222'),
  ('${TA}','a3333333-3333-3333-3333-333333333333'),
  ('${TB}','b1111111-1111-1111-1111-111111111111');
-- Papéis: a migration semeia service_areas.* e concede tudo a tenant_admin.
insert into public.roles values
  ('c1111111-1111-1111-1111-111111111111','tenant_admin'),
  ('c2222222-2222-2222-2222-222222222222','regional_publisher');
insert into public.role_assignments (person_id, role_id, tenant_id) values
  ('a1111111-1111-1111-1111-111111111111','c1111111-1111-1111-1111-111111111111','${TA}'),
  ('b1111111-1111-1111-1111-111111111111','c1111111-1111-1111-1111-111111111111','${TB}'),
  ('a3333333-3333-3333-3333-333333333333','c2222222-2222-2222-2222-222222222222','${TA}');
insert into public.services values
  ('e1111111-1111-1111-1111-111111111111','${TA}','terceirizacao','published'),
  ('e2222222-2222-2222-2222-222222222222','${TB}','facilities','published');
grant select on public.services, public.people, public.tenant_memberships,
  public.role_assignments, public.role_permissions, public.permissions, public.roles
  to authenticated;
grant select on public.services to anon;
`);

// ---- Apply the REAL proposal migration file ----
const migration = readFileSync(
  existsSync('migration.sql') ? 'migration.sql' : new URL('./20261212000002_service_areas.sql', import.meta.url),
  'utf8',
);
let migOk = true;
try { await exec(migration); } catch (e) { migOk = false; console.log('migration error:', e.message); }
check('migration applies on canonical-shaped schema', migOk);
if (!migOk) { console.log(JSON.stringify(results)); process.exit(1); }

// RBAC admin concede publish ao papel regional_publisher (simula lote RBAC).
await exec(`insert into public.role_permissions (role_id, permission_id)
  select 'c2222222-2222-2222-2222-222222222222', id from public.permissions
  where code = 'service_areas.publish'`);
const hasRA = (await one(`select count(*)::int c from information_schema.columns
  where table_schema='public' and table_name='permissions' and column_name='resource'`))[0].c === 1;
const catalog = hasRA
  ? await one(`select code, resource, action from public.permissions where code like 'service_areas.%' order by code`)
  : await one(`select code from public.permissions where code like 'service_areas.%' order by code`);
const raOk = !hasRA || catalog.every((x) => x.resource === 'service_areas' && x.code === 'service_areas.' + x.action);
check('migration seeds service_areas.* catalog (code/resource/action consistent) + tenant_admin gets all 4',
  catalog.length === 4 && raOk
  && (await one(`select count(*)::int c from public.role_permissions rp
      join public.roles r on r.id = rp.role_id where r.name='tenant_admin'`))[0].c === 4,
  catalog.map((x) => x.code).join(','));


const asUser = async (uid, sql) => {
  await exec(`set role authenticated; select set_config('test.uid','${uid}', false);`);
  try { const r = await one(sql); await exec('reset role;'); return { ok: true, rows: r }; }
  catch (e) { await exec('reset role;').catch(() => {}); return { ok: false, error: e.message }; }
};
const ED_A = 'a0000000-0000-0000-0000-000000000001';
const NO_A = 'a0000000-0000-0000-0000-000000000002';
const PUB_A = 'a0000000-0000-0000-0000-000000000003';
const ED_B = 'b0000000-0000-0000-0000-000000000001';
const SVCA = 'e1111111-1111-1111-1111-111111111111';
const SVCB = 'e2222222-2222-2222-2222-222222222222';
const AREA_ID = 'f1111111-1111-1111-1111-111111111111';

// 1. Editor A creates draft
let r = await asUser(ED_A, `insert into public.service_areas
  (id, tenant_id, service_id, city, uf, status, created_by_person_id)
  values ('${AREA_ID}','${TA}','${SVCA}','Poá','SP','draft','a1111111-1111-1111-1111-111111111111')
  returning id`);
check('editor A creates draft area', r.ok, r.error || '');

// 2. Anon does NOT see draft (clear uid GUC: real anon has no JWT uid)
await exec("set role anon; select set_config('test.uid','',false);");
let rows = await one(`select count(*)::int c from public.service_areas`);
await exec('reset role;');
check('anon does not see draft', rows[0].c === 0, `visible=${rows[0].c}`);

// 3. Publisher A publishes (explicit, com descrição regional)
r = await asUser(PUB_A, `update public.service_areas
  set status='published', published_at=now(), published_by_person_id='a1111111-1111-1111-1111-111111111111',
      headline='Terceirização em Poá', description='Atendimento de terceirização na região de Poá/SP.'
  where id='${AREA_ID}' returning status`);
check('publisher A publishes area', r.ok && r.rows[0]?.status === 'published', r.error || '');

// 4. Anon sees published
await exec("set role anon; select set_config('test.uid','',false);");
rows = await one(`select city, uf from public.service_areas`);
await exec('reset role;');
check('anon sees published area', rows.length === 1 && rows[0].city === 'Poá', JSON.stringify(rows));

// 5. Member without permission cannot insert
r = await asUser(NO_A, `insert into public.service_areas (tenant_id, service_id, city, uf)
  values ('${TA}','${SVCA}','Ferraz de Vasconcelos','SP') returning id`);
check('member without service_areas.* permission is denied insert', !r.ok);

// 6. Cross-tenant: editor B cannot update A's published area
r = await asUser(ED_B, `update public.service_areas set status='archived' where id='${AREA_ID}' returning id`);
check('cross-tenant editor cannot unpublish A area (0 rows)', r.ok && r.rows.length === 0, r.error || '');

// 7. Editor B cannot insert own area pointing at A's service (consistency via FK tenant mismatch -> guard trigger)
r = await asUser(ED_B, `insert into public.service_areas (tenant_id, service_id, city, uf)
  values ('${TB}','${SVCA}','Itaquaquecetuba','SP') returning id`);
check('tenant/service inconsistency denied for editor B', !r.ok, r.error || '');

// 8. Publisher A unpublishes explicitly
r = await asUser(PUB_A, `update public.service_areas set status='draft' where id='${AREA_ID}' returning status`);
check('publisher A unpublish (back to draft)', r.ok && r.rows[0]?.status === 'draft', r.error || '');
await exec("set role anon; select set_config('test.uid','',false);");
rows = await one(`select count(*)::int c from public.service_areas`);
await exec('reset role;');
check('anon no longer sees unpublished area', rows[0].c === 0);

// 9. Service/tenant guard trigger fires even bypassing RLS (superuser path)
let trigErr = '';
try {
  await exec(`insert into public.service_areas (tenant_id, service_id, city, uf)
    values ('${TA}','${SVCB}','Mogi das Cruzes','SP')`);
} catch (e) { trigErr = e.message; }
check('guard trigger rejects service of another tenant', /não pertence ao tenant/.test(trigErr), trigErr.slice(0, 120));

// 10. Duplicate (tenant, service, city, uf) rejected
r = await asUser(ED_A, `insert into public.service_areas (tenant_id, service_id, city, uf)
  values ('${TA}','${SVCA}',' poá ','SP') returning id`);
check('duplicate city (normalized) rejected or invalid uf shape handled', !r.ok, r.error || '');

// 11. Invalid UF rejected by CHECK
r = await asUser(ED_A, `insert into public.service_areas (tenant_id, service_id, city, uf)
  values ('${TA}','${SVCA}','Suzano','São Paulo') returning id`);
check('invalid UF rejected', !r.ok);

// 12. Authorship cannot be forged by the browser: created_by overwritten
const PERSON_A = 'a1111111-1111-1111-1111-111111111111';
const PERSON_B = 'b1111111-1111-1111-1111-111111111111';
const PERSON_PUB = 'a3333333-3333-3333-3333-333333333333';
const AREA2 = 'f2222222-2222-2222-2222-222222222222';
r = await asUser(ED_A, `insert into public.service_areas
  (id, tenant_id, service_id, city, uf, status, created_by_person_id, description)
  values ('${AREA2}','${TA}','${SVCA}','Itaquaquecetuba','SP','draft','${PERSON_B}','Atendimento regional.')
  returning created_by_person_id`);
check('forged created_by is overwritten with resolved person', r.ok && r.rows[0]?.created_by_person_id === PERSON_A, r.error || '');

// 13. Publish by PUB_A stamps resolved author/time, ignoring client-sent values
r = await asUser(PUB_A, `update public.service_areas
  set status='published', published_by_person_id='${PERSON_B}', published_at='2000-01-01T00:00:00Z'
  where id='${AREA2}' returning published_by_person_id, published_at`);
const pubAt = r.rows?.[0]?.published_at ? new Date(r.rows[0].published_at) : null;
check('publish ignores forged published_by/at (DB stamps resolved author + now)',
  r.ok && r.rows[0]?.published_by_person_id === PERSON_PUB && pubAt && pubAt.getFullYear() >= 2026,
  r.error || JSON.stringify(r.rows?.[0] || {}));

// 14. Edit while published cannot reassign authorship
r = await asUser(ED_A, `update public.service_areas
  set headline='Novo título', published_by_person_id='${PERSON_B}', created_by_person_id='${PERSON_B}'
  where id='${AREA2}' returning published_by_person_id, created_by_person_id`);
check('edit cannot reassign created_by/published_by',
  r.ok && r.rows[0]?.published_by_person_id === PERSON_PUB && r.rows[0]?.created_by_person_id === PERSON_A,
  r.error || '');

// 15. Unpublish by publisher preserves last publication audit (history)
r = await asUser(PUB_A, `update public.service_areas
  set status='draft', published_at=null, published_by_person_id=null
  where id='${AREA2}' returning status, published_by_person_id, published_at`);
check('unpublish preserves last published_by/at as history',
  r.ok && r.rows[0]?.status === 'draft' && r.rows[0]?.published_by_person_id === PERSON_PUB && !!r.rows[0]?.published_at,
  r.error || JSON.stringify(r.rows?.[0] || {}));

// 16. Publisher-only user cannot EDIT CONTENT (update code required by trigger)
await asUser(PUB_A, `update public.service_areas set status='published' where id='${AREA2}' returning status`);
r = await asUser(PUB_A, `update public.service_areas set headline='Edição do publisher'
  where id='${AREA2}' returning id`);
check('publish-only user cannot edit content (service_areas.update required)', !r.ok, r.error || '');

// 17. Clearing description while published is rejected (SEO eligibility in DB)
r = await asUser(ED_A, `update public.service_areas set description=''
  where id='${AREA2}' returning id`);
check('published area cannot lose its regional description', !r.ok && /description/.test(r.error || ''), r.error || '');

// 18. Publishing an area without description is rejected by the DB gate
const AREA3 = 'f3333333-3333-3333-3333-333333333333';
await asUser(ED_A, `insert into public.service_areas (id, tenant_id, service_id, city, uf, status)
  values ('${AREA3}','${TA}','${SVCA}','Suzano','SP','draft') returning id`);
r = await asUser(PUB_A, `update public.service_areas set status='published'
  where id='${AREA3}' returning id`);
check('publish without regional description rejected by DB', !r.ok && /description/.test(r.error || ''), r.error || '');

const passed = results.filter((x) => x.ok).length;
console.log(`\nTOTAL ${passed}/${results.length} passed`);
process.exit(passed === results.length ? 0 : 1);
