import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const source = readFileSync(
  resolve(process.cwd(), 'src/pages/Clientes.tsx'),
  'utf8',
);

describe('Clientes database-driven contract', () => {
  it('does not use the mock client catalog as an operational fallback', () => {
    expect(source).not.toContain('@/mock/clients');
    expect(source).not.toContain('CLIENTS_LIST');
  });
});
