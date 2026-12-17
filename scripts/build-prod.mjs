import { execSync } from 'node:child_process';

const env = {
  ...process.env,
  PUBLIC_INDEXABLE: 'true',
  ASTRO_TELEMETRY_DISABLED: '1',
};

console.log('[build:prod] Building production output into dist-prod/ ...');
execSync('npx astro build', { stdio: 'inherit', env });
execSync('node scripts/run-pagefind.mjs dist-prod', { stdio: 'inherit', env });
console.log('[build:prod] Production build and Pagefind complete.');
