# J&S — Banners institucionais para páginas internas

Este pacote fornece **7 banners reais WebP** sem texto impresso e um componente TSX+CSS reutilizável. Não é um site novo nem substituição automática da worktree.

## Como usar
1. Copiar o ZIP para `C:\NewWaveProjetos\jrtercerisados`, extrair numa pasta temporária FORA de `public`.
2. Conferir `docs/ESCOPO-ROTAS.md` e, sobretudo, os arquivos locais mais recentes (nove commits à frente).
3. Copiar só os assets aprovados de `public/images/heroes-institucionais/` para o diretório real.
4. Reutilizar/adaptar `InstitutionalPageHero.tsx` dentro do `PublicLayout` **existente**, sem navbar/footer/layout novo.
5. Consumir os props via rota ou por **estrutura de página aprovada no CMS** quando essa existir. O arquivo `docs/hero-fallbacks.json` é um conjunto transitório de fallback visual, não fonte definitiva Database-driven UI.
6. Manter a imagem dinâmica da página de detalhes `/servicos/:slug`; não substituir seu `heroImage`.
7. Validar desktop/mobile, light/dark, no 404, SEO, navegabilidade e fidelidade com a imagem aprovada.

## Direitos e transparência
As imagens são ilustrações geradas por IA. Não representam funcionários, clientes, unidades, imóveis ou resultados reais da J&S. Não usar em depoimentos ou provas institucionais e não adicionar logos inventados. Quando houver imagens oficiais autorizadas, preferi-las.

## O que ainda NÃO foi feito
Este pacote NÃO alterou a worktree Windows, NÃO publicou GitHub/Supabase, NÃO criou migration nem executou build/Playwright no repositório local.

## Outros documentos
- `docs/FATOS-INSTITUCIONAIS-P0.md`: falsas alegações confirmadas no remoto e correção prioritária.
- `docs/CMS-DB-DRIVEN-GATE.md`: diagnóstico de banco e proposta de page builder governado.
- `docs/ESCOPO-ROTAS.md`: páginas que precisam ou já possuem hero no GitHub remoto.
