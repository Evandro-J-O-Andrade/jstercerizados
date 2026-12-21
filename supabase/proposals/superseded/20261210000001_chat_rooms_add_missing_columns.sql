-- =============================================================================
-- SUPERSEDED 2026-12-12 — NÃO APLICAR COMO ESTÁ.
-- Auditoria somente leitura em okxqfyoqbhcmflpurfrw confirmou o contrato
-- canônico instalado (chat_rooms: tenant_id/created_by_person_id/title/type/
-- status; chat_messages: sender_type/sender_person_id). As colunas legadas
-- visitor_id/subject/area/assigned_to abaixo NÃO devem ser criadas sobre o
-- banco canônico. Redesenho somente após evidência de status/type reais.
-- Ver supabase/proposals/20261212000001_chat_canonical_reconciliation.md.
-- -----------------------------------------------------------------------------
-- Adiciona colunas ausentes em chat_rooms para suportar atendimento humano
-- =============================================================================
-- Alinha o schema atual com o contrato legado (20250101_chat.sql):
-- visitor_id, subject, area, assigned_to, status CHECK, updated_at trigger.
-- Usa IF NOT EXISTS para idempotência.
--
-- NOTAS DE REVISÃO:
-- - visitor_id nullable: transição deliberada para registros legados sem visitante.
--   Novos registros via create-chat-room sempre fornecem visitor_id.
-- - area CHECK: adicionada também quando a coluna já existe (ver passo 1b).
-- - status CHECK NOT VALID: exigido em novas escritas; registros legados com
--   valores incompatíveis precisam ser tratados antes de VALIDATE CONSTRAINT.
--   Salas com status inválido não satisfazem `status = 'waiting'` na atribuição.
--   NÃO converter indiscriminadamente para 'waiting' — preservar o estado de
--   negócio representado (ex.: JSON legado pode representar conversa ativa).
-- - Função do trigger usa SECURITY INVOKER: apenas atribui NEW.updated_at,
--   sem necessidade de privilégios elevados.
-- - O trigger de updated_at só é criado se a coluna existir no catálogo
--   (ver passo 4); confirmar a coluna e seu tipo antes da aplicação.
-- =============================================================================

-- 1. Adiciona colunas ausentes (com CHECK inline para area quando criada agora)
ALTER TABLE public.chat_rooms
ADD COLUMN IF NOT EXISTS visitor_id text,
ADD COLUMN IF NOT EXISTS subject text,
ADD COLUMN IF NOT EXISTS area text CHECK (area IN ('central','rh','financeiro','comercial','suporte')),
ADD COLUMN IF NOT EXISTS assigned_to uuid REFERENCES auth.users(id) ON DELETE SET NULL;

-- 1b. Garante CHECK de area mesmo se a coluna já existia sem a constraint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_catalog.pg_constraint
    WHERE conrelid = 'public.chat_rooms'::regclass
      AND conname = 'chat_rooms_area_check'
  ) THEN
    ALTER TABLE public.chat_rooms
      ADD CONSTRAINT chat_rooms_area_check
      CHECK (area IN ('central','rh','financeiro','comercial','suporte')) NOT VALID;
  END IF;
END
$$;

-- 2. Constraint de validação de status (NOT VALID para não quebrar dados existentes)
-- A constraint passa a ser aplicada a novos INSERT/UPDATE imediatamente.
-- Registros antigos exigem uma etapa posterior explícita de VALIDATE CONSTRAINT.
-- PostgreSQL não aceita IF NOT EXISTS em ADD table_constraint; o bloco torna
-- a criação idempotente sem mascarar uma constraint já existente.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_catalog.pg_constraint
    WHERE conrelid = 'public.chat_rooms'::regclass
      AND conname = 'chat_rooms_status_check'
  ) THEN
    ALTER TABLE public.chat_rooms
      ADD CONSTRAINT chat_rooms_status_check
      CHECK (status IN ('waiting','active','closed')) NOT VALID;
  END IF;
END
$$;

-- 3. Índices para consultas frequentes
CREATE INDEX IF NOT EXISTS idx_chat_rooms_visitor ON public.chat_rooms(visitor_id);
CREATE INDEX IF NOT EXISTS idx_chat_rooms_area ON public.chat_rooms(area);
CREATE INDEX IF NOT EXISTS idx_chat_rooms_assigned ON public.chat_rooms(assigned_to);
CREATE INDEX IF NOT EXISTS idx_chat_rooms_status ON public.chat_rooms(status);

-- 4. Trigger de updated_at (alinha com schema legado)
-- SECURITY INVOKER: a função apenas atribui NEW.updated_at = now(),
-- sem acesso a objetos que exijam privilégios elevados.
CREATE OR REPLACE FUNCTION public.update_chat_updated_at()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END $$;

-- O trigger só é (re)criado se a coluna updated_at existir no catálogo:
-- a migration não pressupõe a coluna nem falha por suposição não verificada.
-- Observação prévia do ambiente indicou updated_at existente; se o catálogo
-- confirmar ausência, tratar explicitamente antes de aplicar (não inventar
-- tipo/default silenciosamente).
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_catalog.pg_attribute
    WHERE attrelid = 'public.chat_rooms'::regclass
      AND attname = 'updated_at'
      AND NOT attisdropped
  ) THEN
    EXECUTE 'DROP TRIGGER IF EXISTS update_chat_rooms_updated_at ON public.chat_rooms';
    EXECUTE $trigger$
      CREATE TRIGGER update_chat_rooms_updated_at
        BEFORE UPDATE ON public.chat_rooms
        FOR EACH ROW EXECUTE FUNCTION public.update_chat_updated_at()
    $trigger$;
  END IF;
END
$$;

-- 5. Comentários para documentação
COMMENT ON COLUMN public.chat_rooms.visitor_id IS 'Identificador único do visitante (não autenticado). Nullable para registros legados; novos registros sempre o fornecem.';
COMMENT ON COLUMN public.chat_rooms.subject IS 'Assunto/motivo do atendimento';
COMMENT ON COLUMN public.chat_rooms.area IS 'Área de atendimento para roteamento';
COMMENT ON COLUMN public.chat_rooms.assigned_to IS 'Operador atribuído (referência a auth.users)';
COMMENT ON CONSTRAINT chat_rooms_status_check ON public.chat_rooms IS 'Valida status: waiting, active, closed (NOT VALID para dados legados; validar após tratar incompatibilidades)';
COMMENT ON CONSTRAINT chat_rooms_area_check ON public.chat_rooms IS 'Valida area: central, rh, financeiro, comercial, suporte';
