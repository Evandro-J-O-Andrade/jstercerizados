import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Guarda de artefatos internos (gate P0.3, 2026-11-16).
 *
 * `public/` é copiado integralmente para `dist/` pelo Vite. Kits ZIP, PDFs de
 * contratos, ordens de serviço e prompts internos não podem ser publicados.
 * Os arquivos originais foram movidos para `_internal/` (fora do build); este
 * teste impede que voltem por descuido.
 */
const RAIZ = process.cwd();
const PUBLIC = resolve(RAIZ, 'public');
const DIST = resolve(RAIZ, 'dist');

const PROIBIDOS = [
  /\.zip$/i,
  /contrato_continuado\.pdf$/i,
  /os_01_2026_jse_newwave.*\.pdf$/i,
  /portf[oó]lio js 22.*\.pdf$/i,
  /jse_institucional_seo_dashboards.*\.zip$/i,
  /jse_blog_cursos.*\.zip$/i,
  /kit_imagens_blog.*\.zip$/i,
  /js-seo-dinamico-kit\.zip$/i,
  /jsempregos-sitemaps-propostos\.zip$/i,
  /jse_blog_6_temas.*\.zip$/i,
];

const INTERNOS_MD = [/^\s*leia-me\.md$/i, /prompt_kilo/i, /^readme\.md$/i];

function listar(base: string): string[] {
  if (!existsSync(base)) return [];
  const arquivos: string[] = [];
  const pilha = [base];
  while (pilha.length > 0) {
    const atual = pilha.pop()!;
    for (const entrada of readdirSync(atual, { withFileTypes: true })) {
      const caminho = join(atual, entrada.name);
      if (entrada.isDirectory()) {
        pilha.push(caminho);
        continue;
      }

      // The gate only needs to inspect archive/document candidates. Dirent
      // avoids a statSync for every public image and generated asset.
      if (entrada.isFile() && /\.(zip|pdf|md)$/i.test(entrada.name)) {
        arquivos.push(caminho);
        continue;
      }

      // Preserve coverage for symbolic links while keeping normal files fast.
      if (entrada.isSymbolicLink()) {
        const stat = statSync(caminho, { throwIfNoEntry: false });
        if (stat?.isDirectory()) pilha.push(caminho);
        else if (stat?.isFile() && /\.(zip|pdf|md)$/i.test(entrada.name)) {
          arquivos.push(caminho);
        }
      }
    }
  }
  return arquivos;
}

describe('artefatos internos fora do build', () => {
  it('não mantém ZIP/PDF interno em public/', () => {
    const infratores = listar(PUBLIC).filter((arquivo) =>
      PROIBIDOS.some((padrao) => padrao.test(arquivo)),
    );
    expect(infratores.map((a) => relative(RAIZ, a))).toEqual([]);
  });

  it('não mantém README/LEIA-ME/PROMPT_KILO em public/', () => {
    const infratores = listar(PUBLIC).filter((arquivo) => {
      if (!/\.md$/i.test(arquivo)) return false;
      const nome = arquivo.split(/[\\/]/).pop() ?? '';
      return INTERNOS_MD.some((padrao) => padrao.test(nome));
    });
    expect(infratores.map((a) => relative(RAIZ, a))).toEqual([]);
  });

  it('não copia artefatos internos para dist/', () => {
    const infratores = listar(DIST).filter((arquivo) =>
      PROIBIDOS.some((padrao) => padrao.test(arquivo)),
    );
    expect(infratores.map((a) => relative(RAIZ, a))).toEqual([]);
  });
});
