-- =============================================================================
-- PROPOSTA (REESCrita 2026-12-12 AO CONTRATO CANÔNICO) — NÃO APLICAR sem
-- autorização específica, captura das policies/grants reais e evidência de
-- vocabulário (status/type/sender_type). Ver:
--   20261212000001_chat_canonical_reconciliation.md (decisões e evidências)
--   20261212000001_chat_compatibility_matrix.md (matriz)
--   20261212000001_chat_visitor_binding_design.md (token + transição §6)
--
-- SUPERSEDE a versão anterior baseada no legado (`role`/`tenant_id` em
-- chat_messages, `assigned_to`/`user_id`): a auditoria somente leitura de
-- 2026-12-12 em okxqfyoqbhcmflpurfrw confirmou que essas colunas NÃO existem
-- no banco instalado. O contrato real é:
--   chat_rooms       id, tenant_id, created_by_person_id, title, type,
--                    status, created_at, updated_at
--   chat_messages    id, room_id, sender_type, sender_person_id, content,
--                    metadata, created_at        (sem tenant_id, sem role)
--   chat_participants (existe; colunas presumidas id/room_id/person_id/
--                    display_name/created_at — GUARD abaixo falha se divergir)
--   membership       tenant_memberships(person_id) +
--                    people(id, auth_user_id = auth.uid())   [CORE]
--
-- Autoria por ator (sender_type):
--   * visitante  -> 'user' + sender_person_id NULL, SOMENTE pela Edge
--     chat-room-messages (service_role após validar token). Sem ramo anon
--     nesta policy: acesso direto anon é negado por desenho (estágio final).
--     A Edge fixa sender_type/sender_person_id no servidor.
--   * operador   -> 'agent' + sender_person_id = people.id da sessão
--     (auth_user_id = auth.uid()), membro do tenant da sala E participante
--     da sala (chat_participants). Sala com JSON legado em status nunca é
--     assumível (helper exclui status_prefix '{').
--   * IA/sistema -> 'assistant'/'system' SOMENTE service_role (interno);
--     authenticated não tem ramo para esses valores. Provedor de IA nunca
--     grava direto.
-- Isolamento de tenant: não há tenant_id na mensagem — resolve-se pela sala.
--
-- PRÉ-REQUISITOS (bloqueantes):
--   P1 policies/grants instalados das 3 tabelas capturados por seus nomes/
--      expressões reais (policies permissivas legadas SOMAM com OR; esta
--      proposta não remove policy alguma por nome presumido);
--   P2 vocabulário real de status/type/sender_type capturado
--      (jse-chat-canonical-evidence-2026-12-12.sql) — inclusive o valor de
--      encerramento usado pela Edge do visitante e o de fila do operador;
--   P3 definição efetiva do helper de membership do ambiente conferida;
--   P4 ordem do design §6: Edge do visitante provada ANTES do estágio 5b
--      (revogação anon) na mesma transação/janela.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 0. Guards fail-loud do contrato canônico (aborta a transação se divergir)
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.information_schema.columns
    WHERE table_schema='public' AND table_name='chat_messages' AND column_name='sender_type')
  OR NOT EXISTS (SELECT 1 FROM pg_catalog.information_schema.columns
    WHERE table_schema='public' AND table_name='chat_messages' AND column_name='sender_person_id')
  OR EXISTS (SELECT 1 FROM pg_catalog.information_schema.columns
    WHERE table_schema='public' AND table_name='chat_messages' AND column_name='role')
  OR EXISTS (SELECT 1 FROM pg_catalog.information_schema.columns
    WHERE table_schema='public' AND table_name='chat_messages' AND column_name='tenant_id')
  THEN
    RAISE EXCEPTION 'chat_messages fora do contrato canônico esperado (sender_type/sender_person_id, sem role/tenant_id): reconciliar antes de aplicar';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_catalog.information_schema.columns
    WHERE table_schema='public' AND table_name='people' AND column_name='auth_user_id')
  OR NOT EXISTS (SELECT 1 FROM pg_catalog.information_schema.columns
    WHERE table_schema='public' AND table_name='tenant_memberships' AND column_name='person_id')
  THEN
    RAISE EXCEPTION 'cadeia CORE ausente (people.auth_user_id / tenant_memberships.person_id): reconciliar antes de aplicar';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_catalog.information_schema.columns
    WHERE table_schema='public' AND table_name='chat_participants' AND column_name='room_id')
  OR NOT EXISTS (SELECT 1 FROM pg_catalog.information_schema.columns
    WHERE table_schema='public' AND table_name='chat_participants' AND column_name='person_id')
  THEN
    RAISE EXCEPTION 'chat_participants sem room_id/person_id (variante chat_room_id?): reconciliar o modelo de participante antes de aplicar';
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 1. Colunas do token do visitante (estágio 2 do design; aditivas, nullable)
-- -----------------------------------------------------------------------------
ALTER TABLE public.chat_rooms
  ADD COLUMN IF NOT EXISTS visitor_token_hash text,
  ADD COLUMN IF NOT EXISTS visitor_token_expires_at timestamptz;

COMMENT ON COLUMN public.chat_rooms.visitor_token_hash IS
  'SHA-256 hex do token de posse do visitante da sala. Token em claro devolvido uma única vez na criação; NULL = revogado/nunca emitido (sem acesso de visitante pela Edge).';
COMMENT ON COLUMN public.chat_rooms.visitor_token_expires_at IS
  'Expiração do token do visitante; vencida/ausente/inválida, a Edge responde o mesmo 401 genérico (fail-closed).';

-- -----------------------------------------------------------------------------
-- 2. Helpers booleanos (DEFINER, search_path travado; apenas booleanos)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.chat_current_person_id()
RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = 'pg_catalog'
AS $$
  SELECT p.id FROM public.people AS p WHERE p.auth_user_id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.chat_operator_can_write(p_room_id uuid, p_auth_user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = 'pg_catalog'
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.chat_rooms AS r
    JOIN public.people AS p ON p.auth_user_id = p_auth_user_id
    JOIN public.tenant_memberships AS tm
      ON tm.person_id = p.id AND tm.tenant_id = r.tenant_id
    JOIN public.chat_participants AS cp
      ON cp.room_id = r.id AND cp.person_id = p.id
    WHERE r.id = p_room_id
      AND left(r.status, 1) <> '{'  -- salas legadas com JSON em status: não assumíveis
  );
$$;

CREATE OR REPLACE FUNCTION public.chat_user_is_tenant_of_room(p_room_id uuid, p_auth_user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = 'pg_catalog'
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.chat_rooms AS r
    JOIN public.people AS p ON p.auth_user_id = p_auth_user_id
    JOIN public.tenant_memberships AS tm
      ON tm.person_id = p.id AND tm.tenant_id = r.tenant_id
    WHERE r.id = p_room_id
  );
$$;

CREATE OR REPLACE FUNCTION public.chat_user_is_participant_of_room(p_room_id uuid, p_auth_user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = 'pg_catalog'
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.chat_rooms AS r
    JOIN public.people AS p ON p.auth_user_id = p_auth_user_id
    JOIN public.tenant_memberships AS tm
      ON tm.person_id = p.id AND tm.tenant_id = r.tenant_id
    JOIN public.chat_participants AS cp
      ON cp.room_id = r.id AND cp.person_id = p.id
    WHERE r.id = p_room_id
  );
$$;

REVOKE ALL ON FUNCTION public.chat_current_person_id() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.chat_operator_can_write(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.chat_user_is_tenant_of_room(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.chat_user_is_participant_of_room(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.chat_current_person_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.chat_operator_can_write(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.chat_user_is_tenant_of_room(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.chat_user_is_participant_of_room(uuid, uuid) TO authenticated;

-- -----------------------------------------------------------------------------
-- 3. chat_messages: INSERT do operador; SELECT de membro/participante
--    (visitante somente pela Edge; assistant/system somente service_role)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Chat messages canonical insert" ON public.chat_messages;

CREATE POLICY "Chat messages canonical insert"
  ON public.chat_messages FOR INSERT TO authenticated
  WITH CHECK (
    sender_type IN ('user', 'agent')
    AND sender_person_id IS NOT NULL
    AND sender_person_id = public.chat_current_person_id()
    AND public.chat_user_is_participant_of_room(room_id, auth.uid())
  );

DROP POLICY IF EXISTS "Chat messages canonical select" ON public.chat_messages;

CREATE POLICY "Chat messages canonical select"
  ON public.chat_messages FOR SELECT TO authenticated
  USING (
    public.chat_user_is_participant_of_room(room_id, auth.uid())
  );

-- -----------------------------------------------------------------------------
-- 4. chat_participants: operador se vincula somente a si mesmo, como membro
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Chat participants canonical insert" ON public.chat_participants;

CREATE POLICY "Chat participants canonical insert"
  ON public.chat_participants FOR INSERT TO authenticated
  -- Participants are added by an authorized server-side flow after validating
  -- both identities. Direct self-enrollment could expose an existing room.
  WITH CHECK (false);

DROP POLICY IF EXISTS "Chat participants canonical delete" ON public.chat_participants;

CREATE POLICY "Chat participants canonical delete"
  ON public.chat_participants FOR DELETE TO authenticated
  USING (
    person_id = public.chat_current_person_id()
  );

-- -----------------------------------------------------------------------------
-- 5. chat_rooms: SELECT do membro; UPDATE (fila/encerramento) do participante
--    NOTA: transições de status não são restringidas aqui — o vocabulário
--    real de status é P2; apertar sem ele pode fechar o fluxo legítimo.
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Chat rooms canonical select" ON public.chat_rooms;

CREATE POLICY "Chat rooms canonical select"
  ON public.chat_rooms FOR SELECT TO authenticated
  USING (public.chat_user_is_participant_of_room(id, auth.uid()));

DROP POLICY IF EXISTS "Chat rooms canonical update" ON public.chat_rooms;

CREATE POLICY "Chat rooms canonical update"
  ON public.chat_rooms FOR UPDATE TO authenticated
  USING (public.chat_operator_can_write(id, auth.uid()))
  WITH CHECK (public.chat_user_is_participant_of_room(id, auth.uid()));

-- -----------------------------------------------------------------------------
-- 6. Grants por estágio
-- -----------------------------------------------------------------------------
GRANT SELECT, INSERT ON public.chat_messages TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.chat_participants TO authenticated;
GRANT SELECT, UPDATE ON public.chat_rooms TO authenticated;

-- Estágio 5b (Edge do visitante provada + cliente trocado — design §6):
-- revogar anon SOMENTE nesse estágio, dentro deste mesmo BEGIN/COMMIT:
-- REVOKE INSERT, SELECT ON public.chat_messages FROM anon;
-- REVOKE SELECT, INSERT, DELETE ON public.chat_participants FROM anon;
-- REVOKE SELECT, UPDATE ON public.chat_rooms FROM anon;
-- REVOKE EXECUTE ON FUNCTION public.chat_operator_can_write(uuid, uuid) FROM anon;
-- REVOKE EXECUTE ON FUNCTION public.chat_user_is_tenant_of_room(uuid, uuid) FROM anon;

COMMIT;

-- VALIDACAO POSITIVA/NEGATIVA ESPERADA (staging, por ator):
--   visitante Edge token certo POST        -> permitido (sender user/NULL)
--   visitante Edge token errado/expirado   -> 401 negado
--   anon direto PostgREST INSERT messages  -> negado (sem grant/policy)
--   operador participante 'agent' pessoa=self, sala não-JSON -> permitido
--   operador participante 'agent' pessoa=outro               -> negado
--   operador membro NÃO participante 'agent'                 -> negado
--   autenticado outro tenant (qualquer sender)               -> negado
--   autenticado 'assistant'/'system'                         -> negado
--   serviço interno (service_role) 'assistant'/'system'      -> permitido (bypass)
--   sala legada JSON em status: assumir (participante novo)  -> negado pela leitura da fila/operador (helper exclui '{')
--   visitante sala A token A sobre sala B                    -> 401 negado
