# Portal de Vagas e Candidatura Real Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Persistir candidaturas autenticadas no Supabase e consolidar o portal premium sem reconstruir o visual já implementado.

**Architecture:** Um serviço pequeno resolve identidade/candidato, verifica duplicidade e usa o repository canônico de `applications`. O formulário público separa candidatura autenticada persistida de apresentação visitante por WhatsApp; upload permanece fora do escopo até o contrato privado ser reconciliado.

**Tech Stack:** React 19, TypeScript, React Hook Form, Zod, Supabase, Vitest/RTL.

**Spec:** `docs/superpowers/specs/2026-11-19-portal-vagas-candidatura-real-design.md`

## Global Constraints

- Preservar J&S Empregos LTDA e o footer existente.
- Sem migrations, mudanças de RLS, Auth, Storage remoto, push ou deploy.
- Sucesso somente após persistência confirmada.
- Nenhum mock pode ser apresentado como persistência real.

## Review Focus

- Sessão ausente deve preservar retorno à vaga.
- Tenant ou pessoa ausentes não podem produzir consulta/gravação inválida.
- Candidatura duplicada deve retornar a existente sem novo insert.
- Erro de RLS/rede deve manter dados digitados e mostrar recuperação.
- WhatsApp não pode substituir o registro em `applications`.

---

### Task 1: Serviço de candidatura própria

**Files:**

- Create: `src/services/job-application.service.ts`
- Test: `src/services/job-application.service.test.ts`

**Interfaces:**

- Consumes: `jobId`, `personId`, `tenantId`, `coverLetter` e cliente Supabase.
- Produces: `submitOwnJobApplication(input)` com estados `created | existing` e candidatura persistida.

- [ ] Escrever testes falhando para criação, duplicidade, candidato ausente e erro de persistência.
- [ ] Executar testes e confirmar RED.
- [ ] Implementar resolução do candidato, verificação de duplicidade e insert tipado.
- [ ] Executar testes e confirmar GREEN.

### Task 2: Formulário híbrido e estados honestos

**Files:**

- Modify: `src/components/forms/JobApplicationForm.tsx`
- Test: `src/components/forms/JobApplicationForm.test.tsx`

**Interfaces:**

- Consumes: vaga real, `useAuth()` e `submitOwnJobApplication()`.
- Produces: login/retorno, envio persistido, duplicidade, erro e protocolo; para visitante, formulário completo que prepara WhatsApp sem persistência simulada.

- [ ] Escrever testes falhando para visitante, sucesso persistido, duplicidade e falha.
- [ ] Executar testes e confirmar RED.
- [ ] Implementar estados sem prometer upload.
- [ ] Executar testes e confirmar GREEN.

### Task 3: Integração e regressão do detalhe

**Files:**

- Modify: `src/pages/VagaDetalhe.tsx`
- Test: `src/pages/VagaDetalhe.test.tsx`

**Interfaces:**

- Consumes: `JobApplicationForm` com ID real e URL de retorno.
- Produces: mini landing sem regressão e CTA real.

- [ ] Cobrir vaga válida, inexistente e candidatura no detalhe.
- [ ] Confirmar que compartilhamento WhatsApp continua separado da candidatura.
- [ ] Executar suíte direcionada, ESLint, TypeScript e build.

### Task 4: Dependências visuais e paginação

**Files:**

- Reconcile: `src/components/editorial/jse-editorial-portal.css`
- Reconcile: `src/components/vagas/vacancy-portal.css`
- Reconcile: `src/components/vagas/vacancyPhotos.ts`
- Reconcile: `public/images/vagas/**`
- Modify/Test later: `src/pages/Vagas.tsx`, `src/pages/Vagas.test.tsx`

- [ ] Versionar apenas dependências comprovadamente usadas pelo portal atual.
- [ ] Adicionar teste de composição e estados da listagem.
- [ ] Planejar paginação/load-more sem mascarar o limite atual de 20 registros.
- [ ] Validar desktop/mobile e dark/light em navegador.
