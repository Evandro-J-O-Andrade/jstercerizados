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

Classificação do arquivo legado: `FORA_DO_REPOSITÓRIO/LOCALIZAÇÃO_CANÔNICA_CONFIRMADA`.

## Reconciliação do diretório privado canônico

O caminho informado pelo Kilo foi verificado somente por existência, nome e tamanho:

`C:\Users\Evandro Andrade\.secrets\jse-credentials\`

- O diretório existe fora da worktree.
- `client_secret_997676966690-bdr68hugtc2uch9ph86d79btnn03dslb.apps.googleusercontent.com.json` existe no diretório privado, com 408 bytes.
- `gen-lang-client-0598462700-803fd80b359e.json` existe no diretório privado, com 2.404 bytes.
- Nenhum dos dois arquivos está rastreado, estagiado ou presente no histórico Git consultado.
- O conteúdo dos arquivos não foi aberto, impresso, copiado ou registrado.

Classificação atual: `FORA_DO_REPOSITÓRIO/ARMAZENAMENTO_PRIVADO_CONFIRMADO`.

## Configuração Supabase Google Auth

O token administrativo existente no `.env` foi carregado em memória, sem impressão do valor.
A Management API confirmou `HTTP 200` para o projeto `okxqfyoqbhcmflpurfrw`.

- `external_google_enabled`: ativo.
- Client ID OAuth: presente e correspondente ao cliente protegido no diretório privado.
- `external_google_skip_nonce_check`: `false`.
- `external_google_email_optional`: `false`.
- Nenhum PATCH foi necessário, pois o estado remoto já estava conforme o contrato autorizado.
- A homologação ponta a ponta do navegador ainda precisa ser executada.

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
