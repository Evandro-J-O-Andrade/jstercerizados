# J&S Empregos LTDA — Landing pages regionais de serviços

## Objetivo

Evoluir o template existente `/servicos/:slug/:municipio-uf/` para uma landing comercial responsiva que ajude empresas e candidatos a consultar cobertura e oportunidades reais. Ajustar a seção regional de `/sobre` somente na composição visual, preservando suas consultas, filtros, estados, contadores e CTAs.

## Fonte e contratos

- Cobertura: somente as associações publicadas da view `public_regional_coverage_v1`.
- Serviço, descrição, benefícios e mídia: catálogo público `public_services_v1`, consumido pelo hook existente.
- Oportunidades: somente vagas publicadas do hook/repository público atual, filtradas por município/UF e validade.
- Sede, serviços relacionados, perguntas frequentes e CTAs devem refletir fatos dessas fontes ou configurações oficiais existentes. Não declarar filial, atendimento ou avaliação que não esteja comprovado.
- Reutilizar os resolvers de mídia do detalhe do serviço. Não substituir nem criar mídia.

## Experiência

- `/sobre`: usar um banner institucional horizontal com a imagem existente `SERVICE_IMAGES.facilities` (`/images/servicos/facilities/facilities-real.webp`), seguida de busca/seletor e resumo visual. Exibir contadores agregados consultados dinamicamente (municípios do catálogo, municípios com cobertura publicada, vagas publicadas válidas), sem valores fixos. A introdução institucional inclui links contextuais para os seis serviços canônicos e a listagem `/vagas/`.
- `/sobre`: após selecionar um município sem cobertura e retornar a um município com serviços publicados, os cards regionais devem reaparecer visivelmente; animações de entrada não podem manter conteúdo dinâmico no estado oculto após a primeira passagem do seletor.
- `/sobre`: o texto institucional inicial inclui links contextuais para as seis páginas canônicas de serviço e para `/vagas/`; a vitrine regional pode usar até `max-w-screen-2xl` sem alterar tokens globais, cores ou a grade responsiva.
- `/sobre`: apresentar cards comerciais responsivos por serviço publicado, com descrição curta e imagem via `resolveServiceCover` + `SafeImage`. O CTA da associação leva à landing regional canônica, mesmo quando ela ainda está `noindex`; o link para a página principal do serviço é separado. Vagas ficam em grid próprio com `canonicalizePublicJobSlug` e `resolveVacancyMedia`/`SafeImage` do módulo Vagas, sem editar esse módulo; `illustrative`/ALT permanecem conforme o resolver. O endereço oficial aparece apenas para o município marcado como sede.
- Página regional: hero com mídia do serviço, título contextual, benefícios do serviço, cobertura publicada do município, outros serviços relacionados publicados, vagas reais da localidade, FAQ derivada desses dados, reputação Google somente por link oficial, CTA de orçamento contextualizado e link para a página principal do serviço.
- O formulário de orçamento pode receber `initialCity`, `serviceSlug` e rótulo dinâmico do serviço; esses props apenas preenchem campos existentes, sem mudar schema, validação, transporte ou confirmação do formulário.
- Estados de carregamento, erro, cobertura vazia, serviços vazios e vagas vazias permanecem explícitos; nunca apresentar dados simulados.

## SEO e elegibilidade

- Manter o motor SEO atual e a mesma URL canônica com barra final.
- Preservar `Service`, `areaServed` e `BreadcrumbList`; sincronizar canonical, Open Graph, sitemap/index, manifest/inventário CSV e prerender.
- O `ManifestPage` existente expõe `seo-inventory.csv` e sitemaps como artefatos; não há um JSON `seo-manifest` separado no pipeline, então não criar um segundo formato. O Web App Manifest PWA permanece inalterado.
- Publicação comercial, navegação e indexação são estados distintos. Um `noindex` nunca remove o card/CTA comercial nem bloqueia acesso direto autorizado.
- Texto do serviço reutilizado parcialmente não reprova a página sozinho. A elegibilidade exige descrição publicada e conteúdo factual adicional da localidade: pelo menos um outro serviço associado e publicado no município/UF ou vagas reais publicadas nessa localidade. Sem contexto regional verificável, a rota permanece `noindex` e fora dos artefatos orgânicos.
- Metadados regionais podem usar fallbacks determinísticos formados por título do serviço, município, UF e descrição publicada; não gerar prosa ou dados locais fictícios.
- Prerender e React devem aplicar o mesmo gate e exibir contexto regional equivalente. Escapar conteúdo em HTML/JSON-LD.

## Governança

Nenhuma migration, seed, escrita ou mudança de regra no Supabase. Não criar motor/tabela/rota paralelos. Não modificar arquivos protegidos de Vagas; somente consumir seus resolvers existentes. Não alterar o footer, o nome da empresa, páginas principais de serviços ou publicar qualquer alteração em produção. Coordenadas só podem ser exibidas se já houver fonte verificada; caso contrário, omitir.

## Reconciliação documental

| Documento/contexto                                         | Decisão                                                                                                                                      | Conflito e estado atual                                                                                                                                                |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/SEO_REGIONAL_PIPELINE.md`, adendo editorial de 18/12 | Manter o bloqueio quando não houver fatos regionais adicionais, mas não rejeitar automaticamente por reutilização parcial da descrição-base. | O helper atual exige overrides editoriais longos e rejeita qualquer inclusão integral do texto-base; o pedido mais recente permite avaliar conteúdo complementar real. |
| `docs/SERVICE_AREAS_CONTRACT.md`, contrato e adendos       | Usar views existentes e manter a diferença entre cobertura comercial e elegibilidade orgânica.                                               | O documento é histórico em partes; o adendo registra as 18 associações remotas atuais, mas não autoriza novas escritas.                                                |
| `docs/CMS-SEO-RECONCILIATION-20261218.md`                  | Preservar barra final, JSON-LD regional e gates de publicação sem alterar banco.                                                             | O registro afirma que canonical e `areaServed` estão no React; o prerender atual ainda precisa emitir `areaServed` e o mesmo conteúdo regional.                        |
