# Task 2 — Listagem `/vagas` completa e navegável

Leia `docs/superpowers/specs/2026-11-19-vagas-stage02-design.md` e AGENTS.md.

## Arquivos sob sua gestão exclusiva

- `src/pages/Vagas.tsx`
- `src/components/vagas/VacancyCard.tsx`
- `src/components/vagas/vacancy-portal.css`
- `src/__tests__/public/vagas-portal.test.tsx`

Não edite nenhum outro arquivo. Não faça commit.

## Interfaces vindas da Task 1

- `resolveVacancyVisual(input, 'card')`
- Passe `jobImagePurpose: vaga.imagemFinalidade` no input do resolver.
- A saída possui `width` e `height`; use dimensões reservadas quando disponíveis.

## Implementação

- Preserve hero, sidebar, dados reais, filtros atuais e componentes maduros.
- Sincronize busca, localização, contrato, modalidade, categoria e página com `URLSearchParams` sem loops.
- Adicione botão limpar visível quando busca/filtros estiverem ativos.
- Implemente paginação local explícita, 9 vagas por página; resetar para página 1 quando filtros mudarem e limitar página fora do intervalo.
- Não invente destaque. Se o domínio não trouxer flag real, mantenha a seção atual identificada como oportunidades recentes, sem alegar patrocínio/destaque editorial.
- Links internos não abrem nova aba.
- Cards usam finalidade `card`, dimensões, `sizes`, lazy loading fora do primeiro card e cargo como protagonista.
- Preserve loading, erro, vazio e sem resultados.
- Dark/light e mobile sem overflow.

## TDD e validação

Adicione testes para URL, paginação, reset/clamp, clear, sidebar, links e atributos de imagem. Rode Vitest direcionado, ESLint e `tsc --noEmit`. Escreva report em `.superpowers/sdd/vagas-stage02/task-2-report.md`.
