# Auditoria de armazenamento e consolidação local — 2026-12-05

## Escopo

Auditoria local controlada, sem exclusões, sem alterações remotas no Supabase/Storage,
sem push/deploy e sem operações destrutivas de Git.

## Baseline

- Checkout: `main`
- HEAD: `db7bff36d74ea6718f7223317fd18ba2d62cda6e`
- Estado remoto: `origin/main` está 44 commits à frente e 1 atrás conforme o checkout local.
- Worktrees adicionais: múltiplas worktrees `.kilo` e worktrees de release; nenhuma foi removida.
- O worktree principal contém alterações prévias, inclusive deleções e mudanças no módulo protegido de Vagas.

## Medição de armazenamento

Medição recursiva do checkout atual:

- Aproximadamente `9,35 GB` em `110.215` arquivos.
- `.git`: aproximadamente `2,06 GB`.
- `imagens para mover`: aproximadamente `1,22 GB`.
- `_work`: aproximadamente `788 MB`.
- `.kilo`: aproximadamente `760 MB`.
- `dist` e `.s4-build-check`: aproximadamente `1,45 GB` combinados.
- `public`: aproximadamente `713 MB`.
- `extracted_zips`: aproximadamente `623 MB`.

A hipótese de mais de 300 GB não foi confirmada nesta worktree.

## Duplicidades por hash

A varredura de `5.925` arquivos de mídia identificou `1.044` grupos de conteúdo com
SHA-256 repetido. A maior parte dos exemplos está em cópias de backup, pacotes extraídos,
artefatos de build ou diretórios de recuperação.

Esses grupos são apenas candidatos de reconciliação. Um hash igual não autoriza exclusão:
os caminhos podem possuir procedência, finalidade editorial ou uso visual diferente.
Nenhum arquivo foi apagado.

## Inventários e contratos preservados

Os relatórios existentes em `_work/media-recovery/06-relatorios/` continuam sendo a
referência da reconciliação anterior. O contrato local registra `public-media` como bucket
público para ativos públicos existentes e `bunker` como bucket privado; não foi feita
migração automática entre buckets.

O banco de Talentos permanece pendente de confirmação de UUID, registro `media_assets`,
object key, procedência e direitos de utilização.

## WebMCP

- `src/webmcp.ts` é o registro canônico atualmente chamado pelo bootstrap da aplicação.
- `src/utils/webmcp-tools.ts` não foi encontrado como importado no escopo auditado.
- O segundo módulo contém implementações paralelas e respostas mockadas (`results: []`) e
  canais de contato fictícios. Ele não deve ser exposto como funcionalidade pública até ser
  conectado a dados reais e validado.
- O Server Card em `public/.well-known/mcp/server-card.json` existe como artefato estático,
  mas o endpoint declarado na Home não foi comprovado como servidor MCP. Portanto, o estado
  é `PUBLICADO_COM_ENDPOINT_NÃO_COMPROVADO`, não `MCP_SERVER_VALIDADO`.

## Estado de segurança

O módulo público de Vagas permanece somente leitura. Foram preservadas as alterações locais
preexistentes em `src/pages/Vagas.tsx`, `src/pages/VagaDetalhe.tsx`, `src/components/vagas/`,
`public/images/vagas/` e CSS relacionado. Não houve `git reset`, `git clean`, `git restore`,
`git checkout` destrutivo ou `git gc --prune`.

## Decisão

**NO-GO para exclusão de mídia e commit amplo.** O estado atual mistura alterações legítimas,
artefatos de recuperação e mudanças protegidas de Vagas. O próximo checkpoint deve usar uma
lista seletiva de arquivos explicitamente aprovados, depois de classificar cada duplicata por
uso, procedência e dependência.

**GO para continuidade read-only** da reconciliação: inventário de uso real, comparação com
manifests/CSV existentes, confirmação do endpoint MCP e classificação dos candidatos a limpeza.
