import { beforeAll, describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(__dirname, '../..');
const SRC = path.join(ROOT, 'src');

/**
 * P0 UTF-8 — Teste automatizado de regressão de codificação.
 *
 * Garante que nenhum arquivo fonte contenha:
 *  - caractere de substituição U+FFFD
 *  - sequências típicas de mojibake (acento duplo, bytes lidos como Latin-1)
 *  - caracteres de controle C1 (U+0080 a U+009F) fora de strings legitimamente escapadas
 *  - bytes inválidos de UTF-8
 *
 * O escopo é restrito ao diretório src/.
 */

const EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx', '.json'];

function collectFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectFiles(full));
    } else if (
      EXTENSIONS.includes(path.extname(entry.name)) &&
      !entry.name.includes('utf8-encoding-regression')
    ) {
      files.push(full);
    }
  }
  return files;
}

// Padrões de mojibake comuns (UTF-8 lido como Latin-1 / Windows-1252)
// Construídos com escapes Unicode para evitar que o próprio padrão seja
// interpretado como mojibake pelo verificador de codificação.
const MOJIBAKE_PATTERNS = [
  // Sequência tipica de mojibake: vogal acentuada dupla (U+00C3 + U+00A2 + C1)
  /\u00C3\u00A2[\u0080-\u00FF]/,
  // windows-1252 tipico (Ã + U+0080 + U+0094)
  /\u00C3\u00A2\u0080\u0094/,
];

// Caractere de substituição Unicode
const REPLACEMENT_CHAR = /\uFFFD/;

// Caracteres de controle C1 (U+0080-U+009F)
const C1_CONTROL = /[\u0080-\u009F]/;

function hasMojibake(text: string): boolean {
  return MOJIBAKE_PATTERNS.some((pattern) => pattern.test(text));
}

describe('P0 UTF-8 encoding regression', () => {
  const files = collectFiles(SRC);
  const findings = {
    replacement: [] as string[],
    mojibake: [] as string[],
    c1: [] as string[],
    invalidUtf8: [] as string[],
  };

  // Read the large source tree once; each assertion consumes the same full scan.
  beforeAll(() => {
    const decoder = new TextDecoder('utf-8', { fatal: true });
    for (const file of files) {
      const buffer = fs.readFileSync(file);
      const text = buffer.toString('utf8');
      if (REPLACEMENT_CHAR.test(text)) findings.replacement.push(file);
      if (hasMojibake(text)) findings.mojibake.push(file);
      if (C1_CONTROL.test(text)) findings.c1.push(file);
      try {
        decoder.decode(buffer);
      } catch {
        findings.invalidUtf8.push(file);
      }
    }
  }, 60_000);

  it('does not contain replacement characters', () => {
    expect(findings.replacement).toEqual([]);
  });

  it('does not contain mojibake sequences', () => {
    expect(findings.mojibake).toEqual([]);
  });

  it('does not contain stray C1 control characters', () => {
    expect(findings.c1).toEqual([]);
  });

  it('source files are valid UTF-8', () => {
    expect(findings.invalidUtf8).toEqual([]);
  });
});
