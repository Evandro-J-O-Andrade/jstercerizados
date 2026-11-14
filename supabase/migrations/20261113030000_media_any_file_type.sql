-- =============================================================================
-- MEDIA / STORAGE — Qualquer tipo de arquivo permitido (apenas limite de tamanho)
-- =============================================================================
-- Date: 2026-11-13
-- Purpose: Substituir a allowlist de MIME dos buckets de Storage por
--          restrição apenas de tamanho (file_size_limit), permitindo
--          qualquer tipo de arquivo (imagens, documentos, arquivos gerais).
-- Motivo: upload de mistral.webp falhava porque allowed_mime_types rejeitava
--         o formato. Decisão de produto: não restringir por extensão nem MIME;
--         o Storage restringe apenas pelo tamanho do arquivo.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 0. GUARDA — falhar explicitamente se storage.buckets não existir no ambiente
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'storage'
      AND table_name = 'buckets'
  ) THEN
    RAISE EXCEPTION 'storage.buckets não existe neste ambiente. A migração 20261113030000_media_any_file_type.sql depende da tabela storage.buckets (provisionada pelo Supabase Storage). Abortando para não aplicar alterações parciais.';
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 1. AMPLIAR BUCKETS EXISTENTES — allowed_mime_types = NULL (sem restrição de tipo)
-- -----------------------------------------------------------------------------
-- Nota: a migration 20260901000001_media_storage_v1.sql criou estes buckets com
--       ON CONFLICT (id) DO NOTHING, de forma que buckets remotos mantêm as
--       listas antigas de MIME. O UPDATE abaixo sobrescreve a lista existente,
--       independentemente do bucket já existir local ou remotamente.
--
-- allowed_mime_types = NULL significa "sem restrição de tipo de arquivo".
-- A validação de tipo fica a cargo da camada de aplicação (allowlist de MIME +
-- magic bytes), e o Storage restringe apenas pelo file_size_limit.

-- public-media: imagens de serviços, logos, capas de blog, imagens de página
UPDATE storage.buckets
SET allowed_mime_types = NULL,
    file_size_limit = 52428800  -- 50 MB
WHERE id = 'public-media';

-- avatars: fotos de perfil
UPDATE storage.buckets
SET allowed_mime_types = NULL,
    file_size_limit = 10485760  -- 10 MB
WHERE id = 'avatars';

-- private-documents: contratos, documentos de candidatos, notas fiscais
UPDATE storage.buckets
SET allowed_mime_types = NULL,
    file_size_limit = 52428800  -- 50 MB
WHERE id = 'private-documents';

-- -----------------------------------------------------------------------------
-- 2. CRIAR BUCKET bunker (privado, 100 MB, sem restrição de MIME)
-- -----------------------------------------------------------------------------
-- Upsert idempotente: se já existir, atualiza apenas file_size_limit e
-- allowed_mime_types; public NÃO é alterado em buckets já existentes.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'bunker',
  'bunker',
  false,              -- privado
  104857600,          -- 100 MB
  NULL                -- sem restrição de tipo de arquivo
)
ON CONFLICT (id) DO UPDATE
SET file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- -----------------------------------------------------------------------------
-- 3. POLICIES DO BUCKET bunker — espelho do modelo private-documents
-- -----------------------------------------------------------------------------
-- Padrão reproduzido exatamente da migration 20260901000001_media_storage_v1.sql,
-- seção "7. STORAGE POLICIES — private-documents bucket" (linhas 232-277):
-- leitura, inserção, atualização e exclusão restritas a authenticated, escopadas
-- ao bucket_id. Nenhuma policy pública (sem USING (true)).
--
-- Linhas de referência usadas:
--   private_documents_read    ? linha 237
--   private_documents_insert  ? linha 248
--   private_documents_update  ? linha 259
--   private_documents_delete  ? linha 269

-- Leitura de objetos do bunker (apenas autenticados)
DROP POLICY IF EXISTS bunker_read ON storage.objects;
CREATE POLICY bunker_read
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'bunker'
    AND auth.role() = 'authenticated'
  );

-- Inserção de objetos no bunker (apenas autenticados)
DROP POLICY IF EXISTS bunker_insert ON storage.objects;
CREATE POLICY bunker_insert
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'bunker'
    AND auth.role() = 'authenticated'
  );

-- Atualização de objetos do bunker (apenas autenticados)
DROP POLICY IF EXISTS bunker_update ON storage.objects;
CREATE POLICY bunker_update
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'bunker'
    AND auth.role() = 'authenticated'
  );

-- Exclusão de objetos do bunker (apenas autenticados)
DROP POLICY IF EXISTS bunker_delete ON storage.objects;
CREATE POLICY bunker_delete
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'bunker'
    AND auth.role() = 'authenticated'
  );
