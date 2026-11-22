# PROMPT MASTER — J&S EMPREGOS — MAPEAR E INTEGRAR TODAS AS IMAGENS

## Mandato e escopo
Você está no projeto J&S Empregos. Receba `JSE_PACOTE_MESTRE_MIDIAS_MAPEAMENTO_2026-11-20.zip`. **Primeira obrigação: localizar o ZIP exato informado pelo usuário (pedir caminho apenas se não estiver acessível), extrair em pasta TEMPORÁRIA, ler integralmente `LEIA_PRIMEIRO.md`, `INVENTARIO_40_ASSETS.csv`, os dois manifests, os dois LEIA_PRIMEIRO originais, os prompts dos dois pacotes e as duas referências visuais.** Registre os caminhos verificados e total de arquivos. Não alegar integração sem fazê-la e testá-la. Não considerar imagem decorativa com texto impressa na fotografia uma mídia publicável.

## 0. Segurança do trabalho concorrente
- Executar `git status --short`, obter branch/HEAD e verificar processos/agentes concorrentes antes de alterar qualquer arquivo.
- Não executar reset/revert/checkout massivo, não sobrescrever alterações locais, não modificar Supabase remoto, não fazer push/deploy.
- Ler arquitetura e componentes canônicos antes de aplicar mudanças.
- Se houver conflitos de edição, isolar mudanças, registrar bloqueio e não competir pela mesma árvore.

## 1. Descobrir realidade de Git e banco
- Inventariar as 20 vagas publicadas REAIS, slugs, id UUID, status, tenant, confidencialidade, cargo, localização, empresa publicável e categoria efetiva. Usar schema real e consultas SELECT de mínimo privilégio, jamais expor dados pessoais em relatório.
- Na verificação anterior, `public.media_assets` **existia** e continha 26 registros, 25 `entity_type=company` e 1 `entity_type=job`; confira novamente, não recrie a tabela e não crie catálogo concorrente.
- Verificar `src/components/vagas/vacancyVisual.ts`, `VacancyCard.tsx`, `src/pages/Vagas.tsx`, `src/pages/VagaDetalhe.tsx`, `src/config/mediaCatalog.ts` e localização real de outros arquivos (se mudaram, descobrir caminhos, não recriar cegamente).
- Conferir `media_assets`, bucket `bunker`, contrato local de serviço e permissões antes de propor persistência.

## 2. Matriz obrigatória 20 vagas × 4 usos
Criar `docs/inventory/matriz-midia-vagas-final.csv` e `.md` com uma linha por vaga e colunas: `job_id`, `slug`, `cargo`, `categoria`, `company_visibility`, `card_asset`, `hero_asset`, `insider_assets`, `sidebar_asset`, `origin(stage/CM S)`, `status_publicacao`, `fallback_reason`, `alt_card`, `alt_hero`, `http_status`, `naturalWidth`, `screenshot_reference`. A matriz deve usar o resolver canônico real e dados do banco; não reimplementar heurística em script paralelo.
- Prioridade: mídia real específica **autorizada** > ilustração específica da profissão revisada > categoria revisada > fallback neutro. Mídias de empresa confidencial não podem revelar nome/logo ou instalações.
- Não usar laminação para tecnologia, RH, compras, expedição ou qualquer profissão incompatível.
- Não tratar um arquivo chamado `hero` como se necessariamente servisse como card. Não usar banners horizontais em molduras quadradas.
- 15 arquivos Stage 02 com `BLOQUEADO_PREVIA_BAIXA_RESOLUCAO` são PROIBIDOS para renderização pública, inclusive após upscaling automático; documentar necessidades de substituição.
- Os 5 de Administrativo e os 20 de Stage 01 são CANDIDATOS à revisão, não liberação automática. Checar artefatos/textos, dimensões, hash, qualidade, EPI correto, ângulo focal, repetição e contexto.
- Produzir relatório de fotos idênticas ou quase idênticas por hash e semelhança perceptual; agrupar por fonte para evitar falsas contagens de cobertura.

## 3. Implementação da referência visual, sem reconstrução
A referência aprovada tem DOIS layouts:
A. `/vagas`: navbar aprovada + banner editorial, CTAs HTML, busca funcional, filtros, destaques e todas as vagas, sidebar direita com Banco de Talentos, divulgação de vagas e conteúdos, footer real. Não usar o mosaico inferior de `Stages` do mockup como seção pública do site.
B. `/vagas/:slug`: banner horizontal da profissão com título e metadados reais HTML, body de descrição/responsabilidades/requisitos/benefícios/processo seletivo, sidebar direita com candidatura e empresa **somente quando autorizada**, galeria Insider real ou ilustrativa corretamente rotulada, footer institucional. Não reutilizar foto vertical emoldurada do card como hero. Não inventar benefícios ou prazos.
- Home: só evoluir seção `Vagas em Destaque`, exibindo profissão antes da empresa e reaproveitando componentes/consulta canônicos. Preservar hero cinematográfico Home sem alterações.
- Navbar: preservar ícones, links, dropdowns e submenus; modos progressivos ícones+texto → ícones acessíveis → hamburger sem overflow, testar ações reais.
- Heroes das páginas públicas internas: medir `/empresas` como referência de altura em cada breakpoint; criar contrato canônico sem alterar hero da Home e sem espaços vazios indevidos.
- Usar CSS/TSX existente e evitar cópias de Navbar, Footer, catálogo e resolver.

## 4. SEO técnico de imagens e vagas
- Nomes de arquivos ASCII/hífens, sem strings decorativas ou dados sigilosos. Texto dentro do HTML/TSX, não na fotografia.
- `alt` contextual descreve o conteúdo real visível da imagem, sem keyword stuffing, sem repetir o título H1 e sem alegar que ilustrativos são instalações reais. Imagens puramente decorativas `alt=""`; não criar `title` redundante indiscriminadamente.
- Dimensões width/height ou aspect ratio para evitar CLS, `srcset/sizes` quando útil, lazy loading para fora da dobra, `fetchpriority=high` somente no LCP relevante, compressão WebP/AVIF com qualidade visual validada.
- Rotas públicas com URLs estáveis e rastreáveis, metadados canonical/og:image, sitemap com imagens quando fizer sentido, JSON-LD `JobPosting` baseado APENAS em dados publicados; respeito a confidencialidade e validade da vaga.
- `robots.txt` e HTTP status não podem impedir o rastreamento de imagens públicas. SEO não garante indexação no Google.
- Não editar slug diretamente no banco sem plano de redirects 301/308, conflitos, sitemap, canonical e testes.

## 5. Critérios de aceite e provas
- Apresentar contagem detalhada 40 assets, 20 Stage 01, 5 Stage 02 candidatos, 15 Stage 02 bloqueados. Fornecer todas as dimensões, SHA e motivos de escolha/rejeição.
- Screenshot REAL em desktop 1366/1920, tablet 768 e mobile 390 para `/vagas`, `/vagas/auxiliar-de-laminacao-poa` (ou slug canônico real), vaga confidencial e Home. Dark/light. Comparar com referências.
- Testar 20 cards, nav/CTA/dropdowns, filtros, candidaturas existentes sem dados de produção mutados, alt, GET 200, `img.naturalWidth>0`, `currentSrc`, SEO, overflow visual inclusive elementos internos, CLS, contraste, acessibilidade.
- `tsc`, `eslint`, `vitest`, build, Playwright, SEO validate/audit; falhas anteriores de `/servicos` e RLS `/cursos` devem ser registradas e não mascaradas.
- Se a implementação ficar bloqueada por imagem proibida ou ausência de arquivo, entregar matriz e fallback identificado, não promover preview inadequada para simular cobertura completa.
- Sem push/deploy, sem SQL remoto de escrita, sem alterações RLS, sem commit automático em arquivos de outros agentes. Entregar diff, testes, screenshots, pendências e motivo de cada exceção.

## Agentes (se disponíveis)
1. Auditor Read-only: Git/DB/matriz com provas.
2. Media Curator: ZIP, hashes, dimensões, classificação, deduplicação.
3. Frontend Engineer: UI/UX e resolver sem duplicação.
4. SEO/A11y: semântica, imagem, JobPosting, canonical, performance.
5. QA visual: Playwright e comparações.
Agentes não devem editar os mesmos arquivos simultaneamente; auditoria primeiro, implementação depois, QA por último.

## Entrega imediata inicial obrigatória
Antes de implementar, devolva: ZIP encontrado, lista de arquivos extraídos, matriz preliminar das 20 vagas, número real de mídias aprováveis por categoria, caminhos de arquivos canônicos e divergências entre projeto e banco. Depois execute o escopo autorizado, sem parar na proposta genérica.
