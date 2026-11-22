import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Contrato de idempotência do handoff público (P1-INT-010).
 *
 * POR QUE ESTE ARQUIVO VIVE AQUI E NÃO JUNTO DA EDGE FUNCTION:
 * vitest.config.ts exclui a pasta supabase, portanto os arquivos
 * index.test.ts dentro de supabase/functions nunca são executados pelo
 * runner de testes do projeto.
 * Este teste lê o fonte da Edge Function e da migration como artefatos e verifica
 * o contrato entre eles — que é exatamente onde a deriva acontece (ex.: a função
 * passar a esperar um status que a migration não devolve).
 *
 * LIMITAÇÃO DECLARADA: são asserções de contrato sobre o fonte, não execução da
 * função (Deno). Elas provam alinhamento entre migration, Edge Function e as
 * regras de negócio; não provam comportamento em runtime.
 */

const FN_PATH = resolve(
  import.meta.dirname,
  '../../../supabase/functions/handoff/index.ts',
);
const MIGRATION_PATH = resolve(
  import.meta.dirname,
  '../../../supabase/migrations/20261113000001_handoff_idempotency.sql',
);

const fn = readFileSync(FN_PATH, 'utf8');
const migration = readFileSync(MIGRATION_PATH, 'utf8');

describe('handoff — contrato de idempotência', () => {
  it('Edge Function chama as RPCs que a migration cria', () => {
    expect(fn).toMatch(/claim_handoff_idempotency/);
    expect(fn).toMatch(/complete_handoff_idempotency/);
    expect(migration).toMatch(
      /create or replace function public\.claim_handoff_idempotency/,
    );
    expect(migration).toMatch(
      /create or replace function public\.complete_handoff_idempotency/,
    );
  });

  it('claim devolve exatamente os quatro status que a função trata', () => {
    expect(fn).toMatch(
      /type ClaimStatus = 'claimed' \| 'duplicate' \| 'in_flight' \| 'stale'/,
    );
    const claimStatus = migration.slice(
      migration.indexOf('claim_handoff_idempotency'),
      migration.indexOf('complete_handoff_idempotency'),
    );
    for (const status of ['claimed', 'duplicate', 'in_flight', 'stale']) {
      expect(claimStatus).toContain(status);
    }
  });

  it('duplicate responde 200 deduplicado e não reenvia ao n8n', () => {
    const branch = fn.slice(fn.indexOf("claim === 'duplicate'"));
    expect(branch.slice(0, 200)).toMatch(/code:\s*'duplicate',\s*deduplicated:\s*true/);
    // O retorno precisa vir antes da chamada ao postToN8n.
    expect(branch.indexOf('return json')).toBeLessThan(
      branch.indexOf('postToN8n'),
    );
  });

  it('in_flight responde 502 e nunca é confundido com sucesso', () => {
    const branch = fn.slice(fn.indexOf("claim === 'in_flight'"));
    expect(branch.slice(0, 300)).toMatch(/code:\s*'upstream_error'/);
    expect(branch.slice(0, 300)).toMatch(/502/);
    // Nunca devolver 200 para um envio em processamento.
    expect(branch.slice(0, 300)).not.toMatch(/,\s*200,/);
  });

  it('stale não é tratado como duplicado (reenvio precisa ser permitido)', () => {
    // Se `stale` caísse no ramo de duplicidade, o cliente receberia sucesso
    // para um handoff que falhou.
    expect(fn).not.toMatch(/claim === 'stale'/);
    expect(fn).not.toMatch(/'duplicate'\s*\|\s*'in_flight'\s*\|\s*'stale'\)\s*\{\s*return/);
  });

  it('falha de entrega nunca retorna code duplicate', () => {
    const failure = fn.slice(fn.indexOf('code: result.ok'));
    expect(failure).toContain(`result.ok ? 'ok' : 'upstream_error'`);
    expect(failure).not.toContain("'duplicate'");
  });

  it('falha ao reivindicar idempotência degrada para envio sem deduplicação', () => {
    // O store é obrigatório para o formulário público não parar, mas a falha
    // precisa ser visível no log — nunca silenciosa.
    expect(fn).toMatch(/falha ao reivindicar idempotência/);
    expect(fn).toMatch(/console\.warn/);
  });

  it('gera idempotencyKey quando o cliente não envia', () => {
    expect(fn).toMatch(/function idempotencyKey\(\)/);
    expect(fn).toMatch(/crypto\.randomUUID\(\)/);
    // Fallback explícito: ausência de chave do cliente vira chave nova.
    expect(fn).toMatch(/:\s*idempotencyKey\(\)/);
  });
});

describe('handoff — isolamento de segredos', () => {
  it('service_role só existe no servidor da Edge Function', () => {
    expect(fn).toMatch(/SUPABASE_SERVICE_ROLE_KEY/);
    expect(fn).not.toMatch(/VITE_SUPABASE_SERVICE_ROLE_KEY/);
    expect(fn).not.toMatch(/import\.meta\.env/);
  });

  it('nunca lê o cliente Supabase do browser', () => {
    expect(fn).not.toMatch(/createClient\(/);
    expect(fn).not.toMatch(/@supabase\/supabase-js/);
  });

  it('RPCs de idempotência são exclusivas do service_role', () => {
    expect(migration).toMatch(
      /revoke all on function public\.claim_handoff_idempotency\([^)]*\) from public, anon, authenticated/,
    );
    expect(migration).toMatch(
      /grant execute on function public\.claim_handoff_idempotency\([^)]*\) to service_role/,
    );
    expect(migration).toMatch(
      /revoke all on function public\.complete_handoff_idempotency\([^)]*\) from public, anon, authenticated/,
    );
    expect(migration).toMatch(
      /grant execute on function public\.complete_handoff_idempotency\([^)]*\) to service_role/,
    );
  });

  it('tabela de idempotência tem RLS habilitado', () => {
    expect(migration).toMatch(
      /alter table public\.handoff_idempotency enable row level security/,
    );
  });
});

describe('handoff — regras de migration', () => {
  it('não usa BEGIN/COMMIT/ROLLBACK como controle de transação', () => {
    // O runner já abre transação: o BEGIN é ignorado e o ROLLBACK aborta a
    // transação do runner, deixando a migration registrada como aplicada sem
    // efeito. `begin` sem ponto-e-vírgula é corpo de função plpgsql, não
    // controle de transação, e por isso não conta aqui.
    expect(migration).not.toMatch(/^\s*begin\s*;/im);
    expect(migration).not.toMatch(/^\s*commit\s*;/im);
    expect(migration).not.toMatch(/^\s*rollback\s*;/im);
  });

  it('índices são idempotentes', () => {
    expect(migration).toMatch(/create index if not exists/);
  });

  it('LACUNA CONHECIDA: criação de tabela não é idempotente', () => {
    // Achado de P1-INT-010: a migration usa `create table` sem `if not exists`.
    // Reexecução falharia. Correção é do db-architect (dono de migrations) —
    // este teste apenas impede que o achado seja esquecido em silêncio.
    expect(migration).toMatch(/create table public\.handoff_idempotency \(/);
    expect(migration).not.toMatch(/create table if not exists/);
  });
});