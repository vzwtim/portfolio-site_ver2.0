// Custom Next.js image loader.
//
// Vercel's Image Optimization quota (free tier) is exhausted, so /_next/image
// returns 402 for uncached transforms. Instead, serve the pre-generated
// variants from public/optimized (built by `npm run images:build`,
// scripts/gen-images.mjs): thumbs 320/480, display 1200/1600/2400, WebP.
// No Vercel image transformation is used at request time.
import privacyImages from '../data/privacy-images.json';

const privacyEdits = new Map(privacyImages.map(({ original, edited }) => [original, edited]));

export default function imageLoader({ src, width }) {
  // Privacy-edited originals must serve the edited file, never a derivative
  // of the unedited original (same rule as src/lib/optimizedImage.ts).
  const edited = privacyEdits.get(src);
  if (edited) return edited;

  // External images (e.g. via.placeholder.com) are served as-is.
  if (/^https?:\/\//.test(src)) return src;

  // Already-optimized or non-raster assets are served as-is:
  // /optimized/**, svg, webp, avif, gif, static imports, other public dirs.
  const match = src.match(/^\/images\/(.+)\.(jpe?g|png)$/i);
  if (!match) return src;

  const base = match[1];
  if (width <= 320) return `/optimized/thumbs/${base}-320.webp`;
  if (width <= 480) return `/optimized/thumbs/${base}-480.webp`;
  if (width <= 1200) return `/optimized/display/${base}-1200.webp`;
  if (width <= 1600) return `/optimized/display/${base}-1600.webp`;
  return `/optimized/display/${base}-2400.webp`;
}
