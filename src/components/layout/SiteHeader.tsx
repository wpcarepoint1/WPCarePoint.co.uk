import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import { ArrowRight, ArrowUpRight, ChevronDown, Menu, X } from 'lucide-react';
import { useSiteContent } from '../../context/SiteContentContext';
import { NAV_ITEMS, NAV_SERVICE_DROPDOWN } from '../../data/homepageData';
import { prefetchRoute, prefetchServiceShell } from '../../routeLoader';
import { useScrolled } from '../MotionPrimitives';
import { BrandLogo } from '../ui/BrandLogo';
import { Button } from '../ui/Button';

interface SiteHeaderProps {
  currentPath?: string;
  onNavigateHome: (hash?: string) => void;
  onNavigateService?: (slug: string) => void;
  onNavigatePath?: (path: string) => void;
  hasLocalContact?: boolean;
  onMobileMenuOpenChange?: (open: boolean) => void;
  inert?: boolean;
}

function isSameRoute(currentPath: string, targetPath?: string): boolean {
  if (!targetPath) return false;
  const cleanA = currentPath.split('#')[0].split('?')[0].replace(/\/index\.html$/i, '') || '/';
  const cleanB = targetPath.split('#')[0].split('?')[0].replace(/\/index\.html$/i, '') || '/';
  const normA = cleanA.replace(/\/+$/, '') || '/';
  const normB = cleanB.replace(/\/+$/, '') || '/';
  return normA === normB;
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const candidates = Array.from(
    container.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  );
  return candidates.filter((el) => {
    if (el.tabIndex < 0) return false;
    if (el.closest('[hidden]')) return false;
    if (el.getClientRects().length === 0) return false;
    const style = window.getComputedStyle(el);
    return style.visibility !== 'hidden' && style.display !== 'none';
  });
}

export function SiteHeader({
  currentPath = '/',
  onNavigateHome,
  onNavigateService,
  onNavigatePath,
  hasLocalContact = false,
  onMobileMenuOpenChange,
  inert = false,
}: SiteHeaderProps) {
  const { brand } = useSiteContent();
  const [servicesOpen, setServicesOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false);
  const scrolled = useScrolled(24);
  const headerContainerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const desktopToggleRef = useRef<HTMLButtonElement>(null);
  const mobileToggleRef = useRef<HTMLButtonElement>(null);
  const firstMobileFocusRef = useRef<HTMLAnchorElement>(null);
  const openedViaHoverRef = useRef<boolean>(false);
  const prevMobileOpenRef = useRef<boolean>(false);
  const prevBodyOverflowRef = useRef<string>('');
  const spotlightRafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (spotlightRafRef.current !== null && typeof window !== 'undefined') {
        window.cancelAnimationFrame(spotlightRafRef.current);
      }
    };
  }, []);

  const handleRailMouseMove = useCallback((event: ReactMouseEvent<HTMLDivElement>) => {
    const el = headerContainerRef.current;
    if (!el || typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    if (window.matchMedia && !window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      return;
    }

    const clientX = event.clientX;
    const clientY = event.clientY;
    if (spotlightRafRef.current !== null) {
      window.cancelAnimationFrame(spotlightRafRef.current);
    }
    spotlightRafRef.current = window.requestAnimationFrame(() => {
      spotlightRafRef.current = null;
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--header-spot-x', `${Math.round(clientX - rect.left)}px`);
      el.style.setProperty('--header-spot-y', `${Math.round(clientY - rect.top)}px`);
    });
  }, []);

  const isHomeActive = isSameRoute(currentPath, '/');
  const isServiceSectionActive =
    isSameRoute(currentPath, '/services/') ||
    currentPath.startsWith('/services/') ||
    isSameRoute(currentPath, '/wordpress-speed-optimisation/') ||
    isSameRoute(currentPath, '/white-label-wordpress-support-uk/');
  const isAboutActive = isSameRoute(currentPath, '/about/');
  const isBlogActive =
    isSameRoute(currentPath, '/blog/') || currentPath.startsWith('/blog/');
  const isContactActive = isSameRoute(currentPath, '/contact/');

  const closeMobileDrawer = useCallback(
    ({ restoreFocus = false }: { restoreFocus?: boolean } = {}) => {
      if (typeof document !== 'undefined') {
        document.body.style.overflow = prevBodyOverflowRef.current;
      }
      onMobileMenuOpenChange?.(false);
      setMobileOpen(false);
      setMobileServicesOpen(false);
      if (restoreFocus) {
        mobileToggleRef.current?.focus({ preventScroll: true });
      }
    },
    [onMobileMenuOpenChange]
  );

  useEffect(() => {
    if (mobileOpen && !prevMobileOpenRef.current) {
      prevBodyOverflowRef.current = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      window.requestAnimationFrame(() => {
        firstMobileFocusRef.current?.focus({ preventScroll: true });
      });
    } else if (!mobileOpen && prevMobileOpenRef.current) {
      document.body.style.overflow = prevBodyOverflowRef.current;
    }

    prevMobileOpenRef.current = mobileOpen;

    return () => {
      document.body.style.overflow = prevBodyOverflowRef.current;
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const desktopMq = window.matchMedia('(min-width: 1024px)');
    const handleViewportChange = () => {
      if (desktopMq.matches && mobileOpen) {
        closeMobileDrawer({ restoreFocus: false });
      }
    };
    handleViewportChange();
    if (typeof desktopMq.addEventListener === 'function') {
      desktopMq.addEventListener('change', handleViewportChange);
      return () => desktopMq.removeEventListener('change', handleViewportChange);
    }
    desktopMq.addListener(handleViewportChange);
    return () => desktopMq.removeListener(handleViewportChange);
  }, [mobileOpen, closeMobileDrawer]);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (dropdownRef.current && !dropdownRef.current.contains(target)) {
        openedViaHoverRef.current = false;
        setServicesOpen(false);
      }
      if (
        mobileOpen &&
        headerContainerRef.current &&
        !headerContainerRef.current.contains(target)
      ) {
        closeMobileDrawer({ restoreFocus: true });
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        const activeEl = document.activeElement;
        const wasInsideDesktopDropdown = Boolean(
          dropdownRef.current && activeEl && dropdownRef.current.contains(activeEl)
        );
        const wasMobileOpen = mobileOpen;

        if (servicesOpen) {
          openedViaHoverRef.current = false;
          setServicesOpen(false);
          if (wasInsideDesktopDropdown && desktopToggleRef.current) {
            event.preventDefault();
            desktopToggleRef.current.focus();
            return;
          }
        }

        if (wasMobileOpen) {
          event.preventDefault();
          closeMobileDrawer({ restoreFocus: true });
        }
        return;
      }

      if (event.key === 'Tab' && mobileOpen && headerContainerRef.current) {
        const focusables = getFocusableElements(headerContainerRef.current);
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const activeEl = document.activeElement as HTMLElement | null;

        if (event.shiftKey) {
          if (!activeEl || activeEl === first || !headerContainerRef.current.contains(activeEl)) {
            event.preventDefault();
            last.focus();
          }
        } else if (!activeEl || activeEl === last || !headerContainerRef.current.contains(activeEl)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileOpen, servicesOpen, closeMobileDrawer]);

  const handleAnchorClick = (hash: string) => {
    openedViaHoverRef.current = false;
    setServicesOpen(false);
    closeMobileDrawer({ restoreFocus: false });
    window.requestAnimationFrame(() => {
      onNavigateHome(hash);
    });
  };

  const handleRouteClick = (path: string, fallbackHash = '') => {
    openedViaHoverRef.current = false;
    setServicesOpen(false);
    closeMobileDrawer({ restoreFocus: false });
    if (onNavigatePath) {
      onNavigatePath(path);
      return;
    }
    onNavigateHome(fallbackHash);
  };

  const handleContactAction = () => {
    openedViaHoverRef.current = false;
    setServicesOpen(false);
    closeMobileDrawer({ restoreFocus: false });
    if (onNavigatePath) {
      onNavigatePath('/contact/');
      return;
    }
    if (hasLocalContact) {
      const contactEl = document.getElementById('contact');
      if (contactEl) {
        const prefersReduced =
          typeof window !== 'undefined' &&
          Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
        contactEl.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' });
        return;
      }
    }
    onNavigateHome('#contact');
  };

  const handleDropdownItemClick = (svc: (typeof NAV_SERVICE_DROPDOWN)[number]) => {
    openedViaHoverRef.current = false;
    setServicesOpen(false);
    closeMobileDrawer({ restoreFocus: false });
    if (svc.routePath && onNavigatePath) {
      onNavigatePath(svc.routePath);
      return;
    }
    if (svc.serviceSlug && onNavigateService && !svc.href.startsWith('#')) {
      onNavigateService(svc.serviceSlug);
      return;
    }
    onNavigateHome(svc.href);
  };

  const homeNavItem = NAV_ITEMS.find((item) => item.routePath === '/') ?? {
    label: 'Home',
    href: '/',
    routePath: '/',
  };
  const primaryNavItems = NAV_ITEMS.some((item) => item.routePath === '/')
    ? NAV_ITEMS
    : [homeNavItem, ...NAV_ITEMS];
  const secondaryMobileNavItems = primaryNavItems.filter(
    (item) => !item.hasDropdown && item.routePath !== '/'
  );

  return (
    <>
      {mobileOpen && (
        <div
          aria-hidden="true"
          data-testid="mobile-nav-backdrop"
          onClick={() => closeMobileDrawer({ restoreFocus: true })}
          className="wpc-backdrop-fade fixed inset-0 z-30 bg-[#002837]/30 backdrop-blur-[2px] lg:hidden"
        />
      )}

      <header
        className="sticky top-0 z-40 pt-3 px-4 sm:px-6 pointer-events-none"
        inert={inert || undefined}
        aria-hidden={inert || undefined}
      >
        <div
          ref={headerContainerRef}
          onMouseMove={handleRailMouseMove}
          data-scrolled={scrolled ? 'true' : 'false'}
          className="relative wpc-header-rail pointer-events-auto max-w-7xl mx-auto rounded-2xl bg-white/85 backdrop-blur-xl text-[#003b4f] border border-[#dde6eb]/90 shadow-[0_12px_32px_-16px_rgba(0,59,79,0.16)]"
        >
          <div className="wpc-header-inner px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-6">
            {/* Zone 1: Brand Wordmark */}
            <a
              href="/"
              aria-current={isHomeActive ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                openedViaHoverRef.current = false;
                setServicesOpen(false);
                closeMobileDrawer({ restoreFocus: false });
                onNavigateHome();
              }}
              style={{ '--wpc-nav-index': 0 } as CSSProperties}
              className="wpc-header-nav-item group inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-xl py-1"
            >
              <BrandLogo
                size={36}
                surface="light"
                className="wpc-brand-badge"
              />
              <span className="font-display text-[17px] font-semibold tracking-tight text-[#003b4f] transition-colors group-hover:text-[#00749c]">
                {brand.name}
              </span>
            </a>

            {/* Zone 2: Primary Desktop Navigation */}
            <nav
              aria-label="Primary Navigation"
              className="hidden lg:flex items-center gap-5 xl:gap-7"
            >
              {primaryNavItems.map((item, idx) => {
                if (item.hasDropdown) {
                  return (
                    <div
                      key={item.label}
                      ref={dropdownRef}
                      style={{ '--wpc-nav-index': idx + 1 } as CSSProperties}
                      className="wpc-header-nav-item relative flex items-center gap-0.5"
                      onMouseEnter={() => {
                        prefetchServiceShell('hub');
                        setServicesOpen((prev) => {
                          if (!prev) {
                            openedViaHoverRef.current = true;
                            return true;
                          }
                          return prev;
                        });
                      }}
                      onMouseLeave={() => {
                        openedViaHoverRef.current = false;
                        setServicesOpen(false);
                      }}
                      onBlur={(e) => {
                        if (!dropdownRef.current?.contains(e.relatedTarget as Node)) {
                          openedViaHoverRef.current = false;
                          setServicesOpen(false);
                        }
                      }}
                    >
                      <a
                        href={item.routePath || '/services/'}
                        aria-current={
                          isSameRoute(currentPath, '/services/') ? 'page' : undefined
                        }
                        data-active={isServiceSectionActive ? 'true' : 'false'}
                        onMouseEnter={() => {
                          prefetchServiceShell('hub');
                          prefetchRoute(item.routePath || '/services/');
                        }}
                        onFocus={() => {
                          prefetchServiceShell('hub');
                          prefetchRoute(item.routePath || '/services/');
                        }}
                        onPointerDown={() => {
                          prefetchRoute(item.routePath || '/services/');
                        }}
                        onClick={(e) => {
                          e.preventDefault();
                          handleRouteClick(item.routePath || '/services/', '#services-overview');
                        }}
                        className={`wpc-nav-link text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md ${
                          isServiceSectionActive
                            ? 'text-[#00749c]'
                            : 'text-[#2e2e2e] hover:text-[#00749c]'
                        }`}
                      >
                        {item.label}
                      </a>
                      <button
                        ref={desktopToggleRef}
                        type="button"
                        aria-expanded={servicesOpen}
                        aria-controls="desktop-services-menu"
                        aria-label="Toggle Services menu"
                        onFocus={() => prefetchServiceShell('hub')}
                        onClick={() => {
                          prefetchServiceShell('hub');
                          setServicesOpen((prev) => {
                            if (prev && openedViaHoverRef.current) {
                              openedViaHoverRef.current = false;
                              return true;
                            }
                            openedViaHoverRef.current = false;
                            return !prev;
                          });
                        }}
                        className="inline-flex items-center justify-center min-h-[28px] min-w-[28px] p-1.5 text-[#57626c] hover:text-[#00749c] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
                      >
                        <ChevronDown
                          className={`h-4 w-4 transition-transform duration-200 ease-out ${
                            servicesOpen ? 'rotate-180 text-[#00749c]' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>

                      <div
                        id="desktop-services-menu"
                        aria-hidden={!servicesOpen}
                        inert={!servicesOpen}
                        data-open={servicesOpen ? 'true' : 'false'}
                        className="wpc-dropdown-panel absolute -left-8 top-full pt-3 w-[40rem] z-50"
                      >
                        <div className="rounded-2xl bg-white/96 backdrop-blur-xl text-[#2e2e2e] border border-[#dde6eb] shadow-[0_28px_56px_-18px_rgba(0,59,79,0.24)] p-4">
                          <div className="flex items-center justify-between px-3 py-1 border-b border-[#e9eff2] mb-2.5">
                            <a
                              href="/services/"
                              tabIndex={servicesOpen ? 0 : -1}
                              aria-current={
                                isSameRoute(currentPath, '/services/') ? 'page' : undefined
                              }
                              onMouseEnter={() => prefetchRoute('/services/')}
                              onFocus={() => prefetchRoute('/services/')}
                              onPointerDown={() => prefetchRoute('/services/')}
                              onClick={(e) => {
                                e.preventDefault();
                                handleRouteClick('/services/', '#services-overview');
                              }}
                              className="group/dir min-h-[32px] py-1.5 text-xs font-mono font-semibold uppercase tracking-wider text-[#00749c] hover:text-[#003b4f] inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
                            >
                              <span>All Services Directory</span>
                              <ArrowRight
                                className="h-3.5 w-3.5 transition-transform duration-150 group-hover/dir:translate-x-0.5 group-focus-visible/dir:translate-x-0.5"
                                aria-hidden="true"
                              />
                            </a>
                            <span className="text-[11px] font-mono text-[#57626c]">
                              WordPress · WooCommerce · AI
                            </span>
                          </div>
                          <ul className="grid grid-cols-2 gap-1.5">
                            {NAV_SERVICE_DROPDOWN.map((svc, idx) => {
                              const activeSvc = isSameRoute(currentPath, svc.routePath);
                              const targetRoute =
                                svc.routePath ||
                                (svc.serviceSlug ? `/services/${svc.serviceSlug}/` : '');
                              const isTrailingFullRow =
                                NAV_SERVICE_DROPDOWN.length % 2 === 1 &&
                                idx === NAV_SERVICE_DROPDOWN.length - 1;
                              return (
                                <li
                                  key={svc.label}
                                  style={{ '--wpc-mega-index': idx } as CSSProperties}
                                  className={`wpc-mega-item${
                                    isTrailingFullRow
                                      ? ' col-span-2 pt-1.5 mt-0.5 border-t border-[#e9eff2]'
                                      : ''
                                  }`}
                                >
                                  <a
                                    href={svc.routePath || svc.href}
                                    tabIndex={servicesOpen ? 0 : -1}
                                    aria-current={activeSvc ? 'page' : undefined}
                                    onMouseEnter={() => targetRoute && prefetchRoute(targetRoute)}
                                    onFocus={() => targetRoute && prefetchRoute(targetRoute)}
                                    onPointerDown={() => targetRoute && prefetchRoute(targetRoute)}
                                    onClick={(e) => {
                                      e.preventDefault();
                                      handleDropdownItemClick(svc);
                                    }}
                                    className={`block rounded-xl px-3.5 py-2.5 transition-[background-color,transform] duration-150 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                                      activeSvc
                                        ? 'bg-[#f2f7f9] ring-1 ring-[#00749c]/30'
                                        : 'hover:bg-[#f7f9fa] hover:translate-x-0.5'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <p
                                        className={`text-sm font-semibold leading-snug transition-colors ${
                                          activeSvc
                                            ? 'text-[#00749c]'
                                            : 'text-[#003b4f] group-hover:text-[#00749c]'
                                        }`}
                                      >
                                        {svc.label}
                                      </p>
                                      <ArrowRight
                                        className="h-3.5 w-3.5 text-[#00749c] opacity-0 -translate-x-1 transition-[opacity,transform] duration-150 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0 shrink-0"
                                        aria-hidden="true"
                                      />
                                    </div>
                                    <p className="text-xs text-[#57626c] mt-1 leading-snug">
                                      {svc.description}
                                    </p>
                                  </a>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      </div>
                    </div>
                  );
                }

                if (item.routePath) {
                  const activeRoute =
                    item.routePath === '/'
                      ? isHomeActive
                      : item.routePath === '/about/'
                        ? isAboutActive
                        : item.routePath === '/blog/'
                          ? isBlogActive
                          : isSameRoute(currentPath, item.routePath);
                  return (
                    <a
                      key={item.label}
                      href={item.routePath}
                      aria-current={activeRoute ? 'page' : undefined}
                      data-active={activeRoute ? 'true' : 'false'}
                      onMouseEnter={() => prefetchRoute(item.routePath!)}
                      onFocus={() => prefetchRoute(item.routePath!)}
                      onPointerDown={() => prefetchRoute(item.routePath!)}
                      onClick={(e) => {
                        e.preventDefault();
                        handleRouteClick(item.routePath!);
                      }}
                      style={{ '--wpc-nav-index': idx + 1 } as CSSProperties}
                      className={`wpc-header-nav-item wpc-nav-link text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md ${
                        activeRoute
                          ? 'text-[#00749c]'
                          : 'text-[#2e2e2e] hover:text-[#00749c]'
                      }`}
                    >
                      {item.label}
                    </a>
                  );
                }

                return (
                  <a
                    key={item.label}
                    href={`/${item.href}`}
                    data-active="false"
                    onClick={(e) => {
                      e.preventDefault();
                      handleAnchorClick(item.href);
                    }}
                    style={{ '--wpc-nav-index': idx + 1 } as CSSProperties}
                    className="wpc-header-nav-item wpc-nav-link text-sm font-medium text-[#2e2e2e] hover:text-[#00749c] transition-colors whitespace-nowrap shrink-0 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
                  >
                    {item.label}
                  </a>
                );
              })}
            </nav>

            {/* Zone 3: Single Primary Action + Mobile Trigger */}
            <div className="flex items-center gap-3 shrink-0">
              <div
                style={{ '--wpc-nav-index': primaryNavItems.length + 1 } as CSSProperties}
                className="wpc-header-nav-item hidden lg:block"
              >
                <Button
                  href="/contact/"
                  aria-current={isContactActive ? 'page' : undefined}
                  onMouseEnter={() => prefetchRoute('/contact/')}
                  onFocus={() => prefetchRoute('/contact/')}
                  onPointerDown={() => prefetchRoute('/contact/')}
                  onClick={(e: ReactMouseEvent<HTMLAnchorElement>) => {
                    e.preventDefault();
                    handleContactAction();
                  }}
                  variant="primary"
                  size="sm"
                  className={`group pr-2.5 pl-4 ${isContactActive ? 'ring-2 ring-[#003b4f]/30' : ''}`}
                >
                  <span>Get in Touch</span>
                  <span
                    aria-hidden="true"
                    className="h-7 w-7 rounded-full bg-white text-[#003b4f] inline-flex items-center justify-center transition-transform duration-200 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:scale-105 group-focus-visible:translate-x-0.5 group-focus-visible:-translate-y-0.5"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </Button>
              </div>

              <button
                ref={mobileToggleRef}
                type="button"
                aria-expanded={mobileOpen}
                aria-controls="mobile-navigation-drawer"
                aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
                onClick={() => {
                  if (mobileOpen) {
                    closeMobileDrawer({ restoreFocus: false });
                  } else {
                    prefetchServiceShell('hub');
                    onMobileMenuOpenChange?.(true);
                    setMobileServicesOpen(false);
                    setMobileOpen(true);
                  }
                }}
                className="lg:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[#dde6eb] text-[#003b4f] hover:border-[#00749c] hover:text-[#00749c] transition-[border-color,color,transform] duration-150 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
              >
                <span aria-hidden="true" className="relative flex h-5 w-5 items-center justify-center">
                  <Menu
                    className={`absolute h-5 w-5 transition-[opacity,transform] duration-200 ease-out ${
                      mobileOpen ? 'opacity-0 rotate-90 scale-75' : 'opacity-100 rotate-0 scale-100'
                    }`}
                  />
                  <X
                    className={`absolute h-5 w-5 transition-[opacity,transform] duration-200 ease-out ${
                      mobileOpen ? 'opacity-100 rotate-0 scale-100' : 'opacity-0 -rotate-90 scale-75'
                    }`}
                  />
                </span>
              </button>
            </div>
          </div>

          {/* Mobile Navigation Overlay Drawer */}
          <div
            id="mobile-navigation-drawer"
            hidden={!mobileOpen}
            inert={!mobileOpen}
            className="wpc-drawer-panel lg:hidden absolute inset-x-0 top-full mt-2 z-50 rounded-2xl bg-white/98 backdrop-blur-xl border border-[#dde6eb] shadow-[0_24px_54px_-18px_rgba(0,59,79,0.28)] px-4 sm:px-5 py-4 max-h-[calc(100dvh-6.5rem)] overflow-y-auto overscroll-contain space-y-3"
          >
            <nav aria-label="Mobile Navigation" className="space-y-1.5">
              <a
                ref={firstMobileFocusRef}
                href="/"
                aria-current={isHomeActive ? 'page' : undefined}
                data-active={isHomeActive ? 'true' : 'false'}
                onPointerDown={() => prefetchRoute('/')}
                onFocus={() => prefetchRoute('/')}
                onClick={(e) => {
                  e.preventDefault();
                  handleRouteClick('/');
                }}
                style={{ '--wpc-stagger-index': 0 } as CSSProperties}
                className={`wpc-drawer-item flex min-h-[44px] items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                  isHomeActive
                    ? 'bg-[#f2f7f9] text-[#00749c] border-[#00749c]/25'
                    : 'bg-transparent text-[#003b4f] border-transparent hover:bg-[#f7f9fa] hover:text-[#00749c]'
                }`}
              >
                <span>{homeNavItem.label}</span>
                {isHomeActive && (
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full bg-[#00749c] shrink-0"
                  />
                )}
              </a>

              <div
                style={{ '--wpc-stagger-index': 1 } as CSSProperties}
                className="wpc-drawer-item"
              >
                <button
                  type="button"
                  aria-expanded={mobileServicesOpen}
                  aria-controls="mobile-services-submenu"
                  data-active={isServiceSectionActive ? 'true' : 'false'}
                  onClick={() => {
                    prefetchServiceShell('hub');
                    prefetchRoute('/services/');
                    setMobileServicesOpen((prev) => !prev);
                  }}
                  className={`flex w-full min-h-[44px] items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                    isServiceSectionActive
                      ? 'bg-[#f2f7f9] text-[#00749c] border-[#00749c]/25'
                      : 'bg-transparent text-[#003b4f] border-transparent hover:bg-[#f7f9fa] hover:text-[#00749c]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <span>Services</span>
                    {isServiceSectionActive && (
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-full bg-[#00749c] shrink-0"
                      />
                    )}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 transition-transform duration-200 ease-out ${
                      mobileServicesOpen ? 'rotate-180 text-[#00749c]' : 'text-[#57626c]'
                    }`}
                    aria-hidden="true"
                  />
                </button>

                <div
                  id="mobile-services-submenu"
                  data-open={mobileServicesOpen ? 'true' : 'false'}
                  aria-hidden={!mobileServicesOpen}
                  inert={!mobileServicesOpen}
                  className="wpc-mobile-submenu"
                >
                  <div className="wpc-mobile-submenu-inner">
                    <div className="mt-1 mb-1 ml-2 pl-3 border-l-2 border-[#dde6eb] space-y-1 py-1">
                      <a
                        href="/services/"
                        tabIndex={mobileServicesOpen ? 0 : -1}
                        aria-current={isSameRoute(currentPath, '/services/') ? 'page' : undefined}
                        data-active={isSameRoute(currentPath, '/services/') ? 'true' : 'false'}
                        onPointerDown={() => prefetchRoute('/services/')}
                        onFocus={() => prefetchRoute('/services/')}
                        onClick={(e) => {
                          e.preventDefault();
                          handleRouteClick('/services/', '#services-overview');
                        }}
                        className={`flex min-h-[44px] items-center justify-between gap-3 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                          isSameRoute(currentPath, '/services/')
                            ? 'bg-[#f2f7f9] text-[#00749c] border-[#00749c]/25'
                            : 'bg-transparent text-[#00749c] border-transparent hover:bg-[#f7f9fa] hover:text-[#003b4f]'
                        }`}
                      >
                        <span>Services Hub Overview</span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      </a>

                      {NAV_SERVICE_DROPDOWN.map((svc) => {
                        const activeSvc = isSameRoute(currentPath, svc.routePath);
                        const targetRoute =
                          svc.routePath ||
                          (svc.serviceSlug ? `/services/${svc.serviceSlug}/` : '');
                        return (
                          <a
                            key={svc.label}
                            href={svc.routePath || svc.href}
                            tabIndex={mobileServicesOpen ? 0 : -1}
                            aria-current={activeSvc ? 'page' : undefined}
                            data-active={activeSvc ? 'true' : 'false'}
                            onPointerDown={() => targetRoute && prefetchRoute(targetRoute)}
                            onFocus={() => targetRoute && prefetchRoute(targetRoute)}
                            onClick={(e) => {
                              e.preventDefault();
                              handleDropdownItemClick(svc);
                            }}
                            className={`flex min-h-[44px] items-center justify-between gap-3 rounded-xl border px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                              activeSvc
                                ? 'bg-[#f2f7f9] text-[#00749c] border-[#00749c]/25 font-semibold'
                                : 'bg-transparent text-[#2e2e2e] border-transparent font-medium hover:bg-[#f7f9fa] hover:text-[#00749c]'
                            }`}
                          >
                            <span>{svc.label}</span>
                            <ArrowRight
                              className={`h-3.5 w-3.5 shrink-0 ${
                                activeSvc ? 'text-[#00749c]' : 'opacity-75'
                              }`}
                              aria-hidden="true"
                            />
                          </a>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-2 mt-1 border-t border-[#e9eff2] space-y-1.5">
                {secondaryMobileNavItems.map((item, idx) => {
                  const activeRoute = Boolean(
                    item.routePath &&
                      (item.routePath === '/blog/'
                        ? isBlogActive
                        : isSameRoute(currentPath, item.routePath))
                  );
                  return (
                    <a
                      key={item.label}
                      href={item.routePath || `/${item.href}`}
                      aria-current={activeRoute ? 'page' : undefined}
                      data-active={activeRoute ? 'true' : 'false'}
                      onPointerDown={() => item.routePath && prefetchRoute(item.routePath)}
                      onFocus={() => item.routePath && prefetchRoute(item.routePath)}
                      onClick={(e) => {
                        e.preventDefault();
                        if (item.routePath) {
                          handleRouteClick(item.routePath);
                        } else {
                          handleAnchorClick(item.href);
                        }
                      }}
                      style={
                        {
                          '--wpc-stagger-index': idx + 2,
                        } as CSSProperties
                      }
                      className={`wpc-drawer-item flex min-h-[44px] items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                        activeRoute
                          ? 'bg-[#f2f7f9] text-[#00749c] border-[#00749c]/25'
                          : 'bg-transparent text-[#003b4f] border-transparent hover:bg-[#f7f9fa] hover:text-[#00749c]'
                      }`}
                    >
                      <span>{item.label}</span>
                      {activeRoute && (
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 rounded-full bg-[#00749c] shrink-0"
                        />
                      )}
                    </a>
                  );
                })}
              </div>
            </nav>

            <div
              style={
                {
                  '--wpc-stagger-index': secondaryMobileNavItems.length + 2,
                } as CSSProperties
              }
              className="wpc-drawer-item pt-3 border-t border-[#e9eff2]"
            >
              <Button
                href="/contact/"
                aria-current={isContactActive ? 'page' : undefined}
                onPointerDown={() => prefetchRoute('/contact/')}
                onFocus={() => prefetchRoute('/contact/')}
                onClick={(e: ReactMouseEvent<HTMLAnchorElement>) => {
                  e.preventDefault();
                  handleContactAction();
                }}
                variant="primary"
                size="md"
                className={`group w-full ${isContactActive ? 'ring-2 ring-[#003b4f]/30' : ''}`}
              >
                <span>Get in Touch</span>
                <ArrowUpRight
                  className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </Button>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
