/**
 * Contrato dos assets editoriais do portal de vagas.
 *
 * O pacote visual (JSE_VAGAS_EDITORIAL_CMS_PACOTE_V1) só está "integrado" se
 * os arquivos existirem em `public/` e forem os mesmos referenciados pelo
 * resolver de mídia. Este teste falha quando um caminho é renomeado, removido
 * ou quando a resolução passa a apontar para um arquivo inexistente.
 */
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  VACANCY_PORTAL_BANNER,
  resolveVacancyPhoto,
} from '@/components/vagas/vacancyPhotos';
import { resolveVacancyVisual } from '@/components/vagas/vacancyVisual';

const ROOT = process.cwd();

const PACKAGE_ASSETS = [
  '/images/vagas/institucional/banner-vagas-profissionais-sem-texto.webp',
  '/images/vagas/auxiliar-de-laminacao-poa-2026-11/banner-auxiliar-de-laminacao-poa-2026-11.webp',
  '/images/vagas/auxiliar-de-laminacao/card-auxiliar-de-laminacao.webp',
  '/images/vagas/recrutamento-selecao/card-recrutamento-selecao.webp',
  '/images/vagas/facilities-limpeza/card-facilities-limpeza.webp',
  '/images/vagas/gestao-operacional/card-gestao-operacional.webp',
  '/images/vagas/portaria-controle-acesso/card-portaria-controle-acesso.webp',
] as const;

function publicFile(url: string): string {
  return path.join(ROOT, 'public', url.replace(/^\//, ''));
}

describe('assets do pacote editorial de vagas', () => {
  it.each(PACKAGE_ASSETS)('existe no projeto: %s', (asset) => {
    const file = publicFile(asset);
    expect(existsSync(file), `asset ausente: ${asset}`).toBe(true);
    expect(statSync(file).size).toBeGreaterThan(1000);
  });

  it('o banner do portal é exatamente o banner institucional do pacote', () => {
    expect(VACANCY_PORTAL_BANNER).toBe(PACKAGE_ASSETS[0]);
  });

  it('a vaga publicada de laminação renderiza a foto do pacote', () => {
    const visual = resolveVacancyVisual({
      title: 'Auxiliar de Laminação',
      area: 'Produção / Laminação',
      slug: 'auxiliar-de-laminacao-poa-2026-11',
    });

    expect(visual.imageUrl).toBe(PACKAGE_ASSETS[1]);
    expect(existsSync(publicFile(visual.imageUrl!))).toBe(true);
  });

  it('cada categoria mapeada aponta para um arquivo real', () => {
    for (const category of [
      'industria',
      'rh',
      'facilities',
      'gestao',
      'portaria',
    ]) {
      const { photo } = resolveVacancyPhoto({ category });
      expect(photo, `categoria sem foto: ${category}`).not.toBeNull();
      expect(
        existsSync(publicFile(photo!.src)),
        `arquivo ausente: ${photo!.src}`,
      ).toBe(true);
    }
  });

  it('arte promocional da vaga não substitui a fotografia editorial', () => {
    const visual = resolveVacancyVisual({
      title: 'Auxiliar de Laminação',
      slug: 'auxiliar-de-laminacao-poa-2026-11',
      // `imagemUrl` do cartaz é descartada no mapper; aqui simulamos o resultado.
      jobImageUrl: null,
    });

    expect(visual.imageUrl).not.toMatch(/\.jpe?g$/i);
    expect(visual.imageUrl).toMatch(/\.webp$/i);
  });
});
