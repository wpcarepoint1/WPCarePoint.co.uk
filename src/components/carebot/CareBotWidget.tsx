import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { useSiteContent } from '../../context/SiteContentContext';
import { CAREBOT_COPY } from './carebot.config';
import { CareBotLauncher } from './CareBotLauncher';
import type { CareBotPublicStatus } from './carebot.types';

const loadChatDrawer = () => import('./CareBotChat');
const CareBotChat = lazy(loadChatDrawer);
const CareBotAdminPanel = lazy(() => import('./CareBotAdminPanel'));

interface CareBotWidgetProps {
  currentPath: string;
  onNavigatePath: (path: string) => void;
}

const DEFAULT_STATUS: CareBotPublicStatus = {
  service: 'CareBot AI',
  online: true,
  aiConfigured: false,
  region: 'uk',
  supportedRegions: ['uk'],
  supportedLanguages: ['en'],
  indexReady: true,
  indexedPageCount: 0,
  indexedChunkCount: 0,
  embeddedChunkCount: 0,
  lastSyncedAt: null,
  scheduledSyncIntervalMs: 900_000,
};

export function CareBotWidget({
  currentPath,
  onNavigatePath,
}: CareBotWidgetProps) {
  const { carebot, brand } = useSiteContent();
  const [open, setOpen] = useState(false);
  const [minimised, setMinimised] = useState(false);
  const [status, setStatus] = useState<CareBotPublicStatus>(DEFAULT_STATUS);
  const [enable3dAvatar, setEnable3dAvatar] = useState(false);
  const [adminHashOpen, setAdminHashOpen] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.location.hash === '#carebot-admin'
  );

  const prefetchedRef = useRef(false);

  const prefetchChat = useCallback(() => {
    if (prefetchedRef.current) return;
    prefetchedRef.current = true;
    void loadChatDrawer();
  }, []);

  // Fetch /api/carebot/status only once the visitor opens CareBot (avoids unnecessary initial request & 404 noise on static hosts)
  const statusFetchedRef = useRef(false);
  useEffect(() => {
    if (!open || statusFetchedRef.current) return;
    statusFetchedRef.current = true;
    let active = true;
    const fetchStatus = async () => {
      try {
        const res = await fetch('/api/carebot/status');
        if (!res.ok) return;
        const data = (await res.json()) as CareBotPublicStatus;
        if (active) setStatus(data);
      } catch {
        // Keep graceful offline/standby defaults
      }
    };
    void fetchStatus();
    return () => {
      active = false;
    };
  }, [open]);

  // Activate mini 3D Three.js avatar lazily on first genuine user interaction
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const enable = () => setEnable3dAvatar(true);
    window.addEventListener('pointermove', enable, { once: true, passive: true });
    window.addEventListener('pointerdown', enable, { once: true, passive: true });
    window.addEventListener('touchstart', enable, { once: true, passive: true });
    window.addEventListener('keydown', enable, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointermove', enable);
      window.removeEventListener('pointerdown', enable);
      window.removeEventListener('touchstart', enable);
      window.removeEventListener('keydown', enable);
    };
  }, []);

  // Watch #carebot-admin URL hash for isolated admin console access
  useEffect(() => {
    const syncHash = () => {
      setAdminHashOpen(window.location.hash === '#carebot-admin');
    };
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  const handleToggleOpen = () => {
    prefetchChat();
    if (open && !minimised) {
      setMinimised(true);
      return;
    }
    setOpen(true);
    setMinimised(false);
  };

  const handleClose = () => {
    setOpen(false);
    setMinimised(false);
    window.requestAnimationFrame(() => {
      document.getElementById('carebot-launcher-btn')?.focus();
    });
  };

  const handleCloseAdmin = () => {
    setAdminHashOpen(false);
    if (window.location.hash === '#carebot-admin') {
      window.history.replaceState(
        {},
        '',
        `${window.location.pathname}${window.location.search}`
      );
    }
  };

  const launcherAriaLabel = carebot.launcherLabel
    ? `${carebot.launcherLabel} — ${CAREBOT_COPY.launcherAria}`
    : CAREBOT_COPY.launcherAria;

  return (
    <>
      {(!open || minimised) && (
        <CareBotLauncher
          open={open}
          minimised={minimised}
          enable3d={enable3dAvatar}
          launcherLabel={carebot.launcherLabel}
          launcherSubLabel={carebot.launcherSubLabel}
          ariaLabel={launcherAriaLabel}
          onToggleOpen={handleToggleOpen}
          onPrefetchChat={prefetchChat}
        />
      )}

      {open && !minimised && (
        <Suspense fallback={null}>
          <CareBotChat
            open={open}
            minimised={minimised}
            status={status}
            currentPath={currentPath}
            welcomeMessage={carebot.welcomeMessage}
            quickPrompts={carebot.quickPrompts}
            contactEmail={brand.email}
            onNavigatePath={onNavigatePath}
            onMinimise={() => setMinimised(true)}
            onClose={handleClose}
          />
        </Suspense>
      )}

      {adminHashOpen && (
        <Suspense fallback={null}>
          <CareBotAdminPanel onClose={handleCloseAdmin} />
        </Suspense>
      )}
    </>
  );
}
