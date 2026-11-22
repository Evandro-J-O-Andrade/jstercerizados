# J&S EMPREGOS — GATE VISUAL P0/P1 — EXECUÇÃO, NÃO RECONSTRUÇÃO

## Instrução ao Codex/Kilo

Você deve IMPLEMENTAR correções concretas no repositório local, com evidência visual, sem reescrever funcionalidades maduras. O proprietário **aprovou** os arquivos `Redesign do Portal J&S Empregos(3).png` (desktop) e `Redesign do Portal J&S Empregos - Copia.png` (referência detalhada de slug). Use essas imagens como **contrato de composição visual** para `/vagas` (painel esquerdo do redesign) e `/vagas/:slug` (painel direito). Screenshot do sistema atual NÃO é referência de aceite.

### Fontes obrigatórias (antes de editar)

1. Localize fisicamente os arquivos de referência e os ZIPs **no workspace e anexos acessíveis ao agente**; não afirme que leu o pacote sem listar seus arquivos reais, tamanho e SHA-256. Se o ZIP não estiver acessível, registre bloqueio e peça que seja disponibilizado na workspace; **não invente nomes ou use imagens genéricas repetidas como substituição**.
2. `JS_EMPREGOS_STAGE_01_20_IMAGENS_E_PROMPT.zip`: 20 WebP, `media-manifest.json`, `LEIA_PRIMEIRO.txt`, `PROMPT_KILO_CODEX_STAGE_01.md`.
3. `JS_EMPREGOS_STAGE_02_COMPLEMENTAR.zip`: 20 WebP, `media-manifest.json`, `ALT_TEXT_E_USO.csv`, `LEIA_PRIMEIRO.md`, `PROMPT_MASTER_KILO_CODEX.md`. **O Stage 02 contém prévias de baixa resolução: BLOQUEAR sua publicação quando `publication_ready`/qualidade indicar restrição; não ampliar recortes como banners finais.**
4. Auditar `src/pages/Vagas.tsx`, `src/pages/VagaDetalhe.tsx`, `src/components/vagas/VacancyCard.tsx`, `src/components/vagas/vacancyVisual.ts`, `src/components/layout/Navbar.tsx`, os CSS/Tailwind reais e serviços/hook de vagas. Os caminhos podem diferir: confirme em vez de criar duplicatas.
5. Inventariar a situação Git (branch, uncommitted changes, arquivos concorrentes), rotas, 20 vagas reais publicadas, imagens públicas e resolução do CMS. Comparar sempre com a implementação local, pois 28+ commits podem não estar em `origin/main`.

## Gate A — Navbar P0, sem regressão

- Fonte canônica única de itens, permissões e submenus. Não remover dropdowns, sublinks, theme toggle, cadastrar currículo, entrar, logo ou ícones aprovados.
- Três modos progressivos: textos+ícones (espaço suficiente) → apenas ícones com `aria-label` e tooltip (espaço médio) → hamburger com drawer e **todos os links e sublinks** (espaço insuficiente). Não depender de breakpoint arbitrário que permita colisão. Não usar `overflow-x-hidden` para disfarçar problema.
- Fazer medições reais de `getBoundingClientRect()` de todos os itens da navbar e viewport, incluindo dropdown aberto, em 320, 360, 390, 430, 768, 900, 1023, 1024, 1280, 1359, 1360, 1366, 1440, 1536 e 1920px. Validar light/dark, zoom 200%, teclado e toque.
- Verificar containers queries: o elemento com `container-type` deve ser ancestral dos descendentes condicionados. Não mudar alinhamento para `max-w-7xl` sem necessidade, nem quebrar navbar em duas linhas.

## Gate B — Hero global de páginas internas

- Medir a altura renderizada da **página `/empresas`**, por breakpoint. Essa é a única referência para altura dos **heroes internos** `/vagas`, `/servicos`, `/cursos`, `/blog`, `/empresas/conteudos` e `/vagas/:slug` quando aplicável.
- Contrato global reutilizável, com tokens por breakpoint/altura mínima e escape para conteúdo maior, reduzindo padding e espaço superior excessivo. Hero deve iniciar logo após navbar, sem 'vazio' indevido.
- **NÃO alterar o hero cinematográfico da Home `/`**.
- Não padronizar card, galeria ou sidebar como se fossem heroes. Não modificar cor/layout aprovado de `/empresas`.

## Gate C — `/vagas` como painel ESQUERDO da referência aprovada

- Navbar existente; hero editorial horizontal sem moldura pequena, composição escura/dourada, título e texto em HTML, CTA para buscar vagas e cadastrar currículo; integrar busca funcional e filtros no fluxo do hero ou logo abaixo como na referência.
- Abaixo: "Vagas em Destaque" com **cards de profissões**, imagem própria por cargo/categoria, tags, local e CTA; seção "Todas as Vagas" alimentada pelo backend real; sidebar direita com Banco de Talentos, Divulgar Vaga e Conteúdos de Carreira. Footer institucional real, largura integral. Preservar contagem real (20 vagas publicadas no banco na consulta de 20/11/2026; a quantidade exibida deve sempre vir da consulta vigente).
- Não usar o mesmo banner institucional como foto de todas as vagas. Não usar 'imagem ilustrativa' repetida para laminação, produção, tecnologia e administrativo sem justificar fallback por categoria. Preferir ícone/fallback neutro à fotografia de profissão errada.
- Layout deve reproduzir **hierarquia e proporção da referência**: não basta trocar cores/cards. Não copiar dados fictícios do mockup.

## Gate D — `/vagas/:slug` como painel DIREITO da referência

- **Abandonar o layout atual de fotografia quadrada emoldurada à esquerda e título isolado à direita**.
- Hero verdadeiramente horizontal com foto profissional adequada (não a miniatura do card ampliada), breadcrumb, H1, dados permitidos, tags e CTA. Textos HTML/React sobrepostos ou em coluna editorial; banner com recorte focal apropriado.
- Body com coluna principal (Descrição, Responsabilidades, Requisitos, Benefícios, Processo Seletivo) e **sidebar direita** com Candidatar-se, empresa contratante quando autorizada, metadados reais, compartilhar e chamadas contextuais. Abaixo do body: galeria 'Conheça o ambiente de trabalho' / Insider, com cenas coerentes e legenda honesta 'Imagens ilustrativas' quando aplicável. Footer existente em largura total.
- Empresa (ex.: Abarca Móveis) associada por dado real e respeitando confidencialidade. Nunca mostrar imagens sintéticas como fotos reais de instalações ou colaboradores da empresa.
- O template é reutilizável para TODAS as vagas; nunca duplicar página TSX por slug. Testar uma identificada e uma confidencial. Não inventar salários, benefícios, contrato nem data; dados vazios devem ser ocultados com coerência. Slug curto somente após planejar redirecionamentos, canonical, sitemap e links legados; não modificar banco remoto.

## Gate E — Integração de mídias comprovada

- Extrair arquivos em diretório temporário, inventariar `zip_path`, dimensões, hash, peso, legibilidade, qualidade e copyright/proveniência. Reconciliar manifestos com o resolver existente `vacancyVisual.ts` e o catálogo CMS; **não criar segundo resolver nem duplicar assets**.
- Stage 01 contém, entre outros, `institucional/banner-vagas-profissionais.webp`, `auxiliar-de-laminacao/banner-auxiliar-de-laminacao.webp`, `auxiliar-de-laminacao/card-auxiliar-de-laminacao.webp`, `auxiliar-de-laminacao/insider-01-aplicacao-laminado.webp` até `insider-05-processo-laminacao.webp`, além de pares card/hero de portaria, recrutamento, facilities, produção e gestão. Usar nomes exatos do ZIP, não presumir que já estão no `public/`.
- Stage 02 inclui `images/administrativo/{card, banner, sidebar, insider-01, insider-02}-administrativo.webp` e equivalentes de `tecnologia`, `atendimento`, `logistica`. IMPORTANTE: somente publicar mídia de resolução e qualidade aprovadas; demais podem ser placeholders de desenvolvimento, sem indexação e sem serem vendidas como finais.
- Resolver por prioridade: (1) foto específica real/autorizada por vaga/empresa e CMS, (2) foto específica de profissão aprovada, (3) foto aprovada de categoria, (4) fallback institucional neutro. Para empresa confidencial, aplicar as regras de divulgação antes de escolher foto/logo/alt.
- **O banco real já possui `public.media_assets`** conforme leitura em 20/11/2026: 26 registros (25 `entity_type=company`, 1 `entity_type=job`). Reconfirmar schema/contagens na leitura local autorizada, pois relatório anterior disse equivocadamente que não existia. Não criar tabela nova nem alterar Supabase remoto.
- Matriz obrigatória por vaga `job_id/slug → card → hero → insider[] → sidebar media (se houver) → prioridade/origem → alt → atual carregamento → status pronto/bloqueado` com evidência de `currentSrc`, `naturalWidth > 0` e HTTP 200. Não declarar integração com base só em cópia do ZIP.
- **SEO**: nomes semânticos sem texto impresso, `alt` descritivo e não keyword stuffing; `width`/`height`, `srcset`/`sizes` quando disponíveis, WebP, `loading=lazy` fora do LCP, `fetchPriority=high` apenas imagem LCP da página, title/meta/OG quando pertinentes, imagem compartilhável/crawleável; JSON-LD `JobPosting` usando dados reais; canonicals e sitemap somente de URLs válidas. Google indexar não é garantido.

## Gate F — QA visual com aceitação objetiva

- Screenshots reais de `/vagas` topo + seção de cards + sidebar + footer, e de `/vagas/auxiliar-de-laminacao-poa` ou rota vigente topo + body + sidebar + Insider + footer; uma vaga confidencial e Home seção de vagas.
- Comparação lado a lado com `Redesign do Portal J&S Empregos(3).png` e `Redesign do Portal J&S Empregos - Copia.png` em 390, 768, 1366 e 1920; navbar em todas as larguras do Gate A. A referência visual define **composição**, não valores comerciais inventados.
- Validar sem screenshot falsa ou mock: URLs funcionais, dropdowns/submenus, filtros, CTAs, candidaturas, autenticação, responsividade, SEO, acessibilidade, light/dark e imagem sem crop indevido.
- Executar TypeScript, ESLint, build, Vitest, Playwright, seo:validate e seo:audit conforme scripts presentes; relatar falhas preexistentes sem alterar módulos sob edição concorrente (ex. `/servicos`).

## Governança e execução

Use, se disponíveis, agentes especializados, em sequência coordenada e arquivos não concorrentes: **(1) Auditor Git/DB read-only → (2) Curadoria Mídia & SEO → (3) Frontend/UI → (4) QA/AppSec**. O agente principal integra diff e valida; não deixar agentes alterarem o mesmo arquivo simultaneamente. Pode dividir as frentes, mas não permitir que mudanças em navbar destruam heros ou vice-versa.

**Proibido:** git reset/revert indiscriminado, push, deploy, migrations/SQL de escrita remota, modificar RLS, commits automáticos sem validação e remover código útil. Se ZIP/imagens não estiverem presentes no ambiente, declarar bloqueio objetivo, não substituí-los por repetição.

**Entrega final — gate de aceite:** apresentar (a) inventário comprovado dos ZIPs, (b) matriz 20 vagas/mídia, (c) medidas reais do hero de `/empresas` e equivalentes, (d) screenshots reais comparados à referência, (e) navbar sem overflow e com dropdowns, (f) `/vagas` + slug de laminação + slug confidencial com composição aprovada, (g) testes e diff, (h) pendências e garantias de não alteração remota. Não encerrar como “feito” se apenas navbar ou hero tiverem sido corrigidos. **Não avançar para novos stages antes desta homologação.**
