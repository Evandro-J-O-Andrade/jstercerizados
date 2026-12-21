import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const sqlPath = resolve(here, '..', 'supabase', 'proposals', '20261217093000_cms_seo_p0_consolidated.sql');
const sql = await readFile(sqlPath, 'utf8');
const normalized = sql.toLowerCase();

const count = (value) => (normalized.match(new RegExp(value, 'g')) ?? []).length;

assert.equal(count('\\bbegin\\s*;'), 1, 'the proposal must have one BEGIN');
assert.equal(count('\\bcommit\\s*;'), 1, 'the proposal must have one COMMIT');
assert.match(normalized, /content_kind/);
assert.match(normalized, /content_kind in \('article', 'news'\)/);
assert.match(normalized, /blog_posts\.contains unclassified rows|contains unclassified rows/);
assert.match(normalized, /public\.user_has_permission\(auth\.uid\(\)/);
assert.match(normalized, /public\.is_tenant_member\(/);
assert.match(normalized, /public\.current_person_id\(\)/);
assert.match(normalized, /public\.domain_event_emit\(/);
assert.match(normalized, /list_public_courses/);
assert.match(normalized, /c\.published_at is not null/);
assert.match(normalized, /c\.published_at <= now\(\)/);
assert.match(normalized, /t\.status = 'active'/);
assert.match(normalized, /to anon, authenticated/);
assert.match(normalized, /for insert/);
assert.match(normalized, /for update/);
assert.match(normalized, /for delete/);

for (const forbidden of [
  'service_role',
  'drop table',
  'truncate',
  'delete from',
  '20261217075224',
  '20261217075247',
]) {
  assert.equal(normalized.includes(forbidden), false, `forbidden operation/reference: ${forbidden}`);
}

assert.equal(normalized.includes('supabase_access_token'), false);
assert.equal(normalized.includes('client_secret'), false);

console.log('CMS/SEO P0 SQL contract: PASS');
