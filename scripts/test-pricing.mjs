import assert from 'node:assert/strict';
import { BRANDS } from '../src/data/brands.ts';
import { PLANS } from '../src/data/plans.ts';
import { COUPONS } from '../src/data/coupons.ts';
import { calcUnitCostPerGb, calcAnnualTotalQuota, calcAnnualMonthlyEquivalent } from '../src/lib/pricing.ts';

console.log('[test:pricing] Verifying brand count, plan count, links, and pricing baseline...');

assert.equal(BRANDS.length, 30, `Expected 30 unique brands, got ${BRANDS.length}`);
const top6 = BRANDS.slice(0, 6).map((b) => b.name);
assert.deepEqual(top6, ['快狸', '极连云', '光年梯', '大佬云', '光速云', '暮光加速']);

// 验证无重复 ID 或品牌名
const ids = new Set(BRANDS.map((b) => b.id));
const names = new Set(BRANDS.map((b) => b.name));
assert.equal(ids.size, 30, 'Duplicate brand id found');
assert.equal(names.size, 30, 'Duplicate brand name found');

// 验证已下架的 15元月狸不存在
assert.equal(PLANS.some((p) => p.name.includes('月狸') || p.priceYuan === 15 && p.brandId === 'kuaili'), false, 'Discontinued 15元月狸 must not exist');

// 验证第十二章基线数据
const xiaoli = PLANS.find((p) => p.id === 'kuaili-xiaoli');
assert.ok(xiaoli);
assert.equal(xiaoli.priceYuan, 22);
assert.equal(xiaoli.quotaGb, 150);
assert.equal(calcUnitCostPerGb(xiaoli.priceYuan, xiaoli.quotaGb).value.toFixed(3), '0.147');
assert.equal(calcUnitCostPerGb(17.6, 150).value.toFixed(3), '0.117');

const senli = PLANS.find((p) => p.id === 'kuaili-senli');
assert.ok(senli);
assert.equal(senli.priceYuan, 120);
assert.equal(calcAnnualTotalQuota(senli.quotaGb), 792);
assert.equal(calcUnitCostPerGb(120, 792).value.toFixed(3), '0.152');

const liwang100 = PLANS.find((p) => p.id === 'kuaili-liwang-100');
assert.ok(liwang100);
assert.equal(calcUnitCostPerGb(liwang100.priceYuan, liwang100.quotaGb).value.toFixed(3), '0.990');

const muguangAnnual = PLANS.find((p) => p.id === 'muguang-annual');
assert.ok(muguangAnnual);
assert.equal(calcAnnualTotalQuota(muguangAnnual.quotaGb), 840);
assert.equal(calcUnitCostPerGb(109, 840).value.toFixed(3), '0.130');
assert.equal(calcAnnualMonthlyEquivalent(109).value.toFixed(2), '9.08');

const muguangBasic = PLANS.find((p) => p.id === 'muguang-basic');
assert.ok(muguangBasic);
assert.equal(calcUnitCostPerGb(20, 120).value.toFixed(3), '0.167');

// 验证未知流量不参与计算并返回 '—'
const dalaoyunMonthly = PLANS.find((p) => p.id === 'dalaoyun-monthly');
assert.ok(dalaoyunMonthly);
assert.equal(dalaoyunMonthly.quotaGb, null);
assert.equal(calcUnitCostPerGb(dalaoyunMonthly.priceYuan, dalaoyunMonthly.quotaGb).formatted, '—');

// 验证全部推广链接格式完整且无空值
for (const b of BRANDS) {
  assert.ok(b.affiliateUrl.startsWith('http://') || b.affiliateUrl.startsWith('https://'), `Invalid URL for ${b.name}`);
  assert.ok(b.affiliateUrl.includes('code='), `Missing code= param for ${b.name}`);
}

console.log(`[test:pricing] PASS! Brands: ${BRANDS.length}, Plans: ${PLANS.length}, Coupons: ${COUPONS.length}`);
