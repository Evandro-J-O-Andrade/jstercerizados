# /AGENTES — INTEGRAR O KIT EDITORIAL J&S NO CÓDIGO REAL

Repo original: `C:\NewWaveProjetos\jrtercerisados` | `main`

O usuário aprovou a composição do mockup como referência de interface. O resultado exigido são **páginas reais em React/TSX/CSS**; os arquivos de foto WebP não podem conter textos, títulos nem botões embutidos.

1. Ler as diretrizes `.kilo` e `AGENTS.md`, revisar componentes da worktree ATUAL e comparar com o kit fornecido antes de mesclar. A `main` local possui commits e alterações ainda não publicadas; não sobrescrever `Blog.tsx` ou outras páginas integralmente.
2. Integrar `EditorialPortal` ao `/blog` usando somente os seis artigos publicados reais existentes e os filtros/categorias atuais. As 12 categorias são atalhos editoriais, não 12 posts fictícios.
3. Replicar a linguagem de composição em `/cursos`, `/noticias`, `/empresas/conteudos`, com fonte de dados do domínio correspondente e estados vazios autênticos.
4. Para `/blog/:slug`, mesclar `EditorialArticle` ao renderizador semântico existente e inserir imagens no corpo nos pontos pertinentes. Não transformar recortes da montagem com texto em imagens de produção.
5. Preferir os WebP aprovados de `kit-anterior/public/images`; utilizar os WebP deste kit só como imagens ilustrativas quando apropriado. Respeitar `asset-manifest.json`, alt, dimensões, lazy-loading e caminhos.
6. Aplicar CSS escopado e tokens light/dark aprovados sem sobrescrever todo `src/styles/index.css` ou quebrar o visual do site público. Não criar outro PublicLayout, CMS, navbar ou AVA.
7. Compartilhamento Instagram: web-share + copiar link e abrir a plataforma; publicação direta em feed não é suportada por link web genérico.
8. Validar navegação, categorias, artigos, CTAs, SEO, HTML acessível, WebP, dark/light e mobile; evidenciar com screenshots reais do Playwright e resultados de testes. Não criar anúncios, reviews, matrículas, matérias ou empresas fictícias.
9. Não executar commit, push, deploy, migrations ou alterações remotas sem autorização desta atividade. Preparar o diff para revisão antes de solicitar publicação.

**Não devolver apenas diagnóstico ou um novo mockup. Entregar componentes/páginas integrados funcionando em localhost, conforme o design original.**
