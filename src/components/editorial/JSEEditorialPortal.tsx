import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  GraduationCap,
  Mail,
  Megaphone,
  Newspaper,
  Scale,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Wrench,
  Linkedin,
  Instagram,
  Facebook,
  Youtube,
  CircleHelp,
  MessageCircle,
  type LucideIcon,
} from 'lucide-react';
import { ResponsiveMedia } from '@/components/media/ResponsiveMedia';
import { cn } from '@/utils';
import './jse-editorial-portal.css';
import './jse-editorial-cards.css';

/**
 * Composição editorial pública J&S.
 * Não inclui Navbar, Footer, dados mockados, nem chamadas diretas ao Supabase.
 * Recebe apenas registros publicáveis, já filtrados pelo domínio/CMS.
 */
export interface JSEMedia {
  src: string;
  alt: string;
  /** Banner com texto gravado na própria imagem: mostrar inteiro, sem object-cover. */
  containsText?: boolean;
  objectPosition?: string;
}

export interface JSEBanner {
  title: string;
  description?: string;
  eyebrow?: string;
  media?: JSEMedia;
  action?: { label: string; href: string };
}

export type JSETopicIcon =
  | 'career'
  | 'interview'
  | 'first-job'
  | 'selection'
  | 'linkedin'
  | 'courses'
  | 'rh'
  | 'companies'
  | 'trends'
  | 'facilities'
  | 'jobs'
  | 'law'
  | 'general';

export interface JSETopic {
  id: string;
  title: string;
  description?: string;
  icon?: JSETopicIcon;
  /** Chave de categoria para filtrar os artigos sem inventar nova rota. */
  category?: string;
  /** Link real, se esta categoria possuir uma rota própria aprovada. */
  href?: string;
  media?: JSEMedia;
}

export interface JSEArticle {
  id: string;
  title: string;
  slug: string;
  excerpt?: string;
  category: string;
  media?: JSEMedia;
  publishedAt?: string;
  readingMinutes?: number;
  views?: number;
  href?: string;
}

export interface JSECourse {
  id: string;
  title: string;
  slug: string;
  description?: string;
  category?: string;
  media?: JSEMedia;
  href?: string;
}

export type JSESocialType =
  'linkedin' | 'instagram' | 'facebook' | 'youtube' | 'whatsapp';
export interface JSESocial {
  type: JSESocialType;
  label: string;
  href: string;
}

export interface JSEEditorialPortalProps {
  hero: JSEBanner;
  journal?: JSEBanner;
  topics: JSETopic[];
  articles: JSEArticle[];
  courses: JSECourse[];
  socials?: JSESocial[];
  /** Callback real da API. Se ausente, NÃO mostra formulário de inscrição falsa. */
  onNewsletterSubscribe?: (email: string) => Promise<void>;
  /** Opcional: reaproveita o estado de carregamento real do CMS. */
  loading?: boolean;
  /** URLs dos hubs relacionados — sempre rotas existentes. */
  blogHref?: string;
  coursesHref?: string;
  journalHref?: string;
  /** Categoria inicial (ex.: vinda de ?categoria= na URL). */
  initialCategory?: string;
}

const topicIcons: Record<JSETopicIcon, LucideIcon> = {
  career: ClipboardList,
  interview: Users,
  'first-job': GraduationCap,
  selection: ShieldCheck,
  linkedin: Linkedin,
  courses: GraduationCap,
  rh: Users,
  companies: Building2,
  trends: TrendingUp,
  facilities: Wrench,
  jobs: BriefcaseBusiness,
  law: Scale,
  general: BookOpen,
};

const socialIcons: Record<JSESocialType, LucideIcon> = {
  linkedin: Linkedin,
  instagram: Instagram,
  facebook: Facebook,
  youtube: Youtube,
  whatsapp: MessageCircle,
};

function Media({
  media,
  className = '',
  ratio = 'card',
}: {
  media?: JSEMedia;
  className?: string;
  ratio?: 'hero' | 'banner' | 'card' | 'square' | 'portrait';
}) {
  if (!media?.src) {
    return (
      <div
        className={`jse-ecard__media jse-ecard__media--empty ${className}`}
        aria-hidden="true"
      >
        <BookOpen size={28} />
      </div>
    );
  }
  return (
    <ResponsiveMedia
      src={media.src}
      alt={media.alt}
      ratio={ratio === 'card' ? 'banner' : ratio}
      fit="contain"
      widths={[]}
      focalX={media.objectPosition?.split(' ')[0]}
      focalY={media.objectPosition?.split(' ')[1]}
      containsText={media.containsText}
      className={className}
      wrapperClass="jse-ecard__media"
    />
  );
}

function SectionHeading({
  icon: Icon,
  title,
  link,
}: {
  icon: LucideIcon;
  title: string;
  link?: { href: string; label: string };
}) {
  return (
    <div className="jse-ep__section-heading">
      <h2>
        <Icon aria-hidden="true" />
        {title}
      </h2>
      <span className="jse-ep__heading-rule" aria-hidden="true" />
      {link && (
        <Link to={link.href}>
          {link.label}
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

function Banner({
  banner,
  variant,
  headingLevel = 2,
}: {
  banner: JSEBanner;
  variant: 'hero' | 'journal';
  headingLevel?: 1 | 2;
}) {
  const Heading = headingLevel === 1 ? 'h1' : 'h2';
  const ratio = variant === 'hero' ? 'hero' : 'banner';
  return (
    <section
      className={`jse-ep__banner jse-ep__banner--${variant} ${variant === 'hero' ? 'jse-public-hero' : ''} ${banner.media?.containsText ? 'jse-ep__banner--lettered' : ''}`}
    >
      {banner.media && (
        <ResponsiveMedia
          src={banner.media.src}
          alt={banner.media.alt}
          ratio={ratio as 'hero' | 'banner'}
          widths={[]}
          focalX={banner.media.objectPosition?.split(' ')[0]}
          focalY={banner.media.objectPosition?.split(' ')[1]}
          containsText={banner.media.containsText}
          className="jse-ep__banner-media"
          priority={variant === 'hero'}
        />
      )}
      <div className="jse-ep__banner-overlay" aria-hidden="true" />
      <div className="jse-ep__banner-content">
        {banner.eyebrow && (
          <span className="jse-ep__eyebrow">{banner.eyebrow}</span>
        )}
        <Heading>{banner.title}</Heading>
        {banner.description && <p>{banner.description}</p>}
        {banner.action && (
          <Link
            className="jse-ep__button jse-ep__button--gold"
            to={banner.action.href}
          >
            {banner.action.label}
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
        )}
      </div>
    </section>
  );
}

function TopicCard({
  topic,
  selected,
  onSelect,
}: {
  topic: JSETopic;
  selected: boolean;
  onSelect: (category: string) => void;
}) {
  const Icon = topicIcons[topic.icon || 'general'];
  const content: ReactNode = (
    <>
      <div className="jse-ecard__topic-heading">
        <Icon aria-hidden="true" />
        <strong>{topic.title}</strong>
      </div>
      <Media
        media={topic.media}
        className="jse-ecard__topic-media"
        ratio="card"
      />
      {topic.description && (
        <span className="jse-ecard__topic-description">
          {topic.description}
        </span>
      )}
    </>
  );
  if (topic.href) {
    return (
      <Link className="jse-ecard jse-ecard--topic" to={topic.href}>
        {content}
      </Link>
    );
  }
  if (topic.category) {
    return (
      <button
        type="button"
        className="jse-ecard jse-ecard--topic"
        onClick={() => onSelect(topic.category!)}
        aria-pressed={selected}
      >
        {content}
      </button>
    );
  }
  return (
    <div className="jse-ecard jse-ecard--topic jse-ecard--static">
      {content}
    </div>
  );
}

function CourseMiniCard({ course }: { course: JSECourse }) {
  const href = course.href || `/cursos/${encodeURIComponent(course.slug)}`;
  return (
    <Link to={href} className="jse-ecard jse-ecard--course">
      <Media
        media={course.media}
        className="jse-ecard__course-media"
        ratio="card"
      />
      <div className="jse-ecard__course-copy">
        {course.category && <span>{course.category}</span>}
        <h3>{course.title}</h3>
        {course.description && <p>{course.description}</p>}
      </div>
      <ArrowRight
        className="jse-ecard__course-arrow"
        size={18}
        aria-hidden="true"
      />
    </Link>
  );
}

function ArticleCard({
  article,
  compact = false,
}: {
  article: JSEArticle;
  compact?: boolean;
}) {
  const href = article.href || `/blog/${encodeURIComponent(article.slug)}`;
  return (
    <Link
      to={href}
      className={cn(
        'jse-ecard jse-ecard--article',
        compact && 'jse-ecard--article-compact',
      )}
    >
      <Media
        media={article.media}
        className="jse-ecard__article-media"
        ratio={compact ? 'card' : 'banner'}
      />
      <div className="jse-ecard__article-copy">
        <span className="jse-ecard__article-category">{article.category}</span>
        <h3>{article.title}</h3>
        {!compact && article.excerpt && <p>{article.excerpt}</p>}
        <span className="jse-ecard__article-meta">
          {article.publishedAt && (
            <>
              <CalendarDays size={13} aria-hidden="true" />
              {new Date(article.publishedAt).toLocaleDateString('pt-BR')}
            </>
          )}
          {article.readingMinutes != null && (
            <span>{article.readingMinutes} min de leitura</span>
          )}
        </span>
      </div>
      <ArrowRight
        className="jse-ecard__article-arrow"
        size={16}
        aria-hidden="true"
      />
    </Link>
  );
}

function Newsletter({
  onSubmit,
}: {
  onSubmit: (email: string) => Promise<void>;
}) {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>(
    'idle',
  );
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === 'sending' || !email.trim()) return;
    setState('sending');
    try {
      await onSubmit(email.trim());
      setState('sent');
      setEmail('');
    } catch {
      setState('error');
    }
  }
  return (
    <section className="jse-ep__newsletter" aria-label="Receber novidades">
      <Mail size={34} aria-hidden="true" />
      <div>
        <h2>Receba nossos conteúdos</h2>
        <p>Novidades de carreira, vagas e mercado de trabalho.</p>
      </div>
      <form onSubmit={handleSubmit}>
        <label className="jse-ep__sr-only" htmlFor="jse-ep-newsletter-email">
          Seu e-mail
        </label>
        <input
          id="jse-ep-newsletter-email"
          type="email"
          placeholder="Seu melhor e-mail"
          autoComplete="email"
          required
          maxLength={254}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (state !== 'sending') setState('idle');
          }}
        />
        <button type="submit" disabled={state === 'sending'}>
          {state === 'sending' ? 'Enviando…' : 'Inscrever-se'}
        </button>
      </form>
      <p className="jse-ep__newsletter-status" role="status" aria-live="polite">
        {state === 'sent'
          ? 'Inscrição confirmada pelo serviço.'
          : state === 'error'
            ? 'Não foi possível concluir. Tente novamente.'
            : ''}
      </p>
    </section>
  );
}

export default function JSEEditorialPortal({
  hero,
  journal,
  topics,
  articles,
  courses,
  socials = [],
  onNewsletterSubscribe,
  loading = false,
  blogHref = '/blog',
  coursesHref = '/cursos',
  journalHref = '/noticias',
  initialCategory = 'all',
}: JSEEditorialPortalProps) {
  const [category, setCategory] = useState<string>(initialCategory);
  const [page, setPage] = useState(1);
  useEffect(() => {
    setCategory(initialCategory);
    setPage(1);
  }, [initialCategory]);
  const selectCategory = (next: string) => {
    setCategory(next);
    setPage(1);
  };
  const categories = useMemo(
    () => [
      ...new Set(
        [
          ...topics.map((t) => t.category),
          ...articles.map((a) => a.category),
        ].filter((x): x is string => Boolean(x)),
      ),
    ],
    [topics, articles],
  );
  const filteredArticles = useMemo(
    () =>
      category === 'all'
        ? articles
        : articles.filter((a) => a.category === category),
    [articles, category],
  );
  const pageCount = Math.max(1, Math.ceil(filteredArticles.length / 4));
  const currentPage = Math.min(page, pageCount);
  const visibleArticles = filteredArticles.slice(
    (currentPage - 1) * 4,
    currentPage * 4,
  );
  const popularArticles = useMemo(
    () =>
      articles
        .filter((a) => typeof a.views === 'number' && a.views > 0)
        .slice()
        .sort((a, b) => (b.views || 0) - (a.views || 0))
        .slice(0, 3),
    [articles],
  );

  return (
    <main className="jse-ep" id="conteudo-principal">
      <div className="jse-ep__container">
        <div className="jse-ep__hero-grid">
          <div data-testid="editorial-hero">
            <Banner banner={hero} variant="hero" headingLevel={1} />
          </div>
          {journal && (
            <div data-testid="editorial-journal">
              <Banner banner={journal} variant="journal" />
            </div>
          )}
        </div>

        <div className="jse-ep__content-grid">
          <div className="jse-ep__main-column">
            <SectionHeading icon={BookOpen} title="Explore nossos conteúdos" />
            <div
              className="jse-ecard-grid jse-ecard-grid--topics"
              aria-label="Temas profissionais"
              data-testid="editorial-topics"
            >
              {topics.map((topic) => (
                <TopicCard
                  key={topic.id}
                  topic={topic}
                  selected={Boolean(
                    topic.category && category === topic.category,
                  )}
                  onSelect={selectCategory}
                />
              ))}
              {!topics.length && (
                <p className="jse-ep__empty">Categorias em preparação.</p>
              )}
            </div>

            <section
              aria-labelledby="jse-courses-heading"
              className="jse-ep__section"
            >
              <div id="jse-courses-heading">
                <SectionHeading
                  icon={GraduationCap}
                  title="Cursos em destaque"
                  link={{ href: coursesHref, label: 'Ver todos os cursos' }}
                />
              </div>
              <div className="jse-ecard-grid jse-ecard-grid--courses">
                {courses.length ? (
                  courses
                    .slice(0, 6)
                    .map((course) => (
                      <CourseMiniCard key={course.id} course={course} />
                    ))
                ) : (
                  <p className="jse-ep__empty">
                    Nenhum curso publicado no momento. Consulte o catálogo para
                    novidades.
                  </p>
                )}
              </div>
            </section>

            <div className="jse-ep__cta-grid">
              {onNewsletterSubscribe ? (
                <Newsletter onSubmit={onNewsletterSubscribe} />
              ) : (
                <section className="jse-ep__cta">
                  <Mail size={32} aria-hidden="true" />
                  <div>
                    <h2>Converse com a J&S</h2>
                    <p>Dúvidas sobre carreiras, serviços ou qualificações?</p>
                  </div>
                  <Link
                    className="jse-ep__button jse-ep__button--gold"
                    to="/contato"
                  >
                    Entrar em contato
                    <ArrowRight size={15} />
                  </Link>
                </section>
              )}
              <section className="jse-ep__cta">
                <Newspaper size={32} aria-hidden="true" />
                <div>
                  <h2>Jornal J&S Empregos</h2>
                  <p>Notícias e análises do mundo do trabalho.</p>
                </div>
                <Link
                  className="jse-ep__button jse-ep__button--gold"
                  to={journalHref}
                >
                  Acessar jornal
                  <ArrowRight size={15} />
                </Link>
              </section>
            </div>

            <section className="jse-ep__section" aria-label="Últimos artigos">
              <SectionHeading
                icon={Newspaper}
                title="Últimas do Blog"
                link={{ href: blogHref, label: 'Ver todas as matérias' }}
              />
              {loading ? (
                <p className="jse-ep__empty" role="status">
                  Carregando conteúdos…
                </p>
              ) : visibleArticles.length ? (
                <>
                  <div className="jse-ecard-grid jse-ecard-grid--articles">
                    <ArticleCard article={visibleArticles[0]} />
                    <div className="jse-ecard-grid jse-ecard-grid--article-stack">
                      {visibleArticles.slice(1).map((a) => (
                        <ArticleCard key={a.id} article={a} compact />
                      ))}
                    </div>
                  </div>
                  {pageCount > 1 && (
                    <nav
                      aria-label="Paginação dos artigos"
                      className="jse-ep__pagination"
                    >
                      <button
                        type="button"
                        disabled={currentPage === 1}
                        onClick={() => setPage(currentPage - 1)}
                      >
                        Anterior
                      </button>
                      <span>
                        Página {currentPage} de {pageCount}
                      </span>
                      <button
                        type="button"
                        disabled={currentPage === pageCount}
                        onClick={() => setPage(currentPage + 1)}
                      >
                        Próxima
                      </button>
                    </nav>
                  )}
                </>
              ) : (
                <p className="jse-ep__empty">
                  Não há artigos publicados nesta categoria.
                </p>
              )}
            </section>
          </div>

          <aside
            className="jse-ep__sidebar"
            aria-label="Navegação editorial complementar"
          >
            <section className="jse-ep__sidebar-card">
              <h2>
                <ClipboardList size={18} aria-hidden="true" /> Categorias
              </h2>
              <button
                className={category === 'all' ? 'is-active' : ''}
                aria-pressed={category === 'all'}
                onClick={() => selectCategory('all')}
                type="button"
              >
                Todos os conteúdos
                <ChevronRight size={15} />
              </button>
              {categories.map((value) => (
                <button
                  key={value}
                  className={category === value ? 'is-active' : ''}
                  aria-pressed={category === value}
                  onClick={() => selectCategory(value)}
                  type="button"
                >
                  {value}
                  <ChevronRight size={15} />
                </button>
              ))}
            </section>
            {popularArticles.length > 0 && (
              <section className="jse-ep__sidebar-card jse-ep__popular">
                <h2>
                  <Sparkles size={18} aria-hidden="true" /> Mais lidos
                </h2>
                {popularArticles.map((a, i) => (
                  <Link
                    key={a.id}
                    to={a.href || `/blog/${encodeURIComponent(a.slug)}`}
                  >
                    <span>{i + 1}</span>
                    {a.title}
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                ))}
              </section>
            )}
            {courses.length > 0 && (
              <section className="jse-ep__sidebar-card jse-ep__sidebar-courses">
                <h2>
                  <GraduationCap size={18} aria-hidden="true" /> Cursos em
                  destaque
                </h2>
                {courses.slice(0, 3).map((c) => (
                  <Link
                    key={c.id}
                    to={c.href || `/cursos/${encodeURIComponent(c.slug)}`}
                    className="jse-ecard jse-ecard--sidebar-course"
                  >
                    <Media media={c.media} ratio="square" />
                    <span>{c.title}</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                ))}
              </section>
            )}
            {socials.length > 0 && (
              <section className="jse-ep__sidebar-card jse-ep__social">
                <h2>
                  <Megaphone size={18} aria-hidden="true" /> Siga a J&S Empregos
                </h2>
                <p>Acompanhe nossas novidades e oportunidades.</p>
                <div>
                  {socials.map((s) => {
                    const Icon = socialIcons[s.type] || CircleHelp;
                    return (
                      <a
                        key={`${s.type}-${s.href}`}
                        href={s.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={s.label}
                        title={s.label}
                      >
                        <Icon size={19} aria-hidden="true" />
                      </a>
                    );
                  })}
                </div>
              </section>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}
