import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

const isProdIndexable = process.env.PUBLIC_INDEXABLE === 'true';

const NOINDEX_PATHS = new Set([
  '/search/',
  '/compare/',
  '/my/',
  '/404/',
  '/404.html',
]);

export default defineConfig({
  site: 'https://fanqiangzhijia.blog',
  output: 'static',
  outDir: isProdIndexable ? './dist-prod' : './dist',
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },
  integrations: [
    mdx(),
    sitemap({
      filter: (page) => {
        const url = new URL(page);
        if (NOINDEX_PATHS.has(url.pathname)) return false;
        return true;
      },
    }),
  ],
  markdown: {
    shikiConfig: {
      theme: 'github-light',
    },
  },
});
