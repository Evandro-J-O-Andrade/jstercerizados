import { LoadingOverlay } from './LoadingSpinner';

/**
 * Loading de página (contrato protegido — ver loading-contract.ts).
 *
 * Nível mais pesado: usado por guards de autenticação e páginas inteiras em
 * carregamento. Por isso usa o anel no tamanho `lg` (escala grande e visível) e
 * ocupa a área de conteúdo sem cobrir header/sidebar.
 */
export function PageLoader() {
  return (
    <LoadingOverlay
      size="lg"
      fullScreen={false}
      className="min-h-[60dvh]"
      data-testid="page-loader"
    />
  );
}