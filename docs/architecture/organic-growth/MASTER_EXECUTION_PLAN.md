# J&S Empregos — Master Execution Plan

## Organic Growth Engine Enterprise

**Versão:** 1.0
**Data:** 2026-12-05
**Proprietário:** Junior (J&S Empregos LTDA)
**Autoridade:** AGENTS.md

---

## 1. Visão Geral

Este documento consolida todas as decisões, especificações e ordens apresentadas durante as sessões de 05/12/2026. Nenhuma especificação anterior é substituída por uma ordem posterior, exceto quando houver correção explícita de governança.

### Regra de Aceite

Um contrato TypeScript não é equivalente a uma funcionalidade concluída. Cada requisito deve ser classificado como:

| Status          | Significado                  |
| --------------- | ---------------------------- |
| `NOT_STARTED`   | Não iniciada                 |
| `CONTRACT_ONLY` | Somente contrato             |
| `PARTIAL`       | Implementação incompleta     |
| `IMPLEMENTED`   | Código funcional             |
| `INTEGRATED`    | Conectado ao sistema real    |
| `VALIDATED`     | Testes e runtime comprovados |
| `COMMITTED`     | Preservado no Git            |
| `DEPLOYED`      | Publicado                    |
| `BLOCKED`       | Dependência objetiva         |

---

## 2. Fases de Execução

### FASE 00 — Consolidação das Ordens

- Revisar integralmente os anexos, relatórios, documentos, Git, worktrees e implementações
- Construir matriz mestra de rastreabilidade
- Reutilizar documentação existente
- Nenhuma solicitação anterior pode ser esquecida

### FASE 01 — Repository Sanitization

- Concluir auditoria Git e armazenamento
- Reconciliar worktrees
- Executar commits locais seletivos já autorizados
- Eliminar duplicidades comprovadas
- Remover backups redundantes e artefatos regeneráveis após validação
- Preservar imagens, arquivos únicos, documentação e trabalho legítimo
- Medir espaço efetivamente recuperado

### FASE 02 — Database-Driven SEO

- Auditar schema real
- Consolidar autoridade de metadados SEO
- Integrar banco, CMS, Publication Registry e Media
- Implementar gestão global, por módulo, por entidade e por região
- Não criar tabelas concorrentes

### FASE 03 — Cobertura Integral do Ecossistema

- Mapear e integrar todos os módulos públicos: Home, Sobre Nós, Serviços, Vagas, Cursos, AVA público, Blog, Jornal J&S, Notícias, Conteúdos Empresariais, FAQ, Empresas, Candidatos, Clientes, Fornecedores, Parceiros, Banco de Talentos, Perfis Profissionais, Regiões e Plataforma SaaS
- O conteúdo dinâmico deve derivar dos registros reais do banco

### FASE 04 — CMS Institucional

- Tornar Sobre Nós integralmente Database-Driven
- Preservar layout, Framer Motion, animações, imagens, movimentos e componentes existentes
- Integrar FAQ existente sem duplicação
- Reconciliar Blog, Jornal, Notícias, Cursos e AVA com suas fontes canônicas

### FASE 05 — Metadata Engine

- Integrar metadados reais por entidade: Title, Description, Canonical, Robots, Open Graph, Twitter Cards, Imagens sociais, ALT, Autoria, Publisher, Developer, Schema.org, Identidade JSON-LD, Publicação, Datas reais
- Garantir entrega no HTML inicial e paridade com React

### FASE 06 — Identidade J&S e New Wave

- Consolidar identidade empresarial da J&S Empregos LTDA
- Apresentar capacidades públicas comprovadas da plataforma SaaS
- Relacionar legitimamente a New Wave Sistemas Digital Solutions como desenvolvedora
- Preservar atribuição existente no Footer
- Não utilizar conteúdo oculto para manipular posicionamento

### FASE 07 — Media Consolidation

- Mapear todas as imagens por ativo e utilização
- Calcular SHA-256
- Classificar duplicidades
- Organizar pastas canônicas por domínio
- Preservar UUIDs, imagens originais, banners e referências publicadas
- Mapear SRC, SRCSET, ALT, descrição, caption, HREF, hash, dimensões, object key, procedência, licença e visibilidade
- Reconciliar dados com Supabase

### FASE 08 — Semantic Organic Local Engine

- Consolidar autoridade geográfica única
- Relacionar municípios reais, serviços, vagas, profissões, cursos e conteúdo editorial
- Implementar SEO orgânico, local, regional, semântico e programático
- Preservar slugs publicados até migração autorizada
- Não fabricar cobertura geográfica

### FASE 09 — Master Artifacts

- Evoluir os artefatos existentes: JSE_MASTER_MANIFEST.json, JSE_MASTER_SEO.json, JSE_MASTER_CSV.csv, JSE_VISUAL_USAGE_MATRIX.json, JSE_VISUAL_USAGE_MATRIX.csv, public-seo-registry.json, generate-seo-files.mjs, prerender-public-seo.mjs
- Reconciliar Manifest, CSV, mapa de imagens, mapa de HREF, sitemaps e dados estruturados
- Não criar inventários concorrentes

### FASE 10 — Google Integrations

- Implementar as partes locais possíveis de: Places API New, Google Reputation, Search Console API, URL Inspection API, Business Profile APIs, Indexing API para vagas elegíveis
- Reutilizar a célula de Integrações
- Preparar configuração segura
- Registrar credenciais e autorizações externas pendentes
- Não expor secrets

#### Nota de execução — n8n Community local (2026-12-06)

- Usar somente Community Edition self-hosted; sem Cloud, trial ou assinatura.
- A documentação oficial informa que n8n 3.x+ não é publicado no npm. A
  versão npm verificada foi `2.50.7`, compatível com o Node local `24.18.0`.
- A configuração Docker Compose com imagem `3.4.4` permanece preparada para
  migração futura; não foi iniciada. Compose e npm usam armazenamentos
  separados e não devem ser executados como instâncias concorrentes.
- **Estado `PARTIAL` — instalação existente em andamento:** a pasta
  `C:\n8n\node_modules\n8n` existe e foi identificado um processo Node ativo
  cujo comando corresponde a uma instalação em `C:\n8n`. O `package.json` do
  pacote e `node_modules\.bin\n8n.cmd` ainda não existem; a versão instalada
  não pode ser verificada. Não iniciar outro `npm exec`, não encerrar esse
  processo e não iniciar o servidor enquanto a instalação estiver ativa.
- Não há listener em `5678` nem API Key; o workflow Google News RSS continua
  preparado, inativo e sem execução real. O único log npm encontrado no cache
  padrão estava vazio. Uma tentativa anterior de iniciar detached expirou sem
  retornar PID e não deixou listener.
- Após a instalação ativa terminar, verificar a versão pelo CLI existente,
  confirmar que a porta está livre e só então iniciar a cópia em `C:\n8n`.
  Validar `healthz` e `healthz/readiness`, solicitar ao proprietário a criação
  da conta local, importar e executar o RSS. A API Key deve permanecer no
  backend autorizado; não expor no frontend.
- Não alterar `src/lib/n8n.ts`, Supabase ou a infraestrutura Compose nesta
  etapa. Supabase continua sendo a fonte dos dados de negócio.

### FASE 11 — Agent Readiness

- Concluir os 15 critérios da auditoria Hostinger
- Validar HTML inicial, H1, JSON-LD, Organization, sameAs, contatos, links, HTTP 404, Content-Signal, LLMS.txt, Markdown, Link headers e WebMCP
- Eliminar mocks
- Consolidar implementações concorrentes
- Não anunciar servidor MCP inexistente

### FASE 12 — SEO Intelligence Center

- Integrar a inteligência SEO à Central 24H existente
- Utilizar métricas reais e contratos autorizados
- Não criar dashboards com indicadores fictícios

### FASE 13 — Publication Delivery

- Validar: SOURCE → DATABASE → CMS → BUILD → DIST → HTTP → DOM → DISCOVERY
- Não considerar a existência de scripts equivalente à entrega funcional

### FASE 14 — Quality Gates

- Executar efetivamente: SEO Quality Gate, Visual Integrity Gate, Agent Readiness Gate, Semantic HTML Validator, Image Map Validation, Link Discovery, TypeScript, ESLint, Testes, Build, Prerender
- Timeout não representa aprovação

---

## 3. Responsabilidades

### CODEX

- Autoridade de dados, banco, CMS, Media, contratos, Git, armazenamento, Manifest, CSV, integração backend e consolidação arquitetural

### KILO

- SEO técnico, metadata pública, HTML semântico, frontend, JSON-LD, prerender, sitemaps, links, acessibilidade, integração pública e validação visual

### Coordenação

- Não editar simultaneamente os mesmos arquivos
- Comunicar alterações compartilhadas antes da execução

---

## 4. Proteção Permanente

- Preservar CHECK BOULER 24H, CORE, DispatcherMaster, CellRegistry, RBAC, RLS e isolamento multi-tenant
- Preservar banners, imagens, Vagas, Footer, animações, formulários e layouts homologados
- Não realizar refatoração regressiva
- Não criar mocks
- Não perder conteúdo existente
- Não inventar funcionalidades

---

## 5. Autorizações

### Autorizadas

- Commits locais seletivos
- Organização local e limpeza comprovadamente segura
- Auditoria read-only do Supabase
- Criação de documentos de governança

### Bloqueadas

- Operações remotas de banco
- Migrations
- Uploads
- Alterações de RLS
- Secrets
- Push
- Merge remoto
- Deploy
- Exclusão remota de Storage

---

## 6. Definition of Done — J&S Enterprise

- [ ] Funcionalidade existente auditada
- [ ] Código implementado sem duplicidade
- [ ] Dados reais do banco integrados
- [ ] CMS integrado quando aplicável
- [ ] Metadados semânticos resolvidos
- [ ] Imagens, ALT e HREF mapeados
- [ ] Manifest e CSV reconciliados
- [ ] Sitemap atualizado quando elegível
- [ ] Segurança e privacidade validadas
- [ ] Integridade visual preservada
- [ ] Testes de integração executados
- [ ] Build completo homologado
- [ ] Commit local registrado

---

## 7. Critério de Encerramento

Cada requisito precisa ser classificado como:

`NOT_STARTED` → `CONTRACT_ONLY` → `PARTIAL` → `IMPLEMENTED` → `INTEGRATED` → `VALIDATED` → `COMMITTED`

`BLOCKED` deve possuir causa objetiva e evidência.

Não encerrar a operação enquanto existirem requisitos executáveis dentro do escopo autorizado.

Quando uma etapa estiver bloqueada por credenciais ou autorização externa, continuar as demais etapas independentes.

Não retornar apenas os mesmos relatórios.

Executar e entregar código funcional, integração real, evidências e commits locais.

**CHECK → TRACE → CONSOLIDATE → IMPLEMENT → INTEGRATE → RECONCILE → TEST → COMMIT → VALIDATE**
