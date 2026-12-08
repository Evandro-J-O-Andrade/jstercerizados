# Stage 1 — Página editorial de detalhe de vaga

## Intenção

Reconstruir exclusivamente a apresentação de `/vagas/:slug` com um hero editorial panorâmico, conteúdo real da oportunidade, candidatura e galeria Insider por profissão. A página deve recuperar a linguagem visual aprovada sem alterar a listagem `/vagas`.

## Metas

- Exibir o banner resolvido para cada slug em um hero 21:9, preservando a imagem inteira e o enquadramento fornecido pelo resolver.
- Apresentar título, localização, modalidade, contrato, salário e demais informações somente quando existirem nos dados reais.
- Preservar o fluxo existente de candidatura, fallback de WhatsApp, SEO, redirects, slugs, manifestos e galeria Insider.
- Encapsular todo o novo visual sob `.jse-vd` em um CSS exclusivo.
- Garantir composição responsiva, foco visível, semântica nativa e respeito a `prefers-reduced-motion`.

## Fora de escopo e antiobjetivos

- Não alterar `src/components/vagas/vacancy-portal.css`, `VacancyCard.tsx`, `Vagas.tsx`, `src/index.css`, Navbar, Footer, Home, Serviços, Supabase ou mídias.
- Não criar novos dados, slugs, imagens, manifestos, migrations, branches, commits, push ou deploy.
- Não substituir o hero original por fotografia de referência; as referências orientam composição, não conteúdo.

## Abordagens consideradas

1. Ampliar o CSS compartilhado: rejeitada porque mistura contratos visuais da listagem e do detalhe.
2. Criar `VagaDetalheEditorial.tsx` e `vaga-detalhe-editorial.css`, usados somente por `VagaDetalhe.tsx`: escolhida por isolar o risco e reutilizar toda a cadeia real de dados existente.
3. Reescrever a página e a camada de mídia: rejeitada porque duplicaria resolvers e poderia quebrar associações por slug.

## Decisões de implementação

- `VagaDetalhe.tsx` continuará responsável por consulta, normalização, SEO, candidatura e dados derivados.
- `VagaDetalheEditorial.tsx` receberá uma view model explícita com vaga, visual, galeria, labels, links de candidatura/compartilhamento e conteúdo relacionado.
- O novo CSS usará apenas seletores `.jse-vd ...`; classes `jse-vp-*` serão mantidas apenas onde a lógica existente ainda depender delas, com migração do markup editorial para a nova camada.
- O hero usará `aspect-ratio: 21 / 9`, `object-fit: contain` quando a composição exigir imagem inteira e uma camada de fundo/gradiente que reserve o texto à esquerda sem modificar o arquivo de mídia.
- O comportamento de carregamento, erro, não encontrado e redirect continuará no componente de página atual.

## Critérios de aceite

- `/vagas/auxiliar-de-laminacao-poa`, `/vagas/pintor-i` e pelo menos uma terceira slug exibem banner e galeria correspondentes ao manifesto.
- `VacancyCard.tsx`, `Vagas.tsx`, `vacancy-portal.css` e `src/index.css` permanecem byte-a-byte inalterados.
- Typecheck, testes focados, build e validação visual desktop/mobile são executados e reportados.
- Nenhuma informação fictícia é introduzida e o footer permanece intacto.
