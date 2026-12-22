import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const migrationPath = resolve(
  process.cwd(),
  'supabase/migrations/20261221140000_tenant_contact_channels.sql',
);
const migration = readFileSync(migrationPath, 'utf8');
const correctionMigration = readFileSync(
  resolve(
    process.cwd(),
    'supabase/migrations/20261222113711_tenant_contact_channels_utf8_correction.sql',
  ),
  'utf8',
);

describe('tenant contact channels migration', () => {
  it('creates a tenant-scoped channel directory and a safe public projection', () => {
    expect(migration).toMatch(
      /CREATE TABLE IF NOT EXISTS public\.tenant_contact_channels/i,
    );
    expect(migration).toMatch(
      /CREATE VIEW public\.public_tenant_contact_channels_v1/i,
    );
    expect(migration).toMatch(/security_invoker = true/i);
    expect(migration).toMatch(/UNIQUE \(tenant_id, address\)/i);
    expect(migration).not.toMatch(/email_messages.*address/i);
  });

  it('seeds the 19 public channels and two system senders without claiming transport verification', () => {
    expect(migration.match(/@jsempregos\.com\.br/g)?.length).toBe(21);
    expect(migration).toMatch(/transport_status[\s\S]*'unverified'/i);
    expect(migration).toMatch(/noreply@jsempregos\.com\.br/);
    expect(migration).toMatch(/notificacoes@jsempregos\.com\.br/);
    expect(migration).toMatch(/is_system_sender/);
  });

  it('does not expose system senders in the public view or grant anonymous table-wide access', () => {
    expect(migration).toMatch(
      /WHERE c\.is_public = true\s+AND c\.active = true/i,
    );
    expect(migration).toMatch(
      /GRANT SELECT\s*\(\s*tenant_id,\s*department_key,\s*address,\s*purpose,\s*is_public,\s*active\s*\)/i,
    );
    expect(migration).not.toMatch(
      /GRANT SELECT ON public\.tenant_contact_channels TO anon/i,
    );
  });

  it('contains an idempotent tenant-scoped UTF-8 correction for the eight affected purposes', () => {
    expect(correctionMigration).toMatch(/slug = 'js-empregos'/i);
    expect(correctionMigration).toMatch(/v_target_count <> 8/i);
    expect(correctionMigration).toMatch(
      /Administração e solicitações administrativas/,
    );
    expect(correctionMigration).toMatch(/Orçamentos, leads e propostas/);
    expect(correctionMigration).toMatch(/Contato público geral/);
    expect(correctionMigration).toMatch(/Governança e escalonamento/);
    expect(correctionMigration).toMatch(/Financeiro e cobrança/);
    expect(correctionMigration).toMatch(/Gestão e supervisão/);
    expect(correctionMigration).toMatch(/Contratos e jurídico/);
    expect(correctionMigration).toMatch(/Comunicação e conteúdo/);
    expect(correctionMigration).not.toMatch(/Ã/);
  });
});
