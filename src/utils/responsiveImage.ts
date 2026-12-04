/**
 * Maps local studio JPEG paths under /src/assets/images/ to responsive WebP srcSet strings.
 * Generated variants: -420.webp (420w), -800.webp (800w), .webp (fullWidth).
 */
export function buildWebpSrcSet(imageUrl: string, fullWidth: number): string | undefined {
  if (!imageUrl.startsWith('/src/assets/images/') || !imageUrl.endsWith('.jpg')) {
    return undefined;
  }
  const base = imageUrl.slice(0, -4);
  return `${base}-420.webp 420w, ${base}-800.webp 800w, ${base}.webp ${fullWidth}w`;
}
