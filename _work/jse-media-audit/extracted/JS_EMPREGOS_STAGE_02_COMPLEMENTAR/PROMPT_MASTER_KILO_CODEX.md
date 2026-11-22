# PROMPT MASTER — J&S EMPREGOS | STAGE 02
## Execução orientada por evidência: 20 vagas reais, acervo visual, Home, /vagas, /vagas/:slug, SEO e CMS

**INSTRUÇÃO DE PRIORIDADE MÁXIMA:** PRESERVAR O QUE JÁ ESTÁ BOM. Não reconstruir a Home, navbar, footer, candidaturas, auth, CRUD, células, SEO, resolver de mídia nem o banco. Não alterar remotamente GitHub, Supabase ou produção; executar inspeções read-only e alterações **apenas locais** em uma branch de trabalho, sem sobrescrever arquivos de outras sessões. Exigir aprovação para push, deploy, migrations, RLS e commits se não estiverem expressamente autorizados no momento da execução.

## Evidência atual do banco (consulta read-only em 19/11/2026)
- Supabase projeto `js-empregos` (`okxqfyoqbhcmflpurfrw`): **20** linhas de `public.jobs` com `status='published'`.
- `public.media_assets` **EXISTE**. Possui **26** registros: 25 `entity_type=company` e um `entity_type=job`. Relatório local anterior disse que não existia: tratar como divergência entre estados e ambientes, não como motivo para criar outra tabela.
- O repositório conectado via GitHub não ficou acessível nesta sessão; o executor deve conferir a branch **local** e seus 28 commits não enviados antes de qualquer trabalho. Verificar `git status`, `git diff`, `git log` e arquivos em edição concorrente. Não executar `git reset --hard`, `git clean`, `git pull --rebase` em árvore suja ou comandos destrutivos.
- O banco é fonte da verdade para os registros; conferir acesso público/escopo/tenant e regras de confidencialidade, não criar vagas nem dados ilustrativos.

### Lista de vagas publicadas (confirmadas no banco; não substituir por mocks)
1. `auxiliar-de-laminacao-poa-2026-11` — Auxiliar de Laminação — Poá
2. `auxiliar-de-producao-oportunidade-3` — Auxiliar de Produção — Arujá
3. `consultor-de-vendas-hibrido` — Consultor de Vendas — São Paulo
4. `assistente-administrativo-remoto` — Assistente Administrativo — São Paulo
5. `auxiliar-de-producao-oportunidade-2` — Auxiliar de Produção — Arujá
6. `analista-de-sistemas-sr` — Analista de Sistemas Sênior — São Paulo
7. `analista-de-rh` — Analista de RH — São Paulo
8. `desenvolvedor-react` — Desenvolvedor React — São Paulo
9. `auxiliar-de-producao-oportunidade-1` — Auxiliar de Produção — Arujá
10. `auxiliar-de-expedicao` — Auxiliar de expedição — Arujá
11. `auxiliar-administrativo` — Auxiliar administrativo — Arujá
12. `lider-de-producao` — Líder de produção — Arujá
13. `assistente-de-compras` — Assistente de compras — Arujá
14. `mecanico-industrial` — Mecânico industrial — Arujá
15. `eletricista-de-instalacao` — Eletricista de instalação — Arujá
16. `auxiliar-de-marcenaria` — Auxiliar de marcenaria — Arujá
17. `auxiliar-de-limpeza` — Auxiliar de Limpeza — Arujá
18. `pintor-i` — Pintor I — Arujá
19. `ajudante-geral` — Ajudante geral — Arujá
20. `analista-rh-folha-de-pagamento` — Analista de RH - Folha de Pagamento — Arujá

## Mídia — pacotes e qualidade
- Stage 01: `JS_EMPREGOS_STAGE_01_20_IMAGENS_E_PROMPT.zip`: 20 WebP e manifesto; integrar/validar cada arquivo contra sua finalidade. NÃO contar 20 vagas como evidência de integração de 20 WebP.
- Stage 02: `JS_EMPREGOS_STAGE_02_COMPLEMENTAR.zip`: 20 WebP categorizados (`card`, `banner`, `sidebar`, `insider-01`, `insider-02`) + manifesto e CSV de alt text.
- **BLOQUEIO DE PUBLICAÇÃO:** Stage 02 contém apenas **5 derivados publicáveis para Administrativo**, baseados em uma fotografia original gerada de alta resolução. Os **15 arquivos de Atendimento, Tecnologia e Logística são PRÉVIAS TÉCNICAS**, recortadas de uma montagem; **NÃO PUBLICAR em produção, não usar como hero definitivo, não considerar homologados**. O manifesto traz `approved_for_publication=false`. Produzir/requisitar fotografias originais em alta resolução dessas três categorias antes da homologação. Não tentar disfarçar baixa resolução ampliando pixels. Não afirmar entrega completa do acervo.
- Uma mesma foto reenquadrada não equivale a fotografias exclusivas de ambientes, equipes ou processos. Para `insider`, usar fotografias distintas quando aprovadas; caso contrário ocultar galeria ou usar acervo de categoria já aprovado.
- Sem texto, título, logo, benefício, telefone ou salário gravado nas fotografias. Renderizar tudo em TSX com HTML semântico.

## STAGE A — Diagnóstico diferencial e preservação (obrigatório ANTES de editar)
Mapear rotas, arquivos, fluxos, testes e estado de trabalho local: `src/pages/Vagas.tsx`, `src/pages/VagaDetalhe.tsx`, `src/components/vagas/VacancyCard.tsx`, `src/components/vagas/vacancyVisual.ts`, Home seção Vagas em Destaque, hooks/repositories/jobs, rotas/SEO/prerender, CMS/Bunker/`media_assets`. Usar os caminhos reais constatados; não presumir que todos existam. Identificar o melhor do layout atual e preservar sem refatorações cosméticas globais. Gerar matriz antes/depois: item, evidência, mudança mínima, risco, regressão.

## STAGE B — Layout conforme referência aprovada `Redesign do Portal J&S Empregos(2).png`
**`/vagas`:** navbar atual; hero horizontal, CTA e H1; busca por título/localização, filtros reais; cards fotográficos; listagem paginada de vagas publicadas; **sidebar direita** com Banco de Talentos, Para Empresas e Conteúdos de Carreira; footer atual em largura 100%; design dark/light, mobile sem overflow.
**`/vagas/:slug`:** mini landing pública completa, UM template dinâmico para todos os 20 slugs; hero horizontal distinto da foto do card; breadcrumb, H1, cidade, modalidade, contrato real; **body com coluna principal (descrição, responsabilidades, requisitos, benefícios, processo seletivo) + sidebar direita (candidatura, empresa SE autorizada, dados confirmados, compartilhamento)**; galeria Insider com imagens pertinentes e honestamente rotuladas como ilustrativas quando não forem fotos reais da contratante; footer único. Não copiar literalmente valores demonstrativos da referência visual.
**Home:** conservar hero e composição cinematográfica existente; modificar somente a seção de vagas em destaque para destacar **profissão/vaga**, não marca do empregador. A empresa aparecerá somente quando pública e autorizada. Usar mesmos dados/resolver/card ou variação do componente canônico. Evitar três fontes divergentes de dados.

## STAGE C — Resolver de mídia e contrato de publicação
Usar `vacancyVisual.ts` como resolver canônico até inventário provar migração superior já existente. Checar em ordem: mídia de vaga aprovada/publicada e permitida pelo tenant → mídia institucional da empresa divulgável quando adequada → fotografia de categoria aprovada → fallback institucional. Nunca exibir mídia `approved_for_publication=false`. `media_assets` já existe no Supabase consultado; não recriar! Confirmar bucket real, relacionamentos, RLS, colunas e contrato antes de propor mudança. Se necessário, preparar apenas proposta de migration separada, **NÃO EXECUTAR**.
Construir `media-manifest` com caminho, finalidade, proprietário/tenant quando aplicável, slug(s), uso permitido, alt-text contextual, isIllustrative, hash SHA-256, dimensões nativas, status editorial, fallback, focal point; não usar slug como FK primária. Preservar sigilo de vaga confidencial. Fotos não autorizadas de empresa não podem aparecer em vaga confidencial.

## STAGE D — SEO técnico, semântica e Google Images
HTML/React legível e indexável; usar H1 único, H2/H3 estruturados, links internos reais, breadcrumbs com BreadcrumbList; `<img>` com `width`, `height`, `srcset/sizes` corretos, WebP, loading lazy apenas fora do LCP, `fetchpriority=high` no LCP, alt descritivo e natural sobre o conteúdo visual (não keyword stuffing, não repetir título de toda a vaga em cada foto), `figcaption` quando editorialmente adequado; decorative => alt="". Imagens públicas indexáveis em URLs HTTP 200, sem autenticação nem robots bloqueando, evitar `blob:` e URLs assinadas expiráveis no conteúdo SEO. Metadata por slug: title, meta description, canonical absoluto, OpenGraph/Twitter imagem horizontal real; sitemap somente vagas publicadas/indexáveis; lastmod de atualização real. JSON-LD `JobPosting` com title, description, datePosted, validThrough somente se existir, employmentType, jobLocation/remote correto, hiringOrganization somente se autorizado e real, baseSalary apenas quando confirmado. Remover schema de vagas expiradas/fechadas conforme política e documentação Google. Nem uma imagem garante indexação ou ranking; validar Search Console após publicação.
Slugs: mapear colisões e backlinks antes de renomear; preservar as URLs atuais até haver plano seguro de redirects permanentes 301/308, canonical e migração, sem alteração remota nesta fase.

## STAGE E — Acessibilidade, performance e segurança
Layouts 390, 768, 1366, 1920; dark/light; contraste WCAG, foco e teclado, menu e formulários, target size, modal, imagens sem crop facial/EPI, `object-position` definido. WebP originais comprimidos, evitar imagens enormes no card, controlar LCP/CLS, fontes e JS. Proteção do upload de currículo privado; nenhuma URL pública de documentos, sem service-role no frontend, preservar RLS, escopo tenant e confidencialidade. Não inventar salários, datas, benefícios ou etapas da contratação.

## STAGE F — QA/Gates
Rodar `tsc --noEmit`, ESLint, Vitest, build, Playwright, seo:validate/audit e demais scripts existentes. Se algum script não existir, documentar; não inventar resultados. Playwright: `/`, `/vagas`, slug laminação, slug administrativo, slug confidencial, cards relacionados; image `currentSrc`, `naturalWidth`, status HTTP, dimensões, sem 404, rotas/filtros/CTAs/formulários, redirecionamentos se implementados. Registrar falha pré-existente em `/servicos` e 401 `/cursos` sem editar arquivos concorrentes e sem abrir RLS anon por conveniência. Screenshots antes/depois reais em 4 larguras dark/light; comparação visual com referência. Mostrar matriz de 20 vagas x card/hero/sidebar/insider e inventário de assets incorporados. Distinguir "código pronto", "mídia disponível", "render validado" e "SEO testado".

## Agentes especializados (delegar SE ambiente suportar; senão executar sequencialmente)
**Agente 1 — Inventário DB/Git (read-only):** matrizes jobs ↔ images ↔ slugs, RBAC, CMS; nenhuma escrita. Entrega JSON+MD.
**Agente 2 — Curadoria/Mídia:** validar originais, textos impressos, crop, qualidade nativa, hashes, permissões, alt. Bloquear os 15 previews Stage 02. Entrega mídia aprovada e manifest.
**Agente 3 — UI/UX Frontend:** implementar `/vagas`, mini landing e Home com componentes reutilizáveis, mantendo identidade/fluxos.
**Agente 4 — SEO/Accessibility:** canonical, metadata, Schema, sitemap, Google Images, desempenho e WCAG.
**Agente 5 — QA/AppSec:** Playwright, builds, evidências, privacidade, RLS, tenant e regressões.
Regras de paralelismo: agentes NÃO editam mesmo arquivo simultaneamente. Um único integrador revisa merges locais. Agentes só podem consultar banco remotamente em leitura. Toda atividade tem evidência, responsável, arquivos e gate.

## Entrega obrigatória / critério de aceite
- Relatório do que já estava bom e foi preservado; git diff e arquivos editados.
- Matriz de **20 vagas reais** com imagens aprovadas por finalidade; contagem de arquivos **não é** contagem de vagas.
- Lista explícita das 15 prévias inadequadas e faltantes até produção de fotos originais; **não chamar Stage 02 de 100% homologado**.
- URL da vaga de laminação e screenshots de hero, body, sidebar, Insider e footer.
- Home com vaga como protagonista (empresa secundária), `/vagas` com sidebar e cards, todos os slugs em template reutilizável.
- Provas de `currentSrc`/`naturalWidth`/HTTP e SEO schema, imagem indexável.
- Testes executados, falhas pré-existentes isoladas e riscos.
- Nenhum push, deploy, escrita SQL, storage remoto ou RLS/grant sem nova autorização explícita. Sem commits em arquivos concorrentes não reconciliados.
