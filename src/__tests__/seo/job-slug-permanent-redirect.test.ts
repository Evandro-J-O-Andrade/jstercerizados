import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const oldPath = '/vagas/auxiliar-de-laminacao-poa';
const newPath = '/vagas/auxiliar-de-laminacao-poa-2026-11';

describe('redirecionamento permanente da vaga Auxiliar de Laminacao', () => {
  it('declara o 301 no Apache antes das regras de arquivos e de 404', () => {
    const source = readFileSync(resolve(root, 'public/.htaccess'), 'utf8');
    const redirect =
      'RewriteRule ^vagas/auxiliar-de-laminacao-poa/?$ ' +
      newPath +
      '/ [R=301,L,NE]';

    expect(source).toContain(redirect);
    expect(source.indexOf(redirect)).toBeLessThan(
      source.indexOf('RewriteCond %{REQUEST_FILENAME} -f'),
    );
    expect(source.indexOf(redirect)).toBeLessThan(
      source.indexOf('RewriteRule ^(vagas|servicos|blog)/.+$'),
    );
  });

  it('declara o mesmo 301 no arquivo de redirects portavel antes do fallback SPA', () => {
    const source = readFileSync(resolve(root, 'public/_redirects'), 'utf8');
    const redirect = oldPath + '  ' + newPath + '/  301';

    expect(source).toContain(redirect);
    expect(source.indexOf(redirect)).toBeLessThan(source.indexOf('/*'));
  });

  it('aliases JSON esta vazio (slug real e unico)', () => {
    const aliases = JSON.parse(
      readFileSync(
        resolve(root, 'src/config/public-job-slug-aliases.json'),
        'utf8',
      ),
    ) as Record<string, string>;

    expect(Object.keys(aliases)).toHaveLength(0);
  });
});
