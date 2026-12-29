import {
  LEAD_STATUS_META,
  type AppointmentDoc,
  type AuditLogDoc,
  type ClientLeadDoc,
} from '../../src/lib/adminTypes.ts';
import type {
  AdvisorActivityLogEntry,
  AdvisorApprovalProposal,
  AdvisorAutomationJobState,
  AdvisorExecutionRecord,
  BiBusinessRecommendation,
  BiConversionLeadOverview,
  BiHealthIndicator,
  BiKpiItem,
  BiOperationalSummary,
  BiPeriodComparisonMetric,
  BiPeriodPreset,
  BiReportCategory,
  BiReportPayload,
  BiReportSectionRow,
  BiSeoContentOverview,
  BusinessHealthStatus,
  BusinessIntelligenceSnapshot,
  ContentStrategySnapshot,
  ConversionIntelligenceSnapshot,
  GoogleSearchConsoleState,
  LiveCompetitorScanReport,
  SeoPerformanceIntelligence,
  UkLocalKeywordResearchReport,
} from '../../src/types/aiAdvisor.ts';
import type { CareBiAggregateMetrics } from '../../src/types/careOperations.ts';
import type { SupportBiAggregateMetrics } from '../../src/types/supportDesk.ts';

const DATA_INTEGRITY_NOTICE =
  'All Business Intelligence KPIs, health statuses, operational metrics, and reports are derived strictly from verified local workspace records and connected Search Console responses (when configured). No rankings, impressions, clicks, traffic, revenue, conversion lifts, or historical dates are fabricated.';

const PRIVACY_NOTICE =
  'Privacy protection active: personal lead fields (names, emails, company names, and private notes) are excluded from general executive reports and exports. Only aggregated pipeline counts and route paths are included.';

export const BI_REPORT_CATEGORIES: Record<BiReportCategory, string> = {
  executive: 'Executive Performance Report',
  growth_analytics: 'Growth, Attribution & Conversion Report',
  seo_activity: 'SEO Activity Report',
  content_strategy: 'Content Strategy Report',
  conversion_intelligence: 'Conversion Intelligence Report',
  lead_pipeline: 'Lead Pipeline Report (Aggregated)',
  automation_operational: 'Automation & Operational Report',
  approval_execution: 'Approval & Execution Report',
};

export interface BiEngineInput {
  leads: ClientLeadDoc[];
  appointments: AppointmentDoc[];
  auditLogs: AuditLogDoc[];
  proposals: AdvisorApprovalProposal[];
  executionHistory: AdvisorExecutionRecord[];
  activityLog: AdvisorActivityLogEntry[];
  automationJobs: AdvisorAutomationJobState[];
  performanceIntelligence: SeoPerformanceIntelligence;
  searchConsole: GoogleSearchConsoleState;
  contentStrategy: ContentStrategySnapshot;
  conversionIntelligence: ConversionIntelligenceSnapshot;
  liveCompetitorScan: LiveCompetitorScanReport | null;
  ukLocalResearch: UkLocalKeywordResearchReport | null;
  reportHistoryCount: number;
  careOperations?: CareBiAggregateMetrics;
  supportDesk?: SupportBiAggregateMetrics;
}

function parseValidTimestamp(iso: string | null | undefined): number | null {
  if (!iso || typeof iso !== 'string') return null;
  const trimmed = iso.trim();
  if (!trimmed) return null;
  const ms = Date.parse(trimmed);
  return Number.isFinite(ms) ? ms : null;
}

function latestIso(dates: Array<string | null | undefined>): string | null {
  let maxMs = -Infinity;
  let maxStr: string | null = null;
  for (const d of dates) {
    const ms = parseValidTimestamp(d);
    if (ms !== null && ms > maxMs) {
      maxMs = ms;
      maxStr = d!.trim();
    }
  }
  return maxStr;
}

function isIsoDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = Date.parse(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(ms)) return false;
  const roundTrip = new Date(ms).toISOString().slice(0, 10);
  return roundTrip === value;
}

export function escapeCsvCell(raw: unknown): string {
  const value = String(raw ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

export function redactPiiText(raw: string): string {
  return String(raw || '')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted-email]')
    .slice(0, 220);
}

function computeSafeComparisonMetric(
  id: string,
  label: string,
  currentValue: number,
  previousValue: number | null,
  dataKind: BiPeriodComparisonMetric['dataKind'],
  comparisonAvailable: boolean
): BiPeriodComparisonMetric {
  if (!comparisonAvailable || previousValue === null) {
    return {
      id,
      label,
      currentValue,
      previousValue: null,
      absoluteDelta: null,
      percentageDelta: null,
      deltaNote: 'Comparison unavailable for selected period.',
      dataKind,
    };
  }
  const absoluteDelta = currentValue - previousValue;
  if (previousValue === 0) {
    return {
      id,
      label,
      currentValue,
      previousValue: 0,
      absoluteDelta,
      percentageDelta: null,
      deltaNote:
        currentValue === 0
          ? 'Unchanged (0 in both periods).'
          : 'Previous period is 0 — percentage change undefined.',
      dataKind,
    };
  }
  const percentageDelta = Math.round(((currentValue - previousValue) / previousValue) * 1000) / 10;
  return {
    id,
    label,
    currentValue,
    previousValue,
    absoluteDelta,
    percentageDelta,
    deltaNote: `${absoluteDelta >= 0 ? '+' : ''}${absoluteDelta} (${percentageDelta >= 0 ? '+' : ''}${percentageDelta}%) vs previous period.`,
    dataKind,
  };
}

function countInRange<T>(
  items: T[],
  getIso: (item: T) => string | null | undefined,
  startMs: number | null,
  endMs: number | null
): { count: number; undated: number } {
  let count = 0;
  let undated = 0;
  for (const item of items) {
    const ms = parseValidTimestamp(getIso(item));
    if (ms === null) {
      undated += 1;
      if (startMs === null && endMs === null) {
        count += 1;
      }
      continue;
    }
    if (startMs !== null && ms < startMs) continue;
    if (endMs !== null && ms > endMs) continue;
    count += 1;
  }
  return { count, undated };
}

function buildSeoContentOverview(input: BiEngineInput): BiSeoContentOverview {
  const proposals = input.proposals || [];
  const executions = input.executionHistory || [];

  const recommendationsCreated = proposals.length;
  const recommendationsApproved = proposals.filter(
    (p) =>
      p.status === 'approved' ||
      p.status === 'in_progress' ||
      p.status === 'completed' ||
      p.status === 'failed'
  ).length;
  const recommendationsExecuted = executions.filter(
    (e) =>
      e.status === 'completed' &&
      e.operation !== 'seo-rollback' &&
      e.operation !== 'blog-rollback'
  ).length;
  const recommendationsAwaitingExecution = proposals.filter(
    (p) => p.status === 'approved'
  ).length;
  const verificationFailures = executions.filter(
    (e) => e.verification?.status === 'failed' || e.status === 'failed'
  ).length;
  const rollbackCount = executions.filter(
    (e) =>
      Boolean(e.rolledBackAtIso) ||
      e.operation === 'seo-rollback' ||
      e.operation === 'blog-rollback'
  ).length;

  const gscSnap =
    input.searchConsole.status === 'connected'
      ? input.searchConsole.latestSnapshot
      : null;

  return {
    execution: {
      recommendationsCreated,
      recommendationsApproved,
      recommendationsExecuted,
      recommendationsAwaitingExecution,
      verificationFailures,
      rollbackCount,
    },
    content: {
      pagesAnalyzed: input.contentStrategy.pagesAnalyzed,
      contentBriefsCreated: (input.contentStrategy.briefs || []).length,
      improvementsAwaitingApproval: proposals.filter(
        (p) => p.status === 'pending' && (p.kind === 'seo' || p.kind === 'blog')
      ).length,
      internalLinkOpportunities: input.contentStrategy.counts.internalLinkOpportunities,
      overlapAlerts: input.contentStrategy.counts.overlapAlerts,
      keywordMapCoverage: (input.contentStrategy.keywordMap || []).length,
      cannibalisationAlerts: input.contentStrategy.counts.cannibalisationAlerts,
    },
    searchConsoleStatus: input.searchConsole.status,
    searchConsoleSummary: gscSnap
      ? {
          clicks: gscSnap.currentRange.clicks,
          impressions: gscSnap.currentRange.impressions,
          ctr: gscSnap.currentRange.ctr,
          position: gscSnap.currentRange.position,
          startDate: gscSnap.currentRange.startDate,
          endDate: gscSnap.currentRange.endDate,
        }
      : null,
    competitorScanAtIso: input.liveCompetitorScan?.scannedAtIso || null,
    ukResearchAtIso: input.ukLocalResearch?.generatedAtIso || null,
    unresolvedSeoIssues: input.performanceIntelligence.technicalIssues.openCount,
  };
}

function buildConversionLeadOverview(input: BiEngineInput): BiConversionLeadOverview {
  const leads = input.leads || [];
  let leadsWithoutFollowUp = 0;
  let completedFollowUps = 0;

  for (const lead of leads) {
    const isActive = lead.status !== 'won' && lead.status !== 'archived';
    const structured = Array.isArray(lead.followUps) ? lead.followUps : [];
    const hasScheduledStructured = structured.some((f) => f.status === 'scheduled');
    const hasLegacyDate = Boolean(lead.followUpDate && lead.followUpDate.trim());
    if (isActive && !hasScheduledStructured && !hasLegacyDate) {
      leadsWithoutFollowUp += 1;
    }
    completedFollowUps += structured.filter((f) => f.status === 'completed').length;
  }

  const pagesWithOpps = (input.conversionIntelligence.pageAudits || []).filter(
    (a) => a.frictionFlags.length > 0
  ).length;

  const conversionRecommendations = (input.conversionIntelligence.recommendations || []).map(
    (rec) => {
      const linked = rec.linkedProposalId
        ? input.proposals.find((p) => p.id === rec.linkedProposalId)
        : undefined;
      return {
        id: rec.id,
        category: rec.category,
        targetRoute: rec.targetRoute,
        title: rec.title,
        priority: rec.priority,
        approvalStatus: linked
          ? linked.status
          : rec.alreadyInQueue
            ? 'pending'
            : 'not_queued',
      };
    }
  );

  return {
    totalLeads: input.conversionIntelligence.leadPipeline.totalLeads,
    newLeads: input.conversionIntelligence.leadPipeline.newCount,
    highPriorityOpenLeads: input.conversionIntelligence.leadPipeline.highPriorityCount,
    followUpsScheduled: input.conversionIntelligence.leadPipeline.outstandingFollowUps,
    overdueFollowUps: input.conversionIntelligence.leadPipeline.overdueFollowUps,
    leadsWithoutFollowUp,
    completedFollowUps,
    byStatus: input.conversionIntelligence.analytics.statusDistribution,
    bySource: input.conversionIntelligence.analytics.sourceBreakdown,
    landingPages: input.conversionIntelligence.analytics.landingPagesGeneratingEnquiries,
    conversionPagesWithOpportunities: pagesWithOpps,
    conversionRecommendations,
    privacyNote: PRIVACY_NOTICE,
  };
}

function buildOperationalSummary(input: BiEngineInput): BiOperationalSummary {
  const jobs = input.automationJobs || [];
  const successfulJobs = jobs.filter((j) => j.status === 'succeeded').length;
  const failedJobs = jobs.filter((j) => j.status === 'failed').length;
  const pendingOrIdleJobs = jobs.filter(
    (j) => j.status === 'idle' || j.status === 'running' || j.status === 'skipped'
  ).length;
  const totalRetries = jobs.reduce((sum, j) => sum + (Number(j.retryCount) || 0), 0);
  const lastSuccessAtIso = latestIso(jobs.map((j) => j.lastSuccessAtIso));
  const lastFailureAtIso = latestIso(
    jobs.filter((j) => j.status === 'failed' || Boolean(j.lastError)).map((j) => j.lastRunAtIso)
  );

  const recurringFailures: string[] = [];
  for (const job of jobs) {
    if (job.status === 'failed' && job.retryCount >= 1) {
      recurringFailures.push(
        `${job.label} failed after ${job.retryCount} retry attempt(s)${job.lastError ? `: ${job.lastError.slice(0, 120)}` : ''}`
      );
    }
  }
  const failedLogCount = new Map<string, number>();
  for (const entry of input.activityLog || []) {
    if (entry.status === 'error') {
      failedLogCount.set(entry.actionType, (failedLogCount.get(entry.actionType) || 0) + 1);
    }
  }
  for (const [actionType, count] of failedLogCount.entries()) {
    if (count >= 2) {
      recurringFailures.push(
        `${count} logged errors under "${actionType}" in advisor activity history.`
      );
    }
  }

  // Combine advisor activity + workspace audit logs without exposing lead personal details
  const recentCombined = [
    ...(input.activityLog || []).slice(0, 20).map((e) => ({
      timestampIso: e.timestampIso,
      actor: e.actor,
      actionType: e.actionType,
      status: e.status || 'info',
      summary: redactPiiText(e.summary),
    })),
    ...(input.auditLogs || []).slice(0, 15).map((a) => ({
      timestampIso: a.createdAt,
      actor: a.actorEmail || 'Admin',
      actionType: `workspace:${a.entity}`,
      status: 'info',
      summary:
        a.entity === 'leads'
          ? `Lead workspace ${a.action} recorded (personal details redacted from general BI log)`
          : redactPiiText(a.summary),
    })),
  ]
    .sort((a, b) => b.timestampIso.localeCompare(a.timestampIso))
    .slice(0, 20);

  return {
    totalJobs: jobs.length,
    successfulJobs,
    failedJobs,
    pendingOrIdleJobs,
    totalRetries,
    lastSuccessAtIso,
    lastFailureAtIso,
    recurringFailures,
    jobs: jobs.map((j) => ({
      id: j.id,
      label: j.label,
      enabled: j.enabled,
      status: j.status,
      lastRunAtIso: j.lastRunAtIso,
      lastSuccessAtIso: j.lastSuccessAtIso,
      retryCount: j.retryCount,
      lastError: j.lastError,
      lastSummary: j.lastSummary,
    })),
    recentAdminActivity: recentCombined,
  };
}

function buildExecutiveKpis(
  input: BiEngineInput,
  seoContent: BiSeoContentOverview,
  convLead: BiConversionLeadOverview,
  ops: BiOperationalSummary
): BiKpiItem[] {
  const pendingApprovals = input.proposals.filter((p) => p.status === 'pending').length;
  const awaitingExecution = seoContent.execution.recommendationsAwaitingExecution;
  const outstandingAdminActions =
    pendingApprovals + awaitingExecution + convLead.overdueFollowUps + ops.failedJobs;

  const lastProposalIso = latestIso(input.proposals.map((p) => p.updatedAtIso));
  const lastExecIso = latestIso(input.executionHistory.map((e) => e.completedAtIso));
  const lastLeadIso = latestIso(input.leads.map((l) => l.updatedAt));
  const lastBriefIso = latestIso((input.contentStrategy.briefs || []).map((b) => b.updatedAtIso));

  return [
    {
      id: 'pages-analysed',
      title: 'Public Pages Analysed',
      value: seoContent.content.pagesAnalyzed,
      displayValue: String(seoContent.content.pagesAnalyzed),
      explanation: 'Canonical public routes covered by Content Strategy & Conversion audits.',
      status: seoContent.content.pagesAnalyzed > 0 ? 'Healthy' : 'Insufficient Data',
      dataSource: 'Content Strategy & Conversion Engines',
      dataKind: 'verified',
      lastUpdatedIso: input.contentStrategy.generatedAtIso,
    },
    {
      id: 'pending-approvals',
      title: 'SEO Pending Approval',
      value: pendingApprovals,
      displayValue: String(pendingApprovals),
      explanation: 'Proposals waiting for explicit human review before execution.',
      status: pendingApprovals > 5 ? 'Needs Attention' : 'Healthy',
      dataSource: 'Advisor Approval Queue',
      dataKind: 'local_activity',
      lastUpdatedIso: lastProposalIso,
    },
    {
      id: 'approved-awaiting-exec',
      title: 'Approved Awaiting Execution',
      value: awaitingExecution,
      displayValue: String(awaitingExecution),
      explanation: 'Human-approved proposals not yet confirmed and executed.',
      status: awaitingExecution > 0 ? 'Needs Attention' : 'Healthy',
      dataSource: 'Advisor Approval Queue',
      dataKind: 'local_activity',
      lastUpdatedIso: lastProposalIso,
    },
    {
      id: 'seo-executed',
      title: 'Executed SEO & Content Changes',
      value: seoContent.execution.recommendationsExecuted,
      displayValue: String(seoContent.execution.recommendationsExecuted),
      explanation: 'Completed SEO/FAQ/blog execution records (excluding rollbacks).',
      status:
        seoContent.execution.verificationFailures > 0
          ? 'Needs Attention'
          : seoContent.execution.recommendationsExecuted > 0
            ? 'Healthy'
            : 'Insufficient Data',
      dataSource: 'Execution History Store',
      dataKind: 'local_activity',
      lastUpdatedIso: lastExecIso,
    },
    {
      id: 'content-briefs',
      title: 'Content Briefs Created',
      value: seoContent.content.contentBriefsCreated,
      displayValue: String(seoContent.content.contentBriefsCreated),
      explanation: 'Editable blog & service briefs saved in the local workspace.',
      status: seoContent.content.contentBriefsCreated > 0 ? 'Healthy' : 'Insufficient Data',
      dataSource: 'Content Strategy Brief Store',
      dataKind: 'local_activity',
      lastUpdatedIso: lastBriefIso,
    },
    {
      id: 'conversion-opportunities',
      title: 'Conversion Opportunities',
      value: input.conversionIntelligence.recommendations.length,
      displayValue: String(input.conversionIntelligence.recommendations.length),
      explanation: 'Approval-gated conversion improvements identified from route HTML/content.',
      status:
        input.conversionIntelligence.recommendations.some((r) => !r.alreadyInQueue)
          ? 'Needs Attention'
          : 'Healthy',
      dataSource: 'Conversion Intelligence Engine',
      dataKind: 'ai_interpretation',
      lastUpdatedIso: input.conversionIntelligence.generatedAtIso,
    },
    {
      id: 'total-leads',
      title: 'Total Leads Recorded',
      value: convLead.totalLeads,
      displayValue: String(convLead.totalLeads),
      explanation: 'Actual enquiry records stored privately in the local workspace.',
      status: convLead.totalLeads > 0 ? 'Healthy' : 'Insufficient Data',
      dataSource: 'Local Workspace Leads Store',
      dataKind: 'verified',
      lastUpdatedIso: lastLeadIso,
    },
    {
      id: 'leads-followup-needed',
      title: 'Leads Requiring Follow-up',
      value: convLead.followUpsScheduled + convLead.leadsWithoutFollowUp,
      displayValue: String(convLead.followUpsScheduled + convLead.leadsWithoutFollowUp),
      explanation: `${convLead.followUpsScheduled} scheduled + ${convLead.leadsWithoutFollowUp} active leads without a follow-up date.`,
      status:
        convLead.overdueFollowUps > 0
          ? 'Action Required'
          : convLead.leadsWithoutFollowUp > 0
            ? 'Needs Attention'
            : 'Healthy',
      dataSource: 'Local Workspace Leads Store',
      dataKind: 'verified',
      lastUpdatedIso: lastLeadIso,
    },
    {
      id: 'overdue-followups',
      title: 'Overdue Follow-ups',
      value: convLead.overdueFollowUps,
      displayValue: String(convLead.overdueFollowUps),
      explanation: 'Scheduled lead touchpoints past today’s UK date (manual follow-up only).',
      status: convLead.overdueFollowUps > 0 ? 'Action Required' : 'Healthy',
      dataSource: 'Conversion & Leads Engine',
      dataKind: 'verified',
      lastUpdatedIso: lastLeadIso,
    },
    {
      id: 'automation-completed',
      title: 'Automation Jobs Succeeded',
      value: ops.successfulJobs,
      displayValue: `${ops.successfulJobs}/${ops.totalJobs}`,
      explanation: 'Scheduled advisor automation jobs currently in succeeded state.',
      status: ops.successfulJobs > 0 ? 'Healthy' : 'Insufficient Data',
      dataSource: 'Automation Scheduler State',
      dataKind: 'local_activity',
      lastUpdatedIso: ops.lastSuccessAtIso,
    },
    {
      id: 'automation-failures',
      title: 'Automation Failures',
      value: ops.failedJobs,
      displayValue: String(ops.failedJobs),
      explanation: 'Scheduled jobs currently in failed state requiring inspection.',
      status: ops.failedJobs > 0 ? 'Action Required' : 'Healthy',
      dataSource: 'Automation Scheduler State',
      dataKind: 'local_activity',
      lastUpdatedIso: ops.lastFailureAtIso,
    },
    {
      id: 'outstanding-admin-actions',
      title: 'Outstanding Admin Actions',
      value: outstandingAdminActions,
      displayValue: String(outstandingAdminActions),
      explanation: 'Pending approvals + approved awaiting run + overdue follow-ups + failed jobs.',
      status:
        ops.failedJobs > 0 || convLead.overdueFollowUps > 0
          ? 'Action Required'
          : outstandingAdminActions > 0
            ? 'Needs Attention'
            : 'Healthy',
      dataSource: 'Cross-Module Local Stores',
      dataKind: 'local_activity',
      lastUpdatedIso: latestIso([lastProposalIso, lastLeadIso, ops.lastFailureAtIso]),
    },
  ];
}

function buildHealthIndicators(
  input: BiEngineInput,
  seoContent: BiSeoContentOverview,
  convLead: BiConversionLeadOverview,
  ops: BiOperationalSummary
): BiHealthIndicator[] {
  const pendingCount = input.proposals.filter((p) => p.status === 'pending').length;

  // SEO Activity
  let seoStatus: BusinessHealthStatus = 'Insufficient Data';
  let seoReason = 'No SEO audit or execution history recorded yet.';
  if (seoContent.execution.verificationFailures > 0) {
    seoStatus = 'Action Required';
    seoReason = `${seoContent.execution.verificationFailures} execution or verification failure(s) need review.`;
  } else if (seoContent.unresolvedSeoIssues > 0 || input.reportHistoryCount > 0) {
    seoStatus = seoContent.unresolvedSeoIssues > 3 ? 'Needs Attention' : 'Healthy';
    seoReason =
      seoContent.unresolvedSeoIssues > 0
        ? `${seoContent.unresolvedSeoIssues} open technical SEO issue(s) tracked across local audits.`
        : `Latest audits completed cleanly (${seoContent.execution.recommendationsExecuted} executed change(s)).`;
  }

  // Content Development
  let contentStatus: BusinessHealthStatus = 'Healthy';
  let contentReason = `${seoContent.content.pagesAnalyzed} canonical routes analysed; ${seoContent.content.contentBriefsCreated} brief(s) saved.`;
  if (seoContent.content.cannibalisationAlerts > 0 || seoContent.content.overlapAlerts > 0) {
    contentStatus = 'Needs Attention';
    contentReason = `${seoContent.content.overlapAlerts} overlap alert(s) and ${seoContent.content.cannibalisationAlerts} cannibalisation warning(s) flagged.`;
  } else if (seoContent.content.contentBriefsCreated === 0 && input.contentStrategy.counts.contentOpportunities > 0) {
    contentStatus = 'Needs Attention';
    contentReason = `${input.contentStrategy.counts.contentOpportunities} content opportunities identified with 0 briefs created yet.`;
  }

  // Conversion Opportunities
  const unqueuedConv = (input.conversionIntelligence.recommendations || []).filter(
    (r) => !r.alreadyInQueue
  ).length;
  const convStatus: BusinessHealthStatus =
    convLead.conversionPagesWithOpportunities === 0
      ? 'Healthy'
      : unqueuedConv >= 4
        ? 'Needs Attention'
        : 'Healthy';
  const convReason = `${convLead.conversionPagesWithOpportunities} route(s) have structural friction flags; ${unqueuedConv} recommendation(s) not yet queued for approval.`;

  // Lead Management
  let leadStatus: BusinessHealthStatus = 'Insufficient Data';
  let leadReason = '0 leads currently recorded in local workspace storage.';
  if (convLead.totalLeads > 0) {
    if (convLead.overdueFollowUps > 0) {
      leadStatus = 'Action Required';
      leadReason = `${convLead.overdueFollowUps} overdue follow-up(s) on active leads.`;
    } else if (convLead.leadsWithoutFollowUp > 0) {
      leadStatus = 'Needs Attention';
      leadReason = `${convLead.leadsWithoutFollowUp} active lead(s) have no scheduled follow-up date.`;
    } else {
      leadStatus = 'Healthy';
      leadReason = `${convLead.totalLeads} lead(s) tracked with no overdue follow-ups.`;
    }
  }

  // Automation Reliability
  let autoStatus: BusinessHealthStatus = 'Insufficient Data';
  let autoReason = 'No automation jobs have executed yet.';
  if (ops.failedJobs > 0) {
    autoStatus = 'Action Required';
    autoReason = `${ops.failedJobs} automation job(s) currently failed (${ops.totalRetries} retry attempt(s) recorded).`;
  } else if (ops.successfulJobs > 0) {
    autoStatus = ops.totalRetries > 0 ? 'Needs Attention' : 'Healthy';
    autoReason = `${ops.successfulJobs}/${ops.totalJobs} job(s) succeeded${ops.totalRetries > 0 ? ` (${ops.totalRetries} retry attempt(s))` : ''}.`;
  }

  // Approval Workflow
  let approvalStatus: BusinessHealthStatus = 'Healthy';
  let approvalReason = 'No bottleneck in human approval or execution queue.';
  if (seoContent.execution.recommendationsAwaitingExecution > 0) {
    approvalStatus = 'Needs Attention';
    approvalReason = `${seoContent.execution.recommendationsAwaitingExecution} approved proposal(s) awaiting manual execution confirmation.`;
  } else if (pendingCount > 0) {
    approvalStatus = 'Needs Attention';
    approvalReason = `${pendingCount} proposal(s) awaiting human review/approval.`;
  }

  // Admin Operations
  const recentLogsCount = ops.recentAdminActivity.length;
  const adminOpsStatus: BusinessHealthStatus =
    ops.failedJobs > 0
      ? 'Action Required'
      : recentLogsCount > 0
        ? 'Healthy'
        : 'Insufficient Data';
  const adminOpsReason =
    recentLogsCount > 0
      ? `${recentLogsCount} recent administrative & advisor activity record(s) captured.`
      : 'No administrative activity entries recorded yet.';

  return [
    {
      id: 'seo_activity',
      area: 'SEO Activity',
      status: seoStatus,
      reason: seoReason,
      dataSource: 'Audits & Execution Store',
      isHeuristic: true,
      lastUpdatedIso: latestIso(input.executionHistory.map((e) => e.completedAtIso)),
    },
    {
      id: 'content_development',
      area: 'Content Development',
      status: contentStatus,
      reason: contentReason,
      dataSource: 'Content Strategy Engine',
      isHeuristic: true,
      lastUpdatedIso: input.contentStrategy.generatedAtIso,
    },
    {
      id: 'conversion_opportunities',
      area: 'Conversion Opportunities',
      status: convStatus,
      reason: convReason,
      dataSource: 'Conversion Intelligence Engine',
      isHeuristic: true,
      lastUpdatedIso: input.conversionIntelligence.generatedAtIso,
    },
    {
      id: 'lead_management',
      area: 'Lead Management',
      status: leadStatus,
      reason: leadReason,
      dataSource: 'Local Workspace Leads Store',
      isHeuristic: false,
      lastUpdatedIso: latestIso(input.leads.map((l) => l.updatedAt)),
    },
    {
      id: 'automation_reliability',
      area: 'Automation Reliability',
      status: autoStatus,
      reason: autoReason,
      dataSource: 'Automation Scheduler State',
      isHeuristic: false,
      lastUpdatedIso: latestIso([ops.lastSuccessAtIso, ops.lastFailureAtIso]),
    },
    {
      id: 'approval_workflow',
      area: 'Approval Workflow',
      status: approvalStatus,
      reason: approvalReason,
      dataSource: 'Advisor Approval Queue',
      isHeuristic: false,
      lastUpdatedIso: latestIso(input.proposals.map((p) => p.updatedAtIso)),
    },
    {
      id: 'admin_operations',
      area: 'Administrative Operations',
      status: adminOpsStatus,
      reason: adminOpsReason,
      dataSource: 'Audit & Activity Logs',
      isHeuristic: false,
      lastUpdatedIso: ops.recentAdminActivity[0]?.timestampIso || null,
    },
  ];
}

function buildBusinessRecommendations(
  input: BiEngineInput,
  seoContent: BiSeoContentOverview,
  convLead: BiConversionLeadOverview,
  ops: BiOperationalSummary
): BiBusinessRecommendation[] {
  const nowIso = new Date().toISOString();
  const recs: BiBusinessRecommendation[] = [];

  const findQueued = (idToken: string): { queued: boolean; proposalId?: string } => {
    const match = input.proposals.find((p) => {
      if (p.status === 'rejected' || p.status === 'dismissed') return false;
      const notes = `${p.improvementDraft?.notes || ''} ${p.advisedBy || ''}`.toLowerCase();
      return notes.includes(idToken.toLowerCase());
    });
    return { queued: Boolean(match), proposalId: match?.id };
  };

  if (ops.failedJobs > 0) {
    const q = findQueued('bi-rec-automation-failures');
    recs.push({
      id: 'bi-rec-automation-failures',
      title: `Resolve ${ops.failedJobs} failing scheduled automation job(s)`,
      businessArea: 'Automation Reliability',
      verifiedEvidence: ops.jobs
        .filter((j) => j.status === 'failed')
        .map((j) => `Job "${j.label}" status=failed, retries=${j.retryCount}${j.lastError ? ` (${j.lastError.slice(0, 100)})` : ''}`),
      aiInterpretation:
        'Recurring automation failures interrupt timely SEO monitoring and local research freshness, increasing the risk of stale internal reports.',
      expectedBenefit:
        'Restoring reliable job runs may improve operational consistency and keep local intelligence current without manual intervention.',
      priority: 'critical',
      implementationSteps: [
        'Inspect Automation & Logs to review the exact error message and retry history.',
        'Fix the underlying cause (network reachability, missing optional API key, or config setting).',
        'Run a single controlled test cycle after approval; never spam duplicate runs.',
      ],
      targetRouteOrModule: 'Automation & Logs',
      dataConfidence: 'High',
      createdAtIso: nowIso,
      alreadyInQueue: q.queued,
      linkedProposalId: q.proposalId,
    });
  }

  if (convLead.overdueFollowUps > 0) {
    const q = findQueued('bi-rec-overdue-followups');
    recs.push({
      id: 'bi-rec-overdue-followups',
      title: `Clear ${convLead.overdueFollowUps} overdue lead follow-up(s)`,
      businessArea: 'Follow-up Operations',
      verifiedEvidence: [
        `${convLead.overdueFollowUps} active scheduled follow-up(s) are past today's UK date.`,
        `${convLead.highPriorityOpenLeads} open high-priority lead(s) recorded.`,
      ],
      aiInterpretation:
        'Delayed manual responses can reduce prospect confidence while businesses evaluate multiple UK WordPress agencies.',
      expectedBenefit:
        'Completing overdue follow-ups promptly may support healthier pipeline progression without using automated email sending.',
      priority: 'critical',
      implementationSteps: [
        'Open Leads CRM and filter by Follow-up Due.',
        'Review scoping notes and send a tailored manual reply where appropriate.',
        'Mark each follow-up completed, missed, or rescheduled with a fresh date.',
      ],
      targetRouteOrModule: 'Leads CRM',
      dataConfidence: 'High',
      createdAtIso: nowIso,
      alreadyInQueue: q.queued,
      linkedProposalId: q.proposalId,
    });
  }

  if (seoContent.execution.recommendationsAwaitingExecution > 0) {
    const q = findQueued('bi-rec-execute-approved');
    recs.push({
      id: 'bi-rec-execute-approved',
      title: `Review & execute ${seoContent.execution.recommendationsAwaitingExecution} approved SEO proposal(s)`,
      businessArea: 'Administrative Workflow',
      verifiedEvidence: [
        `${seoContent.execution.recommendationsAwaitingExecution} proposal(s) carry status "approved" and have not yet executed.`,
      ],
      aiInterpretation:
        'Approved recommendations deliver zero on-site value until executed and verified through the post-write verification flow.',
      expectedBenefit:
        'Completing approved executions may accelerate SEO and content hygiene while preserving full Before/After diff and rollback safety.',
      priority: 'high',
      implementationSteps: [
        'Open Approvals & Execution and filter by Approved.',
        'Confirm exact target routes and proposed edits one item at a time.',
        'Execute with inline confirmation and inspect post-write verification status.',
      ],
      targetRouteOrModule: 'Approvals & Execution',
      dataConfidence: 'High',
      createdAtIso: nowIso,
      alreadyInQueue: q.queued,
      linkedProposalId: q.proposalId,
    });
  }

  if (seoContent.content.overlapAlerts > 0 || seoContent.content.cannibalisationAlerts > 0) {
    const q = findQueued('bi-rec-content-overlap');
    recs.push({
      id: 'bi-rec-content-overlap',
      title: 'Differentiate overlapping target keywords across existing routes',
      businessArea: 'SEO',
      verifiedEvidence: [
        `${seoContent.content.overlapAlerts} content overlap alert(s) detected across ${seoContent.content.pagesAnalyzed} canonical routes.`,
        `${seoContent.content.cannibalisationAlerts} keyword cannibalisation warning(s) flagged.`,
      ],
      aiInterpretation:
        'When multiple pages pursue closely overlapping themes, internal relevance signals can become diluted between service pages and blog guides.',
      expectedBenefit:
        'Clarifying each page’s primary intent may help keep metadata, headings, and internal links better aligned for UK searchers.',
      priority: 'high',
      implementationSteps: [
        'Open Content Strategy → Keyword Map & Overlaps to inspect flagged route pairs.',
        'Assign a distinct primary intent to each page (commercial vs informational).',
        'Queue metadata or internal linking proposals for human approval.',
      ],
      targetRouteOrModule: 'Content Strategy',
      dataConfidence: 'Medium',
      createdAtIso: nowIso,
      alreadyInQueue: q.queued,
      linkedProposalId: q.proposalId,
    });
  }

  if (seoContent.content.contentBriefsCreated === 0 && input.contentStrategy.counts.contentOpportunities > 0) {
    const q = findQueued('bi-rec-first-content-brief');
    recs.push({
      id: 'bi-rec-first-content-brief',
      title: 'Convert high-value UK content gaps into editable briefs',
      businessArea: 'Content',
      verifiedEvidence: [
        `${input.contentStrategy.counts.contentOpportunities} content opportunity gap(s) identified (${input.contentStrategy.counts.highValueOpportunities} high value).`,
        '0 editable content briefs currently saved in the local workspace.',
      ],
      aiInterpretation:
        'Capturing structured briefs keeps editorial planning grounded in actual competitor evidence and UK/Surrey local intent rather than ad-hoc drafting.',
      expectedBenefit:
        'Starting from approved briefs may streamline content creation and strengthen internal linking into core service pages.',
      priority: 'medium',
      implementationSteps: [
        'Open Content Strategy → Gaps & Opportunities.',
        'Create editable briefs for the highest-priority UK/Surrey service topics.',
        'Send reviewed briefs to the human approval queue before drafting or publishing.',
      ],
      targetRouteOrModule: 'Content Strategy',
      dataConfidence: 'Medium',
      createdAtIso: nowIso,
      alreadyInQueue: q.queued,
      linkedProposalId: q.proposalId,
    });
  }

  const unqueuedConv = (input.conversionIntelligence.recommendations || []).filter(
    (r) => !r.alreadyInQueue
  );
  if (unqueuedConv.length > 0) {
    const topConv = unqueuedConv[0];
    const q = findQueued('bi-rec-conversion-cta');
    recs.push({
      id: 'bi-rec-conversion-cta',
      title: `Queue priority conversion improvement on ${topConv.targetRoute}`,
      businessArea: 'Conversion',
      verifiedEvidence: [
        `${unqueuedConv.length} conversion recommendation(s) are not yet queued for human approval.`,
        `Top flagged route: ${topConv.targetRoute} (${topConv.category}, ${topConv.priority} priority).`,
      ],
      aiInterpretation:
        'Addressing structural CTA clarity and trust cues on high-intent routes may reduce visitor hesitation before reaching /book-appointment/ or email contact.',
      expectedBenefit:
        'Clearer consultation prompts and scope expectations may improve enquiry readiness (actual lift requires live measurement after changes).',
      priority: topConv.priority === 'critical' ? 'critical' : 'high',
      implementationSteps: [
        `Open Conversion & Leads → AI Recommendations and review ${topConv.targetRoute}.`,
        'Confirm recommendations preserve Owner Decision #54 (email-only /contact/).',
        'Queue approved items into the existing human approval workflow.',
      ],
      targetRouteOrModule: topConv.targetRoute,
      dataConfidence: 'Medium',
      createdAtIso: nowIso,
      alreadyInQueue: q.queued,
      linkedProposalId: q.proposalId,
    });
  }

  if (convLead.totalLeads === 0 || convLead.leadsWithoutFollowUp > 0) {
    const q = findQueued('bi-rec-lead-hygiene');
    recs.push({
      id: 'bi-rec-lead-hygiene',
      title:
        convLead.totalLeads === 0
          ? 'Establish consistent lead attribution & follow-up logging'
          : `Schedule next actions for ${convLead.leadsWithoutFollowUp} active lead(s)`,
      businessArea: 'Lead Management',
      verifiedEvidence: [
        `Total leads recorded: ${convLead.totalLeads}.`,
        `Active leads without a scheduled follow-up: ${convLead.leadsWithoutFollowUp}.`,
      ],
      aiInterpretation:
        'Explicit source attribution and follow-up dates eliminate blind spots in lead handling while strictly avoiding invented sources or automated messaging.',
      expectedBenefit:
        'Consistent record-keeping may produce reliable monthly pipeline reports and clearer visibility into which routes attract real enquiries.',
      priority: 'medium',
      implementationSteps: [
        'Keep missing source attribution strictly as Unknown until confirmed with the prospect.',
        'Record landing page paths and priorities when logging or converting consultation bookings.',
        'Assign a realistic manual follow-up date for every active enquiry.',
      ],
      targetRouteOrModule: 'Leads CRM',
      dataConfidence: convLead.totalLeads > 0 ? 'High' : 'Low',
      createdAtIso: nowIso,
      alreadyInQueue: q.queued,
      linkedProposalId: q.proposalId,
    });
  }

  if (input.searchConsole.status !== 'connected') {
    const q = findQueued('bi-rec-gsc-connect');
    recs.push({
      id: 'bi-rec-gsc-connect',
      title: 'Connect optional Google Search Console metrics for verified search data',
      businessArea: 'SEO',
      verifiedEvidence: [
        `Google Search Console status is currently "${input.searchConsole.status}".`,
        'Clicks, impressions, CTR, and average positions remain unavailable until connected.',
      ],
      aiInterpretation:
        'Connecting verified Search Console metrics allows BI reports to combine local SEO execution records with actual search visibility.',
      expectedBenefit:
        'Verified search impressions and clicks may clarify which content briefs and page optimisations merit priority.',
      priority: 'medium',
      implementationSteps: [
        'Configure the optional server-side GSC_* environment variables on the host when ready.',
        'Sync metrics inside Performance & GSC without exposing credentials in the browser.',
      ],
      targetRouteOrModule: 'Performance & GSC',
      dataConfidence: 'High',
      createdAtIso: nowIso,
      alreadyInQueue: q.queued,
      linkedProposalId: q.proposalId,
    });
  }

  return recs;
}

export function buildBusinessIntelligenceSnapshot(
  input: BiEngineInput
): BusinessIntelligenceSnapshot {
  const seoContentOverview = buildSeoContentOverview(input);
  const conversionLeadOverview = buildConversionLeadOverview(input);
  const operationalSummary = buildOperationalSummary(input);
  const executiveKpis = buildExecutiveKpis(
    input,
    seoContentOverview,
    conversionLeadOverview,
    operationalSummary
  );
  const healthIndicators = buildHealthIndicators(
    input,
    seoContentOverview,
    conversionLeadOverview,
    operationalSummary
  );
  const recommendations = buildBusinessRecommendations(
    input,
    seoContentOverview,
    conversionLeadOverview,
    operationalSummary
  );

  return {
    generatedAtIso: new Date().toISOString(),
    executiveKpis,
    healthIndicators,
    seoContentOverview,
    conversionLeadOverview,
    operationalSummary,
    ...(input.careOperations ? { careOperations: input.careOperations } : {}),
    ...(input.supportDesk ? { supportDesk: input.supportDesk } : {}),
    recommendations,
    dataIntegrityNotice: DATA_INTEGRITY_NOTICE,
  };
}

export function resolveBiDateWindow(options: {
  period: BiPeriodPreset;
  startDate?: string;
  endDate?: string;
}): {
  periodPreset: BiPeriodPreset;
  periodLabel: string;
  startDateIso: string | null;
  endDateIso: string | null;
  startMs: number | null;
  endMs: number | null;
  prevStartDateIso: string | null;
  prevEndDateIso: string | null;
  prevStartMs: number | null;
  prevEndMs: number | null;
  comparisonAvailable: boolean;
  comparisonReason: string;
} {
  const now = new Date();
  const todayEndMs = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
    23,
    59,
    59,
    999
  );
  const dayMs = 86_400_000;

  if (options.period === 'all') {
    return {
      periodPreset: 'all',
      periodLabel: 'All Available Records',
      startDateIso: null,
      endDateIso: null,
      startMs: null,
      endMs: null,
      prevStartDateIso: null,
      prevEndDateIso: null,
      prevStartMs: null,
      prevEndMs: null,
      comparisonAvailable: false,
      comparisonReason: 'Period-over-period comparison is not applicable to "All available records".',
    };
  }

  if (options.period === 'custom') {
    const startStr = (options.startDate || '').trim();
    const endStr = (options.endDate || '').trim();
    if (!isIsoDateOnly(startStr) || !isIsoDateOnly(endStr)) {
      throw new Error('Custom date range requires valid startDate and endDate in YYYY-MM-DD format.');
    }
    const startMs = Date.parse(`${startStr}T00:00:00.000Z`);
    const endMs = Date.parse(`${endStr}T23:59:59.999Z`);
    if (startMs > endMs) {
      throw new Error('startDate must be on or before endDate.');
    }
    const spanMs = endMs - startMs + 1;
    const prevEndMs = startMs - 1;
    const prevStartMs = prevEndMs - spanMs + 1;
    return {
      periodPreset: 'custom',
      periodLabel: `${startStr} to ${endStr}`,
      startDateIso: new Date(startMs).toISOString(),
      endDateIso: new Date(endMs).toISOString(),
      startMs,
      endMs,
      prevStartDateIso: new Date(prevStartMs).toISOString(),
      prevEndDateIso: new Date(prevEndMs).toISOString(),
      prevStartMs,
      prevEndMs,
      comparisonAvailable: true,
      comparisonReason: `Compared against immediately preceding ${Math.round(spanMs / dayMs)}-day window.`,
    };
  }

  const days =
    options.period === 'today'
      ? 1
      : options.period === '7d'
        ? 7
        : options.period === '90d'
          ? 90
          : 30;
  const startMs = todayEndMs - days * dayMs + 1;
  const endMs = todayEndMs;
  const prevEndMs = startMs - 1;
  const prevStartMs = prevEndMs - days * dayMs + 1;

  return {
    periodPreset: options.period,
    periodLabel: options.period === 'today' ? 'Today (UTC)' : `Last ${days} Days`,
    startDateIso: new Date(startMs).toISOString(),
    endDateIso: new Date(endMs).toISOString(),
    startMs,
    endMs,
    prevStartDateIso: new Date(prevStartMs).toISOString(),
    prevEndDateIso: new Date(prevEndMs).toISOString(),
    prevStartMs,
    prevEndMs,
    comparisonAvailable: true,
    comparisonReason:
      options.period === 'today'
        ? `Compared against yesterday (${new Date(prevStartMs).toISOString().slice(0, 10)}).`
        : `Compared against previous ${days}-day window (${new Date(prevStartMs).toISOString().slice(0, 10)} to ${new Date(prevEndMs).toISOString().slice(0, 10)}).`,
  };
}

export function generateBiReport(
  input: BiEngineInput,
  options: {
    category: BiReportCategory;
    period: BiPeriodPreset;
    startDate?: string;
    endDate?: string;
  }
): BiReportPayload {
  const category = options.category;
  if (!(category in BI_REPORT_CATEGORIES)) {
    throw new Error('Invalid BI report category.');
  }
  const win = resolveBiDateWindow(options);
  const bi = buildBusinessIntelligenceSnapshot(input);
  const generatedAtIso = new Date().toISOString();

  // Compute period counts (current vs previous) across core entities
  const leadCurr = countInRange(input.leads, (l) => l.createdAt, win.startMs, win.endMs);
  const leadPrev = countInRange(input.leads, (l) => l.createdAt, win.prevStartMs, win.prevEndMs);

  const aptCurr = countInRange(input.appointments, (a) => a.createdAt, win.startMs, win.endMs);
  const aptPrev = countInRange(input.appointments, (a) => a.createdAt, win.prevStartMs, win.prevEndMs);

  const propCurr = countInRange(input.proposals, (p) => p.createdAtIso, win.startMs, win.endMs);
  const propPrev = countInRange(input.proposals, (p) => p.createdAtIso, win.prevStartMs, win.prevEndMs);

  const execCurr = countInRange(input.executionHistory, (e) => e.completedAtIso, win.startMs, win.endMs);
  const execPrev = countInRange(input.executionHistory, (e) => e.completedAtIso, win.prevStartMs, win.prevEndMs);

  const briefCurr = countInRange(
    input.contentStrategy.briefs || [],
    (b) => b.createdAtIso,
    win.startMs,
    win.endMs
  );
  const briefPrev = countInRange(
    input.contentStrategy.briefs || [],
    (b) => b.createdAtIso,
    win.prevStartMs,
    win.prevEndMs
  );

  const actCurr = countInRange(input.activityLog, (a) => a.timestampIso, win.startMs, win.endMs);
  const actPrev = countInRange(input.activityLog, (a) => a.timestampIso, win.prevStartMs, win.prevEndMs);

  const totalUndated =
    leadCurr.undated +
    aptCurr.undated +
    propCurr.undated +
    execCurr.undated +
    briefCurr.undated +
    actCurr.undated;

  const hasAnyPreviousRecords =
    leadPrev.count > 0 ||
    aptPrev.count > 0 ||
    propPrev.count > 0 ||
    execPrev.count > 0 ||
    briefPrev.count > 0 ||
    actPrev.count > 0;

  const effectiveComparison = win.comparisonAvailable && hasAnyPreviousRecords;
  const effectiveComparisonReason = !win.comparisonAvailable
    ? win.comparisonReason
    : !hasAnyPreviousRecords
      ? 'Insufficient historical records in the immediately preceding period to compute meaningful period-over-period comparisons.'
      : win.comparisonReason;

  const metrics: BiPeriodComparisonMetric[] = [];
  const rows: BiReportSectionRow[] = [];
  const findings: string[] = [];
  const outstandingIssues: string[] = [];
  const completedActions: string[] = [];
  const recommendedNextSteps: string[] = [];
  const dataLimitations: string[] = [
    'Local workspace data reflects recorded administrative activity only — live rankings, organic search volume, and unconfigured Search Console data are not fabricated.',
  ];

  if (totalUndated > 0) {
    dataLimitations.push(
      `${totalUndated} stored record(s) have missing or invalid timestamps and were excluded from date-bounded totals instead of assigning synthetic dates.`
    );
  }
  if (input.searchConsole.status !== 'connected') {
    dataLimitations.push(
      `Google Search Console status is "${input.searchConsole.status}" — impressions, clicks, CTR, and average positions are unavailable.`
    );
  }

  if (category === 'executive') {
    metrics.push(
      computeSafeComparisonMetric('leads', 'Leads Recorded', leadCurr.count, leadPrev.count, 'verified', effectiveComparison),
      computeSafeComparisonMetric('appointments', 'Consultation Requests', aptCurr.count, aptPrev.count, 'verified', effectiveComparison),
      computeSafeComparisonMetric('proposals', 'Proposals Created', propCurr.count, propPrev.count, 'local_activity', effectiveComparison),
      computeSafeComparisonMetric('executions', 'SEO/Content Executions', execCurr.count, execPrev.count, 'local_activity', effectiveComparison),
      computeSafeComparisonMetric('briefs', 'Content Briefs Created', briefCurr.count, briefPrev.count, 'local_activity', effectiveComparison),
      computeSafeComparisonMetric('activities', 'Advisor Activity Events', actCurr.count, actPrev.count, 'local_activity', effectiveComparison)
    );
    for (const kpi of bi.executiveKpis) {
      rows.push({
        label: kpi.title,
        value: kpi.displayValue,
        dataKind: kpi.dataKind,
        note: `${kpi.status} · Source: ${kpi.dataSource}`,
      });
    }
    findings.push(
      `${bi.seoContentOverview.content.pagesAnalyzed} canonical public routes are analysed across Content Strategy & Conversion Intelligence.`,
      `${bi.conversionLeadOverview.totalLeads} total lead(s) stored privately in the local workspace (${bi.conversionLeadOverview.overdueFollowUps} overdue follow-up(s)).`
    );
    if (bi.careOperations) {
      const c = bi.careOperations;
      rows.push(
        { label: 'Care Operations — Active Websites', value: String(c.activeWebsites), dataKind: 'verified', note: `${c.healthyWebsites} Healthy · ${c.needsAttentionWebsites} Attention/Due · ${c.criticalWebsites} Critical · ${c.notYetCheckedWebsites} Not Yet Checked` },
        { label: 'Care Operations — Maintenance Tasks', value: `${c.completedTasks} done / ${c.upcomingTasks} upcoming / ${c.overdueTasks} overdue`, dataKind: 'local_activity', note: 'Aggregated count only — zero client PII included' },
        { label: 'Care Operations — Open Incidents', value: String(c.openIncidents), dataKind: 'local_activity', note: `${c.criticalOrHighOpenIncidents} critical/high priority` },
        { label: 'Care Operations — Verified Backups', value: String(c.verifiedBackups), dataKind: 'verified', note: `${c.pendingOrManualBackups} pending/manual/unverified` }
      );
      if (c.overdueTasks > 0) outstandingIssues.push(`Care & Maintenance: ${c.overdueTasks} overdue maintenance task(s).`);
      if (c.criticalOrHighOpenIncidents > 0) outstandingIssues.push(`Care & Maintenance: ${c.criticalOrHighOpenIncidents} critical/high open incident(s).`);
    }
    if (bi.supportDesk) {
      const s = bi.supportDesk;
      rows.push(
        { label: 'Support Desk — Total Tickets (Active)', value: `${s.totalTickets} (${s.activeTickets} active)`, dataKind: 'local_activity', note: `${s.resolvedTickets} resolved · ${s.closedTickets} closed · Zero client PII included` },
        { label: 'Support Desk — Overdue / Escalated', value: `${s.overdueTickets} overdue / ${s.escalatedTickets} escalated`, dataKind: 'local_activity', note: `${s.unassignedTickets} unassigned · ${s.highPriorityOrAbove} high+ priority` },
        { label: 'Support Desk — Avg First Response', value: s.avgFirstResponseMinutes !== null ? `${s.avgFirstResponseMinutes} min` : 'No responses recorded', dataKind: 'local_activity', note: 'Measured from recorded response entries only' }
      );
      if (s.overdueTickets > 0) outstandingIssues.push(`Support Desk: ${s.overdueTickets} overdue ticket(s) against internal targets.`);
      if (s.escalatedTickets > 0) outstandingIssues.push(`Support Desk: ${s.escalatedTickets} escalated ticket(s) open.`);
    }
    for (const h of bi.healthIndicators) {
      if (h.status === 'Action Required' || h.status === 'Needs Attention') {
        outstandingIssues.push(`${h.area} (${h.status}): ${h.reason}`);
      } else if (h.status === 'Healthy') {
        completedActions.push(`${h.area} is Healthy: ${h.reason}`);
      }
    }
    for (const rec of bi.recommendations.slice(0, 4)) {
      recommendedNextSteps.push(`[${rec.priority.toUpperCase()}] ${rec.title} (${rec.targetRouteOrModule})`);
    }
  } else if (category === 'growth_analytics') {
    metrics.push(
      computeSafeComparisonMetric('leads', 'CRM Leads Recorded', leadCurr.count, leadPrev.count, 'verified', effectiveComparison),
      computeSafeComparisonMetric('appointments', 'Consultation Bookings', aptCurr.count, aptPrev.count, 'verified', effectiveComparison)
    );
    const cl = bi.conversionLeadOverview;
    rows.push(
      { label: 'Total CRM Leads (All Time)', value: String(cl.totalLeads), dataKind: 'verified' },
      { label: 'Consultation Bookings in Period', value: String(aptCurr.count), dataKind: 'verified' },
      { label: 'New Leads in Period', value: String(leadCurr.count), dataKind: 'verified' },
      { label: 'Customer Account Registrations (Supabase)', value: 'Unavailable', dataKind: 'unavailable', note: 'Server-side Supabase credentials not configured' },
      { label: 'Verified Revenue (GBP)', value: 'Unavailable', dataKind: 'unavailable', note: 'No billing/invoice feed connected' }
    );
    for (const src of cl.bySource) {
      rows.push({
        label: `Source: ${src.label}`,
        value: `${src.count} (${src.percentage}%)`,
        dataKind: src.verified ? 'verified' : 'unavailable',
      });
    }
    findings.push('For deduplicated CareBot + consultation + UTM breakdowns and funnel conversion rates, use the Growth & Conversion CSV export.');
    dataLimitations.push('Personal contact details are excluded from all BI reports and exports.');
  } else if (category === 'seo_activity') {
    metrics.push(
      computeSafeComparisonMetric('seo_proposals', 'Proposals Created', propCurr.count, propPrev.count, 'local_activity', effectiveComparison),
      computeSafeComparisonMetric('seo_executions', 'Executions Completed', execCurr.count, execPrev.count, 'local_activity', effectiveComparison)
    );
    const ex = bi.seoContentOverview.execution;
    rows.push(
      { label: 'Recommendations Created (Total)', value: String(ex.recommendationsCreated), dataKind: 'local_activity' },
      { label: 'Recommendations Approved (Total)', value: String(ex.recommendationsApproved), dataKind: 'local_activity' },
      { label: 'Recommendations Executed (Total)', value: String(ex.recommendationsExecuted), dataKind: 'local_activity' },
      { label: 'Awaiting Execution', value: String(ex.recommendationsAwaitingExecution), dataKind: 'local_activity' },
      { label: 'Verification Failures', value: String(ex.verificationFailures), dataKind: 'local_activity' },
      { label: 'Rollbacks Recorded', value: String(ex.rollbackCount), dataKind: 'local_activity' },
      { label: 'Unresolved Technical SEO Issues', value: String(bi.seoContentOverview.unresolvedSeoIssues), dataKind: 'local_activity' },
      {
        label: 'Google Search Console Status',
        value: bi.seoContentOverview.searchConsoleStatus,
        dataKind: bi.seoContentOverview.searchConsoleSummary ? 'verified' : 'unavailable',
        note: bi.seoContentOverview.searchConsoleSummary
          ? `Clicks: ${bi.seoContentOverview.searchConsoleSummary.clicks}, Impressions: ${bi.seoContentOverview.searchConsoleSummary.impressions}`
          : 'Not connected — zero fabricated rankings or traffic displayed.',
      }
    );
    findings.push(`Latest competitor scan: ${bi.seoContentOverview.competitorScanAtIso || 'Not run yet'}.`);
    findings.push(`Latest UK/Surrey keyword research: ${bi.seoContentOverview.ukResearchAtIso || 'Not run yet'}.`);
    if (ex.verificationFailures > 0) {
      outstandingIssues.push(`${ex.verificationFailures} execution or verification failure(s) require investigation.`);
    }
    if (ex.recommendationsAwaitingExecution > 0) {
      outstandingIssues.push(`${ex.recommendationsAwaitingExecution} approved proposal(s) are waiting for execution confirmation.`);
    }
    completedActions.push(`${ex.recommendationsExecuted} execution(s) completed; ${ex.rollbackCount} rollback(s) logged.`);
    recommendedNextSteps.push('Keep executing approved SEO proposals one by one and confirm post-write verification status.');
  } else if (category === 'content_strategy') {
    metrics.push(
      computeSafeComparisonMetric('briefs_created', 'Content Briefs Created', briefCurr.count, briefPrev.count, 'local_activity', effectiveComparison)
    );
    const c = bi.seoContentOverview.content;
    rows.push(
      { label: 'Canonical Public Pages Analysed', value: String(c.pagesAnalyzed), dataKind: 'verified' },
      { label: 'Content Briefs Created', value: String(c.contentBriefsCreated), dataKind: 'local_activity' },
      { label: 'Improvements Awaiting Approval', value: String(c.improvementsAwaitingApproval), dataKind: 'local_activity' },
      { label: 'Internal Linking Opportunities', value: String(c.internalLinkOpportunities), dataKind: 'ai_interpretation' },
      { label: 'Content Overlap Alerts', value: String(c.overlapAlerts), dataKind: 'ai_interpretation' },
      { label: 'Keyword Mapping Coverage', value: String(c.keywordMapCoverage), dataKind: 'ai_interpretation' },
      { label: 'Cannibalisation Alerts', value: String(c.cannibalisationAlerts), dataKind: 'ai_interpretation' }
    );
    findings.push(`${input.contentStrategy.counts.contentOpportunities} content gap opportunities tracked (${input.contentStrategy.counts.highValueOpportunities} high value).`);
    if (c.overlapAlerts > 0) outstandingIssues.push(`${c.overlapAlerts} content overlap alert(s) need editorial differentiation.`);
    if (c.cannibalisationAlerts > 0) outstandingIssues.push(`${c.cannibalisationAlerts} keyword cannibalisation warning(s) flagged.`);
    completedActions.push(`${c.contentBriefsCreated} editable brief(s) created in workspace.`);
    recommendedNextSteps.push('Prioritise internal linking opportunities and queue reviewed briefs for human approval.');
  } else if (category === 'conversion_intelligence') {
    const conv = input.conversionIntelligence;
    metrics.push(
      computeSafeComparisonMetric('leads_in_period', 'Leads Recorded', leadCurr.count, leadPrev.count, 'verified', effectiveComparison),
      computeSafeComparisonMetric('bookings_in_period', 'Consultation Bookings', aptCurr.count, aptPrev.count, 'verified', effectiveComparison)
    );
    rows.push(
      { label: 'Public Routes Audited', value: String(conv.pagesAudited), dataKind: 'verified' },
      { label: 'Pages with Friction Flags', value: String(bi.conversionLeadOverview.conversionPagesWithOpportunities), dataKind: 'ai_interpretation' },
      { label: 'Total Recommendations', value: String(conv.recommendations.length), dataKind: 'ai_interpretation' }
    );
    for (const r of bi.conversionLeadOverview.conversionRecommendations) {
      rows.push({
        label: `[${r.priority.toUpperCase()}] ${r.targetRoute} — ${r.category}`,
        value: r.approvalStatus,
        dataKind: 'ai_interpretation',
        note: r.title,
      });
    }
    findings.push('Evaluation reflects structural HTML/content checks only (including email-only /contact/ per Owner Decision #54).');
    dataLimitations.push('Recommendations do not prove conversion lifts until live enquiries are measured after approved changes.');
    recommendedNextSteps.push('Queue unqueued high-priority conversion recommendations via the human approval workflow.');
  } else if (category === 'lead_pipeline') {
    metrics.push(
      computeSafeComparisonMetric('leads_added', 'New Leads Recorded', leadCurr.count, leadPrev.count, 'verified', effectiveComparison),
      computeSafeComparisonMetric('consultations_booked', 'Consultation Bookings', aptCurr.count, aptPrev.count, 'verified', effectiveComparison)
    );
    const cl = bi.conversionLeadOverview;
    rows.push(
      { label: 'Total Leads (All Time)', value: String(cl.totalLeads), dataKind: 'verified' },
      { label: 'New Leads', value: String(cl.newLeads), dataKind: 'verified' },
      { label: 'High-Priority Open Leads', value: String(cl.highPriorityOpenLeads), dataKind: 'verified' },
      { label: 'Follow-ups Scheduled', value: String(cl.followUpsScheduled), dataKind: 'verified' },
      { label: 'Overdue Follow-ups', value: String(cl.overdueFollowUps), dataKind: 'verified' },
      { label: 'Active Leads Without Follow-up', value: String(cl.leadsWithoutFollowUp), dataKind: 'verified' },
      { label: 'Completed Follow-up Activities', value: String(cl.completedFollowUps), dataKind: 'verified' }
    );
    for (const s of cl.byStatus) {
      rows.push({ label: `Status: ${s.label || LEAD_STATUS_META.new.label}`, value: String(s.count), dataKind: 'verified' });
    }
    for (const src of cl.bySource) {
      rows.push({
        label: `Source: ${src.label}`,
        value: `${src.count} (${src.percentage}%)`,
        dataKind: 'verified',
        note: src.verified ? 'Recorded attribution' : 'Missing attribution kept strictly Unknown',
      });
    }
    for (const lp of cl.landingPages) {
      rows.push({ label: `Landing Page: ${lp.routePath}`, value: String(lp.count), dataKind: 'verified' });
    }
    if (cl.overdueFollowUps > 0) outstandingIssues.push(`${cl.overdueFollowUps} overdue follow-up(s) require manual attention.`);
    if (cl.leadsWithoutFollowUp > 0) outstandingIssues.push(`${cl.leadsWithoutFollowUp} active lead(s) have no scheduled follow-up date.`);
    completedActions.push(`${cl.completedFollowUps} manual follow-up activity record(s) marked completed.`);
    recommendedNextSteps.push('Update missing attribution only when confirmed; never guess lead sources.');
    dataLimitations.push('Personal lead details (names, emails, notes) are intentionally excluded from this aggregated BI report.');
  } else if (category === 'automation_operational') {
    metrics.push(
      computeSafeComparisonMetric('activity_events', 'Activity Events Logged', actCurr.count, actPrev.count, 'local_activity', effectiveComparison)
    );
    const op = bi.operationalSummary;
    rows.push(
      { label: 'Total Scheduled Jobs', value: String(op.totalJobs), dataKind: 'local_activity' },
      { label: 'Jobs Succeeded', value: String(op.successfulJobs), dataKind: 'local_activity' },
      { label: 'Jobs Failed', value: String(op.failedJobs), dataKind: 'local_activity' },
      { label: 'Jobs Pending / Idle / Skipped', value: String(op.pendingOrIdleJobs), dataKind: 'local_activity' },
      { label: 'Total Retries Recorded', value: String(op.totalRetries), dataKind: 'local_activity' },
      { label: 'Last Successful Execution', value: op.lastSuccessAtIso || 'None recorded', dataKind: 'local_activity' },
      { label: 'Last Recorded Failure', value: op.lastFailureAtIso || 'None recorded', dataKind: 'local_activity' }
    );
    for (const j of op.jobs) {
      rows.push({
        label: `Job: ${j.label}`,
        value: j.status,
        dataKind: 'local_activity',
        note: `Enabled: ${j.enabled ? 'yes' : 'no'} · Retries: ${j.retryCount}${j.lastError ? ` · Error: ${redactPiiText(j.lastError)}` : ''}`,
      });
    }
    for (const rf of op.recurringFailures) {
      outstandingIssues.push(rf);
    }
    completedActions.push(`${op.successfulJobs} scheduled job(s) currently succeeded.`);
    if (bi.careOperations) {
      const c = bi.careOperations;
      rows.push(
        { label: 'Care Operations Active Clients (Count Only)', value: String(c.activeClients), dataKind: 'verified', note: 'Client names/emails excluded for privacy' },
        { label: 'Care Operations Active Websites (Count Only)', value: String(c.activeWebsites), dataKind: 'verified' },
        { label: 'Care Overdue Tasks', value: String(c.overdueTasks), dataKind: 'local_activity' },
        { label: 'Care Open Security Findings', value: String(c.openSecurityIssues), dataKind: 'local_activity' },
        { label: 'Care Active Internal Reminders', value: String(c.activeReminders), dataKind: 'local_activity' }
      );
    }
    if (bi.supportDesk) {
      const s = bi.supportDesk;
      rows.push(
        { label: 'Support Active Tickets (Count Only)', value: String(s.activeTickets), dataKind: 'local_activity', note: 'Zero client PII included' },
        { label: 'Support Overdue Tickets', value: String(s.overdueTickets), dataKind: 'local_activity' },
        { label: 'Support Unassigned Tickets', value: String(s.unassignedTickets), dataKind: 'local_activity' }
      );
    }
    recommendedNextSteps.push('Keep overlap locking and bounded retry logic intact; inspect failed jobs before re-running.');
  } else if (category === 'approval_execution') {
    metrics.push(
      computeSafeComparisonMetric('proposals_window', 'Proposals Created', propCurr.count, propPrev.count, 'local_activity', effectiveComparison),
      computeSafeComparisonMetric('executions_window', 'Executions Run', execCurr.count, execPrev.count, 'local_activity', effectiveComparison)
    );
    const statusBuckets = ['new', 'pending', 'approved', 'rejected', 'in_progress', 'completed', 'failed'];
    for (const st of statusBuckets) {
      const count = input.proposals.filter((p) => p.status === st).length;
      rows.push({
        label: `Proposal Status: ${st}`,
        value: String(count),
        dataKind: 'local_activity',
      });
    }
    const verifiedOk = input.executionHistory.filter((e) => e.verification?.status === 'verified').length;
    const manualReq = input.executionHistory.filter((e) => e.verification?.status === 'manual_required').length;
    const failedVer = input.executionHistory.filter((e) => e.verification?.status === 'failed').length;
    rows.push(
      { label: 'Verified Executions', value: String(verifiedOk), dataKind: 'local_activity' },
      { label: 'Manual Verification Required', value: String(manualReq), dataKind: 'local_activity' },
      { label: 'Verification Failed', value: String(failedVer), dataKind: 'local_activity' },
      { label: 'Rollbacks Executed', value: String(bi.seoContentOverview.execution.rollbackCount), dataKind: 'local_activity' }
    );
    completedActions.push(`${verifiedOk} execution(s) passed automated stored verification.`);
    if (failedVer > 0) outstandingIssues.push(`${failedVer} execution(s) failed post-write verification.`);
    recommendedNextSteps.push('Verify every executed change and retain rollback snapshots.');
  }

  return {
    category,
    categoryLabel: BI_REPORT_CATEGORIES[category],
    periodPreset: win.periodPreset,
    periodLabel: win.periodLabel,
    startDateIso: win.startDateIso,
    endDateIso: win.endDateIso,
    generatedAtIso,
    comparisonAvailable: effectiveComparison,
    comparisonReason: effectiveComparisonReason,
    previousStartDateIso: win.prevStartDateIso,
    previousEndDateIso: win.prevEndDateIso,
    metrics,
    rows,
    findings,
    outstandingIssues,
    completedActions,
    recommendedNextSteps,
    dataLimitations,
    privacyNotice: PRIVACY_NOTICE,
  };
}

export function serializeBiReportToCsv(report: BiReportPayload): {
  filename: string;
  csv: string;
} {
  const safeSlug = report.category.replace(/[^a-z0-9_-]+/gi, '-');
  const datePart = report.generatedAtIso.slice(0, 10);
  const filename = `wpcarepoint-bi-${safeSlug}-${report.periodPreset}-${datePart}.csv`;

  const lines: string[] = [];
  lines.push(['Section', 'Metric / Label', 'Value', 'Previous', 'Abs Delta', 'Pct Delta', 'Data Kind', 'Notes'].map(escapeCsvCell).join(','));

  lines.push(
    ['Meta', 'Report', report.categoryLabel, '', '', '', 'local_activity', report.periodLabel]
      .map(escapeCsvCell)
      .join(',')
  );
  lines.push(
    ['Meta', 'Generated At', report.generatedAtIso, '', '', '', 'verified', report.comparisonReason]
      .map(escapeCsvCell)
      .join(',')
  );
  lines.push(
    ['Meta', 'Privacy Notice', report.privacyNotice, '', '', '', 'verified', 'No lead PII or tokens exported']
      .map(escapeCsvCell)
      .join(',')
  );

  for (const m of report.metrics) {
    lines.push(
      [
        'Period Metric',
        m.label,
        String(m.currentValue),
        m.previousValue === null ? '' : String(m.previousValue),
        m.absoluteDelta === null ? '' : String(m.absoluteDelta),
        m.percentageDelta === null ? '' : `${m.percentageDelta}%`,
        m.dataKind,
        m.deltaNote,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  for (const r of report.rows) {
    lines.push(
      ['Detail', r.label, r.value, '', '', '', r.dataKind, r.note || '']
        .map(escapeCsvCell)
        .join(',')
    );
  }

  for (const f of report.findings) {
    lines.push(['Finding', f, '', '', '', '', 'local_activity', ''].map(escapeCsvCell).join(','));
  }
  for (const issue of report.outstandingIssues) {
    lines.push(['Outstanding Issue', issue, '', '', '', '', 'local_activity', ''].map(escapeCsvCell).join(','));
  }
  for (const step of report.recommendedNextSteps) {
    lines.push(['Recommended Next Step', step, '', '', '', '', 'ai_interpretation', 'Requires human approval where applicable'].map(escapeCsvCell).join(','));
  }
  for (const lim of report.dataLimitations) {
    lines.push(['Data Limitation', lim, '', '', '', '', 'verified', ''].map(escapeCsvCell).join(','));
  }

  return { filename, csv: `\uFEFF${lines.join('\r\n')}` };
}
