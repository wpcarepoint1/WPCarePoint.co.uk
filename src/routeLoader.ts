import type { ComponentType } from 'react';
import type { DedicatedServicePageConfig } from './data/servicePageTypes';
import {
  isKnownServicePath,
  loadDedicatedServicePage,
  normalizeAppPath,
} from './data/servicePageLoader';
import type { ParsedBlogPost } from './lib/markdownParser';

export type ResolvedRouteBundle =
  | {
      kind: 'home';
      path: '/';
      Component: ComponentType<{
        onJumpToSection: (hash?: string) => void;
        onExploreService: (slug: string) => void;
        onNavigatePath: (path: string) => void;
      }>;
    }
  | {
      kind: 'contact';
      path: '/contact/';
      Component: ComponentType<{
        onNavigateHome: (hash?: string) => void;
        onNavigatePath: (path: string) => void;
      }>;
    }
  | {
      kind: 'book-appointment';
      path: '/book-appointment/';
      Component: ComponentType<{
        onNavigateHome: (hash?: string) => void;
        onNavigatePath: (path: string) => void;
      }>;
    }
  | {
      kind: 'services-hub';
      path: '/services/';
      Component: ComponentType<{
        onNavigateHome: (hash?: string) => void;
        onNavigatePath: (path: string) => void;
      }>;
    }
  | {
      kind: 'about';
      path: '/about/';
      Component: ComponentType<{
        onNavigateHome: (hash?: string) => void;
        onNavigatePath: (path: string) => void;
      }>;
    }
  | {
      kind: 'site-map';
      path: '/site-map/';
      Component: ComponentType<{
        onNavigateHome: (hash?: string) => void;
        onNavigatePath: (path: string) => void;
      }>;
    }
  | {
      kind: 'white-label';
      path: '/white-label-wordpress-support-uk/';
      Component: ComponentType<{
        onNavigateHome: (hash?: string) => void;
        onNavigatePath: (path: string) => void;
      }>;
    }
  | {
      kind: 'technology-solutions';
      path: '/technology-solutions/';
      Component: ComponentType<{
        onNavigateHome: (hash?: string) => void;
        onNavigatePath: (path: string) => void;
      }>;
    }
  | {
      kind: 'portfolio-index';
      path: '/portfolio/';
      Component: ComponentType<{
        onNavigateHome: (hash?: string) => void;
        onNavigatePath: (path: string) => void;
      }>;
    }
  | {
      kind: 'portfolio-case-study';
      path: string;
      slug: string;
      Component: ComponentType<{
        slug: string;
        onNavigateHome: (hash?: string) => void;
        onNavigatePath: (path: string) => void;
      }>;
    }
  | {
      kind: 'blog-index';
      path: '/blog/';
      posts: ParsedBlogPost[];
      Component: ComponentType<{
        initialPosts?: ParsedBlogPost[];
        onNavigateHome: (hash?: string) => void;
        onNavigatePath: (path: string) => void;
      }>;
    }
  | {
      kind: 'blog-post';
      path: string;
      post: ParsedBlogPost;
      Component: ComponentType<{
        post: ParsedBlogPost;
        allPosts?: ParsedBlogPost[];
        onNavigateHome: (hash?: string) => void;
        onNavigatePath: (path: string) => void;
      }>;
    }
  | {
      kind: 'dedicated-service';
      path: string;
      page: DedicatedServicePageConfig;
      Component: ComponentType<{
        page: DedicatedServicePageConfig;
        onNavigateHome: (hash?: string) => void;
        onNavigatePath: (path: string) => void;
      }>;
    }
  | {
      kind: 'admin';
      path: '/69admin/';
    }
  | {
      kind: 'login';
      path: '/login/';
    }
  | {
      kind: 'account';
      path: '/account/';
    }
  | {
      kind: 'not-found';
      path: string;
      Component: ComponentType<{
        requestedPath: string;
        onNavigateHome: (hash?: string) => void;
        onNavigatePath: (path: string) => void;
      }>;
    };

const ROUTE_HERO_IMAGE_MAP: Record<string, string> = {
  '/services/': '/src/assets/images/hero_wp_studio_1795994143557.jpg',
  '/about/': '/src/assets/images/ai_automation_desk_1795994146398.jpg',
  '/book-appointment/': '/src/assets/images/uk_wordpress_booking_desk_1796933284829.jpg',
  '/white-label-wordpress-support-uk/':
    '/src/assets/images/white_label_agency_studio_1796933255376.jpg',
  '/technology-solutions/':
    '/src/assets/images/wp_architecture_ui_1795994147316.jpg',
  '/services/website-development/':
    '/src/assets/images/wp_architecture_ui_1795994147316.jpg',
  '/wordpress-speed-optimisation/':
    '/src/assets/images/wp_speed_analytics_1795994146824.jpg',
  '/services/ecommerce-development/':
    '/src/assets/images/ecommerce_checkout_studio_1795994146946.jpg',
  '/services/ai-business-automation/':
    '/src/assets/images/ai_automation_desk_1795994146398.jpg',
  '/services/website-care-support/':
    '/src/assets/images/wp_care_support_desk_1795994146455.jpg',
  '/services/ai-search-optimisation/':
    '/src/assets/images/seo_ai_search_graph_1796933257258.jpg',
  '/services/search-engine-optimisation/':
    '/src/assets/images/seo_ai_search_graph_1796933257258.jpg',
  '/services/custom-web-solutions-integrations/':
    '/src/assets/images/wp_security_staging_lab_1796933257458.jpg',
  '/services/ai-powered-website-development/':
    '/src/assets/images/ai_automation_desk_1795994146398.jpg',
  '/services/branding-brand-identity/':
    '/src/assets/images/gutenberg_block_system_1796933257519.jpg',
  '/services/digital-marketing-online-growth/':
    '/src/assets/images/ecommerce_checkout_studio_1795994146946.jpg',
  '/services/cybersecurity-website-protection/':
    '/src/assets/images/wp_security_staging_lab_1796933257458.jpg',
  '/services/booking-appointment-systems/':
    '/src/assets/images/service_booking_systems_1798554632366.jpg',
  '/services/ai-chatbot-development/':
    '/src/assets/images/service_ai_chatbot_1798554633876.jpg',
  '/services/custom-software-development/':
    '/src/assets/images/service_custom_software_1798554635759.jpg',
  '/services/erp-business-management-systems/':
    '/src/assets/images/service_erp_systems_1798554636380.jpg',
  '/services/mobile-app-development/':
    '/src/assets/images/service_mobile_apps_1798554636056.jpg',
  '/industries/healthcare-solutions/':
    '/src/assets/images/service_healthcare_solutions_1798554638303.jpg',
};

const resolvedRouteCache = new Map<string, ResolvedRouteBundle>();
const inFlightRoutePromises = new Map<string, Promise<ResolvedRouteBundle>>();
const prefetchedRoutes = new Set<string>();
const prefetchedHeroImages = new Set<string>();
let serviceShellWarmed = false;

export function cleanRawPathname(pathname: string): string {
  const pathOnly = pathname.split('#')[0].split('?')[0];
  const cleaned = pathOnly.trim().toLowerCase();
  return cleaned === '' ? '/' : cleaned;
}

export function getCachedRouteBundle(pathname: string): ResolvedRouteBundle | undefined {
  const norm = normalizeAppPath(cleanRawPathname(pathname));
  return resolvedRouteCache.get(norm);
}

function canPrefetchNetworkAssets(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }
  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  if (nav.connection?.saveData) {
    return false;
  }
  const eff = nav.connection?.effectiveType;
  if (eff === '2g' || eff === 'slow-2g') {
    return false;
  }
  return true;
}

let cachedAvifSupport: boolean | null = null;
let avifProbePromise: Promise<boolean> | null = null;

function detectAvifSupport(): Promise<boolean> {
  if (cachedAvifSupport !== null) {
    return Promise.resolve(cachedAvifSupport);
  }
  if (avifProbePromise) {
    return avifProbePromise;
  }
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    cachedAvifSupport = false;
    return Promise.resolve(false);
  }
  avifProbePromise = new Promise<boolean>((resolve) => {
    const img = new Image();
    img.onload = () => {
      cachedAvifSupport = img.naturalWidth === 1;
      resolve(cachedAvifSupport);
    };
    img.onerror = () => {
      cachedAvifSupport = false;
      resolve(false);
    };
    // Minimal 1x1 AVIF probe
    img.src =
      'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAAB0AAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAEAAAABAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQ0MAAAAABNjb2xybmNseAACAAIAAYAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAACVtZGF0EgAKCBgANogQEAwgMg8f8D///8WfhwB8+ErK42A=';
  });
  return avifProbePromise;
}

function getHeroPrefetchExt(): Promise<'avif' | 'webp'> {
  return detectAvifSupport().then((supported) => (supported ? 'avif' : 'webp'));
}

function getHeroPrefetchSuffix(normalizedPath: string): '' | '-420' | '-800' {
  if (typeof window === 'undefined') return '';
  const vw = window.innerWidth;
  const isDiagnosticFrame =
    normalizedPath === '/services/website-care-support/' ||
    normalizedPath === '/services/ai-search-optimisation/';
  if (vw <= 420) return '-420';
  if (isDiagnosticFrame) {
    return vw <= 800 ? '-800' : '';
  }
  return vw < 1024 ? '-800' : '';
}

function warmRouteHeroImage(normalizedPath: string): void {
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return;
  }
  const jpgUrl = ROUTE_HERO_IMAGE_MAP[normalizedPath];
  if (!jpgUrl || !jpgUrl.startsWith('/src/assets/images/') || !jpgUrl.endsWith('.jpg')) {
    return;
  }
  const base = jpgUrl.slice(0, -4);
  const sizeSuffix = getHeroPrefetchSuffix(normalizedPath);
  void getHeroPrefetchExt().then((ext) => {
    const targetUrl = `${base}${sizeSuffix}.${ext}`;
    if (prefetchedHeroImages.has(targetUrl)) {
      return;
    }
    prefetchedHeroImages.add(targetUrl);
    const img = new Image();
    img.decoding = 'async';
    img.src = targetUrl;
  });
}

let hubShellWarmed = false;

export function prefetchServiceShell(target: 'detail' | 'hub' = 'detail'): void {
  if (!canPrefetchNetworkAssets()) {
    return;
  }
  if (target === 'hub') {
    if (hubShellWarmed) return;
    hubShellWarmed = true;
    void import('./components/services-hub/ServicesHubView').catch(() => {
      hubShellWarmed = false;
    });
    return;
  }
  if (serviceShellWarmed) return;
  serviceShellWarmed = true;
  void import('./components/service-detail/DedicatedServicePage').catch(() => {
    serviceShellWarmed = false;
  });
}

export function prefetchRoute(rawPathname: string): void {
  if (!canPrefetchNetworkAssets()) {
    return;
  }
  const trimmed = rawPathname.trim();
  if (!trimmed || trimmed.startsWith('#')) {
    return;
  }
  const norm = normalizeAppPath(cleanRawPathname(trimmed));
  if (
    norm === '/69admin/' ||
    norm === '/login/' ||
    norm === '/account/'
  ) {
    return;
  }
  warmRouteHeroImage(norm);
  if (resolvedRouteCache.has(norm) || prefetchedRoutes.has(norm)) {
    return;
  }
  prefetchedRoutes.add(norm);
  void resolveRouteBundle(norm).catch(() => {
    prefetchedRoutes.delete(norm);
  });
}

async function resolveRouteBundleUncached(
  rawPath: string,
  norm: string
): Promise<ResolvedRouteBundle> {
  if (norm === '/') {
    const mod = await import('./components/home/HomePageView');
    return { kind: 'home', path: '/', Component: mod.HomePageView };
  }

  if (norm === '/69admin/') {
    return { kind: 'admin', path: '/69admin/' };
  }

  if (norm === '/login/') {
    return { kind: 'login', path: '/login/' };
  }

  if (norm === '/account/') {
    return { kind: 'account', path: '/account/' };
  }

  if (norm === '/contact/') {
    const mod = await import('./components/contact/ContactPageView');
    return {
      kind: 'contact',
      path: '/contact/',
      Component: mod.ContactPageView,
    };
  }

  if (norm === '/book-appointment/') {
    const mod = await import('./components/booking/BookAppointmentPageView');
    return {
      kind: 'book-appointment',
      path: '/book-appointment/',
      Component: mod.BookAppointmentPageView,
    };
  }

  if (norm === '/services/') {
    const mod = await import('./components/services-hub/ServicesHubView');
    return {
      kind: 'services-hub',
      path: '/services/',
      Component: mod.ServicesHubView,
    };
  }

  if (norm === '/about/') {
    const mod = await import('./components/about/AboutPageView');
    return {
      kind: 'about',
      path: '/about/',
      Component: mod.AboutPageView,
    };
  }

  if (norm === '/site-map/') {
    const mod = await import('./components/site-map/SiteMapPageView');
    return {
      kind: 'site-map',
      path: '/site-map/',
      Component: mod.SiteMapPageView,
    };
  }

  if (norm === '/white-label-wordpress-support-uk/') {
    const mod = await import('./components/white-label/WhiteLabelPageView');
    return {
      kind: 'white-label',
      path: '/white-label-wordpress-support-uk/',
      Component: mod.WhiteLabelPageView,
    };
  }

  if (norm === '/technology-solutions/') {
    const mod = await import('./components/technology/TechnologySolutionsPageView');
    return {
      kind: 'technology-solutions',
      path: '/technology-solutions/',
      Component: mod.TechnologySolutionsPageView,
    };
  }

  if (norm === '/portfolio/') {
    const mod = await import('./components/portfolio/PortfolioPageView');
    return {
      kind: 'portfolio-index',
      path: '/portfolio/',
      Component: mod.PortfolioPageView,
    };
  }

  if (norm.startsWith('/portfolio/') && norm !== '/portfolio/') {
    const slug = norm.replace(/^\/portfolio\/|\/$/g, '');
    if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      const mod = await import('./components/portfolio/PortfolioCaseStudyView');
      return {
        kind: 'portfolio-case-study',
        path: norm,
        slug,
        Component: mod.PortfolioCaseStudyView,
      };
    }
  }

  if (norm === '/blog/') {
    const [mod, blogMod] = await Promise.all([
      import('./components/blog/BlogIndexView'),
      import('./lib/blogContent'),
    ]);
    return {
      kind: 'blog-index',
      path: '/blog/',
      posts: blogMod.getMergedBlogPosts(),
      Component: mod.BlogIndexView,
    };
  }

  if (norm.startsWith('/blog/') && norm !== '/blog/') {
    const blogMod = await import('./lib/blogContent');
    if (blogMod.isKnownBlogPostPath(norm)) {
      const post = blogMod.getBlogPostByPath(norm);
      if (post) {
        const mod = await import('./components/blog/BlogPostView');
        return {
          kind: 'blog-post',
          path: norm,
          post,
          Component: mod.BlogPostView,
        };
      }
    }
  }

  if (isKnownServicePath(norm)) {
    const [pageMod, pageData] = await Promise.all([
      import('./components/service-detail/DedicatedServicePage'),
      loadDedicatedServicePage(norm),
    ]);
    if (pageData) {
      return {
        kind: 'dedicated-service',
        path: norm,
        page: pageData,
        Component: pageMod.DedicatedServicePage,
      };
    }
  }

  const notFoundMod = await import('./components/ui/NotFoundPageView');
  return {
    kind: 'not-found',
    path: rawPath,
    Component: notFoundMod.NotFoundPageView,
  };
}

export async function resolveRouteBundle(
  pathname: string
): Promise<ResolvedRouteBundle> {
  const rawPath = cleanRawPathname(pathname);
  const norm = normalizeAppPath(rawPath);

  const cached = resolvedRouteCache.get(norm);
  if (cached) {
    return cached;
  }

  const existingPromise = inFlightRoutePromises.get(norm);
  if (existingPromise) {
    return existingPromise;
  }

  const promise = resolveRouteBundleUncached(rawPath, norm)
    .then((bundle) => {
      if (bundle.kind !== 'not-found') {
        resolvedRouteCache.set(norm, bundle);
      }
      return bundle;
    })
    .finally(() => {
      inFlightRoutePromises.delete(norm);
    });

  inFlightRoutePromises.set(norm, promise);
  return promise;
}
