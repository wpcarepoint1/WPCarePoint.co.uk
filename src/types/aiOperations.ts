export type AuthoritativeFeatureStatus =
  | 'ACTIVE'
  | 'READY'
  | 'CONFIG_REQUIRED'
  | 'DEGRADED'
  | 'DISABLED'
  | 'RUNNING'
  | 'FAILED'
  | 'NOT_IMPLEMENTED';

export type OperationsWorkflowType =
  | 'full_website_analysis'
  | 'blog_intelligence'
  | 'competitor_intelligence'
  | 'technical_health'
  | 'business_growth';

export type OperationsJobStatus =
  | 'pending'
  | 'queued'
  | 'running'
  | 'retrying'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface OperationsJobRecord {
  id: string;
  jobKey: string;
  kind: 'workflow' | 'feature' | 'schedule' | 'bulk_run';
  targetId: string;
  label: string;
  status: OperationsJobStatus;
  options: Record<string, unknown>;
  createdAtIso: string;
  startedAtIso: string | null;
  completedAtIso: string | null;
  durationMs: number | null;
  attempts: number;
  maxRetries: number;
  retryAfterIso?: string | null;
  lastFailureCategory?: string | null;
  summary: string | null;
  errorMessage: string | null;
  reportRef: string | null;
  requestedBy: string;
}

export type RecurringScheduleId =
  | 'daily_health_check'
  | 'daily_blog_discovery'
  | 'weekly_technical_seo'
  | 'weekly_content_review'
  | 'weekly_geo_aeo'
  | 'monthly_llm_readiness'
  | 'monthly_competitor_research'
  | 'monthly_content_gap'
  | 'monthly_executive_report';

export interface RecurringScheduleRecord {
  id: RecurringScheduleId;
  label: string;
  description: string;
  cadence: 'daily' | 'weekly' | 'monthly';
  intervalHours: number;
  workflowType: OperationsWorkflowType;
  enabled: boolean;
  paused: boolean;
  lastRunAtIso: string | null;
  lastSuccessAtIso: string | null;
  lastFailedAtIso: string | null;
  nextDueAtIso: string | null;
  missedCount: number;
  lastMissedAtIso: string | null;
  lastStatus: 'never_run' | 'running' | 'completed' | 'failed' | 'missed' | 'paused';
  lastSummary: string | null;
  lastError: string | null;
}

export type OperationsActivityType =
  | 'activation'
  | 'execution'
  | 'failure'
  | 'recovery'
  | 'schedule'
  | 'report'
  | 'recommendation'
  | 'competitor'
  | 'queue';

export interface OperationsActivityEvent {
  id: string;
  atIso: string;
  type: OperationsActivityType;
  severity: 'info' | 'success' | 'warning' | 'error';
  actor: string;
  targetId: string | null;
  summary: string;
  detail: string | null;
}

export interface CompetitorProfileMeta {
  url: string;
  label: string;
  focusServices: string;
  notes: string;
  addedAtIso: string;
  updatedAtIso: string;
  lastScannedAtIso: string | null;
  lastConfidence: 'high' | 'medium' | 'low' | 'not_scanned';
}

export interface DeepPageIntelligence {
  routePath: string;
  pageType: 'home' | 'service' | 'blog' | 'hub' | 'utility';
  title: string;
  titleLen: number;
  descriptionLen: number;
  canonical: string;
  robots: string;
  indexable: boolean;
  lang: string;
  wordCount: number;
  internalLinks: number;
  inboundLinks: number;
  externalLinks: number;
  malformedLinks: string[];
  schemaTypes: string[];
  invalidJsonLdCount: number;
  publishedDate: string | null;
  modifiedDate: string | null;
  isStaleBlog: boolean;
  hasCommercialLink: boolean;
  seoScore: number;
  geoScore: number;
  aeoScore: number;
  llmReadinessScore: number;
  ukLocalScore: number;
  issues: string[];
}

export interface BlogCannibalisationPair {
  routes: [string, string];
  sharedTerms: string[];
  overlapScore: number;
  riskLevel: 'high' | 'medium';
  recommendedAction: string;
}

export interface GrowthActionPlanHorizon {
  horizon: '7-day' | '30-day' | '60-day' | '90-day';
  focus: string;
  actions: Array<{
    title: string;
    targetUrl: string;
    evidence: string;
    priority: 'high' | 'medium' | 'low';
    source: string;
  }>;
}

export interface DeepIntelligenceSnapshot {
  id: string;
  generatedAtIso: string;
  workflowType: OperationsWorkflowType;
  pythonEngineVersion: string;
  cppScorerUsed: string;
  pagesAudited: number;
  blogCount: number;
  serviceCount: number;
  scores: {
    overall: number;
    technicalSeo: number;
    geoReadiness: number;
    aeoReadiness: number;
    llmReadiness: number;
    ukLocalReadiness: number;
    blogHealth: number;
  };
  aiInfra: {
    hasRobotsAiBots: boolean;
    hasLlmsTxt: boolean;
    hasRssXml: boolean;
    hasSitemapXml: boolean;
  };
  geoSignals: {
    brandEntityConsistent: boolean;
    pagesWithAreaOrGeoSchema: number;
    pagesWithSameAsSchema: number;
    findings: string[];
  };
  aeoSignals: {
    pagesWithDirectAnswerLead: number;
    pagesWithQuestionHeadings: number;
    pagesWithFaqSchema: number;
    findings: string[];
  };
  llmSignals: {
    accessiblePublicPages: number;
    noIndexPages: number;
    malformedSchemaPages: number;
    findings: string[];
  };
  technicalIssues: Array<{
    routePath: string;
    severity: 'high' | 'medium' | 'low';
    category: 'canonical' | 'robots' | 'metadata' | 'headings' | 'schema' | 'links' | 'images' | 'content';
    detail: string;
  }>;
  orphanRoutes: string[];
  internalLinkOpportunities: Array<{
    fromRoute: string;
    toRoute: string;
    reason: string;
  }>;
  blogIntelligence: {
    discoveredBlogs: string[];
    staleBlogs: string[];
    blogsMissingCommercialLinks: string[];
    cannibalisationPairs: BlogCannibalisationPair[];
    contentOpportunities: string[];
  };
  competitorObservations: Array<{
    url: string;
    researchDateIso: string;
    reachable: boolean;
    statusCode: number;
    title: string;
    wordCount: number;
    schemaTypes: string[];
    evidenceSummary: string;
    confidence: 'high' | 'medium' | 'low';
    unavailableMetricsNote: string;
    differentiationOpportunities: string[];
  }>;
  recommendations: Array<{
    id: string;
    source: string;
    affectedUrl: string;
    evidence: string;
    problem: string;
    proposedAction: string;
    priority: 'critical' | 'high' | 'medium' | 'low';
    confidence: 'high' | 'medium' | 'low';
    status: 'Pending Review' | 'Approved' | 'Rejected' | 'In Progress' | 'Completed' | 'Failed';
  }>;
  actionPlans: GrowthActionPlanHorizon[];
  limitations: string[];
  pages: DeepPageIntelligence[];
}

export interface UnifiedRecommendationItem {
  id: string;
  sourceFeature: string;
  sourceKind: 'proposal' | 'deep_seo' | 'care' | 'support' | 'conversion' | 'bi';
  affectedUrl: string;
  evidence: string;
  problem: string;
  proposedAction: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  confidence: 'high' | 'medium' | 'low';
  status: 'Pending Review' | 'Approved' | 'Rejected' | 'In Progress' | 'Completed' | 'Failed' | 'Reverted';
  proposalId: string | null;
  createdAtIso: string | null;
}

export interface OperationsRuntimeStatus {
  pythonAvailable: boolean;
  pythonVersion: string | null;
  pythonEnginePath: string;
  pythonError: string | null;
  cppScorerSourcePresent: boolean;
  cppScorerCompiled: boolean;
  lastCheckedIso: string;
}

export interface AuthoritativeFeatureStatusEntry {
  id: string;
  name: string;
  module: string;
  status: AuthoritativeFeatureStatus;
  reason: string | null;
  canRunFromHub: boolean;
  enabledByAdmin: boolean;
  lastExecutionIso: string | null;
}

export interface AiOperationsSnapshot {
  generatedAtIso: string;
  runtime: OperationsRuntimeStatus;
  featureStatuses: AuthoritativeFeatureStatusEntry[];
  statusCounts: Record<AuthoritativeFeatureStatus, number>;
  metrics: {
    totalRegistered: number;
    activeCount: number;
    readyCount: number;
    disabledCount: number;
    configRequiredCount: number;
    degradedCount: number;
    runningJobs: number;
    queuedJobs: number;
    retryingJobs: number;
    completedJobs: number;
    failedJobs: number;
    cancelledJobs: number;
    averageDurationMs: number | null;
    lastFullWebsiteAnalysisIso: string | null;
    latestSuccessfulAnalysisIso: string | null;
    latestFailureIso: string | null;
    nextScheduledJob: { id: string; label: string; nextDueAtIso: string | null; paused: boolean } | null;
    overallHealth: 'healthy' | 'degraded' | 'attention_required';
    engineHealth: 'healthy' | 'degraded' | 'unavailable';
    schedulerLocked: boolean;
    recentFailurePatterns: Array<{ category: string; count: number; latestMessage: string }>;
  };
  providerResilience?: {
    provider: string;
    configured: boolean;
    availability: 'connected' | 'config_required' | 'rate_limited' | 'degraded' | 'unavailable' | 'timeout';
    primaryModel?: string;
    fallbackModel?: string;
    lastSuccessIso: string | null;
    lastFailureIso: string | null;
    lastFailureCategory: string | null;
    lastFailureMessage: string | null;
    totalRecordedCalls: number;
    recentSucceeded: number;
    recentFailed: number;
    recentCancelled: number;
    totalRetries: number;
    failureCategoryCounts: Record<string, number>;
    recentCalls?: Array<{
      id: string;
      atIso: string;
      provider: string;
      model: string;
      operation: string;
      durationMs: number;
      retryCount: number;
      status: 'succeeded' | 'failed' | 'cancelled';
      category: string | null;
      statusCode: number | null;
      safeError: string | null;
    }>;
  };
  jobs: OperationsJobRecord[];
  schedules: RecurringScheduleRecord[];
  activityFeed: OperationsActivityEvent[];
  competitors: CompetitorProfileMeta[];
  latestDeepAnalysis: DeepIntelligenceSnapshot | null;
  unifiedRecommendations: UnifiedRecommendationItem[];
  limitationsNotice: string;
}
