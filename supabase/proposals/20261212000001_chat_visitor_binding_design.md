# P1 — Vínculo verificável visitante ↔ sala (design + artefatos preparados)

**Estado:** PROPOSTA LOCAL. Nada aqui foi aplicado, deployado ou homologado.
**Pré-requisito de qualquer etapa:** diagnóstico de catálogo autorizado
(`jse-chat-schema-readonly-2026-12-10.sql`, versão atualizada) no projeto
`okxqfyoqbhcmflpurfrw` + migrations `20261210000001`/`20261211000001` aplicadas
pelos gates próprios.

> **READVISÃO 2026-12-12 (auditoria remota somente leitura) — LEIA ANTES DAS
> §2/§5:** o contrato instalado é o **canônico** (`chat_messages.sender_type`/
> `sender_person_id`, sem `role`/`tenant_id`; `chat_rooms` sem
> `visitor_id/subject/area/assigned_to`; `tenant_memberships.person_id`;
> 3 salas com JSON em `status`; Realtime não configurado; Edge Functions de
> chat não publicadas). As referências abaixo ao contrato legado
> (`role`/`tenant_id`/`assigned_to`/`waiting`) estão **superseded**: o texto
> vigente é `20261212000001_chat_canonical_reconciliation.md`, a matriz
> `20261212000001_chat_compatibility_matrix.md` e a proposta de autoria
> reescrita ao modelo `sender_*`. O desenho da credencial por sala (token,
> hash, ciclo de vida) e o gate de transição (§6) permanecem válidos com o
> payload canônico.

## 1. Problema

O visitante do chat público é anônimo. `visitor_id` é gerado e guardado pelo
navegador (`localStorage.chat_visitor_id`) e enviado no corpo — é uma
declaração do cliente, não uma credencial. Consequências:

- RLS de `chat_messages`/`chat_rooms` não vincula o visitante anônimo à sala:
  `auth.uid()` é nulo; saber o UUID da sala vira a única "capacidade".
- Qualquer cliente que conheça um `room_id` consegue ler/gravar mensagens
  daquela sala como `role='user'`, se as policies permitirem anon.
- `tenant_id`/`role` enviados pelo navegador não são confiáveis (o hook hoje
  deriva `tenant_id` da sala carregada — corrige compatibilidade, não prova
  posse).

## 2. Decisão proposta (Opção B — mediação pelo backend para o visitante)

Separar os dois caminhos de escrita/leitura:

| Ator                          | Canal                                                                                                                   | Autorização                                                                                                                                                      |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Visitante (anon)              | **Edge Function `chat-room-messages`** (preparada em `supabase/proposals/functions/chat-room-messages/`, não deployada) | service_role **após** validar token da sala; `tenant_id` e `role='user'` derivados no servidor                                                                   |
| Operador (auth)               | PostgREST direto (hook atual) + fila                                                                                    | RLS da proposta `20261212000001_chat_authorship_rls.sql`: `agent` só para `assigned_to = auth.uid()` em sala ativa                                               |
| Serviço interno (server-side) | Edge/`server.js` com `service_role` (env, nunca `VITE_*`)                                                               | Único canal para `assistant`/`system`; `tenant_id` derivado no servidor; nunca a partir do corpo do visitante                                                    |
| Provedor de IA                | **Não grava direto** em `chat_messages`                                                                                 | Resposta volta ao navegador; se um dia persistir como `assistant`, somente via serviço interno acima, após a resposta do provedor — nunca por chamada do browser |

Matriz de atores × `role` permitido (resumo; enforcement no servidor):

| Ator                                            | `user`                                                   | `agent`                              | `assistant`/`system` |
| ----------------------------------------------- | -------------------------------------------------------- | ------------------------------------ | -------------------- |
| Visitante com token válido (pela Edge)          | sim (fixo no servidor)                                   | não                                  | não                  |
| Visitante anônimo direto (interim, pré-Edge)    | sim, somente enquanto grants anon existirem              | não                                  | não                  |
| Operador atribuído, sala ativa                  | não (não se passa por visitante)                         | sim                                  | não                  |
| Membro autenticado não atribuído                | apenas interim (§3 da proposta); negado no estágio final | não                                  | não                  |
| Autenticado de outro tenant / anon fora do ramo | não                                                      | não                                  | não                  |
| Serviço interno (`service_role`)                | conforme o caso interno                                  | somente se for ação interna legítima | sim (único canal)    |

`service_role` ignora RLS: toda garantia desse ator depende da validação
feita **antes** na Edge/serviço (token do visitante, tenant resolvido no
servidor, payload validado). É por isso que a Edge proposta só usa a chave
depois de validar o token e fixa `role`/`tenant_id` no servidor.

### 2.1 Credencial do visitante

1. Na criação da sala, `create-chat-room` (Edge e `server.js`, alteração
   **futura e gated** — hoje intocado) gera o token com CSPRNG de **256 bits**
   (`crypto.getRandomValues(32)` na Edge / `crypto.randomBytes(32)` no
   `server.js` — nunca `Math.random`, que hoje gera o `visitor_id`), grava
   **apenas o SHA-256 hex** em `chat_rooms.visitor_token_hash` e a expiração
   em `visitor_token_expires_at` (colunas novas — ver §5; janela proposta:
   criação + 7 dias, a confirmar), e devolve o token em claro **uma única
   vez** na resposta.
2. O cliente guarda o token em `sessionStorage` chaveado pelo `roomId`
   (escopo de aba; não persiste entre sessões — retomada pós-reload exigiria
   novo vínculo e fica fora deste desenho).
3. Toda chamada do visitante (leitura/escrita) envia o token no header
   `x-chat-visitor-token` — nunca em query string (logs) nem no corpo.
4. A Edge compara hashes em tempo constante; sala inexistente e token
   inválido retornam o **mesmo** `401 invalid_visitor_token` (sem oráculo
   de existência). Sala `closed` → `409 room_closed` na escrita.

Requisitos ampliados do token (gate de ativação):

- **Entropia:** 256 bits de CSPRNG (§2.1.1). O teste comportamental local da
  Edge proposta (`src/lib/chat-room-messages.behavior.test.ts`, entry point
  real transpilado com mocks de `serve`/`createClient`, sem rede/banco)
  cobre aceitação do digest correto e rejeição de digests errados, curtos,
  de outra sala, expirados e revogados. Timing não é mensurável em teste
  local — a garantia vem da implementação (compare **sempre** executado,
  inclusive contra hash dummy de mesmo formato quando sala/hash não existe
  ou está revogado) e deve ser revalidada por revisão no gate de deploy.
- **Sigilo:** o token nunca aparece em URL/query string, log, telemetria,
  mensagem de erro ou corpo de resposta além da entrega única na criação.
  A Edge proposta registra apenas a classe do erro; o teste comportamental
  verifica ausência de token/hash/conteúdo nos logs e nas respostas, e que
  o `GET` devolve apenas `{id, status}` da sala (sem hash). Somente o
  SHA-256 é persistido (`visitor_token_hash`); o claro vive apenas na
  resposta de criação e no `sessionStorage` do cliente (§2.1.2).
- **Ciclo de vida:** (a) expiração em `visitor_token_expires_at` (janela
  proposta: criação + 7 dias, a confirmar) — vencida, ausente ou inválida,
  o mesmo 401 genérico (fail-closed); (b) revogação =
  `visitor_token_hash := NULL` por operação privilegiada
  (service_role/admin), nunca pelo cliente; (c) encerramento da sala:
  escrita `409 room_closed`, leitura do histórico permanece até expirar;
  (d) perda do `sessionStorage` (fechar aba/navegador) = perda de acesso
  por desenho — não é autenticação permanente e não há recuperação nesta
  proposta (retomada exigiria novo vínculo, fora de escopo).
- **Abuso:** defesa primária = entropia (adivinhação inviável); secundária
  = contador de falhas por sala+IP na Edge (10/60s → 429, best-effort por
  isolate — documentado como best-effort, não substitui rate limit de
  plataforma); enumeração de salas não revela existência (401 uniforme
  para inexistente/errado/expirado/revogado). **Gap registrado:** limite de
  _criação_ de salas não existe hoje em `create-chat-room`/`server.js`
  (nenhum rate limit observado no código local) — tratar na plataforma
  (Supabase/proxy) no gate de aplicação, não nesta Edge.
- **Evidência local atual:** suíte comportamental + contratual da Edge
  proposta verde em execução local (contagens por suíte/run, não somadas
  entre suítes sobrepostas — ver relatório da rodada). Isso prova
  comportamento do artefato preparado, **não** prova deploy, catálogo real
  nem entrega ponta a ponta (P4 segue bloqueado, §6).

### 2.2 Contrato da Edge `chat-room-messages` (código preparado)

- `GET ?roomId=<uuid>` + header → valida token → `{ ok, room:{id,status}, messages:[...] }`
  (lê via service_role **depois** da validação; tenant/sala derivados da linha).
- `POST { roomId, content }` + header → valida token, conteúdo 1–4000
  caracteres, sala não encerrada → insert canônico com
  `sender_type='user'` e `sender_person_id=NULL` fixados no servidor
  (sem `tenant_id`/`role` na mensagem — contrato real 2026-12-12).
  Campos de autoria enviados no corpo são ignorados.
- Erro de schema (ex.: coluna do token ausente antes da etapa 2) →
  `503 chat_schema_unavailable`, mesmo contrato da criação.
- Chave `service_role` somente via env da Edge; nunca `VITE_*`/bundle/log.

### 2.3 Realtime do visitante

`postgres_changes` exige SELECT permitido ao assinante; anônimo não tem
como provar posse ao Realtime. Desenho em dois estágios:

- **Estágio 1 (com a Edge):** visitante usa polling no `GET` da Edge
  (ex.: 5s) para mensagens e status da sala. Operador mantém Realtime.
- **Estágio 2 (futuro):** Edge emite JWT curto com claim `room_id` assinado
  pelo segredo do projeto; visitante assina o canal com esse token e a
  policy de SELECT de `chat_messages` exige `room_id = claim`. Não
  implementar sem desenho de emissão/expiração/revogação próprio.

### 2.4 Ponto de troca no cliente (não executado)

`useRealtimeChat(roomId, senderRole, visitorAccess?)`: quando criado com
acesso do visitante (token presente), `sendMessage` passa a chamar a Edge e
o histórico inicial vem do `GET`; o hook do operador permanece PostgREST.
A troca só deve ser ligada **depois** do deploy da Edge + coluna do token —
ligar antes quebraria o fluxo local atual.

## 3. P2 — Operador (estado local verificado, enforcement no servidor)

- `ChatQueuePage` atribui sempre `user.id` da sessão (`useAuth`), nunca um
  id digitado/escolhido na UI; repository filtra por tenant + `waiting` +
  `assigned_to IS NULL` em **um** `UPDATE` (corrida segura), retorna a sala
  ou erro tipado; liberar/encerrar exigem linha afetada.
- Rota da fila exige `support_chat.queue.read`; os papéis efetivos precisam
  do grant (migration de permissões registra o catálogo; grant é decisão
  separada — ver §5).
- A garantia "cliente não escolhe autor" para o **operador** vive na policy
  de INSERT da proposta de autoria (`agent` ⇔ `assigned_to = auth.uid()` em
  sala ativa) — o parâmetro do frontend é apenas ergonomia.
- Ressalva: a policy de UPDATE de `chat_rooms` da proposta limita
  `assigned_to`, mas não restringe transições de `status` nem outros campos;
  apertar isso exige conhecer as policies/grants reais (diagnóstico).

## 4. O que NÃO fazer

- Não aplicar a proposta de autoria como está em produção (ver §5).
- Não abrir SELECT para `anon` com `USING (true)` (enumeração de salas).
- Não confiar em `visitor_id`/`role`/`tenant_id` do corpo em nenhuma Edge.
- Não converter estados legados para `waiting` em massa.
- Não ligar o cliente ao caminho mediado antes da coluna + Edge deployados.

## 5. P3 — Reconciliação conjunta dos SQLs (achados)

Artefatos: `20261210000001_chat_rooms_add_missing_columns.sql`,
`20261211000001_chat_permissions.sql`,
`20261212000001_chat_authorship_rls.sql` (proposta, revisada nesta rodada).

| #   | Achado                                                                                                                                                          | Tratamento                                                                                                                                                                                              |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Membership: legado usa `tenant_memberships(user_id)`; CORE declara `person_id` via `people`                                                                     | Proposta falha explicitamente se `user_id` não existir; substituir pelo helper efetivo após diagnóstico (bloqueante)                                                                                    |
| 2   | Subqueries `EXISTS` em policies rodam com privilégios do invocante: anon sem SELECT em `chat_rooms` ⇒ `EXISTS` falso ⇒ insert do visitante negado (fail-closed) | Para o operador autenticado (member) funciona; para anon, o caminho correto é a Edge (Opção B) — proposta revisada com helper `SECURITY DEFINER` de leitura mínima e revogação de anon no estágio final |
| 3   | `chat_messages.tenant_id` pode não existir no schema real (contratos divergentes nos docs)                                                                      | Confirmar no diagnóstico; se ausente, payload do hook e policies mudam (isolamento só pela sala) — não aplicado                                                                                         |
| 4   | `visitor_token_hash` + `visitor_token_expires_at`: colunas novas necessárias ao desenho                                                                         | Seção adicionada à proposta (estágio, nullable) — salas legadas ficam sem token (visitante legado não acessa via Edge; só operador); matriz completa em `20261212000001_chat_compatibility_matrix.md`   |
| 5   | `CREATE INDEX` comum bloqueia escritas; tabelas de chat tendem a ser pequenas                                                                                   | Aceitável na aplicação gated; se a tabela crescer, usar `CONCURRENTLY` fora de transação                                                                                                                |
| 6   | Trigger: `CREATE OR REPLACE` troca `SECURITY DEFINER` legado por `INVOKER`                                                                                      | Intencional e seguro para `NEW.updated_at = now()`; confirmar no diagnóstico se outra função/triggers coexistem                                                                                         |
| 7   | Permissões: `ON CONFLICT (code)` pressupõe unique em `code`                                                                                                     | Padrão já usado por migrations posteriores no ambiente; confirmar no diagnóstico                                                                                                                        |
| 8   | Status `NOT VALID`: valores reais desconhecidos                                                                                                                 | Inspeção de dados separada e posterior ao contrato; remediar preservando negócio; só então `VALIDATE CONSTRAINT`                                                                                        |
| 9   | Policies legadas com outros nomes podem coexistir e somar permissões (OR entre policies permissivas)                                                            | Inventariar no diagnóstico e revogar/substituir explicitamente — policy nova não revoga legado sozinha                                                                                                  |
| 10  | Grants atuais de anon/authenticated desconhecidos                                                                                                               | Diagnóstico inclui grants por tabela/coluna; ajustar antes de revogar anon                                                                                                                              |

## 6. Sequência de aplicação (cada etapa com autorização própria)

Matriz de compatibilidade schema × contrato (checklist de evidências do
diagnóstico): `20261212000001_chat_compatibility_matrix.md` (proposta, ao
lado deste design).

1. Diagnóstico somente leitura (catálogo + valores de `status`).
2. Migrations `20261210000001` + `20261211000001`; grants de operador
   decididos; validar constraints quando os dados permitirem.
3. Coluna `visitor_token_hash` + geração do token em `create-chat-room`
   (Edge **e** `server.js`) + deploy de `chat-room-messages`.
4. Troca do cliente visitante para o caminho mediado (polling estágio 1).
5. Policies da proposta de autoria (helper + estágios) e revogação dos
   acessos anon diretos não mais necessários.
6. Homologação P4: 2 visitantes, 2 operadores, 2 tenants, acessos cruzados
   e disputa de sala, com evidência positiva e negativa por ator.

### Gate de transição — sem janela de bypass (etapas 3–5)

Não pode existir intervalo em que a Edge esteja disponível mas o acesso
direto de `anon` a `chat_rooms`/`chat_messages` ainda seja capaz de
contornar a validação do token — nem o inverso (revogar `anon` antes de o
caminho mediado estar provado). Sequência atômica exigida, em uma única
janela operacional monitorada:

1. **Pré-prova da Edge (anon direto ainda ativo):** colunas do token
   aplicadas; `create-chat-room` (Edge **e** `server.js`) gerando token;
   `chat-room-messages` deployada; smoke real ponta a ponta — criar sala,
   `GET`/`POST` pela Edge com token certo (201/200), token errado/expirado
   (401), troca do cliente visitante ligada em **staging** ou flag
   equivalente. Falhou aqui: não revogar nada; corrigir com o caminho
   direto ainda de pé.
2. **Aplicação única (transação da proposta):** policies/grants da proposta
   de autoria **com os `REVOKE` de `anon` do estágio 5b já descomentados
   dentro do mesmo `BEGIN`/`COMMIT`** — policies efetivas, grants efetivos
   e revogação direta passam a valer juntos, sem estado intermediário.
3. **Pós-prova imediata (mesma janela):** repetir o smoke pela Edge
   (positivo + negativos) **e** confirmar a negação do acesso direto `anon`
   via PostgREST (`chat_messages` INSERT/SELECT e `chat_rooms`
   SELECT/UPDATE negados), o caminho do operador autenticado intacto e a
   fila funcionando. Qualquer falha: rollback explícito da janela
   (re-grant) registrado como incidente — nunca deixar revogação sem
   caminho mediado provado.
4. Só então a etapa 6 (P4) é executada, com evidência por ator.
