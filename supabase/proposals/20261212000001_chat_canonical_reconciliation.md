# Reconciliação ao contrato canônico real — chat humano (P1–P3 revistos)

**Estado:** PROPOSTA LOCAL REVISADA. Nada aplicado, deployado ou homologado.
**Evidência remota:** auditoria somente leitura em `okxqfyoqbhcmflpurfrw`
(js-empregos, São Paulo) concluída em 2026-12-12, relatada ao agente;
diagnóstico local complementar em `jse-chat-canonical-evidence-2026-12-12.sql`
(ainda não executado — só leitura, valores agregados).

## 1. Contrato canônico confirmado no banco

```
chat_rooms       id, tenant_id, created_by_person_id, title, type, status,
                 created_at, updated_at
chat_messages    id, room_id, sender_person_id, sender_type, content,
                 metadata, created_at
chat_participants existe (RLS on) — colunas/policies a capturar (snapshot
                 local antigo _raw_columns/09_chat.sql sugere:
                 id, room_id, person_id, display_name, created_at)
support (fila)   SEM assigned_to; SEM visitor_id/subject/area em chat_rooms
autoria          sender_type + sender_person_id (FK people.id)
```

Confirmado pela auditoria: as três tabelas existem com RLS habilitada;
`visitor_id/subject/area/assigned_to` **não existem** em `chat_rooms`;
`role/tenant_id` **não existem** em `chat_messages`; permissões
`support_chat.*` **não existem**; publicação Realtime das três tabelas
**não configurada**; Edge Functions de chat (`chat`, `handoff`,
`create-chat-room`) **não publicadas** neste projeto (só `media-upload`,
`noop-doc-check`, `turnstile-siteverify`); histórico de migrations locais
não contém as de 10/11-12. Existem **3 salas com JSON serializado em
`status`** — preservar intactas (ver §5).

Coerência local do contrato canônico: `docs/reconciliation/legacy-sql/09_chat.sql`
e snapshots `_raw_columns.txt`/`supabase-inventory.json` descrevem o mesmo
modelo; o CORE (`20260816000100_core_people_tenants.sql:117-122,153-160`)
fixa a cadeia de identidade `auth.uid() → people.auth_user_id → people.id →
tenant_memberships(person_id, tenant_id)`. Vocabulário de `sender_type`
documentado localmente: `'user' | 'assistant' | 'agent'`
(`SITE-JS-TERCEIRIZADOS/06`, `08`) e `'system'` no fluxo n8n (`09-N8N.md`) —
**CHECK e valores reais ainda exigem o diagnóstico complementar**.

## 2. Impacto por artefato (o que está superseded)

| Artefato                                        | Problema frente ao canônico                                                                                                                     | Ação desta revisão                                                                                                     |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Migration `20261210000001` (colunas legadas)    | Criaria `visitor_id/subject/area/assigned_to` paralelos ao canônico; CHECK `waiting/active/closed` ignora vocabulário real (`open`/legado JSON) | Cabeçalho **SUPERSEDED — não aplicar como está**; redesenho só após evidência de status/type                           |
| Migration `20261211000001` (permissões)         | Registro de códigos segue válido; grants de papel continuam decisão separada                                                                    | Manter, gate próprio                                                                                                   |
| Proposta de autoria (versão `role`/`tenant_id`) | Referencia colunas inexistentes no remoto                                                                                                       | **Reescrita** ao modelo `sender_*`/`person_id` (mesmo arquivo, banner de supersessão)                                  |
| Edge proposta `chat-room-messages`              | Inseria `tenant_id`/`role`                                                                                                                      | **Reescrita**: `sender_type='user'`, `sender_person_id=NULL`, sem `tenant_id` na mensagem (tenant isolamento via sala) |
| `create-chat-room` (Edge + `server.js`)         | Insere `visitor_id/subject/area/status='waiting'` — colunas ausentes no remoto ⇒ `503` em produção                                              | Backlog de código (§6); não tocar nesta rodada de propostas                                                            |
| `useRealtimeChat` / `chat.repository` / tipos   | Gravam `role`/`tenant_id`; fila filtra `waiting`+`assigned_to`                                                                                  | Backlog de código (§6)                                                                                                 |
| Design `..._visitor_binding_design.md`          | Assumptions legadas (§2/§5)                                                                                                                     | Banner de readvisão no topo; §6/transição e credencial do token permanecem                                             |

A direção do token por sala **permanece válida** — só muda o payload:
`visitor_token_hash`/`visitor_token_expires_at` são colunas novas aditivas
em `chat_rooms`; a escrita do visitante passa a ser
`{room_id, sender_type:'user', sender_person_id:NULL, content, metadata:{}}`
com `tenant`/`room` derivados da linha da sala na Edge.

## 3. Autoria no modelo canônico (decisão proposta)

| Ator                 | `sender_type`              | `sender_person_id`                                | Canal                                                | Autorização                                                                                                |
| -------------------- | -------------------------- | ------------------------------------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Visitante (token)    | `'user'`                   | `NULL`                                            | Edge `chat-room-messages` (`service_role` pós-token) | Token válido, sala não encerrada (vocabulário real), conteúdo válido                                       |
| Operador autenticado | `'agent'`                  | `people.id` de `people.auth_user_id = auth.uid()` | PostgREST + RLS                                      | Membro do tenant da sala (`tenant_memberships.person_id`) **e** participante da sala (`chat_participants`) |
| IA / sistema interno | `'assistant'` / `'system'` | `NULL`                                            | Serviço interno `service_role`                       | Único canal; tenant derivado no servidor; provedor nunca grava direto                                      |
| Qualquer outro       | —                          | —                                                 | —                                                    | Negado por policy (sem ramo)                                                                               |

Isolamento de tenant: **não há `tenant_id` em `chat_messages`** — toda
checagem resolve o tenant pela sala (`chat_rooms.tenant_id = room_id`).
Atribuição do operador: sem `assigned_to`, assumir sala = criar/vincular
participante operador (`chat_participants.room_id/person_id`) — desenho
exato (incl. unicidade anti-corrida e liberação) depende das colunas reais
de participantes e das policies instaladas (capturar nomes/expressões
reais; **não** tentar `DROP` em policies legadas presumidas).

## 4. O que ainda falta evidenciar (antes de qualquer aplicação)

1. Policies instaladas das 3 tabelas: nomes, comandos, `USING`/`WITH CHECK`
   (diagnóstico principal, seção `policies`).
2. Grants tabela/coluna de `anon`/`authenticated` nas 3 tabelas.
3. Valores reais: `chat_rooms.status` (incl. classificadas as 3 com JSON —
   só prefixo/chaves), `chat_rooms.type`, `chat_messages.sender_type`
   (com/sem pessoa) — SQL complementar `jse-chat-canonical-evidence-2026-12-12.sql`.
4. Colunas/`NOT NULL`/defaults de `chat_participants` e FKs; helpers de
   membership efetivos (definição de `is_tenant_member`, se existir).
5. Publicação Realtime atual (confirmado: não configurada) — configuração
   é etapa gated própria, não pressuposto.
6. Decisões de produto: vocabulário de status de fila/encerramento no
   modelo canônico (ex.: `open`?), valor de `type` p/ sala de suporte,
   janela do token, liberação/transferência por supervisor.

## 5. Transição segura — 3 salas com JSON em `status`

- **Não converter em massa, não reescrever `status` dessas salas.**
- Antes de qualquer CHECK/`VALIDATE` sobre `status`: classificar as 3
  (somente leitura: prefixo + chaves do JSON, sem valores/pessoas) e
  decidir caso a caso com o proprietário (preservar como histórico
  encerrado, ou mapear explicitamente um dia, com evidência).
- Código novo deve tratar `status` desconhecido/JSON como **não-fila**
  (nunca `waiting` por omissão silenciosa em UPDATE destrutivo) e nunca
  assumir a sala legada como atribuível.

## 6. Backlog de código de app (fora desta rodada de propostas — gate próprio)

1. `create-chat-room` (Edge **e** `server.js`): inserir no contrato
   canônico (`tenant_id` do slug, `title`/`type`/`status` do vocabulário
   real, `created_by_person_id` quando houver pessoa) + gerar token e
   gravar hash/expiração; manter `503 chat_schema_unavailable` fail-closed.
2. `useRealtimeChat`: gravar `sender_type`/`sender_person_id` (visitante:
   `user`/`NULL` via Edge; operador: `agent`/`people.id` via sessão);
   ler `sender_*`; tenant resolvido pela sala.
3. `chat.repository`: fila por status real +
   ausência de participante operador; assumir = vínculo de participante
   condicional (anti-corrida no banco); liberar/encerrar verificando
   linhas afetadas; nunca `assigned_to`.
4. `src/types/chat.ts`: alinhar `ChatMessage` ao canônico
   (`senderType/senderPersonId`), remover `'visitor'` fora do contrato.
5. Publicar Realtime das 3 tabelas (separado, com SELECT do operador
   garantido por policy); visitante segue polling estágio 1.
6. Homologar P4 no canônico: visitante A/B isolados por token, operador
   membro/participante responde como `agent` com `sender_person_id`,
   outro tenant negado, salas JSON legadas intocadas.

## 7. Trilha paralela — SEO geográfico / CMS (prioridade mantida)

A auditoria confirmou no remoto `blog_posts`, `blog_categories`,
`page_templates`, `services`, `jobs`; **não** encontrou `cms_pages`,
`geo_pages`, `seo_metadata`, `content_registry`. Logo a publicação dinâmica
completa **não está demonstrada pelo banco**: CMS local pode consumir as
entidades existentes, mas o critério de aceite permanece o comportamento,
não o endpoint:

> publicar de verdade uma página regional → ela aparece no sitemap servido,
> no CSV e no manifest, com canonical HTTPS/trailing slash corretos.

Até essa evidência ponta a ponta, o SEO geográfico dinâmico segue
**PARCIAL/ESPECIFICADO**, em paralelo à reconciliação do chat, sem
transformar o projeto só em trabalho de chatbot.

**Achados locais 2026-12-12 (cadeia traçada + gerador isolado):**

- O pipeline é **build-time**: `seo-orchestrator --build` roda
  `generate-seo-files.mjs` → `build:app` → prerender. O próprio relatório do
  orchestrator registra: publicação direta no Supabase exige novo
  build/deploy para atualizar os artefatos servidos. Não há regeneração em
  runtime ao publicar no CMS.
- Fontes do gerador: registry estático (`src/seo/public-seo-registry.json`),
  `jobs` publicadas do tenant, view `public_services_v1`, catálogo local de
  blog + `blog_posts` publicadas (tenant-scoped). **Não há fonte regional**:
  `regionalPages` é lista vazia/`void` no gerador (contador `regional: 0`).
- CMS publica promovendo `status` nas tabelas existentes (`jobs`,
  `services`, `blog_posts`, … via `content-registry`), sem `cms_pages`.
- O gerador **não emite CSV** de inventário SEO nem manifest: `public/`
  não tem CSV servido; o `manifest.webmanifest` é arquivo estático. O painel
  "CSV & Manifest Studio" busca os artefatos reais por HTTP, mas o painel de
  artefatos do `SeoPage` exibe lista **hardcoded** (contagens/datas fixas,
  arquivos que o gerador não produz) — evidência `MOCK` a corrigir quando a
  frente for implementada.
- Teste isolado (temp, sem credenciais, registry sintético com
  `/servicos/terceirizacao-aruja`): URL entrou em `sitemap-pages.xml` e no
  alias com canonical HTTPS + trailing slash, índice atualizado, **0
  issues**; sem credenciais, jobs/services/blog remoto são omitidos com
  warning explícito. Isso prova o comportamento do gerador — **não** prova
  página pública com conteúdo regional (rota/conteúdo diferenciados),
  CSV/manifest servidos nem publicação automática pós-CMS.

## 8. Decisão

**NO-GO de produção mantido.** As propostas foram corrigidas ao contrato
canônico; aplicação (migration/policy/grant/deploy/troca de cliente) segue
exigindo evidências do §4, decisões do §4.6 e autorização específica por
etapa. Nenhuma sala legada foi ou será alterada por esta reconciliação.
