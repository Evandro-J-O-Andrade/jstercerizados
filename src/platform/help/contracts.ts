/**
 * Contratos da Central de Ajuda Contextual (Fase A — local, sem migrations).
 *
 * Define a tipagem estável para resolução de ajuda por célula, rota,
 * formulário, campo e ação. Sem mocks de banco, sem HTML executável,
 * sem dados sensíveis de formulário.
 */

export type HelpTarget = {
  /** id do CellRegistry (não label visível) */
  cellId: string;
  /** rota canônica registrada, sem dados pessoais */
  routePattern: string;
  /** ex. list, detail, create, edit */
  viewKey?: string;
  /** id estável de formulário */
  formKey?: string;
  /** chave estável da definição de campo */
  fieldKey?: string;
  /** save, upload, approve, match, publish... */
  actionKey?: string;
};

export type HelpSessionContext = HelpTarget & {
  tenantId: string | null;
  locale: string;
  roleKeys: string[];
  permissionKeys: string[];
};

export type HelpBlockKind =
  | 'text'
  | 'list'
  | 'example'
  | 'requirement'
  | 'prerequisite'
  | 'troubleshoot'
  | 'nextStep'
  | 'source';

export interface HelpBlock {
  id: string;
  kind: HelpBlockKind;
  title: string | null;
  content: string;
  order: number;
}

export interface HelpEntry {
  id: string;
  slug: string;
  title: string;
  summary: string;
  bodyBlocks: readonly HelpBlock[];
  tutorialSlug?: string;
  updatedAt: string;
  version: number;
  /** slug do módulo AVA quando houver tutorial vinculado */
  avaModule?: string;
}

export type HelpEntryScope = 'global' | 'tenant';

export interface HelpEntryBinding {
  entry: HelpEntry;
  target: HelpTarget;
  /** tenant opcional: quando ausente, entra como global */
  tenantId?: string | null;
  scope: HelpEntryScope;
  locale: string;
  requiredPermissionKeys: string[];
  published: boolean;
  priority: number;
}

export type HelpStatus = 'ready' | 'empty' | 'error' | 'loading';
