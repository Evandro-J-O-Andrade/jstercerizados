# Portal de Vagas Stage 02 — Design aprovado

## Intenção

Evoluir o portal público da J&S Empregos LTDA a partir da implementação atual, usando a referência visual fornecida para a composição integral de `/vagas` e `/vagas/:slug`. A mudança preserva dados reais, candidatura, segurança, navbar, Home cinematográfica e footer institucional.

## Abordagem escolhida

Evolução incremental do template canônico existente. `/vagas` e `VagaDetalhe` continuam sendo as superfícies proprietárias; `VacancyCard` e `vacancyVisual` permanecem os contratos reutilizáveis. Não haverá página TSX por vaga, catálogo concorrente nem reconstrução global.

## Escopo

- `/vagas`: hero horizontal, filtros reais, vagas em destaque, listagem paginada e sidebar editorial.
- `/vagas/:slug`: hero horizontal, corpo em duas colunas, candidatura, empresa autorizada, compartilhamento e Insider somente com mídia aprovada.
- Home: modificar somente Vagas em Destaque, tornando cargo/oportunidade protagonistas.
- Mídia: card, hero e Insider têm finalidades distintas; assets com `approved_for_publication=false` nunca chegam ao render público.
- SEO: canonical, JobPosting, OpenGraph, sitemap e redirects continuam derivados do mesmo domínio de vagas.

## Restrições

- Nome obrigatório: J&S Empregos LTDA.
- Footer institucional não será modificado.
- Sem dados fictícios, escrita remota, migration, RLS, push ou deploy.
- As 15 prévias técnicas de Atendimento, Tecnologia e Logística ficam bloqueadas.
- Imagem ilustrativa nunca será apresentada como ambiente, equipe ou instalação real da contratante.
- A vaga confidencial não revela identidade ou mídia empresarial.

## Direção visual

- Hero editorial horizontal, com texto HTML sobre área de respiro e fotografia profissional no lado oposto.
- Paleta semântica já existente; cobre/dourado como acento e superfícies claras/escuras equivalentes.
- Estrutura densa, mas legível: conteúdo principal de leitura e sidebar operacional.
- Cards profession-first, empresa secundária somente quando a divulgação for permitida.
- Mobile reorganiza colunas sem esconder candidatura ou conteúdo.

## Estados e acessibilidade

Loading, erro, vazio, sem resultados, indisponível e confidencial permanecem explícitos. Imagens têm dimensões reservadas, alt contextual, prioridade apenas no LCP e lazy loading fora dele. Controles têm semântica nativa, foco visível e equivalência por teclado/toque.

## Critério de aceite

O Stage 02 somente estará concluído quando código, mídia aprovada, render em navegador e SEO forem comprovados separadamente em 390, 768, 1366 e 1920 px, light/dark, sem regressão no fluxo de candidatura.
