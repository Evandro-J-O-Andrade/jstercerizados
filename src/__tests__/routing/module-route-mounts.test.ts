/**
 * Regressão de montagem de rotas por célula.
 *
 * Contexto: várias células tinham `homeRoute` e rotas registradas em
 * `module-routes.ts`, mas o `App.tsx` montava a rota como caminho fixo
 * (`path="servicos"` em vez de `path="servicos/*"`). Resultado: o dashboard
 * respondia, mas TODOS os links internos (`/dashboard/servicos/ordens`,
 * `/dashboard/rh/colaboradores`, ...) caíam em 404.
 *
 * Este teste garante que toda célula com rotas de módulo esteja montada como
 * sub-árvore, permitindo que as sub-rotas existam de fato.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { moduleRouteRegistries } from '@/platform/router/module-routes';

const APP_TSX = resolve(process.cwd(), 'src/App.tsx');

/**
 * Células cujas rotas NÃO ficam sob `/dashboard/<id>/*`.
 *
 * O Candidato deixou de ser exceção: o antigo Portal do Candidato foi extinto e
 * a célula passou a ser montada como sub-árvore canônica em
 * `/dashboard/candidato/*` (o caminho `/candidato/*` é apenas redirecionamento
 * de compatibilidade). Nenhuma célula é exceção atualmente.
 */
const EXCEÇÕES = new Set<string>([]);

function lerAppTsx(): string {
  return readFileSync(APP_TSX, 'utf8');
}

function montaComoSubArvore(app: string, id: string): boolean {
  return app.includes(`path="${id}/*"`);
}

describe('montagem de rotas das células no App.tsx', () => {
  const ids = Object.keys(moduleRouteRegistries).sort();

  it('todas as células com rotas de módulo estão montadas como sub-árvore', () => {
    const app = lerAppTsx();
    const faltando = ids
      .filter((id) => !EXCEÇÕES.has(id))
      .filter((id) => !montaComoSubArvore(app, id));

    expect(faltando).toEqual([]);
  });

  it('células previamente montadas como caminho fixo usam sub-árvore', () => {
    const app = lerAppTsx();

    // Defeito corrigido: `path="servicos"` e `path="rh"` quebravam as sub-rotas.
    expect(montaComoSubArvore(app, 'servicos')).toBe(true);
    expect(montaComoSubArvore(app, 'rh')).toBe(true);

    expect(app).not.toMatch(/path="servicos"\s/);
    expect(app).not.toMatch(/path="rh"\s/);
  });

  it('exceções declaradas não possuem mais uma célula registrada', () => {
    const ids = Object.keys(moduleRouteRegistries);
    const orfas = [...EXCEÇÕES].filter((id) => !ids.includes(id));
    expect(orfas).toEqual([]);
  });

  it('cada célula montada usa o ModuleRouter canônico', () => {
    const app = lerAppTsx();
    const ids = Object.keys(moduleRouteRegistries).filter(
      (id) => !EXCEÇÕES.has(id),
    );

    const semModuleRouter = ids.filter((id) => {
      const marcador = `path="${id}/*"`;
      const inicio = app.indexOf(marcador);
      if (inicio === -1) return false;
      // Bloco da rota: até o fechamento `/>` seguinte.
      const bloco = app.slice(inicio, app.indexOf('/>', inicio));
      return !bloco.includes('<ModuleRouter');
    });

    expect(semModuleRouter).toEqual([]);
  });
});