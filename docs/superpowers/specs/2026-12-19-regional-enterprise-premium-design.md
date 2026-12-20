# Regional Enterprise Premium — design

**Data:** 2026-12-19
**Status:** escopo autorizado pelo proprietário; implementação em andamento.

## Intenção e público

Concluir a apresentação das landing pages regionais para empresas que verificam cobertura local, e aprimorar a linkagem contextual em Sobre sem reescrever a mensagem original do cliente.

## Abordagens e decisão

1. Criar um segundo conjunto independente de hero/cards regionais — rejeitado: duplica identidade, mídia, estados responsivos e comportamento de CTA.
2. Reutilizar e estender os componentes canônicos existentes — escolhido pelo proprietário: extrair o shell visual do hero de serviço, estender o ServiceCard com destino/CTA opcionais e renderizar vagas com o VacancyCard existente via mapper público.
3. Recriar o motor SEO, a fonte de conteúdo ou o schema — rejeitado: duplica infraestrutura e exige mudança de banco não autorizada.

## Direção visual

Manter a identidade institucional navy/dourado e os tokens semânticos runtime. O hero reutiliza a fotografia aprovada do serviço e as camadas visuais existentes na página canônica; o destaque regional é um marcador factual de município/UF/cobertura, não uma estatística promocional. Cards usam imagem, descrição e CTAs derivados de registros publicados. Nenhuma imagem nova, nota de avaliação, filial, coordenada ou contagem fixa.

DESIGN_SYSTEM.md é o guia existente, mas seus valores diferem do CSS runtime. src/styles/index.css permanece a fonte dos tokens nesta fase; não alterar paleta global.

## Conteúdo e comportamento

- Missão e Visão mantêm o texto fornecido literalmente; links são seletivos para serviços e oportunidades.
- Cards relacionados e vagas vêm apenas de serviços/associações/vagas publicados e válidos no município/UF.
- Cobertura comercial não depende da disponibilidade de vagas; noindex não remove navegação nem CTA.
- A landing preserva canonical, Service.areaServed, breadcrumb, Open Graph e o gate SEO existente.
- O formulário preserva validação e transporte; município e serviço são valores iniciais.
- React, sitemap/CSV, manifest, JSON-LD e prerender continuam no motor atual.
- O outbox remoto ainda não prova entrega do rebuild; produção permanece pendente até haver evidência de worker real. Sem escrita CMS/banco nesta fase.

## Governança

Sem alteração de schema, RLS, dados, seeds ou deploy. Pushes somente depois de auditoria completa de segredos e reconciliação de origin/main. Ao terminar a homologação, reestabelecer os congelamentos temporários em AGENTS.md.

## Decisão complementar — benefícios dos serviços, 2026-12-20

O proprietário pediu uma seção Enterprise Premium de benefícios nas páginas canônicas e regionais. A inspeção não encontrou um componente compartilhado específico para benefícios: `ServiceCard` e `ServicesLandingCard` pertencem ao diretório de serviços e continuam com seus próprios papéis. As páginas tinham renderizações separadas; a página canônica também apresentava alegações fixas sem vínculo com o registro público do serviço.

As fontes autorizadas são `service.benefits: string[]`, `service.shortDescription`/`service.description` e, na página regional, `area.description`, recebidos pelos repositórios existentes de serviços e coberturas. O tipo e o mapper atuais não expõem descrição por benefício. Portanto, o componente compartilhado usa cada benefício publicado como título do card e a descrição publicada do serviço/área como contexto único da seção. Não infere benefícios, garantias, alegações legais, números ou promessas comerciais.

Decisão implementada: um `ServiceBenefitsGrid` compartilhado pelas duas páginas, com ícone semântico dourado, grid responsivo de 1/2/3 colunas, foco visível e hover compatível com redução de movimento. Rótulo e destino do CTA reutilizam os dados existentes; na landing regional, preservam município e âncora do formulário. Listas vazias não exibem seção vazia. Sem alteração de schema, conteúdo de origem, rota, SEO ou tokens globais.
