import { useEffect } from 'react';
import { ArrowLeft, ArrowRight, Calendar, Clock, User } from 'lucide-react';
import {
  formatUkDate,
  tokeniseInlineMarkdown,
  type ParsedBlogPost,
} from '../../lib/markdownParser';
import { applyRouteSeo } from '../../utils/routeSeo';
import { CtaSection } from '../ui/CtaSection';

interface BlogPostViewProps {
  post: ParsedBlogPost;
  onNavigateHome: (hash?: string) => void;
  onNavigatePath: (path: string) => void;
}

function InlineText({ text }: { text: string }) {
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
        if (tok.type === 'code') {
          return (
            <code
              key={idx}
              className="rounded bg-[#edf3f6] px-1.5 py-0.5 font-mono text-[0.88em] text-[#003b4f]"
            >
              {tok.value}
            </code>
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
  useEffect(() => {
    applyRouteSeo({
      title: post.metaTitle,
      description: post.description,
      canonicalUrl: post.canonicalUrl,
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
            author: {
              '@type': 'Organization',
              name: post.author,
              url: 'https://wpcarepoint.co.uk/about/',
            },
            publisher: {
              '@type': 'ProfessionalService',
              name: 'WPCarePoint',
              url: 'https://wpcarepoint.co.uk/',
            },
            mainEntityOfPage: {
              '@type': 'WebPage',
              '@id': post.canonicalUrl,
            },
          },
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
  }, [post]);

  const headings = post.blocks.filter(
    (b): b is { type: 'h2'; id: string; text: string } => b.type === 'h2'
  );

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
              className="hover:text-[#00749c] transition-colors rounded"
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
              className="hover:text-[#00749c] transition-colors rounded"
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
          </div>
        </div>
      </section>

      <section className="bg-[#f7f9fa] py-14 lg:py-20 border-b border-[#dde6eb]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-10">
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
                      className="hover:text-[#00749c] underline-offset-4 hover:underline transition-colors"
                    >
                      {h.text}
                    </a>
                  </li>
                ))}
              </ol>
            </aside>
          )}

          <article className="rounded-3xl border border-[#dde6eb] bg-white p-7 sm:p-11 space-y-5 text-[#2e2e2e] leading-relaxed">
            {post.blocks.map((block, idx) => {
              if (block.type === 'h2') {
                return (
                  <h2
                    key={idx}
                    id={block.id}
                    className="scroll-mt-24 pt-5 first:pt-0 font-display text-2xl font-semibold tracking-tight text-[#003b4f]"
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
                    className="scroll-mt-24 pt-3 font-display text-lg font-semibold text-[#003b4f]"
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
                        <InlineText text={item} />
                      </li>
                    ))}
                  </ul>
                );
              }
              return (
                <p key={idx} className="text-sm sm:text-base leading-relaxed">
                  <InlineText text={block.text} />
                </p>
              );
            })}
          </article>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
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

            <a
              href={post.relatedServicePath}
              onClick={(e) => {
                e.preventDefault();
                onNavigatePath(post.relatedServicePath);
              }}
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
        description="Email contact@wpcarepoint.co.uk with your website URL and priorities for straightforward written feedback."
        mailtoSubject={`Technical Review Enquiry — ${post.metaTitle}`}
        contactRouteHref="/contact/"
        contactRouteLabel="Contact WPCarePoint"
        onNavigatePath={onNavigatePath}
      />
    </>
  );
}
