/**
 * Barrel público da célula Funcionários (27ª célula — CHECK BOULER 24H).
 *
 * Exporta o contrato, as rotas, as permissões, o contexto, o layout, o container,
 * a sidebar, a navegação, a autorização, os serviços, os tipos e as páginas.
 * O CellRegistry consome `funcionariosCellContract` e `funcionariosRoutes`.
 */

export * from './permissions';
export * from './routes';
export * from './types';
export * from './constants';
export * from './services';
export * from './repositories';
export * from './authorization';
export * from './navigation';
export * from './FuncionariosContext';
export * from './FuncionariosContainer';
export * from './FuncionariosSidebar';
export * from './DashboardFuncionarios';
export { FuncionariosLayout } from './layout';
export { funcionariosCellContract } from './cellContract';

export { MeuDadosPage } from './pages/MeuDadosPage';
export { MeusDocumentosPage } from './pages/MeusDocumentosPage';
export { MeuContratoPage } from './pages/MeuContratoPage';
export { MeuHistoricoPage } from './pages/MeuHistoricoPage';
export {
  FuncionariosPageHeader,
  FuncionariosStatusBadge,
} from './components/FuncionariosPageHeader';
export {
  FuncionariosStateGate,
  FuncionariosLoading,
  FuncionariosError,
  FuncionariosNoTenant,
  FuncionariosForbidden,
  FuncionariosSemVinculo,
  FuncionariosVazio,
} from './components/FuncionariosStates';