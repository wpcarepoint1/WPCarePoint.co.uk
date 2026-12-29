import { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';
import type { ImageSeoAsset } from '../../data/imageSeoData';
import { isSafeBlogImageUrl } from '../../lib/markdownParser';
import { ResponsivePicture } from '../ui/ResponsivePicture';

interface BlogCardMediaProps {
  asset: ImageSeoAsset;
  customImageUrl?: string;
  customImageAlt?: string;
  title: string;
  sizes?: string;
  priority?: 'eager' | 'lazy';
  aspectClass?: string;
  figureClassName?: string;
  imgClassName?: string;
  caption?: string | false;
  captionClassName?: string;
}

/**
 * Renders either a validated CMS featured image (with graceful fallback if it
 * fails to load) or the optimised local AVIF/WebP ResponsivePicture asset.
 */
export function BlogCardMedia({
  asset,
  customImageUrl,
  customImageAlt,
  title,
  sizes = '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw',
  priority = 'lazy',
  aspectClass = 'aspect-[16/10]',
  figureClassName = 'overflow-hidden rounded-xl border border-[#e3ebef] bg-[#eef3f6]',
  imgClassName = 'h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]',
  caption = false,
  captionClassName = 'px-5 py-3.5 bg-white border-t border-[#e9eff2] text-xs font-medium text-[#57626c] leading-relaxed',
}: BlogCardMediaProps) {
  const [customFailed, setCustomFailed] = useState(false);

  useEffect(() => {
    setCustomFailed(false);
  }, [customImageUrl]);

  const hasValidCustomImage =
    Boolean(customImageUrl) &&
    isSafeBlogImageUrl(customImageUrl) &&
    !customFailed;

  if (hasValidCustomImage && customImageUrl) {
    const isEager = priority === 'eager';
    const effectiveAlt = customImageAlt?.trim() || title;
    return (
      <figure className={figureClassName}>
        <div className={`${aspectClass} overflow-hidden bg-[#eef3f6]`}>
          <img
            src={customImageUrl}
            alt={effectiveAlt}
            loading={isEager ? 'eager' : 'lazy'}
            decoding={isEager ? 'sync' : 'async'}
            fetchPriority={isEager ? 'high' : 'auto'}
            referrerPolicy="no-referrer"
            onError={() => setCustomFailed(true)}
            className={imgClassName}
          />
        </div>
        {caption && <figcaption className={captionClassName}>{caption}</figcaption>}
      </figure>
    );
  }

  return (
    <ResponsivePicture
      asset={asset}
      alt={customImageAlt?.trim() || asset.alt || title}
      priority={priority}
      aspectClass={aspectClass}
      sizes={sizes}
      caption={caption}
      figureClassName={figureClassName}
      captionClassName={captionClassName}
      imgClassName={imgClassName}
    />
  );
}

/**
 * Minimal typographic media placeholder used when an article card has no image.
 */
export function BlogMediaFallback({ title }: { title: string }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-[#f2f7f9] p-6 text-center text-[#57626c]">
      <BookOpen className="mb-2 h-6 w-6 text-[#00749c]" aria-hidden="true" />
      <p className="text-xs font-medium leading-snug text-[#003b4f] line-clamp-2">{title}</p>
    </div>
  );
}
