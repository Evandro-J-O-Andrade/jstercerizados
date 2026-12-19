import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const legacyPath = '/vagas/auxiliar-de-laminacao-poa-2026-11';
const canonicalPath = '/vagas/auxiliar-de-laminacao-poa/';

describe('redirecionamento permanente da vaga Auxiliar de Laminacao', () => {
  it('redireciona o slug legado para o canônico no Apache antes das regras de arquivos e de 404', () => {
    const source = readFileSync(resolve(root, 'public/.htaccess'), 'utf8');
    const redirect =
      'RewriteRule ^vagas/auxiliar-de-laminacao-poa-2026-11/?$ ' +
      canonicalPath +
      ' [R=301,L,NE]';

    expect(source).toContain(redirect);
    expect(source).toContain(
      'RewriteRule ^vagas/auxiliar-de-laminacao-poa$ ' +
        canonicalPath +
        ' [R=301,L,NE]',
    );
    expect(source.indexOf(redirect)).toBeLessThan(
      source.indexOf('RewriteCond %{REQUEST_FILENAME} -f'),
    );
    expect(source.indexOf(redirect)).toBeLessThan(
      source.indexOf('RewriteRule ^(vagas|servicos|blog)/.+$'),
    );
  });

  it('declara o mesmo 301 no arquivo de redirects portável antes do fallback SPA', () => {
    const source = readFileSync(resolve(root, 'public/_redirects'), 'utf8');
    const redirect = legacyPath + '  ' + canonicalPath + '  301';
    const legacySlashPath = legacyPath + '/';
    const slashlessCanonicalRedirect =
      '/vagas/auxiliar-de-laminacao-poa  ' + canonicalPath + '  301';

    expect(source).toContain(redirect);
    expect(source).toContain(
      legacySlashPath + '  ' + canonicalPath + '  301',
    );
    expect(source).toContain(slashlessCanonicalRedirect);
    expect(source.indexOf(redirect)).toBeLessThan(source.indexOf('/*'));
  });

  it('mantém o alias publicado entre o slug legado do banco e a URL canônica', () => {
    const aliases = JSON.parse(
      readFileSync(
        resolve(root, 'src/config/public-job-slug-aliases.json'),
        'utf8',
      ),
    ) as Record<string, string>;

    expect(aliases).toEqual({
      'auxiliar-de-laminacao-poa-2026-11': 'auxiliar-de-laminacao-poa',
    });
  });
});
