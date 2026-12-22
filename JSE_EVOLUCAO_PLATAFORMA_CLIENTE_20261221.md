# J&S Empregos LTDA
### Checkpoint tecnico - Chat e Inbox

- A rota legada de fila de atendimento foi alinhada ao `ConnectInboxPage`, que reutiliza o contrato canônico de participantes, mensagens e `claim_chat_room`.
- O botão Atualizar do Inbox passou a recarregar a fila pelo repository, sem `window.location.reload()`, preservando a aplicação e ignorando respostas de leituras antigas.
- O Inbox assina um canal Realtime privado para `chat_rooms` e `chat_participants`, enquanto cada conversa mantém seu canal privado de `chat_messages`; os testes focados passaram.
- A consulta somente leitura do Supabase confirmou `chat_handoffs` com INSERT bloqueado por RLS e nenhuma RPC pública de handoff. Transferência entre atendentes permanece pendente de um contrato server-side autorizado; nenhum bypass foi criado.
- A validacao local desta fatia cobriu 14 arquivos e 98 testes; o typecheck terminou com sucesso.
- O Supabase real confirmou as tabelas de Chat e as politicas RLS, mas as Edge Functions `public-support-session` e `chat-room-messages` ainda nao estao deployadas; a flag permanece desativada.
- A célula Admin Tenant encontrou assignments administrativos reais, mas os RPCs `list_tenant_administrators` e demais operações da migration ainda nao existem no remoto; a UI permanece fail-closed e sinaliza a pendencia.
- O catálogo de cursos foi corrigido para usar `list_public_courses()`, priorizar cursos publicados sobre conceitos de mesmo slug e sincronizar o prerender; a consulta remota atual retornou zero cursos, então o SEO permaneceu em 85 URLs sem publicar oferta fictícia.

### Checkpoint tecnico - F1 AppSec e regional

- As views `public_regional_municipalities_v1` e `public_regional_coverage_v1` passaram a respeitar RLS do chamador (`security_invoker=true`) sem alterar colunas ou quantidade de URLs; REST anon retornou 200 e as projeções mantiveram 20 municípios/18 coberturas.
- A policy pública da tabela regional limita leitura a registros publicados do tenant ativo `js-empregos`, com grant anon somente nas colunas usadas pela projeção.
- 222 policies tenant-scoped que dependiam de `is_tenant_member(auth.uid())` foram movidas de `public` para `authenticated`; helpers internos perderam execução pública/anônima sem perder `authenticated/service_role` quando necessários.
- O Advisor pós-F1 não apresenta mais os 2 erros de SECURITY DEFINER view. Permanecem avisos classificados de extensão `btree_gist`, funções SECURITY DEFINER autenticadas, dois contratos públicos intencionais e proteção de senha vazada desativada; esses itens não foram mascarados como resolvidos.

### Gate CMS - evidencia remota atual

- Tenant remoto `js-empregos`: `blog_posts=0`, `blog_categories=0`, `courses=0`, `course_lessons=0`, `course_providers=0` e `service_areas=18`.
- O repositorio local mantém seis artigos aprovados e o importador autenticado existente em `CmsPage`; nenhum DML foi executado nesta retomada.
- A sessao browser/editorial nao abriu nesta maquina e as Edge Functions `public-support-session`/`chat-room-messages` nao foram encontradas no projeto remoto; a publicacao CMS permanece pendente de autenticacao/deploy autorizado.

## Registro de evolução da plataforma digital
**New Wave Sistemas Digital | 21 de dezembro de 2026**

Documento de trabalho para apresentação e homologação com o cliente. Atualizar os campos de evidência e implantação a cada nova entrega. O relatório distingue avanços comprovados do trabalho ainda em desenvolvimento; não constitui confirmação de deploy ou cobrança adicional já acordada.

### 1. Objetivo do projeto

O projeto começou com a criação de uma presença digital institucional para conectar empresas a profissionais e interessados nos serviços de recrutamento, terceirização, mão de obra e facilities. A evolução incorpora recursos de plataforma: gestão de conteúdo, catálogo de vagas e serviços, navegação regional, áreas administrativas, controle de acesso e automação da descoberta de páginas públicas.

A proposta de valor é reduzir atividades manuais, facilitar a identificação de soluções e oportunidades e tornar a operação digital mais sustentável e auditável.

### 2. Evolução e benefícios

| Frente | Evolução registrada | Benefício para a operação | Estado de evidência |
|---|---|---|---|
| Identidade visual e experiência | Refatoração de páginas públicas, navegação, mídias e CTAs; páginas regionais relacionadas a serviços reais | Comunicação institucional consistente e acesso direto ao conteúdo | Código e build registrados em checkpoint anterior; confirmar implantação |
| Catálogo de serviços e vagas | Páginas e links canônicos, consulta de cobertura e oportunidades por município | Jornada mais clara de candidatos e empresas | 18 vínculos regionais publicados verificados no banco em 21/12; catálogo e vagas sujeitos à atualização |
| Gestão editorial | CMS, contratos de publicação, importador de seis artigos aprovados e distinção entre artigos e notícias | Atualização de conteúdo pelo fluxo editorial | Importação e publicação no CMS remoto ainda precisam de confirmação |
| SEO técnico | Orquestração de sitemap, HTML prerenderizado, URL canônica, inventário CSV e dados estruturados | Facilita rastreamento e manutenção da consistência das páginas | Último relatório técnico local: 85 URLs/HTMLs, validação sem erros |
| SEO regional e semântico | Descoberta de serviços por região, links internos, metadados e referências coerentes | Conteúdo mais encontrável e relevante para intenções de busca | Validação local relatada; URLs e indexação em produção precisam de conferência |
| Cursos e qualificação | Fluxo previsto no catálogo administrativo, integrado aos contratos de conteúdo | Expansão da jornada profissional | Acervo real precisa ser recuperado, homologado e publicado |
| Chat e atendimento | Continuidade do trabalho de atendimento digital e integração da Inbox | Potencial de centralizar solicitações e reduzir dispersão de conversas | Em retomada; fluxo fim a fim ainda precisa de comprovação |
| Células administrativas | Evolução de menus, formulários, CRUDs, escopos de acesso, indicadores e ajuda contextual | Operação mais organizada, orientada a dados e permissões | Homologação individual por célula em andamento |

**Importante:** a existência de uma funcionalidade no código, de uma tabela no banco ou de um build validado não equivale à implantação em produção. Também não equivale à garantia de posição ou indexação no Google.

### 3. Evidências disponíveis

Último checkpoint informado no relatório de engenharia:
- 1.828 testes aprovados, com 4 testes ignorados; não representa uma nova execução nesta documentação.
- 85 URLs públicas previstas, 85 HTMLs gerados, zero erros no validador SEO e um aviso.
- Composição daquele build: 21 páginas institucionais, 20 vagas, 20 serviços, 6 conteúdos editoriais por fallback local e 18 páginas regionais. Quantidades variam conforme o catálogo publicado.
- Consulta de leitura de 21/12/2026 confirmou 18 vínculos de cobertura regional publicados. Os catálogos consultados de artigos, notícias e cursos ainda não tinham registros persistidos; a publicação do acervo existente deve ser confirmada pelo CMS após homologação.

Para cada entrega posterior, anexar registros de teste, capturas sem dados pessoais, versão, data, URL pública verificada e demonstração do fluxo.

### 4. Controle de entregas

| Entrega | Evidência/data | Versão | Homologação cliente | Implantação |
|---|---|---|---|---|
| Páginas e navegação pública | Relatório do checkpoint anterior | Confirmar release | A confirmar | A confirmar |
| Cobertura regional | Consulta de 21/12/2026 | Confirmar release | A confirmar | A confirmar |
| SEO consolidado | Build local anterior | Confirmar release | A confirmar | A confirmar |
| Catálogo editorial | Após importação autenticada | Pendente | Pendente | Pendente |
| Cursos e notícias | Após homologação do acervo | Pendente | Pendente | Pendente |
| Chat/Inbox | Após testes do fluxo real | Pendente | Pendente | Pendente |
| Células administrativas | Testes por célula | Pendente | Pendente | Pendente |

Ao apresentar os resultados ao cliente, demonstrar a navegação real, a origem dos dados públicos, as ações no CMS e a atualização do inventário SEO. Não utilizar registros fictícios para demonstrar uma funcionalidade como operacional.

### 5. Valorização comercial

Separar o que constava da proposta inicial do que foi ampliado e comprovadamente entregue. Uma expansão da solução pode justificar negociação de orçamento e suporte, mas os valores dependem do escopo acordado, aceite e custos reais.

| Componente de valor | O que levantar |
|---|---|
| Design e interface | Páginas/componentes entregues ou refatorados, testes de responsividade e acessibilidade |
| Engenharia de plataforma | Módulos e integrações efetivamente operacionais, esforço técnico e manutenção |
| Gestão de conteúdo | Importação, homologação, edição e publicação de catálogo real |
| SEO e cobertura regional | Rotas elegíveis, orquestração, validação e auditoria contínuas |
| Segurança e qualidade | Testes, controle de acesso, isolamento e correções comprovadas |
| Infraestrutura | Custos de domínio, hospedagem, banco, APIs e serviços realmente contratados |
| Suporte recorrente | Escopo, horário, canais, limites de atendimento previstos no contrato |

**Cálculo a preencher com o proprietário:** esforço verificável × tarifa negociada, acrescido de custos efetivos de terceiros quando aplicáveis. Descontar itens já previstos/pagos no contrato original para evitar dupla cobrança. Não usar contagem de linhas ou páginas como único critério de preço; considerar valor de negócio, complexidade, responsabilidades e aceite. Planos recorrentes e novas implementações são propostas distintas.

### 6. Próximos critérios de aceite

- Conteúdo de blog, notícias e cursos reais aprovado, publicado pelo CMS e integrado ao SEO sem duplicações.
- Fluxo de atendimento e Inbox funcionando com confirmação de mensagens, continuidade e permissões.
- Células administrativas priorizadas com ações reais, ajuda contextual e trilha de validação.
- Versão implantada e conferida em ambiente autorizado; documentação e demonstração atualizadas.

**Responsável pelo projeto:** New Wave Sistemas Digital
**Aceite do cliente:** _________________________________
**Data de homologação:** _______________________________

## Atualização técnica — mídia editorial e Agent Readiness local

Em 21/12/2026, o acervo editorial premium foi integrado localmente por slug,
com 171 arquivos verificados por SHA-256. Blog e Cursos agora distinguem banner,
capa, card, inside e galeria, preservando títulos, textos, slugs e status
editorial existentes. A origem das imagens é ilustrativa e não representa
funcionários, clientes ou turmas reais.

O prerender passou a preservar a identidade institucional pública completa,
incluindo Organization/LocalBusiness/EmploymentAgency, contatos públicos,
endereço e os perfis sociais já declarados no projeto. `llms.txt`, Markdown,
Content-Signal e WebMCP read-only permanecem no pipeline existente.

Evidências locais: build de produção aprovado, 85 URLs únicas, 0 erros em
`seo:validate`/`seo:audit`, typecheck aprovado e 121 testes no gate editorial/SEO.
HTTP de produção, publicação CMS no Supabase, MCP Server Card e 404 real do
host ainda não foram comprovados nesta etapa.

### Correção de canais oficiais — 22/12/2026

Foi aplicada a migration idempotente
`20261222113711_tenant_contact_channels_utf8_correction.sql`, restrita ao
tenant `js-empregos`. A verificação remota confirmou 19 canais públicos, 2
remetentes internos, zero propósitos com mojibake e oito descrições corrigidas.
O diretório de contato agora agrupa os canais por finalidade, oferece pesquisa,
`mailto:` e cópia do endereço sem expor remetentes internos.
