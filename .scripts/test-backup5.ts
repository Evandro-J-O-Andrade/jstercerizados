import { readFileSync } from 'fs';
import { createClient } from '@supabase/supabase-js';

function loadEnvFile() {
  try {
    const contents = readFileSync('.env.local', 'utf-8');
    for (const line of contents.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const [key, ...rest] = trimmed.split('=');
      const val = rest
        .join('=')
        .trim()
        .replace(/^["']|["']$/g, '');
      if (!(key in process.env)) {
        process.env[key] = val;
      }
    }
  } catch {}
}
loadEnvFile();

const SERVICE_ROLE_KEY =
  process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!SERVICE_ROLE_KEY) {
  throw new Error(
    'Set SUPABASE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY in the local environment.',
  );
}
const c = createClient(process.env.VITE_SUPABASE_URL!, SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

async function main() {
  const tables = [
    'tenants',
    'people',
    'tenant_memberships',
    'companies',
    'candidates',
    'jobs',
    'applications',
  ];

  for (const table of tables) {
    const { data, error, count } = await c
      .from(table)
      .select('*', { count: 'exact', head: true });
    console.log(`${table}: ${count ?? 0} rows, error=${error?.message}`);
  }
}

main();
