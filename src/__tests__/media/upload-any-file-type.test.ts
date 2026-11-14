/**
 * Regressão: upload deve aceitar QUALQUER formato de arquivo.
 *
 * Decisão de produto (J&S): o Bunker, as mídias e o avatar aceitam imagens,
 * documentos e arquivos em geral. O único critério de rejeição é o tamanho.
 * Nenhum ponto da cadeia pode reintroduzir allowlist de MIME/extensão — foi isso
 * que quebrou o upload de `mistral.webp` com "non-2xx status code".
 *
 * O teste é estático (sobre o código-fonte) de propósito: a decisão é
 * arquitetural e precisa valer em qualquer ambiente, sem depender de rede.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = process.cwd();

function ler(caminhoRelativo: string): string {
  return readFileSync(resolve(ROOT, caminhoRelativo), 'utf8');
}

/** Padrões que indicam volta da restrição por tipo. */
const ALLOWLIST_PADROES = [
  /ALLOWED_IMAGE_MIME_TYPES/,
  /ALLOWED_DOC_MIME_TYPES/,
  /allowedMimes/,
  /INVALID_MIME_TYPE/,
  /Formato não suportado/,
];

describe('upload de arquivos — qualquer formato é aceito', () => {
  it('Edge Function media-upload não restringe MIME nem extensão', () => {
    const codigo = ler('supabase/functions/media-upload/index.ts');

    for (const padrao of ALLOWLIST_PADROES) {
      expect(codigo).not.toMatch(padrao);
    }
  });

  it('Edge Function mantém o limite de tamanho', () => {
    const codigo = ler('supabase/functions/media-upload/index.ts');

    expect(codigo).toMatch(/MAX_FILE_SIZE_BYTES/);
    expect(codigo).toMatch(/FILE_TOO_LARGE/);
  });

  it('Edge Function não rejeita por magic bytes (apenas diagnostica)', () => {
    const codigo = ler('supabase/functions/media-upload/index.ts');

    // O bloco de resposta INVALID_FILE_CONTENT foi o que bloqueava formatos
    // válidos cujo conteúdo não batia com o MIME declarado.
    expect(codigo).not.toMatch(/INVALID_FILE_CONTENT/);
    expect(codigo).toMatch(/console\.warn/);
  });

  it('cliente não restringe por allowlist de MIME', () => {
    const arquivos = [
      'src/hooks/useMediaUpload.ts',
      'src/components/media/MediaUploader.tsx',
      'src/components/media/DropZone.tsx',
      'src/modules/candidato/components/candidate/AvatarUpload.tsx',
      'src/repositories/media-assets.repository.ts',
    ];

    for (const arquivo of arquivos) {
      const codigo = ler(arquivo);
      for (const padrao of ALLOWLIST_PADROES) {
        expect(codigo, `${arquivo} não pode conter ${padrao}`).not.toMatch(padrao);
      }
    }
  });

  it('seletores de arquivo não restringem a extensões de imagem', () => {
    const arquivos = [
      'src/components/media/MediaUploader.tsx',
      'src/components/media/DropZone.tsx',
      'src/modules/candidato/components/candidate/AvatarUpload.tsx',
    ];

    for (const arquivo of arquivos) {
      const codigo = ler(arquivo);
      expect(codigo, `${arquivo} não pode fixar accept de imagens`).not.toMatch(
        /accept\s*=\s*['"]image\//,
      );
    }
  });

  it('mantém o limite de tamanho no cliente', () => {
    expect(ler('src/hooks/useMediaUpload.ts')).toMatch(/maxSizeMB/);
    expect(ler('src/components/media/MediaUploader.tsx')).toMatch(/maxSizeMB/);
    expect(
      ler('src/modules/candidato/components/candidate/AvatarUpload.tsx'),
    ).toMatch(/MAX_FILE_SIZE/);
  });

  it('Preview trata arquivo que não é imagem sem quebrar', () => {
    const codigo = ler('src/components/media/Preview.tsx');

    expect(codigo).toMatch(/startsWith\(['"]image\//);
    expect(codigo).toMatch(/FileText/);
  });
});