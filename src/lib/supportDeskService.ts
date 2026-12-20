import { AdminUnauthorizedError } from './adminService';
import type {
  SupportAutomationRunResult,
  SupportDeskSnapshot,
  SupportKbArticleDoc,
  SupportReminderDoc,
  SupportReportAudience,
  SupportReportPayload,
  SupportReportType,
  SupportSlaConfig,
  SupportTicketDoc,
} from '../types/supportDesk';

async function supportFetch<T>(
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

export function fetchSupportOverview(token: string): Promise<SupportDeskSnapshot> {
  return supportFetch(token, '/api/admin/support/overview');
}

export function createSupportTicketApi(
  token: string,
  input: Record<string, unknown>
): Promise<{ ticket: SupportTicketDoc; snapshot: SupportDeskSnapshot }> {
  return supportFetch(token, '/api/admin/support/tickets', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateSupportTicketApi(
  token: string,
  id: string,
  input: Record<string, unknown>
): Promise<{ ticket: SupportTicketDoc; snapshot: SupportDeskSnapshot }> {
  return supportFetch(token, `/api/admin/support/tickets/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function archiveSupportTicketApi(
  token: string,
  id: string,
  archived: boolean
): Promise<{ ticket: SupportTicketDoc; snapshot: SupportDeskSnapshot }> {
  return supportFetch(token, `/api/admin/support/tickets/${encodeURIComponent(id)}/archive`, {
    method: 'POST',
    body: JSON.stringify({ archived }),
  });
}

export function addSupportTicketEntryApi(
  token: string,
  id: string,
  input: Record<string, unknown>
): Promise<{ ticket: SupportTicketDoc; snapshot: SupportDeskSnapshot }> {
  return supportFetch(token, `/api/admin/support/tickets/${encodeURIComponent(id)}/entries`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function createIncidentFromTicketApi(
  token: string,
  id: string
): Promise<{ ticket: SupportTicketDoc; incidentId: string; snapshot: SupportDeskSnapshot }> {
  return supportFetch(token, `/api/admin/support/tickets/${encodeURIComponent(id)}/create-incident`, {
    method: 'POST',
  });
}

export function createTaskFromTicketApi(
  token: string,
  id: string,
  dueDateIso?: string
): Promise<{ ticket: SupportTicketDoc; taskId: string; snapshot: SupportDeskSnapshot }> {
  return supportFetch(token, `/api/admin/support/tickets/${encodeURIComponent(id)}/create-task`, {
    method: 'POST',
    body: JSON.stringify({ dueDateIso }),
  });
}

export function createKbArticleApi(
  token: string,
  input: Record<string, unknown>
): Promise<{ article: SupportKbArticleDoc; snapshot: SupportDeskSnapshot }> {
  return supportFetch(token, '/api/admin/support/kb', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateKbArticleApi(
  token: string,
  id: string,
  input: Record<string, unknown>
): Promise<{ article: SupportKbArticleDoc; snapshot: SupportDeskSnapshot }> {
  return supportFetch(token, `/api/admin/support/kb/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function saveSupportSlaSettingsApi(
  token: string,
  slaConfig: SupportSlaConfig
): Promise<{ slaConfig: SupportSlaConfig; snapshot: SupportDeskSnapshot }> {
  return supportFetch(token, '/api/admin/support/settings', {
    method: 'PUT',
    body: JSON.stringify({ slaConfig }),
  });
}

export function runSupportAutomationApi(
  token: string
): Promise<{ result: SupportAutomationRunResult; snapshot: SupportDeskSnapshot }> {
  return supportFetch(token, '/api/admin/support/automation/run', { method: 'POST' });
}

export function acknowledgeSupportReminderApi(
  token: string,
  id: string
): Promise<{ reminder: SupportReminderDoc; snapshot: SupportDeskSnapshot }> {
  return supportFetch(token, `/api/admin/support/reminders/${encodeURIComponent(id)}/acknowledge`, {
    method: 'POST',
  });
}

export function generateSupportReportApi(
  token: string,
  params: {
    reportType: SupportReportType;
    audience: SupportReportAudience;
    subjectId?: string;
    startDate?: string;
    endDate?: string;
  }
): Promise<SupportReportPayload> {
  const qs = new URLSearchParams({
    reportType: params.reportType,
    audience: params.audience,
    format: 'json',
  });
  if (params.subjectId) qs.set('subjectId', params.subjectId);
  if (params.startDate) qs.set('startDate', params.startDate);
  if (params.endDate) qs.set('endDate', params.endDate);
  return supportFetch(token, `/api/admin/support/reports?${qs.toString()}`);
}

export async function downloadSupportReportCsvApi(
  token: string,
  params: {
    reportType: SupportReportType;
    audience: SupportReportAudience;
    subjectId?: string;
    startDate?: string;
    endDate?: string;
  }
): Promise<string> {
  const qs = new URLSearchParams({
    reportType: params.reportType,
    audience: params.audience,
    format: 'csv',
  });
  if (params.subjectId) qs.set('subjectId', params.subjectId);
  if (params.startDate) qs.set('startDate', params.startDate);
  if (params.endDate) qs.set('endDate', params.endDate);
  const res = await fetch(`/api/admin/support/reports?${qs.toString()}`, {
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
  const filename = match ? match[1] : `wpcarepoint-support-report-${new Date().toISOString().slice(0, 10)}.csv`;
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

export function queueSupportRecommendationApi(
  token: string,
  input: {
    recommendationId: string;
    title: string;
    kind: string;
    suggestedNextAction: string;
    priority: 'critical' | 'high' | 'medium';
    verifiedEvidence: string[];
    aiInterpretation: string;
    ticketId: string | null;
  }
): Promise<{ proposal: { id: string; status: string }; snapshot: SupportDeskSnapshot }> {
  return supportFetch(token, '/api/admin/support/recommendations/queue', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}
