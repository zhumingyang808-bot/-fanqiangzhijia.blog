import fs from 'node:fs/promises';
import path from 'node:path';

const KEY = '33b83f26447fb4fd642d44d5e704753c';
const HOST = 'fanqiangzhijia.blog';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const SITEMAP_PATH = path.join(process.cwd(), 'dist-prod', 'sitemap-0.xml');

async function main() {
  const xml = await fs.readFile(SITEMAP_PATH, 'utf-8');
  const urls = (xml.match(/<loc>(https:\/\/[^<]+)<\/loc>/g) || []).map((t) =>
    t.replace(/<\/?loc>/g, '')
  );

  if (urls.length === 0) {
    throw new Error('No URLs found in dist-prod/sitemap-0.xml');
  }

  // 先检查线上验证文件是否已部署可读
  const keyCheck = await fetch(KEY_LOCATION).catch(() => null);
  if (!keyCheck || !keyCheck.ok) {
    console.error(`[indexnow] Key file not yet reachable at ${KEY_LOCATION} (status: ${keyCheck?.status ?? 'network error'}).`);
    console.error('[indexnow] Please deploy dist-prod/ to Cloudflare Pages first, then re-run: npm run indexnow');
    process.exit(1);
  }

  const payload = {
    host: HOST,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList: urls,
  };

  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });

  console.log(`[indexnow] Submitted ${urls.length} URLs -> HTTP ${res.status} ${res.statusText}`);
  if (!res.ok) {
    console.error(await res.text());
    process.exit(1);
  }
}

main();
