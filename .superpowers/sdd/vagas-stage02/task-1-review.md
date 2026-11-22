# Revisão independente da Task 1 do Stage 02

## Rodada de correção 1

| Achado anterior | Veredito | Evidência da worktree |
| --- | --- | --- |
| URLs do acervo distribuídas sob prefixo de CDN ou bucket | ADDRESSED | A identificação compara categoria e arquivo após normalizar o caminho. Os testes cobrem os quinze bloqueados nos campos de imagem e logo e verificam o escopo administrativo em caminhos com prefixo. |
| Repetição automática da foto própria sem finalidade no card e no hero | ADDRESSED | A foto legada fica reservada ao hero. Para o slug administrativo, o teste verifica a foto própria no hero e os derivados editoriais no card e na sidebar. |
| Revogação explícita de publicação no mapper público | ADDRESSED | `mapJobListItemToVaga` usa `editorialJobImage`, que omite a URL quando a aprovação é falsa. As suítes do mapper e do classificador passaram com as verificações de revogação e compatibilidade legada. |

**Nova regressão Important — o Insider pode repetir o logo do hero.** A correção passou a aceitar mídia própria com finalidade Insider. Em `src/components/vagas/vacancyVisual.ts:188`, a comparação usa as strings de URL. Na execução local com uma vaga de tecnologia, a URL relativa do logo e a URL absoluta do mesmo arquivo produziram `company-logo` no hero e `job-image` no Insider. Ambas resolvem para o mesmo recurso no navegador. Antes da rodada, o resolver excluía mídia própria do Insider. O aceite requer comparar a identidade normalizada das mídias e cobrir o caso relativo/absoluto.

**Verificação independente.** Vitest terminou com código 0, com 68 testes aprovados em cinco arquivos. A regressão foi confirmada em chamada direta ao resolver. O parecer da rodada requer correção desse caso. Nenhum novo achado Critical.

## Parecer original

**Conformidade com a especificação — requer ajustes.** O contrato cobre as quatro finalidades, respeita a confidencialidade e distingue a origem das imagens para Insider. Há dois casos reproduzidos em que o resolver perde as restrições previstas pelo brief.

**Qualidade, segurança e manutenção — requer ajustes.** O manifesto centraliza a seleção e as dimensões conferem com os arquivos publicados. A classificação de URLs e a ligação com a decisão editorial do CMS deixam lacunas de publicação.

## Achados

| Severidade | Estado | Evidência e impacto | Critério de aceite |
| --- | --- | --- | --- |
| Important | PARCIAL | Em `vacancyPhotos.ts:28`, o caminho público canônico aceita um prefixo, mas o caminho original do ZIP só é reconhecido na raiz. Na execução local, a imagem administrativa do pacote servida sob um prefixo de acervo foi devolvida como `job-image` para um slug fora da lista. O mesmo predicado é aplicado às quinze prévias e ao campo de logo. A classificação incorreta também perde a origem usada para distinguir o hero do Insider. | Aplicar as mesmas regras aos caminhos públicos e aos caminhos originais do pacote sob prefixo de distribuição. Cobrir mídia própria e logo, os quinze arquivos bloqueados e um administrativo fora de escopo. |
| Important | CONFLITANTE | Em `vacancyVisual.ts:182`, qualquer foto própria elegível termina a seleção antes da avaliação da finalidade de card, hero ou sidebar. Para `auxiliar-administrativo` com foto própria aprovada, card e hero devolveram a mesma URL, apesar do card administrativo aprovado e disponível. O brief exige distinção quando possível e também preserva a precedência da mídia própria. | Preservar a foto própria no hero e aplicar o derivado adequado ao card quando disponível, ou definir mídia própria distinta para cada finalidade. Cobrir a combinação de foto própria e acervo aprovado. |
| Important | PARCIAL | Na integração pública, `useJobs.ts:113` envia os metadados a `editorialJobImage`, que apenas filtra cartazes em `job-media.ts:54`. Com revogação explícita `approved_for_publication=false`, essa função conservou a URL e o resolver a classificou como `job-image` com aprovação positiva. O teste existente fornece a flag diretamente ao resolver. Esta dependência de integração ultrapassa os cinco arquivos da Task 1. | Registrar o responsável pela integração e cobrir a entrada pública desde o mapper. Uma decisão negativa explícita precisa impedir o uso da URL, preservando a compatibilidade dos registros legados sem a flag. |

**Critical** — nenhum achado identificado. **Minor** — nenhum achado adicional.

## Evidências verificadas

- **REAL — confidencialidade e Insider editorial.** A resolução elimina foto própria e logo de vaga confidencial. Laminação e administrativo com hero editorial produzem Insider vazio porque os recortes têm a mesma origem. O fallback institucional e a assinatura legada sem finalidade passaram nos testes existentes.
- **REAL — inventário.** Sharp conferiu as dimensões dos onze WebP aprovados no manifesto. Os quinze caminhos bloqueados estão ausentes de `public/`. O manifesto oficial do ZIP registra cinco derivados administrativos e os três slugs permitidos.
- **REAL — catálogo.** O catálogo em uso é o manifesto acessado por `vacancyPhotos` e pelo resolver em `vacancyVisual`. A busca em `src` não encontrou importações do `mediaRegistry.ts` legado. O diff desse arquivo está vazio.
- **REAL — testes.** Vitest direcionado passou em três arquivos com 33 testes. ESLint terminou com código 0 nos cinco arquivos sob revisão e `tsc --noEmit` terminou com código 0 no projeto. As verificações de comportamento descritas acima usaram as funções da worktree em memória. Não houve consulta remota.

O brief, o relatório de implementação, o pacote de revisão, o design, o plano e o inventário histórico foram confrontados com a worktree. O pacote de origem pede um hero distinto da foto do card. O inventário registra a repetição como comportamento anterior. A precedência da foto própria precisa conviver com essa distinção no contrato público.
