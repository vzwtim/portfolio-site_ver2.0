// scripts/gen-images.mjs (ESM)
// Generates missing optimized WebP variants under public/optimized from
// public/images. Runs as part of `npm run build` so adding an image without
// running `npm run images:build` locally can no longer ship 404s through
// the custom image loader (src/lib/imageLoader.js).
//
// Only missing variants are generated (mtime comparison is unreliable in
// CI/Vercel checkouts). To force a full rebuild locally, run
// `npm run images:clean` first.
//
// No extra dependencies: directory walking uses node:fs, and sharp is the
// copy Next.js itself bundles. If sharp is unavailable the build continues
// with a warning instead of failing the deploy.
import path from 'node:path';
import fs from 'node:fs/promises';

const INPUT_DIR = 'public/images';
const OUT_DIR = 'public/optimized';
const THUMB_WIDTHS = [320, 480];
const DISPLAY_WIDTHS = [1200, 1600, 2400];

let sharp;
try {
  sharp = (await import('sharp')).default;
} catch {
  console.warn('[gen-images] sharp not available; skipping variant generation');
  process.exit(0);
}

async function walk(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else if (/\.(jpe?g|png|webp)$/i.test(entry.name)) files.push(full);
  }
  return files;
}

const exists = async (p) => {
  try {
    await fs.stat(p);
    return true;
  } catch {
    return false;
  }
};

await fs.mkdir(OUT_DIR, { recursive: true });

const blurMapPath = path.join(OUT_DIR, 'blur-map.json');
const blurMap = {};
try {
  Object.assign(blurMap, JSON.parse(await fs.readFile(blurMapPath, 'utf-8')));
} catch (e) {
  if (e.code !== 'ENOENT') throw e;
}

const files = await walk(INPUT_DIR);
let generated = 0;

for (const inPath of files) {
  const rel = path.relative(INPUT_DIR, inPath);
  const relDir = path.dirname(rel);
  const baseName = path.basename(rel).replace(/\.(jpg|jpeg|png|webp)$/i, '');
  let fileProcessed = false;

  const jobs = [
    ...THUMB_WIDTHS.map((w) => ({
      out: path.join(OUT_DIR, 'thumbs', relDir, `${baseName}-${w}.webp`),
      width: w,
      quality: 70,
    })),
    ...DISPLAY_WIDTHS.map((w) => ({
      out: path.join(OUT_DIR, 'display', relDir, `${baseName}-${w}.webp`),
      width: w,
      quality: 75,
    })),
  ];

  for (const job of jobs) {
    if (await exists(job.out)) continue;
    await fs.mkdir(path.dirname(job.out), { recursive: true });
    await sharp(inPath)
      .resize({ width: job.width, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: job.quality })
      .toFile(job.out);
    generated += 1;
    fileProcessed = true;
  }

  const blurKey = `/images/${rel.replace(/\\/g, '/')}`;
  if (!blurMap[blurKey] || fileProcessed) {
    const blurBuf = await sharp(inPath)
      .resize({ width: 24, fit: 'inside' })
      .webp({ quality: 50 })
      .toBuffer();
    blurMap[blurKey] = `data:image/webp;base64,${blurBuf.toString('base64')}`;
  }
}

await fs.writeFile(blurMapPath, JSON.stringify(blurMap, null, 2));
console.log(`[gen-images] generated ${generated} missing variants (${files.length} source images checked)`);
