import fs from 'node:fs/promises';
import path from 'node:path';
import { BRANDS } from '../src/data/brands.ts';

async function checkUrl(b) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(b.affiliateUrl, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });
    const text = await res.text();
    const hasErrorTitle = /404|not found|error|blocked|cloudflare/i.test(text.slice(0, 1500));
    const finalUrl = res.url || b.affiliateUrl;
    const codeMatch = b.affiliateUrl.match(/code=([^&#]+)/i);
    const codeVal = codeMatch ? codeMatch[1] : '';
    const codePreserved = codeVal ? finalUrl.includes(codeVal) : true;
    return {
      rank: b.rank,
      id: b.id,
      name: b.name,
      originalUrl: b.affiliateUrl,
      status: res.status,
      ok: res.ok,
      finalUrl,
      codePreserved,
      hasErrorHint: res.status >= 400 || hasErrorTitle,
    };
  } catch (err) {
    return {
      rank: b.rank,
      id: b.id,
      name: b.name,
      originalUrl: b.affiliateUrl,
      status: 0,
      ok: false,
      finalUrl: b.affiliateUrl,
      codePreserved: true,
      hasErrorHint: true,
      error: err.name === 'AbortError' ? 'Timeout (10s)' : err.message,
    };
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  const results = [];
  for (const b of BRANDS) {
    const r = await checkUrl(b);
    results.push(r);
    console.log(`[link] #${r.rank} ${r.name}: HTTP ${r.status} | codePreserved=${r.codePreserved} | ${r.error || r.finalUrl}`);
  }
  await fs.mkdir(path.join(process.cwd(), 'reports'), { recursive: true });
  await fs.writeFile(
    path.join(process.cwd(), 'reports', 'affiliate-link-check.json'),
    JSON.stringify({ checkedAt: new Date().toISOString(), total: results.length, results }, null, 2),
    'utf-8'
  );
}

main();
