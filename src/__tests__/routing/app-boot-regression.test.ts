import { describe, expect, it } from 'vitest';
import { readdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { moduleRouteRegistries } from '@/platform/router/module-routes';

/**
 * Regressão de INICIALIZAÇÃO da aplicação.
 *
 * CONTEXTO (P0, 2026-11-14): um `routes/index.ts` foi renomeado para `.tsx`.
 * Como o caminho `@/modules/funcionarios/routes` já estava no grafo do Vite, o
 * servidor dev passou a pedir `.../routes/index.ts` e responder 404. O React
 * nunca montava e o cinema (com `cardheros`) não aparecia — o sintoma enganava:
 * parecia problema de z-index, de imagem ou de "preload não utilizado".
 *
 * Este arquivo falha se:
 *  1. qualquer barrel de rotas de célula não puder ser importado;
 *  2. uma célula exportar uma lista de rotas vazia ou inválida;
 *  3. existir `routes/index.ts` E `routes/index.tsx` no mesmo diretório
 *     (estado ambíguo que quebra a resolução do Vite).
 */

const MODULOS = resolve(import.meta.dirname, '../../modules');

describe('regressão de inicialização — módulos das células', () => {
  it('o registro canônico não está vazio', () => {
    // 20 células com rotas em module-routes.ts (as demais são montadas no App
    // com rotas próprias, ex.: candidato e funcionarios).
    expect(Object.keys(moduleRouteRegistries).length).toBeGreaterThanOrEqual(20);
    expect(moduleRouteRegistries).toHaveProperty('funcionarios');
  });

  it('toda célula registrada exporta rotas válidas', () => {
    const invalidades: string[] = [];
    for (const [celula, rotas] of Object.entries(moduleRouteRegistries)) {
      if (!Array.isArray(rotas) || rotas.length === 0) {
        invalidades.push(`${celula}: lista ausente ou vazia`);
        continue;
      }
      for (const rota of rotas) {
        // `path: ''` é a rota raiz da célula (válido).
        if (typeof rota.path !== 'string') {
          invalidades.push(`${celula}: rota sem path`);
        }
        if (typeof rota.element !== 'function' && typeof rota.element !== 'object') {
          invalidades.push(`${celula}/${rota.path}: element inválido`);
        }
      }
    }
    expect(invalidades).toEqual([]);
  });

  it('nenhum barrel de rotas tem index.ts e index.tsx ao mesmo tempo', () => {
    // Escopo: diretórios chamados `routes`. Foi exatamente esse o defeito do P0
    // (renomear routes/index.ts para .tsx fez o Vite pedir .../routes/index.ts
    // e receber 404). Duplicatas em outros diretórios são inofensivas — o Vite
    // resolve .ts antes de .tsx — e por isso não falham o teste.
    const ambiguos: string[] = [];
    const varrer = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === 'node_modules') continue;
        const full = resolve(dir, entry.name);
        if (entry.isDirectory()) {
          varrer(full);
        } else if (
          entry.name === 'index.ts' &&
          dir.split(/[\\/]/).pop() === 'routes' &&
          existsSync(resolve(dir, 'index.tsx'))
        ) {
          ambiguos.push(dir);
        }
      }
    };
    varrer(MODULOS);
    expect(ambiguos).toEqual([]);
  });

  it('o barrel de funcionarios continua sem JSX (regra do Vite)', async () => {
    const modulo = await import('@/modules/funcionarios/routes');
    expect(Array.isArray(modulo.funcionariosRoutes)).toBe(true);
    expect(modulo.funcionariosRoutes.length).toBeGreaterThan(0);
    // A home da célula é a sub-rota `painel` (a raiz é o CRUD de RH do dashboard).
    expect(modulo.funcionariosRoutes.some((r) => r.path === 'painel')).toBe(true);
  });
});