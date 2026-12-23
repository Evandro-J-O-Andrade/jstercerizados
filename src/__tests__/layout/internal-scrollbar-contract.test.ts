import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('internal scroll surfaces', () => {
  it('covers every Tailwind overflow utility with the shared hidden-scrollbar contract', () => {
    const stylesheet = readFileSync('src/styles/index.css', 'utf8');
    const selectors = [
      "[class~='overflow-auto']",
      "[class~='overflow-scroll']",
      "[class~='overflow-x-auto']",
      "[class~='overflow-x-scroll']",
      "[class~='overflow-y-auto']",
      "[class~='overflow-y-scroll']",
    ];

    for (const selector of selectors) {
      expect(stylesheet).toContain(selector);
    }
  });

  it('keeps the primary shell surfaces explicitly opt-in for readability', () => {
    for (const file of [
      'src/shell/AdminShell.tsx',
      'src/components/navigation/ContextualCellSidebar.tsx',
    ]) {
      expect(readFileSync(file, 'utf8')).toContain('scrollbar-hide');
    }
  });
});
