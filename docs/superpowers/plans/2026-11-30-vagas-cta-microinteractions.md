# Vagas CTA Microinteractions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to execute this plan.

**Goal:** Dar feedback visual premium e acessível aos CTAs já existentes do módulo público de Vagas, sem alterar rotas, handlers, markup, conteúdo ou layout editorial.

**Architecture:** A implementação será exclusivamente CSS e ficará limitada às classes já usadas pelos CTAs de Vagas. Um preenchimento marrom por gradiente deslizará sobre o dourado; hover/focus elevarão discretamente, active dará feedback de toque e `prefers-reduced-motion` removerá movimento. Nenhuma dependência ou componente novo será introduzido.

**Tech Stack:** CSS, React 18, TypeScript, Vitest, ESLint, Vite, Playwright/browser local.

**Spec:** `docs/superpowers/specs/2026-11-30-home-service-links-vagas-cta-design.md`

## Global Constraints

- Autorização excepcional limita a modificação protegida a `src/components/vagas/vacancy-portal.css` e a um teste de contrato CSS focado.
- Não modificar páginas, componentes TSX, rotas, dados, imagens, manifests ou outros estilos de Vagas.
- Reutilizar os tokens institucionais existentes; não adicionar dependência.
- Não alterar footer nem identidade **J&S Empregos LTDA**.
- Manter esta mudança fora do manifesto seletivo da Release A.
- Não executar commit, push, deploy ou migration.

## Review Focus

- Os seletores devem ficar restritos a `.jse-vp__button--primary` e `.jse-vp__card-apply`.
- O estado normal permanece dourado; hover/focus usa marrom institucional e texto dourado claro.
- A geometria e o fluxo dos componentes não podem mudar.
- Reduced motion deve remover transições e transforms relevantes.

---

### Task 1: Criar o contrato testável dos estados visuais

**Files:**

- Create: `src/components/vagas/vacancy-cta-css-contract.test.ts`
- Test: `src/components/vagas/vacancy-cta-css-contract.test.ts`

- [ ] Criar teste que leia `vacancy-portal.css` e exija preenchimento deslizante, duração entre 250–400ms, elevação, sombra, active, focus-visible e reduced motion para os dois seletores autorizados.
- [ ] Executar o teste focado e confirmar RED antes da alteração CSS.

### Task 2: Implementar a microinteração CSS autorizada

**Files:**

- Modify: `src/components/vagas/vacancy-portal.css`
- Test: `src/components/vagas/vacancy-cta-css-contract.test.ts`

- [ ] Revalidar o diff concorrente antes da edição.
- [ ] Aplicar camada marrom deslizante sobre o dourado usando gradiente/background-size, sem alterar markup.
- [ ] Aplicar transição suave de 250–400ms, `translateY(-2px)`, sombra discreta e texto dourado claro em hover/focus-visible.
- [ ] Aplicar `scale(0.98)` no active para mouse e toque.
- [ ] Preservar/anexar foco visível acessível.
- [ ] Garantir que `prefers-reduced-motion` neutralize transições e transforms.
- [ ] Executar o teste focado e confirmar GREEN.

### Task 3: Homologar interação e ausência de regressão

**Files:**

- Verify: `src/components/vagas/vacancy-portal.css`
- Verify: `src/components/vagas/vacancy-cta-css-contract.test.ts`

- [ ] Executar os testes focados de Vagas relevantes sem modificar seus arquivos.
- [ ] Executar ESLint no novo teste.
- [ ] Executar TypeScript e build Vite.
- [ ] Validar visualmente em navegador: normal, hover, active, teclado, viewport móvel e reduced motion.
- [ ] Confirmar que navegação/handlers continuam intactos e que nenhum arquivo protegido adicional mudou.
- [ ] Produzir a matriz `Componente | Arquivo | CTA | Estado anterior | Estado corrigido | Testes`.
