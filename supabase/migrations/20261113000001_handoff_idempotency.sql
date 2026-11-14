-- Handoff idempotency store (server-side only)
--
-- Objetivo:
-- - Deduplicar envios de handoff para o webhook n8n entre caminhos de servidor
--   (Cloudflare Pages Function / Edge Function) e fallbacks do cliente.
-- - Evitar efeitos duplicados quando a primeira chamada é processada, mas a
--   resposta HTTP se perde e ocorre retentativa com a mesma idempotencyKey.
--
-- Escrita/leitura operacional:
-- - Esta tabela é escrita e consultada exclusivamente por funções server-side
--   usando credenciais privilegiadas (service role).
-- - RLS permanece habilitada e sem policies para anon/authenticated (fail closed),
--   negando acesso via Data API pública por padrão.

-- Reutiliza o helper canônico de updated_at quando já existir no projeto.
-- Mantém idempotência com CREATE OR REPLACE.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

comment on function public.set_updated_at() is
  'Atualiza automaticamente a coluna updated_at em operações de UPDATE.';

create table public.handoff_idempotency (
  key text primary key,
  source text not null default 'website',
  status text not null default 'processing'
    constraint handoff_idempotency_status_check
    check (status in ('processing', 'delivered', 'failed')),
  tenant_id uuid null,
  request_hash text,
  attempts integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  delivered_at timestamptz null,
  last_error text null,
  metadata jsonb not null default '{}'::jsonb
);

comment on table public.handoff_idempotency is
  'Store de deduplicação de handoff (idempotency key). Escrita apenas por funções server-side com service role; sem acesso público via API.';
comment on column public.handoff_idempotency.key is
  'Chave de idempotência (UUID) gerada no cliente/servidor por envio lógico de handoff.';
comment on column public.handoff_idempotency.source is
  'Origem do envio, ex.: website ou website-dev.';
comment on column public.handoff_idempotency.status is
  'Estado do processamento: processing, delivered ou failed.';
comment on column public.handoff_idempotency.tenant_id is
  'Tenant identificável quando disponível no payload; opcional para não quebrar fluxo público.';
comment on column public.handoff_idempotency.request_hash is
  'Hash curto do payload normalizado para diagnóstico/correlação.';
comment on column public.handoff_idempotency.attempts is
  'Número de tentativas/claims associados à mesma chave de idempotência.';
comment on column public.handoff_idempotency.created_at is
  'Momento de criação do registro de idempotência.';
comment on column public.handoff_idempotency.updated_at is
  'Momento da última atualização do registro (mantido por trigger).';
comment on column public.handoff_idempotency.delivered_at is
  'Momento em que o handoff foi confirmado como entregue com sucesso.';
comment on column public.handoff_idempotency.last_error is
  'Último erro conhecido quando o handoff falha.';
comment on column public.handoff_idempotency.metadata is
  'Metadados adicionais de diagnóstico (JSON), sem impacto no fluxo de deduplicação.';

create index if not exists handoff_idempotency_created_at_idx
  on public.handoff_idempotency (created_at desc);

create index if not exists handoff_idempotency_status_idx
  on public.handoff_idempotency (status);

alter table public.handoff_idempotency enable row level security;

-- Sem policies para anon/authenticated: acesso via Data API negado por padrão (fail closed).

-- Trigger de updated_at (criado de forma idempotente).
do $$
begin
  if not exists (
    select 1
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    where t.tgname = 'handoff_idempotency_set_updated_at'
      and n.nspname = 'public'
      and c.relname = 'handoff_idempotency'
  ) then
    create trigger handoff_idempotency_set_updated_at
    before update on public.handoff_idempotency
    for each row
    execute function public.set_updated_at();
  end if;
end;
$$;

-- Fluxo atômico de claim de idempotência para handoff.
-- Retorna:
--   - claimed   : nova chave registrada como processing
--   - duplicate : chave já entregue (delivered)
--   - in_flight : chave em processing recente (< 2 minutos)
--   - stale     : chave em processing antiga (>= 2 minutos) ou em failed,
--                 reiniciada para processing (reenvio permitido)
create or replace function public.claim_handoff_idempotency(
  p_key text,
  p_source text,
  p_request_hash text default null,
  p_tenant_id uuid default null
)
returns table (claim_status text, attempts integer)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_row public.handoff_idempotency%rowtype;
  v_inserted integer := 0;
  v_updated integer := 0;
begin
  -- 1) Tenta criar a chave. Vence apenas se ainda não existir.
  insert into public.handoff_idempotency as h (
    key,
    source,
    status,
    tenant_id,
    request_hash,
    attempts,
    created_at,
    updated_at,
    delivered_at,
    last_error
  )
  values (
    p_key,
    coalesce(nullif(p_source, ''), 'website'),
    'processing',
    p_tenant_id,
    p_request_hash,
    1,
    now(),
    now(),
    null,
    null
  )
  on conflict (key) do nothing;

  get diagnostics v_inserted = row_count;

  if v_inserted > 0 then
    return query select 'claimed'::text, 1::integer;
    return;
  end if;

  -- 2) Reivindica a chave apenas se a tentativa anterior expirou (>= 2 min) ou
  --    falhou. O `returning` informa exatamente se ESTE chamador reivindicou.
  update public.handoff_idempotency as h
     set status = 'processing',
         source = coalesce(nullif(p_source, ''), h.source),
         tenant_id = coalesce(p_tenant_id, h.tenant_id),
         request_hash = coalesce(p_request_hash, h.request_hash),
         attempts = h.attempts + 1,
         updated_at = now(),
         delivered_at = null,
         last_error = null
   where h.key = p_key
     and (
       h.status = 'failed'
       or (h.status = 'processing' and h.updated_at <= now() - interval '2 minutes')
     )
  returning h.* into v_row;

  get diagnostics v_updated = row_count;

  if v_updated > 0 then
    return query select 'stale'::text, v_row.attempts;
    return;
  end if;

  -- 3) Não pôde reivindicar: informa o estado atual para o chamador decidir.
  select * into v_row
    from public.handoff_idempotency as h
   where h.key = p_key;

  if v_row.key is null then
    -- Registro removido entre as etapas: trata como novo envio.
    return query select 'stale'::text, 1::integer;
    return;
  end if;

  if v_row.status = 'delivered' then
    return query select 'duplicate'::text, v_row.attempts;
    return;
  end if;

  return query select 'in_flight'::text, v_row.attempts;
end;
$$;

comment on function public.claim_handoff_idempotency(text, text, text, uuid) is
  'Claim atômico de idempotência de handoff: claimed (nova chave), duplicate (já entregue), in_flight (processing recente) ou stale (failed/expirado, reivindicado para reenvio). SECURITY DEFINER, uso exclusivo server-side.';

-- Finaliza o registro de idempotência após tentativa de entrega ao n8n.
create or replace function public.complete_handoff_idempotency(
  p_key text,
  p_delivered boolean,
  p_error text default null
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.handoff_idempotency
  set status = case when p_delivered then 'delivered' else 'failed' end,
      delivered_at = case when p_delivered then now() else null end,
      last_error = case when p_delivered then null else p_error end,
      updated_at = now()
  where key = p_key;
end;
$$;

comment on function public.complete_handoff_idempotency(text, boolean, text) is
  'Atualiza o estado final da idempotência de handoff (delivered/failed), timestamps e último erro. SECURITY DEFINER, uso exclusivo server-side.';

revoke all on function public.claim_handoff_idempotency(text, text, text, uuid) from public, anon, authenticated;
grant execute on function public.claim_handoff_idempotency(text, text, text, uuid) to service_role;

revoke all on function public.complete_handoff_idempotency(text, boolean, text) from public, anon, authenticated;
grant execute on function public.complete_handoff_idempotency(text, boolean, text) to service_role;
