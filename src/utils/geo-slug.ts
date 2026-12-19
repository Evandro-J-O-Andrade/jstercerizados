/**
 * Geographic Slug Engine — J&S Empregos
 *
 * Gera slugs geográficos canônicos para entidades públicas.
 * Padrão: {cargo-slug}-{municipio-slug}-{uf}
 *
 * Preserva UUIDs originais. O slug é a identidade pública.
 * Utilizado por Vagas, Serviços, Banco de Talentos e Onde Atuamos.
 */

import { buildPublicJobPath } from './job-slug-alias';

const ACCENT_MAP: Record<string, string> = {
  á: 'a',
  à: 'a',
  ã: 'a',
  â: 'a',
  ä: 'a',
  é: 'e',
  è: 'e',
  ê: 'e',
  ë: 'e',
  í: 'i',
  ì: 'i',
  î: 'i',
  ï: 'i',
  ó: 'o',
  ò: 'o',
  õ: 'o',
  ô: 'o',
  ö: 'o',
  ú: 'u',
  ù: 'u',
  û: 'u',
  ü: 'u',
  ç: 'c',
  ñ: 'n',
  Á: 'a',
  À: 'a',
  Ã: 'a',
  Â: 'a',
  Ä: 'a',
  É: 'e',
  È: 'e',
  Ê: 'e',
  Ë: 'e',
  Í: 'i',
  Ì: 'i',
  Î: 'i',
  Ï: 'i',
  Ó: 'o',
  Ò: 'o',
  Õ: 'o',
  Ô: 'o',
  Ö: 'o',
  Ú: 'u',
  Ù: 'u',
  Û: 'u',
  Ü: 'u',
  Ç: 'c',
  Ñ: 'n',
};

function normalizeAccents(str: string): string {
  return str
    .split('')
    .map((char) => ACCENT_MAP[char] ?? char)
    .join('');
}

export function slugify(text: string): string {
  return normalizeAccents(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export interface GeoSlugInput {
  cargo: string;
  municipio: string;
  uf: string;
}

export interface GeoSlugResult {
  slug: string;
  canonicalUrl: string;
  candidateUrl: string;
}

/**
 * Gera slug geográfico canônico para uma vaga.
 * Padrão: {cargo-slug}-{municipio-slug}-{uf}
 * Exemplo: analista-rh-folha-de-pagamento-aruja-sp
 */
export function generateJobGeoSlug(input: GeoSlugInput): GeoSlugResult {
  const cargoSlug = slugify(input.cargo);
  const municipioSlug = slugify(input.municipio);
  const uf = input.uf.toLowerCase().trim();

  const slug = `${cargoSlug}-${municipioSlug}-${uf}`;
  const canonicalUrl = buildPublicJobPath(slug);
  const candidateUrl = buildPublicJobPath(slug, '#candidatura');

  return { slug, canonicalUrl, candidateUrl };
}

/**
 * Gera slug geográfico para um serviço regional.
 * Padrão: {servico-slug}/{municipio-slug}-{uf}
 * Exemplo: /servicos/recrutamento-e-selecao/aruja-sp
 */
export function generateServiceRegionalSlug(
  serviceSlug: string,
  municipio: string,
  uf: string,
): string {
  const municipioSlug = slugify(municipio);
  const ufLower = uf.toLowerCase().trim();
  return `/servicos/${serviceSlug}/${municipioSlug}-${ufLower}`;
}

/**
 * Gera slug geográfico para um perfil profissional regional.
 * Padrão: {perfil-slug}/{municipio-slug}-{uf}
 * Exemplo: /banco-de-talentos/auxiliar-de-limpeza/aruja-sp
 */
export function generateProfileRegionalSlug(
  profileSlug: string,
  municipio: string,
  uf: string,
): string {
  const municipioSlug = slugify(municipio);
  const ufLower = uf.toLowerCase().trim();
  return `/banco-de-talentos/${profileSlug}/${municipioSlug}-${ufLower}`;
}

/**
 * Gera slug geográfico para município.
 * Padrão: {municipio-slug}-{uf}
 * Exemplo: /onde-atuamos/aruja-sp
 */
export function generateMunicipioSlug(municipio: string, uf: string): string {
  const municipioSlug = slugify(municipio);
  const ufLower = uf.toLowerCase().trim();
  return `${municipioSlug}-${ufLower}`;
}

/**
 * Gera URL canônica de município.
 */
export function generateMunicipioUrl(municipio: string, uf: string): string {
  return `/onde-atuamos/${generateMunicipioSlug(municipio, uf)}`;
}

/**
 * Resolve colisão de slugs adicionando sufixo numérico.
 * Exemplo: auxiliar-de-limpeza-poa-sp -> auxiliar-de-limpeza-poa-sp-1024
 */
export function resolveSlugCollision(
  baseSlug: string,
  existingSlugs: string[],
): string {
  if (!existingSlugs.includes(baseSlug)) return baseSlug;

  let counter = 1;
  let candidate = `${baseSlug}-${counter}`;
  while (existingSlugs.includes(candidate)) {
    counter++;
    candidate = `${baseSlug}-${counter}`;
  }
  return candidate;
}

/**
 * Valida se um slug geográfico é válido.
 */
export function isValidGeoSlug(slug: string): boolean {
  if (!slug || slug.length < 3) return false;
  if (!/^[a-z0-9-]+$/.test(slug)) return false;
  if (slug.includes('--')) return false;
  if (slug.startsWith('-') || slug.endsWith('-')) return false;
  return true;
}

/**
 * Extrai componentes de um slug geográfico.
 * Exemplo: "analista-rh-folha-de-pagamento-aruja-sp" -> { cargo: "analista-rh-folha-de-pagamento", municipio: "aruja", uf: "sp" }
 */
export function parseGeoSlug(slug: string): {
  cargo: string;
  municipio: string;
  uf: string;
} | null {
  const parts = slug.split('-');
  if (parts.length < 3) return null;

  const uf = parts[parts.length - 1];
  const municipio = parts[parts.length - 2];
  const cargo = parts.slice(0, -2).join('-');

  if (!uf || !municipio || !cargo) return null;
  if (uf.length !== 2) return null;

  return { cargo, municipio, uf };
}
