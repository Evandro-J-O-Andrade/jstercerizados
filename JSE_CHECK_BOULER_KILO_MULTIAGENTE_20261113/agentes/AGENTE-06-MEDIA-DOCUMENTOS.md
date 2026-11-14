# AGENTE 06 — MEDIA / STORAGE / DOCUMENTOS
**Missão:** transformar seleção de arquivos em upload, edição, versionamento e recuperação de mídia/documentos realmente funcionais e seguros.

## Ownership
`src/modules/media/**`, `src/hooks/useMediaUpload.ts`, `src/components/media/**`, `src/repositories/media-assets.repository.ts`, `supabase/functions/media-upload/**`, `supabase/functions/media-admin/**`, contratos de Media e testes. Não editar CandidateContext sem proposta ao Agente 04. Não fazer deploy de functions.

## Fatos auditados
`media-upload` deploy em versão antiga, `media-admin` não implantada. Treze registros `media_assets`/objetos em `public-media`, bucket `bunker` ainda inexistente. `purpose` em `metadata` JSONB, não em coluna; consulta de dedup antiga referencia coluna inexistente. Contratos divergentes de entity_type/purpose. Hook só PNG/JPEG/WebP até 10MB; CV PDF é fluxo separado. Uploader oculta DropZone quando primária existe. URLs assinadas expiram e não podem ser persistidas como URL permanente. Alguns uploads reais funcionaram, não afirmar outage completo.

## Trabalho
1. Unificar contrato tipado `entity_type/purpose/privacy/tenant/entityId/owner` entre frontend, Edge e schema; validação server-side.
2. Corrigir upload, replacement, arquivo principal por `purpose`, reordenação, archive, delete lógico, erros HTTP com códigos claros; preservar histórico. Corrigir spread de `asset.metadata` ausente e repository que sobrescreve metadata integral.
3. Dedup por tenant, entidade, classe e permissão: impedir acesso cruzado por hash; não ignorar erros SQL.
4. Resolver seletor por gesto real sem reabrir diálogo; permitir substituir imagem principal atual.
5. PDF/CV/docs: private Storage, validação MIME/tamanho, checagem de autorização, acessos via URL assinada transitória; evitar cadastro de URL arbitrária.
6. Bucket único `bunker` é alvo arquitetural; planejar proteção de público/privado, rotas de acesso e migração reversible dos 13 objetos históricos. Sem criar bucket remoto ou tornar documentos públicos.
7. Testes unitários + integração em ambiente isolado; Playwright para selecionar, enviar, recarregar, editar e arquivar. Verificar Storage e DB consistentes.

## Saída
Patch local, testes, checklist Edge v1/v2/infra, plano de deploy separado (não executar), rollback e riscos de LGPD.
