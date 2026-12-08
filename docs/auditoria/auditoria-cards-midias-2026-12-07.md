# Auditoria comparativa de cards e mídias

**Data:** 2026-12-07  
**Escopo:** auditoria local e correções cirúrgicas fora do módulo público de Vagas.  
**Restrições:** nenhum arquivo de Vagas, footer, CORE, IAM, RBAC, RLS ou migration foi alterado.

## Referência canônica preservada

O card de Vagas usa `VacancyCard` com:

- container `jse-vp__card-media` em `aspect-ratio: 16 / 10`;
- imagem em `width: 100%`, `height: 100%`, `object-fit: cover`;
- `object-position` resolvido por vaga, com fallback `center 35%`;
- variante de logo separada com `object-fit: contain` e padding;
- `overflow: hidden`, borda, raio e limites responsivos já definidos.

Esse padrão foi somente lido como referência. O módulo permanece congelado.

## Matriz de comparação

| Componente               | Arquivo TSX                                                                                          | Imagem original / evidência                                            |                                                     Dimensões observadas |                                                         Proporção do container | Problema                                                                                                         | Correção                                                                 | Nova imagem                            |
| ------------------------ | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | -----------------------------------------------------------------------: | -----------------------------------------------------------------------------: | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------- |
| Vagas                    | `src/components/vagas/VacancyCard.tsx`                                                               | Resolver `resolveVacancyVisual(..., 'card')`; acervo de cards de vagas |                      Exemplos aprovados no inventário: 768×512 e 640×480 |                                                                          16:10 | Nenhum confirmado nesta auditoria                                                                                | Preservado; não editar                                                   | Não                                    |
| Jornal / manchete        | `src/pages/Noticias.tsx` + `src/components/media/CardImage.tsx`                                      | `coverImage` editorial                                                 |                         Variável; cards existentes majoritariamente 16:9 |                                               16:7 na manchete, 16:9 nos cards | A manchete usa recorte deliberado mais panorâmico; precisa homologação visual por arte                           | Preservado; `CardImage` já centraliza variante e enquadramento           | Não confirmado                         |
| Blog / artigos           | `src/components/editorial/JSEEditorialPortal.tsx`                                                    | `card-sem-texto.webp` e capas editoriais                               | Cards sem texto: 800×450 (16:9); artes legadas com texto chegam a ~2.6:1 |                           Artigos 1.8:1; artes com texto ficam sem aspect fixo | O contrato suporta `containsText`, mas o mapeamento do Blog não o preenche explicitamente para toda mídia remota | Documentado como gap; não alterar conteúdo sem prova de uso              | Não                                    |
| Cursos                   | `src/pages/Cursos.tsx`                                                                               | `/images/cursos/*/card.webp`                                           |                                                           800×450 (16:9) |                                                                           16:9 | O CSS está coerente com os assets atuais; a proposta 4:3 não corresponde ao acervo real                          | Preservado; não impor 4:3 sem nova baseline visual                       | Não                                    |
| Serviços                 | `src/components/sections/ServiceCard.tsx`, `src/components/servicos-premium/ServicesLandingCard.tsx` | `card_image_url`/resolver e `/public/images/servicos`                  |      Exemplos de catálogo: 350×240 (1.458); há legado vertical 1280×1920 |                     Alturas fixas por variante (`h-32`, `h-48`, 116/120/174px) | `object-cover` pode recortar assets verticais se forem selecionados pelo contrato de serviço                     | Manter resolver e foco por serviço; validar asset antes de trocar imagem | Pendente por asset, não por componente |
| Empresas / clientes      | `src/components/sections/ClientCard.tsx`                                                             | `client.logo`                                                          |                     Dimensões remotas não garantidas pelo contrato local |                                                                            4:3 | Logo usava `object-cover`, risco de corte/deformação visual                                                      | **Corrigido:** `objectFit="contain"` e padding `p-4`                     | Não                                    |
| Parceiros / fornecedores | `src/components/sections/PartnerSupplierCard.tsx`                                                    | `heroMedia` + `logo`                                                   |                                                                 Variável |                                                       Hero fixo; logo separado | Logo já usa `object-contain`; nenhum defeito confirmado                                                          | Preservado                                                               | Não                                    |
| Banners editoriais       | `src/styles/public-hero-contract.css`, `src/components/editorial/JSEEditorialPortal.tsx`             | Banners institucionais                                                 |                                                Exemplo: 1134×286 (3.965) | Hero usa altura contratual e `cover`; artes com texto no portal usam `contain` | Banners com texto precisam ser marcados como `containsText`; sem isso há risco de corte                          | Gap documentado, sem alteração de schema                                 | Não confirmado                         |
| Home / heróis            | `src/components/sections/HeroImage.tsx`, `HeroSplit.tsx`                                             | `src/content/homeHero.ts`                                              |                           Exemplo `banneroficial.webp`: 3456×720 (4.8:1) |                                     4:3/3:2 conforme breakpoint em `HeroSplit` | Enquadramento depende de `object-position` e da composição do asset                                              | Preservado; requer evidência visual por slide antes de ajuste            | Não                                    |

## Contrato de CMS e mídia

O contrato atual em `src/modules/media/contracts/MediaAssetContract.ts` já possui `width`, `height`, `altText`, `title`, `description` e `metadata`. O campo `metadata` permite extensões, mas não há campos tipados específicos para:

- `aspectRatio`;
- `objectFit`;
- `objectPosition` / ponto focal X-Y;
- variantes responsivas (`srcset`/breakpoints);
- audiodescrição.

Isso é uma **lacuna contratual documentada**, não uma autorização para alterar o schema remoto. Nenhuma migration ou tabela foi criada.

## Correção executada

- `ClientCard`: logotipos agora preservam a proporção com `objectFit="contain"` e padding interno.
- Vagas, Blog, Jornal, Cursos, Serviços, banners e footer: nenhum arquivo protegido ou estrutura homologada foi reescrito.

## Validação

- Dimensões verificadas localmente com `sharp` nos acervos de Blog, Cursos e Serviços.
- A matriz foi comparada com os contratos existentes de `CardImage`, `SafeImage` e `JSEEditorialPortal`.
- Falta uma validação visual automatizada em viewport desktop/mobile para transformar os itens “pendentes” em homologados.
- Não houve commit, push, deploy ou alteração remota.
