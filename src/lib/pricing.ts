export type BillingCycle = 'monthly' | 'annual' | 'onetime' | 'mixed';

export interface CalcResult {
  valid: boolean;
  value: number | null;
  formatted: string;
  reason?: string;
}

const MAX_SAFE_NUM = 1e9;

export function isValidPositive(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n) && n > 0 && n <= MAX_SAFE_NUM;
}

export function isValidNonNegative(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= MAX_SAFE_NUM;
}

export function formatYuan(n: number | null, decimals = 2): string {
  if (n === null || !Number.isFinite(n)) return '—';
  return `¥${n.toFixed(decimals)}`;
}

export function formatPerGb(n: number | null): string {
  if (n === null || !Number.isFinite(n)) return '—';
  return `${n.toFixed(3)}元/GB`;
}

/**
 * 1. 每 GB 成本计算（按周期区分：月付/年付/一次性）
 * 月付：月付价格 / 当期流量(GB)
 * 年付：年付价格 / 全年总额度(GB)
 * 一次性：购买金额 / 总流量(GB)
 */
export function calcUnitCostPerGb(
  priceYuan: number | null | undefined,
  totalQuotaGb: number | null | undefined
): CalcResult {
  if (!isValidPositive(priceYuan) || !isValidPositive(totalQuotaGb)) {
    return { valid: false, value: null, formatted: '—', reason: '价格或流量无效/暂未公布' };
  }
  const val = priceYuan / totalQuotaGb;
  if (!Number.isFinite(val)) {
    return { valid: false, value: null, formatted: '—', reason: '计算溢出' };
  }
  return { valid: true, value: val, formatted: formatPerGb(val) };
}

/**
 * 年付全年总额度：每月额度 * 12
 */
export function calcAnnualTotalQuota(monthlyQuotaGb: number | null | undefined): number | null {
  if (!isValidPositive(monthlyQuotaGb)) return null;
  const total = monthlyQuotaGb * 12;
  return Number.isFinite(total) ? total : null;
}

/**
 * 年付折合月均花费：年付价格 / 12
 */
export function calcAnnualMonthlyEquivalent(annualPriceYuan: number | null | undefined): CalcResult {
  if (!isValidPositive(annualPriceYuan)) {
    return { valid: false, value: null, formatted: '—', reason: '年付价格无效' };
  }
  const val = annualPriceYuan / 12;
  return { valid: true, value: val, formatted: `${val.toFixed(2)}元/月` };
}

/**
 * 2. 实际流量使用成本：实际支付金额 / 实际使用流量
 */
export function calcActualUsageCost(
  actualPaidYuan: number | null | undefined,
  actualUsedGb: number | null | undefined
): CalcResult {
  if (!isValidPositive(actualPaidYuan) || !isValidPositive(actualUsedGb)) {
    return { valid: false, value: null, formatted: '—', reason: '请输入大于 0 的金额与已用流量' };
  }
  const val = actualPaidYuan / actualUsedGb;
  if (!Number.isFinite(val)) {
    return { valid: false, value: null, formatted: '—', reason: '计算溢出' };
  }
  return { valid: true, value: val, formatted: formatPerGb(val) };
}

/**
 * 3. 月付与年付比较器
 */
export function compareMonthlyVsAnnual(
  monthlyPrice: number,
  monthlyQuotaGb: number,
  annualPrice: number,
  annualMonthlyQuotaGb: number,
  expectedMonthlyUsageGb?: number
) {
  if (
    !isValidPositive(monthlyPrice) ||
    !isValidPositive(monthlyQuotaGb) ||
    !isValidPositive(annualPrice) ||
    !isValidPositive(annualMonthlyQuotaGb)
  ) {
    return { valid: false as const, reason: '请输入有效的正数参数' };
  }
  const monthly12Total = monthlyPrice * 12;
  const savings = monthly12Total - annualPrice;
  const annualMonthEq = annualPrice / 12;
  const monthlyUnit = monthlyPrice / monthlyQuotaGb;
  const annualUnit = annualPrice / (annualMonthlyQuotaGb * 12);
  const quotaDiffPerCycle = Math.abs(monthlyQuotaGb - annualMonthlyQuotaGb);

  const demand = expectedMonthlyUsageGb && isValidPositive(expectedMonthlyUsageGb) ? expectedMonthlyUsageGb : null;
  const monthlyShortage = demand !== null && demand > monthlyQuotaGb;
  const annualShortage = demand !== null && demand > annualMonthlyQuotaGb;

  return {
    valid: true as const,
    monthly12Total,
    annualPrice,
    savings,
    annualMonthEq,
    monthlyUnit,
    annualUnit,
    quotaDiffPerCycle,
    monthlyShortage,
    annualShortage,
  };
}

/**
 * 4. 流量倍率换算：名义套餐流量 / 节点倍率 = 实际可用物理流量
 */
export function calcMultiplierEffectiveQuota(
  nominalGb: number,
  multiplier: number
): CalcResult {
  if (!isValidPositive(nominalGb) || !isValidPositive(multiplier)) {
    return { valid: false, value: null, formatted: '—', reason: '请输入大于 0 的流量与倍率' };
  }
  const effective = nominalGb / multiplier;
  if (!Number.isFinite(effective)) {
    return { valid: false, value: null, formatted: '—', reason: '计算异常' };
  }
  return {
    valid: true,
    value: effective,
    formatted: `${Number(effective.toFixed(2))} GB`,
  };
}

/**
 * 5. 一次性流量使用周期估算：总流量 / 月均消耗 = 可用月数
 */
export function calcOnetimeDurationMonths(
  totalGb: number,
  monthlyUsageGb: number
): CalcResult {
  if (!isValidPositive(totalGb) || !isValidPositive(monthlyUsageGb)) {
    return { valid: false, value: null, formatted: '—', reason: '请输入大于 0 的总流量与月消耗' };
  }
  const months = totalGb / monthlyUsageGb;
  if (!Number.isFinite(months)) {
    return { valid: false, value: null, formatted: '—', reason: '计算异常' };
  }
  return {
    valid: true,
    value: months,
    formatted: `${months.toFixed(1)} 个月`,
  };
}

/**
 * 6. 带宽与文件下载时间计算：
 * 理论下载速度 MB/s = Mbps / 8
 * 理论时间(秒) = (文件大小GB * 1024 * 8) / Mbps  或按十进制 (GB * 1000 * 8) / Mbps
 * 注：Chapter 22 明确基准：100Mbps = 12.5MB/s，传输 5GB 理论时间 400 秒 (5 * 1000 / 12.5 = 400s)
 */
export function calcBandwidthDownload(bandwidthMbps: number, fileSizeGb: number) {
  if (!isValidPositive(bandwidthMbps) || !isValidPositive(fileSizeGb)) {
    return { valid: false as const, reason: '请输入大于 0 的带宽与文件大小' };
  }
  const speedMBps = bandwidthMbps / 8;
  const seconds = (fileSizeGb * 1000) / speedMBps;
  if (!Number.isFinite(speedMBps) || !Number.isFinite(seconds)) {
    return { valid: false as const, reason: '计算异常' };
  }
  return {
    valid: true as const,
    speedMBps,
    seconds,
    minutes: seconds / 60,
  };
}

/**
 * 7. 每月流量需求估算
 */
export function calcMonthlyTrafficNeed(params: {
  dailyWebHours: number;
  dailyHdVideoHours: number;
  daily4kVideoHours: number;
  dailyMeetingHours: number;
  monthlyDownloadGb: number;
}): CalcResult {
  const {
    dailyWebHours,
    dailyHdVideoHours,
    daily4kVideoHours,
    dailyMeetingHours,
    monthlyDownloadGb,
  } = params;
  if (
    !isValidNonNegative(dailyWebHours) ||
    !isValidNonNegative(dailyHdVideoHours) ||
    !isValidNonNegative(daily4kVideoHours) ||
    !isValidNonNegative(dailyMeetingHours) ||
    !isValidNonNegative(monthlyDownloadGb)
  ) {
    return { valid: false, value: null, formatted: '—', reason: '请输入有效的非负数值' };
  }
  // 参考估算系数：网页/AI 0.12GB/h，1080p视频 1.5GB/h，4K视频 7GB/h，视频会议 0.8GB/h
  const dailyGb =
    dailyWebHours * 0.12 +
    dailyHdVideoHours * 1.5 +
    daily4kVideoHours * 7.0 +
    dailyMeetingHours * 0.8;
  const monthlyTotal = dailyGb * 30 + monthlyDownloadGb;
  if (!Number.isFinite(monthlyTotal)) {
    return { valid: false, value: null, formatted: '—', reason: '计算异常' };
  }
  return {
    valid: true,
    value: monthlyTotal,
    formatted: `${Math.ceil(monthlyTotal)} GB/月`,
  };
}
