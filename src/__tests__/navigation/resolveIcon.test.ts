import { describe, it, expect } from 'vitest';
import { resolveIcon } from '@/utils/navigation-icons';
import { Home, Briefcase, Bell, LayoutGrid } from 'lucide-react';

describe('resolveIcon', () => {
  it('resolve nome conhecido para componente lucide', () => {
    expect(resolveIcon('Home')).toBe(Home);
    expect(resolveIcon('Briefcase')).toBe(Briefcase);
    expect(resolveIcon('Bell')).toBe(Bell);
  });

  it('usa LayoutGrid como fallback para nome desconhecido', () => {
    // Decisão de 2026-11-11: um ícone desconhecido NÃO pode ser representado
    // como "Home" (página inicial), para não confundir falha de cadastro com
    // navegação de início. Fallback neutro: LayoutGrid.
    expect(resolveIcon('NaoExiste')).toBe(LayoutGrid);
    expect(resolveIcon('')).toBe(LayoutGrid);
    expect(resolveIcon('NaoExiste')).not.toBe(Home);
  });
});
