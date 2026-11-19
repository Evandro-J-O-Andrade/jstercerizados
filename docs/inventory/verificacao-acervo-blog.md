# Verificação do acervo — Blog, documentos e rotas públicas

Data: 2026-11-19 · branch `main` · sem push, sem deploy, sem escrita no Supabase.

## 1. As "78 imagens do Blog excluídas"

O `git status` mostra 78 arquivos deletados com caminho `blog/<tema>/...` **na raiz
do repositório**, e não em `public/`. A verificação mostrou que essa árvore é uma
extração duplicada:

| Verificação                                                | Resultado |
| ---------------------------------------------------------- | --------- |
| Arquivos deletados em `blog/` (raiz)                       | 78        |
| Equivalentes existentes em `public/images/blog/`           | 78        |
| Sem equivalente publicado                                  | 0         |
| Blob Git idêntico ao arquivo publicado (`git hash-object`) | 78 de 78  |
| Referências de código a `blog/<tema>/` (imagem)            | 0         |

Conclusão: **nenhuma imagem do Blog foi perdida**. Restaurar a árvore da raiz
duplicaria arquivos idênticos em um caminho que não é servido.

Referências de imagem verificadas em `src/` e `scripts/`:

| Item                                                                | Resultado                    |
| ------------------------------------------------------------------- | ---------------------------- |
| Caminhos `/images/(blog\|jornal\|cursos\|empresas)/…` referenciados | 81                           |
| Ausentes no disco                                                   | 1 — `/images/blog/card.webp` |

`/images/blog/card.webp` aparece apenas como **entrada de classificação** em
`src/config/mediaCatalog.ts` (lista de artes com texto). Não é renderizado e não
gera 404.

## 2. Documentos internos que estavam em `public/`

129 arquivos deletados estavam em `public/images/global/brand/docs/` e
`public/images/home/cards/` — ou seja, seriam publicados junto com o site.

| Extensão                                      | Arquivos |
| --------------------------------------------- | -------- |
| `.txt` (tabelas CBO/SUS, layouts)             | 84       |
| `.md` (auditorias, desenhos técnicos)         | 20       |
| `.pdf`                                        | 10       |
| `.csv` (bases CBO)                            | 9        |
| `.html`, `.xls`, `.inf`, `.png`, sem extensão | 6        |

Destino: **nada voltou para `public/`**.

- 110 arquivos com menos de 512 KB foram copiados para
  `docs/recuperados/legado-public/`, preservando o caminho original.
- 19 binários grandes (PDFs de referência, bases CBO completas, portfólio) seguem
  recuperáveis pelo histórico Git e estão listados em `docs/recuperados/README.md`.

## 3. Varredura HTTP das rotas públicas

`vite preview` + Playwright, 1366×900, `networkidle`:

| Rota                   | HTTP | Imagens | Quebradas                 | Erros de rede |
| ---------------------- | ---- | ------- | ------------------------- | ------------- |
| `/blog/`               | 200  | 17      | 0                         | 0             |
| `/blog/curriculo/`     | 200  | 3       | 0                         | 0             |
| `/blog/entrevista/`    | 200  | 3       | 0                         | 0             |
| `/cursos/`             | 200  | 10      | 0                         | 1             |
| `/empresas/`           | 200  | 9       | 0                         | 0             |
| `/empresas/conteudos/` | 200  | 15      | 0                         | 0             |
| `/vagas/`              | 200  | 18      | 1 (lazy, abaixo da dobra) | 0             |

Os 7 WebP do pacote de vagas respondem `200` com `Content-Type: image/webp`.

## 4. Divergências registradas (não corrigidas nesta tarefa)

1. **`/cursos` recebe `401` do Supabase** em
   `GET /rest/v1/courses?status=eq.published` com a chave `anon`. A página
   continua renderizando o conteúdo editorial (12 cards) sem prometer curso
   inexistente, mas o catálogo real do banco não é lido por visitante anônimo.
   Corrigir exige decisão de RLS/policy — fora do escopo autorizado.
2. **`/vagas`** tem uma imagem de card marcada como "não carregada" no
   instante da captura por usar `loading="lazy"` abaixo da dobra. O arquivo
   responde `200`; não há 404.
3. **`/servicos`** falha no smoke test
   (`smoke-public-routes.test.tsx` → "Nenhum serviço publicado" em vez de
   "Nossos Serviços") quando não há cliente Supabase no teste. Não foi alterado:
   o arquivo de teste e `ServiceRequestForm.tsx` estão sob edição concorrente de
   outra sessão.

## 5. Matriz de imagens das vagas

Ver `docs/inventory/matriz-imagens-vagas.md` (gerada por
`scripts/generate-vagas-media-matrix.ts`, que usa o mesmo `vacancyVisual.ts` da
interface).
