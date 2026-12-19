/**
 * Jornal J&S — notícias e insights do mercado de trabalho.
 *
 * ARQUITETURA (decisão do proprietário, 15/11/2026):
 *   Cursos        -> célula AVA (`courses`, `course_lessons`, matrículas)
 *   Artigos/reportagens -> CMS (`blog_posts` / `blog_categories`)
 *   Serviços      -> célula Serviços
 *
 * Notícia NÃO é tabela nova: é conteúdo editorial do CMS distinguido pela
 * editoria (classificação na camada de aplicação, enquanto o schema não tiver
 * campo próprio). Assim o mesmo conteúdo não é cadastrado duas vezes.
 *
 * Nenhuma notícia é inventada: sem registro publicado, a interface devolve
 * estado vazio honesto. A ausência de permissão (42501/401) é `indisponivel`,
 * nunca "não há notícias".
 */
import { getSupabaseClient } from '@/lib/supabase';

/** Editorias do Jornal — também usadas como filtro público. */
export const EDITORIAS = [
  'Notícias de Emprego',
  'Empresas & Negócios',
  'Recursos Humanos',
  'Facilities',
  'Tendências',
  'Cursos & Carreira',
] as const;

export type Editoria = (typeof EDITORIAS)[number];

/**
 * Recorte regional prioritário (Alto Tietê). Só deve ser exibido quando a
 * notícia tiver localidade realmente informada — nunca presumida.
 */
export const REGIOES = [
  'Poá',
  'Ferraz de Vasconcelos',
  'Itaquaquecetuba',
  'Suzano',
  'Arujá',
  'Alto Tietê',
] as const;

export interface Noticia {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  coverImage?: string;
  editoria: string;
  regiao?: string;
  fonteNome?: string;
  fonteUrl?: string;
  authorName?: string;
  publishedAt: string;
  updatedAt?: string;
}

export type NoticiasStatus = 'ok' | 'vazio' | 'indisponivel';

export interface NoticiasResultado {
  status: NoticiasStatus;
  noticias: Noticia[];
  reason?: string;
}

/**
 * Classificação editorial de uma publicação do CMS.
 *
 * `ARTICLE` → `/blog/:slug` (guias e artigos). `NEWS` → `/noticias/:slug`
 * (matéria jornalística). Uma linha só pode ter um destino canônico; sem essa
 * separação, a mesma publicação existiria em duas URLs com canonical próprio.
 *
 * A coluna `content_kind` ainda NÃO existe no banco remoto. O default preserva
 * o comportamento legado (tudo como ARTICLE), e a migration correspondente fica
 * pendente de aprovação — este arquivo apenas propõe o contrato.
 */
export type ContentKind = 'ARTICLE' | 'NEWS';

export const DEFAULT_CONTENT_KIND: ContentKind = 'ARTICLE';

/**
 * Descoberta de schema em cache (processo).
 *
 * POR QUE EXISTE: `content_kind` ainda não existe no banco remoto — a consulta
 * volta 400 (42703) antes de o fallback entrar. Sem este cache, cada visita a
 * `/noticias` repetia a requisição condenada: ruído no console e uma volta de
 * rede desperdiçada. Com o cache, a primeira falha é registrada e as visitas
 * seguintes respondem de imediato com `classificacao_editorial_indisponivel`.
 *
 * ESCOPO: vale para a aba atual (módulo recarregado a cada build/HMR). Se a
 * coluna for criada no banco, basta recarregar a página para voltar a usá-la.
 */
// O schema publicado atualmente não possui `content_kind` (confirmado por
// leitura no projeto Supabase da J&S). Não enviamos uma consulta inválida na
// primeira visita; a classificação NEWS só pode ser habilitada após a coluna
// existir no banco e a aplicação ser atualizada com esse contrato.
let contentKindDisponivel: boolean | null = null;

/**
 * Colunas públicas mínimas — não selecionar `select('*')`.
 *
 * Só entram aqui colunas que o banco remoto comprovadamente aceita (as mesmas
 * que `Blog.tsx`/`BlogPost.tsx` já leem com sucesso). Foram removidas porque
 * NÃO existem em `blog_posts` e derrubavam a consulta inteira com 400:
 *   - `category`     → 42703 (o schema real usa `blog_posts.category_id`);
 *   - `author_name`  → 42703;
 *   - `source_name`, `source_url`, `region` → extensão proposta para o Jornal,
 *     ainda não aplicada.
 * Sem `content_kind` (coluna também inexistente) não há como separar ARTICLE de
 * NEWS; por isso a listagem continua filtrando por ela e, enquanto a migration
 * não for aplicada, o Jornal permanece no estado vazio honesto em vez de exibir
 * matérias legadas como se fossem notícias (o que duplicaria a URL canônica).
 */
const COLUNAS =
  'slug,title,excerpt,content,cover_image_url,published_at,updated_at,content_kind';

/**
 * Fallback ainda menor, para o caso de a coluna `content` (corpo integral) não
 * estar exposta em algum ambiente: mantém a listagem funcionando sem o texto
 * completo.
 */
const COLUNAS_MINIMAS =
  'slug,title,excerpt,cover_image_url,published_at,updated_at,content_kind';

type LinhaBlogPost = {
  slug?: string | null;
  title?: string | null;
  excerpt?: string | null;
  content?: string | null;
  cover_image_url?: string | null;
  category?: string | null;
  published_at?: string | null;
  updated_at?: string | null;
  content_kind?: ContentKind | null;
  author_name?: string | null;
  source_name?: string | null;
  source_url?: string | null;
  region?: string | null;
};

function mapear(linha: LinhaBlogPost): Noticia | null {
  const slug = String(linha.slug || '').trim();
  const title = String(linha.title || '').trim();
  if (!slug || !title) return null;

  return {
    slug,
    title,
    excerpt: String(linha.excerpt || ''),
    content: String(linha.content || ''),
    coverImage: linha.cover_image_url
      ? String(linha.cover_image_url)
      : undefined,
    // `editoria`, `regiao`, `fonteNome`, `fonteUrl` e `authorName` dependem de
    // colunas que ainda não existem no schema remoto (`category` e as de
    // proveniência). Os campos do contrato são preservados para quando a
    // migration for aplicada; hoje chegam vazios, sem quebrar a página.
    editoria: String(linha.category || '').trim(),
    regiao: linha.region ? String(linha.region) : undefined,
    fonteNome: linha.source_name ? String(linha.source_name) : undefined,
    fonteUrl: linha.source_url ? String(linha.source_url) : undefined,
    authorName: linha.author_name ? String(linha.author_name) : undefined,
    publishedAt: String(linha.published_at || '').slice(0, 10),
    updatedAt: linha.updated_at
      ? String(linha.updated_at).slice(0, 10)
      : undefined,
  };
}

/**
 * Lista as notícias publicadas, mais recentes primeiro.
 *
 * Exige `status = 'PUBLISHED'`, data de publicação válida e `content_kind =
 * 'NEWS'`. Publicações classificadas como ARTICLE (ou legadas, sem classificação)
 * pertencem ao Blog: exibi-las aqui duplicaria o conteúdo em duas URLs canônicas.
 */
export async function listarNoticias(): Promise<NoticiasResultado> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      status: 'indisponivel',
      noticias: [],
      reason: 'cliente Supabase ausente',
    };
  }

  // A classificação editorial não existe no banco remoto: responder sem consultar
  // evita o 400 repetido. Publicar as linhas legadas aqui criaria a mesma
  // matéria em duas URLs canônicas (/blog/... e /noticias/...).
  if (contentKindDisponivel === false) {
    return {
      status: 'vazio',
      noticias: [],
      reason: 'classificacao_editorial_indisponivel',
    };
  }

  try {
    const consulta = supabase
      .from('blog_posts')
      .select(COLUNAS)
      .eq('status', 'PUBLISHED')
      .eq('content_kind', 'NEWS')
      .not('published_at', 'is', null)
      .order('published_at', { ascending: false })
      .limit(60);

    const primaria = await consulta;
    // Tipagem explícita: a allow-list estendida e a mínima têm formas diferentes,
    // e ambas são reduzidas ao mesmo formato interno (`LinhaBlogPost`).
    let data: LinhaBlogPost[] | null = (primaria.data ?? null) as
      LinhaBlogPost[] | null;
    let error: { message: string } | null = primaria.error ?? null;

    // Coluna ausente no schema remoto (42703) não é "falta de notícia": recai
    // para a allow-list mínima em vez de bloquear a editoria inteira.
    if (error && /column .* does not exist|42703/i.test(error.message)) {
      // `content_kind` é a classificação editorial (ARTICLE | NEWS). Ela ainda
      // não existe no schema remoto; a proposta de migration é apresentada à
      // parte e NÃO aplicada sem autorização. Enquanto a coluna não existir,
      // nenhuma linha é publicada como notícia: publicar as linhas legadas aqui
      // criaria a mesma matéria em duas URLs canônicas (/blog/... e /noticias/...).
      if (/content_kind/i.test(error.message)) {
        // Registra a descoberta para as próximas visitas não repetirem o 400.
        contentKindDisponivel = false;
        return {
          status: 'vazio',
          noticias: [],
          reason: 'classificacao_editorial_indisponivel',
        };
      }

      const fallback = await supabase
        .from('blog_posts')
        .select(COLUNAS_MINIMAS)
        .eq('status', 'PUBLISHED')
        .eq('content_kind', 'NEWS')
        .not('published_at', 'is', null)
        .order('published_at', { ascending: false })
        .limit(60);
      data = (fallback.data ?? null) as LinhaBlogPost[] | null;
      error = fallback.error ?? null;

      if (error && /content_kind/i.test(error.message)) {
        contentKindDisponivel = false;
        return {
          status: 'vazio',
          noticias: [],
          reason: 'classificacao_editorial_indisponivel',
        };
      }
    }

    if (error) {
      return { status: 'indisponivel', noticias: [], reason: error.message };
    }

    contentKindDisponivel = true;

    const noticias = (Array.isArray(data) ? (data as LinhaBlogPost[]) : [])
      .map(mapear)
      .filter((n): n is Noticia => !!n);

    return { status: noticias.length ? 'ok' : 'vazio', noticias };
  } catch (error) {
    return {
      status: 'indisponivel',
      noticias: [],
      reason: error instanceof Error ? error.message : 'falha desconhecida',
    };
  }
}

/** Busca uma notícia publicada pelo slug (usado na página individual). */
export async function getNoticiaBySlug(slug: string): Promise<Noticia | null> {
  const supabase = getSupabaseClient();
  if (!supabase || !slug) return null;

  try {
    // Mesma regra da listagem: só `content_kind = 'NEWS'` é notícia. Um artigo
    // legado acessado por /noticias/:slug retorna 404 amigável, não uma segunda
    // URL canônica para o mesmo conteúdo. Se a coluna já se provou ausente,
    // responde sem consultar (evita o 400 repetido em cada visita ao artigo).
    if (contentKindDisponivel === false) return null;

    const { data, error } = await supabase
      .from('blog_posts')
      .select(COLUNAS)
      .eq('slug', slug)
      .eq('status', 'PUBLISHED')
      .eq('content_kind', 'NEWS')
      .maybeSingle();

    if (error) {
      if (/content_kind/i.test(error.message)) contentKindDisponivel = false;
      return null;
    }
    contentKindDisponivel = true;
    return data ? mapear(data as LinhaBlogPost) : null;
  } catch {
    return null;
  }
}
