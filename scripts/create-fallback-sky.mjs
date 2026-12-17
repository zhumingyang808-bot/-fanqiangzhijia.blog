import path from 'node:path';
import sharp from 'sharp';

const OUT = path.join(process.cwd(), 'assets', 'sky-originals');

// 临时回退素材（因图像生成接口配额耗尽，后续可直接替换同名原图后运行 npm run build:assets）
const toolsSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#DCF3FF"/>
      <stop offset="55%" stop-color="#73C5F5"/>
      <stop offset="100%" stop-color="#1678D2"/>
    </linearGradient>
    <radialGradient id="sun" cx="0.82" cy="0.22" r="0.35">
      <stop offset="0%" stop-color="#FF9845" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#FF9845" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1920" height="1080" fill="url(#bg)"/>
  <rect width="1920" height="1080" fill="url(#sun)"/>
  <path d="M0 780 Q 480 690 960 760 T 1920 730 L 1920 1080 L 0 1080 Z" fill="#F8FCFF" fill-opacity="0.55"/>
  <path d="M0 860 Q 420 790 900 850 T 1920 820 L 1920 1080 L 0 1080 Z" fill="#F8FCFF" fill-opacity="0.85"/>
</svg>`;

const footerSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
  <defs>
    <linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#18364C"/>
      <stop offset="45%" stop-color="#275073"/>
      <stop offset="76%" stop-color="#D96318"/>
      <stop offset="100%" stop-color="#FF9845"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.65" cy="0.72" r="0.36">
      <stop offset="0%" stop-color="#FFE1B8" stop-opacity="0.8"/>
      <stop offset="100%" stop-color="#FF9845" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1920" height="1080" fill="url(#dusk)"/>
  <rect width="1920" height="1080" fill="url(#glow)"/>
  <path d="M0 840 Q 380 760 780 820 T 1560 800 T 1920 830 L 1920 1080 L 0 1080 Z" fill="#1E3A54" fill-opacity="0.65"/>
  <path d="M0 910 Q 460 860 960 920 T 1920 890 L 1920 1080 L 0 1080 Z" fill="#F8FCFF" fill-opacity="0.22"/>
</svg>`;

await sharp(Buffer.from(toolsSvg)).png().toFile(path.join(OUT, 'sky-tools.png'));
await sharp(Buffer.from(footerSvg)).png().toFile(path.join(OUT, 'sky-footer.png'));
console.log('[fallback-assets] Created 1920x1080 fallback PNGs for sky-tools and sky-footer.');
