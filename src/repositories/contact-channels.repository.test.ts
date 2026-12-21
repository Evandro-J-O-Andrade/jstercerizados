import { describe, expect, it, vi } from 'vitest';
import { ContactChannelsRepository } from './contact-channels.repository';

describe('ContactChannelsRepository', () => {
  it('reads only the public contact projection', async () => {
    const query = {
      select: vi.fn(() => query),
      order: vi.fn(async () => ({
        data: [
          {
            department_key: 'comercial',
            address: 'comercial@jsempregos.com.br',
            purpose: 'Orçamentos',
          },
        ],
        error: null,
      })),
    };
    const supabase = { from: vi.fn(() => query) };
    const repository = new ContactChannelsRepository(supabase as never);

    const result = await repository.listPublic();

    expect(supabase.from).toHaveBeenCalledWith(
      'public_tenant_contact_channels_v1',
    );
    expect(query.select).toHaveBeenCalledWith('department_key,address,purpose');
    expect(result).toEqual([
      {
        departmentKey: 'comercial',
        address: 'comercial@jsempregos.com.br',
        purpose: 'Orçamentos',
      },
    ]);
  });
});
