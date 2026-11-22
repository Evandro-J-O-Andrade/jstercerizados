/** Modelo para adaptação ao card existente na worktree. NÃO duplicar a família de componentes. */
import { Link } from 'react-router-dom';

export type EditorialArticle = {
  slug: string;
  title: string;
  summary: string;
  category: string;
  cardImage: string | null;
  imageAlt?: string;
  publishedAt: string | null;
  isPublished: boolean;
};

export function EditorialArticleCard({ article }: { article: EditorialArticle }) {
  // Rascunhos nunca são links públicos, para evitar soft-404 e indexação indevida.
  if (!article.isPublished) return null;
  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-sm transition-shadow hover:shadow-md">
      <Link to={`/blog/${article.slug}`} className="flex h-full flex-col focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
        {article.cardImage ? (
          <img src={article.cardImage} alt={article.imageAlt || ''} loading="lazy" decoding="async" className="aspect-video w-full object-cover" />
        ) : (
          <div className="flex aspect-video items-center justify-center bg-muted text-muted-foreground">Sem imagem</div>
        )}
        <div className="flex flex-1 flex-col gap-3 p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">{article.category}</p>
          <h3 className="text-lg font-semibold leading-snug [overflow-wrap:anywhere]">{article.title}</h3>
          <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">{article.summary}</p>
          <span className="mt-auto pt-1 text-sm font-semibold text-primary">Ler artigo →</span>
        </div>
      </Link>
    </article>
  );
}
