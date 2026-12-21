import { getAdminWorkspaceSnapshot } from '../admin/workspaceStore.ts';
import { getCareOperationsSnapshot, redactSensitiveSecrets } from '../care/careOperationsStore.ts';
import { getSupportDeskSnapshot } from '../support/supportDeskStore.ts';
import type {
  AiCallLogEntry,
  AiControlCentreSnapshot,
  AiFeatureActivationStatus,
  AiFeatureExecutionStatus,
  AiFeatureRegistryEntry,
  BusinessStrategyDoc,
  CentralResearchEntryDoc,
  CrossModuleInsight,
  PredictiveWarningItem,
  UnifiedAiReportEntry,
  UnifiedExecutionHistoryEntry,
} from '../../src/types/advisorPlatform.ts';
import type { AiAdvisorStoreSnapshot } from '../../src/types/aiAdvisor.ts';

function safeText(raw: unknown, maxLen = 280): string {
  const cleaned = redactSensitiveSecrets(String(raw ?? ''))
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted-email]')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen - 1)}…` : cleaned;
}

export function escapeControlCentreCsvCell(raw: unknown): string {
  const str = String(raw ?? '').replace(/\r?\n/g, ' ');
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export const KNOWN_AI_FEATURE_IDS = [
  'ai-daily-audit',
  'ai-proposal-generator',
  'ai-competitor-scan',
  'ai-uk-research',
  'ai-page-matrix',
  'ai-blog-plan',
  'ai-content-strategy',
  'ai-conversion-intelligence',
  'ai-lead-intelligence',
  'ai-business-intelligence',
  'ai-gsc-performance',
  'ai-automation-engine',
  'ai-ask-advisor',
  'ai-care-intelligence',
  'ai-support-intelligence',
  'ai-cross-module',
  'ai-business-strategist',
  'ai-platform-chat',
  'ai-carebot',
] as const;

export type KnownAiFeatureId = (typeof KNOWN_AI_FEATURE_IDS)[number];

export interface ControlCentreBuildInput {
  advisor: AiAdvisorStoreSnapshot | null;
  strategies: BusinessStrategyDoc[];
  researchEntries: CentralResearchEntryDoc[];
  crossModuleInsights: CrossModuleInsight[];
  predictiveWarnings: PredictiveWarningItem[];
  callLogs: AiCallLogEntry[];
  featureToggles: Record<string, boolean>;
  processingFeatureIds?: Set<string>;
  lastContextRefreshIso?: string | null;
}

function resolveEnabled(toggles: Record<string, boolean>, id: string, defaultValue = true): boolean {
  return typeof toggles[id] === 'boolean' ? toggles[id] : defaultValue;
}

function resolveActivationStatus(params: {
  enabledByAdmin: boolean;
  configMissing?: boolean;
  unavailable?: boolean;
  latestFailed?: boolean;
}): AiFeatureActivationStatus {
  if (params.unavailable) return 'unavailable';
  if (params.configMissing) return 'config_required';
  if (!params.enabledByAdmin) return 'available_disabled';
  if (params.latestFailed) return 'unhealthy';
  return 'active';
}

function resolveExecStatus(params: {
  processing?: boolean;
  lastIso: string | null;
  failed?: boolean;
}): AiFeatureExecutionStatus {
  if (params.processing) return 'processing';
  if (params.failed) return 'failed';
  if (params.lastIso) return 'completed';
  return 'never_run';
}

export function buildAiControlCentreSnapshot(input: ControlCentreBuildInput): AiControlCentreSnapshot {
  const {
    advisor,
    strategies,
    researchEntries,
    crossModuleInsights,
    predictiveWarnings,
    callLogs,
    featureToggles,
    processingFeatureIds,
    lastContextRefreshIso = null,
  } = input;

  const ws = (() => {
    try {
      return getAdminWorkspaceSnapshot();
    } catch {
      return null;
    }
  })();

  const care = (() => {
    try {
      return getCareOperationsSnapshot();
    } catch {
      return null;
    }
  })();

  const support = (() => {
    try {
      return getSupportDeskSnapshot();
    } catch {
      return null;
    }
  })();

  const geminiConfigured = Boolean(
    advisor?.geminiConfigured ||
      ((process.env.GEMINI_API_KEY || '').trim() &&
        process.env.GEMINI_API_KEY?.trim() !== 'MY_GEMINI_API_KEY')
  );

  const gsc = advisor?.searchConsole ?? null;
  const gscConnected = gsc?.status === 'connected';
  const latestReport = advisor?.latestReport ?? null;
  const liveComp = advisor?.liveCompetitorScan ?? null;
  const ukResearch = advisor?.ukLocalResearch ?? null;
  const contentStrategy = advisor?.contentStrategy ?? null;
  const conversion = advisor?.conversionIntelligence ?? null;
  const bi = advisor?.businessIntelligence ?? null;
  const automationJobs = advisor?.automationJobs ?? [];
  const failedJobs = automationJobs.filter((j) => j.status === 'failed');
  const proposals = advisor?.proposals ?? [];
  const pendingProposals = proposals.filter((p) => p.status === 'pending' || p.status === 'new').length;
  const carebotCfg = ws?.carebotConfig ?? null;

  const isProcessing = (id: string) => Boolean(processingFeatureIds?.has(id));
  const latestChatLog = callLogs.find((c) => c.featureId === 'ai-platform-chat' || c.operation === 'advisor_chat');
  const latestStratLog = callLogs.find(
    (c) =>
      c.featureId === 'ai-business-strategist' ||
      c.operation === 'business_strategy' ||
      c.operation === 'generate_strategy'
  );
  const latestCrossLog = callLogs.find((c) => c.featureId === 'ai-cross-module');
  const lastAutomRun =
    automationJobs
      .map((j) => j.lastRunAtIso)
      .filter((x): x is string => Boolean(x))
      .sort()
      .reverse()[0] ?? null;
  const lastExecError = advisor?.executionHistory?.find((e) => e.status === 'failed') ?? null;
  const lastAuditFailed = latestReport?.geminiStatus === 'quota-or-error';
  const lastCompFailed = liveComp?.geminiStatus === 'quota-or-error';
  const lastUkFailed = ukResearch?.geminiStatus === 'quota-or-error';

  const features: AiFeatureRegistryEntry[] = [
    {
      id: 'ai-daily-audit',
      name: 'Daily AI SEO & Demand Audit',
      description: 'Audits all 31 canonical routes with quantitative checks and 5-persona UK demand analysis.',
      module: 'SEO Intelligence',
      category: 'seo',
      availableFunctionality: ['31-route scoring', '5-persona council brief', 'UK demand scan', 'Grounded citations'],
      activationStatus: resolveActivationStatus({
        enabledByAdmin: resolveEnabled(featureToggles, 'ai-daily-audit'),
        unavailable: !advisor,
        latestFailed: lastAuditFailed,
      }),
      toggleable: true,
      enabledByAdmin: resolveEnabled(featureToggles, 'ai-daily-audit'),
      executionStatus: resolveExecStatus({
        processing: isProcessing('ai-daily-audit'),
        lastIso: latestReport?.generatedAtIso ?? null,
        failed: lastAuditFailed,
      }),
      lastExecutionIso: latestReport?.generatedAtIso ?? null,
      latestReportRef: latestReport ? `rep-audit-${latestReport.id}` : null,
      latestResultSummary: latestReport
        ? safeText(`${latestReport.headline} (${latestReport.quantitative.scores.overall}/100 internal score)`)
        : 'No daily audit run yet.',
      requiredPermissions: 'Admin password session (bearer token)',
      configRequirements: geminiConfigured
        ? []
        : ['GEMINI_API_KEY recommended for live AI synthesis (local scoring still operates).'],
      errorOrReason: lastAuditFailed
        ? safeText(latestReport?.geminiError || 'AI provider quota/error on last run.')
        : !geminiConfigured
          ? 'GEMINI_API_KEY not set — runs quantitative local audit only.'
          : null,
      endpointRef: 'POST /api/admin/advisor/run',
      dataSources: ['Public Website Routes', 'Visitor Telemetry', 'Competitor Watchlist'],
      canRunFromHub: true,
      runOptionsSchema: [
        {
          key: 'targetRoute',
          label: 'Scope (optional route focus)',
          type: 'text',
          placeholder: 'Leave blank for full 31-route audit or enter e.g. /services/',
        },
      ],
      openTarget: { kind: 'advisorSubTab', value: 'council' },
    },
    {
      id: 'ai-proposal-generator',
      name: 'Work Proposal Generator & Approval Queue',
      description: 'Prepares SEO, blog, and UX improvement drafts routed strictly to the human Approval Queue.',
      module: 'Approvals & Execution',
      category: 'seo',
      availableFunctionality: ['Pending-only proposals', 'Deduplication', 'Human approval gate', 'Before/after rollback'],
      activationStatus: resolveActivationStatus({
        enabledByAdmin: resolveEnabled(featureToggles, 'ai-proposal-generator'),
        unavailable: !advisor,
      }),
      toggleable: true,
      enabledByAdmin: resolveEnabled(featureToggles, 'ai-proposal-generator'),
      executionStatus: resolveExecStatus({
        processing: isProcessing('ai-proposal-generator'),
        lastIso: proposals[0]?.createdAtIso ?? null,
      }),
      lastExecutionIso: proposals[0]?.createdAtIso ?? null,
      latestReportRef: proposals[0] ? `rep-proposals-queue` : null,
      latestResultSummary: `${proposals.length} total proposal(s) — ${pendingProposals} awaiting review.`,
      requiredPermissions: 'Admin password session (bearer token)',
      configRequirements: geminiConfigured
        ? []
        : ['GEMINI_API_KEY recommended for AI drafting (deterministic drafts available).'],
      errorOrReason: null,
      endpointRef: 'POST /api/admin/advisor/proposals/generate',
      dataSources: ['Latest AI Audit', 'Content Strategy', 'SEO Overrides'],
      canRunFromHub: true,
      runOptionsSchema: [
        {
          key: 'topic',
          label: 'Optional focus topic',
          type: 'text',
          placeholder: 'e.g. WordPress maintenance retainers UK',
        },
      ],
      openTarget: { kind: 'advisorSubTab', value: 'queue' },
    },
    {
      id: 'ai-competitor-scan',
      name: 'Live Competitor Gap Scanner',
      description: 'Scans the configured UK WordPress agency watchlist safely to surface schema and content gaps.',
      module: 'Research & Competitor Analysis',
      category: 'research',
      availableFunctionality: ['Watchlist scanning', 'Gap diffing', 'Schema pattern detection', 'Scan history'],
      activationStatus: resolveActivationStatus({
        enabledByAdmin: resolveEnabled(featureToggles, 'ai-competitor-scan'),
        unavailable: !advisor,
        latestFailed: lastCompFailed,
      }),
      toggleable: true,
      enabledByAdmin: resolveEnabled(featureToggles, 'ai-competitor-scan'),
      executionStatus: resolveExecStatus({
        processing: isProcessing('ai-competitor-scan'),
        lastIso: liveComp?.scannedAtIso ?? null,
        failed: lastCompFailed,
      }),
      lastExecutionIso: liveComp?.scannedAtIso ?? null,
      latestReportRef: liveComp ? `rep-comp-${liveComp.id}` : null,
      latestResultSummary: liveComp
        ? `${liveComp.agenciesReachable}/${liveComp.agenciesScanned} agencies scanned; ${liveComp.newGapTermsSinceLastScan.length} new gap term(s).`
        : 'No competitor scan recorded yet.',
      requiredPermissions: 'Admin password session (bearer token)',
      configRequirements: (advisor?.competitorWatchlist?.length ?? 0) === 0
        ? ['Add at least one agency URL to Competitor Watchlist.']
        : [],
      errorOrReason: lastCompFailed
        ? safeText(liveComp?.geminiError || 'AI synthesis returned an error on last competitor scan.')
        : null,
      endpointRef: 'POST /api/admin/advisor/competitors/scan',
      dataSources: ['Competitor Watchlist', 'Public Agency Pages (untrusted)'],
      canRunFromHub: true,
      runOptionsSchema: [
        {
          key: 'force',
          label: 'Bypass cooldown cache',
          type: 'boolean',
          defaultValue: false,
        },
      ],
      openTarget: { kind: 'advisorSubTab', value: 'competitors' },
    },
    {
      id: 'ai-uk-research',
      name: 'UK & Surrey Keyword Research',
      description: 'Generates regional UK and Surrey search intent clusters, seasonal angles, and route blueprints.',
      module: 'Research & Competitor Analysis',
      category: 'research',
      availableFunctionality: ['Regional intent mapping', 'Seasonal buyer problems', '10-min dedupe cache', 'Route blueprints'],
      activationStatus: resolveActivationStatus({
        enabledByAdmin: resolveEnabled(featureToggles, 'ai-uk-research'),
        unavailable: !advisor,
        latestFailed: lastUkFailed,
      }),
      toggleable: true,
      enabledByAdmin: resolveEnabled(featureToggles, 'ai-uk-research'),
      executionStatus: resolveExecStatus({
        processing: isProcessing('ai-uk-research'),
        lastIso: ukResearch?.generatedAtIso ?? null,
        failed: lastUkFailed,
      }),
      lastExecutionIso: ukResearch?.generatedAtIso ?? null,
      latestReportRef: ukResearch ? `rep-uk-${ukResearch.id}` : null,
      latestResultSummary: ukResearch
        ? `${ukResearch.regionFocus}: ${ukResearch.regionalSearchQueries.length} queries, readiness ${ukResearch.ukLocalReadinessScore}/100.`
        : 'No UK/Surrey keyword research run yet.',
      requiredPermissions: 'Admin password session (bearer token)',
      configRequirements: [],
      errorOrReason: lastUkFailed
        ? safeText(ukResearch?.geminiError || 'AI synthesis error on last keyword research run.')
        : null,
      endpointRef: 'POST /api/admin/advisor/uk-research',
      dataSources: ['Canonical UK Routes', 'Historical Research Archive'],
      canRunFromHub: true,
      runOptionsSchema: [
        {
          key: 'regionFocus',
          label: 'UK region focus',
          type: 'select',
          options: [
            'All England & Surrey',
            'Surrey & South East',
            'London & Home Counties',
            'UK National',
          ],
          defaultValue: 'All England & Surrey',
        },
        {
          key: 'seedTopic',
          label: 'Optional seed topic',
          type: 'text',
          placeholder: 'e.g. WooCommerce speed optimisation',
        },
      ],
      openTarget: { kind: 'advisorSubTab', value: 'ukLocal' },
    },
    {
      id: 'ai-page-matrix',
      name: '31-Page SEO & Metadata Matrix',
      description: 'Inspects metadata lengths, H1/H2 structure, schema coverage, and route-level SEO scores.',
      module: 'SEO Intelligence',
      category: 'seo',
      availableFunctionality: ['Route SEO audit', 'Weakest-page ranking', 'Metadata diff view', 'Schema validation'],
      activationStatus: resolveActivationStatus({
        enabledByAdmin: resolveEnabled(featureToggles, 'ai-page-matrix'),
        unavailable: !advisor,
      }),
      toggleable: true,
      enabledByAdmin: resolveEnabled(featureToggles, 'ai-page-matrix'),
      executionStatus: resolveExecStatus({
        processing: isProcessing('ai-page-matrix'),
        lastIso: latestReport?.generatedAtIso ?? contentStrategy?.generatedAtIso ?? null,
      }),
      lastExecutionIso: latestReport?.generatedAtIso ?? contentStrategy?.generatedAtIso ?? null,
      latestReportRef: contentStrategy ? 'rep-content-strategy' : null,
      latestResultSummary: latestReport
        ? `${latestReport.quantitative.scores.pagesAudited} pages scanned; avg score ${latestReport.quantitative.scores.overall}/100.`
        : `${contentStrategy?.pagesAnalyzed ?? 0} pages indexed in Content Strategy.`,
      requiredPermissions: 'Admin password session (bearer token)',
      configRequirements: [],
      errorOrReason: null,
      endpointRef: 'GET /api/admin/advisor/status',
      dataSources: ['Public Website Routes', 'CMS SEO Overrides'],
      canRunFromHub: true,
      openTarget: { kind: 'advisorSubTab', value: 'pages' },
    },
    {
      id: 'ai-blog-plan',
      name: 'Blog Plan & Editorial Briefs',
      description: 'Manages competitor-gap UK blog plans and editable content briefs ready for human approval.',
      module: 'Content Strategy',
      category: 'content',
      availableFunctionality: ['Editorial brief CRUD', 'Gap-driven blog plan', 'Send to Approval Queue', 'Built-in slug guard'],
      activationStatus: resolveActivationStatus({
        enabledByAdmin: resolveEnabled(featureToggles, 'ai-blog-plan'),
        unavailable: !advisor,
      }),
      toggleable: true,
      enabledByAdmin: resolveEnabled(featureToggles, 'ai-blog-plan'),
      executionStatus: resolveExecStatus({
        processing: isProcessing('ai-blog-plan'),
        lastIso: contentStrategy?.briefs?.[0]?.updatedAtIso ?? latestReport?.generatedAtIso ?? null,
      }),
      lastExecutionIso: contentStrategy?.briefs?.[0]?.updatedAtIso ?? latestReport?.generatedAtIso ?? null,
      latestReportRef: latestReport ? `rep-blog-plan` : null,
      latestResultSummary: `${latestReport?.blogContentPlan?.length ?? 0} planned blog idea(s); ${contentStrategy?.briefs?.length ?? 0} saved brief(s).`,
      requiredPermissions: 'Admin password session (bearer token)',
      configRequirements: [],
      errorOrReason: null,
      endpointRef: 'POST /api/admin/advisor/briefs',
      dataSources: ['Content Strategy', 'Built-in Blog Slugs', 'Latest AI Audit'],
      canRunFromHub: false,
      openTarget: { kind: 'advisorSubTab', value: 'blogPlan' },
    },
    {
      id: 'ai-content-strategy',
      name: 'Content Strategy & Keyword Overlap Engine',
      description: 'Maps keywords to routes, scores internal content quality heuristics, and spots overlaps/links.',
      module: 'Content Strategy',
      category: 'content',
      availableFunctionality: ['Keyword-to-page map', 'Overlap detection', 'Internal linking plan', '8-dimension heuristic score'],
      activationStatus: resolveActivationStatus({
        enabledByAdmin: resolveEnabled(featureToggles, 'ai-content-strategy'),
        unavailable: !advisor,
      }),
      toggleable: true,
      enabledByAdmin: resolveEnabled(featureToggles, 'ai-content-strategy'),
      executionStatus: resolveExecStatus({
        processing: isProcessing('ai-content-strategy'),
        lastIso: contentStrategy?.generatedAtIso ?? null,
      }),
      lastExecutionIso: contentStrategy?.generatedAtIso ?? null,
      latestReportRef: contentStrategy ? 'rep-content-strategy' : null,
      latestResultSummary: contentStrategy
        ? `${contentStrategy.pagesAnalyzed} pages analysed; ${contentStrategy.overlaps.length} overlap(s), ${contentStrategy.internalLinkOpportunities.length} link opportunity(ies).`
        : 'Content strategy snapshot not generated yet.',
      requiredPermissions: 'Admin password session (bearer token)',
      configRequirements: [],
      errorOrReason: null,
      endpointRef: 'POST /api/admin/advisor/strategy/refresh',
      dataSources: ['Public Website Routes', 'CMS Blog Posts', 'SEO Overrides', 'Keyword History'],
      canRunFromHub: true,
      openTarget: { kind: 'advisorSubTab', value: 'strategy' },
    },
    {
      id: 'ai-conversion-intelligence',
      name: 'Conversion Optimisation & Friction Audit',
      description: 'Audits CTA clarity, trust signals, and page friction while keeping /contact/ email-only (Decision #54).',
      module: 'Conversion Optimisation',
      category: 'conversion',
      availableFunctionality: ['CTA & trust scoring', 'Friction flags', 'Approval-gated recommendations', 'Decision #54 guard'],
      activationStatus: resolveActivationStatus({
        enabledByAdmin: resolveEnabled(featureToggles, 'ai-conversion-intelligence'),
        unavailable: !advisor,
      }),
      toggleable: true,
      enabledByAdmin: resolveEnabled(featureToggles, 'ai-conversion-intelligence'),
      executionStatus: resolveExecStatus({
        processing: isProcessing('ai-conversion-intelligence'),
        lastIso: conversion?.generatedAtIso ?? null,
      }),
      lastExecutionIso: conversion?.generatedAtIso ?? null,
      latestReportRef: conversion ? 'rep-conversion-audit' : null,
      latestResultSummary: conversion
        ? `${conversion.pagesAudited} routes audited; ${conversion.recommendations.length} conversion recommendation(s).`
        : 'Conversion audit not available yet.',
      requiredPermissions: 'Admin password session (bearer token)',
      configRequirements: [],
      errorOrReason: null,
      endpointRef: 'GET /api/admin/advisor/conversion',
      dataSources: ['Public Website Routes', 'Visitor Telemetry', 'Decision #54 Policy'],
      canRunFromHub: true,
      openTarget: { kind: 'advisorSubTab', value: 'conversion' },
    },
    {
      id: 'ai-lead-intelligence',
      name: 'Lead Pipeline Intelligence',
      description: 'Aggregates enquiry pipeline stages, source attribution (unknown when missing), and overdue follow-ups.',
      module: 'Lead Intelligence',
      category: 'conversion',
      availableFunctionality: ['Zero-PII pipeline counts', 'Overdue follow-up alerts', 'Source attribution summary', 'Growth actions'],
      activationStatus: resolveActivationStatus({
        enabledByAdmin: resolveEnabled(featureToggles, 'ai-lead-intelligence'),
        unavailable: !conversion,
      }),
      toggleable: true,
      enabledByAdmin: resolveEnabled(featureToggles, 'ai-lead-intelligence'),
      executionStatus: resolveExecStatus({
        processing: isProcessing('ai-lead-intelligence'),
        lastIso: conversion?.generatedAtIso ?? null,
      }),
      lastExecutionIso: conversion?.generatedAtIso ?? null,
      latestReportRef: conversion ? 'rep-lead-intelligence' : null,
      latestResultSummary: conversion
        ? `${conversion.leadPipeline.totalLeads} total enquiries, ${conversion.leadPipeline.newCount} new, ${conversion.leadPipeline.overdueFollowUps} overdue follow-up(s).`
        : 'Lead intelligence awaiting workspace data.',
      requiredPermissions: 'Admin password session (zero PII exposed in BI/AI)',
      configRequirements: [],
      errorOrReason: null,
      endpointRef: 'GET /api/admin/advisor/conversion',
      dataSources: ['Enquiries & Leads (aggregated counts only)', 'Appointments Summary'],
      canRunFromHub: true,
      openTarget: { kind: 'adminTab', value: 'leads' },
    },
    {
      id: 'ai-business-intelligence',
      name: 'Unified Business Intelligence & Reports',
      description: 'Computes 12 executive KPIs, 7 health indicators, and formula-safe reports across 7 categories.',
      module: 'Business Intelligence',
      category: 'bi',
      availableFunctionality: ['12 executive KPIs', '7 report categories × 5 periods', 'Formula-safe CSV', 'PII-free aggregates'],
      activationStatus: resolveActivationStatus({
        enabledByAdmin: resolveEnabled(featureToggles, 'ai-business-intelligence'),
        unavailable: !bi,
      }),
      toggleable: true,
      enabledByAdmin: resolveEnabled(featureToggles, 'ai-business-intelligence'),
      executionStatus: resolveExecStatus({
        processing: isProcessing('ai-business-intelligence'),
        lastIso: bi?.generatedAtIso ?? null,
      }),
      lastExecutionIso: bi?.generatedAtIso ?? null,
      latestReportRef: bi ? 'rep-bi-executive' : null,
      latestResultSummary: bi
        ? `${bi.executiveKpis.length} KPIs, ${bi.healthIndicators.length} health indicators, ${bi.recommendations.length} recommendation(s).`
        : 'BI snapshot unavailable.',
      requiredPermissions: 'Admin password session (zero PII in exports)',
      configRequirements: [],
      errorOrReason: null,
      endpointRef: 'GET /api/admin/advisor/bi',
      dataSources: ['AI Advisor', 'Care Operations Aggregates', 'Support Desk Aggregates', 'Lead Aggregates'],
      canRunFromHub: true,
      openTarget: { kind: 'advisorSubTab', value: 'bi' },
    },
    {
      id: 'ai-gsc-performance',
      name: 'Google Search Console Performance Sync',
      description: 'Connects verified clicks, impressions, CTR, and position data directly from Google Search Console.',
      module: 'SEO Intelligence',
      category: 'seo',
      availableFunctionality: ['Search query sync', 'Page performance history', 'Verified-only display'],
      activationStatus: resolveActivationStatus({
        enabledByAdmin: resolveEnabled(featureToggles, 'ai-gsc-performance'),
        configMissing: !gscConnected && gsc?.status !== 'error',
        latestFailed: gsc?.status === 'error',
      }),
      toggleable: false,
      enabledByAdmin: gscConnected,
      executionStatus: resolveExecStatus({
        processing: isProcessing('ai-gsc-performance'),
        lastIso: gsc?.lastSyncedAtIso ?? null,
        failed: gsc?.status === 'error',
      }),
      lastExecutionIso: gsc?.lastSyncedAtIso ?? null,
      latestReportRef: gsc?.latestSnapshot ? 'rep-gsc-performance' : null,
      latestResultSummary: gscConnected
        ? `Connected to ${gsc?.siteUrl || 'configured property'}.`
        : 'Not connected — awaiting Google Search Console credentials.',
      requiredPermissions: 'Admin session + verified GSC property access',
      configRequirements: gscConnected
        ? []
        : [
            gsc?.setupHint ||
              'Configure GSC_SITE_URL and Google Search Console service account or access token on the server.',
          ],
      errorOrReason: !gscConnected
        ? safeText(gsc?.errorMessage || gsc?.setupHint || 'Google Search Console credentials are not configured on this server.')
        : null,
      endpointRef: 'POST /api/admin/advisor/gsc/sync',
      dataSources: ['Google Search Console API (external)'],
      canRunFromHub: false,
      openTarget: { kind: 'advisorSubTab', value: 'performance' },
    },
    {
      id: 'ai-automation-engine',
      name: 'Smart Automation Scheduler & Safety Lock',
      description: 'Runs bounded, single-flight internal cycles for monitoring, summaries, and overdue reminders.',
      module: 'Smart Automation',
      category: 'automation',
      availableFunctionality: ['Bounded retries', 'Overlap lock', 'Job health history', 'Zero auto-emails'],
      activationStatus: resolveActivationStatus({
        enabledByAdmin: resolveEnabled(featureToggles, 'ai-automation-engine'),
        unavailable: !advisor,
        latestFailed: failedJobs.length > 0,
      }),
      toggleable: true,
      enabledByAdmin: resolveEnabled(featureToggles, 'ai-automation-engine'),
      executionStatus: resolveExecStatus({
        processing: automationJobs.some((j) => j.status === 'running') || isProcessing('ai-automation-engine'),
        lastIso: lastAutomRun,
        failed: failedJobs.length > 0,
      }),
      lastExecutionIso: lastAutomRun,
      latestReportRef: automationJobs.length > 0 ? 'rep-automation-health' : null,
      latestResultSummary: `${automationJobs.length} job(s) configured (${failedJobs.length} failed).`,
      requiredPermissions: 'Admin password session (bearer token)',
      configRequirements: [],
      errorOrReason: failedJobs.length > 0
        ? safeText(`${failedJobs.length} job(s) currently failed: ${failedJobs.map((j) => j.label).join(', ')}`)
        : null,
      endpointRef: 'POST /api/admin/advisor/automation/run-cycle',
      dataSources: ['Advisor Automation Jobs', 'Activity Logs'],
      canRunFromHub: true,
      runOptionsSchema: [
        {
          key: 'force',
          label: 'Force immediate cycle (bypass interval)',
          type: 'boolean',
          defaultValue: false,
        },
      ],
      openTarget: { kind: 'advisorSubTab', value: 'automation' },
    },
    {
      id: 'ai-ask-advisor',
      name: 'Ask Advisor (Classic Q&A)',
      description: 'Single-turn grounded SEO and UK market advisor referencing your latest site audit and watchlist.',
      module: 'SEO Intelligence',
      category: 'assistant',
      availableFunctionality: ['Grounded Q&A', 'Multi-engine checklists', 'Source citations', 'Saved Q&A history'],
      activationStatus: resolveActivationStatus({
        enabledByAdmin: resolveEnabled(featureToggles, 'ai-ask-advisor'),
        unavailable: !advisor,
      }),
      toggleable: true,
      enabledByAdmin: resolveEnabled(featureToggles, 'ai-ask-advisor'),
      executionStatus: resolveExecStatus({
        processing: isProcessing('ai-ask-advisor'),
        lastIso: advisor?.askHistory?.[0]?.createdAtIso ?? null,
      }),
      lastExecutionIso: advisor?.askHistory?.[0]?.createdAtIso ?? null,
      latestReportRef: null,
      latestResultSummary: `${advisor?.askHistory?.length ?? 0} saved question(s) answered.`,
      requiredPermissions: 'Admin password session (bearer token)',
      configRequirements: geminiConfigured
        ? []
        : ['GEMINI_API_KEY recommended for live Gemini answers.'],
      errorOrReason: !geminiConfigured ? 'GEMINI_API_KEY not configured.' : null,
      endpointRef: 'POST /api/admin/advisor/ask',
      dataSources: ['Latest AI Audit', 'Competitor Watchlist', 'UK Routes'],
      canRunFromHub: false,
      openTarget: { kind: 'advisorSubTab', value: 'ask' },
    },
    {
      id: 'ai-care-intelligence',
      name: 'WordPress Care & Maintenance Intelligence',
      description: 'Analyses read-only HTTP/TLS checks, overdue tasks, unverified backups, and open incidents.',
      module: 'WordPress Care & Maintenance',
      category: 'care',
      availableFunctionality: ['Health-check analysis', 'Backup risk alerts', 'Incident trends', 'Pending-only AI queue'],
      activationStatus: resolveActivationStatus({
        enabledByAdmin: resolveEnabled(featureToggles, 'ai-care-intelligence'),
        unavailable: !care,
      }),
      toggleable: true,
      enabledByAdmin: resolveEnabled(featureToggles, 'ai-care-intelligence'),
      executionStatus: resolveExecStatus({
        processing: isProcessing('ai-care-intelligence'),
        lastIso: care?.checks?.[0]?.checkedAtIso ?? care?.lastAutomationRun?.ranAtIso ?? null,
      }),
      lastExecutionIso: care?.checks?.[0]?.checkedAtIso ?? care?.lastAutomationRun?.ranAtIso ?? null,
      latestReportRef: care ? 'rep-care-health' : null,
      latestResultSummary: care
        ? `${care.summary.metrics.activeWebsites} active website(s), ${care.summary.metrics.overdueTasks} overdue task(s), ${care.recommendations.length} recommendation(s).`
        : 'Care Operations store unavailable.',
      requiredPermissions: 'Admin password session (bearer token)',
      configRequirements: [],
      errorOrReason: null,
      endpointRef: 'GET /api/admin/care/overview',
      dataSources: ['Managed Websites', 'HTTP/TLS Checks', 'Maintenance Tasks', 'Backups & Security'],
      canRunFromHub: true,
      openTarget: { kind: 'adminTab', value: 'care' },
    },
    {
      id: 'ai-support-intelligence',
      name: 'Support Desk Intelligence',
      description: 'Identifies recurring technical ticket categories, SLA pressures, and internal KB gaps with zero PII.',
      module: 'Support Desk Intelligence',
      category: 'support',
      availableFunctionality: ['Recurring issue detection', 'SLA warning summary', 'KB gap suggestions', 'Pending-only AI queue'],
      activationStatus: resolveActivationStatus({
        enabledByAdmin: resolveEnabled(featureToggles, 'ai-support-intelligence'),
        unavailable: !support,
      }),
      toggleable: true,
      enabledByAdmin: resolveEnabled(featureToggles, 'ai-support-intelligence'),
      executionStatus: resolveExecStatus({
        processing: isProcessing('ai-support-intelligence'),
        lastIso: support?.lastAutomationRun?.ranAtIso ?? support?.tickets?.[0]?.updatedAtIso ?? null,
      }),
      lastExecutionIso: support?.lastAutomationRun?.ranAtIso ?? support?.tickets?.[0]?.updatedAtIso ?? null,
      latestReportRef: support ? 'rep-support-intel' : null,
      latestResultSummary: support
        ? `${support.metrics.activeTickets} active ticket(s), ${support.metrics.overdueTickets} overdue, ${support.recommendations.length} recommendation(s).`
        : 'Support Desk store unavailable.',
      requiredPermissions: 'Admin password session (client emails & internal notes stripped)',
      configRequirements: [],
      errorOrReason: null,
      endpointRef: 'GET /api/admin/support/overview',
      dataSources: ['Support Tickets (aggregated)', 'Internal Knowledge Base', 'SLA Rules'],
      canRunFromHub: true,
      openTarget: { kind: 'adminTab', value: 'support' },
    },
    {
      id: 'ai-cross-module',
      name: 'Cross-Module Reasoning & Predictive Insights',
      description: 'Connects 16 zero-PII internal sources to spot relationships and classify risks honestly.',
      module: 'Business Growth & Strategy',
      category: 'strategy',
      availableFunctionality: ['16-source context cache', 'Evidence-backed correlations', 'Observed vs Hypothesis tags', 'Zero-PII digest'],
      activationStatus: resolveActivationStatus({
        enabledByAdmin: resolveEnabled(featureToggles, 'ai-cross-module'),
        unavailable: false,
      }),
      toggleable: true,
      enabledByAdmin: resolveEnabled(featureToggles, 'ai-cross-module'),
      executionStatus: resolveExecStatus({
        processing: isProcessing('ai-cross-module'),
        lastIso: lastContextRefreshIso ?? latestCrossLog?.completedAtIso ?? latestCrossLog?.atIso ?? null,
        failed: latestCrossLog?.status === 'failed',
      }),
      lastExecutionIso: lastContextRefreshIso ?? latestCrossLog?.completedAtIso ?? latestCrossLog?.atIso ?? null,
      latestReportRef: crossModuleInsights.length > 0 || predictiveWarnings.length > 0 ? 'rep-cross-module' : null,
      latestResultSummary: `${crossModuleInsights.length} cross-module insight(s) and ${predictiveWarnings.length} warning(s) active.`,
      requiredPermissions: 'Admin password session (bearer token)',
      configRequirements: [],
      errorOrReason: latestCrossLog?.status === 'failed' ? safeText(latestCrossLog.errorMessage) : null,
      endpointRef: 'POST /api/admin/advisor/platform/context/refresh',
      dataSources: ['All 16 Approved Internal Sources (zero PII)'],
      canRunFromHub: true,
      openTarget: { kind: 'platformSection', value: 'cross' },
    },
    {
      id: 'ai-business-strategist',
      name: 'AI Business Strategist & Action Planner',
      description: 'Generates 15-field strategies across 11 business areas and converts them into approval-gated plans.',
      module: 'Business Growth & Strategy',
      category: 'strategy',
      availableFunctionality: ['15-field strategy generator', 'Gemini + local fallback', 'Archive & compare', 'Convert to Action Plan'],
      activationStatus: resolveActivationStatus({
        enabledByAdmin: resolveEnabled(featureToggles, 'ai-business-strategist'),
        latestFailed: latestStratLog?.status === 'failed',
      }),
      toggleable: true,
      enabledByAdmin: resolveEnabled(featureToggles, 'ai-business-strategist'),
      executionStatus: resolveExecStatus({
        processing: isProcessing('ai-business-strategist'),
        lastIso: strategies[0]?.createdAtIso ?? null,
        failed: latestStratLog?.status === 'failed',
      }),
      lastExecutionIso: strategies[0]?.createdAtIso ?? null,
      latestReportRef: strategies[0] ? `rep-strat-${strategies[0].id}` : null,
      latestResultSummary: `${strategies.length} saved strategy document(s).`,
      requiredPermissions: 'Admin password session (bearer token)',
      configRequirements: geminiConfigured
        ? []
        : ['GEMINI_API_KEY optional (deterministic local strategy builder active).'],
      errorOrReason: latestStratLog?.status === 'failed' ? safeText(latestStratLog.errorMessage) : null,
      endpointRef: 'POST /api/admin/advisor/platform/strategies/generate',
      dataSources: ['16-Source Central Context', 'Cross-Module Insights', 'Project Memory'],
      canRunFromHub: true,
      runOptionsSchema: [
        {
          key: 'businessArea',
          label: 'Business area',
          type: 'select',
          options: [
            'Business operations',
            'WordPress service delivery',
            'Maintenance services',
            'Support operations',
            'SEO performance',
            'Website content strategy',
            'Conversion optimisation',
            'Lead management',
            'Client experience',
            'Workflow efficiency',
            'Operational automation',
          ],
          defaultValue: 'Business operations',
        },
        {
          key: 'focusPrompt',
          label: 'Optional focus prompt',
          type: 'text',
          placeholder: 'e.g. Reduce overdue care tasks this quarter',
        },
      ],
      openTarget: { kind: 'platformSection', value: 'strategist' },
    },
    {
      id: 'ai-platform-chat',
      name: 'Multi-Turn AI Specialist Chat & Quality Gate',
      description: 'Contextual multi-turn chat across 8 specialist roles with prompt-injection & secret protection.',
      module: 'Technical Analysis',
      category: 'assistant',
      availableFunctionality: ['8 specialist personas', 'Session history', 'Prompt-injection defense', 'Decision #54 quality gate'],
      activationStatus: resolveActivationStatus({
        enabledByAdmin: resolveEnabled(featureToggles, 'ai-platform-chat'),
        latestFailed: latestChatLog?.status === 'failed',
      }),
      toggleable: true,
      enabledByAdmin: resolveEnabled(featureToggles, 'ai-platform-chat'),
      executionStatus: resolveExecStatus({
        processing: isProcessing('ai-platform-chat'),
        lastIso: latestChatLog?.atIso ?? null,
        failed: latestChatLog?.status === 'failed',
      }),
      lastExecutionIso: latestChatLog?.atIso ?? null,
      latestReportRef: null,
      latestResultSummary: `${callLogs.filter((c) => c.operation === 'advisor_chat').length} logged specialist chat turn(s).`,
      requiredPermissions: 'Admin password session (bearer token)',
      configRequirements: geminiConfigured
        ? []
        : ['GEMINI_API_KEY optional (responds from verified local context when absent).'],
      errorOrReason: latestChatLog?.status === 'failed' ? safeText(latestChatLog.errorMessage) : null,
      endpointRef: 'POST /api/admin/advisor/platform/chat',
      dataSources: ['16-Source Central Context', 'Project Memory', 'Quality Control Rules'],
      canRunFromHub: false,
      openTarget: { kind: 'platformSection', value: 'chat' },
    },
    {
      id: 'ai-carebot',
      name: 'CareBot Public Site Assistant Config',
      description: 'Existing configurable UK knowledge assistant setting managed in /69admin.',
      module: 'Technical Analysis',
      category: 'assistant',
      availableFunctionality: ['Assistant prompt & status config', 'UK guidance rules'],
      activationStatus: resolveActivationStatus({
        enabledByAdmin: Boolean(carebotCfg?.enabled),
        configMissing: !carebotCfg,
      }),
      toggleable: false,
      enabledByAdmin: Boolean(carebotCfg?.enabled),
      executionStatus: carebotCfg?.enabled ? 'idle' : 'never_run',
      lastExecutionIso: null,
      latestReportRef: null,
      latestResultSummary: carebotCfg
        ? carebotCfg.enabled
          ? 'CareBot configuration is enabled in /69admin.'
          : 'CareBot configuration exists and is currently disabled.'
        : 'CareBot configuration has not been initialised yet.',
      requiredPermissions: 'Admin password session (managed inside CareBot tab)',
      configRequirements: carebotCfg
        ? []
        : ['Open the CareBot tab in /69admin to save initial configuration.'],
      errorOrReason: !carebotCfg ? 'No CareBot configuration record saved yet.' : null,
      endpointRef: 'PUT /api/admin/carebot-config',
      dataSources: ['CareBot Workspace Config'],
      canRunFromHub: false,
      openTarget: { kind: 'adminTab', value: 'carebot' },
    },
  ];

  // Unified AI Reports Centre (strictly derived from real existing snapshots/records)
  const reports: UnifiedAiReportEntry[] = [];

  if (latestReport) {
    reports.push({
      id: `rep-audit-${latestReport.id}`,
      title: `SEO & UK Demand Audit — ${latestReport.ukDateKey}`,
      reportType: 'SEO Analysis Report',
      featureId: 'ai-daily-audit',
      featureName: 'Daily AI SEO & Demand Audit',
      module: 'SEO Intelligence',
      generatedAtIso: latestReport.generatedAtIso,
      reportingPeriod: latestReport.ukDateKey,
      status: latestReport.geminiStatus === 'quota-or-error' ? 'error' : 'available',
      keyFindings: [
        safeText(latestReport.headline, 200),
        safeText(latestReport.executiveSummary, 260),
        ...latestReport.ukDemandNow.currentUkProblems.slice(0, 2).map((x) => safeText(x, 180)),
      ].filter(Boolean),
      evidence: [
        `Overall internal audit score: ${latestReport.quantitative.scores.overall}/100 (${latestReport.quantitative.scores.pagesAudited} pages scanned).`,
        `Model: ${latestReport.modelUsed} (${latestReport.geminiStatus}).`,
      ],
      recommendations: latestReport.uxAndConversionActions
        .slice(0, 4)
        .map((a) => safeText(`${a.targetPath}: ${a.action}`, 180)),
      priority: latestReport.quantitative.scores.overall < 70 ? 'high' : 'medium',
      approvalStatus: pendingProposals > 0 ? 'pending' : 'not_applicable',
      openTarget: { kind: 'advisorSubTab', value: 'council' },
    });

    reports.push({
      id: 'rep-blog-plan',
      title: `UK Blog Content Plan — ${latestReport.ukDateKey}`,
      reportType: 'Content Strategy Report',
      featureId: 'ai-blog-plan',
      featureName: 'Blog Plan & Editorial Briefs',
      module: 'Content Strategy',
      generatedAtIso: latestReport.generatedAtIso,
      reportingPeriod: latestReport.ukDateKey,
      status: latestReport.blogContentPlan.length > 0 ? 'available' : 'partial',
      keyFindings: latestReport.blogContentPlan
        .slice(0, 4)
        .map((b) => safeText(`${b.title} (${b.slugSuggestion})`, 180)),
      evidence: [`${latestReport.blogContentPlan.length} blog opportunity(ies) generated from latest audit.`],
      recommendations: latestReport.blogContentPlan
        .slice(0, 3)
        .map((b) => safeText(b.whyDemandNow, 180)),
      priority: 'medium',
      approvalStatus: 'pending',
      openTarget: { kind: 'advisorSubTab', value: 'blogPlan' },
    });
  }

  if (liveComp) {
    reports.push({
      id: `rep-comp-${liveComp.id}`,
      title: `Competitor Gap Scan — ${liveComp.ukTimestampLabel}`,
      reportType: 'Competitor Research Report',
      featureId: 'ai-competitor-scan',
      featureName: 'Live Competitor Gap Scanner',
      module: 'Research & Competitor Analysis',
      generatedAtIso: liveComp.scannedAtIso,
      reportingPeriod: liveComp.ukTimestampLabel,
      status: liveComp.geminiStatus === 'quota-or-error' ? 'error' : 'available',
      keyFindings: [
        `${liveComp.agenciesReachable}/${liveComp.agenciesScanned} UK agency websites scanned.`,
        ...liveComp.contentStrategyTakeaways.slice(0, 3).map((x) => safeText(x, 180)),
      ],
      evidence: [
        `New gap terms since previous scan: ${liveComp.newGapTermsSinceLastScan.length}.`,
        ...liveComp.schemaPatternsSummary.slice(0, 2).map((x) => safeText(x, 160)),
      ],
      recommendations: liveComp.strategicBreakdowns
        .slice(0, 3)
        .map((s) => safeText(`${s.competitorUrl}: ${s.howWpcBeatsThem}`, 180)),
      priority: 'medium',
      approvalStatus: 'not_applicable',
      openTarget: { kind: 'advisorSubTab', value: 'competitors' },
    });
  }

  if (ukResearch) {
    reports.push({
      id: `rep-uk-${ukResearch.id}`,
      title: `UK & Surrey Keyword Research — ${ukResearch.regionFocus}`,
      reportType: 'Keyword-to-Page Analysis',
      featureId: 'ai-uk-research',
      featureName: 'UK & Surrey Keyword Research',
      module: 'Research & Competitor Analysis',
      generatedAtIso: ukResearch.generatedAtIso,
      reportingPeriod: ukResearch.seasonalContextLabel,
      status: ukResearch.geminiStatus === 'quota-or-error' ? 'error' : 'available',
      keyFindings: [
        safeText(ukResearch.executiveOverview, 240),
        `UK local readiness score: ${ukResearch.ukLocalReadinessScore}/100 (internal heuristic).`,
      ],
      evidence: [
        `${ukResearch.regionalSearchQueries.length} regional search queries analysed.`,
        `${ukResearch.surreyMentionCount} Surrey signals, ${ukResearch.ukEntityMentionCount} UK entity signals.`,
      ],
      recommendations: ukResearch.targetSeoStructures
        .slice(0, 3)
        .map((t) => safeText(`${t.routePath}: ${t.recommendedH1}`, 160)),
      priority: 'medium',
      approvalStatus: 'not_applicable',
      openTarget: { kind: 'advisorSubTab', value: 'ukLocal' },
    });
  }

  if (contentStrategy) {
    reports.push({
      id: 'rep-content-strategy',
      title: `Website Content Quality & Keyword-to-Page Report`,
      reportType: 'Website Content Quality Report',
      featureId: 'ai-content-strategy',
      featureName: 'Content Strategy & Keyword Overlap Engine',
      module: 'Content Strategy',
      generatedAtIso: contentStrategy.generatedAtIso,
      reportingPeriod: 'Current Snapshot',
      status: 'available',
      keyFindings: [
        `${contentStrategy.pagesAnalyzed} routes analysed; ${contentStrategy.counts.pagesNeedingImprovement} flagged for improvement.`,
        `${contentStrategy.overlaps.length} keyword/content overlap finding(s).`,
        `${contentStrategy.internalLinkOpportunities.length} internal linking opportunity(ies).`,
      ],
      evidence: [
        ...contentStrategy.overlaps.slice(0, 3).map((o) => safeText(`${o.routes.join(', ')}: ${o.sharedTerms.slice(0, 4).join(', ')}`, 160)),
      ],
      recommendations: contentStrategy.improvements
        .slice(0, 4)
        .map((imp) => safeText(`${imp.routePath}: ${imp.reasons[0] || imp.recommendedTitle || 'Review page structure'}`, 180)),
      priority: contentStrategy.overlaps.length > 0 ? 'high' : 'medium',
      approvalStatus: 'not_applicable',
      openTarget: { kind: 'advisorSubTab', value: 'strategy' },
    });

    if (contentStrategy.internalLinkOpportunities.length > 0) {
      reports.push({
        id: 'rep-internal-links',
        title: `Internal Linking Opportunity Report (${contentStrategy.internalLinkOpportunities.length})`,
        reportType: 'Internal Linking Report',
        featureId: 'ai-content-strategy',
        featureName: 'Content Strategy & Keyword Overlap Engine',
        module: 'Content Strategy',
        generatedAtIso: contentStrategy.generatedAtIso,
        reportingPeriod: 'Current Snapshot',
        status: 'available',
        keyFindings: contentStrategy.internalLinkOpportunities
          .slice(0, 4)
          .map((l) => safeText(`${l.fromRoute} → ${l.toRoute} ("${l.suggestedAnchorText}")`, 180)),
        evidence: [`Derived directly from ${contentStrategy.pagesAnalyzed} scanned canonical routes.`],
        recommendations: contentStrategy.internalLinkOpportunities
          .slice(0, 3)
          .map((l) => safeText(l.reason, 180)),
        priority: 'medium',
        approvalStatus: 'not_applicable',
        openTarget: { kind: 'advisorSubTab', value: 'strategy' },
      });
    }
  }

  if (conversion) {
    reports.push({
      id: 'rep-conversion-audit',
      title: `Conversion Optimisation Audit (${conversion.pagesAudited} Routes)`,
      reportType: 'Conversion Analysis',
      featureId: 'ai-conversion-intelligence',
      featureName: 'Conversion Optimisation & Friction Audit',
      module: 'Conversion Optimisation',
      generatedAtIso: conversion.generatedAtIso,
      reportingPeriod: 'Current Snapshot',
      status: 'available',
      keyFindings: [
        `${conversion.pagesAudited} routes checked for CTA visibility, trust signals & friction.`,
        `${conversion.recommendations.length} conversion improvement recommendation(s) available.`,
      ],
      evidence: [safeText(conversion.dataIntegrityNotice, 220)],
      recommendations: conversion.recommendations
        .slice(0, 4)
        .map((r) => safeText(`${r.targetRoute}: ${r.title}`, 180)),
      priority: conversion.recommendations.some((r) => r.priority === 'high') ? 'high' : 'medium',
      approvalStatus: 'not_applicable',
      openTarget: { kind: 'advisorSubTab', value: 'conversion' },
    });

    reports.push({
      id: 'rep-lead-intelligence',
      title: 'Lead Pipeline Intelligence Summary (Zero PII)',
      reportType: 'Lead Intelligence Report',
      featureId: 'ai-lead-intelligence',
      featureName: 'Lead Pipeline Intelligence',
      module: 'Lead Intelligence',
      generatedAtIso: conversion.generatedAtIso,
      reportingPeriod: 'Current Pipeline',
      status: 'available',
      keyFindings: [
        `Total enquiries: ${conversion.leadPipeline.totalLeads} (${conversion.leadPipeline.newCount} new, ${conversion.leadPipeline.qualifiedCount} qualified, ${conversion.leadPipeline.wonCount} won).`,
        `Overdue follow-ups: ${conversion.leadPipeline.overdueFollowUps}.`,
      ],
      evidence: ['Strictly aggregated pipeline counts; individual names/emails excluded.'],
      recommendations: conversion.growthRecommendations
        .slice(0, 3)
        .map((r) => safeText(r.title, 180)),
      priority: conversion.leadPipeline.overdueFollowUps > 0 ? 'high' : 'low',
      approvalStatus: 'not_applicable',
      openTarget: { kind: 'adminTab', value: 'leads' },
    });
  }

  if (bi) {
    reports.push({
      id: 'rep-bi-executive',
      title: 'Executive Business Intelligence Report',
      reportType: 'Business Intelligence Report',
      featureId: 'ai-business-intelligence',
      featureName: 'Unified Business Intelligence & Reports',
      module: 'Business Intelligence',
      generatedAtIso: bi.generatedAtIso,
      reportingPeriod: 'Current Overview',
      status: 'available',
      keyFindings: bi.executiveKpis
        .slice(0, 5)
        .map((k) => safeText(`${k.title}: ${k.displayValue}`, 140)),
      evidence: [safeText(bi.dataIntegrityNotice, 220)],
      recommendations: bi.recommendations
        .slice(0, 4)
        .map((r) => safeText(r.title, 180)),
      priority: bi.healthIndicators.some((h) => h.status === 'Action Required') ? 'high' : 'medium',
      approvalStatus: 'not_applicable',
      openTarget: { kind: 'advisorSubTab', value: 'bi' },
    });
  }

  if (care) {
    reports.push({
      id: 'rep-care-health',
      title: 'WordPress Care & Website Health Summary',
      reportType: 'Maintenance & Health Report',
      featureId: 'ai-care-intelligence',
      featureName: 'WordPress Care & Maintenance Intelligence',
      module: 'WordPress Care & Maintenance',
      generatedAtIso: care.checks?.[0]?.checkedAtIso ?? care.activityLog?.[0]?.atIso ?? null,
      reportingPeriod: 'Live Operations',
      status: care.summary.metrics.activeWebsites > 0 ? 'available' : 'partial',
      keyFindings: [
        `${care.summary.metrics.activeClients} active client(s), ${care.summary.metrics.activeWebsites} active website(s).`,
        `${care.summary.metrics.overdueTasks} overdue maintenance task(s), ${care.summary.metrics.openIncidents} open incident(s).`,
      ],
      evidence: [`${care.checks.length} read-only HTTP/TLS check(s) recorded.`],
      recommendations: care.recommendations
        .slice(0, 4)
        .map((r) => safeText(r.title, 180)),
      priority: care.summary.metrics.overdueTasks > 0 || care.summary.metrics.openIncidents > 0 ? 'high' : 'low',
      approvalStatus: 'not_applicable',
      openTarget: { kind: 'adminTab', value: 'care' },
    });
  }

  if (support) {
    reports.push({
      id: 'rep-support-intel',
      title: 'Support Desk Intelligence Summary (Zero PII)',
      reportType: 'Support Desk Analysis',
      featureId: 'ai-support-intelligence',
      featureName: 'Support Desk Intelligence',
      module: 'Support Desk Intelligence',
      generatedAtIso: support.tickets?.[0]?.updatedAtIso ?? support.lastAutomationRun?.ranAtIso ?? null,
      reportingPeriod: 'Live Operations',
      status: support.metrics.totalTickets > 0 ? 'available' : 'partial',
      keyFindings: [
        `${support.metrics.activeTickets} active ticket(s), ${support.metrics.escalatedTickets} escalated, ${support.metrics.overdueTickets} overdue.`,
        `${support.kbArticles.length} internal Knowledge Base guide(s).`,
      ],
      evidence: ['Aggregated ticket metrics only; zero client emails or internal-only notes included.'],
      recommendations: support.recommendations
        .slice(0, 4)
        .map((r) => safeText(r.title, 180)),
      priority: support.metrics.escalatedTickets > 0 || support.metrics.overdueTickets > 0 ? 'high' : 'low',
      approvalStatus: 'not_applicable',
      openTarget: { kind: 'adminTab', value: 'support' },
    });
  }

  if (crossModuleInsights.length > 0 || predictiveWarnings.length > 0) {
    reports.push({
      id: 'rep-cross-module',
      title: `Cross-Module Intelligence & Risk Report (${crossModuleInsights.length} Insights)`,
      reportType: 'Technical Issue & Cross-Module Report',
      featureId: 'ai-cross-module',
      featureName: 'Cross-Module Reasoning & Predictive Insights',
      module: 'Business Growth & Strategy',
      generatedAtIso: lastContextRefreshIso ?? latestCrossLog?.atIso ?? null,
      reportingPeriod: 'Live 16-Source Context',
      status: 'available',
      keyFindings: [
        ...crossModuleInsights.slice(0, 4).map((i) => safeText(`[${i.pair}] ${i.title}`, 180)),
        ...predictiveWarnings.slice(0, 2).map((w) => safeText(`[${w.classification}] ${w.detectedPattern}`, 180)),
      ],
      evidence: crossModuleInsights.slice(0, 4).flatMap((i) => i.sourceRefs.slice(0, 2)),
      recommendations: crossModuleInsights.slice(0, 4).map((i) => safeText(i.recommendedAction, 180)),
      priority: crossModuleInsights.some((i) => i.severity === 'critical')
        ? 'critical'
        : crossModuleInsights.some((i) => i.severity === 'high')
          ? 'high'
          : 'medium',
      approvalStatus: 'not_applicable',
      openTarget: { kind: 'platformSection', value: 'cross' },
    });
  }

  for (const s of strategies.slice(0, 12)) {
    reports.push({
      id: `rep-strat-${s.id}`,
      title: safeText(s.title, 140),
      reportType: 'Cross-Module AI Strategy Report',
      featureId: 'ai-business-strategist',
      featureName: 'AI Business Strategist & Action Planner',
      module: 'Business Growth & Strategy',
      generatedAtIso: s.createdAtIso,
      reportingPeriod: s.businessArea,
      status: 'available',
      keyFindings: [safeText(s.currentSituation, 200), safeText(s.opportunityOrProblem, 200)],
      evidence: s.evidence.slice(0, 4).map((e) => safeText(e, 180)),
      recommendations: s.implementationPhases.slice(0, 4).map((p) => safeText(p, 180)),
      priority: s.priority === 'critical' || s.priority === 'high' ? s.priority : 'medium',
      approvalStatus: s.status === 'approved' ? 'approved' : s.status === 'archived' ? 'not_applicable' : 'pending',
      openTarget: { kind: 'platformSection', value: 'strategist' },
    });
  }

  for (const r of researchEntries.slice(0, 8)) {
    reports.push({
      id: `rep-res-${r.id}`,
      title: safeText(r.topic, 140),
      reportType: 'Research Report',
      featureId: 'ai-uk-research',
      featureName: 'Central Research Centre',
      module: 'Research & Competitor Analysis',
      generatedAtIso: r.createdAtIso,
      reportingPeriod: r.category,
      status: 'available',
      keyFindings: r.findings.slice(0, 4).map((f) => safeText(f, 220)),
      evidence: r.evidenceSources.slice(0, 4).map((x) => safeText(`${x.label}: ${x.urlOrRef}`, 140)),
      recommendations: r.recommendedActions.slice(0, 3).map((x) => safeText(x, 180)),
      priority: 'low',
      approvalStatus: 'not_applicable',
      openTarget: { kind: 'platformSection', value: 'research' },
    });
  }

  if (automationJobs.length > 0) {
    reports.push({
      id: 'rep-automation-health',
      title: 'Smart Automation Job Health Summary',
      reportType: 'Technical Issue Report',
      featureId: 'ai-automation-engine',
      featureName: 'Smart Automation Scheduler & Safety Lock',
      module: 'Smart Automation',
      generatedAtIso: lastAutomRun,
      reportingPeriod: 'Scheduler State',
      status: failedJobs.length > 0 ? 'error' : 'available',
      keyFindings: automationJobs.slice(0, 5).map((j) => safeText(`${j.label}: ${j.status}`, 120)),
      evidence: [`${failedJobs.length} failed job(s), ${lastExecError ? '1+ failed execution(s)' : '0 failed executions'}.`],
      recommendations: failedJobs.length > 0
        ? ['Inspect Automation & Logs for root cause before manually retrying.']
        : ['All automation jobs are operating within safety bounds.'],
      priority: failedJobs.length > 0 ? 'high' : 'info',
      approvalStatus: 'not_applicable',
      openTarget: { kind: 'advisorSubTab', value: 'automation' },
    });
  }

  // Unified Execution History (real records only — zero invented history!)
  const executionHistory: UnifiedExecutionHistoryEntry[] = [];

  const featureById = new Map(features.map((f) => [f.id, f]));
  for (const log of callLogs.slice(0, 60)) {
    const featId =
      log.featureId && featureById.has(log.featureId)
        ? log.featureId
        : log.operation === 'business_strategy' || log.operation === 'generate_strategy'
          ? 'ai-business-strategist'
          : log.operation === 'advisor_chat'
            ? 'ai-platform-chat'
            : 'ai-cross-module';
    const meta = featureById.get(featId);
    const featName = meta?.name || featId;
    executionHistory.push({
      id: `eh-plat-${log.id}`,
      featureId: featId,
      featureName: featName,
      module: meta?.module || 'Business Growth & Strategy',
      executedAtIso: log.completedAtIso || log.atIso,
      startedAtIso: log.startedAtIso || log.atIso,
      completedAtIso: log.completedAtIso || log.atIso,
      durationMs: log.durationMs,
      requestedAnalysis: log.operation.replace(/_/g, ' '),
      dataSourcesUsed:
        log.dataSourcesUsed && log.dataSourcesUsed.length > 0
          ? log.dataSourcesUsed
          : meta?.dataSources || ['16-Source Central Context', 'Project Memory'],
      resultSummary:
        log.resultSummary ||
        `${log.mode === 'gemini' ? `Gemini (${log.model || 'configured'})` : 'Deterministic local'} — ${log.durationMs}ms`,
      status: log.status === 'failed' ? 'failed' : log.status === 'fallback' ? 'fallback' : 'completed',
      errorDetails: log.errorMessage ? safeText(log.errorMessage, 260) : null,
      reportRef:
        log.reportRef !== undefined
          ? log.reportRef
          : featId === 'ai-business-strategist' && strategies[0]
            ? `rep-strat-${strategies[0].id}`
            : meta?.latestReportRef ?? null,
      approvalOutcome: null,
      retryable: Boolean(log.status === 'failed' && meta?.canRunFromHub && meta.activationStatus !== 'config_required'),
      origin: 'platform',
    });
  }

  for (const ex of (advisor?.executionHistory ?? []).slice(0, 40)) {
    executionHistory.push({
      id: `eh-adv-exec-${ex.id}`,
      featureId: 'ai-proposal-generator',
      featureName: 'Work Proposal Generator & Approval Queue',
      module: 'Approvals & Execution',
      executedAtIso: ex.completedAtIso || ex.startedAtIso,
      startedAtIso: ex.startedAtIso || null,
      completedAtIso: ex.completedAtIso || null,
      durationMs:
        ex.startedAtIso && ex.completedAtIso
          ? Math.max(0, Date.parse(ex.completedAtIso) - Date.parse(ex.startedAtIso))
          : null,
      requestedAnalysis: `${ex.operation} (${ex.target})`,
      dataSourcesUsed: ['Approved Proposal', 'Local Workspace Store'],
      resultSummary: safeText(ex.summary, 220),
      status: ex.status === 'failed' ? 'failed' : 'completed',
      errorDetails: ex.errorMessage ? safeText(ex.errorMessage, 260) : null,
      reportRef: null,
      approvalOutcome: ex.rolledBackAtIso ? 'Rolled back' : ex.approvedAtIso ? 'Approved & executed' : 'Executed',
      retryable: false,
      origin: 'advisor',
    });
  }

  for (const act of (advisor?.activityLog ?? []).slice(0, 40)) {
    const featId =
      act.actionType === 'competitor-scan'
        ? 'ai-competitor-scan'
        : act.actionType === 'uk-research'
          ? 'ai-uk-research'
          : act.actionType === 'daily-audit'
            ? 'ai-daily-audit'
            : act.actionType === 'automation-run'
              ? 'ai-automation-engine'
              : act.actionType === 'platform-strategy-generated'
                ? 'ai-business-strategist'
                : act.actionType === 'ask-advisor'
                  ? 'ai-ask-advisor'
                  : 'ai-proposal-generator';
    executionHistory.push({
      id: `eh-adv-act-${act.id}`,
      featureId: featId,
      featureName: act.actionType.replace(/-/g, ' '),
      module: 'AI Advisor',
      executedAtIso: act.timestampIso,
      requestedAnalysis: act.actionType.replace(/-/g, ' '),
      dataSourcesUsed: ['AI Advisor Store'],
      resultSummary: safeText(act.summary, 220),
      status: act.status === 'error' ? 'failed' : 'completed',
      errorDetails: act.status === 'error' ? safeText(act.summary, 220) : null,
      reportRef: null,
      approvalOutcome: null,
      origin: 'advisor',
    });
  }

  for (const ev of (care?.activityLog ?? [])
    .filter((e) => e.entityType === 'automation' || e.entityType === 'recommendation' || e.entityType === 'health_check')
    .slice(0, 25)) {
    executionHistory.push({
      id: `eh-care-${ev.id}`,
      featureId: 'ai-care-intelligence',
      featureName: 'WordPress Care & Maintenance Intelligence',
      module: 'WordPress Care & Maintenance',
      executedAtIso: ev.atIso,
      requestedAnalysis: `${ev.entityType}: ${ev.action}`,
      dataSourcesUsed: ['Care Operations Store'],
      resultSummary: safeText(ev.summary, 220),
      status: 'completed',
      errorDetails: null,
      reportRef: 'rep-care-health',
      approvalOutcome: ev.entityType === 'recommendation' ? 'Pending review' : null,
      origin: 'care',
    });
  }

  for (const ev of (support?.activityLog ?? [])
    .filter((e) => e.entityType === 'automation' || e.entityType === 'recommendation' || e.entityType === 'report')
    .slice(0, 25)) {
    executionHistory.push({
      id: `eh-sup-${ev.id}`,
      featureId: 'ai-support-intelligence',
      featureName: 'Support Desk Intelligence',
      module: 'Support Desk Intelligence',
      executedAtIso: ev.atIso,
      requestedAnalysis: `${ev.entityType}: ${ev.action}`,
      dataSourcesUsed: ['Support Desk Store (zero PII)'],
      resultSummary: safeText(ev.summary, 220),
      status: 'completed',
      errorDetails: null,
      reportRef: 'rep-support-intel',
      approvalOutcome: ev.entityType === 'recommendation' ? 'Pending review' : null,
      origin: 'support',
    });
  }

  executionHistory.sort((a, b) => Date.parse(b.executedAtIso) - Date.parse(a.executedAtIso));

  const summary = {
    totalDiscovered: features.length,
    activeCount: features.filter((f) => f.activationStatus === 'active').length,
    disabledCount: features.filter((f) => f.activationStatus === 'available_disabled').length,
    configRequiredCount: features.filter((f) => f.activationStatus === 'config_required').length,
    permissionRequiredCount: features.filter((f) => f.activationStatus === 'permission_required').length,
    unavailableCount: features.filter((f) => f.activationStatus === 'unavailable').length,
    unhealthyCount: features.filter((f) => f.activationStatus === 'unhealthy').length,
    processingCount: features.filter((f) => f.executionStatus === 'processing').length,
    completedAnalyses: executionHistory.filter((e) => e.status === 'completed' || e.status === 'fallback').length,
    failedExecutions: executionHistory.filter((e) => e.status === 'failed').length,
    reportsAvailable: reports.filter((r) => r.status === 'available' || r.status === 'partial').length,
    pendingRecommendations: pendingProposals,
  };

  return {
    generatedAtIso: new Date().toISOString(),
    summary,
    features,
    reports,
    executionHistory: executionHistory.slice(0, 120),
    privacyNotice:
      'All reports and execution history entries exclude raw client emails, passwords, API keys, bearer tokens, and internal-only support notes.',
  };
}

export function serializeUnifiedReportToCsv(report: UnifiedAiReportEntry): {
  filename: string;
  csv: string;
} {
  const safeSlug = report.id.replace(/[^a-z0-9-_]/gi, '-').slice(0, 60);
  const rows: string[][] = [
    ['Section', 'Content'],
    ['Report Title', report.title],
    ['Report Type', report.reportType],
    ['Feature', report.featureName],
    ['Module', report.module],
    ['Generated At', report.generatedAtIso ?? 'Not recorded'],
    ['Reporting Period', report.reportingPeriod ?? 'Not specified'],
    ['Status', report.status],
    ['Priority', report.priority],
    ['Approval Status', report.approvalStatus],
    ...report.keyFindings.map((f, i) => [`Key Finding ${i + 1}`, f]),
    ...report.evidence.map((e, i) => [`Evidence ${i + 1}`, e]),
    ...report.recommendations.map((r, i) => [`Recommendation ${i + 1}`, r]),
  ];
  const csv = `\uFEFF${rows.map((r) => r.map((c) => escapeControlCentreCsvCell(c)).join(',')).join('\r\n')}\r\n`;
  return { filename: `wpcarepoint-ai-report-${safeSlug}.csv`, csv };
}

export function serializeUnifiedReportToMarkdown(report: UnifiedAiReportEntry): {
  filename: string;
  markdown: string;
} {
  const safeSlug = report.id.replace(/[^a-z0-9-_]/gi, '-').slice(0, 60);
  const lines = [
    `# ${report.title}`,
    '',
    `- **Report Type:** ${report.reportType}`,
    `- **Feature:** ${report.featureName}`,
    `- **Module:** ${report.module}`,
    `- **Generated:** ${report.generatedAtIso ?? 'Not recorded'}`,
    `- **Period:** ${report.reportingPeriod ?? 'Not specified'}`,
    `- **Status:** ${report.status}`,
    `- **Priority:** ${report.priority}`,
    `- **Approval Status:** ${report.approvalStatus}`,
    '',
    '## Key Findings',
    ...(report.keyFindings.length > 0 ? report.keyFindings.map((f) => `- ${f}`) : ['- No findings recorded.']),
    '',
    '## Evidence & Source References',
    ...(report.evidence.length > 0 ? report.evidence.map((e) => `- ${e}`) : ['- None recorded.']),
    '',
    '## Recommendations',
    ...(report.recommendations.length > 0 ? report.recommendations.map((r) => `- ${r}`) : ['- No recommendations recorded.']),
    '',
  ];
  return { filename: `wpcarepoint-ai-report-${safeSlug}.md`, markdown: lines.join('\n') };
}
