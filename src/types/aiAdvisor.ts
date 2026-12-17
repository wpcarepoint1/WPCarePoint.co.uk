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
  issues: string[];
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
  wordCount: number;
  internalLinks: number;
  externalLinks: number;
  aiExtractabilityScore: number;
  fleschReadingEase: number;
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
    averageWordCount: number;
    pagesAudited: number;
  };
  ownVsCompetitorCosine: number;
  competitorTermGaps: Array<{ term: string; gap: number }>;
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
}

export interface CompetitorGapInsight {
  competitorUrl: string;
  whatTheyDoWell: string;
  structuralWeakness: string;
  howWpcBeatsThem: string;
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

export interface DailyAiAdvisorReport {
  id: string;
  ukDateKey: string;
  generatedAtIso: string;
  ukTimestampLabel: string;
  triggerType: 'manual' | 'daily-auto';
  geminiStatus: 'connected' | 'quota-or-error' | 'key-missing';
  geminiError?: string;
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
  citations: GroundedSourceLink[];
}

export interface AiAdvisorStoreSnapshot {
  competitorWatchlist: string[];
  dailyAutoEnabled: boolean;
  latestReport: DailyAiAdvisorReport | null;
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
  geminiConfigured: boolean;
  telemetry: TelemetrySnapshot;
}
