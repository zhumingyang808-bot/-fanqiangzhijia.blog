export interface ToolMeta {
  slug: string;
  id: string;
  title: string;
  shortTitle: string;
  description: string;
  badge: string;
  unitHint: string;
}

export const TOOLS: ToolMeta[] = [
  {
    slug: 'per-gb-cost',
    id: '01',
    title: '每 GB 成本计算器',
    shortTitle: '每 GB 成本',
    description: '按月付、年付、一次性不同计费周期，准确核算每 GB 名义流量单价，避免跨周期误判。',
    badge: '航程账本 01',
    unitHint: '元/GB',
  },
  {
    slug: 'actual-usage-cost',
    id: '02',
    title: '实际流量使用成本计算器',
    shortTitle: '实际使用成本',
    description: '根据实际支付金额与真实消耗流量，计算你的真实单位成本（例如 22 元仅用 50GB）。',
    badge: '航程账本 02',
    unitHint: '元/GB',
  },
  {
    slug: 'monthly-vs-annual',
    id: '03',
    title: '月付与年付比较器',
    shortTitle: '月付年付对比',
    description: '对比连续 12 个月月付与直接年付的总支出、月均折算及单位流量成本差异。',
    badge: '航程账本 03',
    unitHint: '元/年 · 元/月',
  },
  {
    slug: 'multiplier-converter',
    id: '04',
    title: '流量倍率换算器',
    shortTitle: '倍率换算',
    description: '将套餐标称流量按节点倍率（如 1x、2x、5x）换算为实际可用的物理流量额度。',
    badge: '航程账本 04',
    unitHint: '实际 GB',
  },
  {
    slug: 'onetime-duration',
    id: '05',
    title: '一次性流量使用周期估算',
    shortTitle: '一次性周期',
    description: '输入一次性不限时流量包总量与月均消耗，估算大约可持续使用的月数。',
    badge: '航程账本 05',
    unitHint: '预计可用月数',
  },
  {
    slug: 'bandwidth-download',
    id: '06',
    title: '带宽与文件下载时间计算器',
    shortTitle: '带宽下载时间',
    description: '将网络带宽 Mbps 换算为理论下载速度 MB/s，并估算指定大小文件的理论传输耗时。',
    badge: '航程账本 06',
    unitHint: 'MB/s · 秒/分钟',
  },
  {
    slug: 'monthly-traffic-estimator',
    id: '07',
    title: '每月流量需求估算器',
    shortTitle: '流量需求估算',
    description: '按日常网页/AI、高清视频、4K 影音、视频会议及大文件下载习惯估算月度流量需求。',
    badge: '航程账本 07',
    unitHint: 'GB/月',
  },
  {
    slug: 'brand-budget-assistant',
    id: '08',
    title: '多品牌自由比较与预算筛选助手',
    shortTitle: '品牌预算筛选',
    description: '按月付预算、周期类型与最低流量筛选收录品牌，快速定位符合条件的具体方案。',
    badge: '航程账本 08',
    unitHint: '匹配方案',
  },
];
