import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import { SITE } from '../data/site';

export async function GET() {
  const articles = await getCollection('articles');
  const sorted = articles.sort(
    (a, b) => new Date(b.data.updatedAt).getTime() - new Date(a.data.updatedAt).getTime()
  );

  return rss({
    title: `${SITE.name}｜原创指南与机场评测`,
    description: SITE.description,
    site: SITE.domain,
    items: sorted.map((post) => ({
      title: post.data.title,
      pubDate: new Date(post.data.publishedAt),
      description: post.data.description,
      link: `/articles/${post.slug}/`,
    })),
    customData: '<language>zh-cn</language>',
  });
}
