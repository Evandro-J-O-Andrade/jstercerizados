import { type ImgHTMLAttributes, type Ref, forwardRef } from 'react';
import { cn } from '@/utils';

/**
 * Proporções canônicas da J&S
 * - hero: 21:9 (panorâmico institucional)
 * - banner: 16:9 (editorial horizontal)
 * - card: 4:3 (blog, jornal, cursos)
 * - square: 1:1 (categorias, logos, miniaturas)
 * - portrait: 4:5 (capas verticais, redes sociais)
 */
export type MediaRatio =
  'hero' | 'banner' | 'card' | 'square' | 'portrait' | 'auto';

const RATIO_MAP: Record<Exclude<MediaRatio, 'auto'>, string> = {
  hero: '21 / 9',
  banner: '16 / 9',
  card: '4 / 3',
  square: '1 / 1',
  portrait: '4 / 5',
};

export interface ResponsiveMediaProps extends Omit<
  ImgHTMLAttributes<HTMLImageElement>,
  'srcSet' | 'sizes'
> {
  /** Fonte da imagem (obrigatória) */
  src: string;
  /** Texto alternativo (obrigatório para acessibilidade) */
  alt: string;
  /** Proporção do container */
  ratio?: MediaRatio;
  /** Proporção customizada (ex: '3/2') — tem prioridade sobre ratio */
  customRatio?: string;
  /** Ponto focal horizontal: 'left' | 'center' | 'right' | percentual (ex: '35%') */
  focalX?: string;
  /** Ponto focal vertical: 'top' | 'center' | 'bottom' | percentual (ex: '35%') */
  focalY?: string;
  /** Modo de enquadramento */
  fit?: 'cover' | 'contain' | 'fill' | 'none' | 'scale-down';
  /** Imagem contém texto incorporado — usa contain e não corta */
  containsText?: boolean;
  /** Legenda visível abaixo da imagem */
  caption?: string;
  /** Audiodescrição para leitores de tela (aria-describedby) */
  audioDescription?: string;
  /** Prioridade de carregamento para LCP */
  priority?: boolean;
  /** Larguras disponíveis para srcset (padrão: 400, 800, 1200, 1600, 2000) */
  widths?: number[];
  /** Tamanhos responsivos para sizes attribute */
  sizes?: string;
  /** Classe customizada para o wrapper */
  wrapperClass?: string;
  /** Classe customizada para a imagem */
  imageClass?: string;
  /** Callback de erro */
  onError?: (event: React.SyntheticEvent<HTMLImageElement>) => void;
  /** Callback de carregamento */
  onLoad?: (event: React.SyntheticEvent<HTMLImageElement>) => void;
  /** Referência para o elemento img */
  ref?: Ref<HTMLImageElement>;
}

/**
 * Gera object-position a partir dos pontos focais
 */
function buildObjectPosition(focalX?: string, focalY?: string): string {
  const x = focalX ?? 'center';
  const y = focalY ?? 'center';
  return `${x} ${y}`;
}

/**
 * Gera srcset a partir de larguras base
 * Assume que o servidor/CDN suporta redimensionamento via query params
 * Ex: /imagem.webp?w=800
 */
function buildSrcSet(src: string, widths: number[]): string {
  // Se já é URL absoluta ou data URI, não tenta gerar srcset
  if (/^https?:\/\//.test(src) || src.startsWith('data:')) {
    return '';
  }
  return widths.map((w) => `${src}?w=${w} ${w}w`).join(', ');
}

/**
 * Gera sizes padrão baseados na proporção
 */
function buildSizes(ratio: MediaRatio, customSizes?: string): string {
  if (customSizes) return customSizes;

  switch (ratio) {
    case 'hero':
      return '(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 1600px';
    case 'banner':
      return '(max-width: 768px) 100vw, (max-width: 1280px) 90vw, 1280px';
    case 'card':
      return '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1440px) 33vw, 400px';
    case 'square':
      return '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1440px) 25vw, 200px';
    case 'portrait':
      return '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 300px';
    default:
      return '100vw';
  }
}

export const ResponsiveMedia = forwardRef<
  HTMLImageElement,
  ResponsiveMediaProps
>(
  (
    {
      src,
      alt,
      ratio = 'card',
      customRatio,
      focalX,
      focalY,
      fit = 'cover',
      containsText = false,
      caption,
      audioDescription,
      priority = false,
      widths = [400, 800, 1200, 1600, 2000],
      sizes,
      wrapperClass,
      imageClass,
      onError,
      onLoad,
      ...imgProps
    },
    forwardedRef,
  ) => {
    const effectiveFit = containsText ? 'contain' : fit;
    const effectiveRatio =
      customRatio ?? (ratio !== 'auto' ? RATIO_MAP[ratio] : 'auto') ?? ratio;
    const objectPosition = buildObjectPosition(focalX, focalY);
    const srcSet = buildSrcSet(src, widths);
    const sizesAttr = buildSizes(ratio, sizes);
    const loading = priority ? 'eager' : 'lazy';
    const decoding = priority ? 'sync' : 'async';
    const fetchPriority = priority ? 'high' : 'auto';
    const describedById = audioDescription
      ? `media-desc-${Math.random().toString(36).slice(2)}`
      : undefined;

    return (
      <div
        className={cn(
          'jse-media',
          `jse-media--${ratio}`,
          containsText && 'jse-media--contains-text',
          wrapperClass,
        )}
        style={
          effectiveRatio !== 'auto'
            ? { aspectRatio: effectiveRatio }
            : undefined
        }
      >
        <img
          ref={forwardedRef}
          src={src}
          srcSet={srcSet || undefined}
          sizes={srcSet ? sizesAttr : undefined}
          alt={alt}
          loading={loading}
          decoding={decoding}
          fetchPriority={fetchPriority}
          className={cn(
            'jse-media__image',
            effectiveFit === 'contain' && 'jse-media__image--contain',
            effectiveFit === 'cover' && 'jse-media__image--cover',
            imageClass,
          )}
          style={{
            objectFit: effectiveFit,
            objectPosition,
            width: '100%',
            height: '100%',
          }}
          onError={onError}
          onLoad={onLoad}
          aria-describedby={describedById}
          {...imgProps}
        />
        {audioDescription && (
          <p
            id={describedById}
            className="jse-media__audio-description sr-only"
          >
            {audioDescription}
          </p>
        )}
        {caption && (
          <figcaption className="jse-media__caption">{caption}</figcaption>
        )}
      </div>
    );
  },
);

ResponsiveMedia.displayName = 'ResponsiveMedia';

/**
 * Hook para gerar srcset/sizes dinamicamente baseado no container
 * Útil para imagens que precisam de controle fino
 */
export function useResponsiveMedia(src: string, widths?: number[]) {
  const srcSet = buildSrcSet(src, widths ?? [400, 800, 1200, 1600, 2000]);
  return { srcSet };
}

/**
 * Utilitário para extrair ponto focal de metadados CMS
 * Retorna { focalX, focalY } normalizados
 */
export function parseFocalPoint(metadata?: {
  focal_point_x?: number | string;
  focal_point_y?: number | string;
}): { focalX?: string; focalY?: string } {
  if (!metadata) return {};
  const x = metadata.focal_point_x;
  const y = metadata.focal_point_y;
  if (x == null || y == null) return {};
  // Se já é string com %, usa direto; se é número 0-1, converte
  const normalize = (v: number | string, axis: 'x' | 'y') => {
    if (typeof v === 'string' && v.includes('%')) return v;
    const num = typeof v === 'string' ? parseFloat(v) : v;
    if (Number.isNaN(num)) return axis === 'x' ? 'center' : 'center';
    const clamped = Math.max(0, Math.min(1, num));
    return `${Math.round(clamped * 100)}%`;
  };
  return {
    focalX: normalize(x, 'x'),
    focalY: normalize(y, 'y'),
  };
}
