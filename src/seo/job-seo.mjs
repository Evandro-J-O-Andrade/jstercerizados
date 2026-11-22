/** Metadados compartilhados entre prerender e cliente, sem preencher dados ausentes. */
export function buildJobMeta({ title, city, state, brand }) {
  const clean = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();
  const name = clean(title);
  const location = [clean(city), clean(state)].filter(Boolean).join(', ');
  const place = location ? ` em ${location}` : '';
  const pageTitle = `${name}${place} | ${clean(brand)}`;
  const text = `Confira a vaga de ${name}${place}. Consulte os requisitos e as atividades e candidate-se pelo portal ${clean(brand)}.`;
  return {
    title: pageTitle,
    description: text.length > 160 ? `${text.slice(0, 159).replace(/\s+\S*$/, '')}…` : text,
  };
}
