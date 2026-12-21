import {
  ADMIN_DEFAULT_TIMEOUT_MS,
  AdminBackendUnavailableError,
  AdminRequestError,
  AdminUnauthorizedError,
  createStaticModeAdvisorError,
  fetchWithAdminTimeout,
  isStaticAdminSession,
} from './adminService';
import type { AdvisorPlatformSnapshot } from '../types/advisorPlatform';
import type { AiAdvisorStoreSnapshot } from '../types/aiAdvisor';
import type {
  AiOperationsSnapshot,
  OperationsJobRecord,
  OperationsWorkflowType,
  RecurringScheduleId,
  RecurringScheduleRecord,
} from '../types/aiOperations';

async function operationsFetch<T>(
  token: string,
  url: string,
  options: RequestInit = {},
  timeoutMs = ADMIN_DEFAULT_TIMEOUT_MS
): Promise<T> {
  if (isStaticAdminSession(token)) {
    throw createStaticModeAdvisorError('AI Operations Centre');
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
        ? 'This host returned a web page instead of the AI Operations API (no Node.js/Express backend detected).'
        : `Invalid AI Operations response format (HTTP ${res.status}).`,
      {
        code: res.status === 404 && looksLikeHtml ? 'static_host_no_backend' : 'invalid_response',
        statusCode: res.status,
        detail: `${method} ${url} returned HTTP ${res.status} (${contentType || 'unknown content-type'}).`,
        recommendedAction: 'Open /69admin on your full-stack Node.js/Express server.',
      }
    );
  }
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new AdminBackendUnavailableError('Received malformed JSON from the AI Operations API.', {
      code: 'invalid_response',
      statusCode: res.status,
      detail: `${method} ${url} returned invalid JSON.`,
      recommendedAction: 'Refresh backend health and retry connecting.',
    });
  }
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    throw new AdminBackendUnavailableError('Received an unexpected empty or invalid response from AI Operations.', {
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
            : res.status >= 500
              ? 'server_error'
              : 'unknown',
      statusCode: res.status,
      detail: `${method} ${url} returned HTTP ${res.status}.`,
      recommendedAction:
        res.status === 429
          ? 'Wait briefly before queueing another operations batch.'
          : 'Check input values or backend health and retry.',
    });
  }
  return data as T;
}

export function fetchAiOperations(token: string): Promise<AiOperationsSnapshot> {
  return operationsFetch(token, '/api/admin/advisor/operations');
}

export function activateAllReadyFeaturesApi(token: string): Promise<{
  activated: string[];
  skippedConfigRequired: string[];
  skippedUnavailable: string[];
  operations: AiOperationsSnapshot;
  platformSnapshot?: AdvisorPlatformSnapshot;
}> {
  return operationsFetch(token, '/api/admin/advisor/operations/features/activate-ready', {
    method: 'POST',
  });
}

export function runAllAvailableFeaturesApi(token: string): Promise<{
  queuedCount: number;
  skipped: Array<{ id: string; reason: string }>;
  operations: AiOperationsSnapshot;
}> {
  return operationsFetch(token, '/api/admin/advisor/operations/features/run-all', {
    method: 'POST',
  });
}

export function enqueueOperationsWorkflowApi(
  token: string,
  workflowType: OperationsWorkflowType,
  options?: Record<string, unknown>
): Promise<{
  job: OperationsJobRecord;
  deduplicated: boolean;
  operations: AiOperationsSnapshot;
}> {
  return operationsFetch(token, '/api/admin/advisor/operations/workflows/run', {
    method: 'POST',
    body: JSON.stringify({ workflowType, options: options || {} }),
  });
}

export function cancelOperationsJobApi(
  token: string,
  jobId: string
): Promise<{ job: OperationsJobRecord; operations: AiOperationsSnapshot }> {
  return operationsFetch(token, `/api/admin/advisor/operations/jobs/${encodeURIComponent(jobId)}/cancel`, {
    method: 'POST',
  });
}

export function retryOperationsJobApi(
  token: string,
  jobId: string
): Promise<{ job: OperationsJobRecord; operations: AiOperationsSnapshot }> {
  return operationsFetch(token, `/api/admin/advisor/operations/jobs/${encodeURIComponent(jobId)}/retry`, {
    method: 'POST',
  });
}

export function updateOperationsScheduleApi(
  token: string,
  scheduleId: RecurringScheduleId,
  patch: { enabled?: boolean; paused?: boolean; intervalHours?: number }
): Promise<{ schedule: RecurringScheduleRecord; operations: AiOperationsSnapshot }> {
  return operationsFetch(token, `/api/admin/advisor/operations/schedules/${encodeURIComponent(scheduleId)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export function runOperationsScheduleNowApi(
  token: string,
  scheduleId: RecurringScheduleId
): Promise<{ job: OperationsJobRecord; operations: AiOperationsSnapshot }> {
  return operationsFetch(token, `/api/admin/advisor/operations/schedules/${encodeURIComponent(scheduleId)}/run`, {
    method: 'POST',
  });
}

export function upsertOperationsCompetitorApi(
  token: string,
  input: { url: string; label?: string; focusServices?: string; notes?: string }
): Promise<{
  operations: AiOperationsSnapshot;
  advisorSnapshot?: AiAdvisorStoreSnapshot;
}> {
  return operationsFetch(token, '/api/admin/advisor/operations/competitors', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function removeOperationsCompetitorApi(
  token: string,
  url: string
): Promise<{
  operations: AiOperationsSnapshot;
  advisorSnapshot?: AiAdvisorStoreSnapshot;
}> {
  return operationsFetch(token, '/api/admin/advisor/operations/competitors', {
    method: 'DELETE',
    body: JSON.stringify({ url }),
  });
}

export function queueOperationsRecommendationApi(
  token: string,
  input: {
    sourceRef: string;
    title: string;
    summary: string;
    recommendedAction: string;
    priority: 'critical' | 'high' | 'medium';
    evidence: string[];
    category?: 'Technical SEO' | 'Content Strategy' | 'UX & Conversion';
  }
): Promise<{
  proposal: { id: string; status: string };
  advisorSnapshot?: AiAdvisorStoreSnapshot;
  operations: AiOperationsSnapshot;
}> {
  return operationsFetch(token, '/api/admin/advisor/operations/recommendations/queue', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}
