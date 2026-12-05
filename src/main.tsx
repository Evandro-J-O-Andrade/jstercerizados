import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { AccountProvider } from '@/contexts/AccountContext';
import { PlatformContextProvider } from '@/platform/platform-context';
import { ContextualHelpProvider } from '@/platform/help';
import { IntroProvider } from '@/contexts/IntroContext';
import App from '@/App';
import '@/styles/index.css';
import { registerPublicWebMcpTools } from './webmcp';

registerPublicWebMcpTools();

/**
 * Bootstrap de montagem do React.
 *
 * O HTML publicado carrega um bloco SEO/no-JS dentro de #root que fica oculto por
 * CSS crítico enquanto `html.js-init` existir. Este arquivo:
 *  1. NÃO apaga o conteúdo de #root antes da montagem (o fallback pré-renderizado
 *     precisa continuar no DOM para a recuperação em caso de falha);
 *  2. só marca `window.__reactMounted = true` DEPOIS de `render()`, porque o
 *     bootstrap do prerender usa esse sinal para liberar o fallback com segurança;
 *  3. em falha de montagem, restaura o fallback (`__seoRestoreFallback`) para que
 *     o visitante nunca fique com tela preta permanente.
 */
const container = document.getElementById('root')!;

try {
  createRoot(container).render(
    <StrictMode>
      <HelmetProvider>
        <BrowserRouter>
          <ThemeProvider>
            <AuthProvider>
              <AccountProvider>
                <ContextualHelpProvider>
                  <PlatformContextProvider>
                    <IntroProvider>
                      <App />
                    </IntroProvider>
                  </PlatformContextProvider>
                </ContextualHelpProvider>
              </AccountProvider>
            </AuthProvider>
          </ThemeProvider>
        </BrowserRouter>
      </HelmetProvider>
    </StrictMode>,
  );

  // Sinal de montagem: o bootstrap anti-FOUC aguarda este flag (com timeout de
  // resiliência) antes de remover `html.js-init` e revelar o conteúdo SEO/no-JS.
  window.__reactMounted = true;
  window.__seoReleaseFallback?.();
} catch (error) {
  // Falha antes/depois da montagem: devolve o conteúdo pré-renderizado ao
  // visitante em vez de manter a tela de carregamento.
  console.error('[main] falha ao montar o React:', error);
  window.__seoRestoreFallback?.();
}
