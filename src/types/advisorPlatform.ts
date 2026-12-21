export type EpistemicLabel =
  | 'verified_data'
  | 'recorded_activity'
  | 'historical_record'
  | 'ai_interpretation'
  | 'missing_unavailable';

export type AdvisorSpecialistRole =
  | 'seo_strategist'
  | 'content_strategist'
  | 'conversion_specialist'
  | 'wp_technical'
  | 'maintenance_ops'
  | 'support_ops'
  | 'bi_analyst'
  | 'growth_strategist';

export interface SpecialistRoleMeta {
  id: AdvisorSpecialistRole;
  label: string;
  shortLabel: string;
  focusArea: string;
  primarySources: string[];
  responsibility: string;
}

export const ADVISOR_SPECIALIST_ROLES: SpecialistRoleMeta[] = [
  {
    id: 'seo_strategist',
    label: 'SEO Strategist',
    shortLabel: 'SEO',
    focusArea: 'Technical SEO, metadata, schema & internal links',
    primarySources: ['public_routes', 'seo_history', 'keyword_research', 'competitor_research'],
    responsibility: 'Evaluate page-level SEO gaps, keyword overlap, and approval-gated metadata improvements.',
  },
  {
    id: 'content_strategist',
    label: 'Content Strategist',
    shortLabel: 'Content',
    focusArea: 'UK service content, blog strategy & editorial briefs',
    primarySources: ['content_strategy', 'keyword_research', 'competitor_research', 'public_routes'],
    responsibility: 'Identify content gaps supporting commercial service pages without fabricating search volumes.',
  },
  {
    id: 'conversion_specialist',
    label: 'Conversion Optimisation Specialist',
    shortLabel: 'Conversion',
    focusArea: 'CTAs, service page clarity & lead flow',
    primarySources: ['conversion_audits', 'lead_pipeline', 'public_routes'],
    responsibility: 'Improve visitor clarity and enquiry readiness while keeping /contact/ email-only (Decision #54).',
  },
  {
    id: 'wp_technical',
    label: 'WordPress Technical Advisor',
    shortLabel: 'WP Tech',
    focusArea: 'Recurring technical faults, health & KB guidance',
    primarySources: ['health_history', 'security_backups', 'support_tickets', 'kb_articles'],
    responsibility: 'Surface technical patterns across client websites and reusable internal troubleshooting guides.',
  },
  {
    id: 'maintenance_ops',
    label: 'Maintenance Operations Advisor',
    shortLabel: 'Care Ops',
    focusArea: 'Schedules, backups, security reviews & incidents',
    primarySources: ['care_operations', 'health_history', 'security_backups', 'maintenance_schedules'],
    responsibility: 'Track overdue care tasks, backup verification gaps, and recurring site incidents.',
  },
  {
    id: 'support_ops',
    label: 'Support Operations Advisor',
    shortLabel: 'Support',
    focusArea: 'Ticket triage, internal targets & recurring issues',
    primarySources: ['support_tickets', 'kb_articles', 'care_operations'],
    responsibility: 'Identify SLA risk, escalations, and recurring client issue categories without auto-closing tickets.',
  },
  {
    id: 'bi_analyst',
    label: 'Business Intelligence Analyst',
    shortLabel: 'BI',
    focusArea: 'Cross-module metrics, bottlenecks & reporting integrity',
    primarySources: ['bi_metrics', 'lead_pipeline', 'automation_logs', 'approval_history'],
    responsibility: 'Summarise verified operational metrics and surface missing or stale reporting feeds.',
  },
  {
    id: 'growth_strategist',
    label: 'Business Growth Strategist',
    shortLabel: 'Growth',
    focusArea: 'Phased operations, service delivery & prioritisation',
    primarySources: ['bi_metrics', 'content_strategy', 'conversion_audits', 'support_tickets', 'care_operations'],
    responsibility: 'Prepare evidence-backed qualitative strategies with dependencies, risks, and success criteria.',
  },
];

export interface IntelligenceSourceDescriptor {
  id: string;
  label: string;
  module: string;
  status: 'fresh' | 'stale' | 'partial' | 'missing';
  epistemicLabel: EpistemicLabel;
  lastUpdatedIso: string | null;
  itemCount: number;
  summary: string;
  privacyHandling: string;
  issueNote: string | null;
}

export interface IntelligenceContextSummary {
  generatedAtIso: string;
  cacheHit: boolean;
  cacheAgeSeconds: number;
  totalSources: number;
  freshSources: number;
  staleSources: number;
  missingSources: number;
  promptInjectionChecksPassed: boolean;
  secretsRedactedCount: number;
  piiAggregatedOnly: boolean;
  sources: IntelligenceSourceDescriptor[];
  epistemicLegend: Array<{ label: EpistemicLabel; title: string; description: string }>;
}

export interface CrossModuleInsight {
  id: string;
  pair: 'SEO & Conversion' | 'Leads & Support' | 'Care & Support' | 'Business & Operations';
  title: string;
  severity: 'critical' | 'high' | 'medium';
  epistemicLabel: EpistemicLabel;
  summary: string;
  evidence: string[];
  aiInterpretation: string;
  sourceRefs: string[];
  recommendedAction: string;
  suggestedSpecialist: AdvisorSpecialistRole;
  detectedAtIso: string;
}

export type StrategyArea =
  | 'Business operations'
  | 'WordPress service delivery'
  | 'Maintenance services'
  | 'Support operations'
  | 'SEO performance'
  | 'Website content strategy'
  | 'Conversion optimisation'
  | 'Lead management'
  | 'Client experience'
  | 'Workflow efficiency'
  | 'Operational automation';

export interface BusinessStrategyDoc {
  id: string;
  title: string;
  businessArea: StrategyArea;
  currentSituation: string;
  evidence: string[];
  opportunityOrProblem: string;
  proposedStrategy: string;
  implementationPhases: string[];
  dependencies: string[];
  requiredResources: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  expectedQualitativeBenefit: string;
  risksAndLimitations: string;
  successCriteria: string[];
  sourceRefs: string[];
  status: 'draft' | 'approved' | 'archived';
  generationMode: 'gemini' | 'deterministic_local';
  modelUsed: string | null;
  createdAtIso: string;
  updatedAtIso: string;
  notes: string;
}

export type ActionPlanStatus =
  | 'Draft'
  | 'Awaiting Approval'
  | 'Approved'
  | 'Ready'
  | 'In Progress'
  | 'Waiting'
  | 'Completed'
  | 'Cancelled';

export interface ActionPriorityFactor {
  factor: 'Business impact' | 'Urgency' | 'Evidence strength' | 'Operational risk' | 'Dependencies' | 'Effort';
  assessment: string;
  weight: 'High' | 'Medium' | 'Low' | 'Unknown';
}

export interface ActionPlanDoc {
  id: string;
  title: string;
  description: string;
  relatedModule: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  aiSuggestedPriority: 'critical' | 'high' | 'medium' | 'low';
  priorityRationale: string;
  priorityFactors: ActionPriorityFactor[];
  priorityOverridden: boolean;
  priorityOverrideReason: string | null;
  dependencies: string[];
  requiresApproval: boolean;
  responsibleAdmin: string;
  targetDate: string | null;
  status: ActionPlanStatus;
  completionEvidence: string;
  sourceRecommendationRef: string | null;
  sourceStrategyId: string | null;
  createdAtIso: string;
  updatedAtIso: string;
}

export type PredictiveClassification = 'Observed Issue' | 'Potential Risk' | 'AI Hypothesis';

export interface PredictiveWarningItem {
  id: string;
  classification: PredictiveClassification;
  detectedPattern: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  confidence: 'low' | 'medium' | 'high';
  explanation: string;
  recommendedNextAction: string;
  sourceRefs: string[];
  historicalDataNote: string;
  detectedAtIso: string;
}

export type ResearchCategory =
  | 'SEO research'
  | 'Keyword opportunities'
  | 'Competitor gap analysis'
  | 'Content opportunities'
  | 'WordPress technical research'
  | 'Maintenance improvement research'
  | 'Support issue research'
  | 'Service development ideas';

export interface CentralResearchEntryDoc {
  id: string;
  topic: string;
  category: ResearchCategory;
  businessObjective: string;
  targetMarket: string;
  relevantService: string;
  researchQuestions: string[];
  findings: string[];
  evidenceSources: Array<{ label: string; urlOrRef: string; dateIso: string }>;
  researchDateIso: string;
  freshnessStatus: 'fresh' | 'aging' | 'stale';
  aiInterpretation: string;
  recommendedActions: string[];
  mode: 'local_only' | 'external_grounded';
  createdBy: string;
  createdAtIso: string;
}

export type AdvisorAnalysisType =
  | 'general'
  | 'audit_review'
  | 'growth_plan'
  | 'risk_check'
  | 'content_brief'
  | 'technical_triage';

export interface AdvisorChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  specialistRole: AdvisorSpecialistRole;
  analysisType?: AdvisorAnalysisType;
  reportingPeriod: string;
  citations: string[];
  dataAvailabilityNote: string | null;
  mode: 'gemini' | 'deterministic_local';
  modelUsed: string | null;
  createdAtIso: string;
}

export interface AdvisorChatSession {
  id: string;
  title: string;
  specialistRole: AdvisorSpecialistRole;
  reportingPeriod: string;
  updatedAtIso: string;
  messages: AdvisorChatMessage[];
}

export type ProjectMemoryCategory =
  | 'strategy'
  | 'objective'
  | 'action_plan'
  | 'preference'
  | 'decision'
  | 'outcome'
  | 'analysis_ref';

export interface ProjectMemoryDoc {
  id: string;
  category: ProjectMemoryCategory;
  title: string;
  content: string;
  sourceRef: string;
  verifiedSource: boolean;
  archived: boolean;
  createdBy: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface QualityCheckFlag {
  check: string;
  passed: boolean;
  detail: string;
}

export interface RecommendationQualityAssessment {
  proposalId: string | null;
  title: string;
  status: string;
  heuristicLabel: 'Internal Heuristic Quality Check (Not a Google Ranking Factor)';
  overallVerdict: 'pass' | 'warn' | 'block';
  scoreLabel: string;
  flags: QualityCheckFlag[];
}

export interface SmartAutomationBlueprint {
  id: string;
  title: string;
  purpose: string;
  triggerCondition: string;
  reusesExistingScheduler: boolean;
  existingSafeguard: string;
  requiresApprovalToActivate: true;
  externalMessagingAllowed: false;
  currentlyDetectedCount: number;
  evidenceSummary: string;
}

export interface AiCallLogEntry {
  id: string;
  atIso: string;
  startedAtIso?: string;
  completedAtIso?: string;
  featureId?: string | null;
  operation: string;
  specialistRole: AdvisorSpecialistRole | null;
  provider: string;
  model: string | null;
  mode: 'gemini' | 'deterministic_local';
  status: 'success' | 'fallback' | 'failed';
  durationMs: number;
  tokensUsed: number | null;
  estimatedCostUsd: number | null;
  dataSourcesUsed?: string[];
  resultSummary?: string | null;
  reportRef?: string | null;
  errorMessage: string | null;
}

export interface AiMonitoringSnapshot {
  providerName: string;
  providerConfigured: boolean;
  primaryModel: string;
  fallbackModel: string;
  availabilityStatus: 'available' | 'missing_config' | 'degraded';
  analysisRequests: number;
  completedAnalyses: number;
  failedAnalyses: number;
  contextPrepFailures: number;
  duplicatesDetected: number;
  promptInjectionNeutralized: number;
  researchRuns: number;
  lastSuccessfulAnalysisIso: string | null;
  proposalsTotal: number;
  proposalsPending: number;
  proposalsApproved: number;
  proposalsRejected: number;
  usageHonestyNote: string;
  recentCalls: AiCallLogEntry[];
}

export type AiFeatureActivationStatus =
  | 'active'
  | 'available_disabled'
  | 'config_required'
  | 'permission_required'
  | 'unavailable'
  | 'unhealthy';

export type AiFeatureExecutionStatus =
  | 'idle'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'never_run';

export type AiFeatureCategory =
  | 'seo'
  | 'content'
  | 'research'
  | 'conversion'
  | 'bi'
  | 'care'
  | 'support'
  | 'strategy'
  | 'automation'
  | 'assistant';

export interface AiFeatureOpenTarget {
  kind: 'advisorSubTab' | 'platformSection' | 'adminTab';
  value: string;
}

export interface AiFeatureRunOptionField {
  key: string;
  label: string;
  type: 'select' | 'text' | 'boolean';
  options?: string[];
  defaultValue?: string | boolean;
  placeholder?: string;
}

export interface AiFeatureRegistryEntry {
  id: string;
  name: string;
  description: string;
  module: string;
  category: AiFeatureCategory;
  availableFunctionality: string[];
  activationStatus: AiFeatureActivationStatus;
  toggleable: boolean;
  enabledByAdmin: boolean;
  executionStatus: AiFeatureExecutionStatus;
  lastExecutionIso: string | null;
  latestReportRef: string | null;
  latestResultSummary: string | null;
  requiredPermissions: string;
  configRequirements: string[];
  errorOrReason: string | null;
  endpointRef: string;
  dataSources: string[];
  canRunFromHub: boolean;
  runOptionsSchema?: AiFeatureRunOptionField[];
  openTarget: AiFeatureOpenTarget;
}

export interface UnifiedAiReportEntry {
  id: string;
  title: string;
  reportType: string;
  featureId: string;
  featureName: string;
  module: string;
  generatedAtIso: string | null;
  reportingPeriod: string | null;
  status: 'available' | 'partial' | 'config_required' | 'error';
  keyFindings: string[];
  evidence: string[];
  recommendations: string[];
  priority: 'critical' | 'high' | 'medium' | 'low' | 'info';
  approvalStatus: 'pending' | 'approved' | 'rejected' | 'not_applicable';
  openTarget: AiFeatureOpenTarget;
}

export interface UnifiedExecutionHistoryEntry {
  id: string;
  featureId: string;
  featureName: string;
  module: string;
  executedAtIso: string;
  startedAtIso?: string | null;
  completedAtIso?: string | null;
  durationMs?: number | null;
  requestedAnalysis: string;
  dataSourcesUsed: string[];
  resultSummary: string;
  status: 'completed' | 'fallback' | 'failed';
  errorDetails: string | null;
  reportRef: string | null;
  approvalOutcome: string | null;
  retryable?: boolean;
  origin: 'advisor' | 'platform' | 'care' | 'support';
}

export interface AiControlCentreSummary {
  totalDiscovered: number;
  activeCount: number;
  disabledCount: number;
  configRequiredCount: number;
  permissionRequiredCount: number;
  unavailableCount: number;
  unhealthyCount: number;
  processingCount: number;
  completedAnalyses: number;
  failedExecutions: number;
  reportsAvailable: number;
  pendingRecommendations: number;
}

export interface AiControlCentreSnapshot {
  generatedAtIso: string;
  summary: AiControlCentreSummary;
  features: AiFeatureRegistryEntry[];
  reports: UnifiedAiReportEntry[];
  executionHistory: UnifiedExecutionHistoryEntry[];
  privacyNotice: string;
}

export interface AdvisorPlatformSnapshot {
  version: number;
  generatedAtIso: string;
  specialists: SpecialistRoleMeta[];
  context: IntelligenceContextSummary;
  crossModuleInsights: CrossModuleInsight[];
  predictiveWarnings: PredictiveWarningItem[];
  strategies: BusinessStrategyDoc[];
  actionPlans: ActionPlanDoc[];
  researchEntries: CentralResearchEntryDoc[];
  linkedKeywordResearchCount: number;
  latestKeywordResearchDateIso: string | null;
  chatSessions: AdvisorChatSession[];
  memoryItems: ProjectMemoryDoc[];
  qualityAssessments: RecommendationQualityAssessment[];
  automationBlueprints: SmartAutomationBlueprint[];
  monitoring: AiMonitoringSnapshot;
  controlCentre: AiControlCentreSnapshot;
  governanceNotice: string;
}

export type AdvisorHealthStatusCode =
  | 'connected'
  | 'connecting'
  | 'unavailable'
  | 'auth_required'
  | 'provider_config_required'
  | 'provider_error'
  | 'timeout';

export type AdvisorErrorCode =
  | 'static_host_no_backend'
  | 'backend_unreachable'
  | 'invalid_response'
  | 'auth_expired'
  | 'permission_denied'
  | 'provider_config_missing'
  | 'provider_error'
  | 'timeout'
  | 'rate_limited'
  | 'server_error'
  | 'unknown';

export interface AdvisorBackendHealthResponse {
  ok: boolean;
  checkedAtIso: string;
  backend: {
    status: AdvisorHealthStatusCode;
    service: string;
    message: string;
  };
  auth: {
    status: AdvisorHealthStatusCode;
    mode: 'env' | 'claimed';
    expiresAtIso: string;
  };
  storage: {
    status: 'connected' | 'unavailable';
    advisorStoreReady: boolean;
    platformStoreReady: boolean;
    workspaceStoreReady: boolean;
    careStoreReady: boolean;
    supportStoreReady: boolean;
  };
  provider: {
    status: AdvisorHealthStatusCode;
    providerName: string;
    configured: boolean;
    primaryModel: string;
    fallbackModel: string;
    lastSuccessfulCallIso: string | null;
    lastFailedCallIso: string | null;
    issue: string | null;
    recommendedAction: string | null;
  };
  summary: {
    overallStatus: AdvisorHealthStatusCode;
    activeFeatures: number;
    configRequiredFeatures: number;
    totalFeatures: number;
    recommendedAction: string | null;
  };
}

export interface AdvisorClientHealthState {
  backendStatus: AdvisorHealthStatusCode;
  authStatus: AdvisorHealthStatusCode;
  providerStatus: AdvisorHealthStatusCode;
  storageStatus: 'connected' | 'unavailable' | 'unknown';
  isStaticBrowserMode: boolean;
  lastCheckedIso: string | null;
  lastSuccessIso: string | null;
  lastFailureIso: string | null;
  latencyMs: number | null;
  retryAttempt: number;
  errorCode: AdvisorErrorCode | null;
  issueMessage: string | null;
  diagnosticDetail: string | null;
  recommendedAction: string | null;
  serverHealth: AdvisorBackendHealthResponse | null;
}

export interface AiPlatformSettingsSummary {
  checkedAtIso: string;
  provider: {
    name: string;
    configured: boolean;
    connectionStatus: AdvisorHealthStatusCode;
    primaryModel: string;
    fallbackModel: string;
    apiKeyEnvVar: string;
    apiKeyPresent: boolean;
    lastSuccessfulRequestIso: string | null;
    lastFailedRequestIso: string | null;
    lastErrorMessage: string | null;
  };
  gsc: {
    status: 'connected' | 'not_configured' | 'error';
    siteUrlConfigured: boolean;
    siteUrl: string | null;
    serviceAccountConfigured: boolean;
    accessTokenConfigured: boolean;
    requiredEnvVars: string[];
    lastSyncedAtIso: string | null;
    errorMessage: string | null;
    setupHint: string;
  };
  carebot: {
    initialised: boolean;
    enabled: boolean;
    launcherLabel: string;
    launcherSubLabel: string;
    welcomeMessage: string;
    quickPrompts: string[];
    customNotes: string;
    updatedAt: string | null;
    updatedBy: string | null;
  };
  deploymentReadiness: {
    currentRuntime: 'express_fullstack';
    publicDomainNote: string;
    stage3Status: 'NOT READY / NOT AUTHORISED';
    checklist: Array<{
      id: string;
      item: string;
      status: 'ready_locally' | 'config_required' | 'stage3_external';
      detail: string;
    }>;
  };
}


