import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  Link2,
} from 'lucide-react';
import { useSiteContent } from '../../context/SiteContentContext';
import {
  buildImageObjectJsonLd,
  getAbsoluteImageUrl,
  getBlogPostImageAsset,
} from '../../data/imageSeoData';
import {
  buildBlogFilterHref,
  getRelatedBlogPosts,
} from '../../lib/blogDiscovery';
import {
  formatUkDate,
  isStaticDocumentPath,
  tokeniseInlineMarkdown,
  type ParsedBlogPost,
} from '../../lib/markdownParser';
import { applyRouteSeo } from '../../utils/routeSeo';
import { useScrollSpy } from '../MotionPrimitives';
import { BRAND_LOGO_ABSOLUTE_URL } from '../ui/BrandLogo';
import { Button } from '../ui/Button';
import { CtaSection } from '../ui/CtaSection';
import { BlogCardMedia } from './BlogCardMedia';

interface BlogPostViewProps {
  post: ParsedBlogPost;
  allPosts?: ParsedBlogPost[];
  onNavigateHome: (hash?: string) => void;
  onNavigatePath: (path: string) => void;
}

const getScrollBehavior = (): ScrollBehavior =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ? 'auto'
    : 'smooth';

function scrollToBlogHeading(id: string) {
  const target = document.getElementById(id);
  if (!target) return;
  target.scrollIntoView({ behavior: getScrollBehavior() });
  if (typeof window !== 'undefined' && window.location.hash !== `#${id}`) {
    window.history.replaceState({}, '', `${window.location.pathname}#${id}`);
  }
}

function InlineText({
  text,
  onNavigatePath,
}: {
  text: string;
  onNavigatePath?: (path: string) => void;
}) {
  const tokens = tokeniseInlineMarkdown(text);
  return (
    <>
      {tokens.map((tok, idx) => {
        if (tok.type === 'bold') {
          return (
            <strong key={idx} className="font-semibold text-[#003b4f]">
              {tok.value}
            </strong>
          );
        }
        if (tok.type === 'italic') {
          return (
            <em key={idx} className="italic">
              {tok.value}
            </em>
          );
        }
        if (tok.type === 'code') {
          return (
            <code
              key={idx}
              className="rounded bg-[#edf3f6] px-1.5 py-0.5 font-mono text-[0.88em] text-[#003b4f] [overflow-wrap:anywhere]"
            >
              {tok.value}
            </code>
          );
        }
        if (tok.type === 'link') {
          const isStaticDoc = isStaticDocumentPath(tok.href);
          const isHashAnchor = tok.href.startsWith('#');
          const isMailto = tok.href.startsWith('mailto:');
          const isInternalSpaRoute =
            tok.href.startsWith('/') && !tok.href.startsWith('//') && !isStaticDoc;

          return (
            <a
              key={idx}
              href={tok.href}
              {...(isInternalSpaRoute
                ? {
                    onClick: (e) => {
                      if (onNavigatePath) {
                        e.preventDefault();
                        onNavigatePath(tok.href);
                      }
                    },
                  }
                : isHashAnchor
                ? {
                    onClick: (e) => {
                      e.preventDefault();
                      scrollToBlogHeading(tok.href.slice(1));
                    },
                  }
                : isStaticDoc || isMailto
                ? {}
                : { target: '_blank', rel: 'noopener noreferrer' })}
              className="font-medium text-[#00749c] hover:text-[#003b4f] underline underline-offset-4 transition-colors rounded [overflow-wrap:anywhere] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
            >
              {tok.label}
            </a>
          );
        }
        return <span key={idx}>{tok.value}</span>;
      })}
    </>
  );
}

export function BlogPostView({
  post,
  allPosts,
  onNavigateHome,
  onNavigatePath,
}: BlogPostViewProps) {
  const { blogPosts: contextPosts, ensureBlogPostsLoaded } = useSiteContent();
  const postAsset = getBlogPostImageAsset(post.slug, post.category);
  const [copiedLink, setCopiedLink] = useState(false);
  const [readingProgress, setReadingProgress] = useState(0);
  const articleRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const el = articleRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const viewportHeight = window.innerHeight || 1;
      const startOffset = Math.min(viewportHeight * 0.22, 160);
      const totalScrollable = rect.height - viewportHeight + startOffset;
      if (totalScrollable <= 0) {
        setReadingProgress(rect.top <= startOffset ? 1 : 0);
        return;
      }
      const progressed = (startOffset - rect.top) / totalScrollable;
      const clamped = Math.max(0, Math.min(1, progressed));
      setReadingProgress(clamped);
    };

    const scheduleUpdate = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, [post.slug]);

  useEffect(() => {
    if ((!allPosts || allPosts.length === 0) && contextPosts.length === 0) {
      void ensureBlogPostsLoaded();
    }
  }, [allPosts, contextPosts.length, ensureBlogPostsLoaded]);

  const eligiblePool = useMemo(() => {
    if (allPosts && allPosts.length > 0) return allPosts;
    return contextPosts;
  }, [allPosts, contextPosts]);

  const relatedPosts = useMemo(
    () => getRelatedBlogPosts(post, eligiblePool, 3),
    [eligiblePool, post]
  );

  const headings = useMemo(
    () =>
      post.blocks.filter(
        (b): b is { type: 'h2'; id: string; text: string } => b.type === 'h2'
      ),
    [post.blocks]
  );
  const headingIds = useMemo(() => headings.map((h) => h.id), [headings]);
  const activeHeadingId = useScrollSpy(headingIds, 180);
  const showToc = headings.length >= 2;
  const showUpdatedDate = Boolean(
    post.dateModified && post.dateModified !== post.datePublished
  );

  const handleCopyArticleUrl = async () => {
    try {
      await navigator.clipboard.writeText(post.canonicalUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // Clipboard blocked in restricted browser contexts
    }
  };

  useEffect(() => {
    const customImgUrl = post.featuredImageUrl
      ? getAbsoluteImageUrl(post.featuredImageUrl)
      : undefined;
    const imageAlt = post.featuredImageAlt?.trim() || `${post.title} — ${postAsset.alt}`;

    applyRouteSeo({
      title: post.metaTitle,
      description: post.description,
      canonicalUrl: post.canonicalUrl,
      ogTitle: post.ogTitle || post.metaTitle,
      ogDescription: post.ogDescription || post.description,
      image: postAsset,
      imageUrlOverride: post.featuredImageUrl,
      imageAltOverride: post.featuredImageAlt,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Article',
            headline: post.title,
            description: post.description,
            url: post.canonicalUrl,
            inLanguage: 'en-GB',
            datePublished: post.datePublished,
            dateModified: post.dateModified,
            articleSection: post.category,
            ...(post.tags && post.tags.length > 0 ? { keywords: post.tags.join(', ') } : {}),
            image: customImgUrl
              ? { '@id': `${post.canonicalUrl}#primaryimage` }
              : { '@id': `${post.canonicalUrl}#primaryimage` },
            author: {
              '@type': 'Organization',
              name: post.author,
              url: 'https://wpcarepoint.co.uk/about/',
            },
            publisher: {
              '@type': 'ProfessionalService',
              name: 'WPCarePoint',
              url: 'https://wpcarepoint.co.uk/',
              logo: BRAND_LOGO_ABSOLUTE_URL,
            },
            mainEntityOfPage: {
              '@type': 'WebPage',
              '@id': post.canonicalUrl,
            },
            speakable: {
              '@type': 'SpeakableSpecification',
              cssSelector: ['h1', '#quick-answer-summary'],
            },
          },
          customImgUrl
            ? {
                '@type': 'ImageObject',
                '@id': `${post.canonicalUrl}#primaryimage`,
                url: customImgUrl,
                contentUrl: customImgUrl,
                name: post.title,
                caption: imageAlt,
                description: imageAlt,
                representativeOfPage: true,
                inLanguage: 'en-GB',
                creator: {
                  '@type': 'Organization',
                  name: 'WPCarePoint',
                  url: 'https://wpcarepoint.co.uk/',
                },
              }
            : buildImageObjectJsonLd(postAsset, post.canonicalUrl, {
                customCaption: `${post.title} — ${postAsset.caption}`,
              }),
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              {
                '@type': 'ListItem',
                position: 1,
                name: 'Home',
                item: 'https://wpcarepoint.co.uk/',
              },
              {
                '@type': 'ListItem',
                position: 2,
                name: 'Blog',
                item: 'https://wpcarepoint.co.uk/blog/',
              },
              {
                '@type': 'ListItem',
                position: 3,
                name: post.metaTitle,
                item: post.canonicalUrl,
              },
            ],
          },
        ],
      },
    });
  }, [post, postAsset]);

  const companionIsSpa = Boolean(
    post.companionPostPath &&
      post.companionPostPath.startsWith('/') &&
      !isStaticDocumentPath(post.companionPostPath)
  );
  const serviceIsSpa =
    post.relatedServicePath.startsWith('/') &&
    !isStaticDocumentPath(post.relatedServicePath);

  const categoryFilterHref = buildBlogFilterHref({ category: post.category });

  const progressPercent = Math.round(readingProgress * 100);

  return (
    <>
      <div
        className="fixed top-0 left-0 right-0 z-[60] h-[3px] bg-[#003b4f]/10 pointer-events-none"
        role="progressbar"
        aria-label="Article reading progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progressPercent}
      >
        <div
          className="h-full w-full origin-left bg-gradient-to-r from-[#00749c] to-[#00b2d4] will-change-transform motion-reduce:transition-none"
          style={{ transform: `scale3d(${readingProgress}, 1, 1)` }}
        />
      </div>

      {/* Article Header */}
      <section className="bg-white border-b border-[#dde6eb] pt-28 pb-12 lg:pt-36 lg:pb-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-4xl">
            <nav
              aria-label="Breadcrumb"
              className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-[#57626c]"
            >
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateHome();
                }}
                className="inline-flex items-center min-h-[44px] sm:min-h-0 hover:text-[#00749c] transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
              >
                Home
              </a>
              <ChevronRight className="h-3.5 w-3.5 text-[#8c9ba5]" aria-hidden="true" />
              <a
                href="/blog/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/blog/');
                }}
                className="inline-flex items-center min-h-[44px] sm:min-h-0 hover:text-[#00749c] transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
              >
                Blog
              </a>
              <ChevronRight className="h-3.5 w-3.5 text-[#8c9ba5]" aria-hidden="true" />
              <a
                href={categoryFilterHref}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath(categoryFilterHref);
                }}
                className="inline-flex items-center min-h-[44px] sm:min-h-0 font-semibold text-[#003b4f] hover:text-[#00749c] transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
              >
                {post.category}
              </a>
            </nav>

            <p className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#00749c] mb-3">
              {post.category} · UK Guide
            </p>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.95rem] font-semibold tracking-[-0.025em] text-[#003b4f] leading-[1.1] mb-5 text-balance">
              {post.title}
            </h1>

            <p className="text-base sm:text-lg text-[#57626c] leading-relaxed mb-7 max-w-3xl">
              {post.description}
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-5 border-t border-[#dde6eb] text-xs sm:text-sm text-[#57626c]">
              <span className="font-medium text-[#003b4f]">{post.author}</span>
              <span aria-hidden="true">·</span>
              <span>
                Published{' '}
                <time dateTime={post.datePublished}>
                  {formatUkDate(post.datePublished)}
                </time>
              </span>
              {showUpdatedDate && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    Updated{' '}
                    <time dateTime={post.dateModified}>
                      {formatUkDate(post.dateModified)}
                    </time>
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{post.readingTime}</span>

              <button
                type="button"
                onClick={() => void handleCopyArticleUrl()}
                aria-live="polite"
                className="sm:ml-auto inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-1.5 rounded-lg border border-[#dde6eb] bg-[#f7f9fa] hover:border-[#00749c] px-3 py-1.5 text-xs font-semibold text-[#003b4f] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#0d653b]" aria-hidden="true" />
                    <span>Link copied</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                    <span>Copy link</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Main Reading Canvas */}
      <section className="bg-[#f7f9fa] py-12 lg:py-16 border-b border-[#dde6eb]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          {/* Featured Visual */}
          <div className="max-w-5xl">
            <BlogCardMedia
              asset={postAsset}
              customImageUrl={post.featuredImageUrl}
              customImageAlt={post.featuredImageAlt}
              title={post.title}
              priority="eager"
              aspectClass="aspect-[16/9]"
              sizes="(max-width: 1024px) 100vw, 1024px"
              caption={post.featuredImageAlt || `${post.title} — ${postAsset.caption}`}
              figureClassName="overflow-hidden rounded-2xl border border-[#dde6eb] bg-[#eef3f6]"
              captionClassName="px-5 py-3.5 bg-white border-t border-[#e5edf1] text-xs text-[#57626c]"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Primary Reading Column */}
            <div className="lg:col-span-8 min-w-0 space-y-7">
              {post.summaryAnswer && (
                <div
                  id="quick-answer-summary"
                  className="rounded-2xl border border-[#00749c]/35 bg-white p-6 sm:p-7"
                >
                  <p className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#00749c] mb-2">
                    Quick Answer
                  </p>
                  <p className="text-sm sm:text-base text-[#003b4f] leading-relaxed">
                    <InlineText text={post.summaryAnswer} onNavigatePath={onNavigatePath} />
                  </p>
                </div>
              )}

              {/* Mobile / Tablet Collapsible Table of Contents */}
              {showToc && (
                <details className="lg:hidden rounded-2xl border border-[#dde6eb] bg-white group">
                  <summary className="flex min-h-[48px] items-center justify-between gap-3 px-5 py-3.5 text-sm font-semibold text-[#003b4f] cursor-pointer list-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-2xl">
                    <span>In this guide ({headings.length} sections)</span>
                    <ChevronDown
                      className="h-4 w-4 text-[#00749c] transition-transform duration-150 group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <ol className="px-5 pb-5 pt-1 border-t border-[#eff4f7] space-y-2.5 text-sm text-[#003b4f]">
                    {headings.map((h, i) => (
                      <li key={h.id}>
                        <a
                          href={`#${h.id}`}
                          onClick={(e) => {
                            e.preventDefault();
                            scrollToBlogHeading(h.id);
                          }}
                          className="inline-flex min-h-[36px] items-center gap-2 hover:text-[#00749c] transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                        >
                          <span className="text-xs font-mono text-[#57626c] tabular-nums">
                            {String(i + 1).padStart(2, '0')}
                          </span>
                          <span>{h.text}</span>
                        </a>
                      </li>
                    ))}
                  </ol>
                </details>
              )}

              <article
                ref={articleRef}
                className="min-w-0 rounded-2xl border border-[#dde6eb] bg-white p-6 sm:p-10 lg:p-12"
              >
                <div className="max-w-[72ch] space-y-5 text-[#2e2e2e] leading-[1.72]">
                  {post.blocks.map((block, idx) => {
                    if (block.type === 'h2') {
                      return (
                        <h2
                          key={idx}
                          id={block.id}
                          className="scroll-mt-28 pt-6 first:pt-0 font-display text-2xl font-semibold tracking-[-0.02em] text-[#003b4f] leading-snug"
                        >
                          {block.text}
                        </h2>
                      );
                    }
                    if (block.type === 'h3') {
                      return (
                        <h3
                          key={idx}
                          id={block.id}
                          className="scroll-mt-28 pt-3 font-display text-lg font-semibold text-[#003b4f]"
                        >
                          {block.text}
                        </h3>
                      );
                    }
                    if (block.type === 'ul') {
                      return (
                        <ul
                          key={idx}
                          className="space-y-2.5 pl-5 list-disc marker:text-[#00749c]"
                        >
                          {block.items.map((item, itemIdx) => (
                            <li
                              key={itemIdx}
                              className="text-sm sm:text-[15.5px] leading-[1.7]"
                            >
                              <InlineText text={item} onNavigatePath={onNavigatePath} />
                            </li>
                          ))}
                        </ul>
                      );
                    }
                    if (block.type === 'ol') {
                      return (
                        <ol
                          key={idx}
                          className="space-y-2.5 pl-5 list-decimal marker:text-[#00749c] marker:font-semibold"
                        >
                          {block.items.map((item, itemIdx) => (
                            <li
                              key={itemIdx}
                              className="text-sm sm:text-[15.5px] leading-[1.7]"
                            >
                              <InlineText text={item} onNavigatePath={onNavigatePath} />
                            </li>
                          ))}
                        </ol>
                      );
                    }
                    if (block.type === 'blockquote') {
                      return (
                        <blockquote
                          key={idx}
                          className="rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-5 py-4 space-y-2 text-sm sm:text-[15px] text-[#003b4f]"
                        >
                          {block.lines.map((line, lineIdx) => (
                            <p key={lineIdx} className="leading-relaxed">
                              <InlineText text={line} onNavigatePath={onNavigatePath} />
                            </p>
                          ))}
                        </blockquote>
                      );
                    }
                    if (block.type === 'table') {
                      return (
                        <div
                          key={idx}
                          tabIndex={0}
                          role="region"
                          aria-label={block.headers.join(', ') || 'Guide reference table'}
                          className="w-full max-w-full overflow-x-auto rounded-xl border border-[#dde6eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                        >
                          <table className="w-full text-left border-collapse text-sm">
                            <thead className="bg-[#003b4f] text-white">
                              <tr>
                                {block.headers.map((header, hIdx) => (
                                  <th
                                    key={hIdx}
                                    scope="col"
                                    className="px-4 py-3 font-semibold whitespace-nowrap"
                                  >
                                    <InlineText
                                      text={header}
                                      onNavigatePath={onNavigatePath}
                                    />
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#dde6eb] bg-white">
                              {block.rows.map((row, rIdx) => (
                                <tr
                                  key={rIdx}
                                  className="hover:bg-[#f7f9fa] transition-colors"
                                >
                                  {row.map((cell, cIdx) => (
                                    <td
                                      key={cIdx}
                                      className={
                                        cIdx === 0
                                          ? 'px-4 py-3 font-semibold text-[#003b4f]'
                                          : 'px-4 py-3 text-[#2e2e2e]'
                                      }
                                    >
                                      <InlineText
                                        text={cell}
                                        onNavigatePath={onNavigatePath}
                                      />
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      );
                    }
                    if (block.type === 'image') {
                      return (
                        <figure
                          key={idx}
                          className="overflow-hidden rounded-xl border border-[#dde6eb] bg-[#f7f9fa]"
                        >
                          <img
                            src={block.src}
                            alt={block.alt}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-full max-h-[520px] object-cover"
                          />
                          {block.alt && (
                            <figcaption className="px-4 py-2.5 text-xs text-[#57626c] bg-white border-t border-[#e9eff2]">
                              {block.alt}
                            </figcaption>
                          )}
                        </figure>
                      );
                    }
                    return (
                      <p key={idx} className="text-sm sm:text-[15.5px] leading-[1.72]">
                        <InlineText text={block.text} onNavigatePath={onNavigatePath} />
                      </p>
                    );
                  })}

                  {post.tags && post.tags.length > 0 && (
                    <div className="pt-6 mt-8 border-t border-[#e8eff3] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#57626c]">
                      <span className="font-semibold text-[#003b4f]">Topics:</span>
                      {post.tags.map((tag) => {
                        const tagHref = buildBlogFilterHref({ tag });
                        return (
                          <a
                            key={tag}
                            href={tagHref}
                            onClick={(e) => {
                              e.preventDefault();
                              onNavigatePath(tagHref);
                            }}
                            className="inline-flex min-h-[32px] items-center font-mono text-[#00749c] hover:text-[#003b4f] hover:underline underline-offset-4 transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                          >
                            #{tag}
                          </a>
                        );
                      })}
                    </div>
                  )}
                </div>
              </article>

              {/* Footer navigation inside reading column */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <div className="flex flex-wrap items-center gap-6">
                  <a
                    href="/blog/"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigatePath('/blog/');
                    }}
                    className="inline-flex items-center gap-2 min-h-[44px] text-sm font-semibold text-[#003b4f] hover:text-[#00749c] transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>All guides</span>
                  </a>

                  {post.companionPostPath && post.companionPostLabel && (
                    <a
                      href={post.companionPostPath}
                      onClick={(e) => {
                        if (companionIsSpa) {
                          e.preventDefault();
                          onNavigatePath(post.companionPostPath!);
                        }
                      }}
                      target={
                        !companionIsSpa && post.companionPostPath.startsWith('http')
                          ? '_blank'
                          : undefined
                      }
                      rel={
                        !companionIsSpa && post.companionPostPath.startsWith('http')
                          ? 'noopener noreferrer'
                          : undefined
                      }
                      className="inline-flex items-center gap-1.5 min-h-[44px] text-sm font-semibold text-[#00749c] hover:text-[#003b4f] underline underline-offset-4 transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                    >
                      <span>{post.companionPostLabel}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  )}
                </div>

                <Button
                  href={post.relatedServicePath}
                  onClick={(e) => {
                    if (serviceIsSpa) {
                      e.preventDefault();
                      onNavigatePath(post.relatedServicePath);
                    }
                  }}
                  variant="primary"
                  size="md"
                >
                  <span>{post.relatedServiceLabel}</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </Button>
              </div>
            </div>

            {/* Sticky Desktop Sidebar */}
            <aside
              aria-label="Guide navigation and related service"
              className="lg:col-span-4 space-y-6 lg:sticky lg:top-28"
            >
              {showToc && (
                <nav
                  aria-label="On this page"
                  className="hidden lg:block rounded-2xl border border-[#dde6eb] bg-white p-6"
                >
                  <p className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#00749c] mb-4">
                    In this guide
                  </p>
                  <ol className="space-y-2 text-sm">
                    {headings.map((h, idx) => {
                      const isActive = activeHeadingId === h.id;
                      return (
                        <li key={h.id}>
                          <a
                            href={`#${h.id}`}
                            aria-current={isActive ? 'location' : undefined}
                            onClick={(e) => {
                              e.preventDefault();
                              scrollToBlogHeading(h.id);
                            }}
                            className={`flex items-start gap-2.5 rounded-md py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                              isActive
                                ? 'text-[#00749c] font-semibold'
                                : 'text-[#57626c] hover:text-[#003b4f]'
                            }`}
                          >
                            <span className="mt-0.5 text-xs font-mono tabular-nums opacity-70 shrink-0">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="leading-snug">{h.text}</span>
                          </a>
                        </li>
                      );
                    })}
                  </ol>
                </nav>
              )}

              <div className="rounded-2xl border border-[#dde6eb] bg-white p-6 space-y-4">
                <p className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#00749c]">
                  Related Service
                </p>
                <p className="text-sm text-[#57626c] leading-relaxed">
                  Need help applying these recommendations safely on a staging site?
                  Explore our dedicated UK service or reserve a quick scoping call.
                </p>
                <div className="flex flex-col gap-2.5 pt-1">
                  <Button
                    href={post.relatedServicePath}
                    onClick={(e) => {
                      if (serviceIsSpa) {
                        e.preventDefault();
                        onNavigatePath(post.relatedServicePath);
                      }
                    }}
                    variant="primary"
                    size="sm"
                    className="w-full justify-between"
                  >
                    <span className="truncate">{post.relatedServiceLabel}</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </Button>
                  <Button
                    href="/book-appointment/"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigatePath('/book-appointment/');
                    }}
                    variant="secondary"
                    size="sm"
                    className="w-full justify-center"
                  >
                    <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Book a Consultation</span>
                  </Button>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Related Published Articles */}
      {relatedPosts.length > 0 && (
        <section
          aria-labelledby="related-guides-heading"
          className="bg-white border-b border-[#dde6eb] py-14 lg:py-18"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#00749c]">
                  Continue Reading
                </p>
                <h2
                  id="related-guides-heading"
                  className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#003b4f]"
                >
                  Related WordPress guides
                </h2>
              </div>
              <a
                href="/blog/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/blog/');
                }}
                className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 text-sm font-semibold text-[#00749c] hover:text-[#003b4f] transition-colors whitespace-nowrap rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
              >
                <span>Browse all guides</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {relatedPosts.map((related) => {
                const relAsset = getBlogPostImageAsset(related.slug, related.category);
                return (
                  <article
                    key={related.slug}
                    className="group flex flex-col justify-between rounded-2xl border border-[#dde6eb] bg-white overflow-hidden hover:border-[#00749c]/55 transition-colors duration-200"
                  >
                    <div>
                      <a
                        href={related.routePath}
                        aria-hidden="true"
                        tabIndex={-1}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigatePath(related.routePath);
                        }}
                        className="block bg-[#eef3f6]"
                      >
                        <BlogCardMedia
                          asset={relAsset}
                          customImageUrl={related.featuredImageUrl}
                          customImageAlt={related.featuredImageAlt}
                          title={related.title}
                          priority="lazy"
                          aspectClass="aspect-[16/10]"
                          sizes="(max-width: 768px) 100vw, 33vw"
                          figureClassName="w-full overflow-hidden border-b border-[#e8eff3] bg-[#eef3f6]"
                        />
                      </a>
                      <div className="p-5 space-y-2.5">
                        <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#57626c]">
                          <span className="font-semibold text-[#00749c]">
                            {related.category}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{related.readingTime}</span>
                        </div>
                        <h3 className="font-display text-lg font-semibold leading-snug text-[#003b4f] group-hover:text-[#00749c] transition-colors">
                          <a
                            href={related.routePath}
                            onClick={(e) => {
                              e.preventDefault();
                              onNavigatePath(related.routePath);
                            }}
                            className="rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                          >
                            {related.title}
                          </a>
                        </h3>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      <CtaSection
        eyebrow="Work With WPCarePoint UK"
        headline="Have a WordPress or WooCommerce site you would like us to review?"
        description="Book a focused UK consultation slot or email wpcarepoint@gmail.com with your website URL and priorities for straightforward written feedback."
        mailtoSubject={`Technical Review Enquiry — ${post.metaTitle}`}
        contactRouteHref="/book-appointment/"
        contactRouteLabel="Book a Consultation"
        onNavigatePath={onNavigatePath}
      />
    </>
  );
}
