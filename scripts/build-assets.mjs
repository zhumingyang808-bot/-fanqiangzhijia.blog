import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'assets', 'sky-originals');
const OUT_DIR = path.join(ROOT, 'public', 'images', 'sky');
const TARGET_WIDTHS = [480, 768, 1024, 1440, 1920];
const SCENES = ['sky-home', 'sky-fox', 'sky-library', 'sky-tools', 'sky-footer'];

async function findSourceFile(scene) {
  for (const ext of ['.png', '.jpg', '.jpeg', '.webp']) {
    const candidate = path.join(SRC_DIR, `${scene}${ext}`);
    try {
      await fs.access(candidate);
      return candidate;
    } catch {
      // continue
    }
  }
  return null;
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const manifest = {};

  for (const scene of SCENES) {
    const src = await findSourceFile(scene);
    if (!src) {
      console.warn(`[build:assets] Missing source for ${scene} in ${SRC_DIR}`);
      continue;
    }
    const meta = await sharp(src).metadata();
    const origW = meta.width || 0;
    const origH = meta.height || 0;
    const generatedWidths = [];

    for (const w of TARGET_WIDTHS) {
      // 不超过原始尺寸虚假放大
      const actualW = origW > 0 && w > origW ? origW : w;
      if (generatedWidths.includes(actualW)) continue;

      const webpOut = path.join(OUT_DIR, `${scene}-${actualW}.webp`);
      const avifOut = path.join(OUT_DIR, `${scene}-${actualW}.avif`);

      await sharp(src)
        .resize({ width: actualW, withoutEnlargement: true })
        .webp({ quality: 82, effort: 4 })
        .toFile(webpOut);

      await sharp(src)
        .resize({ width: actualW, withoutEnlargement: true })
        .avif({ quality: 62, effort: 4 })
        .toFile(avifOut);

      generatedWidths.push(actualW);
    }

    manifest[scene] = {
      source: path.basename(src),
      originalWidth: origW,
      originalHeight: origH,
      widths: generatedWidths,
    };
    console.log(`[build:assets] ${scene}: ${origW}x${origH} -> ${generatedWidths.join(', ')}px (webp+avif)`);
  }

  // 生成 OG 分享图 1200x630
  const homeSrc = await findSourceFile('sky-home');
  if (homeSrc) {
    await sharp(homeSrc)
      .resize(1200, 630, { fit: 'cover', position: 'center' })
      .webp({ quality: 85 })
      .toFile(path.join(ROOT, 'public', 'og-home.webp'));
    await sharp(homeSrc)
      .resize(1200, 630, { fit: 'cover', position: 'center' })
      .webp({ quality: 85 })
      .toFile(path.join(ROOT, 'public', 'og-default.webp'));
    console.log('[build:assets] Generated og-home.webp & og-default.webp (1200x630)');
  }

  await fs.writeFile(
    path.join(OUT_DIR, 'manifest.json'),
    JSON.stringify(manifest, null, 2),
    'utf-8'
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
