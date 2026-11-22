/** Modelo público sem conteúdo factual inventado. Mantém PublicLayout existente em App.tsx. */
import { Link } from 'react-router-dom';

type HubCard = { title: string; description: string; href: string; image: string | null };
type Props = { heading: string; lead: string; cards: HubCard[] };
export function EmpresasConteudosComposition({heading,lead,cards}:Props) {
 return (
   <main className="min-h-screen bg-background text-foreground">
     <section className="border-b border-border bg-[var(--js-brand-creme)] py-14 text-[var(--js-brand-ink)] dark:bg-[var(--js-brand-espresso)] dark:text-[var(--js-brand-creme)]">
       <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
         <p className="text-sm font-semibold uppercase tracking-wide">J&S Empregos • Para Empresas</p>
         <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight">{heading}</h1>
         <p className="mt-4 max-w-2xl text-base leading-relaxed opacity-90">{lead}</p>
         <div className="mt-6 flex flex-wrap gap-3">
           <Link to="/empresas/divulgar-vaga" className="rounded-lg bg-[var(--js-brand-cobre-escuro)] px-5 py-3 font-semibold text-white">Solicitar profissionais</Link>
           <Link to="/servicos" className="rounded-lg border border-current px-5 py-3 font-semibold">Nossos serviços</Link>
         </div>
       </div>
     </section>
     <section aria-labelledby="conteudos-empresas" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
       <h2 id="conteudos-empresas" className="mb-6 text-2xl font-semibold">Conteúdos para gestores e RH</h2>
       {cards.length === 0 ? <p className="text-muted-foreground">Novos materiais em preparação.</p> : (
         <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
           {cards.map(card=><article key={card.href} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card">
             {card.image?<img src={card.image} alt="" loading="lazy" className="aspect-video w-full object-cover"/>:null}
             <div className="flex flex-1 flex-col gap-3 p-5"><h3 className="text-lg font-semibold">{card.title}</h3><p className="text-sm text-muted-foreground">{card.description}</p><Link className="mt-auto font-semibold text-primary" to={card.href}>Saiba mais →</Link></div>
           </article>)}
         </div>
       )}
     </section>
   </main>
 );
}
