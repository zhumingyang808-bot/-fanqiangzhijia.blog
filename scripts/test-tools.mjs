import assert from 'node:assert/strict';
import {
  calcUnitCostPerGb,
  calcActualUsageCost,
  compareMonthlyVsAnnual,
  calcMultiplierEffectiveQuota,
  calcOnetimeDurationMonths,
  calcBandwidthDownload,
  calcMonthlyTrafficNeed,
} from '../src/lib/pricing.ts';

console.log('[test:tools] Running automated calculation & edge-case tests...');

// 第二十二章指定自动化计算用例
assert.equal(calcUnitCostPerGb(22, 150).value.toFixed(3), '0.147');
assert.equal(calcUnitCostPerGb(17.6, 150).value.toFixed(3), '0.117');
assert.equal(calcUnitCostPerGb(120, 792).value.toFixed(3), '0.152');
assert.equal(calcUnitCostPerGb(109, 840).value.toFixed(3), '0.130');
assert.equal((109 / 12).toFixed(2), '9.08');
assert.equal(calcUnitCostPerGb(99, 100).value.toFixed(3), '0.990');
assert.equal(calcUnitCostPerGb(20, 120).value.toFixed(3), '0.167');

// 120GB 使用 2 倍倍率为 60GB
const multRes = calcMultiplierEffectiveQuota(120, 2);
assert.equal(multRes.valid, true);
assert.equal(multRes.value, 60);

// 100Mbps 等于 12.5MB/s，传输 5GB 理论时间 400 秒
const bwRes = calcBandwidthDownload(100, 5);
assert.equal(bwRes.valid, true);
assert.equal(bwRes.speedMBps, 12.5);
assert.equal(bwRes.seconds, 400);

// 22 元使用 50GB 实际成本 0.440 元/GB
const actualRes = calcActualUsageCost(22, 50);
assert.equal(actualRes.valid, true);
assert.equal(actualRes.value.toFixed(3), '0.440');

// 一次性周期估算
const durRes = calcOnetimeDurationMonths(300, 30);
assert.equal(durRes.valid, true);
assert.equal(durRes.value, 10);

// 月付 vs 年付比较（含流量差额与实际需求不足提示）
const cmpRes = compareMonthlyVsAnnual(22, 150, 120, 66, 100);
assert.equal(cmpRes.valid, true);
assert.equal(cmpRes.monthly12Total, 264);
assert.equal(cmpRes.annualPrice, 120);
assert.equal(cmpRes.savings, 144);
assert.equal(cmpRes.quotaDiffPerCycle, 84);
assert.equal(cmpRes.annualShortage, true);
assert.equal(cmpRes.monthlyShortage, false);

// 月度流量估算（验证具体预期数值：4*0.12 + 1*1.5 + 0*7 + 1*0.8 = 2.78 GB/天; 2.78*30 + 10 = 93.4 -> 94 GB/月）
const needRes = calcMonthlyTrafficNeed({
  dailyWebHours: 4,
  dailyHdVideoHours: 1,
  daily4kVideoHours: 0,
  dailyMeetingHours: 1,
  monthlyDownloadGb: 10,
});
assert.equal(needRes.valid, true);
assert.equal(Math.ceil(needRes.value), 94);

// 边界与异常输入测试：空值、零值、负数、超大数字、未知流量，严禁 NaN 或 Infinity
const badCases = [
  calcUnitCostPerGb(0, 100),
  calcUnitCostPerGb(22, 0),
  calcUnitCostPerGb(-10, 100),
  calcUnitCostPerGb(22, null),
  calcUnitCostPerGb(22, undefined),
  calcUnitCostPerGb(NaN, 100),
  calcUnitCostPerGb(Infinity, 100),
  calcUnitCostPerGb(1e15, 100),
  calcActualUsageCost(22, 0),
  calcMultiplierEffectiveQuota(120, 0),
  calcOnetimeDurationMonths(100, -5),
];

for (const res of badCases) {
  assert.equal(res.valid, false);
  assert.equal(res.value, null);
  assert.equal(res.formatted, '—');
  assert.equal(res.formatted.includes('NaN'), false);
  assert.equal(res.formatted.includes('Infinity'), false);
}

console.log('[test:tools] PASS! All tool calculations and edge cases verified.');
