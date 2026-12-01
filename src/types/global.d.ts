declare module '*.css';
declare module '*.svg' {
  const content: string;
  export default content;
}
declare module '*.png' {
  const content: string;
  export default content;
}
declare module '*.jpg' {
  const content: string;
  export default content;
}

/**
 * Contrato do bootstrap anti-FOUC entre o HTML pré-renderizado e o React.
 *
 * O gerador (scripts/prerender-public-seo.mjs) publica no <head> um script que
 * mantém `html.js-init` (fallback SEO oculto) até que o React confirme a montagem.
 * Estes símbolos são a API mínima desse contrato — ver src/main.tsx.
 */
interface Window {
  /** true somente depois de createRoot(...).render() concluir sem lançar. */
  __reactMounted?: boolean;
  /** Libera o fallback (remove html.js-init) de forma idempotente. */
  __seoReleaseFallback?: () => void;
  /** Restaura o fallback após falha de montagem (nunca deixar tela preta). */
  __seoRestoreFallback?: () => void;
}
