export interface VisitorRouteStat {
  path: string;
  views: number;
  mobileViews: number;
  desktopViews: number;
  avgScrollDepth: number;
  avgDwellSeconds: number;
}

export interface TelemetrySnapshot {
  updatedAt: string;
  totalViews: number;
  totalCtaClicks: number;
  lcpP75Ms: number | null;
  clsP75: number | null;
  inpP75Ms: number | null;
  mobileSharePct: number;
  topRoutes: VisitorRouteStat[];
  topCtas: Array<{ label: string; count: number }>;
  topCarebotTopics: Array<{ topic: string; count: number }>;
  totalConversions?: number;
  conversionEvents?: Array<{ event: string; count: number }>;
}

export interface AnalyzedSitePageSummary {
  routePath: string;
  title: string;
  titleLen: number;
  descriptionLen: number;
  h1: string[];
  h2: string[];
  schemaTypes: string[];
  wordCount: number;
  internalLinks: number;
  seoScore: number;
  aiExtractabilityScore: number;
  fleschReadingEase: number;
  ukLocalScore?: number;
  surreySignals?: number;
  ukSignals?: number;
  issues: string[];
}

export interface SchemaImplementationDetail {
  type: string;
  propertiesCount: number;
  hasSameAs: boolean;
  hasAreaServed: boolean;
  hasPostalOrGeo: boolean;
  hasFaqOrHowTo: boolean;
  propertyKeys: string[];
}

export interface CompetitorContentSignals {
  hasPricingOrPackages: boolean;
  hasCaseStudiesOrProof: boolean;
  hasBlogOrGuides: boolean;
  hasFaqSection: boolean;
  hasLocalUkSignals: boolean;
  ctaPatterns: string[];
}

export interface CompetitorStructureSummary {
  url: string;
  statusCode: number;
  reachable: boolean;
  error: string | null;
  title: string;
  metaDescription: string;
  h1: string[];
  h2: string[];
  h3: string[];
  schemaTypes: string[];
  schemaDetails?: SchemaImplementationDetail[];
  contentSignals?: CompetitorContentSignals;
  topKeywords?: Array<{ term: string; count: number; inHeadings: boolean }>;
  wordCount: number;
  internalLinks: number;
  externalLinks: number;
  aiExtractabilityScore: number;
  fleschReadingEase: number;
}

export interface CompetitorKeywordGapEntry {
  keyword: string;
  competitorFreq: number;
  wpcFreq: number;
  gap: number;
}

export interface QuantitativeEngineAudit {
  enginesUsed: {
    python: string;
    cpp: string;
  };
  temporalContext: {
    ukDate: string;
    weekday: string;
    seasonalWindow: string;
  };
  scores: {
    overall: number;
    googleSeo: number;
    aiLlmRank: number;
    uxAndWebVitals: number;
    ukLocalReadiness?: number;
    averageWordCount: number;
    pagesAudited: number;
  };
  ownVsCompetitorCosine: number;
  competitorTermGaps: Array<{ term: string; gap: number }>;
  keywordGapMatrix?: CompetitorKeywordGapEntry[];
  weakestPages: AnalyzedSitePageSummary[];
  pages: AnalyzedSitePageSummary[];
  competitors: CompetitorStructureSummary[];
  telemetrySummary: {
    totalViews: number;
    lcpP75Ms: number | null;
    clsP75: number | null;
    inpP75Ms: number | null;
    topRoutes: VisitorRouteStat[];
    topCtas: Array<{ label: string; count: number }>;
    topCarebotTopics: Array<{ topic: string; count: number }>;
  };
}

export interface AdvisorPersonaBrief {
  title: string;
  diagnosis: string;
  topActions: string[];
  expectedImpact: string;
}

export interface KeywordPlaybookEntry {
  keywordCluster: string;
  searchIntent: 'Commercial' | 'Transactional' | 'Informational' | 'AI-Prompt';
  targetRoute: string;
  googleStrategy: string;
  aiLlmStrategy: string;
}

export interface BlogOpportunityBrief {
  title: string;
  slugSuggestion: string;
  targetKeywords: string[];
  whyDemandNow: string;
  recommendedH2s: string[];
  faqQuestions: string[];
  internalLinkTarget: string;
  metaTitle?: string;
  description?: string;
  summaryAnswer?: string;
  category?: string;
  readingTime?: string;
  author?: string;
  relatedServiceLabel?: string;
  bodyMarkdown?: string;
}

export type AdvisorProposalKind = 'blog' | 'seo' | 'improvement';

export type AdvisorProposalCategory =
  | 'SEO'
  | 'Content'
  | 'Technical SEO'
  | 'Performance'
  | 'UX';

export type AdvisorProposalStatus =
  | 'new'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'in_progress'
  | 'completed'
  | 'failed'
  | 'dismissed';

export interface AdvisorApprovalHistoryEntry {
  id: string;
  timestampIso: string;
  actor: string;
  action:
    | 'created'
    | 'submitted'
    | 'edited'
    | 'approved'
    | 'rejected'
    | 'execution-started'
    | 'execution-completed'
    | 'execution-failed'
    | 'execution-retried'
    | 'execution-verified'
    | 'execution-rolled-back';
  fromStatus?: AdvisorProposalStatus;
  toStatus: AdvisorProposalStatus;
  note?: string;
}

export interface AdvisorLinkSuggestion {
  anchorText: string;
  targetPath: string;
}

export interface AdvisorFaqSuggestion {
  question: string;
  answer: string;
}

export interface AdvisorBlogProposalDraft {
  title: string;
  metaTitle: string;
  slug: string;
  description: string;
  summaryAnswer: string;
  category: string;
  readingTime: string;
  author: string;
  relatedServicePath: string;
  relatedServiceLabel: string;
  bodyMarkdown: string;
  focusKeywords?: string[];
  internalLinkSuggestions?: AdvisorLinkSuggestion[];
  faqSuggestions?: AdvisorFaqSuggestion[];
  overwriteProtected?: boolean;
}

export interface AdvisorSeoProposalDraft {
  routePath: string;
  pageLabel: string;
  currentTitle: string;
  currentDescription: string;
  metaTitle: string;
  metaDescription: string;
  canonicalUrl?: string;
  ogTitle?: string;
  ogDescription?: string;
  h1Recommendation: string;
  schemaRecommendation: string;
  structuredDataType?: string;
  internalLinksToAdd?: AdvisorLinkSuggestion[];
  faqItemsToAdd?: AdvisorFaqSuggestion[];
  contentOptimizationNote?: string;
}

export interface AdvisorImprovementProposalDraft {
  area: 'UX & Conversion' | 'Google SEO' | 'AI / LLM Rank' | 'Speed & Code' | 'Blog & Content';
  targetPath: string;
  action: string;
  adminToolHint: 'overview' | 'seo' | 'seo-cwv-audit' | 'guides' | 'services' | 'brand';
  notes: string;
}

export interface AdvisorExecutionSnapshot {
  operation: string;
  targetRouteOrSlug: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
}

export interface AdvisorApprovalProposal {
  id: string;
  kind: AdvisorProposalKind;
  category?: AdvisorProposalCategory;
  status: AdvisorProposalStatus;
  priority: 'critical' | 'high' | 'medium';
  potentialImpact?: 'High' | 'Medium' | 'Low';
  createdAtIso: string;
  updatedAtIso: string;
  advisedBy: string;
  whyRecommended: string;
  supportingEvidence?: string[];
  competitorReference?: string;
  targetKeywords: string[];
  sourceRunId?: string;
  dedupeKey?: string;
  duplicateOfId?: string;
  duplicateWarning?: string;
  blogDraft?: AdvisorBlogProposalDraft;
  seoDraft?: AdvisorSeoProposalDraft;
  improvementDraft?: AdvisorImprovementProposalDraft;
  publishedEntityId?: string;
  publishedUrl?: string;
  decisionNote?: string;
  approvedBy?: string;
  approvedAtIso?: string;
  rejectedBy?: string;
  rejectedAtIso?: string;
  executedBy?: string;
  executedAtIso?: string;
  executionId?: string;
  executionError?: string;
  executionRetries?: number;
  executionSnapshot?: AdvisorExecutionSnapshot;
  approvalHistory?: AdvisorApprovalHistoryEntry[];
  verifiedFacts?: string[];
  aiSuggestions?: string[];
  expectedBenefits?: string;
  limitations?: string;
  previouslyCompletedContext?: string;
}

export type ExecutionVerificationStatus =
  | 'verified'
  | 'partial'
  | 'failed'
  | 'manual_required';

export interface ExecutionVerificationCheck {
  field: string;
  expected: string;
  actual: string;
  matched: boolean;
  source: 'workspace-store' | 'public-html';
}

export interface ExecutionVerificationResult {
  status: ExecutionVerificationStatus;
  verifiedAtIso: string;
  checks: ExecutionVerificationCheck[];
  publicOutputChecked: boolean;
  publicOutputStatus?: string;
  notes: string[];
}

export interface SeoFieldDiff {
  field: string;
  label: string;
  previousValue: string;
  updatedValue: string;
  changed: boolean;
}

export interface AdvisorExecutionRecord {
  id: string;
  proposalId: string;
  proposalKind: AdvisorProposalKind;
  category: AdvisorProposalCategory;
  operation:
    | 'seo-metadata-update'
    | 'seo-canonical-update'
    | 'seo-internal-links'
    | 'seo-faq-update'
    | 'seo-structured-data'
    | 'seo-rollback'
    | 'blog-publish'
    | 'blog-draft-save'
    | 'blog-rollback'
    | 'improvement-record';
  target: string;
  status: 'completed' | 'failed';
  actor: string;
  approvedBy?: string;
  approvedAtIso?: string;
  startedAtIso: string;
  completedAtIso: string;
  retryAttempt: number;
  summary: string;
  errorMessage?: string;
  beforeState?: Record<string, unknown> | null;
  afterState?: Record<string, unknown> | null;
  fieldDiffs?: SeoFieldDiff[];
  verification?: ExecutionVerificationResult;
  appliedTimestamp?: string;
  eligibleForRollback?: boolean;
  rollbackBlockedReason?: string;
  rolledBackAtIso?: string;
  rolledBackBy?: string;
  rollbackExecutionId?: string;
  rollbackOfExecutionId?: string;
}

export interface AdvisorActivityLogEntry {
  id: string;
  timestampIso: string;
  actor: string;
  status?: 'info' | 'success' | 'warning' | 'error';
  actionType:
    | 'daily-audit'
    | 'competitor-scan'
    | 'uk-research'
    | 'proposal-created'
    | 'proposal-edited'
    | 'proposal-status'
    | 'proposal-approved'
    | 'proposal-rejected'
    | 'proposal-dismissed'
    | 'seo-executed'
    | 'blog-published'
    | 'execution-failed'
    | 'execution-retry'
    | 'execution-verified'
    | 'execution-rollback'
    | 'rollback-blocked'
    | 'gsc-sync'
    | 'automation-run'
    | 'ask-advisor'
    | 'settings'
    | 'content-brief-created'
    | 'content-brief-updated'
    | 'content-brief-queued'
    | 'content-improvement-queued'
    | 'content-strategy-refreshed'
    | 'conversion-recommendation-queued'
    | 'lead-updated'
    | 'lead-followup-logged'
    | 'bi-recommendation-queued'
    | 'care-recommendation-queued'
    | 'support-recommendation-queued'
    | 'platform-recommendation-queued'
    | 'platform-strategy-generated';
  summary: string;
  details?: string;
  errorMessage?: string;
  retryCount?: number;
  relatedProposalId?: string;
}

export interface CompetitorGapInsight {
  competitorUrl: string;
  whatTheyDoWell: string;
  structuralWeakness: string;
  howWpcBeatsThem: string;
  schemaRecommendation?: string;
  contentStrategySummary?: string;
}

export interface UxDevActionItem {
  priority: 'critical' | 'high' | 'medium';
  area: 'UX & Conversion' | 'Google SEO' | 'AI / LLM Rank' | 'Speed & Code' | 'Blog & Content';
  action: string;
  targetPath: string;
  adminToolHint: 'overview' | 'seo' | 'seo-cwv-audit' | 'guides' | 'services' | 'brand';
}

export interface GroundedSourceLink {
  url: string;
  title?: string;
}

export interface LiveCompetitorScanReport {
  id: string;
  scannedAtIso: string;
  ukTimestampLabel: string;
  geminiStatus: 'connected' | 'quota-or-error' | 'key-missing';
  geminiError?: string;
  enginesUsed: {
    python: string;
    cpp: string;
  };
  agenciesScanned: number;
  agenciesReachable: number;
  ownVsCompetitorCosine: number;
  competitorTermGaps: Array<{ term: string; gap: number }>;
  keywordGapMatrix: CompetitorKeywordGapEntry[];
  competitors: CompetitorStructureSummary[];
  strategicBreakdowns: CompetitorGapInsight[];
  schemaPatternsSummary: string[];
  contentStrategyTakeaways: string[];
  previousScanAtIso?: string;
  newGapTermsSinceLastScan: string[];
  modelUsed?: string;
  searchGroundingNotice?: string;
  citations: GroundedSourceLink[];
}

export type UkRegionFocus =
  | 'All England & Surrey'
  | 'Surrey & South East'
  | 'London & Home Counties'
  | 'UK National';

export interface RegionalSearchQueryEntry {
  query: string;
  region: 'Surrey' | 'London & South East' | 'England' | 'UK';
  intent: 'Local Commercial' | 'Transactional' | 'Informational' | 'AI Prompt';
  seasonalDriver: string;
  targetRoute: string;
  recommendedSchema: string[];
}

export interface TargetSeoStructureBlueprint {
  routePath: string;
  targetTitleTemplate: string;
  recommendedH1: string;
  recommendedH2s: string[];
  requiredSchemaEntities: string[];
  localTrustSignals: string[];
  internalLinkPlan: string;
}

export interface UkLocalKeywordResearchReport {
  id: string;
  generatedAtIso: string;
  ukTimestampLabel: string;
  regionFocus: UkRegionFocus;
  seedTopic: string;
  geminiStatus: 'connected' | 'quota-or-error' | 'key-missing';
  geminiError?: string;
  enginesUsed: {
    python: string;
    cpp: string;
  };
  ukLocalReadinessScore: number;
  surreyMentionCount: number;
  ukEntityMentionCount: number;
  seasonalContextLabel: string;
  executiveOverview: string;
  seasonalDemandEnglandSurrey: Array<{
    windowLabel: string;
    buyerProblem: string;
    highIntentAngle: string;
    priorityRegion: string;
  }>;
  regionalSearchQueries: RegionalSearchQueryEntry[];
  targetSeoStructures: TargetSeoStructureBlueprint[];
  routeReadinessMatrix: Array<{
    routePath: string;
    ukLocalScore: number;
    surreySignals: number;
    ukSignals: number;
    schemaTypes: string[];
    issues: string[];
  }>;
  modelUsed?: string;
  searchGroundingNotice?: string;
  citations: GroundedSourceLink[];
}

export interface DailyAiAdvisorReport {
  id: string;
  ukDateKey: string;
  generatedAtIso: string;
  ukTimestampLabel: string;
  triggerType: 'manual' | 'daily-auto';
  geminiStatus: 'connected' | 'quota-or-error' | 'key-missing';
  geminiError?: string;
  searchGroundingNotice?: string;
  modelUsed: string;
  quantitative: QuantitativeEngineAudit;
  headline: string;
  executiveSummary: string;
  ukDemandNow: {
    currentUkProblems: string[];
    ukBuyerNeedsToday: string[];
    seasonalTimingAngle: string;
  };
  personas: {
    experienceMarketer: AdvisorPersonaBrief;
    ukMarketResearcher: AdvisorPersonaBrief;
    seoAiSearchExpert: AdvisorPersonaBrief;
    seniorDeveloper: AdvisorPersonaBrief;
    seniorBusinessMentor: AdvisorPersonaBrief;
  };
  multiKeywordPlaybook: KeywordPlaybookEntry[];
  competitorBreakdown: CompetitorGapInsight[];
  blogContentPlan: BlogOpportunityBrief[];
  uxAndConversionActions: UxDevActionItem[];
  citations: GroundedSourceLink[];
}

export interface AdvisorAskTurn {
  id: string;
  createdAtIso: string;
  question: string;
  answerMarkdown: string;
  multiEngineChecklist: Array<{
    engine: string;
    tactic: string;
  }>;
  modelUsed?: string;
  searchGroundingNotice?: string;
  citations: GroundedSourceLink[];
}

export interface CompetitorScanDiffSummary {
  previousScanId: string;
  previousScanAtIso: string;
  cosineDelta: number;
  reachableDelta: number;
  addedGapTerms: string[];
  resolvedGapTerms: string[];
  changedCompetitors: Array<{
    url: string;
    wordCountDelta: number;
    aiScoreDelta: number;
    addedSchemas: string[];
    removedSchemas: string[];
  }>;
}

export interface KeywordMappingEntry {
  keyword: string;
  region: 'Surrey' | 'London & South East' | 'England' | 'UK';
  intent: string;
  mappedRoutes: string[];
  source: 'uk-research' | 'daily-report' | 'proposal';
  cannibalised: boolean;
  verifiedFirstPartyViews?: number;
}

export interface KeywordCannibalisationWarning {
  keyword: string;
  routes: string[];
  severity: 'high' | 'medium';
  recommendation: string;
}

export interface KeywordIntelligenceSummary {
  regionalGroups: Array<{
    region: 'Surrey' | 'London & South East' | 'England' | 'UK';
    keywords: string[];
  }>;
  mappings: KeywordMappingEntry[];
  cannibalisationWarnings: KeywordCannibalisationWarning[];
  dataBoundaryNotice: string;
}

export type AdvisorAutomationJobId =
  | 'dailyAudit'
  | 'competitorScan'
  | 'keywordResearch'
  | 'proposalSync'
  | 'dailyReport';

export interface AdvisorAutomationConfig {
  dailyAuditEnabled: boolean;
  competitorScanEnabled: boolean;
  competitorScanIntervalHours: number;
  keywordResearchEnabled: boolean;
  keywordResearchIntervalHours: number;
  autoProposalGenerationEnabled: boolean;
  maxRetries: number;
}

export interface AdvisorAutomationJobState {
  id: AdvisorAutomationJobId;
  label: string;
  enabled: boolean;
  status: 'idle' | 'running' | 'succeeded' | 'failed' | 'skipped';
  lastRunAtIso: string | null;
  lastSuccessAtIso: string | null;
  nextDueAtIso: string | null;
  attemptCount: number;
  retryCount: number;
  durationMs: number | null;
  lastError: string | null;
  lastSummary: string | null;
}

export interface SeoAuditIssueTrack {
  routePath: string;
  issue: string;
  status: 'persistent' | 'new' | 'resolved';
}

export interface PageImprovementHistoryItem {
  routePath: string;
  executionId: string;
  proposalId: string;
  operation: AdvisorExecutionRecord['operation'];
  timestampIso: string;
  actor: string;
  verificationStatus: ExecutionVerificationStatus | 'unverified';
  rolledBack: boolean;
  summary: string;
}

export interface SeoPerformanceIntelligence {
  auditComparison: {
    latestReportId: string | null;
    previousReportId: string | null;
    latestDateKey: string | null;
    previousDateKey: string | null;
    overallScore: number | null;
    overallDelta: number | null;
    googleSeoScore: number | null;
    googleSeoDelta: number | null;
    aiLlmRankScore: number | null;
    aiLlmRankDelta: number | null;
    uxScore: number | null;
    uxDelta: number | null;
    ukLocalScore: number | null;
    ukLocalDelta: number | null;
    series: Array<{
      ukDateKey: string;
      overall: number;
      googleSeo: number;
      aiLlmRank: number;
      uxAndWebVitals: number;
    }>;
  };
  technicalIssues: {
    openCount: number;
    newCount: number;
    persistentCount: number;
    resolvedCount: number;
    items: SeoAuditIssueTrack[];
  };
  pageImprovementHistory: PageImprovementHistoryItem[];
  contentProgress: {
    completedBlogPublishes: number;
    completedBlogDrafts: number;
    completedSeoUpdates: number;
    pendingProposals: number;
    rejectedProposals: number;
  };
  internalLinkingProgress: {
    pagesWithLinkOverrides: number;
    totalManagedInternalLinks: number;
    averageInternalLinksPerAuditedPage: number | null;
  };
  keywordProgress: {
    totalMappedKeywords: number;
    surreyKeywordCount: number;
    cannibalisationWarningCount: number;
    currentCompetitorGapCount: number;
    resolvedGapsSinceLastScan: number;
  };
  dataIntegrityNotice: string;
}

export interface GscMetricRow {
  key: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GscDateRangeSummary {
  startDate: string;
  endDate: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GscPerformanceSnapshot {
  syncedAtIso: string;
  siteUrl: string;
  currentRange: GscDateRangeSummary;
  previousRange: GscDateRangeSummary | null;
  topQueries: GscMetricRow[];
  topPages: GscMetricRow[];
}

export interface GoogleSearchConsoleState {
  status: 'connected' | 'not_configured' | 'error';
  siteUrl: string | null;
  authMethod: 'service_account' | 'access_token' | 'none';
  lastSyncedAtIso: string | null;
  errorMessage: string | null;
  setupHint: string;
  latestSnapshot: GscPerformanceSnapshot | null;
  history: GscPerformanceSnapshot[];
}

export interface AdvisorExecutionMonitoringMetrics {
  totalAttempts: number;
  successfulExecutions: number;
  partialVerifications: number;
  failedExecutions: number;
  manualVerificationRequired: number;
  pendingApprovals: number;
  newProposals: number;
  approvedAwaitingExecution: number;
  totalRollbacks: number;
  latestAuditAtIso: string | null;
  latestCompetitorScanAtIso: string | null;
  latestKeywordResearchAtIso: string | null;
  latestPerformanceReportAtIso: string | null;
}

export type ContentIntentType =
  | 'Commercial'
  | 'Transactional'
  | 'Informational'
  | 'Navigational'
  | 'Local Commercial';

export interface QualityCheckDimension {
  score: number;
  status: 'strong' | 'needs_work' | 'weak';
  reason: string;
}

export interface ContentQualityAssessment {
  searchIntentAlignment: QualityCheckDimension;
  topicalCompleteness: QualityCheckDimension;
  contentClarity: QualityCheckDimension;
  headingStructure: QualityCheckDimension;
  internalLinking: QualityCheckDimension;
  duplicateRisk: QualityCheckDimension;
  metadataCompleteness: QualityCheckDimension;
  readability: QualityCheckDimension;
  overallHeuristicScore: number;
  disclaimer: string;
}

export interface PageContentIntelligenceItem {
  routePath: string;
  pageType: 'home' | 'service' | 'hub' | 'blog' | 'booking' | 'contact' | 'other';
  title: string;
  metaDescription: string;
  h1: string;
  h2s: string[];
  wordCount: number;
  internalLinkCount: number;
  inboundLinkCount: number;
  primaryKeyword: string;
  secondaryKeywords: string[];
  intent: ContentIntentType;
  isBuiltInGuide: boolean;
  hasSeoOverride: boolean;
  hasFaqCoverage: boolean;
  lastModifiedIso: string | null;
  freshnessStatus: 'fresh' | 'review' | 'unknown';
  qualityAssessment: ContentQualityAssessment;
  improvementFlags: string[];
  overlappingRoutes: string[];
  missingTopics: string[];
  suggestedInternalLinks: Array<{
    targetRoute: string;
    suggestedAnchorText: string;
    reason: string;
  }>;
}

export interface ContentOverlapFinding {
  routes: string[];
  overlapScore: number;
  sharedTerms: string[];
  severity: 'high' | 'medium';
  recommendation: string;
}

export interface ContentGapOpportunity {
  id: string;
  topic: string;
  targetType: 'blog' | 'service' | 'section_update';
  region: 'Surrey' | 'London & South East' | 'England' | 'UK';
  priority: 'critical' | 'high' | 'medium';
  businessValue: 'High' | 'Medium' | 'Low';
  relevanceScore: number;
  competitorEvidence: string[];
  aiInterpretation: string;
  suggestedTargetRoute: string;
  recommendedAction: string;
  source: 'competitor-scan' | 'uk-research' | 'site-coverage';
}

export interface ContentGapHistorySnapshot {
  capturedAtIso: string;
  totalGaps: number;
  highValueGaps: number;
  topTopics: string[];
  pagesAnalyzed: number;
  overlapAlerts: number;
}

export interface KeywordToPageMapItem {
  primaryKeyword: string;
  secondaryKeywords: string[];
  intent: ContentIntentType;
  region: 'Surrey' | 'London & South East' | 'England' | 'UK';
  targetRoute: string;
  pageExists: boolean;
  coverageStatus: 'mapped' | 'weak' | 'missing_page' | 'cannibalised';
  conflictingRoutes: string[];
  suggestedInternalLinkFrom: string[];
  source: 'site-content' | 'competitor-scan' | 'uk-research' | 'daily-report';
}

export interface InternalLinkingOpportunity {
  fromRoute: string;
  toRoute: string;
  suggestedAnchorText: string;
  reason: string;
  priority: 'high' | 'medium';
}

export interface ContentImprovementSuggestion {
  id: string;
  routePath: string;
  pageType: PageContentIntelligenceItem['pageType'];
  isPublishedProtected: boolean;
  priority: 'critical' | 'high' | 'medium';
  reasons: string[];
  currentTitle: string;
  currentMetaDescription: string;
  recommendedTitle: string;
  recommendedMetaDescription: string;
  headingImprovements: string[];
  structureImprovements: string[];
  faqSuggestions: string[];
  internalLinkSuggestions: Array<{
    targetRoute: string;
    anchorText: string;
  }>;
  semanticKeywordsToAdd: string[];
  freshnessRecommendation: string;
  alreadyInQueue: boolean;
  linkedProposalId?: string;
  alreadyCompleted: boolean;
}

export type ContentBriefStatus =
  | 'draft'
  | 'approved'
  | 'sent_to_queue'
  | 'archived';

export interface ContentBrief {
  id: string;
  createdAtIso: string;
  updatedAtIso: string;
  createdBy: string;
  status: ContentBriefStatus;
  targetType: 'blog' | 'service';
  title: string;
  slugSuggestion: string;
  targetRoute: string;
  targetIntent: ContentIntentType;
  primaryKeyword: string;
  secondaryTopics: string[];
  suggestedHeadings: string[];
  questionsToAnswer: string[];
  internalLinkOpportunities: Array<{
    targetRoute: string;
    anchorText: string;
  }>;
  relevantExistingPages: string[];
  recommendedMetaTitle: string;
  recommendedMetaDescription: string;
  suggestedStructure: string[];
  notes: string;
  sourceGapId?: string;
  linkedProposalId?: string;
}

export interface ContentBriefInput {
  targetType: 'blog' | 'service';
  title?: string;
  primaryKeyword: string;
  targetIntent?: ContentIntentType;
  region?: 'Surrey' | 'London & South East' | 'England' | 'UK';
  secondaryTopics?: string[];
  notes?: string;
  sourceGapId?: string;
}

export interface ContentBriefPatch {
  title?: string;
  slugSuggestion?: string;
  targetRoute?: string;
  targetIntent?: ContentIntentType;
  primaryKeyword?: string;
  secondaryTopics?: string[];
  suggestedHeadings?: string[];
  questionsToAnswer?: string[];
  internalLinkOpportunities?: Array<{
    targetRoute: string;
    anchorText: string;
  }>;
  relevantExistingPages?: string[];
  recommendedMetaTitle?: string;
  recommendedMetaDescription?: string;
  suggestedStructure?: string[];
  notes?: string;
  status?: ContentBriefStatus;
}

export interface ResearchFreshnessItem {
  key: 'dailyAudit' | 'competitorScan' | 'ukResearch' | 'gsc' | 'contentStrategy';
  label: string;
  lastRunAtIso: string | null;
  ageHours: number | null;
  staleAfterHours: number;
  isStale: boolean;
  source: string;
  historyCount: number;
  reusableNote: string;
}

export interface ContentStrategySnapshot {
  generatedAtIso: string;
  pagesAnalyzed: number;
  pages: PageContentIntelligenceItem[];
  overlaps: ContentOverlapFinding[];
  contentGaps: ContentGapOpportunity[];
  gapHistory: ContentGapHistorySnapshot[];
  keywordMap: KeywordToPageMapItem[];
  internalLinkOpportunities: InternalLinkingOpportunity[];
  improvements: ContentImprovementSuggestion[];
  briefs: ContentBrief[];
  researchFreshness: ResearchFreshnessItem[];
  counts: {
    pagesNeedingImprovement: number;
    contentOpportunities: number;
    highValueOpportunities: number;
    overlapAlerts: number;
    cannibalisationAlerts: number;
    internalLinkOpportunities: number;
    pendingBriefs: number;
    approvedContentRecommendations: number;
    completedOptimisations: number;
  };
  approvedContentRecommendations: Array<{
    proposalId: string;
    title: string;
    target: string;
    kind: AdvisorProposalKind;
    status: AdvisorProposalStatus;
    approvedBy?: string;
    approvedAtIso?: string;
  }>;
  completedOptimisations: Array<{
    executionId: string;
    proposalId: string;
    target: string;
    operation: AdvisorExecutionRecord['operation'];
    completedAtIso: string;
    verificationStatus: ExecutionVerificationStatus | 'unverified';
    summary: string;
  }>;
  dataIntegrityNotice: string;
}

export interface ConversionCheckScore {
  score: number;
  status: 'strong' | 'needs_work' | 'weak';
  evidence: string;
}

export interface ConversionPageAuditItem {
  routePath: string;
  pageType: PageContentIntelligenceItem['pageType'];
  title: string;
  ctaVisibility: ConversionCheckScore;
  ctaPlacement: ConversionCheckScore;
  contactAccessibility: ConversionCheckScore;
  consultationOpportunity: ConversionCheckScore;
  serviceConversionStructure: ConversionCheckScore;
  trustSignals: ConversionCheckScore;
  contactFormUsability: ConversionCheckScore;
  mobileConversionExperience: ConversionCheckScore;
  overallConversionHeuristic: number;
  frictionFlags: string[];
  verifiedCtaClicks: number;
  verifiedPageViews: number;
  disclaimer: string;
}

export interface ConversionRecommendationItem {
  id: string;
  category:
    | 'homepage_cta'
    | 'service_page'
    | 'consultation'
    | 'contact_form'
    | 'trust_signals'
    | 'lead_capture'
    | 'mobile_ux';
  targetRoute: string;
  priority: 'critical' | 'high' | 'medium';
  title: string;
  evidence: string[];
  aiInterpretation: string;
  recommendedChange: string;
  alreadyInQueue: boolean;
  linkedProposalId?: string;
}

export interface LeadSourceBreakdownItem {
  sourceCategory: import('../lib/adminTypes').LeadSourceCategory;
  label: string;
  count: number;
  percentage: number;
  verified: boolean;
}

export interface ConversionAnalyticsSummary {
  enquiriesTotal: number;
  consultationRequestsTotal: number;
  convertedAppointmentsTotal: number;
  sourceBreakdown: LeadSourceBreakdownItem[];
  statusDistribution: Array<{ status: string; label: string; count: number }>;
  priorityDistribution: Array<{ priority: string; label: string; count: number }>;
  landingPagesGeneratingEnquiries: Array<{ routePath: string; count: number }>;
  monthlyTrends: Array<{ monthKey: string; enquiries: number; consultations: number }>;
  actualMeasurementsNote: string;
  estimatedOpportunitiesNote: string;
}

export interface GrowthRecommendationItem {
  id: string;
  area:
    | 'high_potential_service'
    | 'lead_gen_content'
    | 'weak_journey'
    | 'cta_improvement'
    | 'followup_process'
    | 'uk_surrey_opportunity';
  priority: 'critical' | 'high' | 'medium';
  title: string;
  targetRoute?: string;
  evidence: string[];
  aiInterpretation: string;
  suggestedAction: string;
}

export interface ConversionUpcomingFollowUpItem {
  leadId: string;
  clientName: string;
  company: string;
  serviceInterest: string;
  leadStatus: string;
  priority: string;
  followUpId?: string;
  scheduledDate: string;
  status: string;
  channel?: string;
  summary: string;
  isOverdue: boolean;
}

export interface ConversionRecentLeadActivityItem {
  leadId: string;
  clientName: string;
  timestampIso: string;
  actor: string;
  type: string;
  summary: string;
}

export interface ConversionIntelligenceSnapshot {
  generatedAtIso: string;
  pagesAudited: number;
  pageAudits: ConversionPageAuditItem[];
  recommendations: ConversionRecommendationItem[];
  leadPipeline: {
    totalLeads: number;
    newCount: number;
    qualifiedCount: number;
    proposalCount: number;
    wonCount: number;
    archivedCount: number;
    highPriorityCount: number;
    outstandingFollowUps: number;
    overdueFollowUps: number;
    totalAppointments: number;
    convertedAppointments: number;
  };
  analytics: ConversionAnalyticsSummary;
  growthRecommendations: GrowthRecommendationItem[];
  upcomingFollowUps: ConversionUpcomingFollowUpItem[];
  recentLeadActivity: ConversionRecentLeadActivityItem[];
  dataIntegrityNotice: string;
}

export type BusinessHealthStatus =
  | 'Healthy'
  | 'Needs Attention'
  | 'Action Required'
  | 'Insufficient Data';

export type BiReportCategory =
  | 'executive'
  | 'growth_analytics'
  | 'seo_activity'
  | 'content_strategy'
  | 'conversion_intelligence'
  | 'lead_pipeline'
  | 'automation_operational'
  | 'approval_execution';

export type BiPeriodPreset = 'today' | '7d' | '30d' | '90d' | 'all' | 'custom';

export type BiDataKind = 'verified' | 'local_activity' | 'ai_interpretation' | 'unavailable';

export type BiGrowthChannelCategory =
  | 'organic_search'
  | 'direct'
  | 'referral'
  | 'paid_campaign'
  | 'social_media'
  | 'email_campaign'
  | 'contact_form'
  | 'consultation'
  | 'other'
  | 'unknown';

export interface BiGrowthKpi {
  id: string;
  title: string;
  value: number | null;
  displayValue: string;
  formula: string;
  dataSource: string;
  dataKind: BiDataKind;
  comparisonAvailable: boolean;
  previousValue: number | null;
  absoluteDelta: number | null;
  percentageDelta: number | null;
  comparisonNote: string;
  note?: string;
}

export interface BiAcquisitionSourceRow {
  category: BiGrowthChannelCategory;
  label: string;
  enquiries: number;
  leads: number;
  consultations: number;
  carebotEnquiries: number;
  wonLeads: number;
  sharePct: number;
  verified: boolean;
}

export interface BiUtmCampaignRow {
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  enquiries: number;
  leads: number;
  consultations: number;
  carebotEnquiries: number;
  wonLeads: number;
}

export interface BiServicePerformanceRow {
  serviceKey: string;
  serviceLabel: string;
  totalEnquiries: number;
  crmLeads: number;
  consultations: number;
  completedConsultations: number;
  carebotEnquiries: number;
  wonLeads: number;
  bookingRatePct: number | null;
}

export interface BiConsultationBreakdown {
  totalInPeriod: number;
  confirmed: number;
  rescheduled: number;
  completed: number;
  cancelled: number;
  linkedToLead: number;
  unlinkedCount: number;
  statusNote: string;
  byChannel: Array<{ channel: string; count: number }>;
  bySource: Array<{ category: BiGrowthChannelCategory; label: string; count: number }>;
  byService: Array<{ serviceLabel: string; count: number }>;
}

export interface BiCareBotAnalytics {
  totalInPeriod: number;
  totalRetainedRecords: number;
  retentionCapNote: string;
  byService: Array<{ serviceLabel: string; count: number }>;
  bySource: Array<{ category: BiGrowthChannelCategory; label: string; count: number }>;
  linkedConsultations: number;
  followUpStatusNote: string;
  topChatTopicsCumulative: Array<{ topic: string; count: number }>;
}

export interface BiCustomerConversionSummary {
  supabaseProfilesStatus: 'not_configured_server' | 'connected';
  newCustomerRegistrations: number | null;
  convertedCrmWonLeads: number;
  verifiedRevenueGbp: number | null;
  qualifiedLeads: number;
  proposalLeads: number;
  customersFromConsultationLink: number;
  customersFromCareBotSource: number;
  linkingMethodologyNote: string;
}

export interface BiFunnelStage {
  id: string;
  label: string;
  value: number | null;
  available: boolean;
  dataScope: 'date_filtered' | 'cumulative_telemetry' | 'unavailable';
  denominatorLabel: string;
  denominatorValue: number | null;
  ratePct: number | null;
  note: string;
}

export interface BiTrendBucket {
  dateKey: string;
  label: string;
  uniqueEnquiries: number;
  crmLeads: number;
  consultations: number;
  carebotEnquiries: number;
  completedConsultations: number;
  wonLeads: number;
}

export interface BiGrowthInsight {
  id: string;
  title: string;
  severity: 'info' | 'attention' | 'positive';
  observedFact: string;
  interpretation: string;
  recommendedAction: string;
  supportingMetric: string;
  dateRangeLabel: string;
  dataKind: BiDataKind;
}

export interface BiProviderStatusItem {
  id: 'search_console' | 'supabase_profiles' | 'verified_revenue' | 'visitor_telemetry';
  label: string;
  status: 'connected' | 'local_only' | 'not_configured';
  detail: string;
}

export interface BiGrowthAnalyticsPayload {
  generatedAtIso: string;
  periodPreset: BiPeriodPreset;
  periodLabel: string;
  startDateIso: string | null;
  endDateIso: string | null;
  comparisonAvailable: boolean;
  comparisonReason: string;
  previousStartDateIso: string | null;
  previousEndDateIso: string | null;
  granularity: 'daily' | 'weekly';
  deduplicationNote: string;
  privacyNotice: string;
  kpis: BiGrowthKpi[];
  trend: BiTrendBucket[];
  acquisitionSources: BiAcquisitionSourceRow[];
  utmCampaigns: BiUtmCampaignRow[];
  servicePerformance: BiServicePerformanceRow[];
  consultations: BiConsultationBreakdown;
  carebot: BiCareBotAnalytics;
  customerConversion: BiCustomerConversionSummary;
  funnel: BiFunnelStage[];
  insights: BiGrowthInsight[];
  providerStatuses: BiProviderStatusItem[];
  dataLimitations: string[];
  undatedRecordsExcluded: number;
}

export interface BiKpiItem {
  id: string;
  title: string;
  value: number | null;
  displayValue: string;
  explanation: string;
  status: BusinessHealthStatus;
  dataSource: string;
  dataKind: BiDataKind;
  lastUpdatedIso: string | null;
}

export interface BiHealthIndicator {
  id:
    | 'seo_activity'
    | 'content_development'
    | 'conversion_opportunities'
    | 'lead_management'
    | 'automation_reliability'
    | 'approval_workflow'
    | 'admin_operations';
  area: string;
  status: BusinessHealthStatus;
  reason: string;
  dataSource: string;
  isHeuristic: boolean;
  lastUpdatedIso: string | null;
}

export interface BiPeriodComparisonMetric {
  id: string;
  label: string;
  currentValue: number;
  previousValue: number | null;
  absoluteDelta: number | null;
  percentageDelta: number | null;
  deltaNote: string;
  dataKind: BiDataKind;
}

export interface BiReportSectionRow {
  label: string;
  value: string;
  dataKind: BiDataKind;
  note?: string;
}

export interface BiReportPayload {
  category: BiReportCategory;
  categoryLabel: string;
  periodPreset: BiPeriodPreset;
  periodLabel: string;
  startDateIso: string | null;
  endDateIso: string | null;
  generatedAtIso: string;
  comparisonAvailable: boolean;
  comparisonReason: string;
  previousStartDateIso: string | null;
  previousEndDateIso: string | null;
  metrics: BiPeriodComparisonMetric[];
  rows: BiReportSectionRow[];
  findings: string[];
  outstandingIssues: string[];
  completedActions: string[];
  recommendedNextSteps: string[];
  dataLimitations: string[];
  privacyNotice: string;
}

export interface BiBusinessRecommendation {
  id: string;
  title: string;
  businessArea:
    | 'SEO'
    | 'Content'
    | 'Conversion'
    | 'Lead Management'
    | 'Follow-up Operations'
    | 'Automation Reliability'
    | 'Administrative Workflow';
  verifiedEvidence: string[];
  aiInterpretation: string;
  expectedBenefit: string;
  priority: 'critical' | 'high' | 'medium';
  implementationSteps: string[];
  targetRouteOrModule: string;
  dataConfidence: 'High' | 'Medium' | 'Low';
  createdAtIso: string;
  alreadyInQueue: boolean;
  linkedProposalId?: string;
}

export interface BiOperationalSummary {
  totalJobs: number;
  successfulJobs: number;
  failedJobs: number;
  pendingOrIdleJobs: number;
  totalRetries: number;
  lastSuccessAtIso: string | null;
  lastFailureAtIso: string | null;
  recurringFailures: string[];
  jobs: Array<{
    id: string;
    label: string;
    enabled: boolean;
    status: string;
    lastRunAtIso: string | null;
    lastSuccessAtIso: string | null;
    retryCount: number;
    lastError: string | null;
    lastSummary: string | null;
  }>;
  recentAdminActivity: Array<{
    timestampIso: string;
    actor: string;
    actionType: string;
    status: string;
    summary: string;
  }>;
}

export interface BiSeoContentOverview {
  execution: {
    recommendationsCreated: number;
    recommendationsApproved: number;
    recommendationsExecuted: number;
    recommendationsAwaitingExecution: number;
    verificationFailures: number;
    rollbackCount: number;
  };
  content: {
    pagesAnalyzed: number;
    contentBriefsCreated: number;
    improvementsAwaitingApproval: number;
    internalLinkOpportunities: number;
    overlapAlerts: number;
    keywordMapCoverage: number;
    cannibalisationAlerts: number;
  };
  searchConsoleStatus: GoogleSearchConsoleState['status'];
  searchConsoleSummary: {
    clicks: number;
    impressions: number;
    ctr: number;
    position: number;
    startDate: string;
    endDate: string;
  } | null;
  competitorScanAtIso: string | null;
  ukResearchAtIso: string | null;
  unresolvedSeoIssues: number;
}

export interface BiConversionLeadOverview {
  totalLeads: number;
  newLeads: number;
  highPriorityOpenLeads: number;
  followUpsScheduled: number;
  overdueFollowUps: number;
  leadsWithoutFollowUp: number;
  completedFollowUps: number;
  byStatus: Array<{ status: string; label: string; count: number }>;
  bySource: Array<{
    sourceCategory: string;
    label: string;
    count: number;
    percentage: number;
    verified: boolean;
  }>;
  landingPages: Array<{ routePath: string; count: number }>;
  conversionPagesWithOpportunities: number;
  conversionRecommendations: Array<{
    id: string;
    category: string;
    targetRoute: string;
    title: string;
    priority: string;
    approvalStatus: string;
  }>;
  privacyNote: string;
}

export interface BusinessIntelligenceSnapshot {
  generatedAtIso: string;
  executiveKpis: BiKpiItem[];
  healthIndicators: BiHealthIndicator[];
  seoContentOverview: BiSeoContentOverview;
  conversionLeadOverview: BiConversionLeadOverview;
  operationalSummary: BiOperationalSummary;
  careOperations?: {
    activeClients: number;
    activeWebsites: number;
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
  };
  supportDesk?: {
    totalTickets: number;
    activeTickets: number;
    newTickets: number;
    openTickets: number;
    inProgressTickets: number;
    waitingTickets: number;
    escalatedTickets: number;
    resolvedTickets: number;
    closedTickets: number;
    highPriorityOrAbove: number;
    overdueTickets: number;
    unassignedTickets: number;
    awaitingInternalAction: number;
    avgFirstResponseMinutes: number | null;
    avgResolutionMinutes: number | null;
    recurringCategories: Array<{ category: string; count: number }>;
    lastAutomationRunAtIso: string | null;
  };
  recommendations: BiBusinessRecommendation[];
  dataIntegrityNotice: string;
}

export interface AiAdvisorStoreSnapshot {
  competitorWatchlist: string[];
  dailyAutoEnabled: boolean;
  latestReport: DailyAiAdvisorReport | null;
  liveCompetitorScan: LiveCompetitorScanReport | null;
  competitorScanHistory: LiveCompetitorScanReport[];
  competitorScanDiff: CompetitorScanDiffSummary | null;
  ukLocalResearch: UkLocalKeywordResearchReport | null;
  ukResearchHistory: UkLocalKeywordResearchReport[];
  keywordIntelligence: KeywordIntelligenceSummary;
  performanceIntelligence: SeoPerformanceIntelligence;
  executionMonitoring: AdvisorExecutionMonitoringMetrics;
  searchConsole: GoogleSearchConsoleState;
  contentStrategy: ContentStrategySnapshot;
  conversionIntelligence: ConversionIntelligenceSnapshot;
  businessIntelligence: BusinessIntelligenceSnapshot;
  reportHistory: Array<{
    id: string;
    ukDateKey: string;
    generatedAtIso: string;
    overallScore: number;
    googleSeo: number;
    aiLlmRank: number;
    headline: string;
  }>;
  askHistory: AdvisorAskTurn[];
  proposals: AdvisorApprovalProposal[];
  executionHistory: AdvisorExecutionRecord[];
  activityLog: AdvisorActivityLogEntry[];
  automationConfig: AdvisorAutomationConfig;
  automationJobs: AdvisorAutomationJobState[];
  builtInBlogSlugs: string[];
  geminiConfigured: boolean;
  telemetry: TelemetrySnapshot;
}
