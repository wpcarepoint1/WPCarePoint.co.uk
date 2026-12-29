import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { RouteErrorBoundary } from './components/ui/RouteErrorBoundary.tsx';
import './index.css';
import { resolveRouteBundle } from './routeLoader.ts';

function renderBootstrapFallback(rootEl: HTMLElement) {
  rootEl.textContent = '';

  const section = document.createElement('section');
  section.setAttribute(
    'style',
    'min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:#f7f9fa;color:#2e2e2e;font-family:system-ui,-apple-system,sans-serif;'
  );

  const card = document.createElement('div');
  card.setAttribute(
    'style',
    'max-width:560px;width:100%;background:#ffffff;border:1px solid #dde6eb;border-radius:20px;padding:32px;'
  );

  const brandRow = document.createElement('div');
  brandRow.setAttribute(
    'style',
    'display:flex;align-items:center;gap:10px;margin:0 0 18px 0;'
  );

  const logoImg = document.createElement('img');
  logoImg.src = '/assets/brand/wpcarepoint-logo-96.png';
  logoImg.srcset = '/assets/brand/wpcarepoint-logo-96.png 1x, /assets/brand/wpcarepoint-logo-192.png 2x';
  logoImg.alt = '';
  logoImg.width = 36;
  logoImg.height = 36;
  logoImg.setAttribute('style', 'width:36px;height:36px;object-fit:contain;display:block;');

  const brandName = document.createElement('span');
  brandName.textContent = 'WPCarePoint';
  brandName.setAttribute(
    'style',
    'font-size:16px;font-weight:700;letter-spacing:-0.01em;color:#003b4f;'
  );

  brandRow.append(logoImg, brandName);

  const heading = document.createElement('h1');
  heading.textContent = 'Unable to load the requested view right now.';
  heading.setAttribute(
    'style',
    'margin:0 0 12px 0;font-size:24px;line-height:1.25;color:#003b4f;'
  );

  const message = document.createElement('p');
  message.textContent =
    'A temporary network interruption prevented page scripts from loading. Reload to retry or email wpcarepoint@gmail.com for direct assistance.';
  message.setAttribute(
    'style',
    'margin:0 0 20px 0;font-size:15px;line-height:1.6;color:#2e2e2e;'
  );

  const actions = document.createElement('div');
  actions.setAttribute('style', 'display:flex;flex-wrap:wrap;gap:12px;align-items:center;');

  const retryBtn = document.createElement('button');
  retryBtn.type = 'button';
  retryBtn.textContent = 'Reload Page';
  retryBtn.setAttribute(
    'style',
    'min-height:44px;padding:10px 20px;border-radius:999px;border:none;background:#00749c;color:#ffffff;font-weight:600;font-size:14px;cursor:pointer;'
  );
  retryBtn.addEventListener('click', () => window.location.reload());

  const homeLink = document.createElement('a');
  homeLink.href = '/';
  homeLink.textContent = 'Return to Homepage';
  homeLink.setAttribute(
    'style',
    'min-height:44px;display:inline-flex;align-items:center;padding:10px 18px;border-radius:999px;border:1px solid #b9ccd6;background:#ffffff;color:#003b4f;font-weight:600;font-size:14px;text-decoration:none;'
  );

  const emailLink = document.createElement('a');
  emailLink.href = 'mailto:wpcarepoint@gmail.com';
  emailLink.textContent = 'wpcarepoint@gmail.com';
  emailLink.setAttribute(
    'style',
    'color:#00749c;font-weight:600;font-size:14px;text-decoration:underline;'
  );

  actions.append(retryBtn, homeLink, emailLink);
  card.append(brandRow, heading, message, actions);
  section.append(card);
  rootEl.append(section);
}

const CHUNK_RELOAD_KEY = 'wpc_chunk_reload_once';

async function bootstrap() {
  const rootEl = document.getElementById('root');
  if (!rootEl) {
    return;
  }

  const handleBootstrapPreloadError = (event: Event) => {
    event.preventDefault();
    try {
      if (!window.sessionStorage.getItem(CHUNK_RELOAD_KEY)) {
        window.sessionStorage.setItem(CHUNK_RELOAD_KEY, '1');
        window.location.reload();
        return;
      }
    } catch {
      // Ignore storage access errors in restricted browsing modes
    }
    renderBootstrapFallback(rootEl);
  };

  window.addEventListener('vite:preloadError', handleBootstrapPreloadError);

  try {
    const initialRoute = await resolveRouteBundle(window.location.pathname);
    window.removeEventListener('vite:preloadError', handleBootstrapPreloadError);
    try {
      window.sessionStorage.removeItem(CHUNK_RELOAD_KEY);
    } catch {
      // Ignore storage access errors
    }
    createRoot(rootEl).render(
      <RouteErrorBoundary>
        <App initialRoute={initialRoute} />
      </RouteErrorBoundary>
    );
  } catch {
    window.removeEventListener('vite:preloadError', handleBootstrapPreloadError);
    renderBootstrapFallback(rootEl);
  }
}

void bootstrap();
