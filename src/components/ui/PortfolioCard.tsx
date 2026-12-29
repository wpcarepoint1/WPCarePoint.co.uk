import { useState } from 'react';
import { ArrowUpRight, Check, Layers } from 'lucide-react';
import type { PortfolioShowcaseItem } from '../../data/homepageData';
import { getImageAssetByUrl } from '../../data/imageSeoData';
import { SpotlightCard } from './SpotlightCard';
import { buildAvifSrcSet, buildWebpSrcSet } from '../../utils/responsiveImage';

interface PortfolioCardProps {
  item: PortfolioShowcaseItem;
}

export function PortfolioCard({ item }: PortfolioCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const asset = getImageAssetByUrl(item.imageUrl);

  return (
    <SpotlightCard
      as="article"
      className="group wpc-studio-card h-full rounded-3xl border border-[#d6e2e8] bg-white overflow-hidden flex flex-col justify-between hover:border-[#00749c] shadow-[0_16px_38px_-24px_rgba(0,59,79,0.16)]"
    >
      <div>
        <a
          href={item.externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-hidden="true"
          tabIndex={-1}
          className="block aspect-[16/10] bg-[#eef3f6] overflow-hidden border-b border-[#e9eff2] focus-visible:outline-none"
        >
          {imgFailed ? (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-[#57626c]">
              <Layers className="h-7 w-7 mb-2 text-[#00749c]" aria-hidden="true" />
              <p className="text-xs font-medium text-center">{item.scope}</p>
            </div>
          ) : (
            <picture>
              <source
                type="image/avif"
                srcSet={buildAvifSrcSet(item.imageUrl, asset.width)}
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
              <source
                type="image/webp"
                srcSet={buildWebpSrcSet(item.imageUrl, asset.width)}
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
              <img
                src={item.imageUrl}
                alt={item.imageAlt}
                width={asset.width}
                height={asset.height}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="wpc-media-reveal w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035]"
              />
            </picture>
          )}
        </a>

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <span className="font-semibold text-[#00749c]">{item.eyebrow}</span>
            <span className="text-[#57626c]" aria-hidden="true">
              ·
            </span>
            <span className="text-[#57626c]">{item.scope}</span>
          </div>

          <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#003b4f] mt-3 leading-snug">
            {item.title}
          </h3>

          <p className="text-sm sm:text-[15px] text-[#2e2e2e] mt-3 leading-relaxed">
            {item.summary}
          </p>

          <ul className="mt-6 pt-5 border-t border-[#e9eff2] grid grid-cols-1 sm:grid-cols-2 gap-3">
            {item.serviceTracks.map((track) => (
              <li
                key={track}
                className="flex items-start gap-2.5 text-sm text-[#2e2e2e] leading-snug"
              >
                <Check
                  className="h-4 w-4 text-[#00749c] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{track}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="px-6 sm:px-8 py-4 bg-[#f7f9fa] border-t border-[#e9eff2] flex flex-wrap items-center justify-between gap-3">
        <a
          href={item.externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2.5 min-h-[44px] text-sm font-semibold text-[#00749c] hover:text-[#003b4f] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md group/link"
        >
          <span>{item.externalLabel}</span>
          <span
            aria-hidden="true"
            className="h-7 w-7 rounded-full bg-white border border-[#dde6eb] text-[#00749c] inline-flex items-center justify-center transition-all duration-200 group-hover/link:border-[#00749c] group-hover/link:bg-[#00749c] group-hover/link:text-white group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 group-focus-visible/link:border-[#00749c] group-focus-visible/link:bg-[#00749c] group-focus-visible/link:text-white group-focus-visible/link:translate-x-0.5 group-focus-visible/link:-translate-y-0.5"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
          </span>
        </a>
        <span className="text-xs font-mono text-[#57626c]">
          {item.externalUrl.includes('fiverr.com')
            ? 'Opens official Fiverr portfolio'
            : item.externalUrl.startsWith('/')
            ? 'Opens case page'
            : 'Opens external project link'}
        </span>
      </div>
    </SpotlightCard>
  );
}
