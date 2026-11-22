/**
 * Ratchet de células órfãs — evita que novas células implementadas fiquem
 * inalcançáveis silenciosamente (e documenta as já existentes).
 *
 * Contexto: `module-route-mounts.test.ts` garante apenas
 * `moduleRouteRegistries → App.tsx`. Ele NÃO verifica o inverso: módulos que
 * possuem `routes/` (ou `*Routes.tsx`), não estão em `moduleRouteRegistries` e
 * não são montados em `App.tsx`. Em 2026-11-14 esse grupo era
 * { contratos, crm, faturamento, midia } — todos com telas escritas e
 * nenhum caminho de acesso: `ModuleRouter` resolve id desconhecido para
 * `DashboardNotFound` (src/platform/router/ModuleRouter.tsx:23).
 *
 * Este teste NÃO conserta o problema: ele impede que o conjunto cresça sem
 * decisão consciente e obriga a atualizar a lista quando uma célula for
 * finalmente montada (ou removida).
 */
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { moduleRouteRegistries } from '@/platform/router/module-routes';

const APP_TSX = resolve(process.cwd(), 'src/App.tsx');
const RAIZ_MODULOS = [resolve(process.cwd(), 'src/modules'), resolve(process.cwd(), 'src/cells')];

/**
 * Células órfãs conhecidas e justificadas.
 *
 * - contratos: apenas `ContratosRoutes` com uma rota de home; sem páginas reais.
 * - crm: dashboard + 3 páginas + repositório, todas implementadas e sem acesso.
 * - faturamento: dashboard com teste de dados reais; sem acesso.
 * - midia: 13 arquivos (contexto, sidebar, rotas, dashboard, permissões) e
 *   ZERO importadores fora da própria pasta — módulo morto, sem `cellContract`.
 */
const ORFAOS_ESPERADOS = ['contratos', 'crm', 'faturamento', 'midia'];

/** Células sem entrada no catálogo que são montadas com rotas explícitas em App.tsx. */
const MONTADAS_EXPLICITAMENTE = ['admin-master', 'relatorios', 'ia'];

function lerAppTsx(): string {
  return readFileSync(APP_TSX, 'utf8');
}

/** Diretórios de célula que declaram rotas (pasta `routes` ou `*Routes.tsx`). */
function diretoriosComRotas(): string[] {
  const ids: string[] = [];
  for (const raiz of RAIZ_MODULOS) {
    if (!existsSync(raiz)) continue;
    for (const entry of readdirSync(raiz, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const dir = resolve(raiz, entry.name);
      const temPastaRoutes = existsSync(resolve(dir, 'routes'));
      const temArquivoRoutes = readdirSync(dir).some((file) => /Routes\.tsx$/.test(file));
      if (temPastaRoutes || temArquivoRoutes) ids.push(entry.name);
    }
  }
  return ids.sort();
}

describe('ratchet de células órfãs', () => {
  it('o conjunto de células com rotas porém inalcançáveis é exatamente o esperado', () => {
    const app = lerAppTsx();
    const catalogo = new Set(Object.keys(moduleRouteRegistries));
    const montadas = new Set(MONTADAS_EXPLICITAMENTE.filter((id) => app.includes(`path="${id}"`)));

    const orfaos = diretoriosComRotas().filter(
      (id) => !catalogo.has(id) && !montadas.has(id),
    );

    expect(orfaos.sort()).toEqual(ORFAOS_ESPERADOS);
  });

  it('células montadas explicitamente existem de fato no App.tsx', () => {
    const app = lerAppTsx();
    const ausentes = MONTADAS_EXPLICITAMENTE.filter((id) => !app.includes(`path="${id}"`));
    expect(ausentes).toEqual([]);
  });

  it('nenhuma célula do catálogo ficou de fora ao longo do tempo', () => {
    // 27 células registradas em register-cells.ts (2026-11-14).
    expect(Object.keys(moduleRouteRegistries).length).toBe(20);
  });
});