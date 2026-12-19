-- =============================================================================
-- Adiciona permissões para operação de fila de atendimento humano
-- =============================================================================
-- Permissões necessárias para operadores assumirem salas de chat:
-- - support_chat.queue.read: visualizar fila de salas aguardando atendimento
-- - support_chat.assign: atribuir operador à sala (muda status para 'active')
--
-- Schema canônico vigente de public.permissions: (code, resource, action,
-- description) — mesmo padrão das migrations 20260903000000 (rbac_fixes) e
-- 20261004000001 (p3a1_media_permissions). A forma anterior desta migration
-- (resource, action) com ON CONFLICT (resource, action) não correspondia
-- ao schema real: `code` é a chave natural e NOT NULL no padrão vigente.
--
-- NOTA: esta migration apenas registra as permissões no catálogo.
-- A concessão (role_permissions) aos papéis de operador e a revisão das
-- policies RLS de chat_rooms/chat_messages são etapa separada, sujeita a
-- autorização específica e à confirmação do catálogo real do projeto.
-- =============================================================================

INSERT INTO public.permissions (code, resource, action, description)
VALUES
  ('support_chat.queue.read', 'support_chat', 'queue.read', 'Visualizar fila de salas de chat aguardando atendimento'),
  ('support_chat.assign', 'support_chat', 'assign', 'Assumir sala de chat na fila de atendimento')
ON CONFLICT (code) DO NOTHING;
