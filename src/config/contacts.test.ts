import { describe, expect, it } from 'vitest';
import { CONTACTS } from './contacts';

describe('CONTACTS', () => {
  it('uses the official selection address', () => {
    expect(CONTACTS.selectionEmail).toBe('selecao@jsempregos.com.br');
  });
});
