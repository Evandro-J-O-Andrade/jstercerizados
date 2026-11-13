import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { useIntro } from '@/contexts/IntroContext';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { FirstAccessRoute } from '@/components/auth/FirstAccessRoute';
import { AuthRoute } from '@/components/auth/AuthRoute';
import { PermissionGuard } from '@/components/auth/PermissionGuard';
import { ErrorBoundary } from '@/components/error/ErrorBoundary';
import { ToastProvider } from '@/components/feedback';
import { RouteLoadingFallback } from '@/components/ui/RouteLoadingFallback';
import { CinematicShowcase } from '@/components/sections/CinematicShowcase';
import {
  shouldShowCinema,
  shouldSkipIntroOnEntry,
} from '@/components/sections/cinema-gate';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { AppShell } from '@/components/layout/AppShell';
import { FloatingHelpWidgets } from '@/components/layout/FloatingHelpWidgets';
import NotFound from '@/pages/NotFound';
import DashboardHome from '@/pages/dashboard/DashboardHome';
import ModuleHubPage from '@/components/navigation/ModuleHubPage';
import { SuportePage } from '@/pages/dashboard/SuportePage';
import TenantsPage from '@/pages/dashboard/TenantsPage';
import OnboardingPage from '@/pages/dashboard/OnboardingPage';
import AssinaturasPage from '@/pages/dashboard/AssinaturasPage';
import GestaoSaaSPage from '@/pages/dashboard/GestaoSaaSPage';
import RolesPermissoesPage from '@/pages/dashboard/RolesPermissoesPage';
import UsuariosPage from '@/pages/dashboard/UsuariosPage';
import AuditoriaPage from '@/pages/dashboard/AuditoriaPage';

import IaPage from '@/pages/dashboard/IaPage';
import SegurancaPage from '@/pages/dashboard/SegurancaPage';
import { ModuleRouter } from '@/platform/router';
import { moduleRouteRegistries } from '@/platform/router/module-routes';
import { MODULE_PERMISSION_MAP } from '@/core/permissions/modulePermissionMap';
import Almoxarifado from '@/pages/dashboard/Almoxarifado';
import AdminMasterDashboardPage from '@/modules/admin-master/dashboard/AdminMasterDashboardPage';
import GlobalCommandPage from '@/pages/dashboard/GlobalCommandPage';
import PessoasPage from '@/modules/admin-master/pages/PessoasPage';
import AdminMasterCandidatosPage from '@/modules/admin-master/pages/candidatos/AdminMasterCandidatosPage';
import AdminMasterCandidatoDetalhePage from '@/modules/admin-master/pages/candidatos/AdminMasterCandidatoDetalhePage';
import AdminMasterCandidatoEditarPage from '@/modules/admin-master/pages/candidatos/AdminMasterCandidatoEditarPage';
import VisaoGeral from '@/pages/dashboard/VisaoGeral';
import AuthTerms from '@/pages/auth/Termos';
import AuthWelcome from '@/pages/auth/BoasVindas';
import AuthCallback from '@/pages/auth/AuthCallback';
import TenantSelectionPage from '@/pages/auth/TenantSelectionPage';
import { AdminTenantProvider, AdminTenantLayout } from '@/modules/admin-tenant';
import { FiscalLayout } from '@/modules/fiscal/layout/FiscalLayout';
import { EstoqueLayout } from '@/modules/estoque/layout/EstoqueLayout';
import { SuporteLayout } from '@/modules/suporte/layout/SuporteLayout';
import { FinanceiroLayout } from '@/modules/financeiro/layout/FinanceiroLayout';
import { EmpresasLayout } from '@/modules/empresas/layout/EmpresasLayout';
import { ContabilidadeLayout } from '@/modules/contabilidade/layout/ContabilidadeLayout';
import { AdminLayout } from '@/modules/admin/layout/AdminLayout';
import { OperacoesLayout } from '@/modules/operacoes/layout/OperacoesLayout';
import { PosLayout } from '@/modules/pos/layout/PosLayout';
import { MediaLayout } from '@/modules/media/layout/MediaLayout';
import MinhaConta from '@/pages/MinhaConta';
import { registerAllCells } from '@/core/cells';
import { AdminProvider } from '@/modules/admin/AdminContext';

// Registra todas as células operacionais do CHECK BOULER 24H no CellRegistry
// e no DispatcherMaster na inicialização da aplicação.
registerAllCells();

const Home = lazy(() => import('@/pages/Home'));
const Sobre = lazy(() => import('@/pages/Sobre'));
const PublicServicos = lazy(() => import('@/pages/Servicos'));
const ServicoDetalhe = lazy(() => import('@/pages/ServicoDetalhe'));
const Vagas = lazy(() => import('@/pages/Vagas'));
const VagaDetalhe = lazy(() => import('@/pages/VagaDetalhe'));
const Empresas = lazy(() => import('@/pages/Empresas'));
const DivulgarVaga = lazy(() => import('@/pages/DivulgarVaga'));
const Candidatos = lazy(() => import('@/pages/Candidatos'));
const Clientes = lazy(() => import('@/pages/Clientes'));
const Blog = lazy(() => import('@/pages/Blog'));
const Parceiros = lazy(() => import('@/pages/Parceiros'));
const Fornecedores = lazy(() => import('@/pages/Fornecedores'));
const ProcessoSeletivo = lazy(() => import('@/pages/ProcessoSeletivo'));
const TrabalheConosco = lazy(() => import('@/pages/TrabalheConosco'));
const PublicSuporte = lazy(() => import('@/pages/Suporte'));
const FAQ = lazy(() => import('@/pages/FAQ'));
const Contato = lazy(() => import('@/pages/Contato'));
const Privacidade = lazy(() => import('@/pages/Privacidade'));
const Termos = lazy(() => import('@/pages/Termos'));
const Cadastro = lazy(() => import('@/pages/Cadastro'));
const Login = lazy(() => import('@/pages/Login'));
const EntrarHub = lazy(() => import('@/pages/auth/Entrar'));
const EntrarAdmin = lazy(() =>
  import('@/pages/auth/EntrarContexto').then((m) => ({
    default: m.EntrarAdmin,
  })),
);
const EntrarCandidato = lazy(() =>
  import('@/pages/auth/EntrarContexto').then((m) => ({
    default: m.EntrarCandidato,
  })),
);
const EntrarEmpresa = lazy(() =>
  import('@/pages/auth/EntrarContexto').then((m) => ({
    default: m.EntrarEmpresa,
  })),
);
const CadastroCandidato = lazy(() => import('@/pages/CadastroCandidato'));
const CadastroEmpresa = lazy(() => import('@/pages/CadastroEmpresa'));
const RecuperarSenha = lazy(() => import('@/pages/RecuperarSenha'));
const RedefinirSenha = lazy(() => import('@/pages/RedefinirSenha'));
import { CandidatoLegacyRedirect } from '@/modules/candidato/CandidatoLegacyRedirect';
const Onboarding = lazy(() => import('@/pages/Onboarding'));
const PrimeiroAcessoTermos = lazy(
  () => import('@/pages/primeiro-acesso/Termos'),
);
const PrimeiroAcessoSenha = lazy(() => import('@/pages/primeiro-acesso/Senha'));
import ProcessosSeletivosPage from '@/pages/dashboard/ProcessosSeletivos';
import EtapasPage from '@/pages/dashboard/Etapas';
import FuncionariosPage from '@/pages/dashboard/Funcionarios';
import FuncionarioDetalhe from '@/pages/dashboard/FuncionarioDetalhe';
import DocumentosRhPage from '@/pages/dashboard/DocumentosRh';
import RelatoriosPage from '@/pages/dashboard/Relatorios';
import RbacAuditPage from '@/pages/dashboard/RbacAuditPage';
import CompanyRelationshipsPage from '@/pages/dashboard/CompanyRelationshipsPage';
import NotificationsPage from '@/pages/dashboard/NotificationsPage';
import ApplicationDetailPage from '@/pages/dashboard/ApplicationDetailPage';
import SessoesPage from '@/pages/dashboard/SessoesPage';
import RelatorioFinanceiroPage from '@/pages/dashboard/relatorios/RelatorioFinanceiroPage';
import RelatorioRhPage from '@/pages/dashboard/relatorios/RelatorioRhPage';
import RelatorioRecrutamentoPage from '@/pages/dashboard/relatorios/RelatorioRecrutamentoPage';
import RelatorioCrmPage from '@/pages/dashboard/relatorios/RelatorioCrmPage';
import RelatorioFaturamentoPage from '@/pages/dashboard/relatorios/RelatorioFaturamentoPage';
import RelatorioFiscalPage from '@/pages/dashboard/relatorios/RelatorioFiscalPage';
import RelatorioContabilidadePage from '@/pages/dashboard/relatorios/RelatorioContabilidadePage';
import RelatorioEstoquePage from '@/pages/dashboard/relatorios/RelatorioEstoquePage';
import RelatorioAlmoxarifadoPage from '@/pages/dashboard/relatorios/RelatorioAlmoxarifadoPage';
import RelatorioServicosPage from '@/pages/dashboard/relatorios/RelatorioServicosPage';
import RelatorioSuportePage from '@/pages/dashboard/relatorios/RelatorioSuportePage';
import { AvaProvider } from '@/modules/ava/context/AvaContext';

function App() {
  const { introComplete, setIntroComplete } = useIntro();
  const location = useLocation();
  // O cinema é exclusivo da Home. Em /vagas/:slug, /servicos/:slug, /blog/:slug e
  // demais rotas públicas o conteúdo solicitado aparece direto, sem exigir que o
  // visitante assista à abertura (a rota já é o deep link indexado).
  // Evita inert/aria-hidden no HTML inicial para que conteúdo pré-renderizado permaneça acessível sem JS.
  const [interactive, setInteractive] = useState(false);

  useEffect(() => {
    setInteractive(true);
  }, []);

  // Entrada direta em rota que não é a Home: encerra a introdução sem exibi-la,
  // para que a navegação interna até a Home também não comece com o cinema.
  const skipIntroOnce = useRef(false);
  useEffect(() => {
    if (skipIntroOnce.current) return;
    skipIntroOnce.current = true;
    if (shouldSkipIntroOnEntry(location.pathname) && !introComplete) {
      setIntroComplete(true);
    }
  }, [location.pathname, introComplete, setIntroComplete]);

  const handleIntroFinish = useCallback(() => {
    setIntroComplete(true);
  }, [setIntroComplete]);

  const showCinema = shouldShowCinema({
    pathname: location.pathname,
    introComplete,
    interactive,
  });
  const suppressUnderlying = interactive && showCinema;

  return (
    <>
      <div aria-hidden={suppressUnderlying || undefined} inert={suppressUnderlying || undefined}>
        <RoutesAndLayout />
      </div>
      <AnimatePresence mode="wait">
        {showCinema && (
          <CinematicShowcase key="intro" onFinish={handleIntroFinish} />
        )}
      </AnimatePresence>
    </>
  );
}

function RoutesAndLayout() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <Routes>
          <Route
            path="/dashboard/*"
            element={
              <AuthRoute>
                <ProtectedRoute
                  allowedRoles={[
                    'admin_master',
                    'tenant_admin',
                    'operations_manager',
                    'operations_operator',
                    'commercial',
                    'finance',
                    'finance_manager',
                    'recruiter',
                    'rh_manager',
                    'stock_manager',
                    'security_manager',
                    'facilities_manager',
                    'lawyer',
                    'it_operator',
                    'support_agent',
                    'viewer',
                    'company_representative',
                    // Célula Candidato: o candidato é dono da própria célula em
                    // /dashboard/candidato. O restante de /dashboard/* continua
                    // bloqueado pelo hardlock de RBAC em ProtectedRoute
                    // (isCandidatoCellPath).
                    'candidato',
                  ]}
                >
                  <AppShell />
                </ProtectedRoute>
              </AuthRoute>
            }
          >
            <Route path="" element={<DashboardHome />} />
            <Route path="modulos" element={<ModuleHubPage />} />
            <Route
              path="analitico"
              element={
                <PermissionGuard permission="domain_events.read">
                  <VisaoGeral />
                </PermissionGuard>
              }
            />
            <Route
              path="global"
              element={
                <ProtectedRoute allowedRoles={['admin_master']}>
                  <GlobalCommandPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="pessoas"
              element={
                <ProtectedRoute allowedRoles={['admin_master']}>
                  <PermissionGuard permission="people.read">
                    <PessoasPage />
                  </PermissionGuard>
                </ProtectedRoute>
              }
            />
            <Route
              path="seguranca"
              element={
                <ProtectedRoute allowedRoles={['admin_master']}>
                  <PermissionGuard permission="security_events.read">
                    <SegurancaPage />
                  </PermissionGuard>
                </ProtectedRoute>
              }
            />

            <Route
              path="rbac-auditoria"
              element={
                <PermissionGuard permission="audit.read">
                  <RbacAuditPage />
                </PermissionGuard>
              }
            />
            <Route
              path="relacionamentos"
              element={
                <PermissionGuard permission={MODULE_PERMISSION_MAP.empresas}>
                  <CompanyRelationshipsPage />
                </PermissionGuard>
              }
            />
            <Route
              path="rh/*"
              element={
                <ModuleRouter
                  moduleRegistries={moduleRouteRegistries}
                  moduleIds={['rh']}
                  moduleRouteBase="/dashboard/rh"
                  skipLayout
                />
              }
            />
            <Route
              path="notificacoes"
              element={
                <PermissionGuard
                  permission={MODULE_PERMISSION_MAP.notificacoes}
                >
                  <NotificationsPage />
                </PermissionGuard>
              }
            />
            <Route
              path="configuracoes/seguranca/sessoes"
              element={
                <PermissionGuard permission="sessions.read">
                  <SessoesPage />
                </PermissionGuard>
              }
            />
            <Route
              path="processos-seletivos"
              element={
                <PermissionGuard permission="recruitment.read">
                  <ProcessosSeletivosPage />
                </PermissionGuard>
              }
            />
            <Route
              path="etapas"
              element={
                <PermissionGuard permission="recruitment.stage.manage">
                  <EtapasPage />
                </PermissionGuard>
              }
            />
            <Route
              path="funcionarios"
              element={
                <PermissionGuard permission="employees.read">
                  <FuncionariosPage />
                </PermissionGuard>
              }
            />
            <Route
              path="funcionarios/:id"
              element={
                <PermissionGuard permission="employees.read">
                  <FuncionarioDetalhe />
                </PermissionGuard>
              }
            />
            <Route
              path="documentos-rh"
              element={
                <PermissionGuard permission="employees.read">
                  <DocumentosRhPage />
                </PermissionGuard>
              }
            />
            <Route
              path="processos-seletivos/:id"
              element={
                <PermissionGuard
                  permission={MODULE_PERMISSION_MAP.recrutamento}
                >
                  <ApplicationDetailPage />
                </PermissionGuard>
              }
            />
            <Route
              path="relatorios"
              element={
                <PermissionGuard permission={MODULE_PERMISSION_MAP.relatorios}>
                  <RelatoriosPage />
                </PermissionGuard>
              }
            />
            <Route
              path="relatorios/financeiro"
              element={
                <PermissionGuard permission={MODULE_PERMISSION_MAP.relatorios}>
                  <RelatorioFinanceiroPage />
                </PermissionGuard>
              }
            />
            <Route
              path="relatorios/rh"
              element={
                <PermissionGuard permission={MODULE_PERMISSION_MAP.relatorios}>
                  <RelatorioRhPage />
                </PermissionGuard>
              }
            />
            <Route
              path="relatorios/recrutamento"
              element={
                <PermissionGuard permission={MODULE_PERMISSION_MAP.relatorios}>
                  <RelatorioRecrutamentoPage />
                </PermissionGuard>
              }
            />
            <Route
              path="relatorios/crm"
              element={
                <PermissionGuard permission={MODULE_PERMISSION_MAP.relatorios}>
                  <RelatorioCrmPage />
                </PermissionGuard>
              }
            />
            <Route
              path="relatorios/faturamento"
              element={
                <PermissionGuard permission={MODULE_PERMISSION_MAP.relatorios}>
                  <RelatorioFaturamentoPage />
                </PermissionGuard>
              }
            />
            <Route
              path="relatorios/fiscal"
              element={
                <PermissionGuard permission={MODULE_PERMISSION_MAP.relatorios}>
                  <RelatorioFiscalPage />
                </PermissionGuard>
              }
            />
            <Route
              path="relatorios/contabilidade"
              element={
                <PermissionGuard permission={MODULE_PERMISSION_MAP.relatorios}>
                  <RelatorioContabilidadePage />
                </PermissionGuard>
              }
            />
            <Route
              path="relatorios/estoque"
              element={
                <PermissionGuard permission={MODULE_PERMISSION_MAP.relatorios}>
                  <RelatorioEstoquePage />
                </PermissionGuard>
              }
            />
            <Route
              path="relatorios/almoxarifado"
              element={
                <PermissionGuard permission={MODULE_PERMISSION_MAP.relatorios}>
                  <RelatorioAlmoxarifadoPage />
                </PermissionGuard>
              }
            />
            <Route
              path="relatorios/servicos"
              element={
                <PermissionGuard permission={MODULE_PERMISSION_MAP.relatorios}>
                  <RelatorioServicosPage />
                </PermissionGuard>
              }
            />
            <Route
              path="relatorios/suporte"
              element={
                <PermissionGuard permission={MODULE_PERMISSION_MAP.relatorios}>
                  <RelatorioSuportePage />
                </PermissionGuard>
              }
            />
            <Route
              path="fiscal/*"
              element={
                <FiscalLayout>
                  <ModuleRouter
                    moduleRegistries={moduleRouteRegistries}
                    moduleIds={['fiscal']}
                    moduleRouteBase="/dashboard/fiscal"
                    skipLayout
                  />
                </FiscalLayout>
              }
            />
            <Route
              path="estoque/*"
              element={
                <EstoqueLayout>
                  <ModuleRouter
                    moduleRegistries={moduleRouteRegistries}
                    moduleIds={['estoque']}
                    moduleRouteBase="/dashboard/estoque"
                    skipLayout
                  />
                </EstoqueLayout>
              }
            />
            <Route
              path="almoxarifado"
              element={
                <PermissionGuard
                  permission={MODULE_PERMISSION_MAP.almoxarifado}
                >
                  <Almoxarifado />
                </PermissionGuard>
              }
            />
            <Route
              path="suporte"
              element={
                <PermissionGuard permission={MODULE_PERMISSION_MAP.suporte}>
                  <SuportePage
                    moduleTitle="Suporte"
                    moduleDescription="Gestão de chamados e solicitações de suporte"
                  />
                </PermissionGuard>
              }
            />
            <Route
              path="suporte/*"
              element={
                <SuporteLayout>
                  <ModuleRouter
                    moduleRegistries={moduleRouteRegistries}
                    moduleIds={['suporte']}
                    moduleRouteBase="/dashboard/suporte"
                    skipLayout
                  />
                </SuporteLayout>
              }
            />
            <Route
              path="financeiro/*"
              element={
                <FinanceiroLayout>
                  <ModuleRouter
                    moduleRegistries={moduleRouteRegistries}
                    moduleIds={['financeiro']}
                    moduleRouteBase="/dashboard/financeiro"
                    skipLayout
                  />
                </FinanceiroLayout>
              }
            />
            {/* Célula Candidato — home /dashboard/candidato. Antigo /candidato fica só como
                redirecionamento de compatibilidade (CandidatoLegacyRedirect).
                Sem `skipLayout`: a célula usa o shell SaaS compartilhado
                (AdminShell via AppShell) + AdminModuleLayout, conforme
                cellContract.layout.skipLayout = false. */}
            <Route
              path="candidato/*"
              element={
                <ModuleRouter
                  moduleRegistries={moduleRouteRegistries}
                  moduleIds={['candidato']}
                  moduleRouteBase="/dashboard/candidato"
                />
              }
            />
            <Route
              path="admin-master"
              element={
                <PermissionGuard permission="tenants.read">
                  <AdminMasterDashboardPage />
                </PermissionGuard>
              }
            />
                        <Route
              path="admin-master/candidatos"
              element={
                <ProtectedRoute allowedRoles={['admin_master']}>
                  <PermissionGuard permission="candidates.read">
                    <AdminMasterCandidatosPage />
                  </PermissionGuard>
                </ProtectedRoute>
              }
            />
            <Route
              path="admin-master/candidatos/:id/editar"
              element={
                <ProtectedRoute allowedRoles={['admin_master']}>
                  <PermissionGuard permission="candidates.read">
                    <AdminMasterCandidatoEditarPage />
                  </PermissionGuard>
                </ProtectedRoute>
              }
            />
            <Route
              path="admin-master/candidatos/:id"
              element={
                <ProtectedRoute allowedRoles={['admin_master']}>
                  <PermissionGuard permission="candidates.read">
                    <AdminMasterCandidatoDetalhePage />
                  </PermissionGuard>
                </ProtectedRoute>
              }
            />
            <Route
              path="servicos/*"
              element={
                <ModuleRouter
                  moduleRegistries={moduleRouteRegistries}
                  moduleIds={['servicos']}
                  moduleRouteBase="/dashboard/servicos"
                  skipLayout
                />
              }
            />
            <Route
              path="empresas/*"
              element={
                <EmpresasLayout>
                  <ModuleRouter
                    moduleRegistries={moduleRouteRegistries}
                    moduleIds={['empresas']}
                    moduleRouteBase="/dashboard/empresas"
                    skipLayout
                  />
                </EmpresasLayout>
              }
            />
            <Route
              path="contabilidade/*"
              element={
                <ContabilidadeLayout>
                  <ModuleRouter
                    moduleRegistries={moduleRouteRegistries}
                    moduleIds={['contabilidade']}
                    moduleRouteBase="/dashboard/contabilidade"
                    skipLayout
                  />
                </ContabilidadeLayout>
              }
            />
            <Route
              path="admin/*"
              element={
                <AdminProvider>
                  <AdminLayout>
                    <ModuleRouter
                      moduleRegistries={moduleRouteRegistries}
                      moduleIds={['admin']}
                      moduleRouteBase="/dashboard/admin"
                      skipLayout
                    />
                  </AdminLayout>
                </AdminProvider>
              }
            />
            <Route
              path="admin-tenant/*"
              element={
                <AdminTenantProvider>
                  <AdminTenantLayout>
                    <ModuleRouter
                      moduleRegistries={moduleRouteRegistries}
                      moduleIds={['admin-tenant']}
                      moduleRouteBase="/dashboard/admin-tenant"
                      skipLayout
                    />
                  </AdminTenantLayout>
                </AdminTenantProvider>
              }
            />
            <Route
              path="operacoes/*"
              element={
                <OperacoesLayout>
                  <ModuleRouter
                    moduleRegistries={moduleRouteRegistries}
                    moduleIds={['operacoes']}
                    moduleRouteBase="/dashboard/operacoes"
                    skipLayout
                  />
                </OperacoesLayout>
              }
            />
            <Route
              path="pos/*"
              element={
                <PosLayout>
                  <ModuleRouter
                    moduleRegistries={moduleRouteRegistries}
                    moduleIds={['pos']}
                    moduleRouteBase="/dashboard/pos"
                    skipLayout
                  />
                </PosLayout>
              }
            />
            <Route
              path="media/*"
              element={
                <MediaLayout>
                  <ModuleRouter
                    moduleRegistries={moduleRouteRegistries}
                    moduleIds={['media']}
                    moduleRouteBase="/dashboard/media"
                    skipLayout
                  />
                </MediaLayout>
              }
            />
            <Route
              path="ava/*"
              element={
                <AvaProvider>
                  <ModuleRouter
                    moduleRegistries={moduleRouteRegistries}
                    moduleIds={['ava']}
                    moduleRouteBase="/dashboard/ava"
                    skipLayout
                  />
                </AvaProvider>
              }
            />
            <Route
              path="tenants"
              element={
                <PermissionGuard permission={MODULE_PERMISSION_MAP.tenants}>
                  <TenantsPage />
                </PermissionGuard>
              }
            />
            <Route
              path="onboarding"
              element={
                <PermissionGuard permission={MODULE_PERMISSION_MAP.onboarding}>
                  <OnboardingPage />
                </PermissionGuard>
              }
            />
            <Route
              path="assinaturas"
              element={
                <PermissionGuard permission={MODULE_PERMISSION_MAP.assinaturas}>
                  <AssinaturasPage />
                </PermissionGuard>
              }
            />
            <Route
              path="gestao-saas"
              element={
                <PermissionGuard
                  permission={MODULE_PERMISSION_MAP['gestao-saas']}
                >
                  <GestaoSaaSPage />
                </PermissionGuard>
              }
            />
            <Route
              path="roles-permissoes"
              element={
                <PermissionGuard
                  permission={MODULE_PERMISSION_MAP['roles-permissoes']}
                >
                  <RolesPermissoesPage />
                </PermissionGuard>
              }
            />
            <Route
              path="usuarios"
              element={
                <PermissionGuard permission="people.read">
                  <UsuariosPage />
                </PermissionGuard>
              }
            />
            <Route
              path="auditoria"
              element={
                <PermissionGuard permission={MODULE_PERMISSION_MAP.auditoria}>
                  <AuditoriaPage />
                </PermissionGuard>
              }
            />
            <Route
              path="ia"
              element={
                <PermissionGuard permission={MODULE_PERMISSION_MAP.ia}>
                  <IaPage />
                </PermissionGuard>
              }
            />
            <Route
              path="integracoes/*"
              element={
                <ModuleRouter
                  moduleRegistries={moduleRouteRegistries}
                  moduleIds={['integracoes']}
                  moduleRouteBase="/dashboard/integracoes"
                  skipLayout
                />
              }
            />
            <Route
              path="configuracoes/seguranca"
              element={
                <PermissionGuard
                  permission={MODULE_PERMISSION_MAP['seguranca-conta']}
                >
                  <SegurancaPage />
                </PermissionGuard>
              }
            />
            <Route
              path="usuarios"
              element={
                <PermissionGuard permission="people.read">
                  <UsuariosPage />
                </PermissionGuard>
              }
            />
            <Route
              path="recrutamento/*"
              element={
                <ModuleRouter
                  moduleRegistries={moduleRouteRegistries}
                  moduleIds={['recrutamento']}
                  moduleRouteBase="/dashboard/recrutamento"
                  skipLayout
                />
              }
            />
            <Route
              path="*"
              element={
                <ModuleRouter moduleRegistries={moduleRouteRegistries} />
              }
            />
          </Route>
          <Route
            path="/selecionar-tenant"
            element={
              <AuthRoute>
                <TenantSelectionPage />
              </AuthRoute>
            }
          />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/auth/terms" element={<AuthTerms />} />
          <Route path="/auth/welcome" element={<AuthWelcome />} />
          <Route
            path="/minha-conta"
            element={
              <ProtectedRoute>
                <MinhaConta />
              </ProtectedRoute>
            }
          />
          <Route
            path="/primeiro-acesso/termos"
            element={
              <FirstAccessRoute>
                <PrimeiroAcessoTermos />
              </FirstAccessRoute>
            }
          />
          <Route
            path="/primeiro-acesso/senha"
            element={
              <FirstAccessRoute>
                <PrimeiroAcessoSenha />
              </FirstAccessRoute>
            }
          />
          {/* Compatibilidade: o antigo Portal do Candidato foi extinto. Mantemos o
              caminho apenas como redirecionamento para a célula canônica em
              /dashboard/candidato, sem renderizar o container legado. */}
          <Route
            path="/candidato/*"
            element={
              <AuthRoute>
                <ProtectedRoute>
                  <CandidatoLegacyRedirect />
                </ProtectedRoute>
              </AuthRoute>
            }
          />
          {/* A rota /dashboard/candidato/* NÃO é mais um redirecionamento para
            Recrutamento: ela é a célula Candidato, montada acima dentro do
            /dashboard/*. A gestão administrativa de candidatos permanece em
            /dashboard/admin-master/candidatos (Admin Master). */}
          <Route
            path="*"
            element={
              <PublicLayout>
                <Suspense fallback={<RouteLoadingFallback />}>
                  <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/vagas" element={<Vagas />} />
                    <Route path="/vagas/:slug" element={<VagaDetalhe />} />
                    <Route path="/empresas" element={<Empresas />} />
                    <Route
                      path="/empresas/divulgar-vaga"
                      element={<DivulgarVaga />}
                    />
                    <Route path="/candidatos" element={<Candidatos />} />
                    <Route path="/clientes" element={<Clientes />} />
                    <Route path="/parceiros" element={<Parceiros />} />
                    <Route path="/fornecedores" element={<Fornecedores />} />
                    <Route path="/servicos" element={<PublicServicos />} />
                    <Route
                      path="/servicos/:slug"
                      element={<ServicoDetalhe />}
                    />
                    <Route
                      path="/trabalhe-conosco"
                      element={<TrabalheConosco />}
                    />
                    <Route
                      path="/processo-seletivo"
                      element={<ProcessoSeletivo />}
                    />
                    <Route path="/sobre" element={<Sobre />} />
                    <Route path="/blog" element={<Blog />} />
                    <Route path="/blog/:slug" element={<Blog />} />
                    <Route path="/suporte" element={<PublicSuporte />} />
                    <Route path="/faq" element={<FAQ />} />
                    <Route path="/contato" element={<Contato />} />
                    <Route path="/privacidade" element={<Privacidade />} />
                    <Route path="/termos" element={<Termos />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/entrar" element={<EntrarHub />} />
                    <Route path="/entrar/admin" element={<EntrarAdmin />} />
                    <Route
                      path="/entrar/candidato"
                      element={<EntrarCandidato />}
                    />
                    <Route path="/entrar/empresa" element={<EntrarEmpresa />} />
                    <Route path="/cadastro" element={<Cadastro />} />
                    <Route
                      path="/recuperar-senha"
                      element={<RecuperarSenha />}
                    />
                    <Route
                      path="/redefinir-senha"
                      element={<RedefinirSenha />}
                    />
                    <Route
                      path="/cadastro/candidato"
                      element={<CadastroCandidato />}
                    />
                    <Route
                      path="/cadastro/empresa"
                      element={<CadastroEmpresa />}
                    />
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </Suspense>
              </PublicLayout>
            }
          />
        </Routes>
        <FloatingHelpWidgets />
      </ToastProvider>
    </ErrorBoundary>
  );
}

export default App;

