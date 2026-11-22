/**
 * Classificação de mídia usada pelos cards e banners editoriais.
 *
 * POR QUE EXISTE: uma arte com texto impresso (banner) e uma fotografia são
 * coisas diferentes. Aplicar `object-cover` a um banner corta letras nas bordas
 * — foi exatamente o defeito relatado pelo proprietário. Sem um catálogo, a
 * escolha seria adivinhada pelo nome do arquivo, o que quebra a cada novo
 * conteúdo. Aqui a decisão é explícita e revisável.
 *
 * REGRA DE MANUTENÇÃO:
 * - `lettered`  -> arte com palavras/logotipo integrado. NUNCA cortar.
 * - `photo`     -> fotografia sem texto. Pode recortar levemente (cover).
 * - `logo`      -> marca institucional. Sempre inteira.
 * - `decorative`-> textura/elemento abstrato. Tratado como `photo`.
 */
export type MediaVariant = 'photo' | 'lettered' | 'logo' | 'decorative';

/**
 * Banners/artes com texto conhecidos do acervo. Para qualquer imagem fora desta
 * lista o padrão é `photo` (recorte permitido), que é o comportamento seguro
 * para os cards pequenos — e é o que o catálogo editorial já usa
 * (`card-sem-texto.webp`).
 */
const ARTES_COM_TEXTO: readonly string[] = [
  '/images/blog/banner-chamada-jornal.webp',
  '/images/blog/banner-hero-institucional.webp',
  '/images/cursos/banner-catalogo.webp',
  '/images/blog/capa.webp',
  '/images/cursos/capa.webp',
  '/images/blog/card.webp',
  '/images/cursos/card.webp',
];

/** Logotipos institucionais (nunca cortar, nunca distorcer). */
const LOGOS: readonly string[] = ['/images/global/brand/logo-js-empregos-dark.png'];

/**
 * Resolve a variante de uma imagem.
 *
 * Aceita caminho absoluto do `public` (`/images/...`) ou URL completa; a
 * comparação é feita pelo pathname, para que CDN/query string não quebrem a
 * classificação.
 */
export function resolveMediaVariant(src: string | undefined | null): MediaVariant {
  if (!src) return 'photo';

  let pathname = src;
  try {
    pathname = new URL(src, 'https://jsempregos.com.br').pathname;
  } catch {
    pathname = src.split('?')[0];
  }

  const normalizado = pathname.replace(/\/{2,}/g, '/').toLowerCase();
  if (LOGOS.includes(normalizado)) return 'logo';
  if (ARTES_COM_TEXTO.includes(normalizado)) return 'lettered';
  return 'photo';
}

/** Atalho para saber se a imagem carrega texto e, portanto, não pode ser cortada. */
export function isLettered(src: string | undefined | null): boolean {
  const variante = resolveMediaVariant(src);
  return variante === 'lettered' || variante === 'logo';
}