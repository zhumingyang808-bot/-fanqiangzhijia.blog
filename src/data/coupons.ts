export interface CouponRecord {
  brandId: string;
  brandName: string;
  code: string;
  altCaseCode?: string;
  discountNote: string;
  applicableScope: string;
  status: '已核对优惠码' | '汇总补充待结算页确认';
}

export const COUPONS: CouponRecord[] = [
  { brandId: 'kuaili', brandName: '快狸', code: 'kl888', discountNote: '8 折优惠', applicableScope: '符合活动条件的套餐（狸王等特殊套餐以结算页为准）', status: '已核对优惠码' },
  { brandId: 'jilianyun', brandName: '极连云', code: 'jly888', altCaseCode: 'JLY888', discountNote: '具体折扣以结算页为准', applicableScope: '通用结算页尝试', status: '已核对优惠码' },
  { brandId: 'guangnianti', brandName: '光年梯', code: 'gnt80', altCaseCode: 'GNT80', discountNote: '具体折扣以结算页为准', applicableScope: '通用结算页尝试', status: '已核对优惠码' },
  { brandId: 'dalaoyun', brandName: '大佬云', code: 'dly88', discountNote: '具体折扣以结算页为准', applicableScope: '文末汇总提供', status: '汇总补充待结算页确认' },
  { brandId: 'edgenova', brandName: 'edgenova', code: 'xk808', discountNote: '具体折扣以结算页为准', applicableScope: '文末汇总提供', status: '汇总补充待结算页确认' },
  { brandId: 'sujie', brandName: '速界', code: 'sujie888', discountNote: '具体折扣以结算页为准', applicableScope: '文末汇总提供', status: '汇总补充待结算页确认' },
  { brandId: 'liulianyun', brandName: '榴莲云', code: 'll88', discountNote: '具体折扣以结算页为准', applicableScope: '文末汇总提供', status: '汇总补充待结算页确认' },
  { brandId: 'xingdaomeng', brandName: '星岛梦', code: 'nmw888', discountNote: '新人注册 9 折', applicableScope: '新用户注册首单', status: '已核对优惠码' },
  { brandId: 'feimao', brandName: '飞猫', code: 'flycat888', discountNote: '具体折扣以结算页为准', applicableScope: '通用结算页尝试', status: '已核对优惠码' },
  { brandId: 'shanyue', brandName: '闪跃', code: 'kuaili', discountNote: '具体折扣以结算页为准', applicableScope: '文末汇总提供', status: '汇总补充待结算页确认' },
  { brandId: 'zhuguangyun', brandName: '逐光云', code: 'kxy80', discountNote: '具体折扣以结算页为准', applicableScope: '通用结算页尝试', status: '已核对优惠码' },
  { brandId: 'shenxing', brandName: '神行加速', code: 'sx0077', discountNote: '具体折扣以结算页为准', applicableScope: '文末汇总提供', status: '汇总补充待结算页确认' },
  { brandId: 'huanquti', brandName: '环球梯', code: 'hq66', discountNote: '具体折扣以结算页为准', applicableScope: '文末汇总提供', status: '汇总补充待结算页确认' },
  { brandId: 'shandianshu', brandName: '闪电鼠', code: 'sd88', discountNote: '具体折扣以结算页为准', applicableScope: '文末汇总提供', status: '汇总补充待结算页确认' },
  { brandId: 'yunjiexian', brandName: '云界线', code: 'yjx888', discountNote: '具体折扣以结算页为准', applicableScope: '文末汇总提供', status: '汇总补充待结算页确认' },
];
