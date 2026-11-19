/**
 * Classificação de mídia de vaga — fonte única no cliente.
 *
 * POR QUE EXISTE: algumas vagas chegam com uma arte promocional ("cartaz")
 * enviada pelo proprietário/WhatsApp. Essa arte tem títulos, salário e texto
 * impressos e NUNCA pode ocupar card, hero ou og:image — o conteúdo da vaga é
 * renderizado em React/HTML. Sem essa distinção, o portal exibe o cartaz como
 * se fosse fotografia editorial.
 *
 * A classificação é declarativa e vem dos metadados gravados pelo CMS; nada é
 * inferido por nome de arquivo ou heurística de pixels.
 */
export type JobMetadata = Record<string, unknown>;

/** Tipos de arte de origem que não servem como fotografia editorial. */
const SOURCE_ART_KINDS = new Set(['poster', 'ad_art', 'banner_art', 'cartaz']);

/** Origens conhecidas de cartaz promocional fornecido pelo anunciante. */
const SOURCE_ART_ORIGINS = new Set([
  'banner_fornecido_pelo_proprietario',
  'cartaz_anunciante',
]);

function readString(metadata: JobMetadata, key: string): string | null {
  const value = metadata[key];
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

/**
 * `true` quando a imagem vinculada é arte promocional com texto e deve ser
 * ignorada na composição visual (card, hero, compartilhamento e JSON-LD).
 */
export function isSourceArtImage(
  metadata: JobMetadata | null | undefined,
): boolean {
  if (!metadata) return false;

  if (metadata.image_contains_text === true) return true;

  const kind = readString(metadata, 'image_kind');
  if (kind && SOURCE_ART_KINDS.has(kind.toLowerCase())) return true;

  const origin = readString(metadata, 'source');
  if (origin && SOURCE_ART_ORIGINS.has(origin.toLowerCase())) return true;

  const mediaPurpose = readString(metadata, 'media_purpose');
  if (mediaPurpose && SOURCE_ART_KINDS.has(mediaPurpose.toLowerCase()))
    return true;

  return false;
}

/** Imagem editorial da vaga, quando o CMS aprovou uma arte limpa. */
export function editorialJobImage(
  metadata: JobMetadata | null | undefined,
  imageUrl: string | null | undefined,
): string | undefined {
  if (!imageUrl) return undefined;
  if (isSourceArtImage(metadata)) return undefined;
  return imageUrl;
}
