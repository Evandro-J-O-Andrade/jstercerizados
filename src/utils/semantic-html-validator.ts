/**
 * Semantic HTML Validator — J&S Empregos
 *
 * Valida estrutura semântica HTML para SEO e acessibilidade.
 * Não altera aparência visual.
 */

export type SemanticHtmlStatus = 'PASS' | 'WARNING' | 'ERROR';

export interface SemanticHtmlIssue {
  element: string;
  status: SemanticHtmlStatus;
  message: string;
}

export interface SemanticHtmlReport {
  overall: SemanticHtmlStatus;
  issues: SemanticHtmlIssue[];
  hasHeader: boolean;
  hasNav: boolean;
  hasMain: boolean;
  hasFooter: boolean;
  hasH1: boolean;
  h1Count: number;
  headingHierarchyValid: boolean;
  hasLangPtBr: boolean;
  hasAriaLabels: boolean;
  hasTrackableLinks: boolean;
}

export interface SemanticHtmlInput {
  html: string;
  hasHeader?: boolean;
  hasNav?: boolean;
  hasMain?: boolean;
  hasFooter?: boolean;
  hasH1?: boolean;
  h1Count?: number;
  hasLangPtBr?: boolean;
  hasAriaLabels?: boolean;
  hasTrackableLinks?: boolean;
  headingLevels?: number[];
}

export function validateSemanticHtml(
  input: SemanticHtmlInput,
): SemanticHtmlReport {
  const issues: SemanticHtmlIssue[] = [];

  // Header
  if (!input.hasHeader) {
    issues.push({
      element: 'header',
      status: 'WARNING',
      message: 'Elemento <header> não encontrado.',
    });
  }

  // Nav
  if (!input.hasNav) {
    issues.push({
      element: 'nav',
      status: 'WARNING',
      message: 'Elemento <nav> não encontrado.',
    });
  }

  // Main
  if (!input.hasMain) {
    issues.push({
      element: 'main',
      status: 'ERROR',
      message:
        'Elemento <main> não encontrado — crítico para acessibilidade e SEO.',
    });
  }

  // Footer
  if (!input.hasFooter) {
    issues.push({
      element: 'footer',
      status: 'WARNING',
      message: 'Elemento <footer> não encontrado.',
    });
  }

  // H1
  if (!input.hasH1) {
    issues.push({
      element: 'h1',
      status: 'ERROR',
      message: 'Elemento <h1> não encontrado — crítico para SEO.',
    });
  } else if (input.h1Count && input.h1Count > 1) {
    issues.push({
      element: 'h1',
      status: 'WARNING',
      message: `Múltiplos <h1> encontrados (${input.h1Count}). Recomenda-se apenas um por página.`,
    });
  }

  // Heading hierarchy
  if (input.headingLevels && input.headingLevels.length > 0) {
    const sorted = [...input.headingLevels].sort((a, b) => a - b);
    let valid = true;
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i] - sorted[i - 1] > 1) {
        valid = false;
        break;
      }
    }
    if (!valid) {
      issues.push({
        element: 'headings',
        status: 'WARNING',
        message: 'Hierarquia de headings com saltos (ex: h1 → h3 sem h2).',
      });
    }
  }

  // Lang
  if (!input.hasLangPtBr) {
    issues.push({
      element: 'html[lang]',
      status: 'WARNING',
      message: 'Atributo lang="pt-BR" não encontrado.',
    });
  }

  // Trackable links
  if (!input.hasTrackableLinks) {
    issues.push({
      element: 'a[href]',
      status: 'WARNING',
      message: 'Links rastreáveis (a href) não encontrados.',
    });
  }

  // ARIA labels
  if (!input.hasAriaLabels) {
    issues.push({
      element: 'aria-label',
      status: 'INFO' as SemanticHtmlStatus,
      message:
        'Atributos ARIA não encontrados (recomendado para acessibilidade).',
    });
  }

  const hasError = issues.some((i) => i.status === 'ERROR');
  const hasWarning = issues.some((i) => i.status === 'WARNING');

  let overall: SemanticHtmlStatus = 'PASS';
  if (hasError) overall = 'ERROR';
  else if (hasWarning) overall = 'WARNING';

  return {
    overall,
    issues,
    hasHeader: input.hasHeader ?? false,
    hasNav: input.hasNav ?? false,
    hasMain: input.hasMain ?? false,
    hasFooter: input.hasFooter ?? false,
    hasH1: input.hasH1 ?? false,
    h1Count: input.h1Count ?? 0,
    headingHierarchyValid: !issues.some((i) => i.element === 'headings'),
    hasLangPtBr: input.hasLangPtBr ?? false,
    hasAriaLabels: input.hasAriaLabels ?? false,
    hasTrackableLinks: input.hasTrackableLinks ?? false,
  };
}
