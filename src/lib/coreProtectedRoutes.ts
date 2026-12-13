export const CORE_PROTECTED_ROUTES: readonly string[] = [
  '/',
  '/services/',
  '/about/',
  '/contact/',
  '/book-appointment/',
  '/site-map/',
  '/services/website-development/',
  '/services/ecommerce-development/',
  '/services/ai-business-automation/',
  '/services/website-care-support/',
  '/services/ai-search-optimisation/',
  '/wordpress-speed-optimisation/',
  '/white-label-wordpress-support-uk/',
  '/blog/',
];

export const CORE_PROTECTED_ROUTE_SET = new Set<string>(CORE_PROTECTED_ROUTES);
