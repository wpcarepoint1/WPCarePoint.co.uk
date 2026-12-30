import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  ChevronDown,
  Code2,
  FolderKanban,
  Handshake,
  Layers,
  Menu,
  X,
} from 'lucide-react';
import { useSiteContent } from '../../context/SiteContentContext';
import {
  NAV_ITEMS,
  NAV_SERVICE_GROUPS,
  type NavServiceGroup,
  type NavServiceItem,
} from '../../data/homepageData';
import { findServiceCategoryByPath } from '../../data/servicesHubData';
import { getNavIcon } from './navIcons';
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
  const [openMobileGroupId, setOpenMobileGroupId] = useState<NavServiceGroup['id'] | null>(null);
  const scrolled = useScrolled(24);
  const headerContainerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const megaMenuRef = useRef<HTMLDivElement>(null);
  const desktopToggleRef = useRef<HTMLButtonElement>(null);
  const mobileToggleRef = useRef<HTMLButtonElement>(null);
  const mobileCloseRef = useRef<HTMLButtonElement>(null);
  const nextNavLinkRef = useRef<HTMLAnchorElement>(null);
  const openedViaHoverRef = useRef<boolean>(false);
  const hoverCloseTimerRef = useRef<number | null>(null);
  const prevMobileOpenRef = useRef<boolean>(false);
  const prevBodyOverflowRef = useRef<string>('');
  const spotlightRafRef = useRef<number | null>(null);

  const isInsideServicesControls = useCallback((node: EventTarget | null) => {
    if (!node || !(node instanceof Node)) return false;
    return Boolean(
      dropdownRef.current?.contains(node) || megaMenuRef.current?.contains(node)
    );
  }, []);

  const clearHoverCloseTimer = useCallback(() => {
    if (hoverCloseTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
  }, []);

  const scheduleHoverClose = useCallback(() => {
    clearHoverCloseTimer();
    if (typeof window === 'undefined') return;
    hoverCloseTimerRef.current = window.setTimeout(() => {
      hoverCloseTimerRef.current = null;
      openedViaHoverRef.current = false;
      setServicesOpen(false);
    }, 120);
  }, [clearHoverCloseTimer]);

  useEffect(() => {
    return () => {
      clearHoverCloseTimer();
      if (spotlightRafRef.current !== null && typeof window !== 'undefined') {
        window.cancelAnimationFrame(spotlightRafRef.current);
      }
    };
  }, [clearHoverCloseTimer]);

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
    currentPath.startsWith('/industries/') ||
    isSameRoute(currentPath, '/technology-solutions/') ||
    isSameRoute(currentPath, '/wordpress-speed-optimisation/') ||
    isSameRoute(currentPath, '/white-label-wordpress-support-uk/');
  const isAboutActive = isSameRoute(currentPath, '/about/');
  const isBlogActive =
    isSameRoute(currentPath, '/blog/') || currentPath.startsWith('/blog/');
  const isContactActive = isSameRoute(currentPath, '/contact/');
  const isBookActive = isSameRoute(currentPath, '/book-appointment/');

  const closeDesktopMenu = useCallback(() => {
    clearHoverCloseTimer();
    openedViaHoverRef.current = false;
    setServicesOpen(false);
  }, [clearHoverCloseTimer]);

  const closeMobileDrawer = useCallback(
    ({ restoreFocus = false }: { restoreFocus?: boolean } = {}) => {
      if (typeof document !== 'undefined') {
        document.body.style.overflow = prevBodyOverflowRef.current;
      }
      onMobileMenuOpenChange?.(false);
      setMobileOpen(false);
      setOpenMobileGroupId(null);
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
        mobileCloseRef.current?.focus({ preventScroll: true });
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
      if (!desktopMq.matches && servicesOpen) {
        closeDesktopMenu();
      }
    };
    handleViewportChange();
    if (typeof desktopMq.addEventListener === 'function') {
      desktopMq.addEventListener('change', handleViewportChange);
      return () => desktopMq.removeEventListener('change', handleViewportChange);
    }
    desktopMq.addListener(handleViewportChange);
    return () => desktopMq.removeListener(handleViewportChange);
  }, [mobileOpen, servicesOpen, closeMobileDrawer, closeDesktopMenu]);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!isInsideServicesControls(target)) {
        closeDesktopMenu();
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
        const wasInsideDesktopDropdown = isInsideServicesControls(activeEl);
        const wasMobileOpen = mobileOpen;

        if (servicesOpen) {
          closeDesktopMenu();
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
  }, [mobileOpen, servicesOpen, closeMobileDrawer, closeDesktopMenu, isInsideServicesControls]);

  const handleAnchorClick = (hash: string) => {
    closeDesktopMenu();
    closeMobileDrawer({ restoreFocus: false });
    window.requestAnimationFrame(() => {
      onNavigateHome(hash);
    });
  };

  const handleRouteClick = (path: string, fallbackHash = '') => {
    closeDesktopMenu();
    closeMobileDrawer({ restoreFocus: false });
    if (onNavigatePath) {
      onNavigatePath(path);
      return;
    }
    onNavigateHome(fallbackHash);
  };

  const handleBookingAction = () => {
    closeDesktopMenu();
    closeMobileDrawer({ restoreFocus: false });
    if (onNavigatePath) {
      onNavigatePath('/book-appointment/');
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

  const handleDropdownItemClick = (svc: NavServiceItem) => {
    closeDesktopMenu();
    closeMobileDrawer({ restoreFocus: false });
    // Preserve #hash anchors (e.g. #redesign-improvement, #one-off-fixes) when navigating
    if (svc.href.startsWith('/') && onNavigatePath) {
      onNavigatePath(svc.href);
      return;
    }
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

  const activeServiceCategory = findServiceCategoryByPath(currentPath);

  const isGroupActive = (group: NavServiceGroup) =>
    group.id === activeServiceCategory?.id ||
    group.items.some((svc) => !svc.href.includes('#') && isSameRoute(currentPath, svc.routePath));

  const homeNavItem = NAV_ITEMS.find((item) => item.routePath === '/') ?? {
    label: 'Home',
    href: '/',
    routePath: '/',
    icon: 'house' as const,
  };
  const primaryNavItems = NAV_ITEMS.some((item) => item.routePath === '/')
    ? NAV_ITEMS
    : [homeNavItem, ...NAV_ITEMS];
  const secondaryMobileNavItems = primaryNavItems.filter(
    (item) => !item.hasDropdown && item.routePath !== '/'
  );
  const HomeNavIcon = getNavIcon(homeNavItem.icon);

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
        className="sticky top-0 z-40 pt-2.5 sm:pt-3 px-3 sm:px-6 pointer-events-none"
        inert={inert || undefined}
        aria-hidden={inert || undefined}
      >
        <div
          ref={headerContainerRef}
          onMouseMove={handleRailMouseMove}
          data-scrolled={scrolled ? 'true' : 'false'}
          className="relative wpc-header-rail pointer-events-auto max-w-7xl mx-auto rounded-2xl bg-white/95 backdrop-blur-xl text-[#003b4f] border border-[#dde6eb]/90 shadow-[0_12px_32px_-16px_rgba(0,59,79,0.16)]"
        >
          <div className="wpc-header-inner px-3 sm:px-5 lg:px-4 xl:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4 lg:gap-4 xl:gap-8">
            {/* Zone 1: Brand Wordmark */}
            <a
              href="/"
              aria-current={isHomeActive ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                closeDesktopMenu();
                closeMobileDrawer({ restoreFocus: false });
                onNavigateHome();
              }}
              style={{ '--wpc-nav-index': 0 } as CSSProperties}
              className="wpc-header-nav-item group inline-flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-xl py-1"
            >
              <BrandLogo
                size={34}
                surface="light"
                className="wpc-brand-badge shrink-0"
              />
              <span className="font-display text-base sm:text-[17px] font-semibold tracking-tight text-[#003b4f] transition-colors group-hover:text-[#00749c]">
                {brand.name}
              </span>
            </a>

            {/* Zone 2: Simplified Primary Desktop Navigation (5 concise links with icons) */}
            <nav
              aria-label="Primary Navigation"
              className="hidden lg:flex items-center gap-1 xl:gap-4 min-w-0"
            >
              {primaryNavItems.map((item, idx) => {
                const PrimaryIcon = getNavIcon(item.icon);
                if (item.hasDropdown) {
                  return (
                    <div
                      key={item.label}
                      ref={dropdownRef}
                      style={{ '--wpc-nav-index': idx + 1 } as CSSProperties}
                      className="wpc-header-nav-item relative flex items-center gap-0.5 shrink-0"
                      onMouseEnter={() => {
                        clearHoverCloseTimer();
                        prefetchServiceShell('hub');
                        setServicesOpen((prev) => {
                          if (!prev) {
                            openedViaHoverRef.current = true;
                            return true;
                          }
                          return prev;
                        });
                      }}
                      onMouseLeave={scheduleHoverClose}
                      onBlur={(e) => {
                        if (!isInsideServicesControls(e.relatedTarget)) {
                          closeDesktopMenu();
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
                        className={`wpc-nav-link px-2 xl:px-2.5 py-2 rounded-lg text-[13.5px] xl:text-sm font-medium whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                          isServiceSectionActive
                            ? 'text-[#00749c] bg-[#f2f7f9]/85 font-semibold'
                            : 'text-[#2e2e2e] hover:text-[#00749c] hover:bg-[#f2f7f9]/75'
                        }`}
                      >
                        <PrimaryIcon
                          strokeWidth={1.75}
                          className={`wpc-nav-icon h-4 w-4 shrink-0 ${
                            isServiceSectionActive ? 'text-[#00749c]' : 'text-[#57626c]'
                          }`}
                          aria-hidden="true"
                        />
                        <span>{item.label}</span>
                      </a>
                      <button
                        ref={desktopToggleRef}
                        type="button"
                        aria-expanded={servicesOpen}
                        aria-controls="desktop-services-menu"
                        aria-label="Toggle Services menu"
                        onFocus={() => prefetchServiceShell('hub')}
                        onKeyDown={(e) => {
                          if (e.key === 'ArrowDown') {
                            e.preventDefault();
                            clearHoverCloseTimer();
                            openedViaHoverRef.current = false;
                            setServicesOpen(true);
                            window.requestAnimationFrame(() => {
                              const first =
                                megaMenuRef.current?.querySelector<HTMLElement>('a[href]');
                              first?.focus();
                            });
                          } else if (e.key === 'Tab' && !e.shiftKey && servicesOpen) {
                            const first =
                              megaMenuRef.current?.querySelector<HTMLElement>('a[href]');
                            if (first) {
                              e.preventDefault();
                              first.focus();
                            }
                          }
                        }}
                        onClick={() => {
                          clearHoverCloseTimer();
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
                        className={`inline-flex items-center justify-center min-h-[34px] min-w-[28px] xl:min-w-[30px] p-1 rounded-lg transition-[color,background-color,transform] duration-180 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                          servicesOpen
                            ? 'text-[#00749c] bg-[#f2f7f9]'
                            : 'text-[#57626c] hover:text-[#00749c] hover:bg-[#f2f7f9]/75'
                        }`}
                      >
                        <ChevronDown
                          className={`h-4 w-4 transition-transform duration-200 ease-out ${
                            servicesOpen ? 'rotate-180 text-[#00749c]' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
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
                          : item.routePath === '/contact/'
                            ? isContactActive
                            : isSameRoute(currentPath, item.routePath);
                  const isAfterServices = item.routePath === '/about/';
                  return (
                    <a
                      key={item.label}
                      ref={isAfterServices ? nextNavLinkRef : undefined}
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
                      className={`wpc-header-nav-item wpc-nav-link px-2 xl:px-2.5 py-2 rounded-lg text-[13.5px] xl:text-sm font-medium whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                        activeRoute
                          ? 'text-[#00749c] bg-[#f2f7f9]/85 font-semibold'
                          : 'text-[#2e2e2e] hover:text-[#00749c] hover:bg-[#f2f7f9]/75'
                      }`}
                    >
                      <PrimaryIcon
                        strokeWidth={1.75}
                        className={`wpc-nav-icon h-4 w-4 shrink-0 ${
                          activeRoute ? 'text-[#00749c]' : 'text-[#57626c]'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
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
                    className="wpc-header-nav-item wpc-nav-link px-2 xl:px-2.5 py-2 rounded-lg text-[13.5px] xl:text-sm font-medium text-[#2e2e2e] hover:text-[#00749c] hover:bg-[#f2f7f9]/75 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                  >
                    <PrimaryIcon
                      strokeWidth={1.75}
                      className="wpc-nav-icon h-4 w-4 shrink-0 text-[#57626c]"
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </a>
                );
              })}
            </nav>

            {/* Zone 3: Single Primary Consultation CTA + Tablet/Mobile Trigger */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {/* Desktop primary consultation CTA */}
              <div
                style={{ '--wpc-nav-index': primaryNavItems.length + 1 } as CSSProperties}
                className="wpc-header-nav-item hidden lg:block"
              >
                <Button
                  href="/book-appointment/"
                  aria-current={isBookActive ? 'page' : undefined}
                  onMouseEnter={() => prefetchRoute('/book-appointment/')}
                  onFocus={() => prefetchRoute('/book-appointment/')}
                  onPointerDown={() => prefetchRoute('/book-appointment/')}
                  onClick={(e: ReactMouseEvent<HTMLAnchorElement>) => {
                    e.preventDefault();
                    handleBookingAction();
                  }}
                  variant="primary"
                  size="sm"
                  className={`group/cta px-3.5 xl:px-4 whitespace-nowrap ${
                    isBookActive ? 'ring-2 ring-[#003b4f]/30' : ''
                  }`}
                >
                  <CalendarCheck
                    className="wpc-cta-icon h-4 w-4 shrink-0"
                    strokeWidth={1.9}
                    aria-hidden="true"
                  />
                  <span>Book a Consultation</span>
                </Button>
              </div>

              {/* Compact consultation CTA visible on tablet (640px–1023px) without crowding <640px */}
              <a
                href="/book-appointment/"
                aria-current={isBookActive ? 'page' : undefined}
                onPointerDown={() => prefetchRoute('/book-appointment/')}
                onFocus={() => prefetchRoute('/book-appointment/')}
                onClick={(e) => {
                  e.preventDefault();
                  handleBookingAction();
                }}
                className={`group/cta hidden sm:inline-flex lg:hidden items-center justify-center gap-1.5 min-h-[44px] rounded-full bg-[#00749c] hover:bg-[#00b2d4] active:scale-[0.98] text-white hover:text-[#003b4f] px-4 text-xs font-semibold whitespace-nowrap shrink-0 transition-[background-color,color,transform] duration-180 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] focus-visible:ring-offset-2 ${
                  isBookActive ? 'ring-2 ring-[#003b4f]/30' : ''
                }`}
              >
                <CalendarCheck
                  className="wpc-cta-icon h-4 w-4 shrink-0"
                  strokeWidth={1.9}
                  aria-hidden="true"
                />
                <span>Book a Consultation</span>
              </a>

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
                    setOpenMobileGroupId(null);
                    setMobileOpen(true);
                  }
                }}
                className="lg:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[#dde6eb] text-[#003b4f] hover:border-[#00749c] hover:text-[#00749c] transition-[border-color,color,transform] duration-150 active:scale-95 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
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

          {/* Compact 4-Category Desktop Mega-Menu (anchored to full header rail, never clipping off-screen) */}
          <div
            ref={megaMenuRef}
            id="desktop-services-menu"
            role="region"
            aria-label="Services menu"
            aria-hidden={!servicesOpen}
            inert={!servicesOpen}
            data-open={servicesOpen ? 'true' : 'false'}
            onMouseEnter={clearHoverCloseTimer}
            onMouseLeave={scheduleHoverClose}
            onBlur={(e) => {
              if (!isInsideServicesControls(e.relatedTarget)) {
                closeDesktopMenu();
              }
            }}
            onKeyDown={(e) => {
              if (e.key !== 'Tab' || !megaMenuRef.current) return;
              const links = Array.from(
                megaMenuRef.current.querySelectorAll<HTMLElement>('a[href]')
              );
              if (links.length === 0) return;
              const first = links[0];
              const last = links[links.length - 1];
              if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                desktopToggleRef.current?.focus();
              } else if (!e.shiftKey && document.activeElement === last) {
                closeDesktopMenu();
                if (nextNavLinkRef.current) {
                  e.preventDefault();
                  nextNavLinkRef.current.focus();
                }
              }
            }}
            className="wpc-dropdown-panel hidden lg:block absolute inset-x-0 top-full pt-2.5 z-50 mx-auto w-full max-w-[76rem]"
          >
            <div className="rounded-2xl bg-white text-[#2e2e2e] border border-[#dde6eb] shadow-[0_24px_56px_-18px_rgba(0,59,79,0.24)] p-5 xl:p-6 max-h-[calc(100dvh-6rem)] overflow-y-auto overscroll-contain">
              <div className="grid grid-cols-[1.08fr_1.18fr_1.02fr_0.82fr] items-stretch lg:divide-x lg:divide-[#eef3f6]">
                {NAV_SERVICE_GROUPS.map((group: NavServiceGroup, gIdx) => {
                  const CategoryIcon = getNavIcon(group.icon);
                  const categoryHasActive = isGroupActive(group);
                  return (
                    <div
                      key={group.id}
                      data-active={categoryHasActive ? 'true' : 'false'}
                      className="group/cat min-w-0 px-3 xl:px-4 first:pl-0 last:pr-0 flex flex-col"
                    >
                      <div
                        className={`wpc-cat-heading-rule pb-3 mb-2.5 border-b border-[#e9eff2] flex items-center gap-2 xl:gap-2.5 ${
                          categoryHasActive ? 'bg-[#f4f9fb]/80 rounded-lg px-2 py-2 -mx-2' : ''
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          data-active={categoryHasActive ? 'true' : 'false'}
                          className="wpc-cat-icon-tile h-8 w-8 rounded-lg bg-[#e8f4f8] border border-[#00749c]/15 text-[#00749c] inline-flex items-center justify-center shrink-0"
                        >
                          <CategoryIcon className="h-4 w-4" strokeWidth={1.85} />
                        </span>
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-semibold tracking-tight leading-tight ${
                              categoryHasActive ? 'text-[#00749c]' : 'text-[#003b4f]'
                            }`}
                          >
                            {group.title}
                          </p>
                          <p className="text-[11px] text-[#57626c] mt-0.5 leading-snug">
                            {group.tagline}
                          </p>
                        </div>
                      </div>
                      <ul className="space-y-0.5">
                        {group.items.map((svc, idx) => {
                          const ServiceIcon = getNavIcon(svc.icon);
                          const hasHash = svc.href.includes('#');
                          const activeSvc =
                            !hasHash && isSameRoute(currentPath, svc.routePath);
                          const targetRoute =
                            svc.routePath ||
                            (svc.serviceSlug ? `/services/${svc.serviceSlug}/` : '');
                          return (
                            <li
                              key={svc.href}
                              style={{ '--wpc-mega-index': gIdx * 3 + idx } as CSSProperties}
                              className="wpc-mega-item"
                            >
                              <a
                                href={svc.href}
                                tabIndex={servicesOpen ? 0 : -1}
                                aria-current={activeSvc ? 'page' : undefined}
                                onMouseEnter={() =>
                                  targetRoute && prefetchRoute(targetRoute)
                                }
                                onFocus={() => targetRoute && prefetchRoute(targetRoute)}
                                onPointerDown={() =>
                                  targetRoute && prefetchRoute(targetRoute)
                                }
                                onClick={(e) => {
                                  e.preventDefault();
                                  handleDropdownItemClick(svc);
                                }}
                                className={`group/svc flex items-center justify-between gap-1.5 xl:gap-2 rounded-lg px-2 py-1.5 text-[12.5px] xl:text-[13px] leading-snug transition-[background-color,color,transform] duration-180 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                                  activeSvc
                                    ? 'bg-[#f2f7f9] ring-1 ring-[#00749c]/15 font-semibold text-[#00749c]'
                                    : 'font-medium text-[#2e2e2e] hover:bg-[#f2f7f9] hover:text-[#00749c]'
                                }`}
                              >
                                <span className="flex items-center gap-2 xl:gap-2.5 min-w-0">
                                  <span
                                    aria-hidden="true"
                                    className={`wpc-svc-icon-tile h-6 w-6 xl:h-7 xl:w-7 rounded-lg inline-flex items-center justify-center shrink-0 ${
                                      activeSvc
                                        ? 'bg-[#dff0f6] text-[#00749c]'
                                        : 'bg-[#f7f9fa] text-[#57626c]'
                                    }`}
                                  >
                                    <ServiceIcon className="h-3.5 w-3.5" strokeWidth={1.8} />
                                  </span>
                                  <span className="min-w-0">{svc.label}</span>
                                </span>
                                <ArrowRight
                                  className="hidden xl:block h-3.5 w-3.5 text-[#00749c] opacity-0 -translate-x-1 transition-[opacity,transform] duration-180 group-hover/svc:opacity-100 group-hover/svc:translate-x-0 group-focus-visible/svc:opacity-100 group-focus-visible/svc:translate-x-0 shrink-0"
                                  aria-hidden="true"
                                />
                              </a>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 pt-4 border-t border-[#e9eff2] flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3 sm:gap-5">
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
                    className="group/all inline-flex items-center gap-2 min-h-[36px] rounded-lg px-2 py-1 text-sm font-semibold text-[#00749c] hover:bg-[#f2f7f9] hover:text-[#003b4f] transition-[color,background-color] duration-180 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                  >
                    <Layers className="h-4 w-4 shrink-0" strokeWidth={1.85} aria-hidden="true" />
                    <span>View All Services</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-180 group-hover/all:translate-x-0.5 group-focus-visible/all:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </a>

                  <a
                    href="/technology-solutions/"
                    tabIndex={servicesOpen ? 0 : -1}
                    aria-current={
                      isSameRoute(currentPath, '/technology-solutions/') ? 'page' : undefined
                    }
                    onMouseEnter={() => prefetchRoute('/technology-solutions/')}
                    onFocus={() => prefetchRoute('/technology-solutions/')}
                    onPointerDown={() => prefetchRoute('/technology-solutions/')}
                    onClick={(e) => {
                      e.preventDefault();
                      handleRouteClick('/technology-solutions/');
                    }}
                    className="group/tech inline-flex items-center gap-1.5 min-h-[36px] rounded-lg px-2 py-1 text-xs font-semibold text-[#003b4f] hover:bg-[#f2f7f9] hover:text-[#00749c] transition-[color,background-color] duration-180 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                  >
                    <Code2
                      className="h-3.5 w-3.5 text-[#00749c] shrink-0"
                      strokeWidth={1.85}
                      aria-hidden="true"
                    />
                    <span>Technology Solutions</span>
                  </a>

                  <a
                    href="/portfolio/"
                    tabIndex={servicesOpen ? 0 : -1}
                    aria-current={
                      isSameRoute(currentPath, '/portfolio/') ? 'page' : undefined
                    }
                    onMouseEnter={() => prefetchRoute('/portfolio/')}
                    onFocus={() => prefetchRoute('/portfolio/')}
                    onPointerDown={() => prefetchRoute('/portfolio/')}
                    onClick={(e) => {
                      e.preventDefault();
                      handleRouteClick('/portfolio/');
                    }}
                    className="group/pf inline-flex items-center gap-1.5 min-h-[36px] rounded-lg px-2 py-1 text-xs font-semibold text-[#003b4f] hover:bg-[#f2f7f9] hover:text-[#00749c] transition-[color,background-color] duration-180 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                  >
                    <FolderKanban
                      className="h-3.5 w-3.5 text-[#00749c] shrink-0"
                      strokeWidth={1.85}
                      aria-hidden="true"
                    />
                    <span>Portfolio</span>
                  </a>
                </div>

                <a
                  href="/white-label-wordpress-support-uk/"
                  tabIndex={servicesOpen ? 0 : -1}
                  onMouseEnter={() => prefetchRoute('/white-label-wordpress-support-uk/')}
                  onFocus={() => prefetchRoute('/white-label-wordpress-support-uk/')}
                  onClick={(e) => {
                    e.preventDefault();
                    handleRouteClick('/white-label-wordpress-support-uk/');
                  }}
                  className="group/wl inline-flex items-center gap-1.5 min-h-[36px] rounded-lg px-2 py-1 text-xs font-medium text-[#57626c] hover:bg-[#f7f9fa] hover:text-[#00749c] transition-[color,background-color] duration-180 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                >
                  <Handshake
                    className="h-3.5 w-3.5 text-[#57626c] transition-colors duration-180 group-hover/wl:text-[#00749c] shrink-0"
                    strokeWidth={1.85}
                    aria-hidden="true"
                  />
                  <span>White-Label Support for UK Agencies</span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 shrink-0 transition-transform duration-180 group-hover/wl:translate-x-0.5 group-hover/wl:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </a>
              </div>
            </div>
          </div>

          {/* Mobile & Tablet Navigation Drawer (< 1024px) */}
          <div
            id="mobile-navigation-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Navigation"
            hidden={!mobileOpen}
            inert={!mobileOpen}
            className="wpc-drawer-panel lg:hidden absolute inset-x-0 top-full mt-2 z-50 rounded-2xl bg-white border border-[#dde6eb] shadow-[0_24px_54px_-18px_rgba(0,59,79,0.28)] px-4 sm:px-5 py-4 max-h-[calc(100dvh-5.75rem)] overflow-y-auto overscroll-contain space-y-3"
          >
            <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-[#e9eff2]">
              <p className="text-xs font-semibold text-[#57626c]">Menu</p>
              <button
                ref={mobileCloseRef}
                type="button"
                aria-label="Close navigation menu"
                onClick={() => closeMobileDrawer({ restoreFocus: true })}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[#dde6eb] text-[#003b4f] hover:border-[#00749c] hover:text-[#00749c] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Mobile Navigation Links" className="space-y-1">
              <a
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
                className={`group/mob wpc-drawer-item flex min-h-[44px] items-center gap-2.5 rounded-xl border px-3 py-2 text-sm font-semibold transition-[background-color,border-color,color,transform] duration-180 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                  isHomeActive
                    ? 'bg-[#f2f7f9] text-[#00749c] border-[#00749c]/25'
                    : 'bg-transparent text-[#003b4f] border-transparent hover:bg-[#f7f9fa] hover:text-[#00749c] active:bg-[#e8f4f8]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-8 w-8 rounded-lg inline-flex items-center justify-center shrink-0 transition-colors duration-180 ${
                    isHomeActive
                      ? 'bg-[#dff0f6] text-[#00749c]'
                      : 'bg-[#f7f9fa] text-[#57626c] group-hover/mob:bg-[#e8f4f8] group-hover/mob:text-[#00749c]'
                  }`}
                >
                  <HomeNavIcon className="h-4 w-4" strokeWidth={1.8} />
                </span>
                <span>{homeNavItem.label}</span>
              </a>

              {/* 4 Independent Service Category Accordions (Collapsed by Default) */}
              <div
                id="mobile-services-submenu"
                style={{ '--wpc-stagger-index': 1 } as CSSProperties}
                className="wpc-drawer-item pt-2 mt-1 border-t border-[#e9eff2] space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 px-3 py-0.5">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#57626c]">
                    <Layers className="h-3.5 w-3.5 text-[#00749c]" strokeWidth={1.85} aria-hidden="true" />
                    <span>Services</span>
                  </span>
                  <a
                    href="/services/"
                    aria-current={isSameRoute(currentPath, '/services/') ? 'page' : undefined}
                    onPointerDown={() => prefetchRoute('/services/')}
                    onFocus={() => prefetchRoute('/services/')}
                    onClick={(e) => {
                      e.preventDefault();
                      handleRouteClick('/services/', '#services-overview');
                    }}
                    className="group/all inline-flex items-center gap-1 min-h-[44px] text-xs font-semibold text-[#00749c] hover:text-[#003b4f] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md px-1"
                  >
                    <span>View All Services</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 shrink-0 transition-transform duration-180 group-hover/all:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </a>
                </div>

                {NAV_SERVICE_GROUPS.map((group) => {
                  const isOpen = openMobileGroupId === group.id;
                  const panelId = `mobile-cat-${group.id}`;
                  const CategoryIcon = getNavIcon(group.icon);
                  const categoryHasActive = isGroupActive(group);
                  return (
                    <div
                      key={group.id}
                      data-active={categoryHasActive ? 'true' : 'false'}
                      className={`group/cat rounded-xl border overflow-hidden transition-[border-color,background-color] duration-180 ${
                        categoryHasActive
                          ? 'border-[#00749c]/30 bg-[#f4f9fb]'
                          : isOpen
                            ? 'border-[#b9ccd6] bg-[#fafcfd]'
                            : 'border-[#e9eff2] bg-[#fafcfd]'
                      }`}
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        data-active={categoryHasActive ? 'true' : 'false'}
                        onClick={() => {
                          prefetchServiceShell('hub');
                          setOpenMobileGroupId((prev) =>
                            prev === group.id ? null : group.id
                          );
                        }}
                        className={`flex w-full min-h-[48px] items-center justify-between gap-3 px-3 py-2 text-left text-sm font-semibold transition-[color,background-color] duration-180 active:bg-[#e8f4f8] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00749c] ${
                          categoryHasActive
                            ? 'text-[#00749c]'
                            : 'text-[#003b4f] hover:text-[#00749c]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span
                            aria-hidden="true"
                            data-active={categoryHasActive || isOpen ? 'true' : 'false'}
                            className="wpc-cat-icon-tile h-8 w-8 rounded-lg bg-[#e8f4f8] border border-[#00749c]/15 text-[#00749c] inline-flex items-center justify-center shrink-0"
                          >
                            <CategoryIcon className="h-4 w-4" strokeWidth={1.85} />
                          </span>
                          <span className="min-w-0 truncate">{group.title}</span>
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 transition-transform duration-200 ease-out ${
                            isOpen || categoryHasActive
                              ? isOpen
                                ? 'rotate-180 text-[#00749c]'
                                : 'text-[#00749c]'
                              : 'text-[#57626c]'
                          }`}
                          aria-hidden="true"
                        />
                      </button>

                      <div
                        id={panelId}
                        data-open={isOpen ? 'true' : 'false'}
                        aria-hidden={!isOpen}
                        inert={!isOpen}
                        className="wpc-cat-accordion"
                      >
                        <div className="wpc-cat-accordion-inner">
                          <ul className="px-2 pb-2 pt-1 space-y-0.5 border-t border-[#e9eff2] bg-white">
                            {group.items.map((svc) => {
                              const ServiceIcon = getNavIcon(svc.icon);
                              const hasHash = svc.href.includes('#');
                              const activeSvc = !hasHash && isSameRoute(currentPath, svc.routePath);
                              const targetRoute =
                                svc.routePath ||
                                (svc.serviceSlug ? `/services/${svc.serviceSlug}/` : '');
                              return (
                                <li key={svc.href}>
                                  <a
                                    href={svc.href}
                                    tabIndex={isOpen ? 0 : -1}
                                    aria-current={activeSvc ? 'page' : undefined}
                                    data-active={activeSvc ? 'true' : 'false'}
                                    onPointerDown={() => targetRoute && prefetchRoute(targetRoute)}
                                    onFocus={() => targetRoute && prefetchRoute(targetRoute)}
                                    onClick={(e) => {
                                      e.preventDefault();
                                      handleDropdownItemClick(svc);
                                    }}
                                    className={`group/svc flex min-h-[44px] items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm transition-[background-color,color,transform] duration-180 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                                      activeSvc
                                        ? 'bg-[#f2f7f9] ring-1 ring-[#00749c]/15 text-[#00749c] font-semibold'
                                        : 'text-[#2e2e2e] font-medium hover:bg-[#f7f9fa] hover:text-[#00749c] active:bg-[#e8f4f8]'
                                    }`}
                                  >
                                    <span className="flex items-center gap-2.5 min-w-0">
                                      <span
                                        aria-hidden="true"
                                        className={`wpc-svc-icon-tile h-7 w-7 rounded-lg inline-flex items-center justify-center shrink-0 ${
                                          activeSvc
                                            ? 'bg-[#dff0f6] text-[#00749c]'
                                            : 'bg-[#f7f9fa] text-[#57626c]'
                                        }`}
                                      >
                                        <ServiceIcon className="h-3.5 w-3.5" strokeWidth={1.8} />
                                      </span>
                                      <span className="min-w-0 leading-snug">{svc.label}</span>
                                    </span>
                                    <ArrowRight
                                      className={`h-3.5 w-3.5 shrink-0 transition-transform duration-180 group-hover/svc:translate-x-0.5 ${
                                        activeSvc ? 'text-[#00749c]' : 'text-[#57626c]'
                                      }`}
                                      aria-hidden="true"
                                    />
                                  </a>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      </div>
                    </div>
                  );
                })}

                <a
                  href="/technology-solutions/"
                  aria-current={isSameRoute(currentPath, '/technology-solutions/') ? 'page' : undefined}
                  onPointerDown={() => prefetchRoute('/technology-solutions/')}
                  onFocus={() => prefetchRoute('/technology-solutions/')}
                  onClick={(e) => {
                    e.preventDefault();
                    handleRouteClick('/technology-solutions/');
                  }}
                  className={`flex min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                    isSameRoute(currentPath, '/technology-solutions/')
                      ? 'border-[#00749c]/25 bg-[#f2f7f9] text-[#00749c]'
                      : 'border-[#e9eff2] bg-[#fafcfd] text-[#003b4f] hover:border-[#00749c]/40 hover:text-[#00749c]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Code2 className="h-3.5 w-3.5 text-[#00749c] shrink-0" strokeWidth={1.85} aria-hidden="true" />
                    <span>Technology Solutions</span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </a>

                <a
                  href="/portfolio/"
                  aria-current={isSameRoute(currentPath, '/portfolio/') ? 'page' : undefined}
                  onPointerDown={() => prefetchRoute('/portfolio/')}
                  onFocus={() => prefetchRoute('/portfolio/')}
                  onClick={(e) => {
                    e.preventDefault();
                    handleRouteClick('/portfolio/');
                  }}
                  className={`flex min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                    isSameRoute(currentPath, '/portfolio/')
                      ? 'border-[#00749c]/25 bg-[#f2f7f9] text-[#00749c]'
                      : 'border-[#e9eff2] bg-[#fafcfd] text-[#003b4f] hover:border-[#00749c]/40 hover:text-[#00749c]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <FolderKanban className="h-3.5 w-3.5 text-[#00749c] shrink-0" strokeWidth={1.85} aria-hidden="true" />
                    <span>Portfolio</span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </a>
              </div>

              {/* Secondary Top-Level Routes */}
              <div className="pt-2 mt-1 border-t border-[#e9eff2] space-y-1">
                {secondaryMobileNavItems.map((item, idx) => {
                  const ItemIcon = getNavIcon(item.icon);
                  const activeRoute = Boolean(
                    item.routePath &&
                      (item.routePath === '/blog/'
                        ? isBlogActive
                        : item.routePath === '/about/'
                          ? isAboutActive
                          : item.routePath === '/contact/'
                            ? isContactActive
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
                      className={`group/mob wpc-drawer-item flex min-h-[44px] items-center gap-2.5 rounded-xl border px-3 py-2 text-sm font-semibold transition-[background-color,border-color,color,transform] duration-180 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                        activeRoute
                          ? 'bg-[#f2f7f9] text-[#00749c] border-[#00749c]/25'
                          : 'bg-transparent text-[#003b4f] border-transparent hover:bg-[#f7f9fa] hover:text-[#00749c] active:bg-[#e8f4f8]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-8 w-8 rounded-lg inline-flex items-center justify-center shrink-0 transition-colors duration-180 ${
                          activeRoute
                            ? 'bg-[#dff0f6] text-[#00749c]'
                            : 'bg-[#f7f9fa] text-[#57626c] group-hover/mob:bg-[#e8f4f8] group-hover/mob:text-[#00749c]'
                        }`}
                      >
                        <ItemIcon className="h-4 w-4" strokeWidth={1.8} />
                      </span>
                      <span>{item.label}</span>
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
                href="/book-appointment/"
                aria-current={isBookActive ? 'page' : undefined}
                onPointerDown={() => prefetchRoute('/book-appointment/')}
                onFocus={() => prefetchRoute('/book-appointment/')}
                onClick={(e: ReactMouseEvent<HTMLAnchorElement>) => {
                  e.preventDefault();
                  handleBookingAction();
                }}
                variant="primary"
                size="md"
                className={`group/cta w-full ${isBookActive ? 'ring-2 ring-[#003b4f]/30' : ''}`}
              >
                <CalendarCheck
                  className="wpc-cta-icon h-4 w-4 shrink-0"
                  strokeWidth={1.9}
                  aria-hidden="true"
                />
                <span>Book a Consultation</span>
              </Button>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
