/**
 * Redirecionamento de compatibilidade do antigo Portal do Candidato.
 *
 * O portal legado (`/candidato/*`) foi extinto: o Candidato passou a ser uma
 * célula de primeira classe do SaaS, montada no shell compartilhado em
 * `/dashboard/candidato/*`. Este componente existe apenas para que links
 * antigos (e-mail, favoritos, QR Code, campanhas) continuem funcionando.
 *
 * Preserva query string e hash para não perder contexto de campanhas
 * (ex.: `/candidato/vagas?origem=...` -> `/dashboard/candidato/vagas?origem=...`).
 * Não renderiza o container legado em nenhuma hipótese.
 */
import { Navigate, useLocation } from 'react-router-dom';

const LEGACY_PREFIX = '/candidato';

export function CandidatoLegacyRedirect() {
  const { pathname, search, hash } = useLocation();

  const suffix = pathname.startsWith(`${LEGACY_PREFIX}/`)
    ? pathname.slice(LEGACY_PREFIX.length)
    : '';

  const target = `/dashboard/candidato${suffix}`;

  return <Navigate to={`${target}${search}${hash}`} replace />;
}