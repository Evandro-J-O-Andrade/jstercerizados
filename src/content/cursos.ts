/**
 * Catálogo público de cursos — FONTE ÚNICA do domínio público.
 *
 * REGRA: nenhum curso é inventado. O catálogo tem dois estados possíveis:
 *
 * 1. `conceito` — proposta editorial do kit J&S, ainda NÃO publicada no banco.
 *    Existe para preview institucional (página e detalhe), nunca como oferta:
 *    sem preço, carga horária, certificado ou matrícula.
 * 2. `publicado` — registro real em `courses`, lido do Supabase. Só entra no
 *    catálogo comercial se a consulta pública estiver autorizada (GRANT + RLS).
 *
 * A consulta usa allow-list de colunas. Enquanto o GRANT público não for
 * aprovado, o banco responde 401/42501 e a função devolve
 * `status: 'indisponivel'` — a interface mostra estado vazio honesto em vez de
 * simular dados.
 */
import conceitosJson from './cursos-conceitos.json';
import { getSupabaseClient } from '@/lib/supabase';

export type CursoOrigem = 'conceito' | 'publicado';

export interface CursoConceito {
  slug: string;
  title: string;
  summary: string;
  /** Tópicos do programa — conteúdo editorial do kit, não ementa validada. */
  program: string[];
  coverImage: string;
  cardImage: string;
  bannerImage: string;
  imageAlt: string;
  insideImage?: string;
  insideAlt?: string;
  gallery?: Array<{ src: string; alt: string }>;
}
export interface CursoPublicado {
  slug: string;
  title: string;
  summary: string;
  bannerImage?: string;
  coverImage?: string;
  imageAlt?: string;
}

export type CatalogoStatus = 'ok' | 'vazio' | 'indisponivel';

export interface CatalogoResultado {
  status: CatalogoStatus;
  cursos: CursoPublicado[];
  /** Motivo técnico quando `indisponivel` (nunca contém dado sensível). */
  reason?: string;
}

/**
 * Propostas de curso do kit editorial. São conceitos: não representam turmas,
 * preços, carga horária ou certificados existentes. O JSON é lido também pelo
 * prerender (`scripts/prerender-public-seo.mjs`) para manter paridade entre o
 * HTML inicial e o React.
 */
export const CURSOS_CONCEITOS: CursoConceito[] = (
  conceitosJson as unknown as CursoConceito[]
).filter(
  (curso) =>
    !!curso &&
    typeof curso.slug === 'string' &&
    typeof curso.title === 'string' &&
    Array.isArray(curso.program),
);

export function getCursoConceito(
  slug: string | undefined,
): CursoConceito | null {
  if (!slug) return null;
  return CURSOS_CONCEITOS.find((curso) => curso.slug === slug) ?? null;
}

export function getUnpublishedCourseConcepts(
  published: readonly CursoPublicado[],
): CursoConceito[] {
  const publishedSlugs = new Set(published.map((course) => course.slug));
  return CURSOS_CONCEITOS.filter((course) => !publishedSlugs.has(course.slug));
}

function normalizePublishedCourses(data: unknown): CursoPublicado[] {
  return (Array.isArray(data) ? data : [])
    .filter((course) => course?.slug && course?.title)
    .map((course) => ({
      slug: String(course.slug),
      title: String(course.title),
      summary: String(course.summary || ''),
      bannerImage: getCursoConceito(String(course.slug))?.bannerImage,
      coverImage: getCursoConceito(String(course.slug))?.coverImage,
      imageAlt: getCursoConceito(String(course.slug))?.imageAlt,
    }));
}

/**
 * Lê os cursos efetivamente publicados.
 *
 * A allow-list é mínima de propósito: conceder SELECT amplo em `courses` está
 * bloqueado (42501) até o contrato público ser revisado por Database
 * Architect/Security. Erro de permissão é tratado como `indisponivel`, nunca
 * como "não há cursos" — a diferença importa para não mentir ao visitante.
 *
 * COLUNAS REAIS: `cover_image_url` NÃO existe em `courses` no banco remoto
 * (PostgREST responde 42703 "column courses.cover_image_url does not exist"), e
 * isso fazia a listagem falhar sempre, deixando o catálogo público em estado de
 * erro em vez do estado vazio honesto. A seleção fica restrita às colunas que o
 * próprio banco validou (`slug`, `title`, `summary`); enquanto a coluna de capa
 * não existir, o card é renderizado sem imagem em vez de quebrar a consulta.
 */
export async function listarCursosPublicados(): Promise<CatalogoResultado> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      status: 'indisponivel',
      cursos: [],
      reason: 'cliente Supabase ausente',
    };
  }

  try {
    const { data, error } = await supabase.rpc('list_public_courses');

    if (error) {
      return { status: 'indisponivel', cursos: [], reason: error.message };
    }

    const cursos = normalizePublishedCourses(data).sort((a, b) =>
      a.title.localeCompare(b.title),
    );

    return { status: cursos.length ? 'ok' : 'vazio', cursos };
  } catch (error) {
    return {
      status: 'indisponivel',
      cursos: [],
      reason: error instanceof Error ? error.message : 'falha desconhecida',
    };
  }
}

/**
 * Curso efetivamente publicado pelo slug (detalhe público).
 *
 * Antes, `/cursos/:slug` só resolvia conceitos editoriais: um curso real
 * publicado em `courses` era listado em `/cursos` mas o link caía no
 * "Conteúdo não encontrado". A consulta usa a mesma allow-list mínima
 * (`slug,title,summary`) e o mesmo filtro `status = 'published'` da
 * listagem; qualquer erro (permissão, rede) devolve null — a página
 * mostra o estado não-encontrado honesto, nunca conteúdo inventado.
 */
export async function getCursoPublicadoBySlug(
  slug: string | undefined,
): Promise<CursoPublicado | null> {
  if (!slug) return null;
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  try {
    const { data, error } = await supabase.rpc('list_public_courses');
    if (error) return null;
    return (
      normalizePublishedCourses(data).find((course) => course.slug === slug) ??
      null
    );
  } catch {
    return null;
  }
}
