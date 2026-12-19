# Registro da consolidação local na `main` — 2026-12-19

## Escopo

Registro dos commits locais feitos nesta continuação, com arquivos, evidências e
pendências. O trabalho permaneceu na `main`; não houve push, deploy, escrita no
Supabase nem execução de migration. O inventário de arquivos não rastreados foi
preservado e não foi usado `git add -A`.

## Commits desta continuação

### `babdc721` — `test(router): provide auth context in candidate fixture`

- **Arquivos:** `src/platform/router/ModuleRouter.navigation.test.tsx`.
- **Evidência:** teste focado do ModuleRouter, 4/4.
- **Pendência:** nenhuma para esse fixture; a aplicação real fornece o
  `AuthProvider` no nível raiz.

### `3c13ebbc` — `test(routing): make cinema assertion whitespace-insensitive`

- **Arquivos:** `src/__tests__/routing/cinema-first-paint.test.ts`.
- **Evidência:** teste focado de primeira pintura, 8/8. A implementação em
  `App.tsx` não foi alterada; a asserção passou a tolerar o JSX formatado em
  múltiplas linhas.
- **Pendência:** validação visual de produção continua dependente do ambiente
  publicado.

### `172d2586` — `fix(auth): require explicit tenant context for admin master`

- **Arquivos:** `src/contexts/AuthContext.tsx` e
  `src/contexts/AuthContext.handoff.test.tsx`.
- **Evidência:** cinco suítes de Auth/roteamento, 28/28; `npm.cmd run typecheck`
  exit 0; ESLint focalizado sem erros (avisos preexistentes).
- **Comportamento validado:** sem escolha explícita, Admin Master inicia no
  contexto global e não mantém permissões tenant-scoped; troca explícita é
  validada contra membership e continua após refresh.
- **Pendência:** comportamento remoto/RLS não foi alterado nem revalidado no
  banco.

### `81f3b163` — `feat(cms): use tenant data across content and SEO`

- **Arquivos:**

  ```text
  public/seo-inventory.csv
  scripts/seo-orchestrator.mjs
  src/__tests__/content/noticias-query-contract.test.ts
  src/__tests__/pages/BlogPost.test.tsx
  src/__tests__/seo/editorial-content-kind.test.ts
  src/__tests__/seo/jsonld-security.test.ts
  src/__tests__/seo/seo-generator-network-fail-closed.test.ts
  src/content/blog-cards.test.ts
  src/content/blog-cards.ts
  src/content/blog-posts.ts
  src/content/cms-blog-content.d.mts
  src/content/cms-blog-content.mjs
  src/content/cms-blog-content.test.ts
  src/content/cms-blog-content.ts
  src/content/cursos.ts
  src/content/noticias-externas.test.ts
  src/content/noticias-externas.ts
  src/content/noticias.ts
  src/modules/media/pages/CmsPage.tsx
  src/modules/media/pages/ManifestPage.tsx
  src/modules/media/pages/SeoPage.tsx
  src/modules/media/services/blog-cms-import.test.ts
  src/modules/media/services/blog-cms-import.ts
  src/modules/media/services/cms-content.repository.test.ts
  src/modules/media/services/cms-content.repository.ts
  src/modules/media/services/cms-status.test.ts
  src/modules/media/services/cms-status.ts
  src/pages/Blog.tsx
  src/pages/BlogPost.tsx
  src/pages/CursoDetalhe.tsx
  src/pages/Cursos.tsx
  src/pages/Noticias.tsx
  ```

- **Evidência:** após os hooks, 11 suítes/29 testes passaram; o worker de
  `BlogPost.test.tsx` teve um timeout de inicialização no lote e passou isolado
  com 9/9. Resultado combinado focado: 12 arquivos, 38 testes aprovados.
  `npm.cmd run typecheck` exit 0. `npm.cmd run build` exit 0: 85 URLs únicas,
  85 HTMLs prerenderizados, `seoIssues: []`. `npm.cmd run seo:validate` exit 0,
  85/85, zero erros e um aviso de homologação HTTP/visual de hospedagem.
- **Pendências:** o CMS remoto ainda não foi exercitado com uma sessão editorial
  autenticada; o outbox remoto não executa rebuild real. O conteúdo CMS remoto
  segue sem posts/categorias/cursos confirmados, conforme
  `CMS-SEO-RECONCILIATION-20261218.md`. O CSV versionado foi regenerado com
  novo `generated_at`; suas URLs continuam canônicas.

### `eb1a3b9e` — `db(migrations): track CMS SEO P0 migration snapshot`

- **Arquivo:**
  `supabase/migrations/20261218060158_cms_seo_p0_consolidated.sql`.
- **Auditoria:** SHA-256 local
  `ba383a5a0a74c1c41ac464da4937efd3c380f1b7434dadda6a608ccba52f405d`, igual
  ao hash de referência do registro CMS. O SQL foi lido e não contém chaves ou
  dados de produção.
- **Conflito documental:** o comentário inicial do SQL ainda chama o lote de
  “proposta local/sem aplicação”; a reconciliação CMS registra que a mesma
  versão/hash já consta como aplicada remotamente. Os bytes foram preservados
  para manter o hash; este commit apenas registra o snapshot no Git.
- **Pendência:** nenhuma migration foi executada nesta continuação. A auditoria
  das demais migrations locais continua separada.

## Regressões e testes globais

- A execução focada inicial identificou: 25 falhas repetidas do contrato Node
  de `create-chat-room` porque o loader de teste ainda não reconhece o import
  novo `./scripts/seo-rebuild-auth.mjs`; uma divergência real de contexto Auth
  (corrigida em `172d2586`); uma fixture sem `AuthProvider` (corrigida em
  `babdc721`); e uma asserção textual sensível à formatação (corrigida em
  `3c13ebbc`). O contrato Node `create-chat-room` passou depois com 50/50; isso
  corrige o harness local, não o endpoint Edge legado, que permanece conflitante
  com o schema remoto.
- A rodada Chat/Connect passou em 20 arquivos e 213 testes. O Inbox foi revisto
  após corrigir resultados tardios entre salas, deduplicação/falha de Realtime,
  drafts e envios concorrentes; a revisão final aprovou o escopo local.
- Após o hook do commit, uma repetição no pool padrão não iniciou workers e não
  executou testes. A mesma bateria focada de Connect passou em pool `threads`,
  um worker: 3 arquivos/9 testes. O hook `lint-staged` executou ESLint e
  Prettier com sucesso; `npm.cmd run typecheck` também passou.
- A execução global histórica registrada na reconciliação CMS informou 91
  falhas, 233 aprovações e 5 ignorados. Uma execução global posterior, com
  `--pool=threads --maxWorkers=1 --reporter=json`, terminou antes das correções
  focadas: 1.829 testes, 1.761 aprovados, 64 falhas e 4 ignorados; 3 arquivos
  `node:test` também foram reportados incorretamente pelo Vitest como “No test
  suite found”. O relatório bruto ficou em
  `.superpowers/sdd/2026-12-10-chat-ia-roteamento-humano-plan/vitest-full-2026-12-19.json`.
- **Classificação das 64 falhas dessa execução:** 39 pertenciam ao acervo,
  resolver e gate visual de Vagas (24 `vacancyMediaManifest`, 9 `vacancyVisual`,
  1 `image-resolver`, 4 `visual-integrity-gate`, 1 `vagas-assets`); nenhuma
  dessas superfícies foi alterada por causa do congelamento. Treze eram
  contratos de navegação/navbar (4 navbar-contract, 4 navbar-labels, 2 render e
  3 expectativas antigas de `/vagas` sem barra); as 3 expectativas canônicas
  foram corrigidas no commit `4aa052bb`, enquanto os 10 contratos visuais/render
  restantes continuam pendentes de revisão visual. Quatro eram fixtures de
  Faturamento sem `ToastProvider` (corrigidas); quatro eram smoke tests de rota
  pública (dois Vagas, Serviços e Suporte; pendentes); dois eram o ZIP de prompt
  interno copiado de `public/` para `dist/` (corrigidos); uma era uma regex de
  loading sensível à formatação (corrigida); uma falha de UTF-8 só ocorreu na
  execução global, pois o teste isolado passou 3/3. Esses são resultados da
  execução anterior às correções focadas; o total pós-correções **não foi
  medido**.
- Os 4 ignorados eram dois testes antigos de link da sidebar do portal e dois
  placeholders de navegação de candidato marcados como legacy/removidos.
- Os três arquivos Node (`cms-seo-p0-contract`, `prerender-public-seo` e
  `seo-rebuild-auth`) passaram com `node --test`: 12/12. O commit `4aa052bb`
  exclui-os do runner Vitest, mas os executa pelo wrapper de `npm run test:run`;
  não foram desabilitados.

## Chat/Connect — `6678713b`

- **Commit:** `6678713b` — `feat(connect): add gated internal inbox`.
- **Arquivos:** `src/App.tsx` e 11 arquivos em `src/modules/connect/`.
- **Escopo:** rota `/dashboard/inbox` protegida por `support_chat.queue.read`;
  feature `VITE_JSE_CONNECT_ENABLED` desativada por padrão. O seletor de sala
  descarta resultados antigos, limpa o estado anterior, mescla mensagens por
  ID, trata falhas Realtime e protege drafts de respostas tardias. O repositório
  deriva a identidade autenticada e escreve respostas do operador como
  `sender_type='agent'`.
- **Revisão/evidência:** re-review final aprovou a implementação local. Foram
  validados 20 arquivos/213 testes antes do hook; depois do hook, 3 arquivos/9
  testes passaram com um worker thread. Typecheck passou. `npm.cmd run build`
  terminou com exit 0: 85 URLs, 85 HTMLs pré-renderizados, zero erros SEO; houve
  um aviso de chunk JavaScript acima de 500 KB e avisos de imports estáticos e
  dinâmicos duplicados.
- **Gate de segurança:** a política remota ainda aceita `sender_type='user'` ou
  `'agent'` para participante; isso não distingue operador e não pode ser
  resolvido pelo frontend. As Edge Functions de Chat não estão implantadas.
  Não houve escrita no Supabase, migration nem deploy. Manter a feature flag
  desligada até revisão RLS autorizada e testes positivos/negativos no backend.
- **Vagas:** este commit não inclui wiring no widget público global nem arquivos
  do módulo protegido de Vagas. O wiring público que permanece modificado na
  worktree não foi incluído.

## Migrations aplicadas — snapshots reconciliados

- `55bb718f` registra 42 snapshots de hardening/segurança; `27086b59` registra
  10 snapshots de Chat, serviços, cursos e municípios. As 52 versões aparecem
  no registro remoto e os conteúdos locais foram comparados individualmente
  com `supabase_migrations.schema_migrations` (44 igualdade MD5 bruta, 8
  igualdade MD5 após normalização da lista remota de statements).
- `48277497` alinhou o snapshot já aplicado de `legal_acceptances` à fonte
  remota, removendo somente uma linha em branco. A cópia duplicada da raiz foi
  preservada. O CMS `20261218060158` segue rastreado em `eb1a3b9e` com SHA-256
  confirmado no registro CMS.
- Permanecem fora dos commits as migrations locais sem versão aplicada
  (`20261113000002_rh_3_1_schema_alignment` e
  `20261213000001_admin_tenant_management`) e a exclusão preexistente de
  `20261113000001_rh_3_1_schema_alignment`; nenhuma foi executada ou restaurada.
  O inventário individual e as evidências estão em
  [AUDITORIA_MIGRATIONS_2026-12-19.md](./AUDITORIA_MIGRATIONS_2026-12-19.md).

## Suíte e regressões — `4aa052bb`

- **Commit:** `4aa052bb` — `test: stabilize suite runner and regression fixtures`.
- **Arquivos:** `package.json` (somente `test:run`), `scripts/run-tests.mjs`,
  `vitest.config.ts` e testes de artefatos públicos, navegação canônica,
  Faturamento e loading. A dependência `kilocode` preexistente permaneceu fora
  do commit.
- **Correções confirmadas:** o runner chama Vitest e depois `node --test`, sem
  deixar de executar o segundo runner quando o primeiro falha; a navegação
  continua canônica com barra final; os fixtures de Faturamento reproduzem o
  `ToastProvider` real da aplicação; a asserção de loading tolera JSX
  multiline; a varredura de artefatos usa `Dirent` e mantém cobertura de ZIP,
  PDF e Markdown sem estourar o timeout.
- **Validação pós-correção:** `npm.cmd run test:run -- --pool=threads
--maxWorkers=1` nos cinco arquivos afetados passou com 35/35 testes; o runner
  Node passou 12/12. Typecheck passou. Verificações isoladas adicionais:
  Connect 9/9; navegação 17/17; Faturamento 5/5; loading 7/7; UTF-8 3/3;
  artefatos públicos 3/3.
- **Artefato interno:** o ZIP ignorado pelo Git
  `JSE_FALLBACK_CARD_HERO_GALERIA_PROMPT_M1.zip` saiu de `public/images/` e foi
  preservado em `_work/media-recovery/`, SHA-256
  `BF4D9FD76B160CE54D77F1C22959E3926C8DE4C2ACDE329A3156F157BFC33CEB`; a cópia
  gerada correspondente em `dist/` foi removida. Não houve perda de bytes nem
  arquivo de Vagas alterado.

## Estado operacional

- Na checagem após `48277497` e antes deste registro, `main` estava 79 commits à
  frente e 1 atrás de `origin/main`; não houve fetch/rebase/merge nem push.
- A migration CMS acima foi registrada localmente; ela já constava como aplicada
  remotamente por ação externa (o agente não executou SQL). A migration local
  `resolve_page_template` também permanece sem aplicação remota.
- `server.js`/callback SEO, widgets Chat públicos, MIDAS, imagens de Vagas,
  as duas migrations sem status aplicado e demais arquivos não rastreados
  continuam fora dos commits.
  O build regenerou `public/seo-inventory.csv` apenas com novo `generated_at`;
  essa alteração não foi staged. Nada foi apagado ou restaurado.
- Footer público e arquivos congelados de Vagas não foram alterados nos commits
  desta continuação.
