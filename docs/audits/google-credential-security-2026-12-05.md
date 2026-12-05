# Auditoria de credencial Google Cloud — 2026-12-05

## Escopo

Gate local de segurança executado antes de novos commits. O conteúdo da credencial não foi
aberto, impresso, copiado para logs ou incluído em documentação.

## Resultado do arquivo informado

Arquivo auditado por nome exato:

`gen-lang-client-0598462700-803fd80b359e.json`

Resultado:

- Foi encontrado inicialmente na raiz da worktree, com 2.404 bytes.
- Não estava rastreado pelo Git.
- Não apareceu no histórico Git.
- Não estava no índice/staging.
- O `.gitignore` recebeu padrões para credenciais Google Cloud, contas de serviço e diretório `.secrets`.
- Na tentativa de movimentação segura, o arquivo já não estava mais na raiz.
- Uma busca posterior pelo nome exato na worktree, no diretório privado esperado e em `C:\NewWaveProjetos` não o localizou.

Classificação atual: `REMOVIDO_EXTERNAMENTE/LOCALIZAÇÃO_NÃO_CONFIRMADA`.

Isso não comprova revogação da credencial. Se ela foi baixada e não for mais necessária, a chave
deve ser revogada no Google Cloud Console. Se for necessária, deve ser armazenada fora do Git,
com acesso restrito e referência apenas por variável de ambiente/backend seguro.

## Separação de autenticação

- Places API (New): API Key restrita ou OAuth conforme o fluxo aprovado.
- Search Console, Indexing e Analytics: OAuth ou conta de serviço autorizada na propriedade/API.
- Business Profile: OAuth com autorização do proprietário do perfil.
- Gemini: credencial própria do serviço.

O JSON de conta de serviço não deve ser usado no frontend, em `VITE_*`, no Manifest, CSV,
logs ou tabelas públicas.

## Bloqueios restantes

- Projeto, permissões e finalidade da credencial não foram confirmados localmente.
- Revogação não foi executada.
- Nenhuma chamada paga foi executada.
- Nenhuma integração Google remota foi ativada pelo repositório.
