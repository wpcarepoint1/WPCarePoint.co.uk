import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Database,
  KeyRound,
  RefreshCw,
  Server,
  ShieldAlert,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import type {
  AdvisorClientHealthState,
  AdvisorHealthStatusCode,
} from '../../types/advisorPlatform';

interface StatusMeta {
  label: string;
  badgeClass: string;
  icon: typeof CheckCircle2;
}

export function getAdvisorHealthBadgeMeta(status: AdvisorHealthStatusCode): StatusMeta {
  switch (status) {
    case 'connected':
      return {
        label: 'Connected',
        badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
        icon: CheckCircle2,
      };
    case 'connecting':
      return {
        label: 'Connecting',
        badgeClass: 'border-sky-200 bg-sky-50 text-[#003b4f]',
        icon: RefreshCw,
      };
    case 'auth_required':
      return {
        label: 'Authentication Required',
        badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
        icon: KeyRound,
      };
    case 'provider_config_required':
      return {
        label: 'Provider Configuration Required',
        badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
        icon: AlertTriangle,
      };
    case 'provider_error':
      return {
        label: 'Provider Error',
        badgeClass: 'border-rose-200 bg-rose-50 text-rose-800',
        icon: AlertTriangle,
      };
    case 'timeout':
      return {
        label: 'Request Timeout',
        badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
        icon: Clock,
      };
    case 'unavailable':
    default:
      return {
        label: 'Unavailable',
        badgeClass: 'border-rose-200 bg-rose-50 text-rose-800',
        icon: WifiOff,
      };
  }
}

function formatTime(iso: string | null | undefined): string {
  if (!iso) return 'Not recorded';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

interface AdminAdvisorHealthPanelProps {
  health: AdvisorClientHealthState;
  checking: boolean;
  retrying: boolean;
  onRefreshHealth: () => void;
  onRetryConnection: () => void;
  onSignInAgain?: () => void;
  variant?: 'inline' | 'recovery';
}

export function AdminAdvisorHealthPanel({
  health,
  checking,
  retrying,
  onRefreshHealth,
  onRetryConnection,
  onSignInAgain,
  variant = 'inline',
}: AdminAdvisorHealthPanelProps) {
  const backendMeta = getAdvisorHealthBadgeMeta(health.backendStatus);
  const authMeta = getAdvisorHealthBadgeMeta(health.authStatus);
  const providerMeta = getAdvisorHealthBadgeMeta(health.providerStatus);
  const storageStatus: AdvisorHealthStatusCode =
    health.storageStatus === 'connected'
      ? 'connected'
      : health.storageStatus === 'unavailable'
        ? 'unavailable'
        : health.backendStatus === 'connecting'
          ? 'connecting'
          : 'unavailable';
  const storageMeta = getAdvisorHealthBadgeMeta(storageStatus);

  const BackendIcon = backendMeta.icon;
  const AuthIcon = authMeta.icon;
  const ProviderIcon = providerMeta.icon;
  const StorageIcon = storageMeta.icon;

  const isAuthIssue = health.errorCode === 'auth_expired' || health.authStatus === 'auth_required';
  const isStaticHost = health.isStaticBrowserMode || health.errorCode === 'static_host_no_backend';

  if (variant === 'recovery') {
    const headline = isStaticHost
      ? 'Static Browser Mode — Express Backend Not Present'
      : isAuthIssue
        ? 'Admin Authentication Expired'
        : health.errorCode === 'timeout'
          ? 'AI Advisor Request Timed Out'
          : health.errorCode === 'invalid_response'
            ? 'Invalid Backend Response Received'
            : health.errorCode === 'permission_denied'
              ? 'Permission Denied'
              : 'AI Advisor Backend Unavailable';

    return (
      <div className="rounded-2xl border border-[#dde6eb] bg-white p-6 space-y-5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="h-5 w-5 text-[#8a5300] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-2 min-w-0">
            <h2 className="text-base font-semibold text-[#003b4f]">{headline}</h2>
            <p className="text-sm text-[#57626c] leading-relaxed max-w-2xl">
              {health.issueMessage ||
                'The AI Advisor could not communicate with the Node.js/Express backend.'}
            </p>
            {health.recommendedAction && (
              <p className="text-xs text-[#003b4f] bg-[#f7f9fa] border border-[#dde6eb] rounded-xl px-3.5 py-2.5 max-w-2xl leading-relaxed">
                <span className="font-semibold">Recommended action:</span>{' '}
                {health.recommendedAction}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border border-[#dde6eb] bg-[#f7f9fa] p-3 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#57626c]">
              <Server className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Express Backend</span>
            </div>
            <span className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${backendMeta.badgeClass}`}>
              <BackendIcon className={`h-3 w-3 ${health.backendStatus === 'connecting' ? 'animate-spin' : ''}`} aria-hidden="true" />
              {backendMeta.label}
            </span>
          </div>

          <div className="rounded-xl border border-[#dde6eb] bg-[#f7f9fa] p-3 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#57626c]">
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Admin Auth</span>
            </div>
            <span className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${authMeta.badgeClass}`}>
              <AuthIcon className="h-3 w-3" aria-hidden="true" />
              {isStaticHost ? 'Static Browser Mode' : authMeta.label}
            </span>
          </div>

          <div className="rounded-xl border border-[#dde6eb] bg-[#f7f9fa] p-3 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#57626c]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>AI Provider</span>
            </div>
            <span className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${providerMeta.badgeClass}`}>
              <ProviderIcon className="h-3 w-3" aria-hidden="true" />
              {providerMeta.label}
            </span>
          </div>

          <div className="rounded-xl border border-[#dde6eb] bg-[#f7f9fa] p-3 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#57626c]">
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Local Storage</span>
            </div>
            <span className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${storageMeta.badgeClass}`}>
              <StorageIcon className="h-3 w-3" aria-hidden="true" />
              {storageMeta.label}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          {isAuthIssue && onSignInAgain ? (
            <button
              type="button"
              onClick={onSignInAgain}
              className="inline-flex items-center gap-1.5 h-9 rounded-xl bg-[#003b4f] hover:bg-[#00749c] text-white px-4 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign In Again</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onRetryConnection}
              disabled={retrying || checking}
              className="inline-flex items-center gap-1.5 h-9 rounded-xl bg-[#003b4f] hover:bg-[#00749c] text-white px-4 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${retrying ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{retrying ? 'Retrying…' : 'Retry Connection'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onRefreshHealth}
            disabled={checking || retrying}
            className="inline-flex items-center gap-1.5 h-9 rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] text-[#003b4f] px-4 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-60"
          >
            <Activity
              className={`h-3.5 w-3.5 ${checking ? 'animate-pulse' : ''}`}
              aria-hidden="true"
            />
            <span>{checking ? 'Checking…' : 'Refresh Health'}</span>
          </button>

          {health.retryAttempt > 0 && (
            <span className="text-[11px] font-mono text-[#57626c]">
              Retry attempt {health.retryAttempt}/2
            </span>
          )}
        </div>

        {isStaticHost && (
          <div className="rounded-xl border border-[#e7cfa0] bg-[#fff9eb] p-4 space-y-2.5 text-xs text-[#694200]">
            <div className="font-semibold text-[#5a3700]">
              Why AI Advisor is unavailable on this static host (Stage 3 Production Dependency)
            </div>
            <p className="leading-relaxed">
              This browser session is served from a static host (such as GitHub Pages) where no{' '}
              <span className="font-mono">/api/admin/*</span> Node.js/Express backend is running.
              The UI never fakes AI responses, live provider connections, or reports without a real server.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
              <div className="rounded-lg border border-[#e7cfa0] bg-white/80 p-3 space-y-1">
                <div className="font-semibold text-[#003b4f]">Works in static browser mode</div>
                <ul className="list-disc pl-4 space-y-0.5 text-[#57626c]">
                  <li>Viewing public site content &amp; navigation</li>
                  <li>Local browser-only content previews inside /69admin</li>
                  <li>Checking live backend connectivity status</li>
                </ul>
              </div>
              <div className="rounded-lg border border-[#e7cfa0] bg-white/80 p-3 space-y-1">
                <div className="font-semibold text-[#003b4f]">Requires the Node.js/Express backend</div>
                <ul className="list-disc pl-4 space-y-0.5 text-[#57626c]">
                  <li>Password-verified admin sessions &amp; server-enforced toggles</li>
                  <li>All 19 AI Advisor features, AI Workspace &amp; Gemini calls</li>
                  <li>AI Reports, CSV/Markdown exports &amp; Execution History</li>
                </ul>
              </div>
            </div>
            <p className="text-[11px] leading-relaxed">
              <span className="font-semibold">Stage 3 deployment requirement:</span>{' '}
              When Stage 3 is authorised, deploy the Express runtime (<span className="font-mono">server.ts</span>)
              with persistent storage and server-side environment secrets (<span className="font-mono">GEMINI_API_KEY</span>,
              optional GSC variables) behind HTTPS routing for <span className="font-mono">/api/*</span>.
              No DNS, email, or hosting changes are performed from this screen.
            </p>
          </div>
        )}

        {(health.diagnosticDetail || health.lastFailureIso || health.latencyMs !== null) && (
          <div className="rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-3.5 py-2.5 text-[11px] font-mono text-[#57626c] space-y-1">
            {health.errorCode && (
              <div>Code: {health.errorCode}</div>
            )}
            {health.diagnosticDetail && (
              <div className="break-words">Diagnostic: {health.diagnosticDetail}</div>
            )}
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <span>Last check: {formatTime(health.lastCheckedIso)}</span>
              <span>Last success: {formatTime(health.lastSuccessIso)}</span>
              <span>Last failure: {formatTime(health.lastFailureIso)}</span>
              {health.latencyMs !== null && <span>Response time: {health.latencyMs}ms</span>}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Compact inline status bar when backend is connected (or degraded on provider)
  return (
    <section
      aria-label="AI Advisor backend and provider health"
      className="rounded-2xl border border-[#dde6eb] bg-white px-4 py-3.5 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-[#003b4f] inline-flex items-center gap-1.5 mr-1">
            <Activity className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
            Service Health
          </span>

          <span className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${backendMeta.badgeClass}`}>
            <BackendIcon className={`h-3 w-3 ${health.backendStatus === 'connecting' ? 'animate-spin' : ''}`} aria-hidden="true" />
            Backend: {backendMeta.label}
          </span>

          <span className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${authMeta.badgeClass}`}>
            <AuthIcon className="h-3 w-3" aria-hidden="true" />
            Auth: {authMeta.label}
          </span>

          <span className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${providerMeta.badgeClass}`}>
            <ProviderIcon className="h-3 w-3" aria-hidden="true" />
            AI Provider: {providerMeta.label}
          </span>

          <span className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${storageMeta.badgeClass}`}>
            <StorageIcon className="h-3 w-3" aria-hidden="true" />
            Storage: {storageMeta.label}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {health.latencyMs !== null && (
            <span className="text-[11px] font-mono text-[#57626c] tabular-nums">
              {health.latencyMs}ms
            </span>
          )}
          <span className="text-[11px] font-mono text-[#57626c]">
            OK: {formatTime(health.lastSuccessIso)}
          </span>
          {health.lastFailureIso && (
            <span className="text-[11px] font-mono text-rose-700">
              Fail: {formatTime(health.lastFailureIso)}
            </span>
          )}
          <button
            type="button"
            onClick={onRefreshHealth}
            disabled={checking || retrying}
            className="inline-flex items-center gap-1 h-7 rounded-lg border border-[#ccd9e0] bg-[#f7f9fa] hover:border-[#00749c] px-2.5 text-[11px] font-semibold text-[#003b4f] transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`h-3 w-3 ${checking ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh Health</span>
          </button>
        </div>
      </div>

      {health.serverHealth?.provider.issue && (
        <p className="text-[11px] text-[#694200] bg-[#fff9eb] border border-[#e7cfa0] rounded-lg px-3 py-1.5 leading-relaxed">
          <span className="font-semibold">AI Provider Notice:</span>{' '}
          {health.serverHealth.provider.issue}{' '}
          {health.serverHealth.provider.recommendedAction || ''}
        </p>
      )}
    </section>
  );
}
