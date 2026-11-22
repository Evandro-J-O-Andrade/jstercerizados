# P0 — Corrigir conteúdo institucional falso antes de publicar

Confirmado diretamente no `origin/main` remoto (que está atrás da worktree):

- `src/config/company.ts`: `yearsOfExperience: 15`, `clientsServed: 200`, `professionals: 500`, `citiesCovered: 50`.
- `src/pages/Sobre.tsx`: capítulo `200 Clientes` em cronologia e descrição SEO com `15+ anos`, `50 cidades`. A cronologia também contém datas que devem ser comprovadas documentalmente antes de publicação.
- `src/pages/ServicoDetalhe.tsx`: reproduz as métricas de `COMPANY` em cards.
- `src/pages/Home.tsx`: fallback de vagas usando `mockGetVagas()` em listagem.

**Informação autorizada pelo proprietário:** 3 anos de atuação. NÃO inferir data exata de fundação, número de clientes, de profissionais ou cidades. Remover indicadores sem fonte (não trocar por zero nem atribuir contagens). Auditar SEO/JSON-LD, OG e imagens com claims. Se um valor for dinâmico, exigência de fonte legítima e aprovação editorial.
