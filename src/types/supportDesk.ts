export type SupportTicketCategory =
  | 'WordPress Technical Support'
  | 'Website Error'
  | 'Website Maintenance'
  | 'Website Speed'
  | 'WordPress Security'
  | 'WooCommerce Support'
  | 'Plugin Issue'
  | 'Theme Issue'
  | 'Website Migration'
  | 'Website Redesign'
  | 'Website Content'
  | 'SEO Support'
  | 'Backup & Recovery Enquiry'
  | 'General Enquiry'
  | 'Billing or Service Plan Enquiry'
  | 'Other';

export type SupportTicketPriority =
  | 'Low'
  | 'Normal'
  | 'High'
  | 'Urgent'
  | 'Critical';

export type SupportTicketStatus =
  | 'New'
  | 'Open'
  | 'Assigned'
  | 'In Progress'
  | 'Waiting for Client'
  | 'Waiting for Internal Team'
  | 'Escalated'
  | 'Resolved'
  | 'Closed';

export type SupportRequestSource =
  | 'Email'
  | 'WhatsApp'
  | 'Existing Client'
  | 'Website Enquiry'
  | 'Phone'
  | 'Internal Team'
  | 'Manual Entry'
  | 'Unknown';

export type SupportTimelineEntryType =
  | 'created'
  | 'internal_note'
  | 'client_message_record'
  | 'support_response_record'
  | 'investigation_update'
  | 'status_change'
  | 'assignment_change'
  | 'priority_change'
  | 'linked_record'
  | 'resolution_update';

export type SupportEntryVisibility = 'internal_only' | 'client_communication_record';

export type SupportKbStatus = 'Draft' | 'Published internally' | 'Archived';

export type SupportReportType =
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'custom'
  | 'client_internal'
  | 'website_technical'
  | 'priority_category'
  | 'resolution_activity';

export type SupportReportAudience = 'internal' | 'client';

export interface SupportTimelineEntry {
  id: string;
  atIso: string;
  actor: string;
  type: SupportTimelineEntryType;
  visibility: SupportEntryVisibility;
  message: string;
  fromValue?: string;
  toValue?: string;
}

export interface SupportStatusHistoryEntry {
  id: string;
  atIso: string;
  actor: string;
  fromStatus: SupportTicketStatus | null;
  toStatus: SupportTicketStatus;
  note: string;
}

export interface SupportSlaPriorityRule {
  firstResponseMinutes: number;
  resolutionMinutes: number;
}

export interface SupportSlaConfig {
  timezone: string;
  workingDays: number[]; // 0=Sun..6=Sat
  businessStartHour: number; // 0..23
  businessEndHour: number; // 1..24
  nonWorkingDates: string[]; // YYYY-MM-DD
  pauseOnWaitingClient: boolean;
  escalationThresholdPercent: number; // e.g., 80
  staleTicketHours: number; // e.g., 48
  priorityTargets: Record<SupportTicketPriority, SupportSlaPriorityRule>;
  internalNotice: string;
}

export interface SupportTicketSlaMetrics {
  configuredFirstResponseMinutes: number;
  configuredResolutionMinutes: number;
  actualElapsedMinutes: number;
  businessElapsedMinutes: number;
  timeSinceLastUpdateMinutes: number;
  firstResponseTimeMinutes: number | null;
  resolutionTimeMinutes: number | null;
  responseRemainingMinutes: number | null;
  resolutionRemainingMinutes: number | null;
  responseOverdue: boolean;
  resolutionOverdue: boolean;
  escalationThresholdReached: boolean;
  waitingPausedNote: string;
  disclaimer: string;
}

export interface SupportTicketDoc {
  id: string; // e.g., SUP-2026-0001
  subject: string;
  description: string;
  category: SupportTicketCategory;
  priority: SupportTicketPriority;
  status: SupportTicketStatus;
  source: SupportRequestSource;
  clientId: string | null;
  websiteId: string | null;
  maintenancePlanId: string | null;
  requesterName: string;
  requesterEmail: string;
  assignedAdmin: string | null;
  dueDateIso: string | null;
  resolutionSummary: string;
  internalNotesSummary: string;
  relatedIncidentId: string | null;
  relatedTaskId: string | null;
  referencedKbIds: string[];
  firstResponseAtIso: string | null;
  resolvedAtIso: string | null;
  closedAtIso: string | null;
  archived: boolean;
  archivedAtIso: string | null;
  timeline: SupportTimelineEntry[];
  statusHistory: SupportStatusHistoryEntry[];
  createdAtIso: string;
  updatedAtIso: string;
  sla?: SupportTicketSlaMetrics;
}

export interface SupportKbArticleDoc {
  id: string;
  title: string;
  category: SupportTicketCategory;
  problemDescription: string;
  troubleshootingSteps: string;
  recommendedResolution: string;
  relatedTicketIds: string[];
  relatedMaintenanceIssue: string;
  tags: string[];
  status: SupportKbStatus;
  author: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface SupportReminderDoc {
  id: string;
  dedupeKey: string;
  category:
    | 'overdue_ticket'
    | 'unassigned_urgent'
    | 'escalation_warning'
    | 'awaiting_internal'
    | 'stale_ticket'
    | 'recurring_issue';
  severity: 'low' | 'medium' | 'high' | 'critical';
  ticketId: string | null;
  websiteId: string | null;
  title: string;
  message: string;
  detectedAtIso: string;
  acknowledged: boolean;
  acknowledgedAtIso: string | null;
  acknowledgedBy: string | null;
}

export interface SupportAutomationRunResult {
  ranAtIso: string;
  actor: string;
  overdueDetected: number;
  unassignedUrgentDetected: number;
  escalationRemindersDetected: number;
  awaitingInternalDetected: number;
  staleTicketsDetected: number;
  recurringCategoriesDetected: number;
  newRemindersCreated: number;
  duplicatesSkipped: number;
  dailySummary: string;
}

export interface SupportActivityEventDoc {
  id: string;
  atIso: string;
  actor: string;
  entityType: 'ticket' | 'kb' | 'sla_settings' | 'automation' | 'recommendation' | 'report';
  entityId: string;
  ticketId: string | null;
  action: string;
  summary: string;
  internalOnly: boolean;
}

export interface SupportAiRecommendation {
  id: string;
  ticketId: string | null;
  websiteId: string | null;
  title: string;
  kind:
    | 'ticket_summary'
    | 'recurring_issue'
    | 'category_suggestion'
    | 'priority_suggestion'
    | 'duplicate_check'
    | 'kb_match'
    | 'escalation_check'
    | 'website_pattern';
  priority: 'critical' | 'high' | 'medium';
  confidence: 'High' | 'Medium' | 'Low';
  verifiedEvidence: string[];
  aiInterpretation: string;
  suggestedNextAction: string;
  relatedKbArticleIds: string[];
  createdAtIso: string;
  alreadyInQueue: boolean;
  linkedProposalId: string | null;
}

export interface SupportBiAggregateMetrics {
  totalTickets: number;
  activeTickets: number;
  newTickets: number;
  openTickets: number;
  inProgressTickets: number;
  waitingTickets: number;
  escalatedTickets: number;
  resolvedTickets: number;
  closedTickets: number;
  archivedTickets: number;
  highPriorityOrAbove: number;
  overdueTickets: number;
  unassignedTickets: number;
  awaitingInternalAction: number;
  avgFirstResponseMinutes: number | null;
  avgResolutionMinutes: number | null;
  statusDistribution: Array<{ status: SupportTicketStatus; count: number }>;
  priorityDistribution: Array<{ priority: SupportTicketPriority; count: number }>;
  categoryDistribution: Array<{ category: SupportTicketCategory; count: number }>;
  sourceDistribution: Array<{ source: SupportRequestSource; count: number }>;
  recurringCategories: Array<{ category: SupportTicketCategory; count: number }>;
  lastAutomationRunAtIso: string | null;
}

export interface SupportDeskSnapshot {
  version: number;
  tickets: SupportTicketDoc[];
  kbArticles: SupportKbArticleDoc[];
  slaConfig: SupportSlaConfig;
  reminders: SupportReminderDoc[];
  activityLog: SupportActivityEventDoc[];
  lastAutomationRun: SupportAutomationRunResult | null;
  metrics: SupportBiAggregateMetrics;
  recommendations: SupportAiRecommendation[];
  knownAdmins: string[];
  privacyNotice: string;
  communicationNotice: string;
}

export interface SupportReportSection {
  id: string;
  heading: string;
  summary: string;
  rows: Array<{ label: string; value: string; note?: string }>;
}

export interface SupportReportPayload {
  reportId: string;
  reportType: SupportReportType;
  audience: SupportReportAudience;
  subjectLabel: string;
  periodLabel: string;
  startDateIso: string | null;
  endDateIso: string | null;
  generatedAtIso: string;
  sections: SupportReportSection[];
  privacyNotice: string;
  limitations: string[];
}
