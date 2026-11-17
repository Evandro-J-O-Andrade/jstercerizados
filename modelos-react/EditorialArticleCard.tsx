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

export function EditorialArticleCard({
  article,
}: {
  article: EditorialArticle;
}) {
  // Rascunhos nunca são links públicos, para evitar soft-404 e indexação indevida.
  if (!article.isPublished) return null;
  return (
    <article className="group border-border bg-card text-card-foreground flex min-w-0 flex-col overflow-hidden rounded-2xl border shadow-sm transition-shadow hover:shadow-md">
      <Link
        to={`/blog/${article.slug}`}
        className="focus-visible:outline-primary flex h-full flex-col focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {article.cardImage ? (
          <img
            src={article.cardImage}
            alt={article.imageAlt || ''}
            loading="lazy"
            decoding="async"
            className="aspect-video w-full object-cover"
          />
        ) : (
          <div className="bg-muted text-muted-foreground flex aspect-video items-center justify-center">
            Sem imagem
          </div>
        )}
        <div className="flex flex-1 flex-col gap-3 p-5">
          <p className="text-primary text-xs font-semibold tracking-wide uppercase">
            {article.category}
          </p>
          <h3 className="text-lg leading-snug font-semibold [overflow-wrap:anywhere]">
            {article.title}
          </h3>
          <p className="text-muted-foreground line-clamp-3 text-sm leading-relaxed">
            {article.summary}
          </p>
          <span className="text-primary mt-auto pt-1 text-sm font-semibold">
            Ler artigo →
          </span>
        </div>
      </Link>
    </article>
  );
}
