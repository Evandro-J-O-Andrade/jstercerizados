/**
 * Agent Readiness Gate — J&S Empregos
 *
 * Valida os 15 critérios de Agent-Readiness da auditoria Hostinger.
 * Classifica: PASS, FAIL, WARNING, NOT_APPLICABLE, BLOCKED.
 */

export type AgentReadinessStatus =
  'PASS' | 'FAIL' | 'WARNING' | 'NOT_APPLICABLE' | 'BLOCKED';

export interface AgentReadinessIssue {
  id: number;
  goal: string;
  status: AgentReadinessStatus;
  message: string;
  priority: 'P0' | 'P1' | 'P2' | 'P3';
}

export interface AgentReadinessReport {
  overall: AgentReadinessStatus;
  issues: AgentReadinessIssue[];
  passCount: number;
  failCount: number;
  warningCount: number;
  blockedCount: number;
}

export interface AgentReadinessInput {
  hasContentSignal?: boolean;
  returns404ForMissing?: boolean;
  hasH1?: boolean;
  hasJsonLd?: boolean;
  hasOrganizationSchema?: boolean;
  hasSameAs?: boolean;
  schemaTypeCount?: number;
  hasAboutContactLegalLinks?: boolean;
  hasMachineReadableContact?: boolean;
  servesLlmsTxt?: boolean;
  llmsTxtWellFormed?: boolean;
  servesMarkdown?: boolean;
  hasLinkHeaders?: boolean;
  hasWebMcp?: boolean;
  hasMcpServerCard?: boolean;
}

export function validateAgentReadiness(
  input: AgentReadinessInput,
): AgentReadinessReport {
  const issues: AgentReadinessIssue[] = [];

  // 1. Content Signals
  issues.push({
    id: 1,
    goal: 'Content Signals declarados',
    status: input.hasContentSignal ? 'PASS' : 'WARNING',
    message: input.hasContentSignal
      ? 'Content-Signal presente no robots.txt.'
      : 'Content-Signal ausente no robots.txt.',
    priority: 'P2',
  });

  // 2. HTTP 404 real
  issues.push({
    id: 2,
    goal: 'Páginas inexistentes retornam 404 real',
    status: input.returns404ForMissing ? 'PASS' : 'FAIL',
    message: input.returns404ForMissing
      ? 'HTTP 404 real para URLs inexistentes.'
      : 'URL inexistente não retorna 404/410 — possível soft 404.',
    priority: 'P0',
  });

  // 3. H1
  issues.push({
    id: 3,
    goal: 'Heading hierarchy com H1',
    status: input.hasH1 ? 'PASS' : 'FAIL',
    message: input.hasH1
      ? 'H1 presente na página.'
      : 'H1 não encontrado na homepage.',
    priority: 'P0',
  });

  // 4. JSON-LD
  issues.push({
    id: 4,
    goal: 'JSON-LD structured data presente',
    status: input.hasJsonLd ? 'PASS' : 'FAIL',
    message: input.hasJsonLd
      ? 'JSON-LD válido encontrado.'
      : 'JSON-LD não encontrado na homepage.',
    priority: 'P0',
  });

  // 5. Organization/LocalBusiness
  issues.push({
    id: 5,
    goal: 'Organization ou LocalBusiness schema completo',
    status: input.hasOrganizationSchema ? 'PASS' : 'FAIL',
    message: input.hasOrganizationSchema
      ? 'Schema Organization/LocalBusiness presente.'
      : 'Schema Organization/LocalBusiness ausente.',
    priority: 'P0',
  });

  // 6. sameAs
  issues.push({
    id: 6,
    goal: 'Entity linked via sameAs',
    status: input.hasSameAs ? 'PASS' : 'FAIL',
    message: input.hasSameAs
      ? 'Links sameAs presentes no structured data.'
      : 'Links sameAs ausentes.',
    priority: 'P0',
  });

  // 7. Schema types
  const schemaCount = input.schemaTypeCount ?? 0;
  issues.push({
    id: 7,
    goal: 'Structured data covers several schema types',
    status: schemaCount >= 3 ? 'PASS' : schemaCount >= 1 ? 'WARNING' : 'FAIL',
    message: `${schemaCount} tipo(s) de schema declarado(s).`,
    priority: 'P1',
  });

  // 8. About/contact/legal links
  issues.push({
    id: 8,
    goal: 'About, contact and legal pages linked',
    status: input.hasAboutContactLegalLinks ? 'PASS' : 'FAIL',
    message: input.hasAboutContactLegalLinks
      ? 'Links institucionais (sobre, contato, termos) presentes.'
      : 'Links institucionais ausentes na homepage.',
    priority: 'P0',
  });

  // 9. Machine-readable contact
  issues.push({
    id: 9,
    goal: 'Contact details machine-readable',
    status: input.hasMachineReadableContact ? 'PASS' : 'FAIL',
    message: input.hasMachineReadableContact
      ? 'Contato legível por máquinas (mailto/tel/JSON-LD).'
      : 'Contato não legível por máquinas.',
    priority: 'P0',
  });

  // 10. llms.txt
  issues.push({
    id: 10,
    goal: 'llms.txt served as plain text',
    status: input.servesLlmsTxt ? 'PASS' : 'WARNING',
    message: input.servesLlmsTxt
      ? 'llms.txt servido como texto plano.'
      : 'llms.txt ausente ou servido como HTML.',
    priority: 'P1',
  });

  // 11. llms.txt well-formed
  issues.push({
    id: 11,
    goal: 'llms.txt well-formed',
    status: input.llmsTxtWellFormed ? 'PASS' : 'WARNING',
    message: input.llmsTxtWellFormed
      ? 'llms.txt com heading # e links markdown.'
      : 'llms.txt sem formato adequado.',
    priority: 'P1',
  });

  // 12. Markdown negotiation
  issues.push({
    id: 12,
    goal: 'Serves Markdown on Accept: text/markdown',
    status: input.servesMarkdown ? 'PASS' : 'NOT_APPLICABLE',
    message: input.servesMarkdown
      ? 'Markdown disponível por negociação de conteúdo.'
      : 'Markdown por negociação não implementado (P2).',
    priority: 'P2',
  });

  // 13. Link headers
  issues.push({
    id: 13,
    goal: 'Homepage advertises resources via Link headers',
    status: input.hasLinkHeaders ? 'PASS' : 'NOT_APPLICABLE',
    message: input.hasLinkHeaders
      ? 'Link headers presentes.'
      : 'Link headers não implementados (P2).',
    priority: 'P2',
  });

  // 14. WebMCP
  issues.push({
    id: 14,
    goal: 'WebMCP tools registered',
    status: input.hasWebMcp ? 'PASS' : 'NOT_APPLICABLE',
    message: input.hasWebMcp
      ? 'WebMCP tools registradas.'
      : 'WebMCP não implementado (P3).',
    priority: 'P3',
  });

  // 15. MCP Server Card
  issues.push({
    id: 15,
    goal: 'MCP Server Card published',
    status: input.hasMcpServerCard ? 'PASS' : 'NOT_APPLICABLE',
    message: input.hasMcpServerCard
      ? 'MCP Server Card publicado.'
      : 'MCP Server Card não publicado (P3).',
    priority: 'P3',
  });

  const passCount = issues.filter((i) => i.status === 'PASS').length;
  const failCount = issues.filter((i) => i.status === 'FAIL').length;
  const warningCount = issues.filter((i) => i.status === 'WARNING').length;
  const blockedCount = issues.filter((i) => i.status === 'BLOCKED').length;

  let overall: AgentReadinessStatus = 'PASS';
  if (failCount > 0) overall = 'FAIL';
  else if (warningCount > 0) overall = 'WARNING';
  else if (blockedCount > 0) overall = 'BLOCKED';

  return {
    overall,
    issues,
    passCount,
    failCount,
    warningCount,
    blockedCount,
  };
}
