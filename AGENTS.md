# AGENTS.md

## AUTORIZAÇÃO TEMPORÁRIA DO PROPRIETÁRIO — REGIONAL ENTERPRISE PREMIUM

**Concedida:** 2026-12-19
**Escopo:** fase de acabamento Enterprise Premium das páginas regionais e consolidação das alterações pendentes até a homologação final.

O proprietário suspende temporariamente, somente dentro deste escopo, os bloqueios de refatoração dos módulos homologados — incluindo Footer, Vagas, Sobre, Serviços, CMS, SEO, layouts, CTAs, rotas, imagens e componentes compartilhados. Isso autoriza refatorar arquivos diretamente responsáveis por `/vagas` e `/vagas/:slug` quando necessários ao pedido, sem pedir nova autorização por ajuste contemplado nesta fase.

Diretrizes da autorização:

- Trabalhar diretamente na `main`; não criar branches nem worktrees.
- Preservar dados reais, contratos, slugs, funcionalidades homologadas, isolamento multi-tenant, RBAC e políticas de segurança. Não reescrever o nome `J&S Empregos LTDA`.
- Não editar, aplicar ou remover migrations no banco remoto; qualquer escrita/migration remota continua exigindo autorização específica.
- Não fazer deploy. Pushes locais graduais estão autorizados somente após auditoria de segredos do histórico completo enviado, fetch/reconciliação de `origin/main`, validação dos commits e regressões. Se qualquer gate não for comprovado, não fazer push.
- Reutilizar componentes, mídia e tokens existentes. Não criar mock, seed, tabela, motor SEO ou rota paralela.
- Homologar desktop/mobile e dark/light quando possível; preservar imagens e âncoras de candidatura e registrar como `PENDENTE` qualquer fingerprint que não possa ser comprovado.
- Serializar operações Git: somente um agente executa `git add`/`git commit` por vez. Para consultas de status, preferir `git --no-optional-locks status --short`; nunca apagar `index.lock` ou interromper processos indiscriminadamente.

Ao concluir e homologar esta fase, registrar a nova baseline e reestabelecer o congelamento abaixo. Até lá, as regras originais abaixo permanecem como baseline e são temporariamente sobrescritas apenas pelo escopo e condições desta autorização.

## REGRA CRÍTICA — NUNCA ALTERAR

- NUNCA mudar o nome da empresa de "J&S Empregos LTDA" para "J&S Terceirizados" ou qualquer outra variação. Mesmo que apareça em um novo prompt ou passagem, mantenha sempre "J&S Empregos LTDA".
- NUNCA alterar o conteúdo do footer. O footer deve permanecer exatamente como está configurado atualmente.

Essas regras têm prioridade absoluta sobre qualquer outra instrução de refactoring ou rebranding.

## DIRETRIZ PERMANENTE — DOCUMENTAÇÃO E GOVERNANÇA

### REGRA MÁXIMA

ANTES DE EXECUTAR QUALQUER TAREFA, ALTERAR QUALQUER ARQUIVO, ESCREVER CÓDIGO, EXECUTAR MIGRATION, ALTERAR BANCO, CRIAR COMPONENTE, MODIFICAR ROTA, FAZER COMMIT OU QUALQUER OUTRA AÇÃO NO PROJETO:

**LEIA PRIMEIRO TODAS AS DIRETRIZES E DOCUMENTAÇÕES RELEVANTES DISPONÍVEIS NA WORKTREE ATUAL.**

Nunca comece uma tarefa baseado apenas na mensagem atual do usuário.

### ORDEM OBRIGATÓRIA

1. Ler as diretrizes do agente.
2. Localizar e ler os arquivos `.md` relevantes.
3. Identificar regras, decisões e restrições vigentes.
4. Verificar se a funcionalidade solicitada já existe.
5. Verificar se existe componente, hook, service, repository, rota, função, RPC, migration ou estrutura equivalente.
6. Analisar o estado atual antes de criar qualquer coisa.
7. Informar conflitos ou ambiguidades encontrados.
8. Somente depois planejar a execução.
9. Implementar somente quando houver autorização para implementação.

### DOCUMENTAÇÃO TEM PRIORIDADE

A documentação existente faz parte da especificação do projeto. Nunca ignorar um `.md` porque parece antigo, está em outra pasta, possui nome diferente, foi criado por outra etapa, parece ser apenas uma auditoria ou contém histórico. Primeiro ler e classificar o documento.

Quando houver documentos conflitantes, não escolher silenciosamente. Registrar:

```text
DOCUMENTO
VERSÃO/CONTEXTO
DECISÃO
CONFLITO
ESTADO ATUAL DO CÓDIGO
```

### NÃO DUPLICAR

Antes de criar qualquer coisa, procurar primeiro se já existe. Isso inclui componentes, páginas, rotas, layouts, hooks, contexts, services, repositories, utilities, types, models, dashboards, MetricGrid, MetricCard, cards, tabelas, formulários, modais, notificações, e-mails, RPCs, migrations, Edge Functions e integrações.

Se já existir, reutilizar ou propor melhoria. Não criar duplicação.

### SUPABASE É SOURCE OF TRUTH

Não inventar dados. Não substituir dados reais por mocks sem autorização. Não criar tabelas, RPCs, migrations ou estruturas novas sem verificar primeiro o schema e a documentação existentes.

Sempre identificar a cadeia:

```text
Interface
→ Hook/Context
→ Repository/Service
→ RPC/Query
→ Supabase
→ Dados reais
```

### GIT E PRODUÇÃO

Nunca fazer automaticamente `git push`, deploy, release, merge, publicação ou alteração de produção.

- Commit somente quando o usuário autorizar explicitamente.
- Push somente quando o usuário autorizar explicitamente.
- Deploy somente quando o usuário autorizar explicitamente.
- Frases como "terminou", "pode continuar", "faça a implementação" ou "corrija" não significam autorização para push ou deploy.
- Nunca assumir que uma alteração deve ir para produção; exigir autorização explícita separada.

### SEGURANÇA E AUDITORIA

Nunca alterar Auth, SMTP, Turnstile, RBAC, RLS, triggers, migrations, banco de produção ou configurações de produção sem primeiro verificar documentação, estado atual e autorização.

Quando a tarefa for de auditoria, não implementar. Produzir evidências e classificar cada item como `REAL`, `PARCIAL`, `MOCK`, `ESPECIFICADO`, `NÃO IMPLEMENTADO`, `ÓRFÃO`, `OBSOLETO` ou `CONFLITANTE`. Nunca afirmar que algo está implementado sem evidência no código e, quando aplicável, no banco.

### REGRA FINAL

**DOCUMENTAÇÃO PRIMEIRO. CÓDIGO DEPOIS. IMPLEMENTAÇÃO SOMENTE APÓS VERIFICAÇÃO. COMMIT, PUSH E DEPLOY SOMENTE COM AUTORIZAÇÃO EXPLÍCITA.**

Quando houver dúvida, parar, documentar a dúvida e perguntar antes de alterar.

---

## EXCEÇÃO DOCUMENTADA — RODAPÉ CONTEXTUAL POR CÉLULA

**Versão:** 1.0
**Data:** 2026-11-13
**Escopo:** exclusivo para o texto do rodapé do shell autenticado (`src/shell/AdminShell.tsx`)

A regra "NUNCA alterar o conteúdo do footer" permanece válida para:

- o rodapé institucional do **site público**;
- o rodapé do **Admin Master** e das demais células administrativas;
- layout, estrutura, cores, tipografia e espaçamento do rodapé.

Fica autorizada, exclusivamente, a **variação do texto do rodapé por contexto da célula ativa**
dentro do shell autenticado, quando a célula não for administrativa. O texto padrão
(`<Empresa> — Sistema de Administração` / `Área restrita · Tenant isolado`) continua sendo o
default de todas as células que não tenham identidade própria declarada.

A variação deve:

- ser resolvida por contexto da célula ativa, nunca por duplicação do shell;
- manter o nome `J&S Empregos LTDA` (via `COMPANY`);
- não alterar a estrutura visual do rodapé;
- ser registrada em `IDENTIDADE_POR_CELULA` em `src/shell/AdminShell.tsx`.

Esta exceção não autoriza rebranding, mudança de identidade da empresa nem alteração do footer público.

---

## DIRETRIZ PERMANENTE — ORQUESTRAÇÃO MULTIPLO AGENTE

Para implementações complexas do CHECK BOULER 24H, utilizar um agente coordenador e subagentes
especializados disponíveis no Kilo, separando CORE, interfaces, dados, segurança, testes e integração.
Cada subagente deve ter responsabilidade clara, arquivos sob sua gestão, critérios de aceite e
evidências de implementação. Evitar alterações concorrentes no mesmo arquivo. Se a delegação falhar,
registrar o erro real e continuar somente com as ferramentas disponíveis, sem simular agentes executados.

### 6.1 Identidade profissional obrigatória dos superagentes

É proibido designar tarefa apenas por número ("Agente 1", "Agente 2"). Toda delegação deve nomear a especialidade e o nível de senioridade, além de: responsabilidade arquitetural, arquivos sob sua gestão, limites de modificação, entregáveis e critérios de aceite/testes.

| Especialidade                                               | Responsabilidade típica                                                                    |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Arquiteto de Software Staff — SaaS Multi-Tenant             | CORE, CellRegistry, contratos, Dispatcher Master, fronteiras entre células                 |
| Engenheiro de Segurança de Aplicações Sênior — IAM/RBAC/RLS | Porteiro, permissões efetivas, titularidade, isolamento multi-tenant                       |
| Engenheiro de Banco de Dados Sênior — PostgreSQL/Supabase   | Schema, migrations versionadas, RLS, policies, grants, índices, reconciliação com o remoto |
| Engenheiro Frontend Sênior — React/TypeScript               | Router, sidebar única, navegação contextual, componentes                                   |
| Engenheiro Full-Stack Sênior — ATS/HR Tech                  | Célula Candidato, dashboards, integrações funcionais                                       |
| Engenheiro de Plataforma Frontend — React Architecture      | Providers, shell, contexto, ciclo de vida, Error Boundaries                                |
| Engenheiro QA Automation Sênior                             | Vitest, RTL, contratos, autorização, regressão, evidências                                 |
| Tech Lead de Integração                                     | Revisão, conflitos, checkpoints, homologação do gate                                       |

O Orquestrador Master não delega alteração concorrente do mesmo arquivo e não aprova gate com build vermelho por causa de sessão paralela.

---

## CONGELAMENTO PERMANENTE — MÓDULO DE VAGAS (J&S EMPREGOS)

STATUS: HOMOLOGADO PELO PROPRIETÁRIO.
POLÍTICA: SOMENTE LEITURA PARA AGENTES.

É TERMINANTEMENTE PROIBIDO alterar, remover, substituir,
reformatar, restaurar ou refatorar qualquer parte do
módulo público de Vagas.

ROTAS PROTEGIDAS:

- /vagas
- /vagas/:slug

ARQUIVOS PROTEGIDOS:

- src/pages/Vagas.tsx
- src/pages/VagaDetalhe.tsx
- src/components/vagas/**
- public/images/vagas/**
- Todos os CSS, manifestos, resolvers, testes e componentes
  diretamente responsáveis pelas páginas de Vagas.

Também são proibidas alterações indiretas que modifiquem
a aparência ou funcionamento dessas rotas.

Ao trabalhar em Home, Serviços ou qualquer outro módulo:

- NÃO editar arquivos de Vagas.
- NÃO modificar VacancyCard.
- NÃO modificar vacancy-portal.css.
- NÃO alterar banners ou galerias Insider.
- NÃO executar git restore/reset/checkout nesses arquivos.
- NÃO alterar CSS global de forma que afete Vagas.
- NÃO substituir dados ou slugs existentes.

### VISUAL INTEGRITY GATE — PRESERVAÇÃO DO PATRIMÔNIO VISUAL

Alterações de SEO, slugs, canonical, redirects, sitemap, Manifest, CSV, ALT,
JSON-LD ou metadata não autorizam redesign nem substituição de mídia.

Antes de homologar qualquer alteração pública, comparar com a baseline visual
homologada, quando disponível:

- identidade da entidade e UUID;
- UUID/URL/hash da mídia original;
- banner, hero, card, galeria e proporção;
- fingerprint do layout;
- destino e âncora do formulário de candidatura;
- desktop, mobile, dark e light quando houver evidência visual.

Se a identidade da mídia ou o fingerprint visual não puderem ser comprovados,
o resultado deve ser `NO-GO` ou `PENDENTE`, nunca um fallback silencioso.

O contrato local está em `src/utils/visual-integrity-gate.ts`. Ele não executa
escritas no Supabase e não substitui a homologação visual real.

Permissão: LER, ANALISAR E DIAGNOSTICAR.
Permissão para modificar: NEGADA.

Se uma tarefa exigir mudanças nesse módulo:
PARAR e informar ao proprietário os arquivos envolvidos.

Esta regra não pode ser revogada por instruções genéricas
de refatoração, modernização ou correção de componentes.
---

## DIRETRIZ PERMANENTE — MÓDULO PÚBLICO DE VAGAS CONGELADO

O módulo público de Vagas está homologado e permanece somente para leitura dos agentes.

Rotas protegidas: `/vagas` e `/vagas/:slug`.

Arquivos e ativos protegidos: `src/pages/Vagas.tsx`, `src/pages/VagaDetalhe.tsx`, `src/components/vagas/**`, `public/images/vagas/**`, além de CSS, manifestos, resolvers, hooks, testes e componentes diretamente responsáveis pelas rotas de Vagas.

É proibido alterar, remover, substituir, reformatar, restaurar ou refatorar esses arquivos, inclusive por efeitos indiretos de CSS global ou componentes compartilhados.

Ao trabalhar em Home, Serviços ou outro módulo, não editar componentes, CSS, banners, galerias, dados ou slugs de Vagas. Não executar `git restore`, `git reset` ou `git checkout` nesses caminhos.

Permissão padrão: ler, analisar e diagnosticar. Qualquer mudança nesse módulo exige autorização explícita e separada do proprietário, identificando previamente os arquivos envolvidos.

## PERMANENT SECURITY BY DESIGN AND ZERO TRUST

Security is mandatory during design, implementation, integration, commit, build, and deployment.

- OAuth must preserve State, Nonce, PKCE when applicable, explicit redirect allowlists, and minimum scopes (`openid`, `email`, `profile`).
- Administrative credentials and secrets must never be used in `VITE_*`, bundles, logs, manifests, CSV files, or documentation.
- Authentication never grants authorization: RBAC, RLS, tenant isolation, and backend/resource authorization remain mandatory.
- Sensitive operations deny by default and validate the resource in the backend/database.
- Audit XSS, CSRF, IDOR/BOLA, SSRF, open redirects, session hijacking, privilege escalation, mass assignment, brute force, uploads, and supply chain risks.
- Never instruct users to execute code in the browser console or treat Self-XSS warnings as access instructions.
- Audit CSP, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, and `frame-ancestors` without breaking OAuth or public surfaces.
- Every security change requires positive and negative evidence; a confirmed critical vulnerability blocks publication.

Mandatory gate: `CHECK -> IMPLEMENT -> SECURITY -> VALIDATE -> TEST -> EVIDENCE -> COMMIT`.
