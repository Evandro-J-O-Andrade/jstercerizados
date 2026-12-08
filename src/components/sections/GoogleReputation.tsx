import { ExternalLink, Star, MapPin } from 'lucide-react';
import { COMPANY } from '@/config';

export interface GoogleReputationProps {
  /** URL oficial do perfil Google Business */
  googleProfileUrl?: string;
  /** URL para deixar avaliação */
  reviewUrl?: string;
  /** URL do Google Maps */
  mapsUrl?: string;
  /** Modo: LINK_ONLY (sem API) ou FULL (com Places API) */
  mode?: 'LINK_ONLY' | 'FULL';
}

/**
 * Google Reputation — LINK_ONLY mode.
 *
 * Integração inicial sem API paga.
 * Exibe links oficiais para perfil, avaliações e Google Maps.
 * Não inventa avaliações, notas ou depoimentos.
 */
export default function GoogleReputation({
  googleProfileUrl,
  reviewUrl,
  mapsUrl,
  mode = 'LINK_ONLY',
}: GoogleReputationProps) {
  const safeHttpsUrl = (value?: string): string | undefined => {
    if (!value) return undefined;

    try {
      const url = new URL(value);
      return url.protocol === 'https:' ? url.toString() : undefined;
    } catch {
      return undefined;
    }
  };

  const safeProfileUrl = safeHttpsUrl(googleProfileUrl);
  const safeReviewUrl = safeHttpsUrl(reviewUrl);
  const safeMapsUrl =
    safeHttpsUrl(mapsUrl) ??
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(COMPANY.name)}`;

  return (
    <section className="py-12">
      <div className="mx-auto max-w-4xl px-4">
        <div className="card-base rounded-3xl p-8 text-center">
          <div className="bg-primary/10 text-primary mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full">
            <Star className="h-7 w-7" />
          </div>
          <h2 className="text-foreground mb-3 text-2xl font-bold">
            Reputação no Google
          </h2>
          <p className="text-muted-foreground mb-6">
            Conheça nossas avaliações no Google e compartilhe sua experiência
            com a {COMPANY.name}.
          </p>

          <div className="flex flex-wrap justify-center gap-4">
            {safeReviewUrl && (
              <a
                href={safeReviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center gap-2 rounded-xl px-6 py-3 font-medium transition-colors"
              >
                <Star className="h-4 w-4" />
                Avalie-nos no Google
              </a>
            )}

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

          <p className="text-muted-foreground mt-4 text-xs">
            {mode === 'LINK_ONLY'
              ? 'Links oficiais do perfil da empresa. Avaliações autênticas.'
              : 'Integração completa com Google Places API.'}
          </p>
        </div>
      </div>
    </section>
  );
}
