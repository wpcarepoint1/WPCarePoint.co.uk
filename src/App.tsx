/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Home, Mail, RotateCcw } from 'lucide-react';
import { SiteFooter } from './components/layout/SiteFooter';
import { SiteHeader } from './components/layout/SiteHeader';
import { ScrollProgressBar } from './components/MotionPrimitives';
import { RouteErrorBoundary } from './components/ui/RouteErrorBoundary';
import { SiteContentProvider, useSiteContent } from './context/SiteContentContext';
import { BRAND_INFO } from './data/homepageData';
import { normalizeAppPath } from './data/servicePageLoader';
import {
  isAdminHash,
  isAdminPath,
  scrubAuthActionParamsFromUrl,
} from './lib/adminAuthUtils';
import { isStaticDocumentPath } from './lib/markdownParser';
import {
  reportCtaEngagement,
  useVisitorTelemetry,
} from './lib/visitorTelemetry';

const AdminDashboard = lazy(() => import('./components/admin/AdminDashboard'));
const CustomerAuthPage = lazy(
  () => import('./features/account/components/CustomerAuthPage')
);
const CustomerDashboardPage = lazy(
  () => import('./features/account/components/CustomerDashboardPage')
);
const CareBotWidget = lazy(() =>
  import('./components/carebot/CareBotWidget').then((m) => ({
    default: m.CareBotWidget,
  }))
);
const AgencyCursorEffect = lazy(() =>
  import('./components/ui/AgencyCursorEffect').then((m) => ({
    default: m.AgencyCursorEffect,
  }))
);
import {
  cleanRawPathname,
  getCachedRouteBundle,
  prefetchRoute,
  resolveRouteBundle,
  type ResolvedRouteBundle,
} from './routeLoader';
import {
  applyAccountSeo,
  applyAdminSeo,
  applyHomeSeo,
  applyNotFoundSeo,
} from './utils/routeSeo';

interface AppProps {
  initialRoute: ResolvedRouteBundle;
}

const getPreferredScrollBehavior = (): ScrollBehavior =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ? 'auto'
    : 'smooth';

export default function App({ initialRoute }: AppProps) {
  return (
    <SiteContentProvider
      initialBlogPosts={
        initialRoute.kind === 'blog-index' ? initialRoute.posts : undefined
      }
    >
      <AppShell initialRoute={initialRoute} />
    </SiteContentProvider>
  );
}

function AppShell({ initialRoute }: AppProps) {
  const { brand, carebot, blogPosts } = useSiteContent();
  const [routeState, setRouteState] = useState<ResolvedRouteBundle>(initialRoute);
  const [routeError, setRouteError] = useState<{ targetPath: string } | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(
    () =>
      typeof window !== 'undefined' &&
      (isAdminPath(window.location.pathname) || isAdminHash(window.location.hash))
  );
  const isDedicatedAdminRoute = routeState.kind === 'admin';
  const isDedicatedAccountRoute =
    routeState.kind === 'login' || routeState.kind === 'account';
  const isAdminActive = isDedicatedAdminRoute || adminOpen;
  const currentPath = routeState.path;
  const [deferredWidgetsReady, setDeferredWidgetsReady] = useState(
    () =>
      typeof window !== 'undefined' && window.location.hash === '#carebot-admin'
  );
  const [enableDesktopCursor, setEnableDesktopCursor] = useState(false);
  const navigationSeqRef = useRef(0);
  const pendingHashRef = useRef<string | null>(null);
  const hasMountedRouteRef = useRef(false);
  const [routeAnnouncement, setRouteAnnouncement] = useState('');

  // Announce SPA client-side route transitions to screen readers (skip initial mount).
  useEffect(() => {
    if (!hasMountedRouteRef.current) {
      hasMountedRouteRef.current = true;
      return;
    }
    const timerId = window.setTimeout(() => {
      const nextTitle = document.title?.trim();
      if (nextTitle) {
        setRouteAnnouncement(`Navigated to ${nextTitle}`);
      }
    }, 60);
    return () => window.clearTimeout(timerId);
  }, [currentPath, routeState.kind, routeError]);

  useVisitorTelemetry(
    currentPath,
    isAdminActive || isDedicatedAccountRoute
  );

  // Capture privacy-safe, first-party first-touch attribution once per browser session.
  useEffect(() => {
    if (isAdminActive || isDedicatedAccountRoute) return;
    void import('./lib/marketingAttribution')
      .then((mod) => mod.captureFirstTouchAttribution())
      .catch(() => {});
  }, [isAdminActive, isDedicatedAccountRoute]);

  // One-time cleanup of retired affiliate browser storage/cookie keys so no stale values linger.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem('wpc_affiliate_ref');
      window.localStorage.removeItem('wpc_affiliate_market');
      window.localStorage.removeItem('wpc_affiliate_recent_links');
    } catch {
      // Ignore storage restrictions in strict privacy contexts
    }
    try {
      const secureFlag = window.location.protocol === 'https:' ? '; Secure' : '';
      document.cookie = `wpc_ref=; Max-Age=0; SameSite=Lax; Path=/${secureFlag}`;
    } catch {
      // Ignore cookie access errors
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let settled = false;
    const activate = () => {
      if (settled) return;
      settled = true;
      setDeferredWidgetsReady(true);
      const finePointer = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (finePointer && !reduced) {
        setEnableDesktopCursor(true);
      }
    };

    if (deferredWidgetsReady) {
      activate();
      return;
    }

    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    const idleId =
      typeof w.requestIdleCallback === 'function'
        ? w.requestIdleCallback(activate, { timeout: 3600 })
        : undefined;
    const timerId =
      idleId === undefined ? window.setTimeout(activate, 2800) : undefined;
    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'scroll'];
    for (const ev of events) {
      window.addEventListener(ev, activate, { once: true, passive: true });
    }
    return () => {
      if (idleId !== undefined && typeof w.cancelIdleCallback === 'function') {
        w.cancelIdleCallback(idleId);
      }
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
      for (const ev of events) {
        window.removeEventListener(ev, activate);
      }
    };
  }, [deferredWidgetsReady]);

  useEffect(() => {
    const syncAdminHash = () => {
      setAdminOpen(
        isAdminPath(window.location.pathname) ||
          isAdminHash(window.location.hash)
      );
    };
    window.addEventListener('hashchange', syncAdminHash);
    return () => window.removeEventListener('hashchange', syncAdminHash);
  }, []);

  const flushPendingHashScroll = useCallback((instant = false) => {
    const hashId = pendingHashRef.current;
    if (!hashId) {
      return;
    }
    pendingHashRef.current = null;
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        document
          .getElementById(hashId)
          ?.scrollIntoView({ behavior: instant ? 'auto' : getPreferredScrollBehavior() });
      });
    });
  }, []);

  const commitRouteNavigation = useCallback(
    async (rawPathname: string, hashId: string | null) => {
      const seq = ++navigationSeqRef.current;
      pendingHashRef.current = hashId;

      const cachedBundle = getCachedRouteBundle(rawPathname);
      if (cachedBundle) {
        setRouteError(null);
        setRouteState(cachedBundle);
        if (!hashId) {
          window.scrollTo({ top: 0, behavior: 'instant' });
        }
        return;
      }

      try {
        const nextBundle = await resolveRouteBundle(rawPathname);
        if (seq !== navigationSeqRef.current) {
          return;
        }
        setRouteError(null);
        setRouteState(nextBundle);
        if (!hashId) {
          window.scrollTo({ top: 0, behavior: 'instant' });
        }
      } catch {
        if (seq !== navigationSeqRef.current) {
          return;
        }
        setRouteError({ targetPath: cleanRawPathname(rawPathname) });
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    },
    []
  );

  useEffect(() => {
    const handlePopState = () => {
      const hashId = window.location.hash
        ? window.location.hash.replace(/^#/, '')
        : null;
      setAdminOpen(
        isAdminPath(window.location.pathname) || isAdminHash(window.location.hash)
      );
      void commitRouteNavigation(window.location.pathname, hashId);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [commitRouteNavigation]);

  useEffect(() => {
    if (isAdminActive) {
      applyAdminSeo();
      return;
    }
    if (isDedicatedAccountRoute) {
      const seoByKind: Record<string, [string, string]> = {
        login: [
          'Sign In | WPCarePoint Customer Account',
          'Sign in or create a WPCarePoint customer account.',
        ],
        account: [
          'My Account | WPCarePoint',
          'Private WPCarePoint customer account dashboard.',
        ],
      };
      const [title, desc] = seoByKind[routeState.kind] ?? [
        'Customer Account | WPCarePoint',
        'Private WPCarePoint customer account portal.',
      ];
      applyAccountSeo(title, desc);
      return;
    }
    if (routeState.kind === 'home') {
      applyHomeSeo();
      const fromUrlHash = !pendingHashRef.current && Boolean(window.location.hash);
      const activeHash =
        pendingHashRef.current || window.location.hash.replace(/^#/, '');
      if (activeHash) {
        pendingHashRef.current = activeHash;
        flushPendingHashScroll(fromUrlHash);
      }
    } else if (routeState.kind === 'not-found') {
      applyNotFoundSeo(routeState.path);
    } else if (pendingHashRef.current) {
      flushPendingHashScroll();
    }
  }, [
    routeState,
    isAdminActive,
    isDedicatedAccountRoute,
    flushPendingHashScroll,
  ]);

  useEffect(() => {
    if (isAdminActive || isDedicatedAccountRoute) return;
    const normalizedPath = normalizeAppPath(routeState.path);
    const matchedPost = blogPosts.find((post) => post.routePath === normalizedPath);
    if (!matchedPost) return;

    if (routeState.kind === 'not-found') {
      const hashId =
        typeof window !== 'undefined' && window.location.hash
          ? window.location.hash.replace(/^#/, '')
          : null;
      void commitRouteNavigation(normalizedPath, hashId);
    } else if (
      routeState.kind === 'blog-post' &&
      (routeState.post.title !== matchedPost.title ||
        routeState.post.dateModified !== matchedPost.dateModified ||
        routeState.post.description !== matchedPost.description ||
        routeState.post.blocks.length !== matchedPost.blocks.length)
    ) {
      setRouteState((prev) =>
        prev.kind === 'blog-post' ? { ...prev, post: matchedPost } : prev
      );
    }
  }, [blogPosts, isAdminActive, isDedicatedAccountRoute, routeState.kind, routeState.path, commitRouteNavigation]);

  const navigateToPath = useCallback(
    (rawPath: string) => {
      const withLeadingSlash = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
      if (isStaticDocumentPath(withLeadingSlash)) {
        window.location.assign(withLeadingSlash);
        return;
      }
      const [beforeHash, hashPart] = withLeadingSlash.split('#');
      const [pathOnly, queryPart] = (beforeHash || '/').split('?');
      const normalizedNext = normalizeAppPath(cleanRawPathname(pathOnly || '/'));
      const cleanTarget = `${normalizedNext}${queryPart ? `?${queryPart}` : ''}${
        hashPart ? `#${hashPart}` : ''
      }`;

      if (
        window.location.pathname + window.location.search + window.location.hash !==
        cleanTarget
      ) {
        window.history.pushState({}, '', cleanTarget);
      }

      if (
        !isAdminActive &&
        (normalizedNext === '/book-appointment/' ||
          normalizedNext === '/contact/' ||
          normalizedNext === '/white-label-wordpress-support-uk/' ||
          normalizedNext === '/technology-solutions/' ||
          normalizedNext.startsWith('/services/'))
      ) {
        reportCtaEngagement(currentPath, normalizedNext);
      }

      if (normalizedNext === currentPath) {
        const behavior = getPreferredScrollBehavior();
        if (hashPart) {
          document.getElementById(hashPart)?.scrollIntoView({ behavior });
        } else {
          window.scrollTo({ top: 0, behavior });
        }
        return;
      }

      void commitRouteNavigation(normalizedNext, hashPart || null);
    },
    [currentPath, isAdminActive, commitRouteNavigation]
  );

  const navigateToService = useCallback(
    (slug: string) => {
      if (slug === 'website-development') {
        navigateToPath('/services/website-development/');
        return;
      }
      if (slug === 'ecommerce-development') {
        navigateToPath('/services/ecommerce-development/');
        return;
      }
      if (slug === 'ai-business-automation') {
        navigateToPath('/services/ai-business-automation/');
        return;
      }
      if (slug === 'website-care-support') {
        navigateToPath('/services/website-care-support/');
        return;
      }
      if (slug === 'ai-search-optimisation') {
        navigateToPath('/services/ai-search-optimisation/');
        return;
      }
      if (slug === 'healthcare-solutions') {
        navigateToPath('/industries/healthcare-solutions/');
        return;
      }
      if (
        slug === 'search-engine-optimisation' ||
        slug === 'custom-web-solutions-integrations' ||
        slug === 'ai-powered-website-development' ||
        slug === 'branding-brand-identity' ||
        slug === 'digital-marketing-online-growth' ||
        slug === 'cybersecurity-website-protection' ||
        slug === 'booking-appointment-systems' ||
        slug === 'ai-chatbot-development' ||
        slug === 'custom-software-development' ||
        slug === 'erp-business-management-systems' ||
        slug === 'mobile-app-development'
      ) {
        navigateToPath(`/services/${slug}/`);
        return;
      }
      navigateToPath('/services/');
    },
    [navigateToPath]
  );

  const navigateHome = useCallback(
    (hash?: string) => {
      const targetUrl = hash ? `/${hash}` : '/';
      if (window.location.pathname !== '/') {
        window.history.pushState({}, '', targetUrl);
        void commitRouteNavigation('/', hash ? hash.replace('#', '') : null);
        return;
      }

      const behavior = getPreferredScrollBehavior();
      if (hash) {
        const id = hash.replace('#', '');
        document.getElementById(id)?.scrollIntoView({ behavior });
      } else {
        window.scrollTo({ top: 0, behavior });
      }
    },
    [commitRouteNavigation]
  );

  const closeAdmin = useCallback(() => {
    setAdminOpen(false);
    if (isDedicatedAdminRoute || isAdminPath(window.location.pathname)) {
      window.history.pushState({}, '', '/');
      void commitRouteNavigation('/', null);
      return;
    }
    scrubAuthActionParamsFromUrl(false);
    if (routeState.kind === 'home') {
      applyHomeSeo();
    } else if (routeState.kind === 'not-found') {
      applyNotFoundSeo(routeState.path);
    }
  }, [commitRouteNavigation, isDedicatedAdminRoute, routeState]);

  const renderMainContent = () => {
    if (routeError) {
      return (
        <section
          role="alert"
          aria-labelledby="wpc-route-load-error-heading"
          className="py-20 lg:py-28 bg-[#f7f9fa] border-b border-[#dde6eb]"
        >
          <div className="max-w-3xl mx-auto px-6">
            <div className="rounded-3xl border border-[#dde6eb] bg-white p-8 sm:p-10 shadow-[0_18px_42px_-26px_rgba(0,59,79,0.18)] space-y-6">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f2f7f9] border border-[#dde6eb] text-[#00749c]">
                <AlertTriangle className="h-6 w-6" aria-hidden="true" />
              </div>

              <div className="space-y-3">
                <p className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#00749c]">
                  Route Interrupted
                </p>
                <h1
                  id="wpc-route-load-error-heading"
                  className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#003b4f]"
                >
                  Unable to load {routeError.targetPath} right now.
                </h1>
                <p className="text-sm sm:text-base text-[#2e2e2e] leading-relaxed">
                  A network interruption prevented this page module from loading.
                  Retry loading the route, return to the homepage, or write directly to{' '}
                  <a
                    href={`mailto:${BRAND_INFO.email}`}
                    className="font-semibold text-[#00749c] underline underline-offset-4 hover:text-[#003b4f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded"
                  >
                    {BRAND_INFO.email}
                  </a>
                  .
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    void commitRouteNavigation(routeError.targetPath, null);
                  }}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] rounded-full bg-[#00749c] hover:bg-[#00b2d4] text-white hover:text-[#003b4f] px-5.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] focus-visible:ring-offset-2"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Retry Loading Page</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigateHome()}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] rounded-full bg-white text-[#003b4f] border border-[#b9ccd6] hover:border-[#00749c] hover:bg-[#f7f9fa] px-5.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] focus-visible:ring-offset-2"
                >
                  <Home className="h-4 w-4" aria-hidden="true" />
                  <span>Return to Homepage</span>
                </button>

                <a
                  href={`mailto:${BRAND_INFO.email}?subject=${encodeURIComponent(
                    'Website Enquiry'
                  )}`}
                  className="inline-flex items-center gap-2 min-h-[44px] px-3 text-sm font-semibold text-[#00749c] hover:text-[#003b4f] underline underline-offset-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
                >
                  <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{BRAND_INFO.email}</span>
                </a>
              </div>
            </div>
          </div>
        </section>
      );
    }

    switch (routeState.kind) {
      case 'contact': {
        const ContactView = routeState.Component;
        return (
          <div key="contact-page" className="wpc-route-enter">
            <ContactView
              onNavigateHome={navigateHome}
              onNavigatePath={navigateToPath}
            />
          </div>
        );
      }
      case 'book-appointment': {
        const BookAppointmentView = routeState.Component;
        return (
          <div key="book-appointment-page" className="wpc-route-enter">
            <BookAppointmentView
              onNavigateHome={navigateHome}
              onNavigatePath={navigateToPath}
            />
          </div>
        );
      }
      case 'services-hub': {
        const ServicesView = routeState.Component;
        return (
          <div key="services-hub-page" className="wpc-route-enter">
            <ServicesView
              onNavigateHome={navigateHome}
              onNavigatePath={navigateToPath}
            />
          </div>
        );
      }
      case 'about': {
        const AboutView = routeState.Component;
        return (
          <div key="about-page" className="wpc-route-enter">
            <AboutView
              onNavigateHome={navigateHome}
              onNavigatePath={navigateToPath}
            />
          </div>
        );
      }
      case 'site-map': {
        const SiteMapView = routeState.Component;
        return (
          <div key="site-map-page" className="wpc-route-enter">
            <SiteMapView
              onNavigateHome={navigateHome}
              onNavigatePath={navigateToPath}
            />
          </div>
        );
      }
      case 'white-label': {
        const WhiteLabelView = routeState.Component;
        return (
          <div key="white-label-page" className="wpc-route-enter">
            <WhiteLabelView
              onNavigateHome={navigateHome}
              onNavigatePath={navigateToPath}
            />
          </div>
        );
      }
      case 'technology-solutions': {
        const TechnologySolutionsView = routeState.Component;
        return (
          <div key="technology-solutions-page" className="wpc-route-enter">
            <TechnologySolutionsView
              onNavigateHome={navigateHome}
              onNavigatePath={navigateToPath}
            />
          </div>
        );
      }
      case 'portfolio-index': {
        const PortfolioView = routeState.Component;
        return (
          <div key="portfolio-index-page" className="wpc-route-enter">
            <PortfolioView
              onNavigateHome={navigateHome}
              onNavigatePath={navigateToPath}
            />
          </div>
        );
      }
      case 'portfolio-case-study': {
        const CaseStudyView = routeState.Component;
        return (
          <div key={`portfolio-${routeState.slug}`} className="wpc-route-enter">
            <CaseStudyView
              slug={routeState.slug}
              onNavigateHome={navigateHome}
              onNavigatePath={navigateToPath}
            />
          </div>
        );
      }
      case 'blog-index': {
        const BlogIndexView = routeState.Component;
        return (
          <div key="blog-index-page" className="wpc-route-enter">
            <BlogIndexView
              initialPosts={routeState.posts}
              onNavigateHome={navigateHome}
              onNavigatePath={navigateToPath}
            />
          </div>
        );
      }
      case 'blog-post': {
        const BlogPostView = routeState.Component;
        return (
          <div key={`blog-${routeState.post.slug}`} className="wpc-route-enter">
            <BlogPostView
              post={routeState.post}
              allPosts={blogPosts}
              onNavigateHome={navigateHome}
              onNavigatePath={navigateToPath}
            />
          </div>
        );
      }
      case 'dedicated-service': {
        const ServiceView = routeState.Component;
        return (
          <div key="dedicated-service-shell" className="wpc-route-enter">
            <ServiceView
              page={routeState.page}
              onNavigateHome={navigateHome}
              onNavigatePath={navigateToPath}
            />
          </div>
        );
      }
      case 'not-found': {
        const NotFoundView = routeState.Component;
        return (
          <div key="not-found-page" className="wpc-route-enter">
            <NotFoundView
              requestedPath={routeState.path}
              onNavigateHome={navigateHome}
              onNavigatePath={navigateToPath}
            />
          </div>
        );
      }
      case 'admin':
      case 'login':
      case 'account':
        return null;
      case 'home':
      default: {
        const HomeView = routeState.Component;
        return (
          <HomeView
            onJumpToSection={navigateHome}
            onExploreService={navigateToService}
            onNavigatePath={navigateToPath}
          />
        );
      }
    }
  };

  if (isDedicatedAdminRoute) {
    return (
      <div id="top" className="min-h-screen bg-[#f7f9fa] text-[#2e2e2e]">
        <RouteErrorBoundary
          resetKey="wpc-admin-dashboard-route"
          onNavigateHome={closeAdmin}
        >
          <Suspense
            fallback={
              <div
                role="status"
                aria-live="polite"
                className="min-h-screen flex items-center justify-center bg-[#f7f9fa] text-sm font-medium text-[#003b4f]"
              >
                Loading WPCarePoint Admin...
              </div>
            }
          >
            <AdminDashboard onClose={closeAdmin} />
          </Suspense>
        </RouteErrorBoundary>
      </div>
    );
  }

  if (isDedicatedAccountRoute) {
    return (
      <div id="top" className="min-h-screen bg-[#f7f9fa] text-[#2e2e2e]">
        <RouteErrorBoundary
          resetKey={`wpc-account-route-${routeState.kind}`}
          onNavigateHome={() => navigateToPath('/')}
        >
          <Suspense
            fallback={
              <div
                role="status"
                aria-live="polite"
                className="min-h-screen flex items-center justify-center bg-[#f7f9fa] text-sm font-medium text-[#003b4f]"
              >
                Loading Customer Account Portal...
              </div>
            }
          >
            {routeState.kind === 'login' && (
              <CustomerAuthPage onNavigate={navigateToPath} />
            )}
            {routeState.kind === 'account' && (
              <CustomerDashboardPage onNavigate={navigateToPath} />
            )}
          </Suspense>
        </RouteErrorBoundary>
      </div>
    );
  }

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#f7f9fa] text-[#2e2e2e]">
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {routeAnnouncement}
      </div>

      <a
        href="#main-content"
        inert={mobileNavOpen || adminOpen || undefined}
        aria-hidden={mobileNavOpen || adminOpen || undefined}
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-[60] focus:px-4 focus:py-2 focus:bg-[#00749c] focus:text-white focus:rounded-lg focus:text-sm focus:font-semibold"
      >
        Skip to main content
      </a>

      {routeState.kind !== 'blog-post' && <ScrollProgressBar />}

      {brand.announcementEnabled && brand.announcementText && (
        <div
          role="region"
          aria-label="Announcement"
          inert={mobileNavOpen || adminOpen || undefined}
          aria-hidden={mobileNavOpen || adminOpen || undefined}
          className="bg-[#003b4f] text-white border-b border-white/10 px-4 py-2 text-center text-xs sm:text-sm"
        >
          {brand.announcementHref ? (
            <a
              href={brand.announcementHref}
              onMouseEnter={() => {
                if (
                  brand.announcementHref.startsWith('/') &&
                  !brand.announcementHref.startsWith('//') &&
                  !isStaticDocumentPath(brand.announcementHref)
                ) {
                  prefetchRoute(brand.announcementHref);
                }
              }}
              onFocus={() => {
                if (
                  brand.announcementHref.startsWith('/') &&
                  !brand.announcementHref.startsWith('//') &&
                  !isStaticDocumentPath(brand.announcementHref)
                ) {
                  prefetchRoute(brand.announcementHref);
                }
              }}
              onClick={(e) => {
                if (
                  brand.announcementHref.startsWith('/') &&
                  !brand.announcementHref.startsWith('//') &&
                  !isStaticDocumentPath(brand.announcementHref)
                ) {
                  e.preventDefault();
                  navigateToPath(brand.announcementHref);
                }
              }}
              target={
                brand.announcementHref.startsWith('https://') ||
                brand.announcementHref.startsWith('http://')
                  ? '_blank'
                  : undefined
              }
              rel={
                brand.announcementHref.startsWith('https://') ||
                brand.announcementHref.startsWith('http://')
                  ? 'noopener noreferrer'
                  : undefined
              }
              className="font-medium hover:text-[#5ce1f7] underline underline-offset-4 transition-colors"
            >
              {brand.announcementText}
            </a>
          ) : (
            <span className="font-medium">{brand.announcementText}</span>
          )}
        </div>
      )}

      {/* Section 1: Header & Navigation */}
      <SiteHeader
        currentPath={routeError ? routeError.targetPath : currentPath}
        onNavigateHome={navigateHome}
        onNavigateService={navigateToService}
        onNavigatePath={navigateToPath}
        hasLocalContact={true}
        onMobileMenuOpenChange={setMobileNavOpen}
        inert={adminOpen}
      />

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 focus:outline-none"
        inert={mobileNavOpen || adminOpen || undefined}
        aria-hidden={mobileNavOpen || adminOpen || undefined}
      >
        <RouteErrorBoundary
          resetKey={routeError ? routeError.targetPath : currentPath}
          onNavigateHome={() => navigateHome()}
        >
          {renderMainContent()}
        </RouteErrorBoundary>
      </main>

      {/* Professional Footer */}
      <div
        inert={mobileNavOpen || adminOpen || undefined}
        aria-hidden={mobileNavOpen || adminOpen || undefined}
      >
        <SiteFooter
          onNavigateHome={navigateHome}
          onNavigatePath={navigateToPath}
        />
      </div>

      {deferredWidgetsReady && carebot.enabled && (
        <div
          inert={mobileNavOpen || adminOpen || undefined}
          aria-hidden={mobileNavOpen || adminOpen || undefined}
        >
          <Suspense fallback={null}>
            <CareBotWidget
              currentPath={currentPath}
              onNavigatePath={navigateToPath}
            />
          </Suspense>
        </div>
      )}

      {adminOpen && (
        <RouteErrorBoundary
          resetKey="wpc-admin-dashboard"
          onNavigateHome={closeAdmin}
        >
          <Suspense
            fallback={
              <div
                role="status"
                aria-live="polite"
                className="fixed inset-0 z-[80] flex items-center justify-center bg-[#f7f9fa] text-sm font-medium text-[#003b4f]"
              >
                Loading WPCarePoint Admin...
              </div>
            }
          >
            <AdminDashboard onClose={closeAdmin} />
          </Suspense>
        </RouteErrorBoundary>
      )}

      {enableDesktopCursor && (
        <Suspense fallback={null}>
          <AgencyCursorEffect />
        </Suspense>
      )}
    </div>
  );
}
