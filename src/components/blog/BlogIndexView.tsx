import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Calendar, Clock, Rss } from 'lucide-react';
import { BLOG_INDEX_SEO } from '../../lib/blogContent';
import {
  STUDIO_IMAGES,
  buildImageObjectJsonLd,
  getBlogPostImageAsset,
} from '../../data/imageSeoData';
import { useSiteContent } from '../../context/SiteContentContext';
import { formatUkDate, isSafeBlogImageUrl } from '../../lib/markdownParser';
import { applyRouteSeo } from '../../utils/routeSeo';
import { BRAND_LOGO_ABSOLUTE_URL } from '../ui/BrandLogo';
import { CtaSection } from '../ui/CtaSection';
import { ResponsivePicture } from '../ui/ResponsivePicture';

import type { ParsedBlogPost } from '../../lib/markdownParser';

interface BlogIndexViewProps {
  initialPosts?: ParsedBlogPost[];
  onNavigateHome: (hash?: string) => void;
  onNavigatePath: (path: string) => void;
}

export function BlogIndexView({
  initialPosts = [],
  onNavigateHome,
  onNavigatePath,
}: BlogIndexViewProps) {
  const { blogPosts: contextPosts, ensureBlogPostsLoaded } = useSiteContent();
  const [selectedCategory, setSelectedCategory] = useState<string>('All Guides');

  useEffect(() => {
    if (contextPosts.length === 0) {
      void ensureBlogPostsLoaded();
    }
  }, [contextPosts.length, ensureBlogPostsLoaded]);

  const blogPosts = contextPosts.length > 0 ? contextPosts : initialPosts;

  const categories = useMemo(() => {
    const unique = Array.from(new Set(blogPosts.map((post) => post.category)));
    return ['All Guides', ...unique];
  }, [blogPosts]);

  const visiblePosts = useMemo(() => {
    if (selectedCategory === 'All Guides') return blogPosts;
    return blogPosts.filter((post) => post.category === selectedCategory);
  }, [blogPosts, selectedCategory]);
  useEffect(() => {
    applyRouteSeo({
      title: BLOG_INDEX_SEO.metaTitle,
      description: BLOG_INDEX_SEO.metaDescription,
      canonicalUrl: BLOG_INDEX_SEO.canonicalUrl,
      image: STUDIO_IMAGES.wpCareDesk,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Blog',
            name: 'WPCarePoint UK WordPress & WooCommerce Blog',
            url: BLOG_INDEX_SEO.canonicalUrl,
            description: BLOG_INDEX_SEO.metaDescription,
            inLanguage: 'en-GB',
            primaryImageOfPage: {
              '@id': `${BLOG_INDEX_SEO.canonicalUrl}#primaryimage`,
            },
            publisher: {
              '@type': 'ProfessionalService',
              name: 'WPCarePoint',
              url: 'https://wpcarepoint.co.uk/',
              logo: BRAND_LOGO_ABSOLUTE_URL,
            },
            blogPost: blogPosts.map((post) => ({
              '@type': 'BlogPosting',
              headline: post.title,
              url: post.canonicalUrl,
              datePublished: post.datePublished,
              dateModified: post.dateModified,
              description: post.description,
            })),
          },
          buildImageObjectJsonLd(
            STUDIO_IMAGES.wpCareDesk,
            BLOG_INDEX_SEO.canonicalUrl
          ),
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
                item: BLOG_INDEX_SEO.canonicalUrl,
              },
            ],
          },
        ],
      },
    });
  }, [blogPosts]);

  return (
    <>
      <section className="bg-white border-b border-[#dde6eb] pt-28 pb-16 lg:pt-36 lg:pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <nav
            aria-label="Breadcrumb"
            className="mb-6 flex items-center gap-2 text-xs font-mono uppercase tracking-[0.1em] text-[#57626c]"
          >
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome();
              }}
              className="hover:text-[#00749c] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded"
            >
              Home
            </a>
            <span aria-hidden="true">/</span>
            <span className="text-[#003b4f] font-semibold">Blog</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#00749c]">
                {BLOG_INDEX_SEO.eyebrow}
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#003b4f] leading-[1.08]">
                {BLOG_INDEX_SEO.headline}
              </h1>
              <p className="text-base sm:text-lg text-[#57626c] leading-relaxed">
                {BLOG_INDEX_SEO.description}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-medium text-[#003b4f]">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f2f7f9] border border-[#dde6eb]">
                  <BookOpen className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                  {blogPosts.length} Published Guides
                </span>
                <a
                  href="/rss.xml"
                  className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f2f7f9] border border-[#dde6eb] text-[#00749c] hover:border-[#00749c] hover:text-[#003b4f] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                >
                  <Rss className="h-3.5 w-3.5" aria-hidden="true" />
                  RSS Feed (/rss.xml)
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <ResponsivePicture
                asset={STUDIO_IMAGES.wpCareDesk}
                priority="eager"
                aspectClass="aspect-[16/10]"
                sizes="(max-width: 1024px) 100vw, 50vw"
                figureClassName="group relative rounded-3xl overflow-hidden border border-[#dde6eb] bg-[#eef3f6] shadow-[0_20px_44px_-24px_rgba(0,59,79,0.22)]"
                captionClassName="px-6 py-4 bg-white border-t border-[#e9eff2] text-xs font-medium text-[#57626c]"
                withTilt
                withBeam
              />
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#f7f9fa] py-16 lg:py-24 border-b border-[#dde6eb]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div
            role="group"
            aria-label="Filter guides by category"
            className="flex flex-wrap items-center gap-2.5"
          >
            {categories.map((category) => {
              const isSelected = selectedCategory === category;
              const count =
                category === 'All Guides'
                  ? blogPosts.length
                  : blogPosts.filter((p) => p.category === category).length;
              return (
                <button
                  key={category}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedCategory(category)}
                  className={`min-h-[44px] px-4 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                    isSelected
                      ? 'bg-[#003b4f] border-[#003b4f] text-white'
                      : 'bg-white border-[#dde6eb] text-[#003b4f] hover:border-[#00749c] hover:text-[#00749c]'
                  }`}
                >
                  {category} ({count})
                </button>
              );
            })}
          </div>

          <p role="status" aria-live="polite" className="sr-only">
            Showing {visiblePosts.length} {visiblePosts.length === 1 ? 'guide' : 'guides'} in {selectedCategory}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {visiblePosts.map((post) => {
              const postAsset = getBlogPostImageAsset(post.slug, post.category);
              return (
              <article
                key={post.slug}
                className="group flex flex-col justify-between rounded-3xl border border-[#dde6eb] bg-white p-7 sm:p-9 shadow-[0_14px_34px_-24px_rgba(0,59,79,0.2)] hover:border-[#00749c]/60 transition-colors"
              >
                <div className="space-y-4">
                  <a
                    href={post.routePath}
                    aria-hidden="true"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigatePath(post.routePath);
                    }}
                    className="block rounded-2xl focus-visible:outline-none"
                  >
                    {post.featuredImageUrl && isSafeBlogImageUrl(post.featuredImageUrl) ? (
                      <figure className="mb-2 aspect-[16/10] overflow-hidden rounded-2xl border border-[#e9eff2] bg-[#eef3f6]">
                        <img
                          src={post.featuredImageUrl}
                          alt={post.featuredImageAlt || post.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </figure>
                    ) : (
                      <ResponsivePicture
                        asset={postAsset}
                        priority="lazy"
                        aspectClass="aspect-[16/10]"
                        sizes="(max-width: 768px) 100vw, 50vw"
                        caption={false}
                        figureClassName="mb-2 group/img rounded-2xl overflow-hidden border border-[#e9eff2] bg-[#eef3f6]"
                      />
                    )}
                  </a>
                  <div className="flex flex-wrap items-center gap-3 text-xs font-mono uppercase tracking-[0.08em] text-[#57626c]">
                    <span className="font-semibold text-[#00749c]">
                      {post.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      <time dateTime={post.datePublished}>
                        {formatUkDate(post.datePublished)}
                      </time>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {post.readingTime}
                    </span>
                  </div>

                  <h2 className="font-display text-2xl font-semibold tracking-tight text-[#003b4f] group-hover:text-[#00749c] transition-colors leading-snug">
                    <a
                      href={post.routePath}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigatePath(post.routePath);
                      }}
                      className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded"
                    >
                      {post.title}
                    </a>
                  </h2>

                  <p className="text-sm sm:text-base text-[#2e2e2e] leading-relaxed">
                    {post.excerpt || post.description}
                  </p>
                </div>

                <div className="pt-6 mt-6 border-t border-[#dde6eb] flex items-center justify-between gap-4">
                  <span className="text-xs text-[#57626c]">{post.author}</span>
                  <a
                    href={post.routePath}
                    aria-label={`Read guide: ${post.title}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigatePath(post.routePath);
                    }}
                    className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 text-sm font-semibold text-[#00749c] hover:text-[#003b4f] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded"
                  >
                    <span>Read guide</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </a>
                </div>
              </article>
              );
            })}
          </div>
        </div>
      </section>

      <CtaSection
        eyebrow="Need Hands-On Engineering Support?"
        headline="Turn technical checklists into a calm, staging-tested workflow."
        description="Write directly to wpcarepoint@gmail.com with your WordPress or WooCommerce URL for clear, written UK scoping."
        mailtoSubject="WPCarePoint UK Technical Guide Enquiry"
        contactRouteHref="/white-label-wordpress-support-uk/"
        contactRouteLabel="White-Label Agency Support"
        onNavigatePath={onNavigatePath}
      />
    </>
  );
}
