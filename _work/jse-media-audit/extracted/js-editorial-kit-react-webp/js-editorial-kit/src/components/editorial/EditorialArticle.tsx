import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CalendarDays, Clock3, ExternalLink, GraduationCap, Newspaper, BriefcaseBusiness } from 'lucide-react';
import type { EditorialEntry } from './EditorialPortal';
import { EditorialShare } from './EditorialShare';
import '../../styles/editorial-portal.css';

export type EditorialBlock =
  | { id: string; type: 'heading'; text: string }
  | { id: string; type: 'paragraph'; text: string }
  | { id: string; type: 'list'; items: string[] }
  | { id: string; type: 'quote'; text: string; attribution?: string }
  | { id: string; type: 'image'; src: string; alt: string; caption?: string }
  | { id: string; type: 'link'; href: string; label: string; description?: string };

export type EditorialArticleData = EditorialEntry & {
  author?: string;
  blocks: EditorialBlock[];
  updatedAt?: string;
};

interface Props {
  article: EditorialArticleData;
  related?: EditorialEntry[];
  instagramProfileUrl?: string;
}

function dateText(date: string) {
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toLocaleDateString('pt-BR');
}

/** Os artigos devem vir de um CMS ou catálogo PUBLICADO; nunca de fixtures privadas. */
export function EditorialArticle({ article, related = [], instagramProfileUrl }: Props) {
  const headings = article.blocks.filter((b): b is Extract<EditorialBlock, {type:'heading'}> => b.type === 'heading');
  return (
    <main className="js-editorial js-ed-article-page">
      <div className="js-ed-container">
        <article>
          <header className="js-ed-article-hero">
            {article.imageUrl && <img src={article.imageUrl} alt={article.imageAlt ?? ''} className="js-ed-article-hero__image" />}
            <div className="js-ed-article-hero__copy">
              <Link to="/blog" className="js-ed-eyebrow">Blog J&S / {article.category}</Link>
              <h1>{article.title}</h1><p>{article.excerpt}</p>
              <div className="js-ed-article-meta">
                {article.publishedAt && dateText(article.publishedAt) && <span><CalendarDays size={15}/> {dateText(article.publishedAt)}</span>}
                {article.readTime && <span><Clock3 size={15}/> {article.readTime}</span>}
                {article.author && <span>{article.author}</span>}
              </div>
              <div className="js-ed-tags">{(article.tags || []).map(t => <span key={t}>#{t.replace(/^#/,'')}</span>)}</div>
            </div>
          </header>
          <div className="js-ed-article-grid">
            <div className="js-ed-article-content">
              {article.blocks.map(block => {
                switch (block.type) {
                  case 'heading': return <h2 id={block.id} key={block.id}>{block.text}</h2>;
                  case 'paragraph': return <p key={block.id}>{block.text}</p>;
                  case 'list': return <ul key={block.id}>{block.items.map((x, i) => <li key={`${block.id}-${i}`}>{x}</li>)}</ul>;
                  case 'quote': return <blockquote key={block.id}><p>“{block.text}”</p>{block.attribution && <cite>{block.attribution}</cite>}</blockquote>;
                  case 'image': return <figure key={block.id}><img src={block.src} alt={block.alt} loading="lazy" />{block.caption && <figcaption>{block.caption}</figcaption>}</figure>;
                  case 'link': return <div className="js-ed-inline-cta" key={block.id}><div><strong>{block.label}</strong>{block.description && <p>{block.description}</p>}</div>{block.href.startsWith('/') ? <Link to={block.href}>Explorar <ArrowRight size={17}/></Link> : <a href={block.href} target="_blank" rel="noopener noreferrer">Saiba mais <ExternalLink size={17}/></a>}</div>;
                }
              })}
              <div className="js-ed-article-crosslinks" aria-label="Descubra outros conteúdos">
                <Link to="/vagas"><BriefcaseBusiness size={20}/> Ver vagas <ArrowRight size={16}/></Link>
                <Link to="/cursos"><GraduationCap size={20}/> Ver cursos <ArrowRight size={16}/></Link>
                <Link to="/empresas"><BookOpen size={20}/> Para empresas <ArrowRight size={16}/></Link>
              </div>
              <EditorialShare title={article.title} instagramProfileUrl={instagramProfileUrl}/>
            </div>
            <aside className="js-ed-sidebar" aria-label="Navegação do artigo">
              {headings.length > 0 && <nav className="js-ed-side-panel" aria-label="Sumário do artigo"><h2><BookOpen size={18}/> Neste artigo</h2><div className="js-ed-side-panel__body">{headings.map(h => <a key={h.id} href={`#${h.id}`}>{h.text} <ArrowRight size={14}/></a>)}</div></nav>}
              <div className="js-ed-side-panel"><h2><Newspaper size={18}/> Continue navegando</h2><div className="js-ed-side-panel__body"><Link to="/noticias">Jornal J&S <ArrowRight size={15}/></Link><Link to="/cursos">Cursos disponíveis <ArrowRight size={15}/></Link><Link to="/vagas">Vagas abertas <ArrowRight size={15}/></Link><Link to="/empresas/conteudos">Conteúdos para empresas <ArrowRight size={15}/></Link></div></div>
            </aside>
          </div>
        </article>
        {related.length > 0 && <section className="js-ed-related" aria-labelledby="js-ed-related-title"><div className="js-ed-section-heading"><h2 id="js-ed-related-title">Conteúdos relacionados</h2></div><div className="js-ed-publication-grid">{related.map(item => <article className="js-ed-article-card" key={item.id ?? item.slug}><Link to={item.href}>{item.imageUrl && <img src={item.imageUrl} alt={item.imageAlt ?? ''} loading="lazy"/>}<div className="js-ed-article-card__content"><small>{item.category}</small><h3>{item.title}</h3><p>{item.excerpt}</p><span className="js-ed-inline-link">Ler conteúdo <ArrowRight size={15}/></span></div></Link></article>)}</div></section>}
      </div>
    </main>
  );
}
