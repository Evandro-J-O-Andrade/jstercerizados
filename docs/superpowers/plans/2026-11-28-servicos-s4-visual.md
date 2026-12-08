# Serviços S4 Visual Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Ajustar a página `/servicos` para aproximá-la das referências visuais anexadas, mantendo identidade, dados, links, SEO e contratos atuais.

**Architecture:** Reaproveitar a implementação S4 existente e alterar somente a apresentação local da landing. Os dados continuarão vindo de `usePublicServices()`, as imagens continuarão passando pelo resolver existente e os cards continuarão navegando pelos slugs publicados.

**Tech Stack:** React, TypeScript, React Router, Framer Motion, Lucide, CSS escopado, Vitest/Vite.

**Spec:** `JSE_S4_SERVICOS.md`, `ORDEM_JSE_HOME_SERVICOS_FIDELIDADE_PROTEGIDA.md`, `COMANDO_KILO_IMAGENS_EXATAS_HOME_SERVICOS.md`.

## Global Constraints

- Manter o nome institucional `J&S Empregos LTDA` conforme `AGENTS.md`.
- Não alterar Footer, Navbar, Home, Vagas, detalhes de Vagas, `ServicoDetalhe.tsx`, Supabase, hooks/resolvers compartilhados ou CSS global.
- Trabalhar somente na branch `main`; sem reset, checkout, commit, push, deploy ou migration.
- Modificar apenas `src/pages/Servicos.tsx`, `src/pages/servicos-landing.css` e `src/components/servicos-premium/ServicesLandingCard.tsx`, salvo teste específico indispensável.
- Preservar todos os serviços publicados, seus slugs canônicos, estados loading/error/empty, SEO e CTAs reais.
- Não publicar estatísticas, clientes, SLAs ou benefícios não comprovados.

## Review Focus

- Alterações pré-existentes nos três arquivos autorizados: preservar e separar do delta novo; validar com `git diff`.
- Alterações pré-existentes em arquivos protegidos de Vagas: não tocar nem restaurar; comparar apenas como evidência.
- Serviços sem benefício ou imagem resolvida: renderizar fallback existente sem inventar conteúdo.
- Categorias adicionais (`terceirizacao` e futuros serviços): permanecerem acessíveis na grade.
- Mobile 390px: sem overflow horizontal, CTAs legíveis, painéis empilhados e imagens sem corte crítico.

### Task 1: Baseline e contratos da landing

**Files:**

- Modify: `src/pages/Servicos.tsx`
- Modify: `src/components/servicos-premium/ServicesLandingCard.tsx`
- Test: teste específico somente se houver regressão de contrato identificada

- [ ] Confirmar branch, status, diff e arquivos protegidos sem descartar alterações.
- [ ] Confirmar que `usePublicServices()` fornece todos os serviços e que cada card usa o slug canônico.
- [ ] Confirmar que CTAs apontam para WhatsApp/contato reais e que não há métricas fictícias.
- [ ] Escrever teste primeiro para qualquer comportamento novo que precise ser alterado.
- [ ] Ajustar somente contratos locais comprovadamente divergentes.
- [ ] Executar typecheck e teste focado.

### Task 2: Composição visual S4

**Files:**

- Modify: `src/pages/servicos-landing.css`

- [ ] Comparar a composição atual com as referências em hero, dois painéis, cards, processo e CTA final.
- [ ] Ajustar geometria, espaçamento, contraste, hover/focus e responsive apenas sob `.jse-services-premium`.
- [ ] Preservar o conteúdo institucional autorizado e não substituir fotos por screenshots.
- [ ] Manter `prefers-reduced-motion` e evitar regras que afetem Vagas, Home ou detalhes.
- [ ] Executar typecheck, lint dirigido e teste focado.

### Task 3: Evidências e gate S4.1

**Files:**

- Create/modify: somente artefatos de evidência fora do código, se necessário

- [ ] Validar `/servicos` em desktop e mobile, registrando diferenças reais da referência.
- [ ] Testar links dos cards e confirmar que serviços extras continuam visíveis.
- [ ] Verificar que arquivos protegidos não foram modificados pelo trabalho desta etapa.
- [ ] Executar build/typecheck/testes/media-lock disponíveis e reportar falhas sem mascará-las.
- [ ] Parar para homologação do Stage S4.1 antes de qualquer trabalho na Home ou em `/servicos/:slug`.
