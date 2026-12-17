import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const BRAND_ICON_DIR = path.join(ROOT, 'public', 'icons', 'brands');

// 30家独立品牌原创识别图形（声明为本站原创识别图形，不冒充官方商标）
const BRAND_LIST = [
  { id: 'kuaili', label: '狸', c1: '#1678D2', c2: '#FF9845', motif: 'fox' },
  { id: 'jilianyun', label: '极', c1: '#20B8AB', c2: '#1678D2', motif: 'cloud' },
  { id: 'guangnianti', label: '光', c1: '#FF9845', c2: '#D96318', motif: 'ray' },
  { id: 'dalaoyun', label: '佬', c1: '#4A9B77', c2: '#18364C', motif: 'shield' },
  { id: 'guangsuyun', label: '速', c1: '#1678D2', c2: '#73C5F5', motif: 'plane' },
  { id: 'muguang', label: '暮', c1: '#D96318', c2: '#FF9845', motif: 'sunset' },
  { id: 'edgenova', label: 'EN', c1: '#1678D2', c2: '#20B8AB', motif: 'orbit' },
  { id: 'sujie', label: '界', c1: '#20B8AB', c2: '#73C5F5', motif: 'wing' },
  { id: 'liulianyun', label: '榴', c1: '#FF9845', c2: '#4A9B77', motif: 'hex' },
  { id: 'xingdaomeng', label: '星', c1: '#4A9B77', c2: '#20B8AB', motif: 'star' },
  { id: 'weituyun', label: '兔', c1: '#1678D2', c2: '#73C5F5', motif: 'arc' },
  { id: 'weifeng', label: '风', c1: '#20B8AB', c2: '#4A9B77', motif: 'breeze' },
  { id: 'feimao', label: '猫', c1: '#FF9845', c2: '#1678D2', motif: 'plane' },
  { id: 'u1s1', label: 'U1', c1: '#4A9B77', c2: '#1678D2', motif: 'compass' },
  { id: 'ermaoyun', label: '二', c1: '#1678D2', c2: '#FF9845', motif: 'cloud' },
  { id: 'shanyue', label: '闪', c1: '#20B8AB', c2: '#FF9845', motif: 'wing' },
  { id: 'zhuguangyun', label: '逐', c1: '#FF9845', c2: '#73C5F5', motif: 'ray' },
  { id: 'wuyoulianjie', label: '忧', c1: '#4A9B77', c2: '#73C5F5', motif: 'shield' },
  { id: 'lingmao', label: '灵', c1: '#1678D2', c2: '#20B8AB', motif: 'hex' },
  { id: 'kuajie', label: '跨', c1: '#20B8AB', c2: '#D96318', motif: 'arc' },
  { id: 'feiv', label: 'FV', c1: '#FF9845', c2: '#18364C', motif: 'plane' },
  { id: 'tiziyun', label: '梯', c1: '#4A9B77', c2: '#FF9845', motif: 'compass' },
  { id: 'langwang', label: '浪', c1: '#1678D2', c2: '#73C5F5', motif: 'breeze' },
  { id: 'lingdongyun', label: '动', c1: '#20B8AB', c2: '#4A9B77', motif: 'orbit' },
  { id: 'yinxingren', label: '隐', c1: '#D96318', c2: '#18364C', motif: 'shield' },
  { id: 'shenxing', label: '神', c1: '#1678D2', c2: '#D96318', motif: 'wing' },
  { id: 'huanquti', label: '环', c1: '#4A9B77', c2: '#1678D2', motif: 'orbit' },
  { id: 'shandianshu', label: '鼠', c1: '#FF9845', c2: '#20B8AB', motif: 'ray' },
  { id: 'yunjiexian', label: '线', c1: '#20B8AB', c2: '#1678D2', motif: 'arc' },
  { id: 'quanqiuyun', label: '全', c1: '#1678D2', c2: '#4A9B77', motif: 'compass' },
];

function buildBrandSvg(b) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none">
  <defs>
    <linearGradient id="g-${b.id}" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${b.c1}"/>
      <stop offset="100%" stop-color="${b.c2}"/>
    </linearGradient>
  </defs>
  <rect x="2" y="2" width="44" height="44" rx="12" fill="url(#g-${b.id})"/>
  <circle cx="37" cy="11" r="4" fill="rgba(255,255,255,0.28)"/>
  <path d="M8 38c6-5 14-7 32-4" stroke="rgba(255,255,255,0.3)" stroke-width="1.8" stroke-linecap="round"/>
  <text x="24" y="30" text-anchor="middle" fill="#FFFFFF" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="${b.label.length > 1 ? 15 : 19}" font-weight="700">${b.label}</text>
</svg>
`;
}

async function main() {
  await fs.mkdir(BRAND_ICON_DIR, { recursive: true });
  for (const b of BRAND_LIST) {
    await fs.writeFile(path.join(BRAND_ICON_DIR, `${b.id}.svg`), buildBrandSvg(b), 'utf-8');
  }
  console.log(`[icons] Generated ${BRAND_LIST.length} brand identification SVGs.`);

  // 从 favicon.svg / logo-mark.svg 生成 apple-touch-icon.png (180x180) 与 favicon.ico (32x32 PNG-in-ICO)
  const markPath = path.join(ROOT, 'public', 'logo-mark.svg');
  const markBuf = await fs.readFile(markPath);
  await sharp(markBuf)
    .resize(180, 180)
    .png()
    .toFile(path.join(ROOT, 'public', 'apple-touch-icon.png'));

  const png32 = await sharp(markBuf).resize(32, 32).png().toBuffer();
  // 写入标准单图 ICO 容器 (PNG payload)
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type = 1 (icon)
  header.writeUInt16LE(1, 4); // count = 1
  const entry = Buffer.alloc(16);
  entry.writeUInt8(32, 0); // width
  entry.writeUInt8(32, 1); // height
  entry.writeUInt8(0, 2);  // colors
  entry.writeUInt8(0, 3);  // reserved
  entry.writeUInt16LE(1, 4); // planes
  entry.writeUInt16LE(32, 6); // bpp
  entry.writeUInt32LE(png32.length, 8); // size
  entry.writeUInt32LE(22, 12); // offset
  await fs.writeFile(path.join(ROOT, 'public', 'favicon.ico'), Buffer.concat([header, entry, png32]));
  console.log('[icons] Generated apple-touch-icon.png (180x180) and favicon.ico (32x32).');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
