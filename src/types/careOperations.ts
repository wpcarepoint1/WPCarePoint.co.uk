export type CareHealthStatus =
  | 'Healthy'
  | 'Needs Attention'
  | 'Maintenance Due'
  | 'Critical'
  | 'Monitoring Unavailable'
  | 'Not Yet Checked';

export type CareClientSubscriptionStatus =
  | 'active'
  | 'paused'
  | 'onboarding'
  | 'archived';

export type CareWebsiteType =
  | 'wordpress_business'
  | 'woocommerce_store'
  | 'wordpress_blog'
  | 'landing_page'
  | 'other_wordpress';

export type CareMaintenanceFrequency =
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'custom'
  | 'one_time'
  | 'manual';

export type CareMaintenanceTaskStatus =
  | 'upcoming'
  | 'overdue'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'rescheduled';

export type CareBackupStatus =
  | 'Completed'
  | 'Verified'
  | 'Pending Verification'
  | 'Failed'
  | 'Not Configured'
  | 'Unknown';

export type CareBackupEvidenceSource =
  | 'manual_record'
  | 'provider_reported'
  | 'independently_verified';

export type CareSecuritySeverity =
  | 'Informational'
  | 'Low'
  | 'Medium'
  | 'High'
  | 'Critical';

export type CareSecurityIssueStatus =
  | 'open'
  | 'investigating'
  | 'mitigated'
  | 'resolved'
  | 'accepted_risk';

export type CareIncidentType =
  | 'downtime'
  | 'slow_performance'
  | 'ssl_issue'
  | 'plugin_conflict'
  | 'security_alert'
  | 'backup_failure'
  | 'content_error'
  | 'other';

export type CareIncidentStatus =
  | 'New'
  | 'Investigating'
  | 'Waiting'
  | 'In Progress'
  | 'Resolved'
  | 'Closed';

export type CarePriority = 'low' | 'medium' | 'high' | 'critical';

export type CareCheckErrorClassification =
  | 'none'
  | 'timeout'
  | 'dns_error'
  | 'tls_error'
  | 'private_blocked'
  | 'redirect_blocked'
  | 'http_error'
  | 'network_unavailable'
  | 'monitoring_unavailable';

export type CareReportScope = 'website' | 'client';
export type CareReportAudience = 'internal' | 'client';
export type CareReportPeriod = '7d' | '30d' | '90d' | 'all' | 'custom';

export interface CarePlanConfig {
  id: string;
  label: string;
  description: string;
  defaultFrequency: CareMaintenanceFrequency;
  defaultChecklist: string[];
  internalNote: string;
  enabled: boolean;
}

export interface CareClientDoc {
  id: string;
  name: string;
  companyName: string;
  primaryContactName: string;
  primaryContactEmail: string;
  subscriptionStatus: CareClientSubscriptionStatus;
  maintenancePlanId: string;
  internalNotes: string;
  archived: boolean;
  archivedAtIso: string | null;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface CareWebsiteDoc {
  id: string;
  clientId: string;
  name: string;
  url: string;
  normalizedUrl: string;
  domain: string;
  websiteType: CareWebsiteType;
  maintenancePlanId: string;
  hostingProvider: string;
  monitoringEnabled: boolean;
  priority: CarePriority;
  wordpressVersionNote: string;
  phpVersionNote: string;
  internalNotes: string;
  archived: boolean;
  archivedAtIso: string | null;
  healthStatus: CareHealthStatus;
  lastCheckedAtIso: string | null;
  lastHttpStatus: number | null;
  lastResponseTimeMs: number | null;
  lastSslValid: boolean | null;
  lastSslExpiresAtIso: string | null;
  lastSslDaysRemaining: number | null;
  lastCheckErrorClass: CareCheckErrorClassification;
  lastCheckNote: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface CareRedirectHop {
  fromUrl: string;
  toUrl: string;
  statusCode: number;
}

export interface CareMonitoringCheckRecord {
  id: string;
  websiteId: string;
  clientId: string;
  checkedAtIso: string;
  category: 'availability_ssl_basic';
  result: CareHealthStatus;
  completionStatus: 'completed' | 'partial' | 'unavailable' | 'blocked';
  monitoringSource: 'read_only_http_tls_probe';
  statusCode: number | null;
  responseTimeMs: number | null;
  httpsAvailable: boolean | null;
  sslValid: boolean | null;
  sslExpiresAtIso: string | null;
  sslDaysRemaining: number | null;
  sslIssuer: string | null;
  redirectChain: CareRedirectHop[];
  finalUrl: string | null;
  accessibilityOk: boolean | null;
  titleSnippet: string | null;
  consistencyNote: string;
  errorClassification: CareCheckErrorClassification;
  errorMessage: string | null;
}

export interface CareMaintenanceChecklistItem {
  id: string;
  label: string;
  completed: boolean;
  completedAtIso: string | null;
  note: string;
}

export interface CareMaintenanceTaskDoc {
  id: string;
  websiteId: string;
  clientId: string;
  planId: string;
  title: string;
  description: string;
  frequency: CareMaintenanceFrequency;
  customIntervalDays: number | null;
  dueDateIso: string;
  status: CareMaintenanceTaskStatus;
  priority: CarePriority;
  assignedAdmin: string;
  checklist: CareMaintenanceChecklistItem[];
  internalNotes: string;
  clientVisibleSummary: string;
  completedAtIso: string | null;
  completedBy: string | null;
  rescheduledFromIso: string | null;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface CareBackupRecordDoc {
  id: string;
  websiteId: string;
  clientId: string;
  recordedAtIso: string;
  backupDateIso: string;
  status: CareBackupStatus;
  evidenceSource: CareBackupEvidenceSource;
  storageLocationRef: string;
  backupType: 'full' | 'database' | 'files' | 'provider_snapshot' | 'unknown';
  verifiedBy: string | null;
  verifiedAtIso: string | null;
  internalNotes: string;
  clientVisibleNote: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface CareSecurityIssueDoc {
  id: string;
  websiteId: string;
  clientId: string;
  title: string;
  severity: CareSecuritySeverity;
  status: CareSecurityIssueStatus;
  description: string;
  remediationNote: string;
  evidenceSource: string;
  detectedAtIso: string;
  resolvedAtIso: string | null;
  internalNotes: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface CareIncidentTimelineEntry {
  id: string;
  atIso: string;
  actor: string;
  type: 'created' | 'status_change' | 'note' | 'linked_task';
  fromStatus?: CareIncidentStatus;
  toStatus?: CareIncidentStatus;
  message: string;
  internalOnly: boolean;
}

export interface CareIncidentDoc {
  id: string;
  websiteId: string;
  clientId: string;
  title: string;
  type: CareIncidentType;
  status: CareIncidentStatus;
  severity: CareSecuritySeverity;
  priority: CarePriority;
  description: string;
  relatedTaskId: string | null;
  assignedAdmin: string;
  resolutionSummary: string;
  duplicateWarning: string | null;
  timeline: CareIncidentTimelineEntry[];
  createdAtIso: string;
  updatedAtIso: string;
  resolvedAtIso: string | null;
}

export interface CareActivityEventDoc {
  id: string;
  atIso: string;
  actor: string;
  entityType:
    | 'client'
    | 'website'
    | 'health_check'
    | 'task'
    | 'backup'
    | 'security_issue'
    | 'incident'
    | 'plan'
    | 'automation'
    | 'report'
    | 'recommendation';
  entityId: string;
  clientId: string | null;
  websiteId: string | null;
  action: string;
  summary: string;
  internalOnly: boolean;
}

export interface CareReminderDoc {
  id: string;
  dedupeKey: string;
  category:
    | 'overdue_task'
    | 'unresolved_incident'
    | 'stale_health_check'
    | 'missing_backup_verification'
    | 'expiring_ssl'
    | 'open_security_issue';
  severity: CarePriority;
  websiteId: string | null;
  clientId: string | null;
  title: string;
  message: string;
  detectedAtIso: string;
  acknowledged: boolean;
  acknowledgedAtIso: string | null;
  acknowledgedBy: string | null;
}

export interface CareAiRecommendation {
  id: string;
  websiteId: string | null;
  websiteName: string;
  title: string;
  category:
    | 'health_monitoring'
    | 'maintenance'
    | 'backups'
    | 'security'
    | 'incidents'
    | 'reporting';
  priority: 'critical' | 'high' | 'medium';
  confidence: 'High' | 'Medium' | 'Low';
  verifiedEvidence: string[];
  aiInterpretation: string;
  suggestedAction: string;
  dataFreshnessIso: string | null;
  createdAtIso: string;
  alreadyInQueue: boolean;
  linkedProposalId: string | null;
}

export interface CareAutomationRunResult {
  ranAtIso: string;
  actor: string;
  overdueTasksDetected: number;
  unresolvedIncidentsDetected: number;
  staleHealthChecksDetected: number;
  missingBackupVerificationsDetected: number;
  expiringSslDetected: number;
  openSecurityIssuesDetected: number;
  newRemindersCreated: number;
  duplicatesSkipped: number;
  summary: string;
}

export interface CareBiAggregateMetrics {
  activeClients: number;
  activeWebsites: number;
  archivedWebsites: number;
  healthyWebsites: number;
  needsAttentionWebsites: number;
  criticalWebsites: number;
  monitoringUnavailableWebsites: number;
  notYetCheckedWebsites: number;
  overdueTasks: number;
  upcomingTasks: number;
  completedTasks: number;
  openIncidents: number;
  criticalOrHighOpenIncidents: number;
  verifiedBackups: number;
  pendingOrManualBackups: number;
  openSecurityIssues: number;
  activeReminders: number;
  lastAutomationRunAtIso: string | null;
  lastHealthCheckAtIso: string | null;
}

export interface CareOperationsSummary {
  generatedAtIso: string;
  metrics: CareBiAggregateMetrics;
  statusBreakdown: Array<{ status: CareHealthStatus; count: number }>;
  securityNotice: string;
  backupNotice: string;
  monitoringNotice: string;
}

export interface CareOperationsStoreSnapshot {
  version: number;
  plans: CarePlanConfig[];
  clients: CareClientDoc[];
  websites: CareWebsiteDoc[];
  checks: CareMonitoringCheckRecord[];
  tasks: CareMaintenanceTaskDoc[];
  backups: CareBackupRecordDoc[];
  securityIssues: CareSecurityIssueDoc[];
  incidents: CareIncidentDoc[];
  reminders: CareReminderDoc[];
  activityLog: CareActivityEventDoc[];
  lastAutomationRun: CareAutomationRunResult | null;
  summary: CareOperationsSummary;
  recommendations: CareAiRecommendation[];
}

export interface CareServiceReportSection {
  id: string;
  heading: string;
  summary: string;
  rows: Array<{ label: string; value: string; note?: string }>;
}

export interface CareServiceReportPayload {
  reportId: string;
  scope: CareReportScope;
  audience: CareReportAudience;
  subjectId: string;
  subjectName: string;
  periodPreset: CareReportPeriod;
  periodLabel: string;
  startDateIso: string | null;
  endDateIso: string | null;
  generatedAtIso: string;
  sections: CareServiceReportSection[];
  privacyNotice: string;
  limitations: string[];
}
