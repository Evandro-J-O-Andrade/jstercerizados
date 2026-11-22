# J&S Empregos — Kit React + WebP para portal editorial

## O QUE É

Este ZIP NÃO é um mockup da página: contém componentes React (TSX), CSS responsivo light/dark e 14 fotografias WebP **sem títulos impressos**. Foi produzido como **kit de integração** para a worktree local da J&S em `C:\NewWaveProjetos\jrtercerisados`, preservando o trabalho atual do Kilo.

**Importante:** não há alterações feitas diretamente no repositório Windows, no Git ou no Supabase por este ZIP. O código é uma base nova para integrar e adaptar ao código local atual, não um patch validado da branch local.

## ESTRUTURA

- `src/components/editorial/EditorialPortal.tsx` — entrada do Blog, Jornal, Cursos ou Conteúdos para Empresas (hero + card Jornal + 12 assuntos + cards de publicações reais + lateral + cursos reais + CTAs).
- `src/components/editorial/EditorialArticle.tsx` — detalhes com hero/capa, blocos semânticos, imagens no corpo, lista, citação, sumário lateral e relacionados.
- `src/components/editorial/EditorialShare.tsx` — Web Share API; Instagram com cópia do link e abertura da plataforma (sem fingir publicação automática).
- `src/components/editorial/editorial-assets.ts` — mapeamento dos WebP com nomes descritivos.
- `src/styles/editorial-portal.css` — CSS **escopado** com paleta J&S aprovada para light/dark. Não substitui `src/styles/index.css`.
- `public/images/editorial-js/*.webp` — fotos ilustrativas sem texto embutido; somente imagens. Substituir pelas imagens oficiais de `kit-anterior/public/images` quando correspondentes e aprovadas.
- `public/images/editorial-js/asset-manifest.json` — nome, URL, dimensões, alt sugerido e origem de cada asset.

## REGRAS DE INTEGRAÇÃO

1. Antes de copiar, comparar com os componentes existentes na **worktree local**, incluindo Blog.tsx no commit `81710f9c`, correção de Serviços `1993990f`, routes, SEO, navbar, Footer e temas.
2. Nunca sobrescrever `Blog.tsx`, CSS global, rotas, providers ou tokens aprovados sem reconciliar as mudanças locais.
3. Copiar/mesclar componentes em `src/components/editorial`, assets em `public/images/editorial-js`, importar CSS **uma só vez**.
4. Fazer o mapeamento de **dados publicados reais** do catálogo atual para `EditorialEntry[]`: `slug`, `title`, `excerpt`, `category`, `href`, `imageUrl`, `tags`, `publishedAt`, `readTime`.
5. Se uma imagem está no `kit-anterior` ou Bunker com associação válida, usá-la como fonte prioritária e manter `alt` descritivo da fotografia real.
6. **Nunca** transformar as 12 categorias de navegação em 12 artigos fictícios. Os cards de assuntos são filtros de descoberta; a seção “Conteúdos publicados” usa APENAS `entries` reais.
7. `featuredCourses` recebe SOMENTE cursos reais e publicados. Se vazio, não inventar cursos, avaliações ou matrículas.
8. Notícias entram em `kind="jornal"` SOMENTE quando foram verificadas e publicadas. Guias/rascunhos não são notícia.
9. Para artigos, os blocos de texto devem vir do conteúdo semântico autorizado no CMS/catálogo, sem renderizar HTML inseguro. `EditorialArticle` recebe `EditorialArticleData`.
10. Manter SEO existente; `BlogPosting` para guias reais, `NewsArticle` para notícias verificadas, `Course` só curso real. Tags visíveis são assuntos, não spam de palavras-chave. Nome, alt, legenda, conteúdo e canonical têm funções diferentes.
11. NÃO copiar este kit diretamente para dist/ ou para bucket público de documentos internos. Somente TSX/CSS/WEBP são destinados ao site; README/prompts permanecem em `docs` privado se necessário.
12. Não executar commit, push, deploy ou migrations remotas sem autorização específica para a execução.

## EXEMPLO DE ADAPTAÇÃO DA PÁGINA BLOG

```tsx
import { EditorialPortal, type EditorialEntry } from '@/components/editorial';

// OBS: adapte estas propriedades ao schema REAL do catálogo local.
const entries: EditorialEntry[] = publishedPosts.map((post) => ({
  id: post.id,
  slug: post.slug,
  title: post.title,
  excerpt: post.excerpt,
  category: post.category,
  href: `/blog/${post.slug}`,
  imageUrl: post.coverUrl,
  imageAlt: post.coverAlt,
  tags: post.tags,
  publishedAt: post.publishedAt,
}));

return <EditorialPortal kind="blog" entries={entries} featuredCourses={publishedCourses} instagramProfileUrl={configuredInstagramProfile} />;
```

`publishedPosts`, `publishedCourses` e `configuredInstagramProfile` são **valores do seu sistema**, não variáveis já existentes neste kit. O Kilo precisa adaptá-los ao contrato da app.

## EXEMPLO DE BLOCOS DE ARTIGO

```ts
const blocks = [
  { id: 'introducao', type: 'paragraph', text: 'Texto APROVADO vindo do CMS...' },
  { id: 'preparacao', type: 'heading', text: 'Preparação' },
  { id: 'foto-preparacao', type: 'image', src: '/images/editorial-js/qualificacao-profissional-estudos.webp', alt: 'Profissional estudando com notebook', caption: 'Imagem ilustrativa.' },
];
```

Os exemplos de código acima servem para demonstrar o **contrato tipado**, não devem ser publicados literalmente como conteúdo.

## CRITÉRIOS DE ACEITE

- `/blog` corresponde à COMPOSIÇÃO da referência original: hero + Jornal + 12 assuntos + grade de artigos publicados + sidebar + cursos reais + CTAs.
- `/blog/:slug` apresenta corpo rico com figuras/contexto e artigos relacionados, não só texto corrido.
- `/noticias`, `/cursos` e `/empresas/conteudos` reaproveitam a mesma composição sem copiar títulos do Blog ou inventar dados.
- Light usa papel/creme/cobre/bronze/dourado; dark usa superfícies espresso com contraste apropriado.
- Funciona em 320, 375, 768, 1024, 1440 px, com navbar/footer atuais e sem overflow.
- Todas as imagens que compõem cards são imagens verdadeiras sem frases impressas.
- Busca, filtros, categorias, links, reload e histórico devem permanecer operacionais.
- CTA Instagram: web-share quando disponível; copiar link e abrir Instagram quando não for possível compartilhar diretamente. Nunca dizer que o post foi publicado automaticamente.
- Testes React/Playwright: Blog seis artigos, categorias, dark/light, mobile, rotas, 404, SEO, alt, links e no-mock.

## AVISO SOBRE AS FOTOS

As 14 fotos WebP foram criadas como imagens genéricas ilustrativas para o kit, e **não** documentam funcionários, empresas ou clientes reais da J&S. Se houver fotos oficiais no acervo do usuário, preferi-las. Não se deve afirmar que as pessoas mostradas são colaboradores reais ou representam uma empresa contratante.
