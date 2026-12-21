/**
 * Teste local da migration 20261213000001 (PGlite/WASM PostgreSQL).
 * Uso: copie 20261213000001_admin_tenant_management.sql para ./migration.sql
 * ao lado deste arquivo (ou rode da pasta proposals) e execute com
 * @electric-sql/pglite instalado. Esperado: todos PASS.
 */
import { PGlite } from '@electric-sql/pglite';
import { existsSync, readFileSync } from 'node:fs';

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
};
const db = new PGlite();
const exec = (sql) => db.exec(sql);
const one = async (sql) => (await db.query(sql)).rows;

// Stub espelhando o schema instalado (roles.scope, permissions, memberships).
await exec(`
create role anon nologin;
create role authenticated nologin;
create schema auth;
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('test.uid', true), '')::uuid $$;

create table public.tenants (id uuid primary key);
create table public.people (
  id uuid primary key, auth_user_id uuid unique,
  full_name text, email text, status text not null default 'active');
create table public.tenant_memberships (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null, person_id uuid not null,
  membership_role text not null default 'member'
    check (membership_role in ('owner','admin','manager','member','viewer')),
  status text not null default 'active',
  unique (tenant_id, person_id));
create table public.roles (id uuid primary key, name text not null, scope text not null);
create table public.permissions (id uuid primary key, code text unique);
create table public.role_permissions (
  role_id uuid, permission_id uuid, unique (role_id, permission_id));
-- Fiél ao remoto: UNIQUE(person, role, tenant), SEM assigned_by (a migration
-- restaura a coluna), COM assigned_at do contrato original.
create table public.role_assignments (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null, role_id uuid not null, tenant_id uuid,
  assigned_at timestamptz not null default now(),
  expires_at timestamptz,
  unique (person_id, role_id, tenant_id));

create or replace function public.is_tenant_member(p_tenant_id uuid)
returns boolean as $$
  SELECT EXISTS (SELECT 1 FROM public.people p
    JOIN public.tenant_memberships tm ON tm.person_id = p.id
    WHERE p.auth_user_id = auth.uid() AND tm.tenant_id = p_tenant_id AND tm.status='active');
$$ language sql security definer stable;

create or replace function public.is_admin_master()
returns boolean as $$
  SELECT EXISTS (SELECT 1 FROM public.people p
    JOIN public.role_assignments ra ON ra.person_id = p.id
    JOIN public.roles r ON r.id = ra.role_id
    WHERE p.auth_user_id = auth.uid() AND r.name='admin_master' AND r.scope='global'
      AND (ra.expires_at IS NULL OR ra.expires_at > now()));
$$ language sql security definer stable;

create or replace function public.can_manage_role_assignment(target_tenant_id uuid)
returns boolean as $$
  SELECT EXISTS (
    SELECT 1 FROM public.people p
    JOIN public.role_assignments ra ON ra.person_id = p.id
    JOIN public.roles r ON r.id = ra.role_id
    WHERE p.auth_user_id = auth.uid() AND r.name='admin_master' AND r.scope='global'
  ) OR EXISTS (
    SELECT 1 FROM public.people p
    JOIN public.role_assignments ra ON ra.person_id = p.id
    JOIN public.roles r ON r.id = ra.role_id
    WHERE p.auth_user_id = auth.uid() AND r.name='tenant_admin' AND r.scope='tenant'
      AND ra.tenant_id = target_tenant_id
  );
$$ language sql security definer stable;
grant execute on function public.is_admin_master() to authenticated;
grant execute on function public.can_manage_role_assignment(uuid) to authenticated;
`);

const TA = '11111111-1111-1111-1111-111111111111';
const TB = '22222222-2222-2222-2222-222222222222';
const P = {
  ROOT: 'aa000000-0000-0000-0000-000000000001',
  TA1: 'aa000000-0000-0000-0000-000000000002',
  TA2: 'aa000000-0000-0000-0000-000000000003',
  COMMON: 'aa000000-0000-0000-0000-000000000004',
  TARGET: 'aa000000-0000-0000-0000-000000000005',
  OUTSIDER: 'aa000000-0000-0000-0000-000000000006',
};
const AUTH = {
  ROOT: 'bb000000-0000-0000-0000-000000000001',
  TA1: 'bb000000-0000-0000-0000-000000000002',
  TA2: 'bb000000-0000-0000-0000-000000000003',
  COMMON: 'bb000000-0000-0000-0000-000000000004',
  TARGET: 'bb000000-0000-0000-0000-000000000005',
  OUTSIDER: 'bb000000-0000-0000-0000-000000000006',
};
const NEWBIE = 'aa000000-0000-0000-0000-000000000007';
const R = {
  MASTER: 'cc000000-0000-0000-0000-000000000001',
  TADMIN: 'cc000000-0000-0000-0000-000000000002',
  RECRUITER: 'cc000000-0000-0000-0000-000000000003',
  SUPER: 'cc000000-0000-0000-0000-000000000004',
};
await exec(`
insert into public.tenants values ('${TA}'),('${TB}');
insert into public.people (id, auth_user_id, full_name, email) values
  ('${P.ROOT}','${AUTH.ROOT}','Root Global','root@example.invalid'),
  ('${P.TA1}','${AUTH.TA1}','Admin Um','ta1@example.invalid'),
  ('${P.TA2}','${AUTH.TA2}','Admin Dois','ta2@example.invalid'),
  ('${P.COMMON}','${AUTH.COMMON}','Recrutador Comum','common@example.invalid'),
  ('${P.TARGET}','${AUTH.TARGET}','Alvo Teste','target@example.invalid'),
  ('${P.OUTSIDER}','${AUTH.OUTSIDER}','Fora Tenant','outsider@example.invalid'),
  ('${NEWBIE}',NULL,'Convidado Novo','new@example.invalid');
insert into public.tenant_memberships (tenant_id, person_id, status) values
  ('${TA}','${P.TA1}','active'),('${TA}','${P.TA2}','active'),
  ('${TA}','${P.COMMON}','active'),('${TA}','${P.TARGET}','active'),
  ('${TB}','${P.OUTSIDER}','active');
insert into public.roles values
  ('${R.MASTER}','admin_master','global'),('${R.TADMIN}','tenant_admin','tenant'),
  ('${R.RECRUITER}','recruiter','tenant'),('${R.SUPER}','super_role','tenant');
insert into public.permissions values
  ('dd000000-0000-0000-0000-000000000001','jobs.read'),
  ('dd000000-0000-0000-0000-000000000002','jobs.create'),
  ('dd000000-0000-0000-0000-000000000003','admin.secret'),
  ('dd000000-0000-0000-0000-000000000004','platform.only');
-- Proporções do remoto: MASTER(global) NÃO contém o conjunto do TADMIN —
-- RECRUITER={read}; TADMIN={read,create,secret}; SUPER={read,platform.only};
-- MASTER={read}. Prova que ROOT concede TADMIN pela governança global, não
-- por contenção de vínculos; e que TA1 não concede SUPER (platform.only fora).
insert into public.role_permissions values
  ('${R.RECRUITER}','dd000000-0000-0000-0000-000000000001'),
  ('${R.TADMIN}','dd000000-0000-0000-0000-000000000001'),
  ('${R.TADMIN}','dd000000-0000-0000-0000-000000000002'),
  ('${R.TADMIN}','dd000000-0000-0000-0000-000000000003'),
  ('${R.SUPER}','dd000000-0000-0000-0000-000000000001'),
  ('${R.SUPER}','dd000000-0000-0000-0000-000000000004'),
  ('${R.MASTER}','dd000000-0000-0000-0000-000000000001');
insert into public.role_assignments (id, person_id, role_id, tenant_id) values
  ('ee000000-0000-0000-0000-000000000001','${P.ROOT}','${R.MASTER}',NULL),
  ('ee000000-0000-0000-0000-000000000002','${P.TA1}','${R.TADMIN}','${TA}'),
  ('ee000000-0000-0000-0000-000000000003','${P.TA2}','${R.TADMIN}','${TA}'),
  ('ee000000-0000-0000-0000-000000000004','${P.COMMON}','${R.RECRUITER}','${TA}'),
  ('ee000000-0000-0000-0000-000000000005','${P.OUTSIDER}','${R.TADMIN}','${TB}');
`);

const migration = readFileSync(
  existsSync('migration.sql') ? 'migration.sql' : new URL('./20261213000001_admin_tenant_management.sql', import.meta.url),
  'utf8',
);
let migOk = true;
try { await exec(migration); } catch (e) { migOk = false; console.log('migration error:', e.message); }
check('migration applies on scope-based schema', migOk);
if (!migOk) process.exit(1);

const asUser = async (uid, sql) => {
  await exec(`set role authenticated; select set_config('test.uid','${uid}', false);`);
  try { const r = await one(sql); await exec('reset role;'); return { ok: true, rows: r }; }
  catch (e) { await exec('reset role;').catch(() => {}); return { ok: false, error: e.message }; }
};
const listIds = (rows) => rows.map((x) => x.person_id);

// 1. ROOT lists: TA1, TA2 (tenant_admin) + ROOT (global); COMMON/TARGET fora.
let r = await asUser(AUTH.ROOT, `select * from public.list_tenant_administrators('${TA}')`);
check('ROOT list: effective admins only (2 tenant_admin + 1 global) with true assignment_id',
  r.ok && listIds(r.rows).sort().join() === [P.TA1, P.TA2, P.ROOT].sort().join()
  && r.rows.find((x) => x.person_id === P.TA1)?.assignment_id === 'ee000000-0000-0000-0000-000000000002'
  && r.rows.find((x) => x.person_id === P.ROOT)?.assignment_id === 'ee000000-0000-0000-0000-000000000001',
  r.error || JSON.stringify(r.rows || []));

// 2. TA1 lists own tenant ok.
r = await asUser(AUTH.TA1, `select * from public.list_tenant_administrators('${TA}')`);
check('tenant_admin lists own tenant', r.ok && r.rows.length === 3, r.error || '');

// 3. TA1 lists other tenant denied.
r = await asUser(AUTH.TA1, `select * from list_tenant_administrators('${TB}')`);
check('tenant_admin of A denied listing tenant B', !r.ok && /42501|sem permissão/.test(r.error || ''), r.error || '');

// 4. COMMON (member, recruiter) denied.
r = await asUser(AUTH.COMMON, `select * from list_tenant_administrators('${TA}')`);
check('common member denied listing admins', !r.ok);

// 5. TA1 assigns recruiter to TARGET (subset ok); migration restores assigned_by.
r = await asUser(AUTH.TA1, `select assign_tenant_role('${TA}','${P.TARGET}','${R.RECRUITER}') as aid`);
const targetRecruiterAid = r.rows?.[0]?.aid;
const targetAssignment = await one(`select expires_at, assigned_by from public.role_assignments where id='${targetRecruiterAid}'`);
check('assign recruiter ok + assigned_by restored/stamped by migration', r.ok && targetAssignment.length === 1 && targetAssignment[0]?.expires_at === null && targetAssignment[0]?.assigned_by === P.TA1, r.error || '');

// 6. Escalation: super_role has admin.secret outside TA1 set -> denied.
r = await asUser(AUTH.TA1, `select assign_tenant_role('${TA}','${P.TARGET}','${R.SUPER}')`);
check('tenant_admin cannot grant role exceeding own permissions', !r.ok && /excede|42501/.test(r.error || ''), r.error || '');

// 7. Global role by tenant_admin denied.
r = await asUser(AUTH.TA1, `select assign_tenant_role('${TA}','${P.TARGET}','${R.MASTER}')`);
check('tenant_admin cannot grant global admin_master', !r.ok && /global/.test(r.error || ''), r.error || '');

// 8. Self-assign denied.
r = await asUser(AUTH.TA1, `select assign_tenant_role('${TA}','${P.TA1}','${R.RECRUITER}')`);
check('self-assignment denied (autopromoção)', !r.ok && /autopromoção|si mesmo/.test(r.error || ''), r.error || '');

// 9. Cross-tenant assign denied (TA1 target TB).
r = await asUser(AUTH.TA1, `select assign_tenant_role('${TB}','${P.OUTSIDER}','${R.RECRUITER}')`);
check('cross-tenant assignment denied', !r.ok);

// 10. ROOT grants global admin_master to TARGET then revokes it (soft).
r = await asUser(AUTH.ROOT, `select assign_tenant_role('${TA}','${P.TARGET}','${R.MASTER}') as aid`);
const globalAid = r.rows?.[0]?.aid;
let r2 = globalAid ? await asUser(AUTH.ROOT, `select revoke_tenant_role('${globalAid}')`) : { ok: false };
const grav = await one(`select expires_at from public.role_assignments where id='${globalAid}'`);
check('ROOT grants+revokes global role (soft revoke sets expires_at)', r.ok && r2.ok && !!grav[0]?.expires_at, r.error || r2.error || '');

// 10b. Reassignment reactivates the unique row instead of inserting a duplicate.
r = await asUser(AUTH.ROOT, `select assign_tenant_role('${TA}','${P.TARGET}','${R.MASTER}') as aid`);
const reactivated = await one(`select count(*)::int c, max(expires_at) expires_at from public.role_assignments where person_id='${P.TARGET}' and role_id='${R.MASTER}' and tenant_id is null`);
check('reassign after soft revoke reactivates unique assignment', r.ok && r.rows?.[0]?.aid === globalAid && reactivated[0]?.c === 1 && reactivated[0]?.expires_at === null, r.error || '');

// 11. Invite NEWBIE (sem auth) as recruiter: membership invited + assignment.
r = await asUser(AUTH.TA1, `select * from public.invite_tenant_member('${TA}','${NEWBIE}','${R.RECRUITER}')`);
check('invite creates invited membership + assignment',
  r.ok && r.rows[0]?.membership_status === 'invited' && !!r.rows[0]?.assignment_id, r.error || JSON.stringify(r.rows || []));

// 12. Invite by COMMON denied.
const NEWBIE2 = 'aa000000-0000-0000-0000-000000000008';
await exec(`insert into public.people values ('${NEWBIE2}',NULL,'Outro Novo','n2@example.invalid','active')`);
r = await asUser(AUTH.COMMON, `select * from invite_tenant_member('${TA}','${NEWBIE2}','${R.RECRUITER}')`);
check('common member denied inviting', !r.ok);

// 13. TA1 revokes COMMON recruiter assignment (soft).
r = await asUser(AUTH.TA1, `select revoke_tenant_role('ee000000-0000-0000-0000-000000000004')`);
const crev = await one(`select expires_at from public.role_assignments where id='ee000000-0000-0000-0000-000000000004'`);
check('revoke is soft (expires_at set, row preserved)', r.ok && !!crev[0]?.expires_at, r.error || '');

// 14. Self-revoke denied.
r = await asUser(AUTH.TA1, `select revoke_tenant_role('ee000000-0000-0000-0000-000000000002')`);
check('self-revoke denied', !r.ok && /própria/.test(r.error || ''), r.error || '');

// 15. Last-admin guard: TA1 revokes TA2 ok; ROOT cannot revoke the last (TA1).
r = await asUser(AUTH.TA1, `select revoke_tenant_role('ee000000-0000-0000-0000-000000000003')`);
const r15ok = r.ok;
r = await asUser(AUTH.ROOT, `select revoke_tenant_role('ee000000-0000-0000-0000-000000000002')`);
check('cross-admin revoke ok, but last tenant_admin protected', r15ok && !r.ok && /último tenant_admin/.test(r.error || ''), r.error || '');

// 16. Profile: TA1 updates TA2 name (exclusivo do tenant, sem papel global);
// COMMON denied; empty denied. (TARGET recebeu admin_master global ativo no
// cenário 10/concorrente — renomeá-lo por TA1 é negado pela guarda 16d.)
r = await asUser(AUTH.TA1, `select update_tenant_member_profile('${TA}','${P.TA2}','Admin Dois Renomeado')`);
const nm = await one(`select full_name from public.people where id='${P.TA2}'`);
const r16a = r.ok && nm[0]?.full_name === 'Admin Dois Renomeado';
r = await asUser(AUTH.COMMON, `select update_tenant_member_profile('${TA}','${P.TA2}','X')`);
const r16b = !r.ok;
r = await asUser(AUTH.TA1, `select update_tenant_member_profile('${TA}','${P.TA2}','  ')`);
check('profile update: manager ok, common denied, empty denied', r16a && r16b && !r.ok, r.error || '');

// 16b. Identidade global compartilhada: tenant_admin NÃO renomeia multi-tenant; ROOT sim.
const MULTI = 'aa000000-0000-0000-0000-000000000009';
const GLOB = 'aa000000-0000-0000-0000-000000000010';
await exec(`
insert into public.people (id, auth_user_id, full_name, email) values
  ('${MULTI}','bb000000-0000-0000-0000-000000000009','Multi Tenant','multi@example.invalid'),
  ('${GLOB}','bb000000-0000-0000-0000-000000000010','Global User','glob@example.invalid');
insert into public.tenant_memberships (tenant_id, person_id, status) values
  ('${TA}','${MULTI}','active'),('${TB}','${MULTI}','active'),('${TA}','${GLOB}','active');
insert into public.role_assignments (person_id, role_id, tenant_id)
  values ('${GLOB}','${R.MASTER}',NULL);`);
r = await asUser(AUTH.TA1, `select update_tenant_member_profile('${TA}','${MULTI}','Invadido')`);
const nmMultiDenied = await one(`select full_name from public.people where id='${MULTI}'`);
const multiDenied = !r.ok && /compartilhado/.test(r.error || '') && nmMultiDenied[0]?.full_name === 'Multi Tenant';
r = await asUser(AUTH.ROOT, `select update_tenant_member_profile('${TA}','${MULTI}','Multi Renomeado')`);
check('multi-tenant identity: tenant_admin denied (preserved), admin_master ok',
  multiDenied && r.ok, r.error || '');

// 16c. Membro exclusivo do tenant (sem papel global): tenant_admin renomeia.
r = await asUser(AUTH.TA1, `select update_tenant_member_profile('${TA}','${P.COMMON}','Comum Renomeado')`);
const nmCommon = await one(`select full_name from public.people where id='${P.COMMON}'`);
check('single-tenant member rename by tenant_admin ok',
  r.ok && nmCommon[0]?.full_name === 'Comum Renomeado', r.error || '');

// 16d. Pessoa com papel global vigente: tenant_admin NÃO renomeia.
r = await asUser(AUTH.TA1, `select update_tenant_member_profile('${TA}','${GLOB}','Invadido')`);
const nmGlob = await one(`select full_name from public.people where id='${GLOB}'`);
check('global-role person rename by tenant_admin denied (preserved)',
  !r.ok && /papel global/.test(r.error || '') && nmGlob[0]?.full_name === 'Global User', r.error || '');

// 16e. Histórico por RPC: gestor do tenant lê a trilha do próprio tenant; ROOT lê global.
r = await asUser(AUTH.TA1, `select * from list_role_assignment_history('${targetRecruiterAid}')`);
const hOwnOk = r.ok && r.rows.length === 1 && r.rows[0]?.action === 'assigned' && r.rows[0]?.actor_person_id === P.TA1;
r = await asUser(AUTH.ROOT, `select * from list_role_assignment_history('${globalAid}')`);
check('history RPC positives: own-tenant manager + ROOT on global trail',
  hOwnOk && r.ok && r.rows.length >= 2, r.error || '');

// 16f. Histórico por RPC negativos: comum, cross-tenant e global sem admin_master.
const hN1 = await asUser(AUTH.COMMON, `select * from list_role_assignment_history('${targetRecruiterAid}')`);
const hN2 = await asUser(AUTH.TA1, `select * from list_role_assignment_history('ee000000-0000-0000-0000-000000000005')`);
const hN3 = await asUser(AUTH.TA1, `select * from list_role_assignment_history('${globalAid}')`);
check('history RPC negatives: common/cross-tenant/global denied',
  !hN1.ok && !hN2.ok && !hN3.ok && /global/.test(hN3.error || ''), hN3.error || '');

// 17. Expired assignment excluded from listing.
await exec(`update public.role_assignments set expires_at = now() - interval '1 day'
  where id='ee000000-0000-0000-0000-000000000002'`);
r = await asUser(AUTH.ROOT, `select * from list_tenant_administrators('${TA}')`);
check('expired tenant_admin excluded from effective admins',
  r.ok && !listIds(r.rows).includes(P.TA1) && listIds(r.rows).includes(P.ROOT), r.error || '');

// 18. Invite não reativa membership suspensa/inativa (sem assignment criado).
await exec(`insert into public.tenant_memberships (tenant_id, person_id, status)
  values ('${TA}','${NEWBIE2}','suspended')`);
r = await asUser(AUTH.ROOT, `select * from invite_tenant_member('${TA}','${NEWBIE2}','${R.RECRUITER}')`);
const noAssign = await one(`select count(*)::int c from public.role_assignments where person_id='${NEWBIE2}'`);
check('invite of suspended membership denied, no role assigned',
  !r.ok && /não está ativa/.test(r.error || '') && noAssign[0]?.c === 0, r.error || '');

// 19. Reatribuir após revogar REATIVA a mesma linha (UNIQUE) + auditoria com atores.
// COMMON recruiter (ee...004) foi revogado por TA1 no cenário 13.
r = await asUser(AUTH.ROOT, `select assign_tenant_role('${TA}','${P.COMMON}','${R.RECRUITER}') as aid`);
const reaid = r.rows?.[0]?.aid;
const reRow = await one(`select expires_at, assigned_by from public.role_assignments where id='${reaid}'`);
const hist = await one(`select action, actor_person_id from public.role_assignment_history where assignment_id='${reaid}'`);
const hRevoked = hist.find((x) => x.action === 'revoked');
const hReactivated = hist.find((x) => x.action === 'reactivated');
check('revoked role reassign reactivates same row + audit actors preserved',
  r.ok && reaid === 'ee000000-0000-0000-0000-000000000004'
  && reRow[0]?.expires_at === null && reRow[0]?.assigned_by === P.ROOT
  && hRevoked?.actor_person_id === P.TA1 && hReactivated?.actor_person_id === P.ROOT,
  r.error || JSON.stringify(hist));

// 20. Atribuição vigente duplicada continua negada (não vira update silencioso).
r = await asUser(AUTH.ROOT, `select assign_tenant_role('${TA}','${P.COMMON}','${R.RECRUITER}')`);
check('duplicate active assignment denied (unique)', !r.ok && /vigente já existe/.test(r.error || ''), r.error || '');

// 21. Papel global reatribuído após nova revogação: reativa a mesma linha
// (tenant_id NULL — prova o caminho IS NOT DISTINCT FROM).
await asUser(AUTH.ROOT, `select revoke_tenant_role('${globalAid}')`);
r = await asUser(AUTH.ROOT, `select assign_tenant_role('${TA}','${P.TARGET}','${R.MASTER}') as aid`);
const gaid = r.rows?.[0]?.aid || '00000000-0000-0000-0000-000000000000';
const gRow = await one(`select expires_at, assigned_by from public.role_assignments where id='${gaid}'`);
check('global role revoke->regrant reactivates same row',
  r.ok && r.rows[0]?.aid === globalAid && gRow[0]?.expires_at === null && gRow[0]?.assigned_by === P.ROOT,
  r.error || '');

// 22. Primeira atribuição do cenário 5 registrou auditoria com o ator TA1.
const h5 = await one(`select action, actor_person_id from public.role_assignment_history where assignment_id='${targetRecruiterAid}'`);
check('first assignment audit row: action=assigned actor=tenant_admin',
  h5.length === 1 && h5[0]?.action === 'assigned' && h5[0]?.actor_person_id === P.TA1, JSON.stringify(h5));

// 23. ROOT concede tenant_admin mesmo com perms fora do conjunto MASTER
// (governança global dispensa contenção; remoto: 113 x 185 vínculos).
r = await asUser(AUTH.ROOT, `select assign_tenant_role('${TA}','${P.TARGET}','${R.TADMIN}') as aid`);
const taid = r.rows?.[0]?.aid;
const taRow = taid ? await one(`select assigned_by from public.role_assignments where id='${taid}'`) : [];
const h23 = taid ? await one(`select action, actor_person_id from public.role_assignment_history where assignment_id='${taid}'`) : [];
check('ROOT grants tenant_admin beyond own linked permissions (governance bypass)',
  r.ok && taRow[0]?.assigned_by === P.ROOT && h23[0]?.action === 'assigned' && h23[0]?.actor_person_id === P.ROOT,
  r.error || '');

// 24. Pessoa inativa nunca é alvo de atribuição, convite ou renomeação.
const INACTIVE = 'aa000000-0000-0000-0000-000000000011';
await exec(`insert into public.people (id, auth_user_id, full_name, email, status)
  values ('${INACTIVE}',NULL,'Inativo Teste','inactive@example.invalid','inactive');
insert into public.tenant_memberships (tenant_id, person_id, status) values ('${TA}','${INACTIVE}','active')`);
const i1 = await asUser(AUTH.ROOT, `select assign_tenant_role('${TA}','${INACTIVE}','${R.RECRUITER}')`);
const i2 = await asUser(AUTH.ROOT, `select * from invite_tenant_member('${TA}','${INACTIVE}','${R.RECRUITER}')`);
const i3 = await asUser(AUTH.ROOT, `select update_tenant_member_profile('${TA}','${INACTIVE}','Nome Novo')`);
check('inactive person denied on assign/invite/rename',
  !i1.ok && /não está ativa/.test(i1.error || '') && !i2.ok && /não está ativa/.test(i2.error || '')
  && !i3.ok && /não está ativa/.test(i3.error || ''), i1.error || i2.error || i3.error || '');

const passed = results.filter((x) => x.ok).length;
console.log(`\nTOTAL ${passed}/${results.length} passed`);
process.exit(passed === results.length ? 0 : 1);
