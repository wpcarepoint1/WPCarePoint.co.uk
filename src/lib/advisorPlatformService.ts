import { AdminUnauthorizedError } from './adminService';
import type {
  ActionPlanDoc,
  AdvisorChatMessage,
  AdvisorChatSession,
  AdvisorPlatformSnapshot,
  BusinessStrategyDoc,
  CentralResearchEntryDoc,
  ProjectMemoryDoc,
  RecommendationQualityAssessment,
} from '../types/advisorPlatform';

async function platformFetch<T>(
  token: string,
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...((options.headers as Record<string, string> | undefined) ?? {}),
  };
  const res = await fetch(url, { ...options, headers, cache: 'no-store' });
  if (res.status === 401) {
    throw new AdminUnauthorizedError('Your admin session has expired. Please sign in again.');
  }
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const errMsg =
      data && typeof data === 'object' && 'error' in data && typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Request failed (HTTP ${res.status}).`;
    throw new Error(errMsg);
  }
  return data as T;
}

export function fetchAdvisorPlatform(token: string): Promise<AdvisorPlatformSnapshot> {
  return platformFetch(token, '/api/admin/advisor/platform');
}

export function refreshAdvisorPlatformContext(token: string): Promise<AdvisorPlatformSnapshot> {
  return platformFetch(token, '/api/admin/advisor/platform/context/refresh', { method: 'POST' });
}

export function generateBusinessStrategyApi(
  token: string,
  input: { businessArea: string; focusPrompt?: string; useGemini?: boolean }
): Promise<{ strategy: BusinessStrategyDoc; snapshot: AdvisorPlatformSnapshot }> {
  return platformFetch(token, '/api/admin/advisor/platform/strategies/generate', {
    method: 'POST',
    body: JSON.stringify(input),
  });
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
    useGemini?: boolean;
  }
): Promise<{ session: AdvisorChatSession; reply: AdvisorChatMessage; snapshot: AdvisorPlatformSnapshot }> {
  return platformFetch(token, '/api/admin/advisor/platform/chat', {
    method: 'POST',
    body: JSON.stringify(input),
  });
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
  return platformFetch(token, `/api/admin/advisor/platform/features/${encodeURIComponent(featureId)}/run`, {
    method: 'POST',
    body: JSON.stringify(options || {}),
  });
}

export async function exportPlatformReportApi(
  token: string,
  reportId: string,
  format: 'csv' | 'md'
): Promise<{ filename: string }> {
  const res = await fetch(
    `/api/admin/advisor/platform/reports/${encodeURIComponent(reportId)}/export?format=${format}`,
    {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    }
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
    throw new Error(msg);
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
