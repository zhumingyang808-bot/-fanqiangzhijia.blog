import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';

const ROOT = process.cwd();
const PROD_DIR = path.join(ROOT, 'dist-prod');
const LH_DIR = path.join(ROOT, 'reports', 'lighthouse');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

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
};

function startServer(dir, port = 4330) {
  const server = http.createServer(async (req, res) => {
    try {
      const reqUrl = new URL(req.url || '/', `http://127.0.0.1:${port}`);
      let filePath = path.join(dir, decodeURIComponent(reqUrl.pathname));
      let stat;
      try {
        stat = await fs.stat(filePath);
        if (stat.isDirectory()) {
          filePath = path.join(filePath, 'index.html');
          stat = await fs.stat(filePath);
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

function median(arr) {
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted[mid];
}

const ROUTES = [
  { name: 'home', path: '/' },
  { name: 'ranking', path: '/ranking/' },
  { name: 'brand-kuaili', path: '/brands/kuaili/' },
  { name: 'recommend', path: '/recommend/' },
  { name: 'prices', path: '/prices/' },
  { name: 'pillar-article', path: '/articles/2026-2027-airport-recommendation-guide/' },
  { name: 'tool-per-gb', path: '/tools/per-gb-cost/' },
  { name: 'dict-iepl', path: '/dictionary/iepl/' },
];

function runSingle(url, formFactor, outJson) {
  return new Promise((resolve, reject) => {
    const presetFlag = formFactor === 'desktop' ? '--preset=desktop' : '';
    const cmd = `npx.cmd lighthouse "${url}" ${presetFlag} --output=json --output-path="${outJson}" --chrome-path="${CHROME_PATH}" --chrome-flags="--headless=new --no-sandbox --disable-gpu" --quiet`;
    const child = spawn(cmd, { stdio: 'inherit', shell: true });
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(`Lighthouse timed out on ${url} (${formFactor})`));
    }, 60000);
    child.on('exit', async (code) => {
      clearTimeout(timer);
      if (code !== 0) {
        reject(new Error(`Lighthouse exited with code ${code}`));
        return;
      }
      try {
        const raw = JSON.parse(await fs.readFile(outJson, 'utf-8'));
        resolve({
          perf: Math.round((raw.categories.performance.score || 0) * 100),
          a11y: Math.round((raw.categories.accessibility.score || 0) * 100),
          bp: Math.round((raw.categories['best-practices'].score || 0) * 100),
          seo: Math.round((raw.categories.seo.score || 0) * 100),
          fcpMs: Math.round(raw.audits['first-contentful-paint']?.numericValue || 0),
          lcpMs: Math.round(raw.audits['largest-contentful-paint']?.numericValue || 0),
          cls: Number((raw.audits['cumulative-layout-shift']?.numericValue || 0).toFixed(4)),
          tbtMs: Math.round(raw.audits['total-blocking-time']?.numericValue || 0),
        });
      } catch (e) {
        reject(e);
      }
    });
  });
}

async function main() {
  await fs.mkdir(LH_DIR, { recursive: true });
  const { server, baseUrl } = await startServer(PROD_DIR, 4330);
  const results = [];

  try {
    for (const r of ROUTES) {
      for (const ff of ['desktop', 'mobile']) {
        const runs = [];
        for (let i = 1; i <= 3; i++) {
          const outFile = path.join(LH_DIR, `${r.name}-${ff}-run${i}.json`);
          const res = await runSingle(`${baseUrl}${r.path}`, ff, outFile);
          runs.push(res);
        }
        const med = {
          route: r.path,
          formFactor: ff,
          performance: median(runs.map((x) => x.perf)),
          accessibility: median(runs.map((x) => x.a11y)),
          bestPractices: median(runs.map((x) => x.bp)),
          seo: median(runs.map((x) => x.seo)),
          fcpMs: median(runs.map((x) => x.fcpMs)),
          lcpMs: median(runs.map((x) => x.lcpMs)),
          cls: median(runs.map((x) => x.cls)),
          tbtMs: median(runs.map((x) => x.tbtMs)),
          runs,
        };
        results.push(med);
        console.log(
          `[lighthouse] ${r.path} (${ff}): P=${med.performance} A=${med.accessibility} BP=${med.bestPractices} SEO=${med.seo} | FCP=${med.fcpMs}ms LCP=${med.lcpMs}ms CLS=${med.cls} TBT=${med.tbtMs}ms`
        );
      }
    }

    await fs.writeFile(
      path.join(ROOT, 'reports', 'lighthouse-summary.json'),
      JSON.stringify({ generatedAt: new Date().toISOString(), results }, null, 2),
      'utf-8'
    );
  } finally {
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
