# J&S Empregos — Architecture Contract

## Organic Growth Engine Enterprise

**Versão:** 1.0
**Data:** 2026-12-05

---

## 1. Princípios Arquiteturais

1. **Database-Driven:** Todo conteúdo público dinâmico deve derivar de registros reais no Supabase
2. **Não duplicar:** Antes de criar qualquer estrutura, verificar se já existe equivalente
3. **Preservar patrimônio visual:** SEO evolui, identidade visual permanece
4. **UUID imutável:** UUIDs de entidades e mídias nunca mudam
5. **Slug é identidade pública:** Slug pode mudar com redirect 301, UUID não
6. **Fail-closed:** Geradores de artefatos não substituem sitemaps válidos por resultados incompletos
7. **Zero mocks públicos:** Dados fictícios não podem ser publicados

---

## 2. Padrão de URLs

| Entidade              | Padrão                                           |
| --------------------- | ------------------------------------------------ |
| Vaga                  | `/vagas/{cargo}-{municipio}-{uf}`                |
| Vaga candidatura      | `/vagas/{cargo}-{municipio}-{uf}#candidatura`    |
| Vagas por região      | `/vagas/regiao/{municipio}-{uf}`                 |
| Serviço institucional | `/servicos/{servico}`                            |
| Serviço regional      | `/servicos/{servico}/{municipio}-{uf}`           |
| Serviço orçamento     | `/servicos/{servico}/{municipio}-{uf}#orcamento` |
| Município             | `/onde-atuamos/{municipio}-{uf}`                 |
| Perfil profissional   | `/banco-de-talentos/{perfil}`                    |
| Perfil regional       | `/banco-de-talentos/{perfil}/{municipio}-{uf}`   |

---

## 3. Divisão de Responsabilidades

### CODEX

- Autoridade de dados, banco, CMS, Media, contratos, Git, armazenamento, Manifest, CSV, integração backend

### KILO

- SEO técnico, metadata pública, HTML semântico, frontend, JSON-LD, prerender, sitemaps, links, acessibilidade, integração pública

### Regra de Concorrência

- Não editar simultaneamente os mesmos arquivos
- Comunicar alterações compartilhadas antes da execução

---

## 4. Estrutura de Mídia Canônica

```
public/images/
├── brand/
├── home/
├── sobre/
├── vagas/[identidade-estavel]/
├── servicos/[identidade-do-servico]/
├── cursos/
├── ava/
├── blog/
├── jornal/
├── noticias/
├── conteudos/
├── empresas/
├── clientes/
├── fornecedores/
├── parceiros/
├── banco-de-talentos/
├── regioes/
└── shared/
```

Uma imagem utilizada em várias páginas possui um ativo canônico e múltiplas referências de utilização.

---

## 5. Contratos Principais

| Contrato                | Arquivo                                | Responsabilidade                  |
| ----------------------- | -------------------------------------- | --------------------------------- |
| Geographic Slug Engine  | `src/utils/geo-slug.ts`                | Slugs geográficos canônicos       |
| SEO Quality Gate        | `src/utils/seo-quality-gate.ts`        | Validação contextual por entidade |
| Visual Integrity Gate   | `src/utils/visual-integrity-gate.ts`   | Preservação de mídia/layout       |
| Semantic HTML Validator | `src/utils/semantic-html-validator.ts` | Estrutura semântica HTML          |
| Image Map Contract      | `src/utils/image-map-contract.ts`      | Mapeamento de imagens             |
| Link Discovery          | `src/utils/link-discovery.ts`          | Mapeamento de links               |
| SEO Metadata Types      | `src/types/seo-metadata.ts`            | Contrato canônico de metadados    |
| Agent Readiness Gate    | `src/utils/agent-readiness-gate.ts`    | 15 critérios Agent-Ready          |
| LLMS.txt Generator      | `src/utils/llms-txt-generator.ts`      | Gerador de llms.txt               |
| WebMCP Tools            | `src/utils/webmcp-tools.ts`            | Ferramentas públicas read-only    |

---

## 6. Proteção Permanente

- CHECK BOULER 24H, CORE, DispatcherMaster, CellRegistry, RBAC, RLS e isolamento multi-tenant
- Banners, imagens, Vagas, Footer, animações, formulários e layouts homologados
- Não realizar refatoração regressiva
- Não criar mocks
- Não perder conteúdo existente
- Não inventar funcionalidades

---

## 7. Autorizações

### Autorizadas

- Commits locais seletivos
- Organização local e limpeza comprovadamente segura
- Auditoria read-only do Supabase
- Criação de documentos de governança

### Bloqueadas

- Operações remotas de banco
- Migrations
- Uploads
- Alterações de RLS
- Secrets
- Push
- Merge remoto
- Deploy
- Exclusão remota de Storage
