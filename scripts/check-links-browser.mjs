import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { BRANDS } from '../src/data/brands.ts';

const targets = [...BRANDS.slice(0, 6), BRANDS.find((b) => b.id === 'wuyoulianjie')].filter(Boolean);

async function main() {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
  });
  const results = [];
  try {
    const context = await browser.newContext();
    const page = await context.newPage();

    for (const b of targets) {
      const codeMatch = b.affiliateUrl.match(/code=([^&#]+)/i);
      const expectedCode = codeMatch ? codeMatch[1] : '';
      try {
        const resp = await page.goto(b.affiliateUrl, { waitUntil: 'domcontentloaded', timeout: 15000 });
        await page.waitForTimeout(1500);
        const finalUrl = page.url();
        const title = await page.title();
        const status = resp ? resp.status() : 0;
        const codeInFinalUrl = expectedCode ? finalUrl.includes(expectedCode) : true;
        results.push({
          rank: b.rank,
          id: b.id,
          name: b.name,
          originalUrl: b.affiliateUrl,
          expectedCode,
          status,
          finalUrl,
          title,
          codeInFinalUrl,
          error: null,
        });
        console.log(`[browser-link] #${b.rank} ${b.name}: HTTP ${status} | codePreserved=${codeInFinalUrl} | title="${title}" | final=${finalUrl}`);
      } catch (err) {
        results.push({
          rank: b.rank,
          id: b.id,
          name: b.name,
          originalUrl: b.affiliateUrl,
          expectedCode,
          status: 0,
          finalUrl: null,
          title: null,
          codeInFinalUrl: false,
          error: err.message.split('\n')[0],
        });
        console.log(`[browser-link] #${b.rank} ${b.name}: ERROR - ${err.message.split('\n')[0]}`);
      }
    }
    await fs.writeFile(
      path.join(process.cwd(), 'reports', 'top6-browser-link-check.json'),
      JSON.stringify({ checkedAt: new Date().toISOString(), results }, null, 2),
      'utf-8'
    );
  } finally {
    await browser.close();
  }
}

main();
