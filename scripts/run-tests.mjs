import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const vitestCli = resolve(projectRoot, 'node_modules/vitest/vitest.mjs');
const nodeTests = [
  'scripts/cms-seo-p0-contract.test.mjs',
  'scripts/prerender-public-seo.test.mjs',
  'scripts/seo-rebuild-auth.test.mjs',
];

function run(label, args) {
  console.log(`\n> ${label}`);
  const result = spawnSync(process.execPath, args, {
    cwd: projectRoot,
    env: process.env,
    stdio: 'inherit',
  });

  if (result.error) {
    console.error(result.error.message);
    return 1;
  }
  return result.status ?? 1;
}

const vitestStatus = run('vitest run', [vitestCli, 'run', ...process.argv.slice(2)]);
const nodeStatus = run('node --test', ['--test', ...nodeTests]);

process.exitCode = vitestStatus === 0 && nodeStatus === 0 ? 0 : 1;
