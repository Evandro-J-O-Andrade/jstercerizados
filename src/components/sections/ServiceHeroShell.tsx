import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronDown, Zap } from 'lucide-react';
import { SafeImage } from '@/components/ui/SafeImage';

interface ServiceHeroShellProps {
  ariaLabel: string;
  heroImage: string;
  heroImageAlt: string;
  heroObjectPosition?: string;
  coverImage: string;
  coverImageAlt: string;
  coverObjectPosition?: string;
  backHref: string;
  backLabel: string;
  highlightTitle?: string;
  highlightDescription?: string;
  children: ReactNode;
}

/** Shared premium hero frame used by canonical and regional service pages. */
export function ServiceHeroShell({
  ariaLabel,
  heroImage,
  heroImageAlt,
  heroObjectPosition,
  coverImage,
  coverImageAlt,
  coverObjectPosition,
  backHref,
  backLabel,
  highlightTitle = 'Excelência Operacional',
  highlightDescription = 'SLA + KPIs + Compliance',
  children,
}: ServiceHeroShellProps) {
  return (
    <section
      role="region"
      aria-label={ariaLabel}
      className="jse-public-hero jse-public-hero--viewport relative flex min-h-[100dvh] items-center overflow-hidden pt-16 lg:pt-20"
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_50%,hsla(215,35%,25%,0.3),transparent_70%)]" />

      <motion.div
        initial={{ opacity: 0, scale: 1.1 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.2, ease: [0.25, 0.4, 0.25, 1] }}
        className="absolute inset-0"
      >
        <SafeImage
          src={heroImage}
          alt={heroImageAlt}
          className="h-full w-full object-cover"
          loading="eager"
          decoding="async"
          style={{ objectPosition: heroObjectPosition }}
        />
        <img
          src="/images/hero/hero-overlay.svg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-65"
          aria-hidden="true"
        />
      </motion.div>

      <div className="from-background/95 via-background/70 absolute inset-0 bg-gradient-to-r to-transparent" />
      <div className="from-background via-background/30 to-background/10 absolute inset-0 bg-gradient-to-t" />

      <img
        src="/images/backgrounds/hero-grid.svg"
        alt=""
        className="absolute inset-0 h-full w-full opacity-80"
        aria-hidden="true"
      />

      <img
        src="/images/brand/watermark-logo.svg"
        alt=""
        className="absolute right-0 bottom-0 h-[400px] w-[400px] opacity-[0.03] blur-[1px]"
        aria-hidden="true"
      />

      <motion.div
        className="bg-primary/10 animate-pulse-glow absolute top-1/4 left-1/4 hidden h-2 w-2 rounded-full md:block"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5, duration: 0.8 }}
      />
      <motion.div
        className="bg-primary/10 animate-pulse-glow absolute top-1/3 right-1/4 hidden h-3 w-3 rounded-full md:block"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8, duration: 0.8 }}
      />
      <motion.div
        className="bg-primary/15 animate-float-slow absolute right-1/3 bottom-1/3 hidden h-5 w-5 rounded-full opacity-70 md:block"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1, duration: 0.8 }}
      />

      <div className="relative z-10 mx-auto flex min-h-[calc(100dvh-5rem)] w-full max-w-[1920px] flex-col px-4 py-24 sm:px-6 lg:px-8 xl:max-w-[2200px] xl:px-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
        >
          <Link
            to={backHref}
            className="text-primary hover:text-primary/80 mb-6 inline-flex items-center gap-2 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            {backLabel}
          </Link>
        </motion.div>

        <div className="grid flex-1 grid-cols-1 items-stretch gap-12 lg:grid-cols-2">
          <div className="min-w-0">{children}</div>

          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="relative hidden h-full items-center lg:flex lg:-translate-y-14 xl:-translate-y-16"
          >
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
              className="flex h-full w-full"
            >
              <div className="bg-card/30 border-border relative h-full w-full overflow-hidden rounded-3xl border backdrop-blur-sm">
                <SafeImage
                  src={coverImage}
                  alt={coverImageAlt}
                  className="h-full w-full object-cover opacity-80"
                  loading="lazy"
                  decoding="async"
                  width={600}
                  height={450}
                  style={{
                    objectFit: 'cover',
                    objectPosition: coverObjectPosition,
                  }}
                />
                <div className="from-background/80 absolute inset-0 bg-gradient-to-t via-transparent to-transparent" />
              </div>
            </motion.div>

            <motion.div
              className="bg-card/40 shadow-glass animate-float-fast border-border/20 absolute -bottom-6 -left-6 rounded-2xl border p-5 backdrop-blur"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8, duration: 0.6 }}
            >
              <div className="flex items-center gap-3">
                <div className="bg-primary shadow-glow flex h-11 w-11 items-center justify-center rounded-full">
                  <Zap className="text-primary-foreground h-5 w-5" />
                </div>
                <div>
                  <p className="text-foreground text-sm font-semibold">
                    {highlightTitle}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {highlightDescription}
                  </p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>

      <motion.div
        className="absolute bottom-8 left-1/2 flex -translate-x-1/2 flex-col items-center"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.2, duration: 0.8 }}
      >
        <span className="text-muted-foreground mb-2 text-xs font-medium">
          Role para descer
        </span>
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <ChevronDown className="text-muted-foreground h-5 w-5 rotate-90" />
        </motion.div>
      </motion.div>
    </section>
  );
}
