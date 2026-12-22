begin;

do $$
declare
  v_tenant_id uuid;
  v_target_count integer;
begin
  select id
    into v_tenant_id
  from public.tenants
  where slug = 'js-empregos';

  if v_tenant_id is null then
    raise exception 'Tenant js-empregos não encontrado';
  end if;

  select count(*)
    into v_target_count
  from public.tenant_contact_channels
  where tenant_id = v_tenant_id
    and is_public = true
    and address in (
      'adm@jsempregos.com.br',
      'comercial@jsempregos.com.br',
      'contato@jsempregos.com.br',
      'diretoria@jsempregos.com.br',
      'financeiro@jsempregos.com.br',
      'gestor@jsempregos.com.br',
      'juridico@jsempregos.com.br',
      'marketing@jsempregos.com.br'
    );

  if v_target_count <> 8 then
    raise exception 'Esperados 8 canais públicos do tenant js-empregos; encontrados %', v_target_count;
  end if;

  update public.tenant_contact_channels
  set
    purpose = case address
      when 'adm@jsempregos.com.br' then 'Administração e solicitações administrativas'
      when 'comercial@jsempregos.com.br' then 'Orçamentos, leads e propostas'
      when 'contato@jsempregos.com.br' then 'Contato público geral'
      when 'diretoria@jsempregos.com.br' then 'Governança e escalonamento'
      when 'financeiro@jsempregos.com.br' then 'Financeiro e cobrança'
      when 'gestor@jsempregos.com.br' then 'Gestão e supervisão'
      when 'juridico@jsempregos.com.br' then 'Contratos e jurídico'
      when 'marketing@jsempregos.com.br' then 'Comunicação e conteúdo'
      else purpose
    end,
    updated_at = now()
  where tenant_id = v_tenant_id
    and is_public = true
    and address in (
      'adm@jsempregos.com.br',
      'comercial@jsempregos.com.br',
      'contato@jsempregos.com.br',
      'diretoria@jsempregos.com.br',
      'financeiro@jsempregos.com.br',
      'gestor@jsempregos.com.br',
      'juridico@jsempregos.com.br',
      'marketing@jsempregos.com.br'
    );
end;
$$;

commit;
