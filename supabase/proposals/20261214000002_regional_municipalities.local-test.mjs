/**
 * Teste local do catálogo regional (20261214000002) + seed
 * (20261214000003) em PGlite/WASM PostgreSQL, sobre o Lote A real
 * (20261212000002_service_areas.sql), sem tocá-lo.
 * Uso: node supabase/proposals/20261214000002_regional_municipalities.local-test.mjs
 * Cobre: guarda de dependência, 20 municípios únicos/SP, sede Poá única,
 * seed duplicado sem duplicar nem sobrescrever edição, leitura anon pela
 * view pública, isolamento por tenant na tabela, guarda anti-vínculo
 * cruzado/divergente, cobertura publicada resolvida ao catálogo e NENHUM
 * vínculo serviço×município criado pelo seed.
 */
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  console.log(
    `${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`,
  );
};
const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');

const db = new PGlite();
const exec = (sql) => db.exec(sql);
const one = async (sql) => (await db.query(sql)).rows;

// ---- Stub harness fiel aos contratos canônicos (tenants com slug; services com name) ----
await exec(`
create role anon nologin;
create role authenticated nologin;
create schema auth;
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('test.uid', true), '')::uuid $$;

create table public.tenants (id uuid primary key default gen_random_uuid(), slug text unique);
create table public.people (id uuid primary key default gen_random_uuid(), auth_user_id uuid unique);
create table public.tenant_memberships (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id),
  person_id uuid not null references public.people(id),
  status text not null default 'active');
create table public.roles (id uuid primary key default gen_random_uuid(), name text not null);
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
  slug text, name text, status text);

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

// ---- Massa: tenant público js-empregos (A) + outro tenant (B), pessoas, RBAC, serviços ----
const TA = '11111111-1111-1111-1111-111111111111';
const TB = '22222222-2222-2222-2222-222222222222';
await exec(`
insert into public.tenants values ('${TA}','js-empregos'), ('${TB}','outro-tenant');
insert into public.people values
  ('a1111111-1111-1111-1111-111111111111','a0000000-0000-0000-0000-000000000001'),
  ('a3333333-3333-3333-3333-333333333333','a0000000-0000-0000-0000-000000000003'),
  ('b1111111-1111-1111-1111-111111111111','b0000000-0000-0000-0000-000000000001');
insert into public.tenant_memberships (tenant_id, person_id) values
  ('${TA}','a1111111-1111-1111-1111-111111111111'),
  ('${TA}','a3333333-3333-3333-3333-333333333333'),
  ('${TB}','b1111111-1111-1111-1111-111111111111');
insert into public.roles values
  ('c1111111-1111-1111-1111-111111111111','tenant_admin'),
  ('c2222222-2222-2222-2222-222222222222','regional_publisher');
insert into public.role_assignments (person_id, role_id, tenant_id) values
  ('a1111111-1111-1111-1111-111111111111','c1111111-1111-1111-1111-111111111111','${TA}'),
  ('b1111111-1111-1111-1111-111111111111',(select id from public.roles where name='tenant_admin'),'${TB}'),
  ('a3333333-3333-3333-3333-333333333333','c2222222-2222-2222-2222-222222222222','${TA}');
insert into public.services values
  ('e1111111-1111-1111-1111-111111111111','${TA}','terceirizacao','Terceirização','published'),
  ('e2222222-2222-2222-2222-222222222222','${TB}','facilities','Facilities','published');
grant select on public.services, public.people, public.tenant_memberships,
  public.role_assignments, public.role_permissions, public.permissions, public.roles
  to authenticated;
grant select on public.services to anon;
`);

// ---- Guarda de dependência: catálogo sem o Lote A deve abortar (DB fresco) ----
{
  const fresh = new PGlite();
  await fresh.exec(`
    create table public.tenants (id uuid primary key, slug text);
    create table public.people (id uuid primary key);
    create or replace function public.update_updated_at()
    returns trigger as $$ begin new.updated_at = now(); return new; end;
    $$ language plpgsql;
  `);
  let err = '';
  try {
    await fresh.exec(read('./20261214000002_regional_municipalities.sql'));
  } catch (e) {
    err = e.message;
  }
  check(
    'catálogo sem Lote A aborta com guarda de dependência',
    /dependência ausente/.test(err),
    err.slice(0, 120),
  );
  await fresh.close();
}

// ---- Aplica Lote A real (pré-requisito) + catálogo 0002 ----
let ok = true;
try {
  await exec(read('./20261212000002_service_areas.sql'));
} catch (e) {
  ok = false;
  console.log('lotA error:', e.message);
}
check('Lote A aplica (pré-requisito intacto)', ok);
if (!ok) {
  process.exit(1);
}

await exec(`insert into public.role_permissions (role_id, permission_id)
  select 'c2222222-2222-2222-2222-222222222222', id from public.permissions
  where code = 'service_areas.publish'`);

ok = true;
try {
  await exec(read('./20261214000002_regional_municipalities.sql'));
} catch (e) {
  ok = false;
  console.log('catalog error:', e.message);
}
check('catálogo 20261214000002 aplica após o Lote A', ok);
if (!ok) {
  process.exit(1);
}

// ---- Seed: 1ª execução ----
const seedSql = read('./20261214000003_regional_municipalities_seed.sql');
ok = true;
try {
  await exec(seedSql);
} catch (e) {
  ok = false;
  console.log('seed error:', e.message);
}
check('seed aplica na 1ª execução', ok);

let rows = await one(`select count(*)::int total,
  count(distinct lower(btrim(city)))::int cities,
  count(distinct slug)::int slugs,
  count(*) filter (where uf='SP')::int sp,
  count(*) filter (where status='published')::int published,
  count(*) filter (where is_headquarters)::int hq,
  count(distinct tenant_id)::int tenants
  from public.regional_municipalities`);
check(
  'seed cria exatamente 20 municípios únicos SP publicados (1 tenant)',
  rows[0].total === 20 &&
    rows[0].cities === 20 &&
    rows[0].slugs === 20 &&
    rows[0].sp === 20 &&
    rows[0].published === 20 &&
    rows[0].tenants === 1,
  JSON.stringify(rows[0]),
);

rows = await one(
  `select city, slug from public.regional_municipalities where is_headquarters`,
);
check(
  'Poá é a única sede (is_headquarters)',
  rows.length === 1 && rows[0].city === 'Poá' && rows[0].slug === 'poa',
  JSON.stringify(rows),
);
const POA_ID = (
  await one(`select id from public.regional_municipalities where slug='poa'`)
)[0].id;
const SUZANO_ID = (
  await one(`select id from public.regional_municipalities where slug='suzano'`)
)[0].id;

// Seed NÃO cria vínculos fictícios
rows = await one(`select count(*)::int areas from public.service_areas`);
const areasAfterSeed = rows[0].areas;
rows = await one(
  `select count(*)::int c from public.public_regional_coverage_v1`,
);
check(
  'seed não cria vínculo serviço×município (service_areas e coverage vazios)',
  areasAfterSeed === 0 && rows[0].c === 0,
  `areas=${areasAfterSeed} coverage=${rows[0].c}`,
);

// ---- Seed: 2ª execução (idempotência) + preservação editorial ----
await exec(seedSql);
rows = await one(`select count(*)::int c from public.regional_municipalities`);
const afterSecond = rows[0].c;
await exec(
  `update public.regional_municipalities set status='archived' where id='${SUZANO_ID}'`,
);
await exec(seedSql);
rows = await one(
  `select status from public.regional_municipalities where id='${SUZANO_ID}'`,
);
check(
  'seed duplicado: sem duplicar e sem sobrescrever edição (arquivado preservado)',
  afterSecond === 20 && rows[0].status === 'archived',
  `afterSecond=${afterSecond} status=${rows[0].status}`,
);
await exec(
  `update public.regional_municipalities set status='published', published_at=now() where id='${SUZANO_ID}'`,
);

// ---- Leitura pública (anon) pela view; tabela negada ao anon ----
const asUser = async (uid, sql) => {
  await exec(
    `set role authenticated; select set_config('test.uid','${uid}', false);`,
  );
  try {
    const r = await one(sql);
    await exec('reset role;');
    return { ok: true, rows: r };
  } catch (e) {
    await exec('reset role;').catch(() => {});
    return { ok: false, error: e.message };
  }
};
const ED_A = 'a0000000-0000-0000-0000-000000000001';
const PUB_A = 'a0000000-0000-0000-0000-000000000003';
const ED_B = 'b0000000-0000-0000-0000-000000000001';
const SVCA = 'e1111111-1111-1111-1111-111111111111';

await exec("set role anon; select set_config('test.uid','',false);");
rows =
  await one(`select count(*)::int c, count(*) filter (where slug='poa' and is_headquarters)::int poa_hq
  from public.public_regional_municipalities_v1`);
let anonTableErr = '';
try {
  await one(`select count(*) from public.regional_municipalities`);
} catch (e) {
  anonTableErr = e.message;
}
await exec('reset role;');
check(
  'anon lê o catálogo pela view pública (20, Poá sede) e NÃO lê a tabela',
  rows[0].c === 20 &&
    rows[0].poa_hq === 1 &&
    /permission denied/.test(anonTableErr),
  `view=${rows[0].c} tableErr=${anonTableErr.slice(0, 80)}`,
);

// ---- Isolamento por tenant na tabela (authenticated + RLS) ----
let r = await asUser(
  ED_A,
  `select count(*)::int c from public.regional_municipalities`,
);
const memberACount = r.rows?.[0]?.c;
r = await asUser(
  ED_B,
  `select count(*)::int c from public.regional_municipalities`,
);
check(
  'membro A vê os 20 do próprio tenant; membro B não vê nada de A',
  memberACount === 20 && r.ok && r.rows[0].c === 0,
  `A=${memberACount} B=${r.rows?.[0]?.c}`,
);

// ---- Guarda anti-vínculo cruzado e divergente ----
await exec(`insert into public.regional_municipalities
  (tenant_id, city, uf, slug, status, published_at)
  values ('${TB}','Poá','SP','poa','published', now())`);
const B_POA_ID = (
  await one(
    `select id from public.regional_municipalities where tenant_id='${TB}' and slug='poa'`,
  )
)[0].id;

r = await asUser(
  ED_A,
  `insert into public.service_areas
  (tenant_id, service_id, city, uf, municipality_id, status)
  values ('${TA}','${SVCA}','Poá','SP','${B_POA_ID}','draft') returning id`,
);
check(
  'vínculo com município de outro tenant é rejeitado pela guarda',
  !r.ok && /outro tenant/.test(r.error || ''),
  (r.error || '').slice(0, 140),
);

r = await asUser(
  ED_A,
  `insert into public.service_areas
  (tenant_id, service_id, city, uf, municipality_id, status)
  values ('${TA}','${SVCA}','Suzano','SP','${POA_ID}','draft') returning id`,
);
check(
  'vínculo com city/UF divergente do catálogo é rejeitado',
  !r.ok && /divergem/.test(r.error || ''),
  (r.error || '').slice(0, 140),
);

// ---- Vínculo válido publicado aparece na coverage resolvido ao catálogo ----
const AREA_POA = 'f1111111-1111-1111-1111-111111111111';
r = await asUser(
  ED_A,
  `insert into public.service_areas
  (id, tenant_id, service_id, city, uf, municipality_id, status, description)
  values ('${AREA_POA}','${TA}','${SVCA}','Poá','SP','${POA_ID}','draft','Atendimento de terceirização em Poá/SP.') returning id`,
);
check(
  'editor A cria vínculo draft com municipality_id de Poá',
  r.ok,
  r.error || '',
);
r = await asUser(
  PUB_A,
  `update public.service_areas set status='published'
  where id='${AREA_POA}' returning status`,
);
check(
  'publisher publica o vínculo de Poá',
  r.ok && r.rows[0]?.status === 'published',
  r.error || '',
);

// Vínculo legado sem municipality_id (city/UF) também resolve pelo catálogo
const AREA_SUZ = 'f2222222-2222-2222-2222-222222222222';
r = await asUser(
  ED_A,
  `insert into public.service_areas
  (id, tenant_id, service_id, city, uf, status, description)
  values ('${AREA_SUZ}','${TA}','${SVCA}','Suzano','SP','draft','Atendimento de terceirização em Suzano/SP.') returning id`,
);
r = await asUser(
  PUB_A,
  `update public.service_areas set status='published'
  where id='${AREA_SUZ}' returning status`,
);
check(
  'publisher publica vínculo legado (sem FK) de Suzano',
  r.ok && r.rows[0]?.status === 'published',
  r.error || '',
);

await exec("set role anon; select set_config('test.uid','',false);");
rows = await one(`select municipality_id, slug, service_slug, is_headquarters
  from public.public_regional_coverage_v1 order by slug`);
await exec('reset role;');
const poaCov = rows.find((x) => x.slug === 'poa');
const suzCov = rows.find((x) => x.slug === 'suzano');
check(
  'coverage pública: Poá via FK e Suzano via resolução city/UF, só 2 vínculos reais',
  rows.length === 2 &&
    poaCov?.municipality_id === POA_ID &&
    poaCov?.is_headquarters === true &&
    poaCov?.service_slug === 'terceirizacao' &&
    suzCov?.municipality_id === SUZANO_ID,
  JSON.stringify(rows),
);

// ---- Reexecução final do seed não altera contagens nem a cobertura ----
await exec(seedSql);
rows = await one(
  `select count(*)::int c from public.regional_municipalities where tenant_id='${TA}'`,
);
const totalFinal = rows[0].c;
rows = await one(
  `select count(*)::int c from public.public_regional_coverage_v1`,
);
check(
  'seed reexecutado após vínculos: catálogo 20 e coverage inalterada (2)',
  totalFinal === 20 && rows[0].c === 2,
  `catalog=${totalFinal} coverage=${rows[0].c}`,
);

const passed = results.filter((x) => x.ok).length;
console.log(`\nTOTAL ${passed}/${results.length} passed`);
process.exit(passed === results.length ? 0 : 1);
