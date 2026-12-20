import { AdminUnauthorizedError } from './adminService';
import type {
  CareAutomationRunResult,
  CareBackupRecordDoc,
  CareClientDoc,
  CareIncidentDoc,
  CareMaintenanceTaskDoc,
  CareMonitoringCheckRecord,
  CareOperationsStoreSnapshot,
  CarePlanConfig,
  CareReminderDoc,
  CareReportAudience,
  CareReportPeriod,
  CareReportScope,
  CareSecurityIssueDoc,
  CareServiceReportPayload,
  CareWebsiteDoc,
} from '../types/careOperations';

async function careFetch<T>(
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

export function fetchCareOverview(token: string): Promise<CareOperationsStoreSnapshot> {
  return careFetch<CareOperationsStoreSnapshot>(token, '/api/admin/care/overview');
}

export function saveCarePlans(
  token: string,
  plans: CarePlanConfig[]
): Promise<{ plans: CarePlanConfig[]; snapshot: CareOperationsStoreSnapshot }> {
  return careFetch(token, '/api/admin/care/plans', {
    method: 'PUT',
    body: JSON.stringify({ plans }),
  });
}

export function createCareClientApi(
  token: string,
  input: Record<string, unknown>
): Promise<{ client: CareClientDoc; snapshot: CareOperationsStoreSnapshot }> {
  return careFetch(token, '/api/admin/care/clients', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateCareClientApi(
  token: string,
  id: string,
  input: Record<string, unknown>
): Promise<{ client: CareClientDoc; snapshot: CareOperationsStoreSnapshot }> {
  return careFetch(token, `/api/admin/care/clients/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function archiveCareClientApi(
  token: string,
  id: string,
  archived: boolean
): Promise<{ client: CareClientDoc; snapshot: CareOperationsStoreSnapshot }> {
  return careFetch(token, `/api/admin/care/clients/${encodeURIComponent(id)}/archive`, {
    method: 'POST',
    body: JSON.stringify({ archived }),
  });
}

export function createCareWebsiteApi(
  token: string,
  input: Record<string, unknown>
): Promise<{ website: CareWebsiteDoc; snapshot: CareOperationsStoreSnapshot }> {
  return careFetch(token, '/api/admin/care/websites', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateCareWebsiteApi(
  token: string,
  id: string,
  input: Record<string, unknown>
): Promise<{ website: CareWebsiteDoc; snapshot: CareOperationsStoreSnapshot }> {
  return careFetch(token, `/api/admin/care/websites/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function archiveCareWebsiteApi(
  token: string,
  id: string,
  archived: boolean
): Promise<{ website: CareWebsiteDoc; snapshot: CareOperationsStoreSnapshot }> {
  return careFetch(token, `/api/admin/care/websites/${encodeURIComponent(id)}/archive`, {
    method: 'POST',
    body: JSON.stringify({ archived }),
  });
}

export function runCareWebsiteCheckApi(
  token: string,
  websiteId: string
): Promise<{ check: CareMonitoringCheckRecord; snapshot: CareOperationsStoreSnapshot }> {
  return careFetch(token, `/api/admin/care/websites/${encodeURIComponent(websiteId)}/check`, {
    method: 'POST',
  });
}

export function createCareTaskApi(
  token: string,
  input: Record<string, unknown>
): Promise<{ task: CareMaintenanceTaskDoc; snapshot: CareOperationsStoreSnapshot }> {
  return careFetch(token, '/api/admin/care/tasks', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateCareTaskApi(
  token: string,
  id: string,
  input: Record<string, unknown>
): Promise<{ task: CareMaintenanceTaskDoc; snapshot: CareOperationsStoreSnapshot }> {
  return careFetch(token, `/api/admin/care/tasks/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function completeCareTaskApi(
  token: string,
  id: string,
  note: string
): Promise<{ task: CareMaintenanceTaskDoc; snapshot: CareOperationsStoreSnapshot }> {
  return careFetch(token, `/api/admin/care/tasks/${encodeURIComponent(id)}/complete`, {
    method: 'POST',
    body: JSON.stringify({ note }),
  });
}

export function rescheduleCareTaskApi(
  token: string,
  id: string,
  dueDateIso: string,
  reason: string
): Promise<{ task: CareMaintenanceTaskDoc; snapshot: CareOperationsStoreSnapshot }> {
  return careFetch(token, `/api/admin/care/tasks/${encodeURIComponent(id)}/reschedule`, {
    method: 'POST',
    body: JSON.stringify({ dueDateIso, reason }),
  });
}

export function createCareBackupApi(
  token: string,
  input: Record<string, unknown>
): Promise<{ backup: CareBackupRecordDoc; snapshot: CareOperationsStoreSnapshot }> {
  return careFetch(token, '/api/admin/care/backups', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateCareBackupApi(
  token: string,
  id: string,
  input: Record<string, unknown>
): Promise<{ backup: CareBackupRecordDoc; snapshot: CareOperationsStoreSnapshot }> {
  return careFetch(token, `/api/admin/care/backups/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function createCareSecurityIssueApi(
  token: string,
  input: Record<string, unknown>
): Promise<{ issue: CareSecurityIssueDoc; snapshot: CareOperationsStoreSnapshot }> {
  return careFetch(token, '/api/admin/care/security-issues', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateCareSecurityIssueApi(
  token: string,
  id: string,
  input: Record<string, unknown>
): Promise<{ issue: CareSecurityIssueDoc; snapshot: CareOperationsStoreSnapshot }> {
  return careFetch(token, `/api/admin/care/security-issues/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function createCareIncidentApi(
  token: string,
  input: Record<string, unknown>
): Promise<{ incident: CareIncidentDoc; snapshot: CareOperationsStoreSnapshot }> {
  return careFetch(token, '/api/admin/care/incidents', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateCareIncidentApi(
  token: string,
  id: string,
  input: Record<string, unknown>
): Promise<{ incident: CareIncidentDoc; snapshot: CareOperationsStoreSnapshot }> {
  return careFetch(token, `/api/admin/care/incidents/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function addCareIncidentNoteApi(
  token: string,
  id: string,
  message: string,
  internalOnly: boolean
): Promise<{ incident: CareIncidentDoc; snapshot: CareOperationsStoreSnapshot }> {
  return careFetch(token, `/api/admin/care/incidents/${encodeURIComponent(id)}/notes`, {
    method: 'POST',
    body: JSON.stringify({ message, internalOnly }),
  });
}

export function generateCareReportApi(
  token: string,
  params: {
    scope: CareReportScope;
    id: string;
    audience: CareReportAudience;
    period: CareReportPeriod;
    startDate?: string;
    endDate?: string;
  }
): Promise<CareServiceReportPayload> {
  const qs = new URLSearchParams({
    scope: params.scope,
    id: params.id,
    audience: params.audience,
    period: params.period,
    format: 'json',
  });
  if (params.startDate) qs.set('startDate', params.startDate);
  if (params.endDate) qs.set('endDate', params.endDate);
  return careFetch<CareServiceReportPayload>(token, `/api/admin/care/reports?${qs.toString()}`);
}

export async function downloadCareReportCsvApi(
  token: string,
  params: {
    scope: CareReportScope;
    id: string;
    audience: CareReportAudience;
    period: CareReportPeriod;
    startDate?: string;
    endDate?: string;
  }
): Promise<string> {
  const qs = new URLSearchParams({
    scope: params.scope,
    id: params.id,
    audience: params.audience,
    period: params.period,
    format: 'csv',
  });
  if (params.startDate) qs.set('startDate', params.startDate);
  if (params.endDate) qs.set('endDate', params.endDate);

  const res = await fetch(`/api/admin/care/reports?${qs.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (res.status === 401) {
    throw new AdminUnauthorizedError('Your admin session has expired. Please sign in again.');
  }
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || `CSV export failed (HTTP ${res.status}).`);
  }
  const cd = res.headers.get('Content-Disposition') || '';
  const match = cd.match(/filename="([^"]+)"/);
  const filename = match ? match[1] : `wpcarepoint-care-report-${new Date().toISOString().slice(0, 10)}.csv`;
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  return filename;
}

export function runCareAutomationApi(
  token: string
): Promise<{ result: CareAutomationRunResult; snapshot: CareOperationsStoreSnapshot }> {
  return careFetch(token, '/api/admin/care/automation/run', { method: 'POST' });
}

export function acknowledgeCareReminderApi(
  token: string,
  id: string
): Promise<{ reminder: CareReminderDoc; snapshot: CareOperationsStoreSnapshot }> {
  return careFetch(token, `/api/admin/care/reminders/${encodeURIComponent(id)}/acknowledge`, {
    method: 'POST',
  });
}

export function queueCareRecommendationApi(
  token: string,
  input: {
    recommendationId: string;
    title: string;
    websiteName: string;
    category: string;
    suggestedAction: string;
    priority: 'critical' | 'high' | 'medium';
    verifiedEvidence: string[];
    aiInterpretation: string;
  }
): Promise<{ proposal: { id: string; status: string }; snapshot: CareOperationsStoreSnapshot }> {
  return careFetch(token, '/api/admin/care/recommendations/queue', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}
