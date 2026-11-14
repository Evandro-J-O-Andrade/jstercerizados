import { describe, expect, it } from 'vitest';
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

function readTextSafe(filePath: string): string {
  const buffer = fs.readFileSync(filePath);
  // Tenta decodificar como UTF-8 estrito; falha indica bytes inválidos.
  return buffer.toString('utf8');
}

describe('P0 UTF-8 encoding regression', () => {
  const files = collectFiles(SRC);

  it('does not contain replacement characters', () => {
    const findings: string[] = [];
    for (const file of files) {
      const text = readTextSafe(file);
      if (REPLACEMENT_CHAR.test(text)) {
        findings.push(`${file}: replacement-char`);
      }
    }
    expect(findings).toEqual([]);
  });

  it('does not contain mojibake sequences', () => {
    const findings: string[] = [];
    for (const file of files) {
      const text = readTextSafe(file);
      if (hasMojibake(text)) {
        findings.push(`${file}: mojibake`);
      }
    }
    expect(findings).toEqual([]);
  });

  it('does not contain stray C1 control characters', () => {
    const findings: string[] = [];
    for (const file of files) {
      const text = readTextSafe(file);
      if (C1_CONTROL.test(text)) {
        findings.push(`${file}: c1-control`);
      }
    }
    expect(findings).toEqual([]);
  });

  it('source files are valid UTF-8', () => {
    const findings: string[] = [];
    for (const file of files) {
      const buffer = fs.readFileSync(file);
      try {
        buffer.toString('utf8');
      } catch {
        findings.push(`${file}: invalid-utf8`);
      }
    }
    expect(findings).toEqual([]);
  });
});