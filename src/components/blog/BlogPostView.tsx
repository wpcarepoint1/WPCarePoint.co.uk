import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Calendar, Check, Clock, Link2, User } from 'lucide-react';
import {
  buildImageObjectJsonLd,
  getBlogPostImageAsset,
} from '../../data/imageSeoData';
import {
  formatUkDate,
  isSafeBlogImageUrl,
  isStaticDocumentPath,
  tokeniseInlineMarkdown,
  type ParsedBlogPost,
} from '../../lib/markdownParser';
import { applyRouteSeo } from '../../utils/routeSeo';
import { BRAND_LOGO_ABSOLUTE_URL } from '../ui/BrandLogo';
import { CtaSection } from '../ui/CtaSection';
import { ResponsivePicture } from '../ui/ResponsivePicture';

interface BlogPostViewProps {
  post: ParsedBlogPost;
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
  onNavigateHome,
  onNavigatePath,
}: BlogPostViewProps) {
  const postAsset = getBlogPostImageAsset(post.slug, post.category);
  const [copiedLink, setCopiedLink] = useState(false);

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
    applyRouteSeo({
      title: post.metaTitle,
      description: post.description,
      canonicalUrl: post.canonicalUrl,
      ogTitle: post.ogTitle || post.metaTitle,
      ogDescription: post.ogDescription || post.description,
      image: postAsset,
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
            image: {
              '@id': `${post.canonicalUrl}#primaryimage`,
            },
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
          buildImageObjectJsonLd(postAsset, post.canonicalUrl, {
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

  const headings = post.blocks.filter(
    (b): b is { type: 'h2'; id: string; text: string } => b.type === 'h2'
  );

  const companionIsSpa = Boolean(
    post.companionPostPath &&
      post.companionPostPath.startsWith('/') &&
      !isStaticDocumentPath(post.companionPostPath)
  );
  const serviceIsSpa =
    post.relatedServicePath.startsWith('/') &&
    !isStaticDocumentPath(post.relatedServicePath);

  return (
    <>
      <section className="bg-white border-b border-[#dde6eb] pt-28 pb-14 lg:pt-36 lg:pb-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <nav
            aria-label="Breadcrumb"
            className="mb-6 flex flex-wrap items-center gap-2 text-xs font-mono uppercase tracking-[0.1em] text-[#57626c]"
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
            <span aria-hidden="true">/</span>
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
            <span aria-hidden="true">/</span>
            <span className="text-[#003b4f] font-semibold">{post.category}</span>
          </nav>

          <p className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#00749c] mb-3">
            {post.category} · UK Technical Guide
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-[#003b4f] leading-[1.1] mb-5">
            {post.title}
          </h1>
          <p className="text-base sm:text-lg text-[#57626c] leading-relaxed mb-6">
            {post.description}
          </p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-5 border-t border-[#dde6eb] text-xs text-[#57626c]">
            <span className="inline-flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
              {post.author}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
              Published{' '}
              <time dateTime={post.datePublished}>
                {formatUkDate(post.datePublished)}
              </time>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
              {post.readingTime}
            </span>
            <button
              type="button"
              onClick={() => void handleCopyArticleUrl()}
              aria-live="polite"
              className="ml-auto inline-flex min-h-[44px] sm:min-h-[32px] items-center gap-1.5 rounded-lg border border-[#dde6eb] bg-[#f7f9fa] hover:border-[#00749c] px-2.5 py-1 text-xs font-semibold text-[#003b4f] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#0d653b]" aria-hidden="true" />
                  <span>Link copied</span>
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                  <span>Copy guide link</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      <section className="bg-[#f7f9fa] py-14 lg:py-20 border-b border-[#dde6eb]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-10">
          {post.featuredImageUrl && isSafeBlogImageUrl(post.featuredImageUrl) ? (
            <figure className="overflow-hidden rounded-3xl border border-[#dde6eb] bg-[#eef3f6] shadow-[0_18px_40px_-24px_rgba(0,59,79,0.2)]">
              <img
                src={post.featuredImageUrl}
                alt={post.featuredImageAlt || post.title}
                referrerPolicy="no-referrer"
                className="aspect-[16/9] w-full object-cover"
              />
              {post.featuredImageAlt && (
                <figcaption className="px-6 py-4 bg-white border-t border-[#e9eff2] text-xs font-medium text-[#57626c]">
                  {post.featuredImageAlt}
                </figcaption>
              )}
            </figure>
          ) : (
            <ResponsivePicture
              asset={postAsset}
              priority="eager"
              aspectClass="aspect-[16/9]"
              sizes="(max-width: 896px) 100vw, 896px"
              caption={`${post.title} — ${postAsset.caption}`}
              figureClassName="group rounded-3xl overflow-hidden border border-[#dde6eb] bg-[#eef3f6] shadow-[0_18px_40px_-24px_rgba(0,59,79,0.2)]"
              captionClassName="px-6 py-4 bg-white border-t border-[#e9eff2] text-xs font-medium text-[#57626c]"
            />
          )}

          {post.summaryAnswer && (
            <div
              id="quick-answer-summary"
              className="rounded-2xl border border-[#00749c]/40 bg-white p-6"
            >
              <p className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#00749c] mb-2">
                Quick Answer
              </p>
              <p className="text-sm sm:text-base text-[#003b4f] leading-relaxed">
                <InlineText text={post.summaryAnswer} onNavigatePath={onNavigatePath} />
              </p>
            </div>
          )}

          {headings.length > 0 && (
            <aside
              aria-label="Article contents"
              className="rounded-2xl border border-[#dde6eb] bg-white p-6"
            >
              <p className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#00749c] mb-3">
                In this guide
              </p>
              <ol className="space-y-2 text-sm text-[#003b4f]">
                {headings.map((h) => (
                  <li key={h.id}>
                    <a
                      href={`#${h.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        scrollToBlogHeading(h.id);
                      }}
                      className="hover:text-[#00749c] underline-offset-4 hover:underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded"
                    >
                      {h.text}
                    </a>
                  </li>
                ))}
              </ol>
            </aside>
          )}

          <article className="min-w-0 rounded-3xl border border-[#dde6eb] bg-white p-6 sm:p-11 space-y-5 text-[#2e2e2e] leading-relaxed">
            {post.blocks.map((block, idx) => {
              if (block.type === 'h2') {
                return (
                  <h2
                    key={idx}
                    id={block.id}
                    className="scroll-mt-28 pt-5 first:pt-0 font-display text-2xl font-semibold tracking-tight text-[#003b4f]"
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
                  <ul key={idx} className="space-y-2.5 pl-5 list-disc marker:text-[#00749c]">
                    {block.items.map((item, itemIdx) => (
                      <li key={itemIdx} className="text-sm sm:text-base leading-relaxed">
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
                      <li key={itemIdx} className="text-sm sm:text-base leading-relaxed">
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
                    className="rounded-2xl border border-[#dde6eb] bg-[#f7f9fa] px-5 py-4 space-y-2 text-sm sm:text-base text-[#003b4f]"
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
                    className="w-full max-w-full overflow-x-auto rounded-2xl border border-[#dde6eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                  >
                    <table className="w-full text-left border-collapse text-sm">
                      <thead className="bg-[#003b4f] text-white">
                        <tr>
                          {block.headers.map((header, hIdx) => (
                            <th key={hIdx} scope="col" className="px-4 py-3 font-semibold">
                              <InlineText text={header} onNavigatePath={onNavigatePath} />
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#dde6eb] bg-white">
                        {block.rows.map((row, rIdx) => (
                          <tr key={rIdx} className="hover:bg-[#f7f9fa] transition-colors">
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className={
                                  cIdx === 0
                                    ? 'px-4 py-3 font-semibold text-[#003b4f]'
                                    : 'px-4 py-3 text-[#2e2e2e]'
                                }
                              >
                                <InlineText text={cell} onNavigatePath={onNavigatePath} />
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
                    className="overflow-hidden rounded-2xl border border-[#dde6eb] bg-[#f7f9fa]"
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
                <p key={idx} className="text-sm sm:text-base leading-relaxed">
                  <InlineText text={block.text} onNavigatePath={onNavigatePath} />
                </p>
              );
            })}
            {post.tags && post.tags.length > 0 && (
              <div className="pt-5 mt-6 border-t border-[#e9eff2] flex flex-wrap items-center gap-2 text-xs text-[#57626c]">
                <span className="font-semibold text-[#003b4f]">Topics:</span>
                {post.tags.map((tag) => (
                  <span key={tag} className="font-mono text-[#00749c]">
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </article>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="flex flex-wrap items-center gap-5">
              <a
                href="/blog/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/blog/');
                }}
                className="inline-flex items-center gap-2 min-h-[44px] text-sm font-semibold text-[#003b4f] hover:text-[#00749c] transition-colors"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>All UK Technical Guides</span>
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
                  target={!companionIsSpa && post.companionPostPath.startsWith('http') ? '_blank' : undefined}
                  rel={!companionIsSpa && post.companionPostPath.startsWith('http') ? 'noopener noreferrer' : undefined}
                  className="inline-flex items-center gap-1.5 min-h-[44px] text-sm font-semibold text-[#00749c] hover:text-[#003b4f] underline underline-offset-4 transition-colors"
                >
                  <span>{post.companionPostLabel}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
            </div>

            <a
              href={post.relatedServicePath}
              onClick={(e) => {
                if (serviceIsSpa) {
                  e.preventDefault();
                  onNavigatePath(post.relatedServicePath);
                }
              }}
              target={!serviceIsSpa && post.relatedServicePath.startsWith('http') ? '_blank' : undefined}
              rel={!serviceIsSpa && post.relatedServicePath.startsWith('http') ? 'noopener noreferrer' : undefined}
              className="inline-flex items-center gap-2 min-h-[44px] rounded-full bg-[#00749c] hover:bg-[#00b2d4] text-white hover:text-[#003b4f] px-5 py-2.5 text-sm font-semibold transition-colors"
            >
              <span>{post.relatedServiceLabel}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      <CtaSection
        eyebrow="Work With WPCarePoint UK"
        headline="Have a WordPress or WooCommerce site you would like us to review?"
        description="Email wpcarepoint@gmail.com with your website URL and priorities for straightforward written feedback."
        mailtoSubject={`Technical Review Enquiry — ${post.metaTitle}`}
        contactRouteHref="/contact/"
        contactRouteLabel="Contact WPCarePoint"
        onNavigatePath={onNavigatePath}
      />
    </>
  );
}
