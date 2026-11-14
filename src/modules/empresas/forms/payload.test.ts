import { describe, it, expect } from 'vitest';
import { buildCompanyPayload, buildCompanyUpdatePayload } from '@/modules/empresas/forms/payload';
import type { CompanyFormData } from '@/modules/empresas/components/CompanyForm';

describe('buildCompanyPayload', () => {
  const baseFormData: CompanyFormData = {
    name: 'Empresa Teste',
    trading_name: 'Teste',
    legal_name: 'Empresa Teste LTDA',
    cnpj: '00.000.000/0001-00',
    status: 'active',
    industry: 'tecnologia',
    email: 'contato@teste.com',
    phone: '(11) 99999-9999',
    website: 'https://teste.com',
    size: 'small',
    description: 'Descrição completa',
    short_description: 'Resumo',
    address_street: 'Rua A, 123',
    address_city: 'São Paulo',
    address_state: 'SP',
    address_zip: '01000-000',
  };

  it('constrói payload completo com todos os campos preenchidos', () => {
    const payload = buildCompanyPayload(baseFormData);

    expect(payload.name).toBe('Empresa Teste');
    expect(payload.trading_name).toBe('Teste');
    expect(payload.legal_name).toBe('Empresa Teste LTDA');
    expect(payload.cnpj).toBe('00.000.000/0001-00');
    expect(payload.status).toBe('active');
    expect(payload.industry).toBe('tecnologia');
    expect(payload.email).toBe('contato@teste.com');
    expect(payload.phone).toBe('(11) 99999-9999');
    expect(payload.website).toBe('https://teste.com');
    expect(payload.size).toBe('small');
    expect(payload.description).toBe('Descrição completa');
    expect(payload.short_description).toBe('Resumo');
    expect(payload.address).toEqual({
      street: 'Rua A, 123',
      city: 'São Paulo',
      state: 'SP',
      zip: '01000-000',
    });
  });

  it('normaliza campos null/undefined para null no payload', () => {
    const formData: CompanyFormData = {
      ...baseFormData,
      trading_name: null,
      legal_name: null,
      cnpj: null,
      industry: null,
      email: null,
      phone: null,
      website: null,
      size: null,
      description: null,
      short_description: null,
      address_street: null,
      address_city: null,
      address_state: null,
      address_zip: null,
    };

    const payload = buildCompanyPayload(formData);

    expect(payload.trading_name).toBeNull();
    expect(payload.legal_name).toBeNull();
    expect(payload.cnpj).toBeNull();
    expect(payload.industry).toBeNull();
    expect(payload.email).toBeNull();
    expect(payload.phone).toBeNull();
    expect(payload.website).toBeNull();
    expect(payload.size).toBeNull();
    expect(payload.description).toBeNull();
    expect(payload.short_description).toBeNull();
    expect(payload.address).toBeNull();
  });

  it('define address como null quando nenhum campo de endereço preenchido', () => {
    const formData: CompanyFormData = {
      ...baseFormData,
      address_street: null,
      address_city: null,
      address_state: null,
      address_zip: null,
    };

    const payload = buildCompanyPayload(formData);
    expect(payload.address).toBeNull();
  });

  it('inclui address quando pelo menos um campo de endereço preenchido', () => {
    const formData: CompanyFormData = {
      ...baseFormData,
      address_street: 'Rua B, 456',
      address_city: null,
      address_state: null,
      address_zip: null,
    };

    const payload = buildCompanyPayload(formData);
    expect(payload.address).toEqual({
      street: 'Rua B, 456',
      city: undefined,
      state: undefined,
      zip: undefined,
    });
  });

  it('mantém status obrigatório', () => {
    const formData: CompanyFormData = {
      ...baseFormData,
      status: 'inactive',
    };

    const payload = buildCompanyPayload(formData);
    expect(payload.status).toBe('inactive');
  });
});

describe('buildCompanyUpdatePayload', () => {
  it('inclui apenas campos definidos (não undefined)', () => {
    const partialData = {
      name: 'Novo Nome',
      status: 'inactive' as const,
      // trading_name não incluído = undefined
    };

    const payload = buildCompanyUpdatePayload(partialData);

    expect(payload.name).toBe('Novo Nome');
    expect(payload.status).toBe('inactive');
    expect(payload.trading_name).toBeUndefined();
    expect(payload.legal_name).toBeUndefined();
  });

  it('normaliza campos explicitamente null para null', () => {
    const partialData = {
      trading_name: null,
      legal_name: 'Nova Razão',
      cnpj: null,
    };

    const payload = buildCompanyUpdatePayload(partialData);

    expect(payload.trading_name).toBeNull();
    expect(payload.legal_name).toBe('Nova Razão');
    expect(payload.cnpj).toBeNull();
  });

  it('inclui address quando algum campo de endereço definido', () => {
    const partialData = {
      address_street: 'Rua Nova',
      address_city: undefined,
      address_state: undefined,
      address_zip: undefined,
    };

    const payload = buildCompanyUpdatePayload(partialData);

    expect(payload.address).toEqual({
      street: 'Rua Nova',
      city: undefined,
      state: undefined,
      zip: undefined,
    });
  });

  it('não inclui address quando todos campos de endereço undefined', () => {
    const partialData = {
      address_street: undefined,
      address_city: undefined,
      address_state: undefined,
      address_zip: undefined,
    };

    const payload = buildCompanyUpdatePayload(partialData);
    expect(payload.address).toBeUndefined();
  });

  it('retorna payload vazio quando nenhum campo informado', () => {
    const payload = buildCompanyUpdatePayload({});
    expect(Object.keys(payload)).toHaveLength(0);
  });
});