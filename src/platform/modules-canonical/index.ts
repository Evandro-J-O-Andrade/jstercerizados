/**
 * modules-canonical - Fonte canônica baseada em células CHECK BOULER 24H
 * Usa CellRegistry como fonte única. Sem dependência estrutural do legado.
 */
export {
  getAvailableModulesFromCellRegistry,
  getModuleDefinitionById,
  resolveModuleFromPathname,
  cellContractToModuleDefinition,
} from '@/core/cells/cell-to-module-definition';

export type {
  ModuleDefinition,
  ModuleFeature,
  ModuleAction,
  ModuleCategory,
} from '@/core/contracts/module-contract';

export type { CellContract, CellRoute } from '@/core/types';
