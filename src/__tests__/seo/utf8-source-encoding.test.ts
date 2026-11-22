import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

/**
 * Regressão de encoding UTF-8 na origem dos bytes.
 *
 * Texto visível com mojibake (ex.: "Conte" + "u" com til duplicado, travessão
 * corrompido, U+FFFD) nasce de bytes UTF-8 lidos como CP1252 e regravados. O
 * defeito é cosmético no código, mas chega ao usuário no HTML inicial e no
 * conteúdo runtime.
 *
 * O teste varre o que é servido (src, index.html, HTML/XML/TXT de public) e
 * falha antes de o build publicar texto corrompido.
 */
// Padrões montados por escape para o próprio teste não se autodetectar.
const MOJIBAKE = new RegExp(
  ['\\u00C3[\\u0080-\\u00BF]', '\\u00C2[\\u0080-\\u00BF]', '\\u00E2\\u20AC', '\\u00F0\\u0178', '\\u00F0\\u009F'].join(
    '|',
  ),
);
const UFFFD = '\uFFFD';
// Sequência "A com til" + cedilha duplamente codificada.
const MOJIBAKE_CEDILHA = '\u00C3\u00A7';

const RAIZ = process.cwd();
/*
 * REGRA PERMANENTE (2026-11-16): toda alteração de TSX, JSON, HTML ou script de
 * prerender passa por validação de UTF-8 antes de ser considerada concluída.
 * Por isso a varredura inclui `src`, `scripts` (prerender/SEO), `index.html`,
 * `public` (HTML/XML/TXT/JSON) e — quando existir — o `dist` publicado.
 * `.md` fica fora: documentos de prompt citam mojibake como exemplo.
 */
const EXTENSOES_VERIFICADAS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.html',
  '.xml',
  '.txt',
  '.json',
]);

/** Coleta arquivos verificáveis sem entrar em dependências nem em binários. */
function coletar(diretorio: string, acumulador: string[] = []): string[] {
  if (!statSync(diretorio, { throwIfNoEntry: false })?.isDirectory()) return acumulador;

  for (const entrada of readdirSync(diretorio, { withFileTypes: true })) {
    if (entrada.name === 'node_modules' || entrada.name.startsWith('.')) continue;
    const caminho = join(diretorio, entrada.name);
    if (entrada.isDirectory()) {
      coletar(caminho, acumulador);
      continue;
    }
    if (EXTENSOES_VERIFICADAS.has(entrada.name.slice(entrada.name.lastIndexOf('.')))) {
      acumulador.push(caminho);
    }
  }
  return acumulador;
}

describe('encoding UTF-8 na origem', () => {
  const alvos = [
    ...coletar(resolve(RAIZ, 'src')),
    // Scripts de prerender/SEO gravam HTML, sitemap e JSON-LD: entram na regra.
    ...coletar(resolve(RAIZ, 'scripts'), []),
    resolve(RAIZ, 'index.html'),
    ...coletar(resolve(RAIZ, 'public'), []).filter(
      (a) => !a.includes(`${join('', 'images')}`),
    ),
    // Saída publicada: quando o build já rodou, o artefato também é verificado.
    ...coletar(resolve(RAIZ, 'dist'), []).filter((a) =>
      /\.(html|xml|txt|json)$/i.test(a),
    ),
  ].filter((a) => {
    try {
      return statSync(a).isFile() && statSync(a).size < 3 * 1024 * 1024;
    } catch {
      return false;
    }
  });

  it('encontra arquivos para verificar', () => {
    expect(alvos.length).toBeGreaterThan(50);
  });

  it('não contém mojibake nem U+FFFD nos arquivos servidos', () => {
    const corrompidos: string[] = [];

    for (const arquivo of alvos) {
      const texto = readFileSync(arquivo, 'utf8');
      if (MOJIBAKE.test(texto) || texto.includes(UFFFD)) {
        corrompidos.push(arquivo.slice(RAIZ.length + 1));
      }
    }

    expect(corrompidos, `arquivos com encoding corrompido:\n${corrompidos.join('\n')}`).toEqual(
      [],
    );
  });

  it('mantém acentuação portuguesa legível em conteúdo editorial', () => {
    const catalogo = readFileSync(resolve(RAIZ, 'src/content/blog-posts.json'), 'utf8');
    // Amostra de conteúdo publicado: acentos precisam estar decodificados.
    expect(catalogo).toContain('ção');
    expect(catalogo).not.toContain(MOJIBAKE_CEDILHA);
  });
});