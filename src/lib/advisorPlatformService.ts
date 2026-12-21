import {
  ADMIN_AI_ACTION_TIMEOUT_MS,
  ADMIN_DEFAULT_TIMEOUT_MS,
  AdminBackendUnavailableError,
  AdminRequestError,
  AdminUnauthorizedError,
  createStaticModeAdvisorError,
  fetchWithAdminTimeout,
  isStaticAdminSession,
} from './adminService';
import type {
  ActionPlanDoc,
  AdvisorAnalysisType,
  AdvisorChatMessage,
  AdvisorChatSession,
  AdvisorPlatformSnapshot,
  AiPlatformSettingsSummary,
  BusinessStrategyDoc,
  CentralResearchEntryDoc,
  ProjectMemoryDoc,
  RecommendationQualityAssessment,
} from '../types/advisorPlatform';

async function platformFetch<T>(
  token: string,
  url: string,
  options: RequestInit = {},
  timeoutMs = ADMIN_DEFAULT_TIMEOUT_MS
): Promise<T> {
  if (isStaticAdminSession(token)) {
    throw createStaticModeAdvisorError('AI Intelligence Hub');
  }
  const headers: Record<string, string> = {
    Accept: 'application/json',
    Authorization: `Bearer ${token}`,
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...((options.headers as Record<string, string> | undefined) ?? {}),
  };
  const method = options.method || 'GET';
  const res = await fetchWithAdminTimeout(url, { ...options, headers }, timeoutMs);
  if (res.status === 401) {
    throw new AdminUnauthorizedError('Your admin session has expired. Please sign in again.');
  }
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  const text = await res.text();
  if (!contentType.includes('application/json')) {
    const looksLikeHtml = /^\s*</.test(text);
    throw new AdminBackendUnavailableError(
      looksLikeHtml
        ? 'This host returned a web page instead of the AI Intelligence Hub API (no Node.js/Express backend detected).'
        : `Invalid AI Intelligence Hub response format (HTTP ${res.status}).`,
      {
        code: res.status === 404 && looksLikeHtml ? 'static_host_no_backend' : 'invalid_response',
        statusCode: res.status,
        detail: `${method} ${url} returned HTTP ${res.status} (${contentType || 'unknown content-type'}).`,
        recommendedAction:
          res.status === 404 && looksLikeHtml
            ? 'Open /69admin on your full-stack Node.js/Express server.'
            : 'Check Express server status and click Refresh Health.',
      }
    );
  }
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new AdminBackendUnavailableError('Received malformed JSON from the AI Intelligence Hub.', {
      code: 'invalid_response',
      statusCode: res.status,
      detail: `${method} ${url} returned invalid JSON.`,
      recommendedAction: 'Refresh backend health and retry connecting.',
    });
  }
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    throw new AdminBackendUnavailableError('Received an unexpected empty or invalid response from AI Intelligence Hub.', {
      code: 'invalid_response',
      statusCode: res.status,
      detail: `${method} ${url} returned non-object JSON payload.`,
      recommendedAction: 'Refresh backend health and retry connecting.',
    });
  }
  if (!res.ok) {
    const errMsg =
      'error' in data && typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Request failed (HTTP ${res.status}).`;
    throw new AdminRequestError(errMsg, {
      code:
        res.status === 403
          ? 'permission_denied'
          : res.status === 429
            ? 'rate_limited'
            : /GEMINI_API_KEY|not configured/i.test(errMsg)
              ? 'provider_config_missing'
              : res.status >= 500
                ? 'server_error'
                : 'unknown',
      statusCode: res.status,
      detail: `${method} ${url} returned HTTP ${res.status}.`,
      recommendedAction:
        res.status === 429
          ? 'Wait briefly before retrying this analysis.'
          : res.status === 403
            ? 'Confirm administrator sign-in permissions.'
            : 'Check backend health and retry once.',
    });
  }
  return data as T;
}

export function fetchAdvisorPlatform(token: string): Promise<AdvisorPlatformSnapshot> {
  return platformFetch(token, '/api/admin/advisor/platform');
}

export function fetchAdvisorPlatformSettingsApi(token: string): Promise<AiPlatformSettingsSummary> {
  return platformFetch(token, '/api/admin/advisor/platform/settings');
}

export function refreshAdvisorPlatformContext(token: string): Promise<AdvisorPlatformSnapshot> {
  return platformFetch(token, '/api/admin/advisor/platform/context/refresh', { method: 'POST' });
}

export function generateBusinessStrategyApi(
  token: string,
  input: { businessArea: string; focusPrompt?: string; useGemini?: boolean }
): Promise<{ strategy: BusinessStrategyDoc; snapshot: AdvisorPlatformSnapshot }> {
  return platformFetch(
    token,
    '/api/admin/advisor/platform/strategies/generate',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
    ADMIN_AI_ACTION_TIMEOUT_MS
  );
}

export function updateBusinessStrategyApi(
  token: string,
  id: string,
  patch: Record<string, unknown>
): Promise<{ strategy: BusinessStrategyDoc; snapshot: AdvisorPlatformSnapshot }> {
  return platformFetch(token, `/api/admin/advisor/platform/strategies/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export function convertStrategyToPlanApi(
  token: string,
  id: string
): Promise<{ actionPlan: ActionPlanDoc; snapshot: AdvisorPlatformSnapshot }> {
  return platformFetch(token, `/api/admin/advisor/platform/strategies/${encodeURIComponent(id)}/to-plan`, {
    method: 'POST',
  });
}

export function createActionPlanApi(
  token: string,
  input: Record<string, unknown>
): Promise<{ actionPlan: ActionPlanDoc; snapshot: AdvisorPlatformSnapshot }> {
  return platformFetch(token, '/api/admin/advisor/platform/plans', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateActionPlanApi(
  token: string,
  id: string,
  patch: Record<string, unknown>
): Promise<{ actionPlan: ActionPlanDoc; snapshot: AdvisorPlatformSnapshot }> {
  return platformFetch(token, `/api/admin/advisor/platform/plans/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export function createCentralResearchApi(
  token: string,
  input: Record<string, unknown>
): Promise<{ entry: CentralResearchEntryDoc; snapshot: AdvisorPlatformSnapshot }> {
  return platformFetch(token, '/api/admin/advisor/platform/research', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function askAdvisorPlatformChatApi(
  token: string,
  input: {
    question: string;
    sessionId?: string;
    specialistRole: string;
    reportingPeriod: string;
    analysisType?: AdvisorAnalysisType;
    useGemini?: boolean;
  }
): Promise<{ session: AdvisorChatSession; reply: AdvisorChatMessage; snapshot: AdvisorPlatformSnapshot }> {
  return platformFetch(
    token,
    '/api/admin/advisor/platform/chat',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
    ADMIN_AI_ACTION_TIMEOUT_MS
  );
}

export function createProjectMemoryApi(
  token: string,
  input: Record<string, unknown>
): Promise<{ memory: ProjectMemoryDoc; snapshot: AdvisorPlatformSnapshot }> {
  return platformFetch(token, '/api/admin/advisor/platform/memory', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateProjectMemoryApi(
  token: string,
  id: string,
  patch: Record<string, unknown>
): Promise<{ memory: ProjectMemoryDoc; snapshot: AdvisorPlatformSnapshot }> {
  return platformFetch(token, `/api/admin/advisor/platform/memory/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export function validateRecommendationQualityApi(
  token: string,
  input: { title: string; whyRecommended?: string; actionText?: string; supportingEvidence?: string[] }
): Promise<RecommendationQualityAssessment> {
  return platformFetch(token, '/api/admin/advisor/platform/quality/validate', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function queuePlatformRecommendationApi(
  token: string,
  input: {
    sourceRef: string;
    title: string;
    summary: string;
    recommendedAction: string;
    priority: 'critical' | 'high' | 'medium';
    evidence: string[];
    specialistRole?: string;
    category?: 'Technical SEO' | 'Content Strategy' | 'UX & Conversion';
  }
): Promise<{
  proposal: { id: string; status: string };
  qualityAssessment: RecommendationQualityAssessment;
  snapshot: AdvisorPlatformSnapshot;
}> {
  return platformFetch(token, '/api/admin/advisor/platform/recommendations/queue', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function togglePlatformFeatureApi(
  token: string,
  featureId: string,
  enabled: boolean
): Promise<{ snapshot: AdvisorPlatformSnapshot }> {
  return platformFetch(token, `/api/admin/advisor/platform/features/${encodeURIComponent(featureId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ enabled }),
  });
}

export function runPlatformFeatureApi(
  token: string,
  featureId: string,
  options?: Record<string, unknown>
): Promise<{ featureId: string; summary: string; snapshot: AdvisorPlatformSnapshot }> {
  return platformFetch(
    token,
    `/api/admin/advisor/platform/features/${encodeURIComponent(featureId)}/run`,
    {
      method: 'POST',
      body: JSON.stringify(options || {}),
    },
    ADMIN_AI_ACTION_TIMEOUT_MS
  );
}

export async function exportPlatformReportApi(
  token: string,
  reportId: string,
  format: 'csv' | 'md'
): Promise<{ filename: string }> {
  if (isStaticAdminSession(token)) {
    throw createStaticModeAdvisorError('AI Report Export');
  }
  const res = await fetchWithAdminTimeout(
    `/api/admin/advisor/platform/reports/${encodeURIComponent(reportId)}/export?format=${format}`,
    {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    },
    ADMIN_DEFAULT_TIMEOUT_MS
  );
  if (res.status === 401) {
    throw new AdminUnauthorizedError('Your admin session expired. Please sign in again.');
  }
  if (!res.ok) {
    let msg = `Export failed (${res.status})`;
    try {
      const err = (await res.json()) as { error?: string };
      if (err.error) msg = err.error;
    } catch {
      // ignore non-JSON error
    }
    throw new AdminRequestError(msg, {
      code: res.status === 403 ? 'permission_denied' : res.status >= 500 ? 'server_error' : 'unknown',
      statusCode: res.status,
      recommendedAction: 'Confirm backend health and try exporting again.',
    });
  }
  const cd = res.headers.get('Content-Disposition') || '';
  const match = cd.match(/filename="([^"]+)"/);
  const filename = match?.[1] || `wpcarepoint-ai-report.${format}`;
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return { filename };
}
