import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const targetDir = process.argv[2] || 'dist';
const absTarget = path.resolve(process.cwd(), targetDir);

if (!fs.existsSync(absTarget)) {
  console.error(`[pagefind] Target directory does not exist: ${absTarget}`);
  process.exit(1);
}

console.log(`[pagefind] Indexing ${absTarget} ...`);
execSync(`npx pagefind --site "${targetDir}" --output-subdir pagefind`, {
  stdio: 'inherit',
});
console.log(`[pagefind] Done indexing ${targetDir}/pagefind`);
