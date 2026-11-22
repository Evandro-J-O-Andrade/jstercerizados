# Task 1 — Contrato editorial de mídia

## Escopo e decisões

| Documento | Versão ou contexto | Decisão | Conflito | Estado do código |
| --- | --- | --- | --- | --- |
| `AGENTS.md`, `.kilo/agent/00-diretriz-permanente.md` e `.ai/AGENTS.md` | Diretrizes da worktree | Usar a worktree compartilhada e os arquivos de ownership da tarefa. | O prompt histórico autorizava commit local em outro contexto. O brief vigente limita a tarefa a edições locais. | Alterações em cinco arquivos TypeScript e neste relatório. |
| `docs/superpowers/specs/2026-11-19-vagas-stage02-design.md` e plano de implementação | Stage 02, 2026-11-19 | Estender `vacancyVisual.ts` com finalidade, aprovação e controle de confidencialidade. | O inventário histórico registrava a mesma foto para card e hero. | O contrato explícito seleciona os derivados distintos. A chamada legada sem finalidade conserva a escolha anterior do hero. |
| `PROMPT_MASTER_KILO_CODEX.md`, manifesto e `LEIA_PRIMEIRO.md` do ZIP Stage 02 | Acervo complementar | Liberar cinco derivados administrativos nos três slugs aprovados. Bloquear os quinze previews de Atendimento, Tecnologia e Logística. | O LEIA_PRIMEIRO chama os derivados administrativos de candidatos. O manifesto registra a flag de aprovação e o brief confirma a liberação. | Seleção exige aprovação e slug exato. URLs conhecidas do acervo passam pela política mesmo quando chegam em um campo de imagem da vaga ou logo. |
| `docs/inventory/matriz-imagens-vagas.md` e prompt de integração do Stage 01 | Inventário antes do Stage 02 | Preservar o acervo de categoria, a precedência da imagem da vaga e o fallback institucional. | O Prompt Master sugere avaliar mídia empresarial antes do acervo quando adequada. O plano da Task 1 determina preservar a precedência em uso, com logo após foto editorial. | O cadastro canônico continua em `vacancyPhotos.ts` com dados do manifesto. A fotografia de laminação mantém os slugs canônico, legado e de compatibilidade. |

O portal público fornece dados por meio de `usePublicJobsAsVagas` ou `usePublicJobBySlugAsVaga`, que chamam `jobsRepository.getPublished` ou `jobsRepository.getBySlug` a partir do Supabase. O resolver recebe a mídia já mapeada da vaga e consulta o manifesto somente como alternativa editorial. O contrato aceita `jobImageApprovedForPublication` para negar publicação explicitamente e dimensões nativas opcionais para a mídia remota.

## Implementação

- `vacancyMediaManifest.ts` declara caminho, alt, dimensões, foco, aprovação, finalidade, escopo e origem dos assets. Os cinco assets administrativos compartilham a mesma origem.
- `vacancyPhotos.ts` seleciona por slug exato ou categoria mapeada, finalidade e aprovação. A inspeção do card e hero da laminação confirmou o mesmo enquadramento de origem com cortes diferentes.
- `vacancyVisual.ts` expõe `resolveVacancyMedia(input, purpose)` e conserva `resolveVacancyVisual(input, purpose?)` para os consumidores existentes. O primeiro retorna `null` sem mídia aplicável. O segundo representa também os estados institucional e confidencial.
- Insider utiliza o primeiro derivado aprovado com origem diferente do hero. Laminação e Administrativo com hero editorial resolvem Insider vazio. Administrativo com foto própria publicável no hero pode usar um derivado ilustrativo distinto no Insider.
- `vacancyMediaManifest.test.ts` e `vacancyVisual.test.ts` cobrem finalidade, aprovação, precedência da vaga, confidencialidade e fallback.

## Verificação dos assets

Os cinco WebP administrativos em `public/images/vagas/administrativo/` têm o mesmo SHA-256 das entradas correspondentes de `Downloads/JS_EMPREGOS_STAGE_02_COMPLEMENTAR.zip`. Sharp leu as dimensões dos binários.

| Arquivo | Dimensões | SHA-256 |
| --- | --- | --- |
| `card-administrativo.webp` | 640 × 480 | `ac1f65ca57949fe95ef59574ca2454f7a3ba9406c07a5b3a75f44429bf359cc3` |
| `banner-administrativo.webp` | 1600 × 630 | `6093577da0107a7f8c94adaf25d87f63ea1dae26d2bd2dc12f5f4ad15c3f6fe3` |
| `sidebar-administrativo.webp` | 520 × 680 | `e0a11358a84dbfda537d111fed79ffec29b821db9ef64e3392dcd12b54943319` |
| `insider-01-administrativo.webp` | 960 × 640 | `78d61ae59627bc591b155942bcf3a14d774a365a3cabfdef5a76f44ce6437012` |
| `insider-02-administrativo.webp` | 960 × 640 | `ac8c440eeda61817e0e6bc8be4977d686d8ab5aa4d6797287d9f75d9ab5cdefa` |
| `card-auxiliar-de-laminacao.webp` | 800 × 800 | `ab49853b85506276ec0be4eac57af3a7e096cb9a5fdcd552b1569c0c9c8130f0` |
| `hero-auxiliar-de-laminacao-industria.webp` | 980 × 960 | `1553f65daff34087cdf3e4b6d3f258825e42443e7eccfe1ad26a13ba10055bf5` |

Os quinze previews bloqueados correspondem aos cinco nomes `card`, `banner`, `sidebar`, `insider-01` e `insider-02` para cada uma das três categorias `atendimento`, `tecnologia` e `logistica`. A busca física em `public/images/vagas` encontrou apenas os cinco caminhos administrativos nessas quatro categorias.

## Testes e limitações

- RED. Vitest direcionado terminou com código 1. As 13 novas verificações falharam pela ausência de `resolveVacancyMedia`. Os 20 casos existentes passaram.
- GREEN. `npm run test:run -- src/components/vagas/vacancyMediaManifest.test.ts src/components/vagas/vacancyVisual.test.ts src/__tests__/public/vagas-assets.test.ts` passou com 33 testes em 3 arquivos, código 0.
- ESLint dos cinco arquivos TypeScript terminou com código 0.
- `git diff --check` dos arquivos TypeScript rastreados terminou com código 0.
- `npx tsc --noEmit` terminou com código 0.

O mapper público existente usa `editorialJobImage` para filtrar cartazes e hoje fornece a URL sem propagar a flag de aprovação ou dimensões do CMS. URLs legadas continuam elegíveis no contrato. A negação explícita funciona quando o chamador fornece a flag. Dimensões desconhecidas no CMS permanecem `null`. O bloqueio dos quinze previews conhecidos independe da flag do chamador. Verificação em navegador, integração dos consumidores e suíte global pertencem ao gate integrado.

## Rodada de correção 1

- A identificação dos assets considera os segmentos finais de categoria e arquivo no pathname normalizado. Isso mantém a política do manifesto sob prefixos de CDN ou bucket, com query string, separadores codificados e segmentos relativos. Os testes exercitam cada uma das 15 prévias bloqueadas como URL da vaga e do logo e um derivado administrativo como imagem própria em slug permitido e fora da allowlist.
- `mapJobListItemToVaga` omite `imagemUrl` quando `metadata.approved_for_publication === false` e preserva o filtro de cartazes. O mapper também entrega `Vaga.imagemFinalidade?: EditorialJobImagePurpose` a partir de `metadata.media_purpose`. O valor `banner` é normalizado para `hero`.
- Os consumidores podem passar `jobImagePurpose: vaga.imagemFinalidade` no objeto do resolver. A mídia própria usa a finalidade explícita. Dados legados sem finalidade reconhecida ficam elegíveis apenas para hero. Card e sidebar consultam o acervo aprovado e o fallback correspondente. Um Insider de acervo continua dependente da origem do hero selecionado.
- A verificação de dimensões desconhecidas no CMS permanece como descrita acima. A projeção de `approved_for_publication` no mapper público foi resolvida nesta rodada. O prerender de SEO possui leitura direta de metadados e deve observar a mesma aprovação no gate de SEO.

### Comandos e resultados

```powershell
npm run test:run -- src/components/vagas/vacancyMediaManifest.test.ts src/components/vagas/vacancyVisual.test.ts src/hooks/useJobs.mapper.test.ts src/utils/job-media.test.ts
```

RED com código 1. Vitest reportou `23 failed | 34 passed (57)`. As asserções identificaram URLs bloqueadas saindo como mídia própria, foto legada repetida no card e no hero, finalidade ignorada e aprovação negada com URL pública no mapper.

```powershell
npm run test:run -- src/components/vagas/vacancyMediaManifest.test.ts src/components/vagas/vacancyVisual.test.ts src/hooks/useJobs.mapper.test.ts src/utils/job-media.test.ts src/__tests__/public/vagas-assets.test.ts
```

GREEN com código 0. Vitest reportou `Test Files 5 passed (5)` e `Tests 68 passed (68)`.

```powershell
npx eslint src/components/vagas/vacancyMediaManifest.ts src/components/vagas/vacancyPhotos.ts src/components/vagas/vacancyVisual.ts src/components/vagas/vacancyMediaManifest.test.ts src/components/vagas/vacancyVisual.test.ts src/hooks/useJobs.ts src/hooks/useJobs.mapper.test.ts src/types/common.ts src/utils/job-media.ts src/utils/job-media.test.ts
git diff --check -- src/components/vagas src/types/common.ts src/hooks/useJobs.ts src/hooks/useJobs.mapper.test.ts src/utils/job-media.ts src/utils/job-media.test.ts
npx tsc --noEmit
```

ESLint, `git diff --check` e TypeScript terminaram com código 0.

## Rodada de correção 2

O resolver compara a identidade da foto do Insider com o possível logo do hero pela origem da URL e pelo pathname decodificado. Caminhos relativos usam a origem canônica pública. Query string e fragmento ficam fora da identidade. URLs de origens externas distintas continuam elegíveis com o mesmo pathname. A política do manifesto continua responsável pelos assets conhecidos.

### Comandos e resultados

```powershell
npm run test:run -- src/components/vagas/vacancyVisual.test.ts src/components/vagas/vacancyMediaManifest.test.ts
```

RED com código 1. Vitest reportou `1 failed | 44 passed (45)`. A falha retornou a foto própria no Insider mesmo sendo o arquivo usado no hero em URL canônica.

```powershell
npm run test:run -- src/components/vagas/vacancyVisual.test.ts src/components/vagas/vacancyMediaManifest.test.ts src/__tests__/public/vagas-assets.test.ts
```

GREEN com código 0. Vitest reportou `Test Files 3 passed (3)` e `Tests 56 passed (56)`.

```powershell
npx eslint src/components/vagas/vacancyPhotos.ts src/components/vagas/vacancyVisual.ts src/components/vagas/vacancyVisual.test.ts
git diff --check -- src/components/vagas/vacancyPhotos.ts src/components/vagas/vacancyVisual.ts src/components/vagas/vacancyVisual.test.ts
npx tsc --noEmit
```

ESLint, `git diff --check` e TypeScript terminaram com código 0.
