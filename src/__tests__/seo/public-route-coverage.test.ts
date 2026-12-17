import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

type SeoRegistry = {
  staticPages: Array<{ path: string; indexable?: boolean }>;
};

const ROOT = process.cwd();
const APP_SOURCE = readFileSync(resolve(ROOT, 'src/App.tsx'), 'utf8');
const REGISTRY = JSON.parse(
  readFileSync(resolve(ROOT, 'src/seo/public-seo-registry.json'), 'utf8'),
) as SeoRegistry;

const NON_INDEXABLE_PUBLIC_ROUTES = new Set([
  '/login',
  '/entrar',
  '/entrar/admin',
  '/entrar/candidato',
  '/entrar/empresa',
  '/cadastro',
  '/cadastro/candidato',
  '/cadastro/empresa',
  '/recuperar-senha',
  '/redefinir-senha',
  '/onde-atuamos',
]);

const PRIVATE_PREFIXES = [
  '/dashboard',
  '/auth',
  '/primeiro-acesso',
  '/selecionar-tenant',
  '/minha-conta',
  '/onboarding',
  '/candidato',
];

function publicStaticRoutesFromApp(): string[] {
  const routes = [...APP_SOURCE.matchAll(/path="(\/[^"]*)"/g)]
    .map((match) => match[1])
    .filter((path) => !path.includes('*') && !path.includes(':'));

  return [...new Set(routes)].filter(
    (path) =>
      !PRIVATE_PREFIXES.some(
        (prefix) => path === prefix || path.startsWith(`${prefix}/`),
      ),
  );
}

describe('cobertura independente de rotas públicas SEO', () => {
  it('inclui no registry toda rota pública indexável declarada no App', () => {
    const registryPaths = new Set(
      REGISTRY.staticPages
        .filter((page) => page.indexable !== false)
        .map((page) => page.path),
    );

    const omitted = publicStaticRoutesFromApp().filter(
      (path) =>
        !NON_INDEXABLE_PUBLIC_ROUTES.has(path) && !registryPaths.has(path),
    );

    expect(omitted).toEqual([]);
  });

  it('não inclui no registry rotas públicas explicitamente noindex', () => {
    const registryPaths = new Set(
      REGISTRY.staticPages.map((page) => page.path),
    );
    const leaked = [...NON_INDEXABLE_PUBLIC_ROUTES].filter((path) =>
      registryPaths.has(path),
    );

    expect(leaked).toEqual([]);
  });
});
