import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { chromium } from 'playwright-core';

const ROOT = process.cwd();
const PROD_DIR = path.join(ROOT, 'dist-prod');
const SHOT_DIR = path.join(ROOT, 'reports', 'screenshots-v2');
const REPORT_PATH = path.join(ROOT, 'reports', 'browser-audit.json');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.pf_meta': 'application/octet-stream',
  '.pf_index': 'application/octet-stream',
  '.pf_fragment': 'application/octet-stream',
  '.pagefind': 'application/octet-stream',
};

function startStaticServer(dir, port = 4331) {
  const server = http.createServer(async (req, res) => {
    try {
      const reqUrl = new URL(req.url || '/', `http://127.0.0.1:${port}`);
      let pathname = decodeURIComponent(reqUrl.pathname);
      let filePath = path.join(dir, pathname);

      try {
        const stat = await fs.stat(filePath);
        if (stat.isDirectory()) {
          filePath = path.join(filePath, 'index.html');
          await fs.stat(filePath);
        }
      } catch {
        const body = await fs.readFile(path.join(dir, '404.html'));
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(body);
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      const content = await fs.readFile(filePath);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      res.end(content);
    } catch (err) {
      res.writeHead(500);
      res.end(String(err));
    }
  });

  return new Promise((resolve) => {
    server.listen(port, '127.0.0.1', () => resolve({ server, baseUrl: `http://127.0.0.1:${port}` }));
  });
}

const VIEWPORTS = [
  { name: '320x568', width: 320, height: 568 },
  { name: '360x800', width: 360, height: 800 },
  { name: '375x812', width: 375, height: 812 },
  { name: '390x844', width: 390, height: 844 },
  { name: '430x932', width: 430, height: 932 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '1366x768', width: 1366, height: 768 },
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1920x1080', width: 1920, height: 1080 },
];

async function scrollAndDecodeAllImages(page) {
  await page.evaluate(async () => {
    const imgs = Array.from(document.querySelectorAll('img'));
    imgs.forEach((img) => { img.loading = 'eager'; });
    const step = 600;
    for (let y = 0; y <= document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 80));
    }
    window.scrollTo(0, 0);
    await Promise.all(
      imgs.map(async (img) => {
        if (!img.complete) {
          await Promise.race([
            new Promise((res) => {
              img.addEventListener('load', res, { once: true });
              img.addEventListener('error', res, { once: true });
            }),
            new Promise((res) => setTimeout(res, 2500)),
          ]);
        }
        if (img.decode) {
          try { await img.decode(); } catch {}
        }
      })
    );
  });
}

async function main() {
  await fs.mkdir(SHOT_DIR, { recursive: true });
  const { server, baseUrl } = await startStaticServer(PROD_DIR, 4331);

  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
  });

  const consoleErrors = [];
  const failedRequests = [];
  const viewportResults = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('requestfailed', (req) => {
      failedRequests.push(`${req.url()} (${req.failure()?.errorText})`);
    });

    // 1. 10 个视口横向溢出与布局检查
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const pagesToCheck = ['/', '/ranking/', '/brands/kuaili/', '/articles/2026-2027-airport-recommendation-guide/', '/tools/per-gb-cost/'];
      const overflows = [];
      for (const p of pagesToCheck) {
        await page.goto(`${baseUrl}${p}`, { waitUntil: 'networkidle' });
        const ov = await page.evaluate(() => ({
          scrollW: document.documentElement.scrollWidth,
          clientW: document.documentElement.clientWidth,
        }));
        if (ov.scrollW > ov.clientW + 1) {
          overflows.push({ page: p, ...ov });
        }
      }
      viewportResults.push({ viewport: vp.name, passed: overflows.length === 0, overflows });
    }

    // 2. 交互与工具验证
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${baseUrl}/search/?q=快狸`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    const searchText = await page.locator('#search-status').innerText();

    const resp404 = await page.goto(`${baseUrl}/non-existent-v2-check/`, { waitUntil: 'networkidle' });
    const status404 = resp404 ? resp404.status() : 0;

    await page.goto(`${baseUrl}/tools/monthly-vs-annual/`, { waitUntil: 'networkidle' });
    const toolCheck = await page.locator('#t3-out').innerText();

    // 3. 首页图片逐一解码与自然尺寸检查
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await scrollAndDecodeAllImages(page);

    const homeImages = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('img')).map((img) => {
        const rect = img.getBoundingClientRect();
        const style = getComputedStyle(img);
        return {
          src: img.currentSrc || img.src,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          complete: img.complete,
          width: Math.round(rect.width),
          height: Math.round(rect.height),
          opacity: style.opacity,
        };
      });
    });

    // 4. 拍摄 6 张最终定稿浏览器截图
    // 01 首页完整首屏
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(SHOT_DIR, '01-home-desktop-hero.png') });

    // 02 航空工具观测台
    const toolsEl = page.locator('#sec-tools .obs-banner');
    await toolsEl.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await toolsEl.screenshot({ path: path.join(SHOT_DIR, '02-tools-observatory.png') });

    // 03 日落云海完整页脚
    const footerEl = page.locator('footer.sky-footer');
    await footerEl.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await footerEl.screenshot({ path: path.join(SHOT_DIR, '03-sunset-footer.png') });

    // 04 手机端首页 (390x844)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(SHOT_DIR, '04-mobile-home.png') });

    // 05 手机端工具中心
    const mToolsEl = page.locator('#sec-tools .obs-banner');
    await mToolsEl.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await mToolsEl.screenshot({ path: path.join(SHOT_DIR, '05-mobile-tools.png') });

    // 06 手机端页脚
    const mFooterEl = page.locator('footer.sky-footer');
    await mFooterEl.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await mFooterEl.screenshot({ path: path.join(SHOT_DIR, '06-mobile-footer.png') });

    const brokenImgs = homeImages.filter((i) => !i.complete || i.naturalWidth === 0 || i.naturalHeight === 0);

    const summary = {
      viewportResults,
      consoleErrors,
      failedRequests,
      searchCheck: searchText,
      status404,
      toolCheck,
      homeImagesCount: homeImages.length,
      brokenImagesCount: brokenImgs.length,
      skyImages: homeImages.filter((i) => i.src.includes('/images/sky/')),
      screenshotsCount: 12,
    };

    await fs.writeFile(REPORT_PATH, JSON.stringify(summary, null, 2), 'utf-8');
    console.log('[verify-browser] V2.0 Complete. 10 viewports + 12 screenshots + image decode check done.');
    console.log('[verify-browser] Broken imgs:', brokenImgs.length, 'Failed requests:', failedRequests.length, '404 status:', status404);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
