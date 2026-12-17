import { execSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const PARENT = path.dirname(ROOT);

const ZIP_SOURCE = path.join(ROOT, 'fanqiangzhijia-blog-final-github-ready.zip');
const ZIP_STATIC = path.join(ROOT, 'fanqiangzhijia-blog-final-cloudflare-static.zip');
const ZIP_REPORTS = path.join(ROOT, 'fanqiangzhijia-blog-final-reports.zip');

async function cleanOld() {
  for (const f of [ZIP_SOURCE, ZIP_STATIC, ZIP_REPORTS]) {
    try { await fs.unlink(f); } catch {}
  }
}

async function main() {
  await cleanOld();

  // 1. fanqiangzhijia-blog-cloudflare-static.zip (根目录直接包含 index.html, robots.txt, sitemap-index.xml, 404.html)
  console.log('[package] Creating fanqiangzhijia-blog-cloudflare-static.zip ...');
  execSync(
    `powershell -NoProfile -Command "Compress-Archive -Path 'dist-prod\\*' -DestinationPath '${ZIP_STATIC}' -Force"`,
    { stdio: 'inherit' }
  );

  // 2. fanqiangzhijia-blog-reports.zip (包含 reports/)
  console.log('[package] Creating fanqiangzhijia-blog-reports.zip ...');
  execSync(
    `powershell -NoProfile -Command "Compress-Archive -Path 'reports\\*' -DestinationPath '${ZIP_REPORTS}' -Force"`,
    { stdio: 'inherit' }
  );

  // 3. fanqiangzhijia-blog-github-ready.zip (源码包根目录直接包含 package.json, src/, public/, assets/, scripts/, 等，排除 node_modules/dist/dist-prod/.astro/reports/*.zip)
  console.log('[package] Creating fanqiangzhijia-blog-github-ready.zip ...');
  const stageDir = path.join(PARENT, '_fqzj_stage_source');
  await fs.rm(stageDir, { recursive: true, force: true });
  await fs.mkdir(stageDir, { recursive: true });

  const itemsToCopy = [
    'package.json',
    'package-lock.json',
    'astro.config.mjs',
    'tsconfig.json',
    '.node-version',
    '.gitignore',
    'src',
    'public',
    'assets',
    'scripts',
  ];
  for (const item of itemsToCopy) {
    const src = path.join(ROOT, item);
    const dst = path.join(stageDir, item);
    await fs.cp(src, dst, { recursive: true });
  }

  execSync(
    `powershell -NoProfile -Command "Compress-Archive -Path '${stageDir}\\*' -DestinationPath '${ZIP_SOURCE}' -Force"`,
    { stdio: 'inherit' }
  );
  await fs.rm(stageDir, { recursive: true, force: true });

  for (const f of [ZIP_SOURCE, ZIP_STATIC, ZIP_REPORTS]) {
    const st = await fs.stat(f);
    console.log(`[package] ${path.basename(f)}: ${(st.size / (1024 * 1024)).toFixed(2)} MB`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
