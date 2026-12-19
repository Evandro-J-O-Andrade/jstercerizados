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
  `3c13ebbc`). O Chat foi deixado para a etapa posterior à consolidação, como
  solicitado.
- A execução global anterior registrada na reconciliação CMS informou 91
  falhas, 233 aprovações e 5 ignorados. Nesta continuação, uma nova execução
  global com reporter JSON não concluiu após cerca de nove minutos; foi
  interrompida sem relatório final. Portanto o total global **atual não está
  medido** e o projeto não deve ser declarado verde.
- O teste de encoding UTF-8 passou isoladamente; timeouts em execução global
  permanecem classificados como instabilidade de worker até investigação
  própria.

## Estado operacional

- No último `git status`, `main` estava à frente de `origin/main` e também um
  commit atrás; não houve fetch/rebase/merge nem push.
- A migration CMS acima foi registrada, não aplicada pelo agente. A migration
  local `resolve_page_template` também permanece sem aplicação remota.
- `server.js`/callback SEO, Chat/Inbox, MIDAS, imagens de Vagas, outras
  migrations e os demais arquivos não rastreados ficaram fora destes commits.
  Nada foi apagado ou restaurado.
- Footer público e arquivos congelados de Vagas não foram alterados por estes
  cinco commits.
