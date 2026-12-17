import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

const ROOT = process.cwd();
const PROD_DIR = path.join(ROOT, 'dist-prod');
const REPORTS_DIR = path.join(ROOT, 'reports');
const SITE_DOMAIN = 'https://fanqiangzhijia.blog';

async function walkHtml(dir, list = []) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      await walkHtml(full, list);
    } else if (e.name.endsWith('.html')) {
      list.push(full);
    }
  }
  return list;
}

function filePathToUrlPath(fullPath) {
  const rel = path.relative(PROD_DIR, fullPath).replace(/\\/g, '/');
  if (rel === 'index.html') return '/';
  if (rel === '404.html') return '/404.html';
  if (rel.endsWith('/index.html')) return `/${rel.slice(0, -'index.html'.length)}`;
  return `/${rel}`;
}

async function main() {
  await fs.mkdir(REPORTS_DIR, { recursive: true });
  const htmlFiles = await walkHtml(PROD_DIR);
  const urlSet = new Set(htmlFiles.map(filePathToUrlPath));

  const titles = new Map();
  const descs = new Map();
  const duplicateTitles = [];
  const duplicateDescs = [];
  const missingMeta = [];
  const brokenLinks = [];
  const inboundCount = new Map([...urlSet].map((u) => [u, 0]));
  const indexableUrls = [];
  const noindexUrls = [];
  let jsonLdCount = 0;
  const jsonLdErrors = [];
  const foreignDomainHits = [];
  const ALLOWED_HOST = 'fanqiangzhijia.blog';

  for (const file of htmlFiles) {
    const urlPath = filePathToUrlPath(file);
    const html = await fs.readFile(file, 'utf-8');

    const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i);
    const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i);
    const canonicalMatch = html.match(/<link\s+rel="canonical"\s+href="([^"]*)"/i);
    const robotsMatch = html.match(/<meta\s+name="robots"\s+content="([^"]*)"/i);
    const h1Count = (html.match(/<h1[\s>]/gi) || []).length;

    const title = titleMatch ? titleMatch[1].trim() : '';
    const desc = descMatch ? descMatch[1].trim() : '';
    const robots = robotsMatch ? robotsMatch[1].toLowerCase() : '';

    if (!title || !desc || !canonicalMatch || h1Count !== 1) {
      missingMeta.push({ urlPath, hasTitle: !!title, hasDesc: !!desc, hasCanonical: !!canonicalMatch, h1Count });
    }
    if (canonicalMatch && !canonicalMatch[1].startsWith(`https://${ALLOWED_HOST}/`)) {
      foreignDomainHits.push({ urlPath, where: 'canonical', val: canonicalMatch[1] });
    }

    // 解析并校验所有 JSON-LD 块
    const ldRe = /<script\s+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi;
    let ldMatch;
    while ((ldMatch = ldRe.exec(html)) !== null) {
      jsonLdCount++;
      try {
        const obj = JSON.parse(ldMatch[1]);
        if (!obj['@context'] || !obj['@type']) {
          jsonLdErrors.push({ urlPath, error: 'Missing @context or @type' });
        }
        const rawStr = JSON.stringify(obj);
        const hosts = rawStr.match(/https?:\/\/([a-zA-Z0-9.-]+)/g) || [];
        for (const h of hosts) {
          const host = h.replace(/^https?:\/\//, '');
          if (host !== ALLOWED_HOST && host !== 'schema.org') {
            jsonLdErrors.push({ urlPath, error: `Unexpected host in JSON-LD: ${host}` });
          }
        }
      } catch (e) {
        jsonLdErrors.push({ urlPath, error: `JSON parse error: ${e.message}` });
      }
    }

    if (robots.includes('noindex')) {
      noindexUrls.push(urlPath);
    } else {
      indexableUrls.push(`${SITE_DOMAIN}${urlPath}`);
    }

    if (title) {
      if (titles.has(title)) duplicateTitles.push([urlPath, titles.get(title), title]);
      else titles.set(title, urlPath);
    }
    if (desc) {
      if (descs.has(desc)) duplicateDescs.push([urlPath, descs.get(desc)]);
      else descs.set(desc, urlPath);
    }

    // 检查站内链接（排除 <script> 内联模板字符串）
    const htmlNoScript = html.replace(/<script[\s\S]*?<\/script>/gi, '');
    const hrefRe = /href="(\/[^"#?]*)/g;
    let m;
    while ((m = hrefRe.exec(htmlNoScript)) !== null) {
      const target = m[1];
      // 跳过静态资源文件
      if (/\.(svg|png|webp|avif|ico|css|js|xml|webmanifest)$/i.test(target)) continue;
      const norm = target.endsWith('/') || target === '/404.html' ? target : `${target}/`;
      if (!urlSet.has(norm)) {
        brokenLinks.push({ from: urlPath, to: target });
      } else {
        inboundCount.set(norm, (inboundCount.get(norm) || 0) + 1);
      }
    }
  }

  // 解析 Sitemap 并比对双向差集
  const smIndex = await fs.readFile(path.join(PROD_DIR, 'sitemap-index.xml'), 'utf-8');
  const childMatch = smIndex.match(/<loc>(https:\/\/[^<]+)<\/loc>/g) || [];
  const sitemapUrls = [];
  for (const tag of childMatch) {
    const loc = tag.replace(/<\/?loc>/g, '');
    const fileName = path.basename(new URL(loc).pathname);
    const smXml = await fs.readFile(path.join(PROD_DIR, fileName), 'utf-8');
    const urls = smXml.match(/<loc>(https:\/\/[^<]+)<\/loc>/g) || [];
    for (const u of urls) {
      sitemapUrls.push(u.replace(/<\/?loc>/g, ''));
    }
  }

  const smSet = new Set(sitemapUrls);
  const idxSet = new Set(indexableUrls);
  const inIdxNotInSm = indexableUrls.filter((u) => !smSet.has(u));
  const inSmNotInIdx = sitemapUrls.filter((u) => !idxSet.has(u));

  const orphans = [...inboundCount.entries()]
    .filter(([u, c]) => c === 0 && u !== '/' && u !== '/404.html')
    .map(([u]) => u);

  // 检查 robots.txt 与 rss.xml
  const robotsTxt = await fs.readFile(path.join(PROD_DIR, 'robots.txt'), 'utf-8');
  const rssXml = await fs.readFile(path.join(PROD_DIR, 'rss.xml'), 'utf-8');
  assert.ok(robotsTxt.includes('Sitemap: https://fanqiangzhijia.blog/sitemap-index.xml'));
  assert.ok(rssXml.includes('<rss'));

  const result = {
    totalHtml: htmlFiles.length,
    indexableCount: indexableUrls.length,
    noindexCount: noindexUrls.length,
    noindexUrls,
    sitemapUrlCount: sitemapUrls.length,
    inIdxNotInSm,
    inSmNotInIdx,
    duplicateTitlesCount: duplicateTitles.length,
    duplicateDescsCount: duplicateDescs.length,
    missingMetaCount: missingMeta.length,
    brokenLinksCount: brokenLinks.length,
    brokenLinks: brokenLinks.slice(0, 20),
    orphanCount: orphans.length,
    orphans,
    jsonLdCount,
    jsonLdErrorCount: jsonLdErrors.length,
    jsonLdErrors,
    foreignDomainHits,
    robotsTxt,
  };

  await fs.writeFile(path.join(REPORTS_DIR, 'site-audit.json'), JSON.stringify(result, null, 2), 'utf-8');
  console.log(`[audit] HTML: ${result.totalHtml}, Indexable: ${result.indexableCount}, Noindex: ${result.noindexCount}`);
  console.log(`[audit] Sitemap URLs: ${result.sitemapUrlCount}, SymDiff: ${inIdxNotInSm.length + inSmNotInIdx.length}`);
  console.log(`[audit] Broken links: ${result.brokenLinksCount}, Orphans: ${result.orphanCount}, Missing meta: ${result.missingMetaCount}`);
  console.log(`[audit] JSON-LD blocks: ${result.jsonLdCount}, JSON-LD errors: ${result.jsonLdErrorCount}, Foreign domain hits: ${foreignDomainHits.length}`);

  assert.equal(inIdxNotInSm.length, 0, `Indexable URLs missing from sitemap: ${inIdxNotInSm.join(', ')}`);
  assert.equal(inSmNotInIdx.length, 0, `Sitemap URLs not indexable: ${inSmNotInIdx.join(', ')}`);
  assert.equal(brokenLinks.length, 0, `Broken internal links found: ${JSON.stringify(brokenLinks.slice(0, 5))}`);
  assert.equal(missingMeta.length, 0, `Missing meta/H1 found: ${JSON.stringify(missingMeta.slice(0, 5))}`);
  assert.equal(jsonLdErrors.length, 0, `JSON-LD errors found: ${JSON.stringify(jsonLdErrors.slice(0, 5))}`);
  assert.equal(foreignDomainHits.length, 0, `Foreign domain hits found: ${JSON.stringify(foreignDomainHits)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
