import type { CompanyFormData } from '../components/CompanyForm';
import type { CompanyCreateInput, CompanyUpdateInput } from '@/types/domain/company';

/**
 * Constrói o payload normalizado para criação/atualização de empresa a partir dos dados do formulário.
 * Único ponto de verdade para o mapeamento CompanyFormData -> CompanyCreateInput/UpdateInput.
 * Usado por EmpresaFormPage e EmpresaDetailPage para eliminar divergência de formato.
 */
export function buildCompanyPayload(formData: CompanyFormData): CompanyCreateInput {
  const address = {
    street: formData.address_street ?? undefined,
    city: formData.address_city ?? undefined,
    state: formData.address_state ?? undefined,
    zip: formData.address_zip ?? undefined,
  };
  const hasAddress = Object.values(address).some((v) => v !== undefined);

  return {
    name: formData.name,
    trading_name: formData.trading_name ?? null,
    legal_name: formData.legal_name ?? null,
    cnpj: formData.cnpj ?? null,
    status: formData.status,
    industry: formData.industry ?? null,
    email: formData.email ?? null,
    phone: formData.phone ?? null,
    website: formData.website ?? null,
    size: formData.size ?? null,
    description: formData.description ?? null,
    short_description: formData.short_description ?? null,
    address: hasAddress ? address : null,
  };
}

/**
 * Variante para atualização: omite campos undefined para PATCH parcial.
 * Mantém a mesma normalização de endereço e nullish coalescing.
 */
export function buildCompanyUpdatePayload(formData: Partial<CompanyFormData>): CompanyUpdateInput {
  const payload: CompanyUpdateInput = {};

  if (formData.name !== undefined) payload.name = formData.name;
  if (formData.trading_name !== undefined) payload.trading_name = formData.trading_name ?? null;
  if (formData.legal_name !== undefined) payload.legal_name = formData.legal_name ?? null;
  if (formData.cnpj !== undefined) payload.cnpj = formData.cnpj ?? null;
  if (formData.status !== undefined) payload.status = formData.status;
  if (formData.industry !== undefined) payload.industry = formData.industry ?? null;
  if (formData.email !== undefined) payload.email = formData.email ?? null;
  if (formData.phone !== undefined) payload.phone = formData.phone ?? null;
  if (formData.website !== undefined) payload.website = formData.website ?? null;
  if (formData.size !== undefined) payload.size = formData.size ?? null;
  if (formData.description !== undefined) payload.description = formData.description ?? null;
  if (formData.short_description !== undefined) payload.short_description = formData.short_description ?? null;

  // Endereço: só inclui se algum campo foi informado
  const addressFields = [
    formData.address_street,
    formData.address_city,
    formData.address_state,
    formData.address_zip,
  ];
  const hasAnyAddress = addressFields.some((v) => v !== undefined);
  if (hasAnyAddress) {
    payload.address = {
      street: formData.address_street ?? undefined,
      city: formData.address_city ?? undefined,
      state: formData.address_state ?? undefined,
      zip: formData.address_zip ?? undefined,
    } as Record<string, unknown>;
  }

  return payload;
}