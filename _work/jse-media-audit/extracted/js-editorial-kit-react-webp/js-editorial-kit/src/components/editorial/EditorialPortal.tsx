import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, BookOpen, BriefcaseBusiness, GraduationCap, Instagram,
  Newspaper, Search, Users, Building2, Layers3, Mail,
} from 'lucide-react';
import { editorialAssets, topicImages } from './editorial-assets';
import { EditorialShare } from './EditorialShare';
import '../../styles/editorial-portal.css';

export type EditorialKind = 'blog' | 'jornal' | 'cursos' | 'empresas';
export type EditorialEntry = {
  id?: string;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  href: string;
  /** URL de asset já autorizado, de preferência via Bunker ou public/ */
  imageUrl?: string;
  imageAlt?: string;
  tags?: string[];
  publishedAt?: string;
  readTime?: string;
};
export type FeaturedItem = {
  id: string;
  title: string;
  href: string;
  imageUrl?: string;
  imageAlt?: string;
  description?: string;
};

interface EditorialPortalProps {
  kind: EditorialKind;
  /** Somente registros realmente publicados e autorizados. */
  entries: EditorialEntry[];
  featuredCourses?: FeaturedItem[];
  instagramProfileUrl?: string;
  newsletterHref?: string;
  title?: string;
  introduction?: string;
}

const config: Record<EditorialKind, { label: string; headline: string; intro: string }> = {
  blog: {
    label: 'BLOG J&S EMPREGOS', headline: 'Carreira, vagas, cursos e conteúdo profissional',
    intro: 'Orientações e conteúdos úteis para quem procura oportunidades e para quem contrata.',
  },
  jornal: {
    label: 'JORNAL J&S EMPREGOS', headline: 'Notícias, análises e mercado de trabalho',
    intro: 'Informação editorial com fontes verificadas e oportunidades relevantes.',
  },
  cursos: {
    label: 'CURSOS PROFISSIONAIS', headline: 'Qualificação para novas oportunidades',
    intro: 'Conheça cursos realmente disponíveis, trilhas e conteúdos de desenvolvimento.',
  },
  empresas: {
    label: 'CONTEÚDOS PARA EMPRESAS', headline: 'Gestão, recrutamento e soluções empresariais',
    intro: 'Materiais de RH, contratação, terceirização e estratégias para negócios.',
  },
};
const topics = [
  { title: 'Currículo Profissional', icon: BookOpen, key: 'currículo profissional', terms: ['currículo', 'carreira'] },
  { title: 'Entrevista de Emprego', icon: Users, key: 'entrevista de emprego', terms: ['entrevista'] },
  { title: 'Primeiro Emprego', icon: GraduationCap, key: 'primeiro emprego', terms: ['primeiro emprego', 'carreira'] },
  { title: 'Processo Seletivo', icon: Layers3, key: 'processo seletivo', terms: ['seleção', 'recrutamento', 'processo seletivo'] },
  { title: 'LinkedIn e Oportunidades', icon: BriefcaseBusiness, key: 'linkedin e oportunidades', terms: ['linkedin'] },
  { title: 'Cursos e Qualificação', icon: GraduationCap, key: 'cursos e qualificação', terms: ['cursos', 'qualificação'] },
  { title: 'RH e Gestão de Pessoas', icon: Users, key: 'rh e gestão de pessoas', terms: ['rh', 'gestão'] },
  { title: 'Empresas e Negócios', icon: Building2, key: 'empresas e negócios', terms: ['empresas', 'negócios'] },
  { title: 'Tendências do Mercado', icon: ArrowRight, key: 'tendências do mercado', terms: ['tendências', 'mercado'] },
  { title: 'Facilities e Terceirização', icon: Layers3, key: 'facilities e terceirização', terms: ['facilities', 'terceirização'] },
  { title: 'Vagas e Oportunidades', icon: BriefcaseBusiness, key: 'vagas e oportunidades', terms: ['vagas', 'oportunidades'] },
  { title: 'Legislação e Direitos Trabalhistas', icon: BookOpen, key: 'legislação e direitos trabalhistas', terms: ['legislação', 'direitos', 'trabalhista'] },
];

function normalize(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/** Cabeçalho global, Navbar e Footer são responsabilidade do PublicLayout existente. */
export function EditorialPortal({
  kind, entries, featuredCourses = [], instagramProfileUrl,
  newsletterHref, title, introduction,
}: EditorialPortalProps) {
  const [topic, setTopic] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const c = config[kind];
  const categories = useMemo(() => Array.from(new Set(entries.map((x) => x.category).filter(Boolean))), [entries]);
  const [category, setCategory] = useState<string | null>(null);
  const list = useMemo(() => entries.filter((x) => {
    const hay = normalize(`${x.title} ${x.excerpt} ${x.category} ${(x.tags || []).join(' ')}`);
    const matchesText = hay.includes(normalize(query.trim()));
    const matchesCat = !category || x.category === category;
    const selectedTopic = topics.find((t) => t.key === topic);
    const matchesTopic = !selectedTopic || selectedTopic.terms.some((term) => hay.includes(normalize(term)));
    return matchesText && matchesCat && matchesTopic;
  }), [entries, query, category, topic]);

  return (
    <main className="js-editorial js-ed-portal">
      <div className="js-ed-container">
        <div className="js-ed-top-grid">
          <section className="js-ed-hero" aria-labelledby="js-ed-headline">
            <img className="js-ed-hero__photo" src={editorialAssets.hero} alt="Profissionais de diferentes áreas em ambiente corporativo" />
            <div className="js-ed-hero__content">
              <span className="js-ed-eyebrow">{c.label}</span>
              <h1 id="js-ed-headline">{title ?? c.headline}</h1>
              <p>{introduction ?? c.intro}</p>
              <div className="js-ed-actions">
                <a className="js-ed-action js-ed-action--primary" href="#artigos"><BookOpen size={17} /> Explorar conteúdos</a>
                <Link className="js-ed-action" to="/cursos"><GraduationCap size={17} /> Ver cursos</Link>
                <Link className="js-ed-action" to="/vagas"><BriefcaseBusiness size={17} /> Buscar vagas</Link>
              </div>
            </div>
          </section>
          <aside className="js-ed-journal-promo" aria-label="Jornal J&S">
            <Newspaper size={36} aria-hidden="true" />
            <div><h2>Jornal J&S Empregos</h2><p>Notícias e análises do mercado de trabalho.</p></div>
            <Link to="/noticias" className="js-ed-button-gold">Acessar o Jornal <ArrowRight size={16}/></Link>
          </aside>
        </div>

        <div className="js-ed-body">
          <div className="js-ed-main-col">
            <section aria-labelledby="js-ed-topics-title">
              <div className="js-ed-section-heading"><h2 id="js-ed-topics-title">Explore os assuntos</h2><span>Selecione um tema para encontrar conteúdos publicados</span></div>
              <div className="js-ed-topic-grid">
                {topics.map((t) => {
                  const Icon = t.icon;
                  return (
                    <button type="button" className={`js-ed-topic-card ${topic === t.key ? 'is-active' : ''}`}
                      key={t.key} onClick={() => {setTopic(topic === t.key ? null : t.key); setCategory(null); document.getElementById('artigos')?.scrollIntoView({ behavior: 'smooth' }); }}
                      aria-pressed={topic === t.key} aria-label={`Filtrar conteúdos por ${t.title}`}>
                      <div className="js-ed-topic-card__title"><Icon size={21} aria-hidden="true"/><span>{t.title}</span></div>
                      <img src={topicImages[t.key]} alt="" loading="lazy" />
                    </button>
                  );
                })}
              </div>
            </section>

            <section id="artigos" aria-labelledby="js-ed-list-title" className="js-ed-list-section">
              <div className="js-ed-section-heading"><h2 id="js-ed-list-title">{kind === 'cursos' ? 'Cursos publicados' : kind === 'jornal' ? 'Notícias publicadas' : 'Conteúdos publicados'}</h2><span>{entries.length} {entries.length === 1 ? 'publicação' : 'publicações'} disponíveis</span></div>
              <label className="js-ed-search"><Search size={17} aria-hidden="true"/><span className="js-ed-sr">Buscar conteúdos</span><input type="search" placeholder="Buscar por assunto ou palavra-chave..." value={query} onChange={e => setQuery(e.target.value)} /></label>
              {(topic || category || query) && <div className="js-ed-active-filters"><span>Filtros ativos</span><button type="button" onClick={() => {setTopic(null); setCategory(null); setQuery('');}}>Limpar filtros</button></div>}
              <div className="js-ed-publication-grid" aria-live="polite">
                {list.map((x) => (
                  <article className="js-ed-article-card" key={x.id ?? x.slug}>
                    {x.imageUrl ? <Link to={x.href} className="js-ed-article-card__image"><img src={x.imageUrl} alt={x.imageAlt ?? ''} loading="lazy" /></Link> : <div className="js-ed-article-card__image js-ed-article-card__fallback" aria-hidden="true"><BookOpen size={38}/></div>}
                    <div className="js-ed-article-card__content">
                      <div className="js-ed-article-card__meta"><span>{x.category}</span>{x.readTime && <span>{x.readTime}</span>}</div>
                      <h3><Link to={x.href}>{x.title}</Link></h3><p>{x.excerpt}</p>
                      <div className="js-ed-tags">{(x.tags ?? []).slice(0, 4).map(t => <span key={t}>#{t.replace(/^#/, '')}</span>)}</div>
                      <Link to={x.href} className="js-ed-inline-link">Ler conteúdo <ArrowRight size={16}/></Link>
                    </div>
                  </article>
                ))}
              </div>
              {list.length === 0 && <div className="js-ed-empty" role="status"><BookOpen size={28}/><h3>Nenhum conteúdo publicado para este filtro</h3><p>Tente outro tema ou consulte as demais páginas da J&S.</p></div>}
            </section>

            <section className="js-ed-related" aria-labelledby="js-ed-courses-title">
              <div className="js-ed-section-heading"><h2 id="js-ed-courses-title"><GraduationCap size={23} aria-hidden="true"/> Cursos em destaque</h2><Link to="/cursos">Ver todos os cursos <ArrowRight size={16}/></Link></div>
              {featuredCourses.length > 0 ? <div className="js-ed-course-grid">{featuredCourses.map(course => <article className="js-ed-course" key={course.id}>
                {course.imageUrl && <img src={course.imageUrl} alt={course.imageAlt ?? ''} loading="lazy" />}
                <div><h3><Link to={course.href}>{course.title}</Link></h3>{course.description && <p>{course.description}</p>}</div>
              </article>)}</div> : <p className="js-ed-muted">Os cursos disponíveis podem ser consultados no catálogo. Não exibimos cursos fictícios.</p>}
            </section>
            <div className="js-ed-bottom-ctas">
              {newsletterHref && <Link to={newsletterHref}><Mail size={26}/><span><strong>Receba nossos conteúdos</strong><small>Inscreva-se para receber publicações</small></span><ArrowRight size={20}/></Link>}
              <Link to="/noticias"><Newspaper size={26}/><span><strong>Jornal J&S Empregos</strong><small>Leia notícias e análises verificadas</small></span><ArrowRight size={20}/></Link>
              <Link to="/vagas"><BriefcaseBusiness size={26}/><span><strong>Oportunidades de emprego</strong><small>Encontre vagas publicadas</small></span><ArrowRight size={20}/></Link>
            </div>
          </div>

          <aside className="js-ed-sidebar" aria-label="Navegação editorial complementar">
            <div className="js-ed-side-panel"><h2><Layers3 size={18}/> Categorias</h2><div className="js-ed-side-panel__body">
              <button type="button" aria-pressed={!category && !topic} onClick={() => {setCategory(null);setTopic(null);}}>Todos os conteúdos <ArrowRight size={15}/></button>
              {categories.map(name => <button key={name} type="button" aria-pressed={category === name} onClick={() => {setCategory(category === name ? null : name);setTopic(null);document.getElementById('artigos')?.scrollIntoView({behavior:'smooth'});}}>{name}<ArrowRight size={15}/></button>)}
            </div></div>
            <div className="js-ed-side-panel"><h2><BookOpen size={18}/> Navegue pela J&S</h2><div className="js-ed-side-panel__body">
              <Link to="/blog">Blog e guias <ArrowRight size={15}/></Link><Link to="/cursos">Cursos <ArrowRight size={15}/></Link><Link to="/vagas">Vagas <ArrowRight size={15}/></Link><Link to="/empresas">Empresas <ArrowRight size={15}/></Link><Link to="/servicos">Serviços <ArrowRight size={15}/></Link>
            </div></div>
            <div className="js-ed-side-panel"><h2><Instagram size={18}/> Siga a J&S</h2><div className="js-ed-side-panel__body"><p>Conteúdos, carreira e novidades nas redes sociais.</p>
              {instagramProfileUrl && <a href={instagramProfileUrl} target="_blank" rel="noopener noreferrer" className="js-ed-instagram"><Instagram size={18}/> Instagram oficial</a>}
              <EditorialShare title={title ?? c.headline} instagramProfileUrl={instagramProfileUrl}/>
            </div></div>
          </aside>
        </div>
      </div>
    </main>
  );
}
