# Diagnóstico confirmado em `origin/main` remoto (17/11/2026)

| Rota | Estado visto no GitHub remoto | Ação |
|---|---|---|
| `/` | Home cinematográfica `HeroSplit` já existe | PRESERVAR 100% |
| `/vagas` | Listagem e filtros, sem hero fotográfico institucional visível | Inserir banner curto antes dos filtros |
| `/servicos` | Hero de título/texto, sem imagem institucional no topo | Integrar banner sem substituir o catálogo real |
| `/servicos/:slug` | Hero dinâmico com `heroImage` via `resolveServiceCover` | NÃO substituir: deve seguir a imagem específica do serviço |
| `/empresas` | Hero textual, sem foto institucional | Enriquecer hero, sem substituir fluxos comerciais |
| `/blog` | Página remota antiga sem hero fotográfico | Integrar ao Blog **local atual**, que já tem commits e filtros melhores |
| `/noticias` | Arquivo/rota não presente nesta árvore remota | Verificar implementação **local** antes de integrar |
| `/cursos` | Arquivo/rota não presente nesta árvore remota | Verificar implementação **local** antes de integrar |
| `/empresas/conteudos` | Arquivo/rota não presente nesta árvore remota | Verificar implementação **local** antes de integrar |
| `/sobre` | Experiência visual já rica, porém claims institucionais inconsistentes | Corrigir dados; não redesenhar hero |
| `/contato` | Já utiliza `SafeImage` em hero | Manter, revisar imagem/contraste apenas se necessário |
| `/vagas/:slug` | Detalhe sem hero institucional equivalente ao de Serviços | Estudar imagem real da vaga/empresa e confidencialidade, não impor imagem genérica |

**Aviso:** a `main` local do Kilo tem nove commits à frente de `origin/main` e alterações não publicadas. Não usar o GitHub remoto como fonte definitiva dos arquivos atuais.
