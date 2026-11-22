/**
 * Envolve uma página da célula no layout da célula.
 *
 * Fica em arquivo `.tsx` separado porque usa JSX; `routes/index.ts` precisa
 * permanecer `.ts`: o caminho `@/modules/funcionarios/routes` já está no grafo
 * de módulos do Vite, e renomear o arquivo para `.tsx` faz o servidor dev pedir
 * a URL antiga (`.../routes/index.ts`) e receber 404, derrubando a aplicação
 * inteira com "Failed to load resource".
 */

import type { ComponentType } from 'react';
import { FuncionariosLayout } from '@/modules/funcionarios/layout';

/**
 * Monta a página dentro do `FuncionariosLayout` (provider + fronteira de
 * conteúdo). O `displayName` mantém a árvore legível em DevTools e em falhas de
 * renderização.
 */
export function withLayout(Component: ComponentType): ComponentType {
  function WithFuncionariosLayout() {
    return (
      <FuncionariosLayout>
        <Component />
      </FuncionariosLayout>
    );
  }
  WithFuncionariosLayout.displayName = `WithFuncionariosLayout(${
    Component.displayName || Component.name || 'Component'
  })`;
  return WithFuncionariosLayout;
}