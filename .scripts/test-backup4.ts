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
  // Try pg_catalog
  const tables = ['pg_tables', 'pg_class', 'pg_index', 'pg_description'];
  for (const t of tables) {
    try {
      const { data, error } = await c.from(t).select('*').limit(1);
      console.log(`\n${t}:`, error?.message || `OK (${data?.length} rows)`);
    } catch (e) {
      console.log(`\n${t}: EXCEPTION - ${(e as Error).message}`);
    }
  }
}

main();
