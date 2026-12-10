import type { ComponentType } from 'react';
import type { DedicatedServicePageConfig } from './data/dedicatedServicePagesData';
import {
  isKnownServicePath,
  loadDedicatedServicePage,
  normalizeAppPath,
} from './data/servicePageLoader';
import { getBlogPostByPath, isKnownBlogPostPath } from './lib/blogContent';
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
      kind: 'blog-index';
      path: '/blog/';
      Component: ComponentType<{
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
      kind: 'not-found';
      path: string;
      Component: ComponentType<{
        requestedPath: string;
        onNavigateHome: (hash?: string) => void;
        onNavigatePath: (path: string) => void;
      }>;
    };

export function cleanRawPathname(pathname: string): string {
  const cleaned = pathname.trim().toLowerCase();
  return cleaned === '' ? '/' : cleaned;
}

export async function resolveRouteBundle(
  pathname: string
): Promise<ResolvedRouteBundle> {
  const rawPath = cleanRawPathname(pathname);
  const norm = normalizeAppPath(rawPath);

  if (norm === '/') {
    const mod = await import('./components/home/HomePageView');
    return { kind: 'home', path: '/', Component: mod.HomePageView };
  }

  if (norm === '/69admin/') {
    return { kind: 'admin', path: '/69admin/' };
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

  if (norm === '/blog/') {
    const mod = await import('./components/blog/BlogIndexView');
    return {
      kind: 'blog-index',
      path: '/blog/',
      Component: mod.BlogIndexView,
    };
  }

  if (isKnownBlogPostPath(norm)) {
    const post = getBlogPostByPath(norm);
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
