export interface NavItem {
  label: string;
  href: string;
  description?: string;
  children?: { label: string; href: string; desc: string }[];
}

export const PRIMARY_NAV: NavItem[] = [
  { label: '首页', href: '/' },
  {
    label: '机场推荐',
    href: '/recommend/',
    children: [
      { label: '选购总指南', href: '/recommend/', desc: '按预算、流量与场景筛选' },
      { label: '便宜机场推荐', href: '/cheap-airports/', desc: '低门槛月付与高性价比入门' },
      { label: '稳定机场指南', href: '/stable-airports/', desc: '延迟、晚高峰与专线判断' },
      { label: '高性价比排行', href: '/value-airports/', desc: '单位流量成本对比分析' },
    ],
  },
  { label: '机场排行', href: '/ranking/' },
  {
    label: '品牌评测',
    href: '/reviews/',
    children: [
      { label: '深度评测', href: '/reviews/', desc: '重点品牌套餐与规则解析' },
      { label: '30家品牌库', href: '/brands/', desc: '收录品牌档案与优惠码' },
      { label: '横向对比文', href: '/comparisons/', desc: '热门品牌双边成本对照' },
      { label: '交互比较器', href: '/compare/', desc: '自选 2–4 家参数并排比较' },
    ],
  },
  {
    label: '套餐对比',
    href: '/prices/',
    children: [
      { label: '套餐价格库', href: '/prices/', desc: '月付、年付、一次性全览' },
      { label: '按预算筛选', href: '/budget/', desc: '20元/30元以内方案速查' },
      { label: '年付专场', href: '/annual-plans/', desc: '年度订阅折算与适用条件' },
      { label: '一次性不限时', href: '/one-time-plans/', desc: '长期备用与低频流量包' },
      { label: '优惠码汇总', href: '/coupons/', desc: '可用折扣码与核查说明' },
    ],
  },
  {
    label: '软件指南',
    href: '/clients/',
    children: [
      { label: '客户端汇总', href: '/clients/', desc: 'Windows / macOS / iOS / Android' },
      { label: '故障排查库', href: '/troubleshooting/', desc: '订阅失败、超时与异常定位' },
      { label: 'AI与影音场景', href: '/ai-streaming/', desc: '会话稳定性与流量估算' },
    ],
  },
  {
    label: '网络百科',
    href: '/knowledge/',
    children: [
      { label: '知识文库', href: '/knowledge/', desc: '60 篇原创深度与实用文章' },
      { label: '网络词典', href: '/dictionary/', desc: '24 个核心术语简明释义' },
      { label: '安全与风险', href: '/risk/', desc: '识别夸大宣传与账户隐私' },
      { label: '常见问题', href: '/faq/', desc: '新手高频疑问快速解答' },
    ],
  },
  { label: '工具箱', href: '/tools/' },
];

export const FOOTER_COL_2 = [
  { label: '机场推荐', href: '/recommend/' },
  { label: '机场排行榜', href: '/ranking/' },
  { label: '品牌资料', href: '/brands/' },
  { label: '套餐价格', href: '/prices/' },
  { label: '品牌比较', href: '/compare/' },
  { label: '客户端指南', href: '/clients/' },
];

export const FOOTER_COL_3 = [
  { label: '网络百科', href: '/knowledge/' },
  { label: '网络词典', href: '/dictionary/' },
  { label: '故障排查', href: '/troubleshooting/' },
  { label: '实用工具', href: '/tools/' },
  { label: '资料更新', href: '/updates/' },
  { label: '推荐方法', href: '/methodology/' },
];

export const FOOTER_LEGAL = [
  { label: '关于本站', href: '/about/' },
  { label: '隐私政策', href: '/privacy/' },
  { label: '使用条款', href: '/terms/' },
  { label: '免责声明', href: '/disclaimer/' },
  { label: '信息纠错', href: '/corrections/' },
  { label: '更新记录', href: '/updates/' },
  { label: '网站地图', href: '/sitemap/' },
];
