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
export type AdvisorProposalStatus = 'pending' | 'approved' | 'dismissed';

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
}

export interface AdvisorSeoProposalDraft {
  routePath: string;
  pageLabel: string;
  currentTitle: string;
  currentDescription: string;
  metaTitle: string;
  metaDescription: string;
  h1Recommendation: string;
  schemaRecommendation: string;
}

export interface AdvisorImprovementProposalDraft {
  area: 'UX & Conversion' | 'Google SEO' | 'AI / LLM Rank' | 'Speed & Code' | 'Blog & Content';
  targetPath: string;
  action: string;
  adminToolHint: 'overview' | 'seo' | 'seo-cwv-audit' | 'guides' | 'services' | 'brand';
  notes: string;
}

export interface AdvisorApprovalProposal {
  id: string;
  kind: AdvisorProposalKind;
  status: AdvisorProposalStatus;
  priority: 'critical' | 'high' | 'medium';
  createdAtIso: string;
  updatedAtIso: string;
  advisedBy: string;
  whyRecommended: string;
  competitorReference?: string;
  targetKeywords: string[];
  sourceRunId?: string;
  blogDraft?: AdvisorBlogProposalDraft;
  seoDraft?: AdvisorSeoProposalDraft;
  improvementDraft?: AdvisorImprovementProposalDraft;
  publishedEntityId?: string;
  publishedUrl?: string;
  decisionNote?: string;
}

export interface AdvisorActivityLogEntry {
  id: string;
  timestampIso: string;
  actor: string;
  actionType:
    | 'daily-audit'
    | 'competitor-scan'
    | 'uk-research'
    | 'proposal-created'
    | 'proposal-edited'
    | 'proposal-approved'
    | 'proposal-dismissed'
    | 'ask-advisor'
    | 'settings';
  summary: string;
  details?: string;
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

export interface AiAdvisorStoreSnapshot {
  competitorWatchlist: string[];
  dailyAutoEnabled: boolean;
  latestReport: DailyAiAdvisorReport | null;
  liveCompetitorScan: LiveCompetitorScanReport | null;
  ukLocalResearch: UkLocalKeywordResearchReport | null;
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
  activityLog: AdvisorActivityLogEntry[];
  geminiConfigured: boolean;
  telemetry: TelemetrySnapshot;
}
