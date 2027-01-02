import type {
  AppointmentDoc,
  AppointmentSlotDoc,
  AppointmentStatus,
  AuditLogDoc,
  BlogArticleDoc,
  BookingScheduleDoc,
  CareBotConfigDoc,
  CarePlanDoc,
  ClientLeadDoc,
  FaqItemDoc,
  PageSeoDoc,
  PortfolioItemDoc,
  ServiceTrackDoc,
  SiteSettingsDoc,
} from './adminTypes';
import {
  STATIC_ADMIN_TOKEN,
  convertStaticAppointment,
  deleteStaticAppointment,
  deleteStaticBlogArticle,
  deleteStaticCarePlan,
  deleteStaticClientLead,
  deleteStaticFaqItem,
  deleteStaticPageSeo,
  deleteStaticPortfolioItem,
  deleteStaticServiceTrack,
  loadStaticAdminWorkspace,
  rescheduleStaticAppointment,
  saveStaticBlogArticle,
  saveStaticBookingSchedule,
  saveStaticCareBotConfig,
  saveStaticCarePlan,
  saveStaticClientLead,
  saveStaticFaqItem,
  saveStaticPageSeo,
  saveStaticPortfolioItem,
  saveStaticServiceTrack,
  saveStaticSiteSettings,
  seedStaticDefaultWorkspace,
  toggleStaticManualSlot,
  updateStaticAppointment,
  verifyStaticAdminPassword,
} from './adminStaticWorkspace';

export type AdminAuthMode = 'env' | 'claimed' | 'setup-required' | 'static';

export { STATIC_ADMIN_TOKEN };

export function isStaticAdminSession(token: string | null | undefined): boolean {
  return token === STATIC_ADMIN_TOKEN;
}

export interface AdminAuthStatusResponse {
  mode: AdminAuthMode;
  configured: boolean;
}

export interface AdminSessionPayload {
  token: string;
  expiresAt: number;
  expiresInMs: number;
  mode: Exclude<AdminAuthMode, 'setup-required'>;
}

export interface AdminWorkspaceSnapshot {
  siteSettings: SiteSettingsDoc | null;
  services: ServiceTrackDoc[];
  carePlans: CarePlanDoc[];
  faqs: FaqItemDoc[];
  portfolio: PortfolioItemDoc[];
  seoPages: PageSeoDoc[];
  blogPosts: BlogArticleDoc[];
  leads: ClientLeadDoc[];
  appointments: AppointmentDoc[];
  blockedSlots: AppointmentSlotDoc[];
  bookingSchedule: BookingScheduleDoc | null;
  carebotConfig: CareBotConfigDoc | null;
  auditLogs: AuditLogDoc[];
}

export type AdminDiagnosticErrorCode =
  | 'static_host_no_backend'
  | 'backend_unreachable'
  | 'invalid_response'
  | 'auth_expired'
  | 'permission_denied'
  | 'provider_config_missing'
  | 'provider_error'
  | 'timeout'
  | 'rate_limited'
  | 'server_error'
  | 'unknown';

export const ADMIN_DEFAULT_TIMEOUT_MS = 20_000;
export const ADMIN_AI_ACTION_TIMEOUT_MS = 75_000;
export const ADMIN_HEALTH_TIMEOUT_MS = 10_000;

export class AdminUnauthorizedError extends Error {
  public readonly code: AdminDiagnosticErrorCode = 'auth_expired';
  public readonly statusCode = 401;
  constructor(message = 'Your admin session expired. Enter your password again.') {
    super(message);
    this.name = 'AdminUnauthorizedError';
  }
}

export class AdminBackendUnavailableError extends Error {
  public readonly code: AdminDiagnosticErrorCode;
  public readonly statusCode: number | null;
  public readonly detail: string | null;
  public readonly recommendedAction: string;

  constructor(
    message = 'Admin workspace backend endpoints (/api/admin/*) are not reachable on this server.',
    meta?: {
      code?: AdminDiagnosticErrorCode;
      statusCode?: number | null;
      detail?: string | null;
      recommendedAction?: string;
    }
  ) {
    super(message);
    this.name = 'AdminBackendUnavailableError';
    this.code = meta?.code ?? 'backend_unreachable';
    this.statusCode = meta?.statusCode ?? null;
    this.detail = meta?.detail ?? null;
    this.recommendedAction =
      meta?.recommendedAction ??
      'Verify the Node.js/Express server is running and retry connecting.';
  }
}

export class AdminRequestError extends Error {
  public readonly code: AdminDiagnosticErrorCode;
  public readonly statusCode: number;
  public readonly detail: string | null;
  public readonly recommendedAction: string;

  constructor(
    message: string,
    meta: {
      code: AdminDiagnosticErrorCode;
      statusCode: number;
      detail?: string | null;
      recommendedAction?: string;
    }
  ) {
    super(message);
    this.name = 'AdminRequestError';
    this.code = meta.code;
    this.statusCode = meta.statusCode;
    this.detail = meta.detail ?? null;
    this.recommendedAction =
      meta.recommendedAction ??
      'Review the diagnostic details and try again.';
  }
}

export function createStaticModeAdvisorError(featureLabel = 'AI Advisor'): AdminBackendUnavailableError {
  return new AdminBackendUnavailableError(
    `${featureLabel} requires the live Node.js/Express backend, but this session is running in browser-only static mode.`,
    {
      code: 'static_host_no_backend',
      statusCode: 404,
      detail: 'No /api/admin/* JSON API is available on this static host (e.g. GitHub Pages).',
      recommendedAction:
        'Open /69admin on your full-stack Node.js/Express server environment to use AI Advisor, Control Centre, Reports Centre, and Execution History.',
    }
  );
}

export function classifyAdminFetchFailure(err: unknown): {
  code: AdminDiagnosticErrorCode;
  statusCode: number | null;
  message: string;
  detail: string | null;
  recommendedAction: string;
} {
  if (err instanceof AdminUnauthorizedError) {
    return {
      code: 'auth_expired',
      statusCode: 401,
      message: err.message,
      detail: 'HTTP 401 — Bearer session missing, expired, or invalidated.',
      recommendedAction: 'Sign in again with your administrator password.',
    };
  }
  if (err instanceof AdminBackendUnavailableError) {
    return {
      code: err.code,
      statusCode: err.statusCode,
      message: err.message,
      detail: err.detail,
      recommendedAction: err.recommendedAction,
    };
  }
  if (err instanceof AdminRequestError) {
    return {
      code: err.code,
      statusCode: err.statusCode,
      message: err.message,
      detail: err.detail,
      recommendedAction: err.recommendedAction,
    };
  }
  const msg = err instanceof Error ? err.message : 'Unexpected backend error.';
  const isAbort =
    (err instanceof Error && err.name === 'AbortError') || /timed?\s*out|aborterror/i.test(msg);
  const isNetwork =
    err instanceof TypeError && /fetch|network|connection/i.test(msg);
  return {
    code: isAbort
      ? 'timeout'
      : isNetwork
        ? 'backend_unreachable'
        : /GEMINI_API_KEY|not configured/i.test(msg)
          ? 'provider_config_missing'
          : 'unknown',
    statusCode: isAbort ? 504 : null,
    message: msg,
    detail: null,
    recommendedAction: isAbort
      ? 'Wait a moment and retry connecting.'
      : isNetwork
        ? 'Check your network connection and that the Express backend is running.'
        : 'Refresh backend health or retry the request once.',
  };
}

export async function runWithBoundedRetry<T>(
  fn: () => Promise<T>,
  options?: {
    maxRetries?: number;
    baseDelayMs?: number;
    onRetry?: (attempt: number) => void;
  }
): Promise<T> {
  const maxRetries = Math.min(Math.max(options?.maxRetries ?? 2, 0), 3);
  const baseDelayMs = Math.max(options?.baseDelayMs ?? 600, 100);
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const info = classifyAdminFetchFailure(err);
      const nonRetryable =
        info.code === 'auth_expired' ||
        info.code === 'permission_denied' ||
        info.code === 'static_host_no_backend' ||
        info.code === 'provider_config_missing' ||
        (info.statusCode !== null && info.statusCode >= 400 && info.statusCode < 500 && info.statusCode !== 429);
      if (nonRetryable || attempt >= maxRetries) {
        throw err;
      }
      options?.onRetry?.(attempt + 1);
      await new Promise((resolve) => setTimeout(resolve, baseDelayMs * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

export async function fetchWithAdminTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = ADMIN_DEFAULT_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      cache: 'no-store',
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new AdminBackendUnavailableError(
        `Request timed out after ${Math.round(timeoutMs / 1000)}s waiting for the Express backend.`,
        {
          code: 'timeout',
          statusCode: 504,
          detail: `${init.method || 'GET'} ${url} exceeded ${timeoutMs}ms timeout.`,
          recommendedAction:
            'Wait a moment and retry connecting. If AI synthesis is running, check Refresh Health first.',
        }
      );
    }
    throw new AdminBackendUnavailableError(
      'Backend server is unreachable. Check your network connection and that the Node.js server is running.',
      {
        code: 'backend_unreachable',
        statusCode: null,
        detail: `${init.method || 'GET'} ${url} failed at the network layer.`,
        recommendedAction:
          'Confirm the Express server is running on this host and click Retry Connection.',
      }
    );
  } finally {
    globalThis.clearTimeout(timer);
  }
}

async function requestAdminJson<T>(
  url: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    token?: string | null;
    body?: unknown;
    timeoutMs?: number;
  } = {}
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const method = options.method || 'GET';
  const defaultTimeout =
    method === 'POST' && /\/advisor\/(run|competitors\/scan|uk-research|ask|proposals\/generate)/i.test(url)
      ? ADMIN_AI_ACTION_TIMEOUT_MS
      : ADMIN_DEFAULT_TIMEOUT_MS;

  const res = await fetchWithAdminTimeout(
    url,
    {
      method,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    },
    options.timeoutMs ?? defaultTimeout
  );

  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  const rawText = await res.text();
  if (!contentType.includes('application/json')) {
    const looksLikeHtml = /^\s*</.test(rawText);
    throw new AdminBackendUnavailableError(
      looksLikeHtml
        ? 'This host returned a web page instead of the AI Advisor API (no Node.js/Express backend detected).'
        : `Invalid backend response format (HTTP ${res.status}).`,
      {
        code: res.status === 404 && looksLikeHtml ? 'static_host_no_backend' : 'invalid_response',
        statusCode: res.status,
        detail: `${method} ${url} returned HTTP ${res.status} (${contentType || 'unknown content-type'}).`,
        recommendedAction:
          res.status === 404 && looksLikeHtml
            ? 'Open /69admin on the full-stack Node.js/Express server rather than a static website host.'
            : 'Check server logs and click Refresh Health.',
      }
    );
  }

  let payload: (T & { error?: string }) | null = null;
  try {
    payload = rawText ? (JSON.parse(rawText) as T & { error?: string }) : null;
  } catch {
    throw new AdminBackendUnavailableError('Received invalid JSON from the backend server.', {
      code: 'invalid_response',
      statusCode: res.status,
      detail: `${method} ${url} returned malformed JSON (HTTP ${res.status}).`,
      recommendedAction: 'Check Express server status and retry.',
    });
  }

  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new AdminBackendUnavailableError('Received an unexpected empty or invalid response from the backend server.', {
      code: 'invalid_response',
      statusCode: res.status,
      detail: `${method} ${url} returned non-object JSON payload.`,
      recommendedAction: 'Refresh backend health and retry connecting.',
    });
  }

  if (res.status === 401) {
    throw new AdminUnauthorizedError(
      payload.error || 'Your admin session has expired. Enter your password again.'
    );
  }
  if (res.status === 403) {
    throw new AdminRequestError(payload.error || 'Permission denied for this admin action.', {
      code: 'permission_denied',
      statusCode: 403,
      detail: `${method} ${url} returned HTTP 403.`,
      recommendedAction: 'Confirm you are signed in with the administrator password.',
    });
  }
  if (res.status === 429) {
    throw new AdminRequestError(
      payload.error || 'Too many requests in a short window. Please pause briefly before retrying.',
      {
        code: 'rate_limited',
        statusCode: 429,
        detail: `${method} ${url} returned HTTP 429.`,
        recommendedAction: 'Wait a few seconds before retrying the request.',
      }
    );
  }
  if (!res.ok) {
    const serverMsg = payload.error || `Request failed with HTTP ${res.status}.`;
    const isProviderConfig = /GEMINI_API_KEY|not configured/i.test(serverMsg);
    const isProviderErr = /gemini|provider|quota|upstream/i.test(serverMsg);
    throw new AdminRequestError(serverMsg, {
      code: isProviderConfig
        ? 'provider_config_missing'
        : isProviderErr
          ? 'provider_error'
          : res.status >= 500
            ? 'server_error'
            : 'unknown',
      statusCode: res.status,
      detail: `${method} ${url} returned HTTP ${res.status}.`,
      recommendedAction: isProviderConfig
        ? 'Configure GEMINI_API_KEY on the Express server environment and retry.'
        : isProviderErr
          ? 'The external AI provider reported an error. Local analysis remains available.'
          : 'Check server status and retry.',
    });
  }
  return payload;
}

export async function fetchAdminAuthStatus(): Promise<AdminAuthStatusResponse> {
  try {
    return await requestAdminJson<AdminAuthStatusResponse>('/api/admin/auth/status');
  } catch (err) {
    if (err instanceof AdminBackendUnavailableError) {
      return { mode: 'static', configured: true };
    }
    throw err;
  }
}

export async function setupFirstRunPassword(
  password: string
): Promise<AdminSessionPayload> {
  return requestAdminJson<AdminSessionPayload>('/api/admin/auth/setup', {
    method: 'POST',
    body: { password },
  });
}

export async function loginAdminPassword(
  password: string,
  preferStatic = false
): Promise<AdminSessionPayload> {
  if (preferStatic) {
    const ok = await verifyStaticAdminPassword(password);
    if (!ok) {
      throw new Error(
        'Incorrect administrator password. Please check your password and try again.'
      );
    }
    const expiresInMs = 8 * 60 * 60 * 1000;
    return {
      token: STATIC_ADMIN_TOKEN,
      expiresAt: Date.now() + expiresInMs,
      expiresInMs,
      mode: 'static',
    };
  }

  try {
    return await requestAdminJson<AdminSessionPayload>('/api/admin/auth/login', {
      method: 'POST',
      body: { password },
    });
  } catch (err) {
    if (err instanceof AdminBackendUnavailableError) {
      return loginAdminPassword(password, true);
    }
    throw err;
  }
}

export async function changeAdminPassword(
  token: string,
  currentPassword: string,
  newPassword: string
): Promise<AdminSessionPayload> {
  if (isStaticAdminSession(token)) {
    throw new Error(
      'Password updates require the full-stack Express backend (/api/admin/auth/change-password).'
    );
  }
  return requestAdminJson<AdminSessionPayload>('/api/admin/auth/change-password', {
    method: 'POST',
    token,
    body: { currentPassword, newPassword },
  });
}

export async function logoutAdminSession(token: string): Promise<void> {
  if (isStaticAdminSession(token)) return;
  try {
    await requestAdminJson<{ ok: boolean }>('/api/admin/auth/logout', {
      method: 'POST',
      token,
    });
  } catch {
    // Clearing in-memory client token completes sign out cleanly
  }
}

export async function loadAdminWorkspace(
  token: string
): Promise<AdminWorkspaceSnapshot> {
  if (isStaticAdminSession(token)) {
    return loadStaticAdminWorkspace();
  }
  return requestAdminJson<AdminWorkspaceSnapshot>('/api/admin/workspace', {
    token,
  });
}

export async function seedDefaultSiteData(
  token: string
): Promise<AdminWorkspaceSnapshot> {
  if (isStaticAdminSession(token)) {
    return seedStaticDefaultWorkspace();
  }
  return requestAdminJson<AdminWorkspaceSnapshot>('/api/admin/seed-defaults', {
    method: 'POST',
    token,
  });
}

export async function saveSiteSettings(
  token: string,
  input: Omit<SiteSettingsDoc, 'updatedAt' | 'updatedBy'>
): Promise<SiteSettingsDoc> {
  if (isStaticAdminSession(token)) {
    return saveStaticSiteSettings(input);
  }
  return requestAdminJson<SiteSettingsDoc>('/api/admin/site-settings', {
    method: 'PUT',
    token,
    body: input,
  });
}

export async function saveServiceTrack(
  token: string,
  id: string | null,
  input: Omit<ServiceTrackDoc, 'id' | 'updatedAt' | 'updatedBy'>
): Promise<ServiceTrackDoc> {
  if (isStaticAdminSession(token)) {
    return saveStaticServiceTrack(id, input);
  }
  return requestAdminJson<ServiceTrackDoc>('/api/admin/services', {
    method: 'POST',
    token,
    body: { ...(id ? { id } : {}), ...input },
  });
}

export async function deleteServiceTrack(
  token: string,
  id: string
): Promise<void> {
  if (isStaticAdminSession(token)) {
    deleteStaticServiceTrack(id);
    return;
  }
  await requestAdminJson<{ ok: boolean }>(
    `/api/admin/services/${encodeURIComponent(id)}`,
    { method: 'DELETE', token }
  );
}

export async function saveCarePlan(
  token: string,
  id: string | null,
  input: Omit<CarePlanDoc, 'id' | 'updatedAt' | 'updatedBy'>
): Promise<CarePlanDoc> {
  if (isStaticAdminSession(token)) {
    return saveStaticCarePlan(id, input);
  }
  return requestAdminJson<CarePlanDoc>('/api/admin/care-plans', {
    method: 'POST',
    token,
    body: { ...(id ? { id } : {}), ...input },
  });
}

export async function deleteCarePlan(
  token: string,
  id: string
): Promise<void> {
  if (isStaticAdminSession(token)) {
    deleteStaticCarePlan(id);
    return;
  }
  await requestAdminJson<{ ok: boolean }>(
    `/api/admin/care-plans/${encodeURIComponent(id)}`,
    { method: 'DELETE', token }
  );
}

export async function saveFaqItem(
  token: string,
  id: string | null,
  input: Omit<FaqItemDoc, 'id' | 'updatedAt' | 'updatedBy'>
): Promise<FaqItemDoc> {
  if (isStaticAdminSession(token)) {
    return saveStaticFaqItem(id, input);
  }
  return requestAdminJson<FaqItemDoc>('/api/admin/faqs', {
    method: 'POST',
    token,
    body: { ...(id ? { id } : {}), ...input },
  });
}

export async function deleteFaqItem(
  token: string,
  id: string
): Promise<void> {
  if (isStaticAdminSession(token)) {
    deleteStaticFaqItem(id);
    return;
  }
  await requestAdminJson<{ ok: boolean }>(
    `/api/admin/faqs/${encodeURIComponent(id)}`,
    { method: 'DELETE', token }
  );
}

export async function savePortfolioItem(
  token: string,
  id: string | null,
  input: Omit<PortfolioItemDoc, 'id' | 'updatedAt' | 'updatedBy'>
): Promise<PortfolioItemDoc> {
  if (isStaticAdminSession(token)) {
    return saveStaticPortfolioItem(id, input);
  }
  return requestAdminJson<PortfolioItemDoc>('/api/admin/portfolio', {
    method: 'POST',
    token,
    body: { ...(id ? { id } : {}), ...input },
  });
}

export async function deletePortfolioItem(
  token: string,
  id: string
): Promise<void> {
  if (isStaticAdminSession(token)) {
    deleteStaticPortfolioItem(id);
    return;
  }
  await requestAdminJson<{ ok: boolean }>(
    `/api/admin/portfolio/${encodeURIComponent(id)}`,
    { method: 'DELETE', token }
  );
}

export async function saveClientLead(
  token: string,
  existing: ClientLeadDoc | null,
  input: Omit<ClientLeadDoc, 'id' | 'createdAt' | 'updatedAt' | 'ownerUid'>
): Promise<ClientLeadDoc> {
  if (isStaticAdminSession(token)) {
    return saveStaticClientLead(existing, input);
  }
  return requestAdminJson<ClientLeadDoc>('/api/admin/leads', {
    method: 'POST',
    token,
    body: { ...(existing ? { id: existing.id } : {}), ...input },
  });
}

export async function deleteClientLead(
  token: string,
  id: string
): Promise<void> {
  if (isStaticAdminSession(token)) {
    deleteStaticClientLead(id);
    return;
  }
  await requestAdminJson<{ ok: boolean }>(
    `/api/admin/leads/${encodeURIComponent(id)}`,
    { method: 'DELETE', token }
  );
}

export async function savePageSeo(
  token: string,
  input: Omit<PageSeoDoc, 'id' | 'updatedAt' | 'updatedBy'>
): Promise<PageSeoDoc> {
  if (isStaticAdminSession(token)) {
    return saveStaticPageSeo(input);
  }
  return requestAdminJson<PageSeoDoc>('/api/admin/seo-pages', {
    method: 'POST',
    token,
    body: input,
  });
}

export async function deletePageSeo(
  token: string,
  id: string
): Promise<void> {
  if (isStaticAdminSession(token)) {
    deleteStaticPageSeo(id);
    return;
  }
  await requestAdminJson<{ ok: boolean }>(
    `/api/admin/seo-pages/${encodeURIComponent(id)}`,
    { method: 'DELETE', token }
  );
}

export interface AdminOverviewResponse {
  generatedAtIso: string;
  period: string;
  privacyNotice: string;
  persistence: {
    mode: 'supabase_postgres' | 'local_dev_cache' | 'unconfigured_production' | 'express_local_json';
    label: string;
    databaseConfigured: boolean;
    mediaProvider: 'supabase_storage' | 'local_dev_disk' | 'none';
    mediaDurable: boolean;
    durableAcrossRedeploys: boolean;
    writesAllowed: boolean;
    scheduledPublishingSupported: boolean;
    missingEnvVars: string[];
    blockingReason: string | null;
    backupCount: number;
    lastBackupAt: string | null;
    note: string;
  };
  performance: {
    period: string;
    dateWindowLabel: string;
    websiteVisits: {
      value: number | null;
      status: 'recorded' | 'unavailable';
      note: string;
    };
    publishedBlogPosts: number;
    builtInBlogPosts: number;
    customPublishedBlogPosts: number;
    publishedServicePages: number;
    uniqueEnquiries: number;
    consultationBookings: number;
    carebotEnquiries: number;
    conversionRatePercent: number | null;
    previousPeriodAvailable: boolean;
  };
  business: import('../types/aiAdvisor').BiGrowthAnalyticsPayload;
  seoVisibility: {
    gscStatus: import('../types/aiAdvisor').GoogleSearchConsoleState['status'];
    gscStatusMessage: string;
    gscPropertyUrl: string | null;
    gscLastSyncedIso: string | null;
    gscMetricsAvailable: boolean;
    gscTotals: {
      clicks: number;
      impressions: number;
      ctr: number;
      position: number;
      dateRangeStart: string | null;
      dateRangeEnd: string | null;
    } | null;
    topQueries: Array<{
      query: string;
      clicks: number;
      impressions: number;
      ctr: number;
      position: number;
    }>;
    canonicalRoutesCount: number;
    sitemapRoutesCount: number;
    seoOverridesCount: number;
    seoWarningsCount: number;
    aioGeoAssets: {
      hasSitemapXml: boolean;
      hasRssXml: boolean;
      hasRobotsTxt: boolean;
      hasLlmsTxt: boolean;
      hasLlmsFullTxt: boolean;
    };
  };
  contentOverview: {
    totalPublished: number;
    builtInGuides: number;
    customPublished: number;
    drafts: number;
    archived: number;
    builtInOverrides: number;
    uploadedMediaCount: number;
    recentlyUpdated: Array<{
      id: string;
      slug: string;
      title: string;
      category: string;
      status: 'draft' | 'published' | 'archived';
      source: 'cms' | 'built_in';
      author: string;
      datePublished: string;
      dateModified: string;
      updatedAt: string;
    }>;
    latestPublished: Array<{
      id: string;
      slug: string;
      title: string;
      category: string;
      status: 'draft' | 'published' | 'archived';
      source: 'cms' | 'built_in';
      author: string;
      datePublished: string;
      dateModified: string;
      updatedAt: string;
    }>;
    needingAttention: Array<{
      id: string;
      slug: string;
      title: string;
      status: 'draft' | 'published' | 'archived';
      source: 'cms' | 'built_in';
      issue: string;
      severity: 'warning' | 'info';
      updatedAt: string;
    }>;
  };
  healthOperations: {
    appVersion: string;
    environment: string;
    backendStatus: string;
    authMode: string;
    storageStatus: string;
    aiProviderStatus: string;
    aiProviderIssue: string | null;
    gscStatus: string;
    supabaseConfigured: boolean;
    billingConfigured: boolean;
    publicDirReady: boolean;
    recentErrorsCount: number;
    checks: Array<{
      id: string;
      label: string;
      status: 'operational' | 'attention' | 'not_configured' | 'unavailable';
      detail: string;
    }>;
    missingConfig: string[];
  };
  recentActivity: Array<{
    id: string;
    action: string;
    entity: string;
    summary: string;
    createdAt: string;
  }>;
}

export interface PaginatedBlogPostsResponse {
  items: BlogArticleDoc[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  counts: {
    all: number;
    published: number;
    draft: number;
    archived: number;
    builtInOverrides: number;
  };
  categories: string[];
}

export interface BlogMediaItem {
  filename: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export async function fetchAdminOverview(
  token: string,
  period: 'today' | '7d' | '30d' | '90d' | 'all' = '30d'
): Promise<AdminOverviewResponse> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Consolidated server Overview metrics require the Express backend (/api/admin/overview).',
      { code: 'static_host_no_backend', statusCode: 404 }
    );
  }
  return requestAdminJson<AdminOverviewResponse>(
    `/api/admin/overview?period=${encodeURIComponent(period)}`,
    { method: 'GET', token }
  );
}

export async function fetchAdminBlogPosts(
  token: string,
  params: {
    status?: 'all' | 'draft' | 'published' | 'archived';
    category?: string;
    search?: string;
    sort?: 'updated_desc' | 'published_desc' | 'title_asc';
    page?: number;
    pageSize?: number;
  } = {}
): Promise<PaginatedBlogPostsResponse> {
  if (isStaticAdminSession(token)) {
    const ws = loadStaticAdminWorkspace();
    const status = params.status || 'all';
    const search = (params.search || '').trim().toLowerCase();
    const category = (params.category || '').trim().toLowerCase();
    const pageSize = params.pageSize || 10;
    let items = [...ws.blogPosts];
    const counts = {
      all: items.length,
      published: items.filter((p) => p.status === 'published').length,
      draft: items.filter((p) => p.status === 'draft').length,
      archived: items.filter((p) => p.status === 'archived').length,
      builtInOverrides: items.filter((p) => p.isBuiltInOverride).length,
    };
    const categories = Array.from(new Set(items.map((p) => p.category))).sort();
    if (status !== 'all') items = items.filter((p) => p.status === status);
    if (category && category !== 'all') {
      items = items.filter((p) => p.category.toLowerCase() === category);
    }
    if (search) {
      items = items.filter((p) =>
        `${p.title} ${p.slug} ${p.description} ${p.category} ${(p.tags || []).join(' ')}`
          .toLowerCase()
          .includes(search)
      );
    }
    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(totalPages, Math.max(1, params.page || 1));
    return {
      items: items.slice((page - 1) * pageSize, page * pageSize),
      total,
      page,
      pageSize,
      totalPages,
      counts,
      categories,
    };
  }

  const query = new URLSearchParams();
  if (params.status) query.set('status', params.status);
  if (params.category) query.set('category', params.category);
  if (params.search) query.set('search', params.search);
  if (params.sort) query.set('sort', params.sort);
  if (params.page) query.set('page', String(params.page));
  if (params.pageSize) query.set('pageSize', String(params.pageSize));
  return requestAdminJson<PaginatedBlogPostsResponse>(
    `/api/admin/blog-posts?${query.toString()}`,
    { method: 'GET', token }
  );
}

export async function fetchAdminBlogPost(
  token: string,
  id: string
): Promise<BlogArticleDoc> {
  if (isStaticAdminSession(token)) {
    const found = loadStaticAdminWorkspace().blogPosts.find((p) => p.id === id || p.slug === id);
    if (!found) {
      throw new AdminRequestError('Blog post not found.', { code: 'unknown', statusCode: 404 });
    }
    return found;
  }
  return requestAdminJson<BlogArticleDoc>(
    `/api/admin/blog-posts/${encodeURIComponent(id)}`,
    { method: 'GET', token }
  );
}

export async function saveBlogArticle(
  token: string,
  existingId: string | null,
  input: Omit<BlogArticleDoc, 'id' | 'updatedAt' | 'updatedBy'> & {
    expectedUpdatedAt?: string;
  }
): Promise<BlogArticleDoc> {
  if (isStaticAdminSession(token)) {
    const { expectedUpdatedAt: _ignored, ...rest } = input;
    return saveStaticBlogArticle(existingId, rest);
  }
  return requestAdminJson<BlogArticleDoc>('/api/admin/blog-posts', {
    method: 'POST',
    token,
    body: { ...(existingId ? { existingId } : {}), ...input },
  });
}

export async function updateBlogArticleStatus(
  token: string,
  id: string,
  status: 'draft' | 'published' | 'archived',
  expectedUpdatedAt?: string
): Promise<BlogArticleDoc> {
  if (isStaticAdminSession(token)) {
    const existing = loadStaticAdminWorkspace().blogPosts.find((p) => p.id === id || p.slug === id);
    if (!existing) {
      throw new AdminRequestError('Blog post not found.', { code: 'unknown', statusCode: 404 });
    }
    return saveStaticBlogArticle(existing.id, {
      ...existing,
      status,
      dateModified: new Date().toISOString().slice(0, 10),
    });
  }
  return requestAdminJson<BlogArticleDoc>(
    `/api/admin/blog-posts/${encodeURIComponent(id)}/status`,
    {
      method: 'PATCH',
      token,
      body: {
        status,
        ...(expectedUpdatedAt ? { expectedUpdatedAt } : {}),
      },
    }
  );
}

export async function deleteBlogArticle(
  token: string,
  id: string
): Promise<void> {
  if (isStaticAdminSession(token)) {
    deleteStaticBlogArticle(id);
    return;
  }
  await requestAdminJson<{ ok: boolean }>(
    `/api/admin/blog-posts/${encodeURIComponent(id)}`,
    { method: 'DELETE', token }
  );
}

export async function fetchBlogMediaList(token: string): Promise<BlogMediaItem[]> {
  if (isStaticAdminSession(token)) {
    return [];
  }
  const res = await requestAdminJson<{ items: BlogMediaItem[] }>(
    '/api/admin/blog-media',
    { method: 'GET', token }
  );
  return Array.isArray(res.items) ? res.items : [];
}

export async function uploadBlogMedia(
  token: string,
  input: { dataUrl: string; mimeType?: string }
): Promise<BlogMediaItem> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Image uploads require the Express backend (/api/admin/blog-media). Select a built-in site image or paste an HTTPS URL instead.',
      { code: 'static_host_no_backend', statusCode: 404 }
    );
  }
  return requestAdminJson<BlogMediaItem>('/api/admin/blog-media', {
    method: 'POST',
    token,
    body: input,
    timeoutMs: 30_000,
  });
}

export interface BlogStorageStatusResponse {
  mode: 'supabase_postgres' | 'local_dev_cache' | 'unconfigured_production';
  label: string;
  databaseConfigured: boolean;
  databaseProvider: 'supabase_postgres' | 'local_dev_json' | 'none';
  mediaProvider: 'supabase_storage' | 'local_dev_disk' | 'none';
  mediaBucket: string | null;
  mediaDurable: boolean;
  durableAcrossRedeploys: boolean;
  writesAllowed: boolean;
  isProduction: boolean;
  ephemeralOverrideActive: boolean;
  scheduledPublishingSupported: boolean;
  missingEnvVars: string[];
  blockingReason: string | null;
  note: string;
  backupCount: number;
  lastBackupAt: string | null;
}

export interface BlogBackupManifestItem {
  id: string;
  schemaVersion: string;
  sourceMode: string;
  postCount: number;
  mediaCount: number;
  categoryCount: number;
  tagCount: number;
  sha256: string;
  status: 'verified' | 'failed';
  createdBy: string;
  createdAt: string;
}

export interface BlogMigrationPreviewResponse {
  dryRun: boolean;
  postsDiscovered: number;
  postsImported: number;
  postsSkippedIdempotent: number;
  mediaDiscovered: number;
  mediaImported: number;
  mediaSkippedIdempotent: number;
  conflicts: Array<{ type: 'post' | 'media'; identifier: string; reason: string }>;
  errors: Array<{ type: 'post' | 'media'; identifier: string; message: string }>;
  ranAt: string;
}

export async function fetchBlogStorageStatus(
  token: string
): Promise<BlogStorageStatusResponse> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Storage readiness diagnostics require the Express backend.',
      { code: 'static_host_no_backend', statusCode: 404 }
    );
  }
  return requestAdminJson<BlogStorageStatusResponse>('/api/admin/blog-storage/status', {
    method: 'GET',
    token,
  });
}

export async function fetchBlogBackups(token: string): Promise<BlogBackupManifestItem[]> {
  if (isStaticAdminSession(token)) return [];
  const res = await requestAdminJson<{ items: BlogBackupManifestItem[] }>(
    '/api/admin/blog-backups',
    { method: 'GET', token }
  );
  return Array.isArray(res.items) ? res.items : [];
}

export async function createBlogBackup(
  token: string
): Promise<{ payload: Record<string, unknown>; manifest: BlogBackupManifestItem }> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Server-side CMS backups require the Express backend.',
      { code: 'static_host_no_backend', statusCode: 404 }
    );
  }
  return requestAdminJson<{ payload: Record<string, unknown>; manifest: BlogBackupManifestItem }>(
    '/api/admin/blog-backups',
    { method: 'POST', token }
  );
}

export async function previewBlogCacheMigration(
  token: string
): Promise<BlogMigrationPreviewResponse> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Migration preview requires the Express backend.',
      { code: 'static_host_no_backend', statusCode: 404 }
    );
  }
  return requestAdminJson<BlogMigrationPreviewResponse>('/api/admin/blog-migration/preview', {
    method: 'POST',
    token,
  });
}

/* ============================================================================
 * WPCP-P2.90-V01: AI Blog Batch Generation (Drafts Only) & Manual Make Publish
 * ========================================================================== */

export interface AiBlogSimilarityWarning {
  severity: 'error' | 'warning';
  kind: 'slug_collision' | 'title_duplicate' | 'high_similarity' | 'topic_overlap';
  existingSlug: string;
  existingTitle: string;
  existingStatus: 'published' | 'draft' | 'archived';
  score: number;
  message: string;
}

export interface AiBlogTopicPlanItem {
  order: number;
  title: string;
  slug: string;
  category: string;
  primaryTopic: string;
  searchIntent: 'informational' | 'commercial' | 'technical' | 'comparison';
  targetKeywords: string[];
  angleSummary: string;
  relatedServicePath: string;
  relatedServiceLabel: string;
  companionPostPath: string;
  companionPostLabel: string;
  similarityWarnings: AiBlogSimilarityWarning[];
}

export interface AiGeneratedBlogDraft {
  clientRequestId: string;
  title: string;
  slug: string;
  metaTitle: string;
  description: string;
  excerpt: string;
  summaryAnswer: string;
  category: string;
  tags: string[];
  primaryTopic: string;
  relatedKeywords: string[];
  featuredImageSuggestion: string;
  featuredImageAlt: string;
  imagePrompt: string;
  relatedServicePath: string;
  relatedServiceLabel: string;
  companionPostPath: string;
  companionPostLabel: string;
  readingTime: string;
  author: string;
  bodyMarkdown: string;
  status: 'draft';
  createdAt: string;
  generationSource: 'gemini_ai' | 'manual_json_import';
  modelUsed: string | null;
  similarityWarnings: AiBlogSimilarityWarning[];
  verificationFlags: string[];
}

export interface BlogAiWorkspaceStatus {
  configured: boolean;
  model: string;
  envVar: string;
  message: string;
  storage: BlogStorageStatusResponse;
  inventory: {
    builtInPublishedCount: number;
    cmsTotalCount: number;
    cmsPublishedCount: number;
    cmsDraftCount: number;
    cmsArchivedCount: number;
    totalPublishedCount: number;
  };
  categories: string[];
  serviceRoutes: Array<{ path: string; label: string }>;
  publishedCompanions: Array<{ path: string; label: string; category: string }>;
  existingItems: Array<{
    slug: string;
    title: string;
    category: string;
    status: 'published' | 'draft' | 'archived';
    source: string;
  }>;
}

export interface BlogPublishCheckResponse {
  postId: string;
  slug: string;
  title: string;
  status: BlogArticleDoc['status'];
  updatedAt: string;
  canPublish: boolean;
  blockers: string[];
  warnings: string[];
  checks: Array<{ id: string; label: string; passed: boolean; detail: string }>;
}

export async function fetchBlogAiStatus(token: string): Promise<BlogAiWorkspaceStatus> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'AI draft generation requires the Express backend server.',
      { code: 'static_host_no_backend', statusCode: 404 }
    );
  }
  return requestAdminJson<BlogAiWorkspaceStatus>('/api/admin/blog-ai/status', {
    method: 'GET',
    token,
  });
}

export async function generateBlogTopicPlan(
  token: string,
  options?: { focusGuidance?: string; count?: number }
): Promise<{ model: string; topics: AiBlogTopicPlanItem[]; generatedAt: string }> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'AI content planning requires the Express backend server.',
      { code: 'static_host_no_backend', statusCode: 404 }
    );
  }
  return requestAdminJson<{ model: string; topics: AiBlogTopicPlanItem[]; generatedAt: string }>(
    '/api/admin/blog-ai/plan',
    {
      method: 'POST',
      token,
      body: options || {},
    }
  );
}

export async function generateSingleAiBlogDraft(
  token: string,
  input: {
    topic: Partial<AiBlogTopicPlanItem> & { title: string };
    clientRequestId?: string;
    revisionNote?: string;
    regenerate?: boolean;
    saveAsDraft?: boolean;
  }
): Promise<{ draft: AiGeneratedBlogDraft; savedPost: BlogArticleDoc | null }> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'AI article generation requires the Express backend server.',
      { code: 'static_host_no_backend', statusCode: 404 }
    );
  }
  return requestAdminJson<{ draft: AiGeneratedBlogDraft; savedPost: BlogArticleDoc | null }>(
    '/api/admin/blog-ai/generate-one',
    {
      method: 'POST',
      token,
      body: input,
    }
  );
}

export async function saveAiBlogDraftsBatch(
  token: string,
  drafts: Array<Partial<AiGeneratedBlogDraft>>
): Promise<{
  saved: BlogArticleDoc[];
  failed: Array<{ slug: string; title: string; error: string }>;
}> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Saving AI drafts requires the Express backend server.',
      { code: 'static_host_no_backend', statusCode: 404 }
    );
  }
  return requestAdminJson<{
    saved: BlogArticleDoc[];
    failed: Array<{ slug: string; title: string; error: string }>;
  }>('/api/admin/blog-ai/save-drafts', {
    method: 'POST',
    token,
    body: { drafts },
  });
}

export async function importBlogDraftsFromJson(
  token: string,
  jsonText: string,
  saveImmediately = false
): Promise<{
  drafts: AiGeneratedBlogDraft[];
  rejected: Array<{ index: number; reason: string }>;
  saved: BlogArticleDoc[];
  saveFailed: Array<{ slug: string; title: string; error: string }>;
}> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Manual JSON draft import requires the Express backend server.',
      { code: 'static_host_no_backend', statusCode: 404 }
    );
  }
  return requestAdminJson('/api/admin/blog-ai/import-json', {
    method: 'POST',
    token,
    body: { json: jsonText, saveImmediately },
  });
}

export async function checkBlogPublishReadiness(
  token: string,
  postId: string
): Promise<BlogPublishCheckResponse> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Server publish validation requires the Express backend.',
      { code: 'static_host_no_backend', statusCode: 404 }
    );
  }
  return requestAdminJson<BlogPublishCheckResponse>(
    `/api/admin/blog-posts/${encodeURIComponent(postId)}/publish-check`,
    { method: 'GET', token }
  );
}

export async function makePublishBlogArticle(
  token: string,
  postId: string,
  expectedUpdatedAt?: string
): Promise<{ post: BlogArticleDoc; readiness: Omit<BlogPublishCheckResponse, 'postId' | 'slug' | 'title' | 'status' | 'updatedAt'> }> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Manual Make Publish requires the Express backend.',
      { code: 'static_host_no_backend', statusCode: 404 }
    );
  }
  return requestAdminJson(
    `/api/admin/blog-posts/${encodeURIComponent(postId)}/make-publish`,
    {
      method: 'POST',
      token,
      body: {
        confirmPublish: true,
        ...(expectedUpdatedAt ? { expectedUpdatedAt } : {}),
      },
    }
  );
}

export function buildWorkspaceBackupPayload(snapshot: AdminWorkspaceSnapshot) {
  return {
    schemaVersion: 'wpcarepoint-cms-backup-v1',
    exportedAt: new Date().toISOString(),
    siteSettings: snapshot.siteSettings,
    services: snapshot.services,
    carePlans: snapshot.carePlans,
    faqs: snapshot.faqs,
    portfolio: snapshot.portfolio,
    seoPages: snapshot.seoPages,
    blogPosts: snapshot.blogPosts,
    bookingSchedule: snapshot.bookingSchedule,
    carebotConfig: snapshot.carebotConfig,
  };
}

export async function saveCareBotConfig(
  token: string,
  input: Omit<CareBotConfigDoc, 'updatedAt' | 'updatedBy'>
): Promise<CareBotConfigDoc> {
  if (isStaticAdminSession(token)) {
    return saveStaticCareBotConfig(input);
  }
  return requestAdminJson<CareBotConfigDoc>('/api/admin/carebot-config', {
    method: 'PUT',
    token,
    body: input,
  });
}

export async function saveBookingSchedule(
  token: string,
  input: Omit<BookingScheduleDoc, 'timezone' | 'updatedAt' | 'updatedBy'>
): Promise<BookingScheduleDoc> {
  if (isStaticAdminSession(token)) {
    return saveStaticBookingSchedule(input);
  }
  return requestAdminJson<BookingScheduleDoc>('/api/admin/booking-schedule', {
    method: 'PUT',
    token,
    body: input,
  });
}

export async function updateAppointmentDetails(
  token: string,
  existing: AppointmentDoc,
  nextStatus: AppointmentStatus,
  adminNotes?: string
): Promise<AppointmentDoc> {
  if (isStaticAdminSession(token)) {
    return updateStaticAppointment(existing, nextStatus, adminNotes);
  }
  return requestAdminJson<AppointmentDoc>(
    `/api/admin/appointments/${encodeURIComponent(existing.id)}`,
    {
      method: 'PATCH',
      token,
      body: {
        status: nextStatus,
        ...(adminNotes !== undefined ? { adminNotes } : {}),
      },
    }
  );
}

export async function rescheduleAppointmentSlot(
  token: string,
  existing: AppointmentDoc,
  newDate: string,
  newTime: string
): Promise<AppointmentDoc> {
  if (isStaticAdminSession(token)) {
    return rescheduleStaticAppointment(existing, newDate, newTime);
  }
  return requestAdminJson<AppointmentDoc>(
    `/api/admin/appointments/${encodeURIComponent(existing.id)}/reschedule`,
    {
      method: 'POST',
      token,
      body: { newDate, newTime },
    }
  );
}

export async function deleteAppointmentRecord(
  token: string,
  existing: AppointmentDoc
): Promise<void> {
  if (isStaticAdminSession(token)) {
    deleteStaticAppointment(existing);
    return;
  }
  await requestAdminJson<{ ok: boolean }>(
    `/api/admin/appointments/${encodeURIComponent(existing.id)}`,
    { method: 'DELETE', token }
  );
}

export async function markAppointmentConvertedToLead(
  token: string,
  existing: AppointmentDoc,
  leadId: string
): Promise<AppointmentDoc> {
  if (isStaticAdminSession(token)) {
    return convertStaticAppointment(existing, leadId);
  }
  return requestAdminJson<AppointmentDoc>(
    `/api/admin/appointments/${encodeURIComponent(existing.id)}/convert`,
    {
      method: 'POST',
      token,
      body: { leadId },
    }
  );
}

export async function toggleManualSlotBlock(
  token: string,
  dateIso: string,
  timeHHMM: string,
  currentlyBlocked: boolean
): Promise<AppointmentSlotDoc | null> {
  if (isStaticAdminSession(token)) {
    return toggleStaticManualSlot(dateIso, timeHHMM, currentlyBlocked);
  }
  const payload = await requestAdminJson<{ slot: AppointmentSlotDoc | null }>(
    '/api/admin/booking-slots/toggle',
    {
      method: 'POST',
      token,
      body: { dateIso, timeHHMM, currentlyBlocked },
    }
  );
  return payload.slot;
}

export type {
  AdvisorActivityLogEntry,
  AdvisorApprovalProposal,
  AdvisorAskTurn,
  AdvisorBlogProposalDraft,
  AdvisorImprovementProposalDraft,
  AdvisorProposalKind,
  AdvisorProposalStatus,
  AdvisorSeoProposalDraft,
  AiAdvisorStoreSnapshot,
  BlogOpportunityBrief,
  DailyAiAdvisorReport,
  LiveCompetitorScanReport,
  UkLocalKeywordResearchReport,
  UkRegionFocus,
} from '../types/aiAdvisor';

export async function fetchAdvisorBackendHealth(
  token: string
): Promise<{ health: import('../types/advisorPlatform').AdvisorBackendHealthResponse; latencyMs: number }> {
  if (isStaticAdminSession(token)) {
    throw createStaticModeAdvisorError('AI Advisor Backend Health');
  }
  const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const health = await requestAdminJson<import('../types/advisorPlatform').AdvisorBackendHealthResponse>(
    '/api/admin/advisor/health',
    { token, timeoutMs: ADMIN_HEALTH_TIMEOUT_MS }
  );
  const finishedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return { health, latencyMs: Math.max(0, Math.round(finishedAt - startedAt)) };
}

export async function loadAiAdvisorSnapshot(
  token: string
): Promise<import('../types/aiAdvisor').AiAdvisorStoreSnapshot> {
  if (isStaticAdminSession(token)) {
    throw createStaticModeAdvisorError('AI Advisor');
  }
  return requestAdminJson<import('../types/aiAdvisor').AiAdvisorStoreSnapshot>(
    '/api/admin/advisor/status',
    { token }
  );
}

export async function runAiAdvisorDailyAudit(token: string): Promise<{
  report: import('../types/aiAdvisor').DailyAiAdvisorReport;
  snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
}> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Running the Python + C++ + Gemini 4 full-site audit requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<{
    report: import('../types/aiAdvisor').DailyAiAdvisorReport;
    snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
  }>('/api/admin/advisor/run', {
    method: 'POST',
    token,
  });
}

export async function updateAiAdvisorSettings(
  token: string,
  input: {
    competitorWatchlist?: string[];
    dailyAutoEnabled?: boolean;
  }
): Promise<import('../types/aiAdvisor').AiAdvisorStoreSnapshot> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Saving competitor watchlists requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<import('../types/aiAdvisor').AiAdvisorStoreSnapshot>(
    '/api/admin/advisor/watchlist',
    {
      method: 'PUT',
      token,
      body: input,
    }
  );
}

export async function scanLiveCompetitors(
  token: string,
  options?: { force?: boolean }
): Promise<{
  scan: import('../types/aiAdvisor').LiveCompetitorScanReport;
  snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
}> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Live UK competitor scanning requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<{
    scan: import('../types/aiAdvisor').LiveCompetitorScanReport;
    snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
  }>('/api/admin/advisor/competitors/scan', {
    method: 'POST',
    token,
    body: { force: Boolean(options?.force) },
  });
}

export async function runUkLocalKeywordResearch(
  token: string,
  regionFocus: import('../types/aiAdvisor').UkRegionFocus,
  seedTopic = ''
): Promise<{
  research: import('../types/aiAdvisor').UkLocalKeywordResearchReport;
  snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
}> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'UK & Surrey local keyword research requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<{
    research: import('../types/aiAdvisor').UkLocalKeywordResearchReport;
    snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
  }>('/api/admin/advisor/uk-research', {
    method: 'POST',
    token,
    body: { regionFocus, seedTopic },
  });
}

export async function askAiAdvisor(
  token: string,
  question: string,
  targetKeywords: string[] = []
): Promise<{
  turn: import('../types/aiAdvisor').AdvisorAskTurn;
  snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
}> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Interactive Ask AI Advisor requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<{
    turn: import('../types/aiAdvisor').AdvisorAskTurn;
    snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
  }>('/api/admin/advisor/ask', {
    method: 'POST',
    token,
    body: { question, targetKeywords },
  });
}

export async function generateAdvisorProposals(
  token: string,
  customTopic?: string
): Promise<{
  proposals: import('../types/aiAdvisor').AdvisorApprovalProposal[];
  snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
}> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Auto-creating competitor-beating blog & SEO proposals requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<{
    proposals: import('../types/aiAdvisor').AdvisorApprovalProposal[];
    snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
  }>('/api/admin/advisor/proposals/generate', {
    method: 'POST',
    token,
    body: customTopic ? { customTopic } : {},
  });
}

export async function updateAdvisorProposal(
  token: string,
  id: string,
  patch: {
    blogDraft?: Partial<import('../types/aiAdvisor').AdvisorBlogProposalDraft>;
    seoDraft?: Partial<import('../types/aiAdvisor').AdvisorSeoProposalDraft>;
    improvementDraft?: Partial<import('../types/aiAdvisor').AdvisorImprovementProposalDraft>;
    category?: import('../types/aiAdvisor').AdvisorProposalCategory;
    priority?: 'critical' | 'high' | 'medium';
  }
): Promise<{
  proposal: import('../types/aiAdvisor').AdvisorApprovalProposal;
  snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
}> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Modifying AI Advisor proposals requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<{
    proposal: import('../types/aiAdvisor').AdvisorApprovalProposal;
    snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
  }>(`/api/admin/advisor/proposals/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    token,
    body: patch,
  });
}

export async function transitionAdvisorProposalStatus(
  token: string,
  id: string,
  status: 'new' | 'pending',
  note?: string
): Promise<{
  proposal: import('../types/aiAdvisor').AdvisorApprovalProposal;
  snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
}> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Updating AI Advisor proposal status requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<{
    proposal: import('../types/aiAdvisor').AdvisorApprovalProposal;
    snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
  }>(`/api/admin/advisor/proposals/${encodeURIComponent(id)}/status`, {
    method: 'POST',
    token,
    body: { status, ...(note ? { note } : {}) },
  });
}

export async function approveAdvisorProposal(
  token: string,
  id: string,
  options?: {
    blogStatus?: 'published' | 'draft';
    decisionNote?: string;
    executeImmediately?: boolean;
    confirmExecution?: boolean;
    allowOverwriteBuiltIn?: boolean;
  }
): Promise<{
  proposal: import('../types/aiAdvisor').AdvisorApprovalProposal;
  snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
  publishedBlog?: BlogArticleDoc;
  savedSeo?: PageSeoDoc;
  execution?: import('../types/aiAdvisor').AdvisorExecutionRecord;
}> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Approving AI Advisor proposals requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<{
    proposal: import('../types/aiAdvisor').AdvisorApprovalProposal;
    snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
    publishedBlog?: BlogArticleDoc;
    savedSeo?: PageSeoDoc;
    execution?: import('../types/aiAdvisor').AdvisorExecutionRecord;
  }>(`/api/admin/advisor/proposals/${encodeURIComponent(id)}/approve`, {
    method: 'POST',
    token,
    body: options || {},
  });
}

export async function executeAdvisorProposal(
  token: string,
  id: string,
  options: {
    confirmExecution: boolean;
    blogStatus?: 'published' | 'draft';
    allowOverwriteBuiltIn?: boolean;
  }
): Promise<{
  proposal: import('../types/aiAdvisor').AdvisorApprovalProposal;
  execution: import('../types/aiAdvisor').AdvisorExecutionRecord;
  snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
  publishedBlog?: BlogArticleDoc;
  savedSeo?: PageSeoDoc;
}> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Executing approved SEO proposals requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<{
    proposal: import('../types/aiAdvisor').AdvisorApprovalProposal;
    execution: import('../types/aiAdvisor').AdvisorExecutionRecord;
    snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
    publishedBlog?: BlogArticleDoc;
    savedSeo?: PageSeoDoc;
  }>(`/api/admin/advisor/proposals/${encodeURIComponent(id)}/execute`, {
    method: 'POST',
    token,
    body: options,
  });
}

export async function retryAdvisorProposalExecution(
  token: string,
  id: string,
  options?: {
    blogStatus?: 'published' | 'draft';
    allowOverwriteBuiltIn?: boolean;
  }
): Promise<{
  proposal: import('../types/aiAdvisor').AdvisorApprovalProposal;
  execution: import('../types/aiAdvisor').AdvisorExecutionRecord;
  snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
  publishedBlog?: BlogArticleDoc;
  savedSeo?: PageSeoDoc;
}> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Retrying SEO execution requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<{
    proposal: import('../types/aiAdvisor').AdvisorApprovalProposal;
    execution: import('../types/aiAdvisor').AdvisorExecutionRecord;
    snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
    publishedBlog?: BlogArticleDoc;
    savedSeo?: PageSeoDoc;
  }>(`/api/admin/advisor/proposals/${encodeURIComponent(id)}/retry`, {
    method: 'POST',
    token,
    body: options || {},
  });
}

export async function rejectAdvisorProposal(
  token: string,
  id: string,
  reason?: string
): Promise<{
  proposal: import('../types/aiAdvisor').AdvisorApprovalProposal;
  snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
}> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Rejecting AI Advisor proposals requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<{
    proposal: import('../types/aiAdvisor').AdvisorApprovalProposal;
    snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
  }>(`/api/admin/advisor/proposals/${encodeURIComponent(id)}/reject`, {
    method: 'POST',
    token,
    body: reason ? { reason } : {},
  });
}

export async function dismissAdvisorProposal(
  token: string,
  id: string,
  reason?: string
): Promise<{
  proposal: import('../types/aiAdvisor').AdvisorApprovalProposal;
  snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
}> {
  return rejectAdvisorProposal(token, id, reason);
}

export async function updateAdvisorAutomationConfig(
  token: string,
  patch: Partial<import('../types/aiAdvisor').AdvisorAutomationConfig>
): Promise<import('../types/aiAdvisor').AiAdvisorStoreSnapshot> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Updating automation settings requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<import('../types/aiAdvisor').AiAdvisorStoreSnapshot>(
    '/api/admin/advisor/automation',
    {
      method: 'PUT',
      token,
      body: patch,
    }
  );
}

export async function runAdvisorAutomationCycle(
  token: string,
  options?: {
    force?: boolean;
    jobs?: import('../types/aiAdvisor').AdvisorAutomationJobId[];
  }
): Promise<{
  ranJobs: string[];
  skippedJobs: string[];
  failedJobs: Array<{ id: string; error: string }>;
  snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
}> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Running automation cycles requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<{
    ranJobs: string[];
    skippedJobs: string[];
    failedJobs: Array<{ id: string; error: string }>;
    snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
  }>('/api/admin/advisor/automation/run-cycle', {
    method: 'POST',
    token,
    body: options || {},
  });
}

export async function verifyAdvisorExecution(
  token: string,
  executionId: string
): Promise<{
  execution: import('../types/aiAdvisor').AdvisorExecutionRecord;
  snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
}> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Verifying SEO executions requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<{
    execution: import('../types/aiAdvisor').AdvisorExecutionRecord;
    snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
  }>(`/api/admin/advisor/executions/${encodeURIComponent(executionId)}/verify`, {
    method: 'POST',
    token,
    body: {},
  });
}

export async function rollbackAdvisorExecution(
  token: string,
  executionId: string,
  options: { confirmRollback: boolean; reason?: string }
): Promise<{
  rollbackExecution: import('../types/aiAdvisor').AdvisorExecutionRecord;
  originalExecution: import('../types/aiAdvisor').AdvisorExecutionRecord;
  snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
  restoredSeo?: PageSeoDoc | null;
  restoredBlog?: BlogArticleDoc | null;
}> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Rolling back SEO executions requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<{
    rollbackExecution: import('../types/aiAdvisor').AdvisorExecutionRecord;
    originalExecution: import('../types/aiAdvisor').AdvisorExecutionRecord;
    snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
    restoredSeo?: PageSeoDoc | null;
    restoredBlog?: BlogArticleDoc | null;
  }>(`/api/admin/advisor/executions/${encodeURIComponent(executionId)}/rollback`, {
    method: 'POST',
    token,
    body: options,
  });
}

export async function fetchSearchConsoleStatus(
  token: string
): Promise<import('../types/aiAdvisor').GoogleSearchConsoleState> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Google Search Console status requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<import('../types/aiAdvisor').GoogleSearchConsoleState>(
    '/api/admin/advisor/gsc/status',
    { method: 'GET', token }
  );
}

export async function syncSearchConsole(
  token: string,
  days = 28
): Promise<{
  synced: boolean;
  message: string;
  searchConsole: import('../types/aiAdvisor').GoogleSearchConsoleState;
  snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
}> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Syncing Google Search Console requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<{
    synced: boolean;
    message: string;
    searchConsole: import('../types/aiAdvisor').GoogleSearchConsoleState;
    snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
  }>('/api/admin/advisor/gsc/sync', {
    method: 'POST',
    token,
    body: { days },
  });
}

export async function refreshContentStrategy(token: string): Promise<{
  strategy: import('../types/aiAdvisor').ContentStrategySnapshot;
  snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
}> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Content Strategy intelligence requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<{
    strategy: import('../types/aiAdvisor').ContentStrategySnapshot;
    snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
  }>('/api/admin/advisor/strategy/refresh', {
    method: 'POST',
    token,
  });
}

export async function queueContentImprovement(
  token: string,
  input: {
    routePath: string;
    recommendedTitle?: string;
    recommendedMetaDescription?: string;
    h1Recommendation?: string;
    contentOptimizationNote?: string;
    internalLinksToAdd?: Array<{ targetRoute: string; anchorText: string }>;
    faqSuggestions?: string[];
  }
): Promise<{
  proposal: import('../types/aiAdvisor').AdvisorApprovalProposal;
  snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
}> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Queueing content improvements requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<{
    proposal: import('../types/aiAdvisor').AdvisorApprovalProposal;
    snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
  }>('/api/admin/advisor/strategy/improvements/queue', {
    method: 'POST',
    token,
    body: input,
  });
}

export async function createContentBrief(
  token: string,
  input: import('../types/aiAdvisor').ContentBriefInput
): Promise<{
  brief: import('../types/aiAdvisor').ContentBrief;
  snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
}> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Creating content briefs requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<{
    brief: import('../types/aiAdvisor').ContentBrief;
    snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
  }>('/api/admin/advisor/briefs', {
    method: 'POST',
    token,
    body: input,
  });
}

export async function updateContentBrief(
  token: string,
  briefId: string,
  patch: import('../types/aiAdvisor').ContentBriefPatch
): Promise<{
  brief: import('../types/aiAdvisor').ContentBrief;
  snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
}> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Updating content briefs requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<{
    brief: import('../types/aiAdvisor').ContentBrief;
    snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
  }>(`/api/admin/advisor/briefs/${encodeURIComponent(briefId)}`, {
    method: 'PATCH',
    token,
    body: patch,
  });
}

export async function sendBriefToApprovalQueue(
  token: string,
  briefId: string
): Promise<{
  brief: import('../types/aiAdvisor').ContentBrief;
  proposal: import('../types/aiAdvisor').AdvisorApprovalProposal;
  snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
}> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Sending briefs to the approval queue requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<{
    brief: import('../types/aiAdvisor').ContentBrief;
    proposal: import('../types/aiAdvisor').AdvisorApprovalProposal;
    snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
  }>(`/api/admin/advisor/briefs/${encodeURIComponent(briefId)}/queue`, {
    method: 'POST',
    token,
  });
}

export async function deleteContentBrief(
  token: string,
  briefId: string
): Promise<{
  deletedId: string;
  snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
}> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Deleting content briefs requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<{
    deletedId: string;
    snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
  }>(`/api/admin/advisor/briefs/${encodeURIComponent(briefId)}`, {
    method: 'DELETE',
    token,
  });
}

export async function addLeadFollowUp(
  token: string,
  leadId: string,
  input: {
    scheduledDate: string;
    channel: 'email' | 'call' | 'meeting' | 'note';
    summary: string;
  }
): Promise<ClientLeadDoc> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Scheduling lead follow-ups requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<ClientLeadDoc>(
    `/api/admin/leads/${encodeURIComponent(leadId)}/followups`,
    {
      method: 'POST',
      token,
      body: input,
    }
  );
}

export async function updateLeadFollowUp(
  token: string,
  leadId: string,
  followUpId: string,
  patch: {
    status?: import('./adminTypes').FollowUpStatus;
    scheduledDate?: string;
    summary?: string;
  }
): Promise<ClientLeadDoc> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Updating lead follow-ups requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<ClientLeadDoc>(
    `/api/admin/leads/${encodeURIComponent(leadId)}/followups/${encodeURIComponent(followUpId)}`,
    {
      method: 'PATCH',
      token,
      body: patch,
    }
  );
}

export async function addLeadNote(
  token: string,
  leadId: string,
  note: string
): Promise<ClientLeadDoc> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Adding lead notes requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<ClientLeadDoc>(
    `/api/admin/leads/${encodeURIComponent(leadId)}/notes`,
    {
      method: 'POST',
      token,
      body: { note },
    }
  );
}

export async function loadEnquiryNotificationStatus(
  token: string
): Promise<import('./adminTypes').EnquiryNotificationConfigStatus> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Checking notification status requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<import('./adminTypes').EnquiryNotificationConfigStatus>(
    '/api/admin/leads/notification-status',
    { method: 'GET', token }
  );
}

export async function downloadAdminLeadsExport(
  token: string,
  format: 'csv' | 'json'
): Promise<void> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Authorised lead export requires the full-stack Node.js server.'
    );
  }
  const res = await fetch(
    `/api/admin/leads/export?format=${encodeURIComponent(format)}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
  if (!res.ok) {
    let msg = `Export failed (${res.status}).`;
    try {
      const errJson = (await res.json()) as { error?: string };
      if (errJson?.error) msg = errJson.error;
    } catch {
      // Ignore parse error
    }
    throw new Error(msg);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `wpcarepoint-leads-${new Date().toISOString().slice(0, 10)}.${format}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function queueConversionRecommendation(
  token: string,
  input: {
    recommendationId: string;
    targetRoute: string;
    title: string;
    recommendedChange: string;
    priority?: 'critical' | 'high' | 'medium';
    evidence?: string[];
    aiInterpretation?: string;
    category?: string;
  }
): Promise<{
  proposal: import('../types/aiAdvisor').AdvisorApprovalProposal;
  snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
}> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Queueing conversion recommendations requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<{
    proposal: import('../types/aiAdvisor').AdvisorApprovalProposal;
    snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
  }>('/api/admin/advisor/conversion/queue', {
    method: 'POST',
    token,
    body: input,
  });
}

export async function fetchBusinessIntelligenceReport(
  token: string,
  params: {
    category: import('../types/aiAdvisor').BiReportCategory;
    period: import('../types/aiAdvisor').BiPeriodPreset;
    startDate?: string;
    endDate?: string;
  }
): Promise<import('../types/aiAdvisor').BiReportPayload> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Business Intelligence reporting requires the full-stack Node.js server.'
    );
  }
  const qs = new URLSearchParams({
    category: params.category,
    period: params.period,
    format: 'json',
  });
  if (params.period === 'custom') {
    if (params.startDate) qs.set('startDate', params.startDate);
    if (params.endDate) qs.set('endDate', params.endDate);
  }
  return requestAdminJson<import('../types/aiAdvisor').BiReportPayload>(
    `/api/admin/advisor/bi/report?${qs.toString()}`,
    { method: 'GET', token }
  );
}

export async function downloadBusinessIntelligenceReportCsv(
  token: string,
  params: {
    category: import('../types/aiAdvisor').BiReportCategory;
    period: import('../types/aiAdvisor').BiPeriodPreset;
    startDate?: string;
    endDate?: string;
  }
): Promise<{ filename: string }> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Business Intelligence CSV exports require the full-stack Node.js server.'
    );
  }
  const qs = new URLSearchParams({
    category: params.category,
    period: params.period,
    format: 'csv',
  });
  if (params.period === 'custom') {
    if (params.startDate) qs.set('startDate', params.startDate);
    if (params.endDate) qs.set('endDate', params.endDate);
  }
  let res: Response;
  try {
    res = await fetch(`/api/admin/advisor/bi/report?${qs.toString()}`, {
      method: 'GET',
      headers: {
        Accept: 'text/csv',
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    throw new AdminBackendUnavailableError();
  }
  if (res.status === 401) {
    throw new AdminUnauthorizedError();
  }
  if (!res.ok) {
    const ct = res.headers.get('content-type') || '';
    if (ct.includes('application/json')) {
      const data = (await res.json()) as { error?: string };
      throw new Error(data.error || `CSV export failed with HTTP ${res.status}.`);
    }
    throw new Error(`CSV export failed with HTTP ${res.status}.`);
  }
  const disp = res.headers.get('content-disposition') || '';
  const match = disp.match(/filename="?([^";]+)"?/i);
  const filename = match?.[1] || `wpcarepoint-bi-${params.category}-${params.period}.csv`;
  const csvBlob = await res.blob();
  const objectUrl = URL.createObjectURL(csvBlob);
  try {
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
  return { filename };
}

export async function queueBusinessRecommendation(
  token: string,
  input: {
    recommendationId: string;
    title: string;
    businessArea: string;
    targetRouteOrModule: string;
    suggestedAction: string;
    priority?: 'critical' | 'high' | 'medium';
    verifiedEvidence?: string[];
    aiInterpretation?: string;
    expectedBenefit?: string;
  }
): Promise<{
  proposal: import('../types/aiAdvisor').AdvisorApprovalProposal;
  snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
}> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Queueing Business Intelligence recommendations requires the full-stack Node.js server.'
    );
  }
  return requestAdminJson<{
    proposal: import('../types/aiAdvisor').AdvisorApprovalProposal;
    snapshot: import('../types/aiAdvisor').AiAdvisorStoreSnapshot;
  }>('/api/admin/advisor/bi/recommendations/queue', {
    method: 'POST',
    token,
    body: input,
  });
}

export async function fetchGrowthAnalytics(
  token: string,
  params: {
    period: import('../types/aiAdvisor').BiPeriodPreset;
    startDate?: string;
    endDate?: string;
  }
): Promise<import('../types/aiAdvisor').BiGrowthAnalyticsPayload> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Growth & Conversion Analytics requires the full-stack Node.js server.'
    );
  }
  const qs = new URLSearchParams({ period: params.period, format: 'json' });
  if (params.period === 'custom') {
    if (params.startDate) qs.set('startDate', params.startDate);
    if (params.endDate) qs.set('endDate', params.endDate);
  }
  return requestAdminJson<import('../types/aiAdvisor').BiGrowthAnalyticsPayload>(
    `/api/admin/advisor/bi/growth?${qs.toString()}`,
    { method: 'GET', token }
  );
}

export async function downloadGrowthAnalyticsCsv(
  token: string,
  params: {
    period: import('../types/aiAdvisor').BiPeriodPreset;
    startDate?: string;
    endDate?: string;
  }
): Promise<{ filename: string }> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'Growth Analytics CSV exports require the full-stack Node.js server.'
    );
  }
  const qs = new URLSearchParams({ period: params.period, format: 'csv' });
  if (params.period === 'custom') {
    if (params.startDate) qs.set('startDate', params.startDate);
    if (params.endDate) qs.set('endDate', params.endDate);
  }
  let res: Response;
  try {
    res = await fetch(`/api/admin/advisor/bi/growth?${qs.toString()}`, {
      method: 'GET',
      headers: {
        Accept: 'text/csv',
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    throw new AdminBackendUnavailableError();
  }
  if (res.status === 401) {
    throw new AdminUnauthorizedError();
  }
  if (!res.ok) {
    const ct = res.headers.get('content-type') || '';
    if (ct.includes('application/json')) {
      const data = (await res.json()) as { error?: string };
      throw new Error(data.error || `CSV export failed with HTTP ${res.status}.`);
    }
    throw new Error(`CSV export failed with HTTP ${res.status}.`);
  }
  const disp = res.headers.get('content-disposition') || '';
  const match = disp.match(/filename="?([^";]+)"?/i);
  const filename = match?.[1] || `wpcarepoint-growth-analytics-${params.period}.csv`;
  const csvBlob = await res.blob();
  const objectUrl = URL.createObjectURL(csvBlob);
  try {
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
  return { filename };
}
