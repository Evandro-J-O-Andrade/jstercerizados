/**
 * Navegação da célula Funcionários.
 *
 * Espelha o padrão de `recrutamento/navigation`: um hook devolve a árvore de
 * itens com visibilidade resolvida pela autorização da célula. A sidebar e o
 * cabeçalho consomem este hook; não há lista de links duplicada em componente.
 */

import { useFuncionariosAuthorization } from '@/modules/funcionarios/authorization';
import {
  FUNCIONARIOS_BASE_ROUTE,
  FUNCIONARIOS_ROUTE_KEYS,
} from '@/modules/funcionarios/constants';

export interface FuncionariosNavItem {
  key: string;
  label: string;
  href: string;
  /** Nome do ícone lucide, resolvido pelo `ICON_MAP` da sidebar. */
  icon: string;
  visible: boolean;
  children?: FuncionariosNavItem[];
}

export function useFuncionariosNavigation(): FuncionariosNavItem[] {
  const access = useFuncionariosAuthorization();

  return [
    {
      key: FUNCIONARIOS_ROUTE_KEYS.painel,
      label: 'Meu painel',
      href: `${FUNCIONARIOS_BASE_ROUTE}/${FUNCIONARIOS_ROUTE_KEYS.painel}`,
      icon: 'LayoutDashboard',
      visible: access.painel.read,
      children: [],
    },
    {
      key: FUNCIONARIOS_ROUTE_KEYS.dados,
      label: 'Meus dados',
      href: `${FUNCIONARIOS_BASE_ROUTE}/${FUNCIONARIOS_ROUTE_KEYS.dados}`,
      icon: 'IdCard',
      visible: access.dados.read,
      children: [],
    },
    {
      key: FUNCIONARIOS_ROUTE_KEYS.documentos,
      label: 'Meus documentos',
      href: `${FUNCIONARIOS_BASE_ROUTE}/${FUNCIONARIOS_ROUTE_KEYS.documentos}`,
      icon: 'FolderCheck',
      visible: access.documentos.read,
      children: [],
    },
    {
      key: FUNCIONARIOS_ROUTE_KEYS.contrato,
      label: 'Meu contrato',
      href: `${FUNCIONARIOS_BASE_ROUTE}/${FUNCIONARIOS_ROUTE_KEYS.contrato}`,
      icon: 'FileSignature',
      visible: access.contrato.read,
      children: [],
    },
    {
      key: FUNCIONARIOS_ROUTE_KEYS.historico,
      label: 'Minha jornada',
      href: `${FUNCIONARIOS_BASE_ROUTE}/${FUNCIONARIOS_ROUTE_KEYS.historico}`,
      icon: 'Route',
      visible: access.historico.read,
      children: [],
    },
  ];
}

/** Todos os itens de navegação, incluindo os não visíveis (para teste/auditoria). */
export function funcionariosNavigationItems(): Omit<FuncionariosNavItem, 'visible'>[] {
  return [
    {
      key: FUNCIONARIOS_ROUTE_KEYS.painel,
      label: 'Meu painel',
      href: `${FUNCIONARIOS_BASE_ROUTE}/${FUNCIONARIOS_ROUTE_KEYS.painel}`,
      icon: 'LayoutDashboard',
    },
    {
      key: FUNCIONARIOS_ROUTE_KEYS.dados,
      label: 'Meus dados',
      href: `${FUNCIONARIOS_BASE_ROUTE}/${FUNCIONARIOS_ROUTE_KEYS.dados}`,
      icon: 'IdCard',
    },
    {
      key: FUNCIONARIOS_ROUTE_KEYS.documentos,
      label: 'Meus documentos',
      href: `${FUNCIONARIOS_BASE_ROUTE}/${FUNCIONARIOS_ROUTE_KEYS.documentos}`,
      icon: 'FolderCheck',
    },
    {
      key: FUNCIONARIOS_ROUTE_KEYS.contrato,
      label: 'Meu contrato',
      href: `${FUNCIONARIOS_BASE_ROUTE}/${FUNCIONARIOS_ROUTE_KEYS.contrato}`,
      icon: 'FileSignature',
    },
    {
      key: FUNCIONARIOS_ROUTE_KEYS.historico,
      label: 'Minha jornada',
      href: `${FUNCIONARIOS_BASE_ROUTE}/${FUNCIONARIOS_ROUTE_KEYS.historico}`,
      icon: 'Route',
    },
  ];
}