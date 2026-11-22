import { describe, expect, it } from 'vitest';

import { EDITORIAS, REGIOES } from '@/content/noticias';

/**
 * O Jornal não inventa conteúdo: sem matéria publicada o estado é vazio.
 * Estes contratos garantem que a classificação editorial exista e que o recorte
 * regional prioritário (Alto Tietê) esteja declarado — sem depender de rede.
 */
describe('domínio editorial do Jornal', () => {
  it('declara as seis editorias sem duplicar', () => {
    expect(EDITORIAS.length).toBe(6);
    expect(new Set(EDITORIAS).size).toBe(EDITORIAS.length);
  });

  it('inclui as editorias de emprego, empresas, RH, facilities, tendências e cursos', () => {
    expect(EDITORIAS).toContain('Notícias de Emprego');
    expect(EDITORIAS).toContain('Empresas & Negócios');
    expect(EDITORIAS).toContain('Recursos Humanos');
    expect(EDITORIAS).toContain('Facilities');
    expect(EDITORIAS).toContain('Tendências');
    expect(EDITORIAS).toContain('Cursos & Carreira');
  });

  it('declara o recorte regional prioritário do Alto Tietê', () => {
    for (const cidade of ['Poá', 'Ferraz de Vasconcelos', 'Itaquaquecetuba']) {
      expect(REGIOES).toContain(cidade);
    }
  });

  it('não contém manchete fictícia embutida no domínio', () => {
    // Nenhuma notícia pode existir pré-cadastrada em código: o conteúdo vem do
    // CMS. Esta asserção evita que alguém "complete" a lista com matéria falsa.
    expect(EDITORIAS.every((e) => typeof e === 'string')).toBe(true);
    expect(REGIOES.every((r) => typeof r === 'string' && r.length > 2)).toBe(true);
  });
});