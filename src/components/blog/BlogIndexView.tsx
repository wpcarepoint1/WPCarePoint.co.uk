import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  RotateCcw,
  Rss,
  Search,
  X,
} from 'lucide-react';
import { BLOG_INDEX_SEO } from '../../lib/blogContent';
import {
  ALL_GUIDES_CATEGORY,
  BLOG_RESOURCE_PILLARS,
  buildBlogFilterHref,
  filterAndSortBlogPosts,
  getBlogCategoryCounts,
  getBlogTagCounts,
  getLatestModifiedDate,
  sortBlogPosts,
  type BlogSortOrder,
} from '../../lib/blogDiscovery';
import {
  STUDIO_IMAGES,
  buildImageObjectJsonLd,
  getAbsoluteImageUrl,
  getBlogPostImageAsset,
} from '../../data/imageSeoData';
import { useSiteContent } from '../../context/SiteContentContext';
import { formatUkDate, type ParsedBlogPost } from '../../lib/markdownParser';
import { applyRouteSeo } from '../../utils/routeSeo';
import { FadeInUpOnScroll } from '../MotionPrimitives';
import { BRAND_LOGO_ABSOLUTE_URL } from '../ui/BrandLogo';
import { Button } from '../ui/Button';
import { CtaSection } from '../ui/CtaSection';
import { ResponsivePicture } from '../ui/ResponsivePicture';
import { BlogCardMedia } from './BlogCardMedia';

interface BlogIndexViewProps {
  initialPosts?: ParsedBlogPost[];
  onNavigateHome: (hash?: string) => void;
  onNavigatePath: (path: string) => void;
}

const POSTS_PER_PAGE = 6;
const FILTERED_POSTS_PER_PAGE = 9;

function readInitialQueryParams(): {
  query: string;
  category: string;
  tag: string;
  sort: BlogSortOrder;
  page: number;
} {
  if (typeof window === 'undefined') {
    return {
      query: '',
      category: ALL_GUIDES_CATEGORY,
      tag: '',
      sort: 'newest',
      page: 1,
    };
  }
  const params = new URLSearchParams(window.location.search);
  const rawSort = params.get('sort');
  const rawPage = Number.parseInt(params.get('page') || '1', 10);
  return {
    query: (params.get('q') || '').slice(0, 120),
    category: (params.get('category') || '').trim() || ALL_GUIDES_CATEGORY,
    tag: (params.get('tag') || '').trim(),
    sort: rawSort === 'oldest' ? 'oldest' : 'newest',
    page: Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1,
  };
}

export function BlogIndexView({
  initialPosts = [],
  onNavigateHome,
  onNavigatePath,
}: BlogIndexViewProps) {
  const {
    blogPosts: contextPosts,
    hasRefreshedCms,
    ensureBlogPostsLoaded,
    refreshSiteContent,
  } = useSiteContent();

  const initialFilters = useMemo(() => readInitialQueryParams(), []);
  const [searchQuery, setSearchQuery] = useState<string>(initialFilters.query);
  const [selectedCategory, setSelectedCategory] = useState<string>(
    initialFilters.category
  );
  const [selectedTag, setSelectedTag] = useState<string>(initialFilters.tag);
  const [sortOrder, setSortOrder] = useState<BlogSortOrder>(initialFilters.sort);
  const [currentPage, setCurrentPage] = useState<number>(initialFilters.page);

  const librarySectionRef = useRef<HTMLElement>(null);
  const didMountRef = useRef(false);
  const didTriggerRefreshRef = useRef(false);

  useEffect(() => {
    if (contextPosts.length === 0) {
      void ensureBlogPostsLoaded();
    }
    if (!hasRefreshedCms && !didTriggerRefreshRef.current) {
      didTriggerRefreshRef.current = true;
      void refreshSiteContent();
    }
  }, [contextPosts.length, ensureBlogPostsLoaded, hasRefreshedCms, refreshSiteContent]);

  // Keep local state in sync when a user clicks a category/tag link within /blog/
  useEffect(() => {
    const syncFromPopState = () => {
      const next = readInitialQueryParams();
      setSearchQuery(next.query);
      setSelectedCategory(next.category);
      setSelectedTag(next.tag);
      setSortOrder(next.sort);
      setCurrentPage(next.page);
    };
    window.addEventListener('popstate', syncFromPopState);
    return () => window.removeEventListener('popstate', syncFromPopState);
  }, []);

  const blogPosts = useMemo(
    () => sortBlogPosts(contextPosts.length > 0 ? contextPosts : initialPosts, 'newest'),
    [contextPosts, initialPosts]
  );

  const categories = useMemo(() => getBlogCategoryCounts(blogPosts), [blogPosts]);
  const tagCounts = useMemo(() => getBlogTagCounts(blogPosts, 10), [blogPosts]);
  const latestUpdated = useMemo(() => getLatestModifiedDate(blogPosts), [blogPosts]);
  const topicCount = Math.max(0, categories.length - 1);

  // If URL requested a category that doesn't exist in published posts, show All Guides cleanly
  useEffect(() => {
    if (
      blogPosts.length > 0 &&
      selectedCategory !== ALL_GUIDES_CATEGORY &&
      !categories.some((c) => c.name === selectedCategory)
    ) {
      setSelectedCategory(ALL_GUIDES_CATEGORY);
    }
  }, [blogPosts.length, categories, selectedCategory]);

  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
      selectedCategory !== ALL_GUIDES_CATEGORY ||
      selectedTag.trim() ||
      sortOrder !== 'newest'
  );

  const filteredPosts = useMemo(
    () =>
      filterAndSortBlogPosts(blogPosts, {
        query: searchQuery,
        category: selectedCategory,
        tag: selectedTag,
        sort: sortOrder,
      }),
    [blogPosts, searchQuery, selectedCategory, selectedTag, sortOrder]
  );

  const showFeaturedSlot = !hasActiveFilters && currentPage === 1 && blogPosts.length > 0;
  const featuredPost = showFeaturedSlot ? blogPosts[0] : null;
  const gridSourcePosts = useMemo(() => {
    if (!hasActiveFilters && blogPosts.length > 0) {
      return blogPosts.slice(1);
    }
    return filteredPosts;
  }, [blogPosts, filteredPosts, hasActiveFilters]);

  const pageSize = hasActiveFilters ? FILTERED_POSTS_PER_PAGE : POSTS_PER_PAGE;
  const totalPages = Math.max(1, Math.ceil(gridSourcePosts.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedGridPosts = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return gridSourcePosts.slice(start, start + pageSize);
  }, [gridSourcePosts, pageSize, safePage]);

  // Reflect filters into query string for shareable states without altering canonical /blog/
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    const nextHref = buildBlogFilterHref({
      query: searchQuery,
      category: selectedCategory,
      tag: selectedTag,
      sort: sortOrder,
      page: safePage,
    });
    const currentHref = `${window.location.pathname}${window.location.search}`;
    if (currentHref !== nextHref) {
      window.history.replaceState({}, '', `${nextHref}${window.location.hash}`);
    }
  }, [safePage, searchQuery, selectedCategory, selectedTag, sortOrder]);

  // Always preserve clean canonical https://wpcarepoint.co.uk/blog/ regardless of filter query params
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
            blogPost: blogPosts.map((post) => {
              const fallbackAsset = getBlogPostImageAsset(post.slug, post.category);
              return {
                '@type': 'BlogPosting',
                headline: post.title,
                url: post.canonicalUrl,
                datePublished: post.datePublished,
                dateModified: post.dateModified,
                description: post.description,
                articleSection: post.category,
                image: post.featuredImageUrl
                  ? getAbsoluteImageUrl(post.featuredImageUrl)
                  : getAbsoluteImageUrl(fallbackAsset.imageUrl),
              };
            }),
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

  const scrollToLibrary = useCallback(() => {
    const el = librarySectionRef.current;
    if (!el || typeof window === 'undefined') return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }, []);

  const handleResetFilters = useCallback(() => {
    setSearchQuery('');
    setSelectedCategory(ALL_GUIDES_CATEGORY);
    setSelectedTag('');
    setSortOrder('newest');
    setCurrentPage(1);
  }, []);

  const handleSelectCategory = useCallback((cat: string) => {
    setSelectedCategory(cat);
    setCurrentPage(1);
  }, []);

  const handleSelectTag = useCallback((tag: string) => {
    setSelectedTag((prev) => (prev.toLowerCase() === tag.toLowerCase() ? '' : tag));
    setCurrentPage(1);
  }, []);

  const handlePageChange = useCallback(
    (nextPage: number) => {
      const bounded = Math.max(1, Math.min(totalPages, nextPage));
      setCurrentPage(bounded);
      scrollToLibrary();
    },
    [scrollToLibrary, totalPages]
  );

  const visibleCount = hasActiveFilters ? filteredPosts.length : blogPosts.length;
  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    for (let i = 1; i <= totalPages; i += 1) {
      pages.push(i);
    }
    return pages;
  }, [totalPages]);

  const hasNonDefaultQuery = Boolean(
    searchQuery.trim() ||
      selectedCategory !== ALL_GUIDES_CATEGORY ||
      selectedTag.trim()
  );

  return (
    <>
      {/* 1. Editorial Hero */}
      <section className="bg-white border-b border-[#dde6eb] pt-28 pb-14 lg:pt-36 lg:pb-18">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <nav
            aria-label="Breadcrumb"
            className="mb-7 flex items-center gap-2 text-xs text-[#57626c]"
          >
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome();
              }}
              className="inline-flex min-h-[44px] sm:min-h-0 items-center hover:text-[#00749c] transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
            >
              Home
            </a>
            <ChevronRight className="h-3.5 w-3.5 text-[#8c9ba5]" aria-hidden="true" />
            <span aria-current="page" className="font-semibold text-[#003b4f]">
              Blog
            </span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-3">
                <span aria-hidden="true" className="h-px w-6 bg-[#00749c]/40" />
                <p className="text-xs font-mono font-semibold tracking-[0.12em] uppercase text-[#00749c]">
                  {BLOG_INDEX_SEO.eyebrow}
                </p>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.25rem] font-semibold tracking-[-0.03em] text-[#003b4f] leading-[1.08] text-balance">
                {BLOG_INDEX_SEO.headline}
              </h1>

              <p className="text-base sm:text-[17px] text-[#57626c] leading-relaxed max-w-2xl">
                {BLOG_INDEX_SEO.description}
              </p>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs sm:text-sm text-[#57626c] tabular-nums pt-1">
                <span className="font-medium text-[#003b4f]">
                  {blogPosts.length} {blogPosts.length === 1 ? 'published guide' : 'published guides'}
                </span>
                {topicCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {topicCount} {topicCount === 1 ? 'topic' : 'topics'}
                    </span>
                  </>
                )}
                {latestUpdated && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      Updated{' '}
                      <time dateTime={latestUpdated}>{formatUkDate(latestUpdated)}</time>
                    </span>
                  </>
                )}
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-5">
                {blogPosts.length > 0 && (
                  <Button
                    href="#blog-library"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToLibrary();
                    }}
                    variant="primary"
                    size="md"
                  >
                    <span>Browse all guides</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </Button>
                )}
                <a
                  href="/rss.xml"
                  className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[#00749c] hover:text-[#003b4f] transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                >
                  <Rss className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Subscribe via RSS</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <ResponsivePicture
                asset={STUDIO_IMAGES.wpCareDesk}
                priority="eager"
                aspectClass="aspect-[16/10]"
                sizes="(max-width: 1024px) 100vw, 42vw"
                caption="Engineering-led guides from WPCarePoint UK, Nutfield, Surrey."
                figureClassName="group overflow-hidden rounded-2xl border border-[#dde6eb] bg-[#eef3f6]"
                captionClassName="px-5 py-3.5 bg-[#f7f9fa] border-t border-[#e5edf1] text-xs text-[#57626c]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Featured Lead Guide (shown when unfiltered on page 1) */}
      {featuredPost && (
        <section
          aria-labelledby="featured-guide-heading"
          className="bg-[#f7f9fa] border-b border-[#dde6eb] py-12 lg:py-16"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="mb-6 flex items-baseline justify-between gap-4">
              <h2
                id="featured-guide-heading"
                className="font-display text-lg font-semibold tracking-tight text-[#003b4f]"
              >
                Featured guide
              </h2>
              <span className="text-xs text-[#57626c] tabular-nums">
                Latest publication
              </span>
            </div>

            <article className="group grid grid-cols-1 lg:grid-cols-12 items-stretch overflow-hidden rounded-2xl border border-[#dde6eb] bg-white hover:border-[#00749c]/55 transition-colors duration-200">
              <a
                href={featuredPost.routePath}
                aria-hidden="true"
                tabIndex={-1}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath(featuredPost.routePath);
                }}
                className="lg:col-span-7 block bg-[#eef3f6] focus-visible:outline-none"
              >
                <BlogCardMedia
                  asset={getBlogPostImageAsset(featuredPost.slug, featuredPost.category)}
                  customImageUrl={featuredPost.featuredImageUrl}
                  customImageAlt={featuredPost.featuredImageAlt}
                  title={featuredPost.title}
                  priority="eager"
                  aspectClass="aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[340px]"
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  figureClassName="h-full w-full overflow-hidden bg-[#eef3f6]"
                  imgClassName="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.025]"
                />
              </a>

              <div className="lg:col-span-5 flex flex-col justify-between p-6 sm:p-8 lg:p-10 gap-6">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#57626c]">
                    <span className="font-semibold text-[#00749c]">
                      {featuredPost.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <time dateTime={featuredPost.datePublished}>
                      {formatUkDate(featuredPost.datePublished)}
                    </time>
                    <span aria-hidden="true">·</span>
                    <span>{featuredPost.readingTime}</span>
                  </div>

                  <h3 className="font-display text-2xl sm:text-[1.75rem] font-semibold tracking-[-0.02em] text-[#003b4f] leading-[1.2] text-balance group-hover:text-[#00749c] transition-colors">
                    <a
                      href={featuredPost.routePath}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigatePath(featuredPost.routePath);
                      }}
                      className="rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                    >
                      {featuredPost.title}
                    </a>
                  </h3>

                  <p className="text-sm sm:text-[15px] text-[#2e2e2e] leading-relaxed">
                    {featuredPost.excerpt || featuredPost.description}
                  </p>

                  {featuredPost.summaryAnswer && (
                    <p className="pt-4 border-t border-[#e8eff3] text-xs sm:text-sm text-[#57626c] leading-relaxed line-clamp-3">
                      <span className="font-semibold text-[#003b4f]">Key takeaway: </span>
                      {featuredPost.summaryAnswer}
                    </p>
                  )}
                </div>

                <div className="pt-5 border-t border-[#e8eff3] flex items-center justify-between gap-4">
                  <span className="text-xs text-[#57626c] truncate">
                    {featuredPost.author}
                  </span>
                  <a
                    href={featuredPost.routePath}
                    aria-label={`Read featured guide: ${featuredPost.title}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigatePath(featuredPost.routePath);
                    }}
                    className="inline-flex min-h-[44px] sm:min-h-0 shrink-0 items-center gap-1.5 text-sm font-semibold text-[#00749c] hover:text-[#003b4f] transition-colors rounded whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                  >
                    <span>Read guide</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </a>
                </div>
              </div>
            </article>
          </div>
        </section>
      )}

      {/* 3. Resource Library: Search, Category/Tag Navigation, Sort, Grid & Pagination */}
      <section
        id="blog-library"
        ref={librarySectionRef}
        aria-labelledby="blog-library-heading"
        className="scroll-mt-24 bg-white border-b border-[#dde6eb] py-14 lg:py-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-9">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 pb-6 border-b border-[#e5edf1]">
            <div className="space-y-1.5">
              <h2
                id="blog-library-heading"
                className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#003b4f]"
              >
                {hasNonDefaultQuery ? 'Filtered guides' : 'All guides'}
              </h2>
              <p className="text-sm text-[#57626c] tabular-nums" role="status" aria-live="polite">
                {blogPosts.length === 0
                  ? 'No articles are currently published.'
                  : hasActiveFilters
                  ? `Showing ${visibleCount} of ${blogPosts.length} published ${blogPosts.length === 1 ? 'guide' : 'guides'}`
                  : `Explore all ${blogPosts.length} published ${blogPosts.length === 1 ? 'guide' : 'guides'} by category, topic, or keyword.`}
              </p>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex min-h-[44px] self-start md:self-auto items-center gap-1.5 px-3 text-sm font-semibold text-[#00749c] hover:text-[#003b4f] transition-colors cursor-pointer whitespace-nowrap shrink-0 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
              >
                <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Reset filters</span>
              </button>
            )}
          </div>

          {blogPosts.length === 0 ? (
            /* Empty CMS state — strictly never displays drafts or fake posts */
            <div className="rounded-2xl border border-[#dde6eb] bg-[#f7f9fa] px-6 py-14 sm:px-12 text-center space-y-5">
              <h3 className="font-display text-2xl font-semibold text-[#003b4f]">
                New WordPress guides are being prepared
              </h3>
              <p className="mx-auto max-w-xl text-sm sm:text-base text-[#57626c] leading-relaxed">
                There are no published articles available just yet. While our latest
                technical guides go through editorial review, you can explore our UK
                WordPress services or book a consultation directly.
              </p>
              <div className="pt-2 flex flex-wrap items-center justify-center gap-3.5">
                <Button
                  href="/services/"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath('/services/');
                  }}
                  variant="primary"
                  size="md"
                >
                  <span>Explore UK Services</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </Button>
                <Button
                  href="/book-appointment/"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath('/book-appointment/');
                  }}
                  variant="secondary"
                  size="md"
                >
                  <span>Book a Consultation</span>
                </Button>
              </div>
            </div>
          ) : (
            <>
              {/* Discovery Toolbar */}
              <div className="space-y-5">
                <form
                  role="search"
                  aria-label="Search blog guides"
                  onSubmit={(e) => e.preventDefault()}
                  className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-stretch"
                >
                  <div className="relative md:col-span-8 lg:col-span-9">
                    <label htmlFor="blog-search-input" className="sr-only">
                      Search guides by title, excerpt, topic or content
                    </label>
                    <Search
                      className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#57626c]"
                      aria-hidden="true"
                    />
                    <input
                      id="blog-search-input"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setCurrentPage(1);
                      }}
                      placeholder="Search guides by title, topic or technical term..."
                      className="w-full min-h-[46px] rounded-xl border border-[#cfdbe2] bg-[#f7f9fa] pl-11 pr-11 py-2.5 text-sm text-[#2e2e2e] placeholder:text-[#57626c] focus:bg-white focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/25 transition-colors"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        aria-label="Clear search query"
                        onClick={() => {
                          setSearchQuery('');
                          setCurrentPage(1);
                        }}
                        className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#57626c] hover:bg-[#e8eff3] hover:text-[#003b4f] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <div className="md:col-span-4 lg:col-span-3">
                    <label htmlFor="blog-sort-select" className="sr-only">
                      Sort guides
                    </label>
                    <select
                      id="blog-sort-select"
                      value={sortOrder}
                      onChange={(e) => {
                        setSortOrder(
                          e.target.value === 'oldest' ? 'oldest' : 'newest'
                        );
                        setCurrentPage(1);
                      }}
                      className="w-full min-h-[46px] rounded-xl border border-[#cfdbe2] bg-[#f7f9fa] px-4 py-2.5 text-sm font-medium text-[#003b4f] focus:bg-white focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/25 transition-colors cursor-pointer"
                    >
                      <option value="newest">Sort: Newest first</option>
                      <option value="oldest">Sort: Oldest first</option>
                    </select>
                  </div>
                </form>

                {/* Category Filter Tabs */}
                <div
                  role="group"
                  aria-label="Filter guides by category"
                  className="flex items-center gap-2 overflow-x-auto pb-1.5 sm:flex-wrap sm:overflow-visible sm:pb-0"
                >
                  {categories.map((cat) => {
                    const isSelected = selectedCategory === cat.name;
                    return (
                      <button
                        key={cat.name}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => handleSelectCategory(cat.name)}
                        className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                          isSelected
                            ? 'bg-[#003b4f] border-[#003b4f] text-white'
                            : 'bg-white border-[#dde6eb] text-[#003b4f] hover:border-[#00749c] hover:text-[#00749c]'
                        }`}
                      >
                        <span>{cat.name}</span>
                        <span
                          className={`tabular-nums text-xs ${
                            isSelected ? 'text-white/80' : 'text-[#57626c]'
                          }`}
                        >
                          {cat.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Optional Topic / Tag Filter Row (only rendered when published posts carry tags) */}
                {tagCounts.length > 0 && (
                  <div
                    role="group"
                    aria-label="Filter guides by topic tag"
                    className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2 border-t border-[#eff4f7]"
                  >
                    <span className="text-xs font-medium text-[#57626c]">Topics:</span>
                    {tagCounts.map((t) => {
                      const isSelected =
                        selectedTag.toLowerCase() === t.name.toLowerCase();
                      return (
                        <button
                          key={t.name}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => handleSelectTag(t.name)}
                          className={`inline-flex min-h-[36px] items-center gap-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                            isSelected
                              ? 'text-[#003b4f] font-semibold underline decoration-[#00749c] decoration-2 underline-offset-4'
                              : 'text-[#57626c] hover:text-[#00749c]'
                          }`}
                        >
                          <span>#{t.name}</span>
                          <span className="tabular-nums opacity-75">({t.count})</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Active Filter Indicators */}
                {hasNonDefaultQuery && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-2 text-xs text-[#57626c]">
                    <span className="font-medium text-[#003b4f]">Active filters:</span>
                    {selectedCategory !== ALL_GUIDES_CATEGORY && (
                      <button
                        type="button"
                        onClick={() => handleSelectCategory(ALL_GUIDES_CATEGORY)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-[#cfdbe2] bg-[#f7f9fa] px-2.5 py-1 font-medium text-[#003b4f] hover:border-[#00749c] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                      >
                        <span>Category: {selectedCategory}</span>
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                    {selectedTag && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTag('');
                          setCurrentPage(1);
                        }}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-[#cfdbe2] bg-[#f7f9fa] px-2.5 py-1 font-medium text-[#003b4f] hover:border-[#00749c] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                      >
                        <span>Topic: #{selectedTag}</span>
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                    {searchQuery.trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setCurrentPage(1);
                        }}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-[#cfdbe2] bg-[#f7f9fa] px-2.5 py-1 font-medium text-[#003b4f] hover:border-[#00749c] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                      >
                        <span>Search: “{searchQuery.trim()}”</span>
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="inline-flex min-h-[36px] items-center text-xs font-semibold text-[#00749c] hover:text-[#003b4f] underline underline-offset-4 transition-colors cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                    >
                      Back to all guides
                    </button>
                  </div>
                )}
              </div>

              {/* Article Grid or No-Matches Empty State */}
              {paginatedGridPosts.length === 0 ? (
                <div className="rounded-2xl border border-[#dde6eb] bg-[#f7f9fa] px-6 py-12 text-center space-y-4">
                  <h3 className="font-display text-xl font-semibold text-[#003b4f]">
                    No matching guides found
                  </h3>
                  <p className="mx-auto max-w-md text-sm text-[#57626c] leading-relaxed">
                    Try a shorter search term, switch to another category, or reset your
                    filters to browse every published article.
                  </p>
                  <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                    <Button
                      onClick={handleResetFilters}
                      variant="primary"
                      size="md"
                    >
                      <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Show all {blogPosts.length} guides</span>
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 lg:gap-8">
                  {paginatedGridPosts.map((post) => {
                    const postAsset = getBlogPostImageAsset(post.slug, post.category);
                    return (
                      <article
                        key={post.slug}
                        className="group flex flex-col justify-between rounded-2xl border border-[#dde6eb] bg-white overflow-hidden transition-[border-color,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-[#00749c]/55 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0"
                      >
                        <div className="flex flex-col">
                          <a
                            href={post.routePath}
                            aria-hidden="true"
                            tabIndex={-1}
                            onClick={(e) => {
                              e.preventDefault();
                              onNavigatePath(post.routePath);
                            }}
                            className="block bg-[#eef3f6] focus-visible:outline-none"
                          >
                            <BlogCardMedia
                              asset={postAsset}
                              customImageUrl={post.featuredImageUrl}
                              customImageAlt={post.featuredImageAlt}
                              title={post.title}
                              priority="lazy"
                              aspectClass="aspect-[16/10]"
                              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                              figureClassName="w-full overflow-hidden border-b border-[#e8eff3] bg-[#eef3f6]"
                            />
                          </a>

                          <div className="p-6 space-y-3">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#57626c]">
                              <span className="font-semibold text-[#00749c]">
                                {post.category}
                              </span>
                              <span aria-hidden="true">·</span>
                              <time dateTime={post.datePublished}>
                                {formatUkDate(post.datePublished)}
                              </time>
                            </div>

                            <h3 className="font-display text-xl font-semibold tracking-[-0.015em] text-[#003b4f] leading-snug group-hover:text-[#00749c] transition-colors">
                              <a
                                href={post.routePath}
                                onClick={(e) => {
                                  e.preventDefault();
                                  onNavigatePath(post.routePath);
                                }}
                                className="rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                              >
                                {post.title}
                              </a>
                            </h3>

                            <p className="text-sm text-[#57626c] leading-relaxed line-clamp-3">
                              {post.excerpt || post.description}
                            </p>
                          </div>
                        </div>

                        <div className="px-6 py-4 border-t border-[#eff4f7] flex items-center justify-between gap-4">
                          <span className="text-xs text-[#57626c] tabular-nums">
                            {post.readingTime}
                          </span>
                          <a
                            href={post.routePath}
                            aria-label={`Read guide: ${post.title}`}
                            onClick={(e) => {
                              e.preventDefault();
                              onNavigatePath(post.routePath);
                            }}
                            className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 text-sm font-semibold text-[#00749c] hover:text-[#003b4f] transition-colors whitespace-nowrap shrink-0 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                          >
                            <span>Read guide</span>
                            <ArrowRight
                              className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                              aria-hidden="true"
                            />
                          </a>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {/* Accessible Pagination */}
              {totalPages > 1 && (
                <nav
                  aria-label="Blog pagination"
                  className="pt-8 border-t border-[#e5edf1] flex flex-wrap items-center justify-between gap-4"
                >
                  <p className="text-xs text-[#57626c] tabular-nums">
                    Page {safePage} of {totalPages}
                  </p>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => handlePageChange(safePage - 1)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#dde6eb] bg-white px-3.5 py-2 text-sm font-medium text-[#003b4f] hover:border-[#00749c] hover:text-[#00749c] disabled:opacity-45 disabled:pointer-events-none transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      <span>Previous</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      {pageNumbers.map((pageNum) => {
                        const isCurrent = pageNum === safePage;
                        return (
                          <button
                            key={pageNum}
                            type="button"
                            aria-current={isCurrent ? 'page' : undefined}
                            aria-label={`Page ${pageNum}`}
                            onClick={() => handlePageChange(pageNum)}
                            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border text-sm font-medium tabular-nums transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                              isCurrent
                                ? 'bg-[#003b4f] border-[#003b4f] text-white'
                                : 'bg-white border-[#dde6eb] text-[#003b4f] hover:border-[#00749c] hover:text-[#00749c]'
                            }`}
                          >
                            {pageNum}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => handlePageChange(safePage + 1)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#dde6eb] bg-white px-3.5 py-2 text-sm font-medium text-[#003b4f] hover:border-[#00749c] hover:text-[#00749c] disabled:opacity-45 disabled:pointer-events-none transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                    >
                      <span>Next</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </nav>
              )}
            </>
          )}
        </div>
      </section>

      {/* 4. Explore WordPress Resources & Related Services */}
      <section
        aria-labelledby="resource-pillars-heading"
        className="bg-[#f7f9fa] border-b border-[#dde6eb] py-16 lg:py-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <FadeInUpOnScroll className="space-y-12">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-3">
                <span aria-hidden="true" className="h-px w-6 bg-[#00749c]/40" />
                <p className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#00749c]">
                  What you can explore
                </p>
              </div>
              <h2
                id="resource-pillars-heading"
                className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-[-0.025em] text-[#003b4f] text-balance"
              >
                Written to match how we build, speed up, and support UK WordPress sites.
              </h2>
              <p className="text-sm sm:text-base text-[#57626c] leading-relaxed">
                Every guide reflects day-to-day WordPress and WooCommerce engineering
                standards. If you would rather our team handle the implementation, each
                topic links directly to the relevant service.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8">
              {BLOG_RESOURCE_PILLARS.map((pillar) => (
                <div
                  key={pillar.index}
                  className="pt-6 border-t border-[#cfdbe2] flex flex-col justify-between gap-6"
                >
                  <div className="space-y-3">
                    <p className="text-xs font-mono font-semibold text-[#00749c] tabular-nums">
                      {pillar.index}
                    </p>
                    <h3 className="font-display text-xl font-semibold text-[#003b4f] tracking-tight">
                      {pillar.title}
                    </h3>
                    <p className="text-sm text-[#57626c] leading-relaxed">
                      {pillar.summary}
                    </p>
                  </div>
                  <ul className="space-y-2 pt-2">
                    {pillar.links.map((link) => (
                      <li key={link.href}>
                        <a
                          href={link.href}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigatePath(link.href);
                          }}
                          className="group/link inline-flex min-h-[36px] items-center gap-1.5 text-sm font-semibold text-[#003b4f] hover:text-[#00749c] transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                        >
                          <span>{link.label}</span>
                          <ArrowRight
                            className="h-3.5 w-3.5 text-[#00749c] transition-transform duration-150 group-hover/link:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </FadeInUpOnScroll>
        </div>
      </section>

      {/* 5. Contextual Conversion CTA */}
      <CtaSection
        eyebrow="Need Hands-On WordPress Support?"
        headline="Turn technical checklists into a calm, staging-tested workflow."
        description="Book a focused UK consultation slot or email wpcarepoint@gmail.com with your WordPress or WooCommerce URL for clear, written scoping."
        mailtoSubject="WPCarePoint UK Technical Guide Enquiry"
        contactRouteHref="/book-appointment/"
        contactRouteLabel="Book a Consultation"
        onNavigatePath={onNavigatePath}
      />
    </>
  );
}
