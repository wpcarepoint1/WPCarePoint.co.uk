import { useState } from 'react';
import { Layers } from 'lucide-react';
import type { ImageSeoAsset } from '../../data/imageSeoData';
import { buildAvifSrcSet, buildWebpSrcSet } from '../../utils/responsiveImage';
import { BorderBeam } from './BorderBeam';
import { InteractiveTiltFrame } from './InteractiveTiltFrame';

interface ResponsivePictureProps {
  asset: ImageSeoAsset;
  alt?: string;
  caption?: string | false;
  sizes?: string;
  priority?: 'eager' | 'lazy';
  aspectClass?: string;
  figureClassName?: string;
  captionClassName?: string;
  imgClassName?: string;
  withTilt?: boolean;
  withBeam?: boolean;
  beamDurationSec?: number;
}

export function ResponsivePicture({
  asset,
  alt,
  caption,
  sizes = '(max-width: 1024px) 100vw, 50vw',
  priority = 'lazy',
  aspectClass = 'aspect-[16/10]',
  figureClassName = 'group relative rounded-2xl overflow-hidden border border-[#dde6eb] bg-[#eef3f6]',
  captionClassName = 'px-5 py-3.5 bg-white border-t border-[#e9eff2] text-xs font-medium text-[#57626c] leading-relaxed',
  imgClassName = 'w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]',
  withTilt = false,
  withBeam = false,
  beamDurationSec = 10,
}: ResponsivePictureProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const effectiveAlt = alt ?? asset.alt;
  const effectiveCaption =
    caption === false ? null : caption === undefined ? asset.caption : caption;
  const isEager = priority === 'eager';

  const innerContent = (
    <>
      {withBeam && <BorderBeam durationSec={beamDurationSec} />}
      <div className={`${aspectClass} overflow-hidden bg-[#eef3f6]`}>
        {imgFailed ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-[#57626c]">
            <Layers className="h-7 w-7 mb-2 text-[#00749c]" aria-hidden="true" />
            <p className="text-xs font-medium text-center">{effectiveAlt}</p>
          </div>
        ) : (
          <picture>
            <source
              type="image/avif"
              srcSet={buildAvifSrcSet(asset.imageUrl, asset.width)}
              sizes={sizes}
            />
            <source
              type="image/webp"
              srcSet={buildWebpSrcSet(asset.imageUrl, asset.width)}
              sizes={sizes}
            />
            <img
              src={asset.imageUrl}
              alt={effectiveAlt}
              width={asset.width}
              height={asset.height}
              loading={isEager ? 'eager' : 'lazy'}
              decoding={isEager ? 'sync' : 'async'}
              fetchPriority={isEager ? 'high' : 'auto'}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className={imgClassName}
            />
          </picture>
        )}
      </div>
      {effectiveCaption && (
        <figcaption className={captionClassName}>{effectiveCaption}</figcaption>
      )}
    </>
  );

  if (withTilt) {
    return (
      <InteractiveTiltFrame as="figure" className={figureClassName}>
        {innerContent}
      </InteractiveTiltFrame>
    );
  }

  return <figure className={figureClassName}>{innerContent}</figure>;
}
