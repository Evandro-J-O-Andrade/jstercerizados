# Revisão Bill — CMS/SEO P0

**Projeto:** J&S Empregos LTDA  
**Pacote:** `JSE-CMS-REVISAO.zip`  
**Escopo:** revisão local; nenhuma migration remota, push ou deploy.

## Integridade do pacote

O pacote contém 24 arquivos e inclui `SHA256SUMS`, proposta SQL, README,
documentação AppSec, relatório JSON, evidências RED/GREEN e testes SQL/JSON/E2E.
Os hashes do pacote foram verificados no diretório temporário de execução.

## Testes reproduzidos

- Laboratório SQL/PGlite: **66/66**.
- Segurança JSON/JSON-LD: **12/12**.
- HTTP staging: não executado; gate de ambiente passou sem configuração.
- Browser/HttpOnly/CSRF: não executado; requer BFF e staging HTTPS descartável.

Os testes locais não equivalem à homologação do PostgreSQL hospedado, PostgREST,
frontend completo ou worker de produção.

## Comparação com a proposta anterior

O SQL do Bill é a referência de segurança mais completa para revisão porque:

- cria `cms_internal` fora do schema público para os helpers;
- deriva autoria pela sessão e verifica pessoa, membership, tenant, papel e expiração;
- adiciona FK composta de categoria por `(category_id, tenant_id)`;
- impede reparenting de posts, categorias e cursos;
- separa CRUD de `publish`;
- reutiliza `domain_events` e o trigger/outbox existentes;
- falha fechado quando o catálogo já possui dados ou o schema diverge.

A proposta anterior do Codex continua preservada em
`supabase/proposals/20261217093000_cms_seo_p0_consolidated.sql`, mas não deve ser
aplicada junto com a proposta do Bill. As duas não são migrations cumulativas.

## Integração local realizada

O pipeline existente agora reconhece `content_kind` para conteúdo remoto:

- `ARTICLE` mantém `/blog/:slug`;
- `NEWS` gera `/noticias/:slug`;
- JSON-LD usa `BlogPosting` para artigos e `NewsArticle` para notícias;
- Blog, Jornal, BlogPost, sitemap e prerender não duplicam NEWS como artigo;
- enquanto a coluna não existir no alvo, os leitores usam fallback legado ARTICLE
  ou mantêm o Jornal vazio de forma fail-closed.

Teste adicionado: `src/__tests__/seo/editorial-content-kind.test.ts`.

## Bloqueios reais

1. O SQL do Bill ainda precisa de revisão/aplicação controlada em staging fiel.
2. O worker que consome outbox e executa rebuild SEO não foi comprovado como I/O
   real; eventos no banco não são deploy nem prerender automático.
3. HttpOnly/Secure/SameSite/CSRF exigem BFF same-origin e E2E de navegador; não
   podem ser resolvidos apenas por SQL.
4. As views regionais `SECURITY DEFINER` permanecem sem alteração e exigem revisão
   separada para não quebrar o catálogo público.
5. A redução dos campos expostos pela leitura pública de `blog_posts` ainda exige
   compatibilidade com os consumidores atuais.

## Preservação

Não foram alterados Auth, CORE, RBAC remoto, migrations regionais, MIDAS, Vagas,
Footer, Chat ou Inbox. Não foram criados conteúdos ou cursos fictícios.

## Adendo de estado — 2026-12-18

Após esta revisão, o Bill aplicou a migration e publicou os 18 vínculos regionais. Este documento permanece como histórico da revisão anterior; o estado atual, o hash canônico confirmado, o rebuild local e os bloqueios reais estão em [CMS-SEO-RECONCILIATION-20261218.md](./CMS-SEO-RECONCILIATION-20261218.md).
