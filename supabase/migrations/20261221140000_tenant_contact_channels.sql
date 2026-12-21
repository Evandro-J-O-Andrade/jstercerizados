-- F3: durable tenant contact directory, separate from HR departments and email outbox.

BEGIN;

CREATE TABLE IF NOT EXISTS public.tenant_contact_channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  address text NOT NULL CHECK (address = lower(address)),
  department_key text NOT NULL,
  purpose text NOT NULL,
  is_public boolean NOT NULL DEFAULT false,
  is_system_sender boolean NOT NULL DEFAULT false,
  transport_status text NOT NULL DEFAULT 'unverified'
    CHECK (transport_status IN ('unverified', 'configured', 'verified', 'disabled')),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT tenant_contact_channels_unique_address UNIQUE (tenant_id, address)
);

CREATE INDEX IF NOT EXISTS tenant_contact_channels_tenant_active_idx
  ON public.tenant_contact_channels (tenant_id, active, is_public);

ALTER TABLE public.tenant_contact_channels ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tenant_contact_channels_member_read
  ON public.tenant_contact_channels;
CREATE POLICY tenant_contact_channels_member_read
  ON public.tenant_contact_channels
  FOR SELECT TO authenticated
  USING (public.is_tenant_member(tenant_id));

DROP POLICY IF EXISTS tenant_contact_channels_public_read
  ON public.tenant_contact_channels;
CREATE POLICY tenant_contact_channels_public_read
  ON public.tenant_contact_channels
  FOR SELECT TO anon, authenticated
  USING (
    is_public = true
    AND active = true
    AND EXISTS (
      SELECT 1
      FROM public.tenants t
      WHERE t.id = tenant_contact_channels.tenant_id
        AND t.slug = 'js-empregos'
        AND t.status = 'active'
    )
  );

REVOKE ALL ON public.tenant_contact_channels FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.tenant_contact_channels TO authenticated;
GRANT SELECT (
  tenant_id,
  department_key,
  address,
  purpose,
  is_public,
  active
)
ON public.tenant_contact_channels TO anon;

DROP VIEW IF EXISTS public.public_tenant_contact_channels_v1;
CREATE VIEW public.public_tenant_contact_channels_v1 AS
SELECT
  c.department_key,
  c.address,
  c.purpose
FROM public.tenant_contact_channels c
JOIN public.tenants t ON t.id = c.tenant_id
WHERE c.is_public = true
  AND c.active = true
  AND t.slug = 'js-empregos'
  AND t.status = 'active';

ALTER VIEW public.public_tenant_contact_channels_v1
  SET (security_invoker = true, security_barrier = true);
REVOKE ALL ON public.public_tenant_contact_channels_v1 FROM PUBLIC;
GRANT SELECT ON public.public_tenant_contact_channels_v1 TO anon, authenticated;

INSERT INTO public.tenant_contact_channels (
  tenant_id,
  address,
  department_key,
  purpose,
  is_public,
  is_system_sender,
  transport_status
)
SELECT
  t.id,
  x.address,
  x.department_key,
  x.purpose,
  x.is_public,
  x.is_system_sender,
  'unverified'
FROM public.tenants t
CROSS JOIN (
  VALUES
    ('adm@jsempregos.com.br', 'administracao', 'Administração e solicitações administrativas', true, false),
    ('diretoria@jsempregos.com.br', 'diretoria', 'Governança e escalonamento', true, false),
    ('gestor@jsempregos.com.br', 'gestao', 'Gestão e supervisão', true, false),
    ('atendimento@jsempregos.com.br', 'atendimento', 'Atendimento geral e triagem', true, false),
    ('contato@jsempregos.com.br', 'contato', 'Contato público geral', true, false),
    ('comercial@jsempregos.com.br', 'comercial', 'Orçamentos, leads e propostas', true, false),
    ('rh@jsempregos.com.br', 'rh', 'Recursos Humanos', true, false),
    ('selecao@jsempregos.com.br', 'selecao', 'Recrutamento, vagas e candidaturas', true, false),
    ('candidatos@jsempregos.com.br', 'candidatos', 'Atendimento a candidatos', true, false),
    ('dp@jsempregos.com.br', 'departamento-pessoal', 'Departamento Pessoal', true, false),
    ('financeiro@jsempregos.com.br', 'financeiro', 'Financeiro e cobrança', true, false),
    ('contabil@jsempregos.com.br', 'contabilidade', 'Contabilidade', true, false),
    ('juridico@jsempregos.com.br', 'juridico', 'Contratos e jurídico', true, false),
    ('lgpd@jsempregos.com.br', 'lgpd', 'Privacidade e direitos dos titulares', true, false),
    ('empresas@jsempregos.com.br', 'empresas', 'Atendimento a empresas', true, false),
    ('fornecedores@jsempregos.com.br', 'fornecedores', 'Suprimentos e fornecedores', true, false),
    ('parcerias@jsempregos.com.br', 'parcerias', 'Parcerias', true, false),
    ('marketing@jsempregos.com.br', 'marketing', 'Comunicação e conteúdo', true, false),
    ('suporte@jsempregos.com.br', 'suporte', 'Suporte e incidentes', true, false),
    ('noreply@jsempregos.com.br', 'system', 'Remetente transacional do sistema', false, true),
    ('notificacoes@jsempregos.com.br', 'system', 'Remetente de alertas do sistema', false, true)
) AS x(address, department_key, purpose, is_public, is_system_sender)
WHERE t.slug = 'js-empregos'
  AND t.status = 'active'
ON CONFLICT (tenant_id, address) DO UPDATE SET
  department_key = EXCLUDED.department_key,
  purpose = EXCLUDED.purpose,
  is_public = EXCLUDED.is_public,
  is_system_sender = EXCLUDED.is_system_sender,
  transport_status = 'unverified',
  active = true,
  updated_at = now();

COMMIT;
