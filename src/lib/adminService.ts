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

export type AdminAuthMode = 'env' | 'claimed' | 'setup-required';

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

export class AdminUnauthorizedError extends Error {
  constructor(message = 'Your admin session expired. Enter your password again.') {
    super(message);
    this.name = 'AdminUnauthorizedError';
  }
}

export class AdminBackendUnavailableError extends Error {
  constructor(
    message = 'Admin workspace backend endpoints (/api/admin/*) are not reachable on this server.'
  ) {
    super(message);
    this.name = 'AdminBackendUnavailableError';
  }
}

async function requestAdminJson<T>(
  url: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    token?: string | null;
    body?: unknown;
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

  const res = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new AdminBackendUnavailableError();
  }

  const payload = (await res.json()) as T & { error?: string };
  if (res.status === 401) {
    throw new AdminUnauthorizedError(
      payload.error || 'Your admin session has expired. Enter your password again.'
    );
  }
  if (!res.ok) {
    throw new Error(payload.error || `Request failed with HTTP ${res.status}.`);
  }
  return payload;
}

export async function fetchAdminAuthStatus(): Promise<AdminAuthStatusResponse> {
  return requestAdminJson<AdminAuthStatusResponse>('/api/admin/auth/status');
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
  password: string
): Promise<AdminSessionPayload> {
  return requestAdminJson<AdminSessionPayload>('/api/admin/auth/login', {
    method: 'POST',
    body: { password },
  });
}

export async function changeAdminPassword(
  token: string,
  currentPassword: string,
  newPassword: string
): Promise<AdminSessionPayload> {
  return requestAdminJson<AdminSessionPayload>('/api/admin/auth/change-password', {
    method: 'POST',
    token,
    body: { currentPassword, newPassword },
  });
}

export async function logoutAdminSession(token: string): Promise<void> {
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
  return requestAdminJson<AdminWorkspaceSnapshot>('/api/admin/workspace', {
    token,
  });
}

export async function seedDefaultSiteData(
  token: string
): Promise<AdminWorkspaceSnapshot> {
  return requestAdminJson<AdminWorkspaceSnapshot>('/api/admin/seed-defaults', {
    method: 'POST',
    token,
  });
}

export async function saveSiteSettings(
  token: string,
  input: Omit<SiteSettingsDoc, 'updatedAt' | 'updatedBy'>
): Promise<SiteSettingsDoc> {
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
  await requestAdminJson<{ ok: boolean }>(
    `/api/admin/leads/${encodeURIComponent(id)}`,
    { method: 'DELETE', token }
  );
}

export async function savePageSeo(
  token: string,
  input: Omit<PageSeoDoc, 'id' | 'updatedAt' | 'updatedBy'>
): Promise<PageSeoDoc> {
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
  await requestAdminJson<{ ok: boolean }>(
    `/api/admin/seo-pages/${encodeURIComponent(id)}`,
    { method: 'DELETE', token }
  );
}

export async function saveBlogArticle(
  token: string,
  existingId: string | null,
  input: Omit<BlogArticleDoc, 'id' | 'updatedAt' | 'updatedBy'>
): Promise<BlogArticleDoc> {
  return requestAdminJson<BlogArticleDoc>('/api/admin/blog-posts', {
    method: 'POST',
    token,
    body: { ...(existingId ? { existingId } : {}), ...input },
  });
}

export async function deleteBlogArticle(
  token: string,
  id: string
): Promise<void> {
  await requestAdminJson<{ ok: boolean }>(
    `/api/admin/blog-posts/${encodeURIComponent(id)}`,
    { method: 'DELETE', token }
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
