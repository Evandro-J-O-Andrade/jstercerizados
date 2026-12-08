/**
 * LLMS.txt Generator — J&S Empregos
 *
 * Gera llms.txt a partir das entidades públicas elegíveis.
 * Formato: # título, > resumo, seções com links markdown.
 */

export interface LlmsTxtSection {
  title: string;
  links: { label: string; url: string; description?: string }[];
}

export interface LlmsTxtInput {
  siteTitle: string;
  summary: string;
  sections: LlmsTxtSection[];
  technologyProvider?: { name: string; url: string };
}

export function generateLlmsTxt(input: LlmsTxtInput): string {
  const lines: string[] = [];

  lines.push(`# ${input.siteTitle}`);
  lines.push('');
  lines.push(`> ${input.summary}`);
  lines.push('');

  for (const section of input.sections) {
    lines.push(`## ${section.title}`);
    lines.push('');
    for (const link of section.links) {
      if (link.description) {
        lines.push(`- [${link.label}](${link.url}): ${link.description}`);
      } else {
        lines.push(`- [${link.label}](${link.url})`);
      }
    }
    lines.push('');
  }

  if (input.technologyProvider) {
    lines.push('## Tecnologia');
    lines.push('');
    lines.push(
      `- Plataforma desenvolvida por ${input.technologyProvider.name}.`,
    );
    lines.push(`- [Desenvolvedora](${input.technologyProvider.url})`);
    lines.push('');
  }

  return lines.join('\n');
}

export function validateLlmsTxt(content: string): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (!content.startsWith('# ')) {
    errors.push('Falta heading de topo (# Título).');
  }

  if (!content.includes('> ')) {
    errors.push('Falta resumo (> descrição).');
  }

  const linkPattern = /\[([^\]]+)\]\(([^)]+)\)/g;
  const links = content.match(linkPattern);
  if (!links || links.length === 0) {
    errors.push('Nenhum link markdown encontrado.');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
