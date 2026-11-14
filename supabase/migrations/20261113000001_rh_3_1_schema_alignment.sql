-- =============================================================================
-- GATE-RH-3.1 — RH: Alinhamento de Schema e Admissão
-- =============================================================================
-- Entity: people, employees, employee_contracts, employee_documents,
--         employee_status_history, departments, positions, employee_positions
-- Schema: public
-- Order: RH-3.1
-- Dependencies: 20260816000100_core_people_tenants, 20260827000100_employees
-- =============================================================================
--
-- POR QUE ESTE ARQUIVO FOI CORRIGIDO
-- ----------------------------------
-- A versão anterior desta migration (mesmo nome, não commitada) assumia um schema
-- que NÃO é o do banco remoto e abortaria na execução. Auditoria somente-leitura
-- (2026-11-13) confirmou, com pg_constraint / information_schema:
--
--   * `update public.employees set person_id = id ...`  -> coluna person_id
--     NÃO existe (42703 undefined_column).
--   * `add constraint employees_id_fkey ...`           -> a FK JÁ existe
--     (42710 duplicate_object).
--   * `rename column registration to employee_code`    -> coluna registration
--     NÃO existe; employees já usa employee_code (42703).
--   * `create table if not exists employee_contracts/employee_status_history`
--     -> as tabelas já existem, então salary_currency, salary_frequency e
--        changed_by NUNCA seriam criados (falha silenciosa).
--   * `create trigger` sem guarda -> quebra em reexecução (42710).
--   * policies novas coexistiriam com as canônicas (canon_rbac_*, *_member_*,
--     parent_emp_*) — RLS permissiva soma (OR), ampliando acesso.
--
-- EVIDÊNCIAS DO ESTADO REMOTO (consultado antes de escrever este arquivo)
-- ------------------------------------------------------------------------
--   employees: id (PK), tenant_id, employee_code (NOT NULL), hire_date (NOT NULL),
--              termination_date, salary, status, created_at, updated_at.
--              Constraints: employees_pkey, employees_id_fkey (id -> people.id),
--              employees_tenant_id_fkey, employees_employee_code_key
--              UNIQUE (employee_code) GLOBAL.
--   people:    id, auth_user_id (nullable, UNIQUE), full_name (NOT NULL),
--              email (NOT NULL), phone, status, metadata (jsonb NOT NULL),
--              avatar_url, created_at, updated_at.
--              NÃO existe unique em email.
--   employee_contracts:  não possui salary_currency nem salary_frequency.
--   employee_documents:  file_url NOT NULL; não possui document_name,
--                        is_verified nem notes.
--   employee_status_history: não possui changed_by; não existe a FK
--                        employee_status_history_changed_by_fkey.
--   departments, positions, employee_positions, employee_contracts,
--   employee_documents, employee_status_history, employees, people:
--                        existem e já têm RLS habilitado (relforcerowsecurity=false).
--   Triggers: nenhum trigger de usuário nessas tabelas hoje.
--   Funções: update_updated_at(), set_updated_at(), user_has_permission(...),
--            is_tenant_member(uuid) já existem.
--
-- ESCOPO / NÃO-GERAIS
-- -------------------
--   * NÃO cria nem remove policies de RLS. A convergência das policies canônicas
--     com este modelo continua PENDENTE DE DECISÃO (ver seção 8).
--   * NÃO remove a UNIQUE global de employee_code. Decisão de negócio em aberto:
--     manter global (estado atual) ou migrar para (tenant_id, employee_code).
--   * NÃO contém BEGIN/ROLLBACK: o runner de migrations já abre transação única.
--
-- IDEMPOTÊNCIA
-- ------------
-- Todo comando é repetível: ADD COLUMN IF NOT EXISTS, guards em catálogo
-- (pg_constraint, pg_trigger, information_schema.columns) e backfills
-- condicionais (WHERE coluna IS NULL). Pode ser reexecutada sem efeito colateral.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. people — e-mail opcional no cadastro funcional
-- -----------------------------------------------------------------------------
-- Regra de negócio (decisão do proprietário): uma pessoa pode trabalhar na
-- empresa sem possuir conta de acesso. O e-mail só é obrigatório quando o RH
-- for habilitar o Portal do Funcionário (convite/autenticação).
--
-- Não existe unique em people.email. NÃO criamos: identificar pessoa por
-- coincidência de e-mail é inseguro (a RH-3.1 original também não criava).
-- O PostgreSQL permite múltiplos NULL, então a ausência de e-mail não colide.

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'people'
      and column_name = 'email'
      and is_nullable = 'NO'
  ) then
    alter table public.people alter column email drop not null;
  end if;
end
$$;


-- -----------------------------------------------------------------------------
-- 2. people — campos de cadastro que hoje vivem em `metadata`
-- -----------------------------------------------------------------------------
-- O banco real não possui cpf, birth_date, gender nem social_name. O código
-- grava esses valores em `metadata` (jsonb) desde 2026-11-13 para não bloquear a
-- admissão. Esta seção promove os campos a coluna própria, com backfill, sem
-- perder o que já está em metadata.

alter table public.people add column if not exists cpf text;
alter table public.people add column if not exists birth_date date;
alter table public.people add column if not exists gender text;
alter table public.people add column if not exists social_name text;

comment on column public.people.cpf is
  'CPF apenas dígitos. Espelho de metadata->>cpf até o código passar a escrever a coluna.';
comment on column public.people.gender is
  'Valores previstos: male, female, other, prefer_not_to_say. Espelho de metadata->>gender.';

-- Backfill de CPF: normaliza para dígitos e só preenche quando o valor é
-- inequivocamente único entre os registros (evita criar duplicidade que
-- impediria o índice único da seção 2.1).
--
-- Duas proteções contra abortar a transação do runner:
--   (a) `NOT EXISTS` contra `public.people.cpf` já persistido — o `count(*) over`
--       só deduplicava dentro do lote, não contra linhas já preenchidas;
--   (b) `ocorrencias = 1` — empates no lote ficam apenas em `metadata`.
-- Resíduos (CPF inválido, duplicado ou fora do padrão de 11 dígitos) são
-- listados na seção 9 para tratamento manual.
with candidatos as (
  select
    p.id,
    regexp_replace(p.metadata ->> 'cpf', '\D', '', 'g') as cpf_norm
  from public.people p
  where p.cpf is null
    and p.metadata ->> 'cpf' is not null
    and length(regexp_replace(p.metadata ->> 'cpf', '\D', '', 'g')) = 11
),
rankeados as (
  select
    c.id,
    c.cpf_norm,
    count(*) over (partition by c.cpf_norm) as ocorrencias
  from candidatos c
  where not exists (
    select 1 from public.people px where px.cpf = c.cpf_norm
  )
)
update public.people p
set cpf = r.cpf_norm
from rankeados r
where p.id = r.id
  and r.ocorrencias = 1;

-- Demais campos vindos de metadata.
-- `birth_date`: o REGEXP valida FORMATO, não calendário (2023-02-30 casa no padrão
-- e o cast abortaria a migration). Por isso o cast é tentado linha a linha, com
-- captura de exceção — data inválida fica sem backfill e aparece na seção 9.
do $$
declare
  registro record;
  valor date;
begin
  for registro in
    select id, metadata ->> 'birth_date' as bruto
    from public.people
    where birth_date is null
      and metadata ->> 'birth_date' is not null
  loop
    begin
      valor := registro.bruto::date;
    exception when others then
      continue;
    end;

    update public.people set birth_date = valor where id = registro.id;
  end loop;
end
$$;

update public.people
set social_name = nullif(metadata ->> 'social_name', '')
where social_name is null
  and metadata ->> 'social_name' is not null;

update public.people
set gender = nullif(metadata ->> 'gender', '')
where gender is null
  and metadata ->> 'gender' in ('male', 'female', 'other', 'prefer_not_to_say');

-- 2.1 Índice único parcial em CPF (permite múltiplos NULL; bloqueia CPF repetido).
create unique index if not exists people_cpf_unique
  on public.people (cpf)
  where cpf is not null;


-- -----------------------------------------------------------------------------
-- 3. employees — contrato já alinhado ao schema real
-- -----------------------------------------------------------------------------
-- Não há mudança de estrutura: employees.id já é FK para people.id e
-- employee_code já é a coluna canônica (NOT NULL, UNIQUE global).
-- Esta seção apenas documenta a decisão e evita regressões de script.

-- 3.1 FK employees.id -> people.id (guard: só cria se não existir).
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'employees_id_fkey'
      and conrelid = to_regclass('public.employees')
  ) then
    alter table public.employees
      add constraint employees_id_fkey
      foreign key (id) references public.people (id) on delete cascade;
  end if;
end
$$;

-- 3.2 Índice de suporte à busca por tenant + matrícula (a unicidade é global;
--     este índice apenas acelera filtros por tenant na listagem de RH).
create index if not exists idx_employees_tenant_code
  on public.employees (tenant_id, employee_code);

-- 3.3 Decisão de negócio em aberto (NÃO aplicada aqui):
--     manter `employees_employee_code_key` UNIQUE (employee_code) global, ou
--     migrar para UNIQUE (tenant_id, employee_code). Migrar exige checagem de
--     duplicatas atuais e autorização explícita, por ser destrutivo/parcialmente
--     destrutivo para o contrato atual.


-- -----------------------------------------------------------------------------
-- 4. employee_contracts — moeda e periodicidade salarial
-- -----------------------------------------------------------------------------
-- Colunas ausentes no remoto (o CREATE TABLE IF NOT EXISTS da versão anterior
-- nunca as criava porque a tabela já existe).
alter table public.employee_contracts add column if not exists salary_currency text;
alter table public.employee_contracts add column if not exists salary_frequency text;

update public.employee_contracts
set salary_currency = 'BRL'
where salary_currency is null;

update public.employee_contracts
set salary_frequency = 'monthly'
where salary_frequency is null;

-- Defaults garantem que novos inserts fiquem coerentes mesmo sem o campo.
alter table public.employee_contracts alter column salary_currency set default 'BRL';
alter table public.employee_contracts alter column salary_frequency set default 'monthly';

-- CHECK de periodicidade: só cria se não existir (evita 42710 em reexecução).
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'employee_contracts_salary_frequency_check'
      and conrelid = to_regclass('public.employee_contracts')
  ) then
    alter table public.employee_contracts
      add constraint employee_contracts_salary_frequency_check
      check (salary_frequency is null or salary_frequency in ('monthly', 'biweekly', 'weekly', 'hourly', 'project'));
  end if;
end
$$;


-- -----------------------------------------------------------------------------
-- 5. employee_documents — nome legível, verificação e observações
-- -----------------------------------------------------------------------------
-- Colunas ausentes no remoto. O código passou a derivar o nome do arquivo a
-- partir de file_url; com a coluna criada, a leitura passa a poder exibi-lo.
alter table public.employee_documents add column if not exists document_name text;
alter table public.employee_documents add column if not exists is_verified boolean;
alter table public.employee_documents add column if not exists notes text;

update public.employee_documents
set document_name = nullif(regexp_replace(file_url, '.+/', ''), '')
where document_name is null;

update public.employee_documents
set is_verified = false
where is_verified is null;

alter table public.employee_documents alter column is_verified set default false;
alter table public.employee_documents alter column is_verified set not null;

create index if not exists idx_employee_documents_employee
  on public.employee_documents (employee_id);
create index if not exists idx_employee_documents_type
  on public.employee_documents (document_type);


-- -----------------------------------------------------------------------------
-- 6. employee_status_history — autoria da transição
-- -----------------------------------------------------------------------------
-- A coluna changed_by e a FK correspondente não existem no remoto; o código
-- passou a registrar a autoria em `notes`. Com a coluna criada, a FK passa a
-- valer e o histórico pode voltar a ser lido com o embed `changed_by_person`.
alter table public.employee_status_history add column if not exists changed_by uuid;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'employee_status_history_changed_by_fkey'
      and conrelid = to_regclass('public.employee_status_history')
  ) then
    alter table public.employee_status_history
      add constraint employee_status_history_changed_by_fkey
      foreign key (changed_by) references public.people (id) on delete set null;
  end if;
end
$$;

create index if not exists idx_employee_status_history_employee
  on public.employee_status_history (employee_id);
create index if not exists idx_employee_status_history_date
  on public.employee_status_history (start_date);


-- -----------------------------------------------------------------------------
-- 7. departments / positions / employee_positions — updated_at
-- -----------------------------------------------------------------------------
-- Garantia de coluna e trigger sem quebrar reexecução. O PostgreSQL não suporta
-- CREATE TRIGGER IF NOT EXISTS, por isso o guard por catálogo.
alter table public.departments add column if not exists updated_at timestamptz not null default now();
alter table public.positions add column if not exists updated_at timestamptz not null default now();
alter table public.employee_positions add column if not exists updated_at timestamptz not null default now();

do $$
declare
  alvo text;
  nome_trigger text;
begin
  foreach alvo in array array['departments', 'positions', 'employee_positions'] loop
    nome_trigger := 'update_' || alvo || '_updated_at';
    if not exists (
      select 1
      from pg_trigger
      where tgname = nome_trigger
        and tgrelid = to_regclass(format('public.%I', alvo))
        and not tgisinternal
    ) then
      execute format('create trigger %I before update on public.%I for each row execute function public.update_updated_at()', nome_trigger, alvo);
    end if;
  end loop;
end
$$;

-- Triggers de updated_at também para contratos e histórico de status.
do $$
declare
  alvo text;
  nome_trigger text;
begin
  foreach alvo in array array['employee_contracts', 'employee_status_history'] loop
    nome_trigger := 'update_' || alvo || '_updated_at';
    if not exists (
      select 1
      from pg_trigger
      where tgname = nome_trigger
        and tgrelid = to_regclass(format('public.%I', alvo))
        and not tgisinternal
    ) then
      execute format('create trigger %I before update on public.%I for each row execute function public.update_updated_at()', nome_trigger, alvo);
    end if;
  end loop;
end
$$;


-- -----------------------------------------------------------------------------
-- 8. RLS — apenas habilitação (políticas NÃO alteradas)
-- -----------------------------------------------------------------------------
-- As tabelas já têm RLS habilitado. Mantemos explícito por segurança de script.
alter table public.departments enable row level security;
alter table public.positions enable row level security;
alter table public.employee_positions enable row level security;
alter table public.employee_contracts enable row level security;
alter table public.employee_documents enable row level security;
alter table public.employee_status_history enable row level security;
alter table public.employees enable row level security;
alter table public.people enable row level security;

-- PENDENTE DE DECISÃO (não executado nesta migration):
--   As policies canônicas (canon_rbac_*, *_member_read/write/update, parent_emp_*)
--   não foram inventariadas contra o modelo pretendido por esta migration.
--   Criar policies novas sem remover/convergir as atuais somaria permissões
--   (RLS permissiva = OR), ampliando o acesso — risco de vazamento entre
--   funcionários do mesmo tenant. Convergência exige autorização explícita e
--   testes negativos de acesso cruzado.


-- -----------------------------------------------------------------------------
-- 9. Validação pós-aplicação (somente leitura — não executar como DDL)
-- -----------------------------------------------------------------------------
--   -- 9.1 Colunas esperadas
--   -- select table_name, column_name, is_nullable, data_type
--   --   from information_schema.columns
--   --  where table_schema = 'public'
--   --    and table_name in ('people','employees','employee_contracts',
--   --                        'employee_documents','employee_status_history')
--   --    and column_name in ('email','cpf','birth_date','gender','social_name',
--   --                        'salary_currency','salary_frequency',
--   --                        'document_name','is_verified','notes','changed_by');
--
--   -- 9.2 Backfill de CPF
--   -- select count(*) as pessoas_com_cpf from public.people where cpf is not null;
--   -- select count(*) as pessoas_sem_cpf_que_tem_metadata
--   --   from public.people where cpf is null and metadata ->> 'cpf' is not null;
--   --   (esperado: 0 ou apenas CPFs inválidos/duplicados)
--
--   -- 9.3 E-mails nulos
--   -- select count(*) from public.people where email is null;
--
--   -- 9.4 Integridade referencial de changed_by
--   -- select count(*) from public.employee_status_history h
--   --  left join public.people p on p.id = h.changed_by
--   -- where h.changed_by is not null and p.id is null;  (esperado: 0)
--
--   -- 9.5 Triggers criados
--   -- select tgname, tgrelid::regclass from pg_trigger
--   --  where not tgisinternal and tgname like 'update_%_updated_at';
--
--   -- 9.6 Resíduos do backfill (devem ser 0; se > 0, tratar manualmente)
--   -- select count(*) as cpf_sem_backfill
--   --   from public.people
--   --  where cpf is null
--   --    and metadata ->> 'cpf' is not null
--   --    and length(regexp_replace(metadata ->> 'cpf', '\D', '', 'g')) = 11;
--   --
--   -- select count(*) as nascimento_sem_backfill
--   --   from public.people
--   --  where birth_date is null
--   --    and metadata ->> 'birth_date' is not null;
--
--   -- 9.7 Duplicidade de CPF (índice único garante 0)
--   -- select cpf, count(*) from public.people where cpf is not null
--   --  group by cpf having count(*) > 1;
--
-- -----------------------------------------------------------------------------
-- 10. Origem de verdade após a aplicação
-- -----------------------------------------------------------------------------
-- O backfill é *best-effort*: só promove valores válidos e não duplicados.
-- Enquanto o código persistir os extras apenas em `metadata`
-- (`src/repositories/people.repository.ts` -> `splitPersonInput`/`readExtras`),
-- novas linhas continuarão usando `metadata` como origem. A leitura já prefere a
-- coluna quando ela existir, então a promoção é retrocompatível; ao passar a
-- escrever as colunas, `metadata` deixa de ser necessário para esses campos.
-- =============================================================================