import { useEffect, useState } from 'react';
import { ExternalLink, Star, MapPin } from 'lucide-react';
import { APP_ENV, COMPANY, GOOGLE_BUSINESS_PROFILE } from '@/config';

export interface GoogleReputationProps {
  /** URL oficial do perfil Google Business */
  googleProfileUrl?: string | null;
  /** URL para deixar avaliação (googleMapsLinks.writeAReviewUri) */
  reviewUrl?: string | null;
  /** URL para ver as avaliações (googleMapsLinks.reviewsUri) */
  reviewsUrl?: string | null;
  /** URL do Google Maps */
  mapsUrl?: string;
  /** Modo: LINK_ONLY (sem API) ou FULL (com Places API) */
  mode?: 'LINK_ONLY' | 'FULL';
  /**
   * Só libera links de avaliação vindos de props/config manual quando
   * true. Default: config canônica (GOOGLE_BUSINESS_PROFILE.verified).
   * Sem isso, os links vêm da Places API (New) após validar que a ficha
   * é a da J&S Empregos na sede de Poá — nunca do primeiro resultado.
   */
  verified?: boolean;
  /** Exibe as ações "Avalie-nos" / "Ver avaliações" (página Sobre). */
  showReviewActions?: boolean;
  title?: string;
  description?: string;
}

interface GooglePlaceLinks {
  writeAReviewUri?: string;
  reviewsUri?: string;
  placeUri?: string;
}

interface GooglePlaceCandidate {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  googleMapsLinks?: GooglePlaceLinks;
}

export interface GooglePlaceInfo extends GooglePlaceLinks {
  placeId: string;
  rating?: number;
  userRatingCount?: number;
}

function normalizeForMatch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Seleciona a ficha pública da empresa na sede de Poá entre os
 * resultados da Text Search. Exige nome e endereço conferentes.
 *
 * Aceita somente a ficha J&S EMPREGOS no endereço da sede de Poá.
 * Uma listagem com a marca anterior não é intercambiável, mesmo no
 * mesmo endereço.
 */
export function selectJSHQPlace(
  places: GooglePlaceCandidate[],
): GooglePlaceCandidate | undefined {
  return places.find((place) => {
    if (!place.id) return false;
    const name = normalizeForMatch(place.displayName?.text ?? '');
    const address = normalizeForMatch(place.formattedAddress ?? '');
    const nameMatches = name.includes('j&s') && name.includes('empregos');
    const addressMatches =
      address.includes('poa') &&
      (address.includes('411') ||
        address.includes('08557-700') ||
        address.includes('castellano'));
    return nameMatches && addressMatches;
  });
}

/**
 * Maps URL oficial que abre diretamente a ficha identificada pelo
 * Place ID (documentação Google Maps URLs: `query_place_id`), sem
 * necessidade de API. O `query` é apenas dica de contexto; quem pina
 * a ficha é o Place ID.
 */
export function buildGooglePlaceMapsUrl(placeId: string): string {
  const query = `${COMPANY.address.street}, ${COMPANY.address.number} - ${COMPANY.address.neighborhood}, ${COMPANY.address.city} - ${COMPANY.address.state}, ${COMPANY.address.zip}, ${COMPANY.address.country}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}&query_place_id=${encodeURIComponent(placeId)}`;
}

function safeHttpsUrl(value?: string | null): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

async function fetchPlaceDetails(
  apiKey: string,
  placeId: string,
): Promise<GooglePlaceInfo | null> {
  const response = await fetch(
    `https://places.googleapis.com/v1/places/${placeId}`,
    {
      headers: {
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask':
          'id,displayName,formattedAddress,googleMapsLinks,rating,userRatingCount',
      },
    },
  );
  if (!response.ok) return null;
  const data = (await response.json()) as GooglePlaceCandidate & {
    rating?: number;
    userRatingCount?: number;
  };
  // Um placeId persistido só é confiável se a ficha continuar sendo a nossa.
  if (!selectJSHQPlace([data])) return null;
  return {
    placeId,
    writeAReviewUri: safeHttpsUrl(data.googleMapsLinks?.writeAReviewUri),
    reviewsUri: safeHttpsUrl(data.googleMapsLinks?.reviewsUri),
    placeUri: safeHttpsUrl(data.googleMapsLinks?.placeUri),
    rating:
      typeof data.rating === 'number' && data.rating >= 0 && data.rating <= 5
        ? data.rating
        : undefined,
    userRatingCount:
      typeof data.userRatingCount === 'number' && data.userRatingCount >= 0
        ? data.userRatingCount
        : undefined,
  };
}

/**
 * Resolve a ficha pública via Places API (New): usa o placeId persistido
 * na config quando houver; senão, Text Search pela empresa+endereço
 * canônicos, valida nome/endereço e busca os detalhes (links + nota).
 * Retorna null em qualquer falha — quem chama usa o fallback de Maps.
 */
async function fetchGooglePlace(
  apiKey: string,
): Promise<GooglePlaceInfo | null> {
  const configuredPlaceId = GOOGLE_BUSINESS_PROFILE.placeId as string | null;
  if (configuredPlaceId) {
    return fetchPlaceDetails(apiKey, configuredPlaceId);
  }

  const searchResponse = await fetch(
    'https://places.googleapis.com/v1/places:searchText',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask':
          'places.id,places.displayName,places.formattedAddress,places.googleMapsLinks',
      },
      body: JSON.stringify({
        textQuery:
          'J&S Empregos Rod. João Afonso de Souza Castellano, 411, Vila Lucia, Poá - SP, 08557-700',
        languageCode: 'pt-BR',
      }),
    },
  );
  if (!searchResponse.ok) return null;
  const searchData = (await searchResponse.json()) as {
    places?: GooglePlaceCandidate[];
  };
  const candidate = selectJSHQPlace(searchData.places ?? []);
  if (!candidate?.id) return null;
  return fetchPlaceDetails(apiKey, candidate.id);
}

/**
 * Google Reputation — seção pública de avaliações.
 *
 * A ficha J&S EMPREGOS identificada na config (CID, não Place ID) abre
 * de imediato nos três botões, sem API. A Places API (New) do projeto
 * Google Cloud da aplicação eleva os links para o formulário direto
 * (`writeAReviewUri`) e traz nota/contagem reais, somente para a ficha
 * J&S EMPREGOS conferida no endereço da sede de Poá — a marca anterior
 * em outro identificador Google é rejeitada. Sem chave ou com erro da
 * API, permanecem os links da ficha específica e nenhuma nota é exibida.
 */
export default function GoogleReputation({
  googleProfileUrl,
  reviewUrl,
  reviewsUrl,
  mapsUrl,
  mode = 'LINK_ONLY',
  verified,
  showReviewActions = false,
  title = 'Reputação no Google',
  description,
}: GoogleReputationProps) {
  const isVerified = verified ?? GOOGLE_BUSINESS_PROFILE.verified;
  const configuredPlaceId = GOOGLE_BUSINESS_PROFILE.placeId;
  const configuredProfileUrl = safeHttpsUrl(GOOGLE_BUSINESS_PROFILE.profileUrl);
  const safeProfileUrl = isVerified
    ? safeHttpsUrl(googleProfileUrl)
    : undefined;
  const explicitReviewUrl = isVerified
    ? safeHttpsUrl(reviewUrl ?? GOOGLE_BUSINESS_PROFILE.writeAReviewUri)
    : undefined;
  const explicitReviewsUrl = isVerified
    ? safeHttpsUrl(reviewsUrl ?? GOOGLE_BUSINESS_PROFILE.reviewsUri)
    : undefined;
  const safeMapsUrl =
    safeHttpsUrl(mapsUrl) ??
    configuredProfileUrl ??
    GOOGLE_BUSINESS_PROFILE.profileUrl;

  const [fetchedPlace, setFetchedPlace] = useState<GooglePlaceInfo | null>(
    null,
  );
  const [isFetchingPlace, setIsFetchingPlace] = useState(false);

  useEffect(() => {
    if (!showReviewActions || explicitReviewUrl || explicitReviewsUrl) return;
    const apiKey = APP_ENV.googleMapsApiKey;
    if (!apiKey) return;

    let cancelled = false;
    setIsFetchingPlace(true);
    fetchGooglePlace(apiKey)
      .then((place) => {
        if (!cancelled) setFetchedPlace(place);
      })
      .catch(() => {
        if (!cancelled) setFetchedPlace(null);
      })
      .finally(() => {
        if (!cancelled) setIsFetchingPlace(false);
      });

    return () => {
      cancelled = true;
    };
  }, [showReviewActions, explicitReviewUrl, explicitReviewsUrl]);

  // Use a Places API Place ID only when one is available; otherwise keep
  // the owner-confirmed CID profile URL as the immediate fallback.
  const placeMapsUrl =
    isVerified && configuredPlaceId
      ? buildGooglePlaceMapsUrl(configuredPlaceId)
      : isVerified
        ? configuredProfileUrl
        : undefined;
  const reviewHref =
    explicitReviewUrl ?? fetchedPlace?.writeAReviewUri ?? placeMapsUrl;
  const reviewsHref =
    explicitReviewsUrl ??
    fetchedPlace?.reviewsUri ??
    fetchedPlace?.placeUri ??
    placeMapsUrl;
  const usesPlaceFallback =
    !explicitReviewUrl && !fetchedPlace?.writeAReviewUri && !!placeMapsUrl;
  const hasApiRating =
    fetchedPlace?.rating !== undefined ||
    fetchedPlace?.userRatingCount !== undefined;

  const primaryActionClass =
    'bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center gap-2 rounded-xl px-6 py-3 font-medium transition-colors';
  const secondaryActionClass =
    'border-border text-foreground hover:bg-muted inline-flex items-center gap-2 rounded-xl border px-6 py-3 font-medium transition-colors';
  const disabledClass = 'opacity-60 cursor-not-allowed';

  return (
    <section className="py-12">
      <div className="mx-auto max-w-4xl px-4">
        <div className="card-base rounded-3xl p-8 text-center">
          <div className="bg-primary/10 text-primary mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full">
            <Star className="h-7 w-7" />
          </div>
          <h2 className="text-foreground mb-3 text-2xl font-bold">{title}</h2>
          <p className="text-muted-foreground mb-6">
            {description ??
              `Conheça nossas avaliações no Google e compartilhe sua experiência com a ${COMPANY.name}.`}
          </p>

          {showReviewActions && hasApiRating && (
            <p className="text-foreground mb-6 inline-flex items-center gap-2 text-sm font-medium">
              <Star className="text-primary h-4 w-4" aria-hidden="true" />
              {fetchedPlace?.rating !== undefined && (
                <span>
                  Nota{' '}
                  {fetchedPlace.rating.toLocaleString('pt-BR', {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  })}{' '}
                  de 5
                </span>
              )}
              {fetchedPlace?.rating !== undefined &&
                fetchedPlace?.userRatingCount !== undefined && (
                  <span aria-hidden="true">·</span>
                )}
              {fetchedPlace?.userRatingCount !== undefined && (
                <span>
                  {fetchedPlace.userRatingCount.toLocaleString('pt-BR')}{' '}
                  {fetchedPlace.userRatingCount === 1
                    ? 'avaliação'
                    : 'avaliações'}{' '}
                  no Google
                </span>
              )}
            </p>
          )}

          <div className="flex flex-wrap justify-center gap-4">
            {showReviewActions &&
              (reviewHref ? (
                <a
                  href={reviewHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={primaryActionClass}
                >
                  <Star className="h-4 w-4" />
                  Avalie-nos no Google
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  title="Disponível quando o perfil público no Google for carregado"
                  className={`${primaryActionClass} ${disabledClass}`}
                >
                  <Star className="h-4 w-4" />
                  Avalie-nos no Google
                </button>
              ))}

            {showReviewActions &&
              (reviewsHref ? (
                <a
                  href={reviewsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={secondaryActionClass}
                >
                  <ExternalLink className="h-4 w-4" />
                  Ver avaliações no Google
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  title="Disponível quando o perfil público no Google for carregado"
                  className={`${secondaryActionClass} ${disabledClass}`}
                >
                  <ExternalLink className="h-4 w-4" />
                  Ver avaliações no Google
                </button>
              ))}

            <a
              href={safeMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="border-border text-foreground hover:bg-muted inline-flex items-center gap-2 rounded-xl border px-6 py-3 font-medium transition-colors"
            >
              <MapPin className="h-4 w-4" />
              Ver no Google Maps
            </a>

            {safeProfileUrl && (
              <a
                href={safeProfileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="border-border text-foreground hover:bg-muted inline-flex items-center gap-2 rounded-xl border px-6 py-3 font-medium transition-colors"
              >
                <ExternalLink className="h-4 w-4" />
                Perfil no Google
              </a>
            )}
          </div>

          {showReviewActions && !reviewHref && !reviewsHref ? (
            <p className="text-muted-foreground mt-4 text-xs">
              {isFetchingPlace
                ? 'Carregando avaliações do Google…'
                : 'As avaliações são carregadas do perfil público da J&S Empregos no Google. Nenhuma nota é exibida sem fonte oficial.'}
            </p>
          ) : showReviewActions && usesPlaceFallback ? (
            <p className="text-muted-foreground mt-4 text-xs">
              Os botões abrem a ficha pública da empresa no Google Maps. Nela,
              selecione “Avaliar” para escrever ou “Avaliações” para ler.
              Nenhuma nota é exibida sem fonte oficial.
            </p>
          ) : (
            <p className="text-muted-foreground mt-4 text-xs">
              {mode === 'LINK_ONLY'
                ? 'Links oficiais do perfil da empresa. Avaliações autênticas.'
                : 'Integração completa com Google Places API.'}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
