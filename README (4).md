# Patches opcionais para integração no checkout do GitHub

Aplicar somente após revisar o branch atual. NÃO aplicar no remoto automaticamente.

- `App-cinema-overlay.diff`: mantém o cinema visualmente como primeira experiência, enquanto o conteúdo público monta atrás. Paths privados conservam o gate anterior. O overlay **não substitui SSG/SSR**.
- `h1-publico.diff`: remove `<h1>` decorativo da Navbar e do cinema, mantendo CSS e identidade visual. Cada página é dona do seu `<h1>`.
- `vagas-servicos-blog.diff`: amplia breadcrumbs e OG da mini landing de serviço, impede atribuir a vaga confidencial à J&S sem aprovação, e evita `Article` em listagem de blog.
- `SEO.tsx`: substituição proposta para `src/components/ui/SEO.tsx`, consolidando meta/canonical/JSON-LD em um gerenciador único em vez de duplicar tags com o HTML gerado. Revisar props e testes reais antes de substituir.

Diferenças relevantes:

- A origem das páginas no servidor deve corresponder às rotas declaradas no React.
- Não aplicar `JobPosting` em vaga encerrada, fictícia, incompleta ou sem caminho de candidatura.
- Quando o cliente navegar via React, o gerenciador deve atualizar a única canonical, sem depender de um novo documento HTML.
- Nunca usar detecção de robôs para trocar conteúdo; todos recebem o mesmo HTML público e os mesmos dados.
