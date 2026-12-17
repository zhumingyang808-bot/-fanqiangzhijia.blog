export const SITE = {
  name: '翻墙之家',
  domain: 'https://fanqiangzhijia.blog',
  slogan: '穿过云层，连接更大的世界。',
  description:
    '从套餐价格和流量额度，到线路类型与设备兼容性，翻墙之家整理热门机场资料、客户端使用指南与网络知识，帮助你找到适合自己预算和使用需求的方案。',
  yearBadge: '2026–2027 年度选购指南',
  language: 'zh-CN',
  ogImage: '/og-default.webp',
  ogHome: '/og-home.webp',
} as const;

export const isProdIndexable = () => {
  return process.env.PUBLIC_INDEXABLE === 'true';
};
