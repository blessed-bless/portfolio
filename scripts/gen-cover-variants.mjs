import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const widths = [640, 960, 1280];
const roots = ['public/covers', 'public/covers/light'];

for (const root of roots) {
  const files = fs.readdirSync(root).filter((name) => name.endsWith('.jpg'));
  const outDir = path.join(root, 'opt');
  fs.mkdirSync(outDir, { recursive: true });
  for (const name of files) {
    const slug = name.replace(/\.jpg$/, '');
    const input = path.join(root, name);
    for (const width of widths) {
      const height = Math.round(width * 10 / 16);
      const image = sharp(input).resize(width, height, { fit: 'cover' });
      const webp = path.join(outDir, `${slug}-${width}.webp`);
      const avif = path.join(outDir, `${slug}-${width}.avif`);
      await image.clone().webp({ quality: 76, effort: 4 }).toFile(webp);
      await image.clone().avif({ quality: 52, effort: 4 }).toFile(avif);
      console.log(path.relative('public', webp), fs.statSync(webp).size, fs.statSync(avif).size);
    }
  }
}
