# Task 1 — Contrato editorial de mídia por finalidade

Leia primeiro: `docs/superpowers/specs/2026-11-19-vagas-stage02-design.md`.

## Responsabilidade

Implementar, com TDD, um único contrato editorial para card, hero, sidebar e Insider, estendendo `vacancyVisual` sem criar resolver concorrente.

## Arquivos sob sua gestão exclusiva

- Criar `src/components/vagas/vacancyMediaManifest.ts`
- Modificar `src/components/vagas/vacancyVisual.ts`
- Modificar `src/components/vagas/vacancyPhotos.ts`
- Criar `src/components/vagas/vacancyMediaManifest.test.ts`
- Modificar `src/components/vagas/vacancyVisual.test.ts`

Não edite nenhum outro arquivo. Não faça commit.

## Contrato

Produzir `resolveVacancyMedia(input, purpose): VacancyMedia | null` com `purpose: 'card' | 'hero' | 'sidebar' | 'insider'`. A saída precisa carregar URL, alt, dimensões nativas, objectPosition, `illustrative` e `approvedForPublication`.

## Regras obrigatórias

- Reutilizar o resolver/catálogo atual; não alimentar `mediaRegistry.ts`.
- Mídia real e publicável da vaga continua com precedência.
- Empresa confidencial nunca recebe logo ou foto empresarial.
- Assets com `approved_for_publication=false` nunca são retornados.
- Administrativo: somente os cinco assets aprovados do Stage 02 e apenas para `assistente-administrativo-remoto`, `auxiliar-administrativo`, `assistente-de-compras`.
- Laminação: usar somente assets Stage 01 existentes/aprovados no repositório.
- Insider exige mídia distinta do hero; se não houver, retornar vazio.
- Atendimento, Tecnologia e Logística não podem usar os 15 previews bloqueados.
- Não inventar vínculo com empresa ou ambiente real.

## Testes mínimos

- asset bloqueado nunca resolve;
- confidencialidade impede mídia empresarial;
- card e hero são distintos quando disponíveis;
- Insider não repete hero;
- slug administrativo permitido resolve os assets aprovados;
- slug fora da allowlist não recebe fotografia administrativa;
- fallback institucional permanece funcional.

## Validação

Execute Vitest direcionado, ESLint dos arquivos alterados e `tsc --noEmit`. Registre resultados em `.superpowers/sdd/vagas-stage02/task-1-report.md`.
