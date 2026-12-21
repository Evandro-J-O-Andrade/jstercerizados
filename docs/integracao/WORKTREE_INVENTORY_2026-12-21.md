# Inventário da worktree — `main` — 2026-12-21

## Escopo e baseline

## Checkpoint final da organizacao

- HEAD atual: `e8d168a944d1`, na `main`; o merge `ff49eaa8` permanece ancestral.
- Commits progressivos de dominio foram concluidos sem branch, worktree novo, `git clean` ou `git add -A`.
- Estado residual medido: 3 arquivos rastreados modificados e 28 arquivos nao rastreados visiveis.
- Os 3 modificados sao `package.json`, `package-lock.json` (dependencia `kilocode` ainda nao classificada) e a remocao local da migration obsoleta `supabase/migrations/20261113000001_rh_3_1_schema_alignment.sql`.
- Os 28 nao rastreados sao 26 ativos do modulo congelado de Vagas e 2 migrations locais nao aplicadas, mantidos fora dos commits desta rodada.
- `npm ci --ignore-scripts --no-audit --no-fund` e `npm run build:app` foram executados em uma copia extraida do `HEAD`; ambos concluiram com sucesso e o build terminou com `build_exit=0`.
- `git diff --check` e `git diff --cached --check` concluiram com codigo 0. Nenhum push ou deploy foi executado.
- A rotacao/revogacao das credenciais historicas continua pendente; os scans staged dos commits novos nao encontraram segredos, mas isso nao substitui a auditoria historica.

## Checkpoint pos-push

- Checkpoint funcional enviado antes deste registro: `a8d11974ba58ea6c3ab75e50158c98d1d7c26593`.
- Este inventário é o commit documental final subsequente, enviado sem `--force` na mesma `main`.
- O merge `ff49eaa8` continua ancestral.
- Commits finais desta rodada: documentacao de suporte, migrations locais RH/Admin Tenant, ajuste de contrato do Chat e artefatos de sitemap/SEO.
- Vitest serial: 256 arquivos aprovados, 5 ignorados; 1.828 testes aprovados, 4 ignorados.
- Build canonico: 85 URLs elegiveis = 85 URLs no sitemap = 85 HTML prerenderizados; `seo:validate` e `seo:audit` sem erros.
- Gitleaks: 0 achados em `origin/main..HEAD` e 0 achados no staging; nenhuma credencial foi alterada, revogada ou rotacionada.
- Estado residual local: `package.json`/`package-lock.json` unstaged e 26 ativos do modulo congelado de Vagas preservados fora do commit; nenhum arquivo foi apagado.

- Branch observada: `main`.
- HEAD observado: `e967fa5da77db9cdd032c16894bae29e1f2ddef7` (`chore(git): keep local backups and references out of source control`).
- Relação com a referência local `origin/main`: `102` commits à frente, `0` atrás no momento da leitura. Nenhum `fetch`, push ou deploy foi executado nesta auditoria.
- O merge `ff49eaa8` e todos os commits anteriores foram preservados.
- Nenhum arquivo foi apagado, movido, restaurado ou limpo. Não foi usado `git clean`, `git add -A`, branch ou worktree novo.

## Contagem observada

| Estado Git                      | Quantidade | Tratamento                                                                 |
| ------------------------------- | ---------: | -------------------------------------------------------------------------- |
| Arquivos rastreados modificados |         33 | Revisão por domínio; só entram em commits explícitos após os gates focados |
| Arquivos não rastreados         |        131 | Classificação abaixo; preservados no disco                                 |
| Total de pendências observadas  |        164 | Diverge do relatório antigo de 3.163; este inventário é a medição atual    |

### Modificados rastreados — pendentes de domínio

- Raiz: `package.json`, `package-lock.json`, `server.js` — dependência/runtime e backend local.
- `src/`: 27 arquivos — chat público/humano, suporte, mídia, áreas de serviço, tenant/admin, ajuda, editorial e páginas públicas.
- `supabase/`: `config.toml`, `functions/chat/index.ts` e remoção local de uma migration obsoleta — revisão de segurança/contrato necessária antes do commit.

Os 33 arquivos modificados não foram misturados automaticamente com os arquivos não rastreados. A intenção é separar commits por domínio, mantendo a exclusão da migration removida somente quando a auditoria do conjunto confirmar que ela é obsoleta e não deve voltar ao diretório ativo.

## Arquivos não rastreados por categoria

### 1. Código funcional candidato a commit — 47 arquivos

Após os testes focados, são candidatos a commits separados por domínio, sempre com listas explícitas:

- `src/` fora de Vagas: chat, repositórios, mídia, serviços, suporte e tenant/admin.
- `scripts/`: contratos CMS/SEO, reconciliador de mídia e autorização do rebuild SEO.
- `supabase/functions/`: funções locais de chat/suporte e reconciliação de mídia.
- `supabase/migrations/`: duas migrations locais ainda não aplicadas remotamente, a serem mantidas separadas e sem execução remota.
- A migration canônica `supabase/migrations/20261216233927_legal_acceptances_self_insert.sql` já é rastreada e coberta por teste; a cópia raiz `20261216233927_legal_acceptances_self_insert.sql` é apenas uma referência local duplicada e fica fora do Git.
- `public/media-manifest.json`: manifesto de mídia pública, pendente de confirmar o conjunto efetivamente consumido.

### 2. Documentação técnica relevante — 7 arquivos

Os arquivos em `docs/` são planos, especificações e evidências de chat/CMS/admin tenant, além do inventário de candidatos SQL. Serão mantidos como documentação de governança e podem formar um commit documental separado, sem transformar SQL em migration nem declarar homologação remota.

### 3. Propostas e artefatos de schema — 21 arquivos

`supabase/proposals/**` e `supabase/seed.sql` são propostas, testes locais, documentação de reconciliação e seed. Não são o schema remoto nem autorização para execução. As propostas foram preservadas em commit documental, enquanto o seed local permanece fora do Git. Nenhuma migration será aplicada, removida remotamente ou executada nesta rodada.

### 4. Módulo público de Vagas — protegido, somente leitura — 26 ativos diretos

- `src/components/vagas/VagaDetalheEditorial.tsx`, seu CSS e teste: artefatos não integrados à rota protegida.
- `public/images/vagas/**`: 23 ativos novos, incluindo a pasta `auxiliar-de-laminacao-poa-2026-11` e banners de outras vagas.
- `JS_CODEX_P0_VAGAS_REFERENCIA_ORIGINAL.md`, `jse_gate_m0_matriz_vagas_base_readonly.csv/.xlsx`, `jse_m0_p0_preview.py`, `SUPER_CSV_VAGAS_JS.csv` e `SUPER_MANIFEST_VAGAS_JS.json`: referências/gates de Vagas.

Esses arquivos foram apenas inventariados. Não serão editados, reformatados, adicionados, removidos ou restaurados nesta rodada. Há referências de teste a pelo menos um ativo. Os sete arquivos de matriz/manifesto de Vagas na raiz também permanecem como referências locais protegidas; o fingerprint e a homologação visual do módulo congelado não foram reabertos, portanto o estado permanece `PENDENTE`.

### 5. Referências, snapshots, relatórios e mídia fora do código-fonte — 22 arquivos na raiz

Incluem comandos/orientações antigas, relatórios de pesquisa duplicados, evidências SQL/CSV/JSON, planilhas, PDF e imagens de referência:

- `COMANDO_KILO_IMAGENS_EXATAS_HOME_SERVICOS*.md`
- `ORDEM_JSE_HOME_SERVICOS_FIDELIDADE_PROTEGIDA*.md`
- `JS_EMPREGOS_PROMPT_CODEX_3_STAGES.md`
- `JS_ESPECIFICACAO_CMS_GERENCIADOR_MIDIAS_ETAPA2.md`
- `deep-research-report*.md`
- `jse-chat-*.sql`, `jse-evidencias-chat-sitemap-*.json`, `jse-integracao-sitemap-chat-*.md`, `jse-parecer-chat-schema-*.md`
- `jse-seo-urls-*.csv`
- `JSE_git_preflight_readonly.ps1`
- `Serviços J&S_ Soluções em RH e Facilities.png`, `Status da instalação n8n.pdf`
- `cta-comercial-aperto-de-maos-VERIFICADO*.webp`

Os sete artefatos de referência diretamente relacionados a Vagas — `JS_CODEX_P0_VAGAS_REFERENCIA_ORIGINAL.md`, `jse_gate_m0_matriz_vagas_base_readonly.csv/.xlsx`, `jse_m0_p0_preview.py`, `SUPER_CSV_VAGAS_JS.csv`, `SUPER_MANIFEST_VAGAS_JS.json` e `SUPER-MANIFEST.json` — ficam na categoria protegida acima junto com `Vaga de Auxiliar de Laminação.png`.

Esses materiais foram preservados no disco. Não há evidência de que sejam importados pelo runtime atual; os nomes serão adicionados ao `.gitignore` de forma explícita, sem ignorar `src/`, migrations ativas ou mídia pública comprovadamente utilizada.

## Gates já executados

- `git diff --check`: aprovado.
- `npm.cmd run typecheck`: aprovado.
- Testes focados dos domínios não protegidos: **27 arquivos, 282 testes aprovados**.
- Homologação manual do grid de benefícios: canônica e regional em desktop/tablet/mobile, dark/light, sem overflow, CTA e âncora preservados.
- Nenhum segredo foi exibido no terminal ou no chat. A auditoria Gitleaks do histórico completo continua sendo tratada como gate separado por conter achados históricos; isso não confirma revogação de credenciais.

## Próximo tratamento

1. Auditar o resultado do Gitleaks sem expor valores e separar histórico de conteúdo atual.
2. Atualizar `.gitignore` somente para os artefatos da categoria 5, mantendo os arquivos preservados no disco.
3. Comitar a documentação de inventário e os domínios aprovados com `git add` explícito.
4. Manter propostas, seeds, migrations ainda não aprovadas e Vagas protegidos fora dos commits desta rodada.
5. Validar o conteúdo efetivamente commitado a partir do `HEAD`, sem depender de alterações unstaged.
6. Não executar push até a rotação/revogação das credenciais, auditoria final, reconciliação com `origin/main` e autorização explícita.

## Checkpoint após os commits progressivos

Os commits de inventário, chat, mídia, serviços, tenant/admin, superfícies públicas, Edge Function de mídia, documentação e propostas foram feitos diretamente na `main` com listas explícitas. O estado residual esperado é:

- `package.json`/`package-lock.json`: dependência `kilocode` ainda não classificada e mantida unstaged, pois não há import no runtime e a documentação anterior a trata como item independente.
- `supabase/migrations/20261113000002_rh_3_1_schema_alignment.sql` e `supabase/migrations/20261213000001_admin_tenant_management.sql`: migrations locais não aplicadas, ainda pendentes de revisão/autorização.
- `public/images/vagas/**`, `src/components/vagas/**` e os manifests/gates protegidos: preservados, não staged e somente leitura.
- `supabase/seed.sql` e a cópia raiz da migration legal: preservados no disco e ignorados por não serem fonte canônica do SaaS.
