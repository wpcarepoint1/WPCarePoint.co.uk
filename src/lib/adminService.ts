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

  let res: Response;
  try {
    res = await fetch(url, {
      method: options.method || 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new AdminBackendUnavailableError();
  }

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

export async function saveBlogArticle(
  token: string,
  existingId: string | null,
  input: Omit<BlogArticleDoc, 'id' | 'updatedAt' | 'updatedBy'>
): Promise<BlogArticleDoc> {
  if (isStaticAdminSession(token)) {
    return saveStaticBlogArticle(existingId, input);
  }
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
  if (isStaticAdminSession(token)) {
    deleteStaticBlogArticle(id);
    return;
  }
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

export async function loadAiAdvisorSnapshot(
  token: string
): Promise<import('../types/aiAdvisor').AiAdvisorStoreSnapshot> {
  if (isStaticAdminSession(token)) {
    throw new AdminBackendUnavailableError(
      'AI Advisor (Python 3.11 + C++17 + Gemini 4) requires the full-stack Node.js server.'
    );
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
