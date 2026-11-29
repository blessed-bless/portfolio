import sharp from 'sharp';
import fs from 'node:fs';
import { HERO_SLUGS, heroPlacement } from '../src/scripts/hero-layout.ts';

const W = 1920;
const H = 1280;
const placed = HERO_SLUGS.map((slug, index) => ({ slug, ...heroPlacement(index, HERO_SLUGS.length, W / H) }));
placed.sort((a, b) => a.z - b.z);

fs.mkdirSync('public/hero/covers', { recursive: true });
const layers = [];
for (const card of placed) {
  const w = Math.max(48, Math.round(card.width * W));
  const h = Math.round(w * (10 / 16));
  const left = Math.round(card.left * W - w / 2);
  const top = Math.round(card.top * H - h / 2);
  const file = `public/hero/covers/${card.slug}.webp`;
  await sharp(`public/covers/${card.slug}.jpg`)
    .resize(1280, 800, { fit: 'cover' })
    .webp({ quality: 80, effort: 5 })
    .toFile(file);
  const buf = await sharp(file)
    .resize(w, h, { fit: 'cover' })
    .modulate({ brightness: 0.45 + card.opacity * 0.55 })
    .webp({ quality: 82 })
    .toBuffer();
  layers.push({
    input: buf,
    left: Math.max(0, Math.min(W - 2, left)),
    top: Math.max(0, Math.min(H - 2, top)),
  });
  console.log(card.slug, fs.statSync(file).size);
}

const bg = await sharp({
  create: { width: W, height: H, channels: 3, background: '#0d0b12' },
}).png().toBuffer();
const out = await sharp(bg).composite(layers).webp({ quality: 84, effort: 5 }).toBuffer();
fs.writeFileSync('public/hero/hero-poster.webp', out);
console.log('poster', out.length);
