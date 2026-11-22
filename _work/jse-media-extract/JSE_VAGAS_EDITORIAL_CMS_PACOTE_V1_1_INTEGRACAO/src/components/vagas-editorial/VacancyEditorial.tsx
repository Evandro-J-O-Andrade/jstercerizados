import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BriefcaseBusiness, Building2, MapPin, Share2 } from 'lucide-react';
import { resolveVacancyMedia, VACANCY_PORTAL_HERO } from './mediaRegistry';
import type { PublicVacancy } from './types';
import './vacancy-editorial.css';

const formatLocation = (s?: string | null) => s?.trim() || 'Local a confirmar';

export function VacancyPortal({ jobs, loading, error, onRetry, sidebar }: {
 jobs: PublicVacancy[]; loading?: boolean; error?: string | null; onRetry?: () => void; sidebar?: ReactNode;
}) {
 const valid = jobs.filter(j => j.published && (!j.expiresAt || new Date(j.expiresAt).getTime() > Date.now()));
 return <main className="jse-vacancies">
   <div className="jse-vacancies__layout">
    <div className="jse-vacancies__main">
     <header className="jse-vacancies__hero">
      <img src={VACANCY_PORTAL_HERO} alt="" aria-hidden="true" className="jse-vacancies__hero-img" />
      <div className="jse-vacancies__hero-copy"><span className="jse-vacancies__eyebrow">J&S Empregos • Carreira</span>
       <h1>Vagas e oportunidades profissionais</h1><p>Encontre oportunidades publicadas e conheça cada função antes de se candidatar.</p>
       <a href="#vagas-publicadas" className="jse-vacancies__btn">Explorar vagas <ArrowRight size={17} /></a>
      </div>
     </header>
     <section id="vagas-publicadas" className="jse-vacancies__section" aria-labelledby="vagas-title">
      <div className="jse-vacancies__section-heading"><h2 id="vagas-title">Vagas publicadas</h2><span>{valid.length} oportunidade(s)</span></div>
      {loading ? <p role="status">Carregando oportunidades…</p> : error ? <div role="alert"><p>Não foi possível consultar as vagas: {error}</p>{onRetry && <button onClick={onRetry}>Tentar novamente</button>}</div> : !valid.length ? <p>Nenhuma vaga publicada disponível no momento.</p> :
       <div className="jse-vacancies__grid">{valid.map(job => <VacancyCard key={job.id} job={job} />)}</div>}
     </section>
    </div>
    <aside className="jse-vacancies__aside" aria-label="Informações e oportunidades relacionadas">
      <section className="jse-vacancies__aside-box"><h2>Para empresas</h2><p>Precisa contratar? Solicite profissionais e conheça nossas soluções.</p><Link to="/empresas/divulgar-vaga">Divulgar uma vaga <ArrowRight size={15}/></Link></section>
      <section className="jse-vacancies__aside-box"><h2>Prepare sua carreira</h2><Link to="/blog">Dicas e artigos</Link><Link to="/cursos">Cursos e qualificação</Link><Link to="/servicos">Serviços J&S</Link></section>
      <section className="jse-vacancies__aside-box"><h2>Compartilhe</h2><p>Compartilhe oportunidades pelos canais do seu navegador.</p><ShareCurrentPage /></section>
      {sidebar}
    </aside>
   </div>
 </main>;
}

export function VacancyCard({ job }: { job: PublicVacancy }) {
 const media = resolveVacancyMedia(job.slug, job.media);
 return <article className="jse-vacancies__card">
  <Link to={`/vagas/${encodeURIComponent(job.slug)}`} className="jse-vacancies__card-media" aria-label={`Conhecer vaga de ${job.title}`}>
   {media.cardImageUrl ? <img src={media.cardImageUrl} alt={media.altText || `Imagem ilustrativa da função ${job.title}`} loading="lazy" style={{objectPosition: media.objectPosition ?? 'center'}} /> : <div className="jse-vacancies__image-empty"><BriefcaseBusiness aria-hidden="true" size={42}/></div>}
  </Link>
  <div className="jse-vacancies__card-content"><span className="jse-vacancies__eyebrow">Oportunidade profissional</span><h3><Link to={`/vagas/${encodeURIComponent(job.slug)}`}>{job.title}</Link></h3>
  {job.location && <p className="jse-vacancies__meta"><MapPin size={14} aria-hidden="true" />{job.location}</p>}
  {job.summary && <p className="jse-vacancies__excerpt">{job.summary}</p>}
  {job.companyName && <p className="jse-vacancies__meta"><Building2 size={14} aria-hidden="true" />{job.companyName}</p>}
  <Link to={`/vagas/${encodeURIComponent(job.slug)}`} className="jse-vacancies__more">Ver detalhes <ArrowRight size={16}/></Link></div>
 </article>;
}

export function VacancyDetailEditorial({ job, applicationSlot, related }: {job: PublicVacancy; applicationSlot?: ReactNode; related?: PublicVacancy[]}) {
 const media = resolveVacancyMedia(job.slug, job.media);
 return <main className="jse-vacancies jse-vacancies--detail">
  <Link className="jse-vacancies__back" to="/vagas">← Voltar às vagas</Link>
  <div className="jse-vacancies__layout"><div className="jse-vacancies__main">
   <header className="jse-vacancies__detail-hero">
     {media.heroImageUrl && <img src={media.heroImageUrl} alt={media.altText || `Imagem ilustrativa da função ${job.title}`} style={{objectPosition:media.objectPosition ?? 'center'}} />}
     <div className="jse-vacancies__detail-copy"><span className="jse-vacancies__eyebrow">Oportunidade J&S Empregos</span><h1>{job.title}</h1><p>{formatLocation(job.location)}{job.contractType ? ` • ${job.contractType}` : ''}</p></div>
   </header>
   <section className="jse-vacancies__body"><h2>Sobre a oportunidade</h2><p>{job.description || job.summary || 'Descrição em atualização pela equipe responsável.'}</p>
    {job.salaryLabel && <p><strong>Remuneração:</strong> {job.salaryLabel}</p>}
    {!!job.benefits?.length && <><h2>Benefícios informados</h2><ul>{job.benefits.map((b,i)=><li key={`${b}-${i}`}>{b}</li>)}</ul></>}
   </section>
   <section id="candidatar" className="jse-vacancies__body"><h2>Candidatar-se</h2>{applicationSlot || <p>O envio de candidatura deve ser realizado pelo fluxo oficial de recrutamento, após confirmação de disponibilidade.</p>}</section>
   {!!related?.length && <section className="jse-vacancies__section"><h2>Outras oportunidades</h2><div className="jse-vacancies__grid">{related.filter(x=>x.published && x.slug!==job.slug).slice(0,3).map(x=><VacancyCard key={x.id} job={x}/>)}</div></section>}
  </div><aside className="jse-vacancies__aside"><section className="jse-vacancies__aside-box"><h2>Informações da vaga</h2><p><MapPin size={15} aria-hidden="true" /> {formatLocation(job.location)}</p>{job.companyName && <p><Building2 size={15} aria-hidden="true" /> {job.companyName}</p>}<a href="#candidatar">Quero me candidatar <ArrowRight size={15}/></a></section><section className="jse-vacancies__aside-box"><h2>Conteúdos úteis</h2><Link to="/blog">Preparação para entrevistas</Link><Link to="/cursos">Qualificação profissional</Link><ShareCurrentPage /></section></aside></div>
 </main>;
}

function ShareCurrentPage(){
 const share=async()=>{const url=window.location.href; if(navigator.share){try{await navigator.share({title:document.title,url});}catch{return;}}else if(navigator.clipboard){await navigator.clipboard.writeText(url).catch(()=>{});}};
 return <button type="button" className="jse-vacancies__share" onClick={share}><Share2 size={15} aria-hidden="true"/> Compartilhar página</button>;
}
