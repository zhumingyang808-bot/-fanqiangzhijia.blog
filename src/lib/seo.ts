import { SITE } from '../data/site';

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export function buildCanonical(pathname: string): string {
  const clean = pathname.startsWith('/') ? pathname : `/${pathname}`;
  if (clean === '/404.html') return `${SITE.domain}/404.html`;
  const withSlash = clean.endsWith('/') ? clean : `${clean}/`;
  return `${SITE.domain}${withSlash}`;
}

export function buildOrganizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITE.domain}/#organization`,
    name: SITE.name,
    url: `${SITE.domain}/`,
    logo: {
      '@type': 'ImageObject',
      url: `${SITE.domain}/logo.svg`,
    },
    description: SITE.description,
  };
}

export function buildWebSiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE.domain}/#website`,
    name: SITE.name,
    url: `${SITE.domain}/`,
    inLanguage: 'zh-CN',
    publisher: { '@id': `${SITE.domain}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE.domain}/search/?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url.startsWith('http') ? item.url : buildCanonical(item.url),
    })),
  };
}
