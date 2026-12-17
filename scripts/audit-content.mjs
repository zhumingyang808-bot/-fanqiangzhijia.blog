import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const ARTICLES_DIR = path.join(ROOT, 'src', 'content', 'articles');
const DICT_DIR = path.join(ROOT, 'src', 'content', 'dictionary');
const REPORTS_DIR = path.join(ROOT, 'reports');

const FORBIDDEN_TERMS = [
  '直接结论',
  '本文将带你深入了解',
  '随着互联网的发展',
  '在当今数字化时代',
  '信息透明度边界',
  '数学细节与档位梯度',
  '高透明赛道',
  '做到极致',
  '综上所述',
  '希望本文能够帮助到你',
  '根据用户提供的清单',
  '站长要求',
  '已完成去重',
  '保留原始推广链接',
  '数据库字段',
  '内容扩写',
  'AI生成',
  'SEO优化',
  '本文关键词',
  '占位内容',
  '未核实',
  '未测试',
  '商业指定顺序',
  '非实测排名',
  '本站尚未独立实测',
  '尚未实测',
  '规则待核实',
];

function parseFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) return { meta: {}, body: raw };
  const fm = {};
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(':');
    if (idx > 0) {
      const k = line.slice(0, idx).trim();
      const v = line.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
      fm[k] = v;
    }
  }
  return { meta: fm, body: match[2] };
}

function stripNonProse(md, removeTables) {
  let s = md;
  // 移除代码块
  s = s.replace(/```[\s\S]*?```/g, ' ');
  s = s.replace(/`[^`]*`/g, ' ');
  // 移除 URL
  s = s.replace(/https?:\/\/\S+/g, ' ');
  // 移除 HTML 标签
  s = s.replace(/<[^>]+>/g, ' ');
  if (removeTables) {
    // 移除 Markdown 表格行
    s = s.replace(/^\s*\|.*\|\s*$/gm, ' ');
  }
  return s;
}

function countHanzi(text) {
  const m = text.match(/[\u4e00-\u9fff]/g);
  return m ? m.length : 0;
}

function extract10Grams(text) {
  const clean = (text.match(/[\u4e00-\u9fff]/g) || []).join('');
  const grams = new Set();
  for (let i = 0; i <= clean.length - 10; i++) {
    grams.add(clean.slice(i, i + 10));
  }
  return grams;
}

function jaccard(setA, setB) {
  if (setA.size === 0 || setB.size === 0) return 0;
  let inter = 0;
  const [small, large] = setA.size < setB.size ? [setA, setB] : [setB, setA];
  for (const g of small) {
    if (large.has(g)) inter++;
  }
  return inter / (setA.size + setB.size - inter);
}

async function main() {
  await fs.mkdir(REPORTS_DIR, { recursive: true });

  const artFiles = (await fs.readdir(ARTICLES_DIR)).filter((f) => f.endsWith('.md') || f.endsWith('.mdx')).sort();
  const dictFiles = (await fs.readdir(DICT_DIR)).filter((f) => f.endsWith('.md') || f.endsWith('.mdx')).sort();

  const articles = [];
  const forbiddenHits = [];

  for (const file of artFiles) {
    const raw = await fs.readFile(path.join(ARTICLES_DIR, file), 'utf-8');
    const { meta, body } = parseFrontmatter(raw);
    const withTablesText = stripNonProse(body, false);
    const noTablesText = stripNonProse(body, true);
    const charsWithTables = countHanzi(withTablesText);
    const charsNoTables = countHanzi(noTablesText);
    const grams = extract10Grams(noTablesText);

    for (const term of FORBIDDEN_TERMS) {
      if (body.includes(term)) {
        forbiddenHits.push({ file, term });
      }
    }

    articles.push({
      slug: file.replace(/\.mdx?$/, ''),
      file,
      title: meta.title || file,
      group: meta.group || '?',
      groupName: meta.groupName || '',
      primaryKeyword: meta.primaryKeyword || '',
      charsWithTables,
      charsNoTables,
      grams,
    });
  }

  // 字典统计
  const dictionary = [];
  for (const file of dictFiles) {
    const raw = await fs.readFile(path.join(DICT_DIR, file), 'utf-8');
    const { meta, body } = parseFrontmatter(raw);
    const noTablesText = stripNonProse(body, true);
    const charsNoTables = countHanzi(noTablesText);
    for (const term of FORBIDDEN_TERMS) {
      if (body.includes(term)) {
        forbiddenHits.push({ file: `dictionary/${file}`, term });
      }
    }
    dictionary.push({
      slug: file.replace(/\.mdx?$/, ''),
      term: meta.term || file,
      charsNoTables,
    });
  }

  // 两两 10-gram Jaccard 查重
  const pairs = [];
  let maxSim = 0;
  let maxPair = null;
  for (let i = 0; i < articles.length; i++) {
    for (let j = i + 1; j < articles.length; j++) {
      const sim = jaccard(articles[i].grams, articles[j].grams);
      if (sim > maxSim) {
        maxSim = sim;
        maxPair = [articles[i].slug, articles[j].slug, Number((sim * 100).toFixed(2))];
      }
      if (sim > 0.08) {
        pairs.push({
          a: articles[i].slug,
          b: articles[j].slug,
          similarityPct: Number((sim * 100).toFixed(2)),
          level: sim > 0.15 ? 'HIGH' : 'REVIEW',
        });
      }
    }
  }

  // 按组汇总
  const groupStats = {};
  for (const a of articles) {
    if (!groupStats[a.group]) {
      groupStats[a.group] = { count: 0, totalNoTables: 0, minNoTables: Infinity, maxNoTables: 0 };
    }
    const g = groupStats[a.group];
    g.count++;
    g.totalNoTables += a.charsNoTables;
    g.minNoTables = Math.min(g.minNoTables, a.charsNoTables);
    g.maxNoTables = Math.max(g.maxNoTables, a.charsNoTables);
  }
  for (const k of Object.keys(groupStats)) {
    const g = groupStats[k];
    g.avgNoTables = Math.round(g.totalNoTables / g.count);
  }

  const totalArticlesNoTables = articles.reduce((s, a) => s + a.charsNoTables, 0);
  const totalArticlesWithTables = articles.reduce((s, a) => s + a.charsWithTables, 0);
  const totalDictChars = dictionary.reduce((s, d) => s + d.charsNoTables, 0);
  const tenKCount = articles.filter((a) => a.charsNoTables >= 10000).length;

  const summary = {
    generatedAt: new Date().toISOString(),
    articleCount: articles.length,
    dictionaryCount: dictionary.length,
    totalPairsChecked: (articles.length * (articles.length - 1)) / 2,
    maxSimilarityPct: Number((maxSim * 100).toFixed(2)),
    maxPair,
    flaggedPairsOver8Pct: pairs.filter((p) => p.similarityPct > 8).length,
    flaggedPairsOver15Pct: pairs.filter((p) => p.similarityPct > 15).length,
    pairs,
    forbiddenHits,
    totalArticlesWithTables,
    totalArticlesNoTables,
    totalDictChars,
    tenKCount,
    groupStats,
    articles: articles.map(({ grams, ...rest }) => rest),
    dictionary,
  };

  await fs.writeFile(path.join(REPORTS_DIR, 'content-audit.json'), JSON.stringify(summary, null, 2), 'utf-8');

  const csvLines = ['group,slug,title,primaryKeyword,charsWithTables,charsNoTables'];
  for (const a of summary.articles) {
    csvLines.push(`${a.group},${a.slug},"${a.title.replace(/"/g, '""')}","${a.primaryKeyword}",${a.charsWithTables},${a.charsNoTables}`);
  }
  await fs.writeFile(path.join(REPORTS_DIR, 'article-inventory.csv'), csvLines.join('\n'), 'utf-8');

  console.log(`[audit:content] Articles: ${articles.length}, Dictionary: ${dictionary.length}`);
  console.log(`[audit:content] Total chars (no tables): ${totalArticlesNoTables}, 10k+ articles: ${tenKCount}`);
  console.log(`[audit:content] Pairs checked: ${summary.totalPairsChecked}, Max similarity: ${summary.maxSimilarityPct}%, >8%: ${summary.flaggedPairsOver8Pct}, >15%: ${summary.flaggedPairsOver15Pct}`);
  console.log(`[audit:content] Forbidden hits: ${forbiddenHits.length}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
