import { cn } from '@/utils';
import { resolveMediaVariant } from '@/config/mediaCatalog';

/**
 * Imagem de card com comportamento definido pela natureza da mídia.
 *
 * POR QUE EXISTE: antes, todo card aplicava `object-cover` em uma caixa de
 * altura fixa. Em banner com texto impresso isso corta letras nas bordas; em
 * fotografia, o recorte controlado é desejável. Este componente escolhe o
 * enquadramento a partir do catálogo (`src/config/mediaCatalog.ts`), não do nome
 * do arquivo, e pode ser sobrescrito por página quando o layout exigir.
 *
 * CONTRATO:
 * - `photo`      -> `aspect-video` + `object-cover` (card com proporção estável).
 * - `lettered`   -> `h-auto w-full object-contain` (altura segue a proporção
 *                   original; nenhuma palavra é cortada).
 * - `logo`       -> `object-contain` com `p-4` (respiro, sem tocar na marca).
 *
 * `width`/`height` não são fixados aqui porque a proporção real vem do arquivo;
 * o container reserva espaço via `aspect-ratio` quando a variante é `photo`,
 * evitando layout shift.
 */
export interface CardImageProps {
  src: string;
  alt: string;
  /** Força a variante quando o catálogo não cobre a imagem. */
  variant?: 'photo' | 'lettered' | 'logo';
  /** Classe extra do container (ex.: `rounded-xl`). */
  className?: string;
  /** Proporção para fotos; ignorada em artes com texto. */
  ratio?: 'video' | 'square' | 'wide' | 'editorial';
  /** Prioridade de carregamento (primeira tela). */
  priority?: boolean;
  sizes?: string;
}

export function CardImage({
  src,
  alt,
  variant,
  className,
  ratio = 'video',
  priority = false,
  sizes,
}: CardImageProps) {
  const variante = variant ?? resolveMediaVariant(src);
  const comTexto = variante === 'lettered' || variante === 'logo';

  const proporcao =
    ratio === 'square'
      ? 'aspect-square'
      : ratio === 'wide'
        ? 'aspect-[16/7]'
        : ratio === 'editorial'
          ? 'aspect-[4/3]'
          : 'aspect-video';

  return (
    <div className={cn('bg-card overflow-hidden', className)}>
      {/* Artes com texto nunca entram em caixa de recorte: a altura acompanha a
          proporção original, então "banner-editorial.webp" aparece inteiro. */}
      <img
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        sizes={sizes}
        className={cn(
          'block w-full',
          comTexto ? 'h-auto object-contain' : cn(proporcao, 'object-cover'),
          variante === 'logo' && 'p-4',
        )}
      />
    </div>
  );
}
