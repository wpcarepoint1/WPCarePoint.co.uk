import { useState, type MouseEvent } from 'react';
import { ArrowRight, ArrowUpRight, ImageOff } from 'lucide-react';
import {
  isSafeHttpUrl,
  PORTFOLIO_ATTRIBUTION_LABELS,
  PORTFOLIO_SERVICE_LABEL_BY_ROUTE,
  type PublicPortfolioCaseStudy,
} from '../../lib/portfolioTypes';
import { prefetchRoute } from '../../routeLoader';

export type PortfolioCardVariant =
  | 'editorial'
  | 'grid'
  | 'featured'
  | 'compact'
  | 'preview';

interface PortfolioProjectCardProps {
  project: PublicPortfolioCaseStudy;
  variant?: PortfolioCardVariant;
  onNavigatePath?: (path: string) => void;
  priority?: 'eager' | 'lazy';
  showAttribution?: boolean;
}

function ProjectImageFrame({
  src,
  alt,
  title,
  aspectClass,
  priority = 'lazy',
  className = '',
}: {
  src: string;
  alt: string;
  title: string;
  aspectClass: string;
  priority?: 'eager' | 'lazy';
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${aspectClass} w-full bg-gradient-to-br from-[#eef4f7] via-[#e4eef3] to-[#d9e7ee] flex flex-col items-center justify-center p-6 text-center text-[#003b4f] ${className}`}
      >
        <ImageOff className="h-7 w-7 text-[#00749c]/70 mb-2" aria-hidden="true" />
        <p className="text-xs font-semibold line-clamp-2 max-w-[220px]">{title}</p>
      </div>
    );
  }

  return (
    <div className={`${aspectClass} w-full overflow-hidden bg-[#eef3f6] ${className}`}>
      <img
        src={src}
        alt={alt}
        width={1200}
        height={750}
        loading={priority}
        decoding={priority === 'eager' ? 'sync' : 'async'}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
      />
    </div>
  );
}

export function PortfolioProjectCard({
  project,
  variant = 'grid',
  onNavigatePath,
  priority = 'lazy',
  showAttribution = true,
}: PortfolioProjectCardProps) {
  const href = `/portfolio/${project.slug}/`;
  const primaryServiceRoute = project.relatedServiceRoutes?.[0];
  const primaryServiceLabel = primaryServiceRoute
    ? PORTFOLIO_SERVICE_LABEL_BY_ROUTE[primaryServiceRoute] || ''
    : '';
  const safeExternalUrl =
    project.externalUrl && isSafeHttpUrl(project.externalUrl) ? project.externalUrl : '';
  const verifiedTechs = (project.technologies || []).filter(Boolean).slice(0, 4);

  const handleOpen = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!onNavigatePath) return;
    e.preventDefault();
    onNavigatePath(href);
  };

  if (variant === 'preview') {
    return (
      <article className="group relative overflow-hidden rounded-2xl border border-[#d6e2e8] bg-[#002836] shadow-[0_18px_38px_-24px_rgba(0,59,79,0.28)] transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-[#00749c] motion-reduce:transition-none motion-reduce:hover:translate-y-0">
        <a
          href={href}
          onMouseEnter={() => prefetchRoute('/portfolio/')}
          onClick={handleOpen}
          className="block relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00b2d4]"
        >
          <ProjectImageFrame
            src={project.featuredImageUrl}
            alt={project.featuredImageAlt}
            title={project.title}
            aspectClass="aspect-[16/10]"
            priority={priority}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#001d28]/90 via-[#001d28]/45 to-transparent"
          />
          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 space-y-1.5 text-white">
            <p className="text-xs font-medium text-[#b4e6f2]">
              {project.category}
              {primaryServiceLabel ? ` · ${primaryServiceLabel}` : ''}
            </p>
            <h3 className="text-lg sm:text-xl font-semibold tracking-tight leading-snug text-balance">
              {project.title}
            </h3>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/90 pt-1">
              <span>View Case Study</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true" />
            </p>
          </div>
        </a>
      </article>
    );
  }

  if (variant === 'featured') {
    return (
      <article className="group grid grid-cols-1 lg:grid-cols-12 items-stretch overflow-hidden rounded-3xl border border-[#d6e2e8] bg-white shadow-[0_22px_50px_-30px_rgba(0,59,79,0.24)] transition-[border-color,box-shadow] duration-200 hover:border-[#00749c]/70 motion-reduce:transition-none">
        <a
          href={href}
          onMouseEnter={() => prefetchRoute('/portfolio/')}
          onClick={handleOpen}
          className="lg:col-span-7 block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00749c]"
        >
          <ProjectImageFrame
            src={project.featuredImageUrl}
            alt={project.featuredImageAlt}
            title={project.title}
            aspectClass="aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[340px]"
            priority={priority}
          />
        </a>

        <div className="lg:col-span-5 flex flex-col justify-between p-6 sm:p-8 lg:p-9 space-y-6">
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#57626c]">
              <span className="font-semibold text-[#00749c]">{project.category}</span>
              {primaryServiceLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{primaryServiceLabel}</span>
                </>
              )}
              {project.clientIndustry && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{project.clientIndustry}</span>
                </>
              )}
            </div>

            <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[#003b4f] leading-[1.18] text-balance">
              <a
                href={href}
                onClick={handleOpen}
                className="hover:text-[#00749c] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded"
              >
                {project.title}
              </a>
            </h2>

            {project.summary && (
              <p className="text-sm sm:text-[15px] text-[#57626c] leading-relaxed">
                {project.summary}
              </p>
            )}

            {verifiedTechs.length > 0 && (
              <p className="text-xs font-mono text-[#003b4f] pt-1">
                {verifiedTechs.join(' · ')}
              </p>
            )}

            {showAttribution && (
              <p className="text-xs text-[#57626c]">
                {PORTFOLIO_ATTRIBUTION_LABELS[project.attributionType]}
              </p>
            )}
          </div>

          <div className="pt-4 border-t border-[#e9eff2] flex flex-wrap items-center justify-between gap-3">
            <a
              href={href}
              onClick={handleOpen}
              className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[#00749c] hover:text-[#003b4f] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md px-1"
            >
              <span>View Case Study</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true" />
            </a>
            {safeExternalUrl && (
              <a
                href={safeExternalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold text-[#57626c] hover:text-[#003b4f] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md px-1"
              >
                <span>Live Site</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </article>
    );
  }

  if (variant === 'compact') {
    return (
      <article className="group flex flex-col justify-between rounded-2xl border border-[#d6e2e8] bg-white hover:border-[#00749c]/70 overflow-hidden transition-[border-color,transform] duration-200 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
        <div>
          <a
            href={href}
            onClick={handleOpen}
            className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00749c]"
          >
            <ProjectImageFrame
              src={project.featuredImageUrl}
              alt={project.featuredImageAlt}
              title={project.title}
              aspectClass="aspect-[16/10]"
              priority={priority}
            />
          </a>
          <div className="p-4 sm:p-5 space-y-2">
            <p className="text-xs text-[#57626c]">
              <span className="font-semibold text-[#00749c]">{project.category}</span>
              {verifiedTechs[0] ? (
                <>
                  <span aria-hidden="true"> · </span>
                  <span>{verifiedTechs[0]}</span>
                </>
              ) : null}
            </p>
            <h3 className="text-base font-semibold text-[#003b4f] leading-snug">
              <a
                href={href}
                onClick={handleOpen}
                className="hover:text-[#00749c] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded"
              >
                {project.title}
              </a>
            </h3>
            {project.summary && (
              <p className="text-xs sm:text-sm text-[#57626c] leading-relaxed line-clamp-2">
                {project.summary}
              </p>
            )}
          </div>
        </div>
        <div className="px-4 sm:px-5 pb-4 pt-2 border-t border-[#eef3f6]">
          <a
            href={href}
            onClick={handleOpen}
            className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#00749c] hover:text-[#003b4f] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded"
          >
            <span>View Case Study</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true" />
          </a>
        </div>
      </article>
    );
  }

  // 'editorial' and 'grid' variants
  const isEditorial = variant === 'editorial';
  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-[#d6e2e8] bg-white hover:border-[#00749c]/70 overflow-hidden shadow-[0_14px_34px_-26px_rgba(0,59,79,0.22)] transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div>
        <a
          href={href}
          onMouseEnter={() => prefetchRoute('/portfolio/')}
          onClick={handleOpen}
          className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00749c]"
        >
          <ProjectImageFrame
            src={project.featuredImageUrl}
            alt={project.featuredImageAlt}
            title={project.title}
            aspectClass={isEditorial ? 'aspect-[16/9]' : 'aspect-[16/10]'}
            priority={priority}
          />
        </a>

        <div className={`${isEditorial ? 'p-6 sm:p-7 space-y-3.5' : 'p-5 sm:p-6 space-y-3'}`}>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#57626c]">
            <span className="font-semibold text-[#00749c]">{project.category}</span>
            {primaryServiceLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span>{primaryServiceLabel}</span>
              </>
            )}
          </div>

          <h2 className={`${isEditorial ? 'text-xl sm:text-2xl' : 'text-lg'} font-semibold text-[#003b4f] leading-snug text-balance`}>
            <a
              href={href}
              onClick={handleOpen}
              className="hover:text-[#00749c] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded"
            >
              {project.title}
            </a>
          </h2>

          {project.summary && (
            <p className={`text-sm text-[#57626c] leading-relaxed ${isEditorial ? 'line-clamp-3' : 'line-clamp-2'}`}>
              {project.summary}
            </p>
          )}

          {verifiedTechs.length > 0 && (
            <p className="text-xs font-mono text-[#003b4f] pt-0.5">
              {verifiedTechs.join(' · ')}
            </p>
          )}

          {showAttribution && (
            <p className="text-[11px] text-[#57626c]">
              {PORTFOLIO_ATTRIBUTION_LABELS[project.attributionType]}
            </p>
          )}
        </div>
      </div>

      <div className={`${isEditorial ? 'px-6 sm:px-7 pb-6' : 'px-5 sm:px-6 pb-5'} pt-3 border-t border-[#eef3f6] flex items-center justify-between gap-3`}>
        <a
          href={href}
          onClick={handleOpen}
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#00749c] hover:text-[#003b4f] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded"
        >
          <span>View Case Study</span>
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true" />
        </a>
        {safeExternalUrl && (
          <a
            href={safeExternalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center gap-1 text-xs font-semibold text-[#57626c] hover:text-[#003b4f] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded"
          >
            <span>Live Site</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        )}
      </div>
    </article>
  );
}
