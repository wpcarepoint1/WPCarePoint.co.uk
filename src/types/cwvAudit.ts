export type AuditStrategy = 'mobile' | 'desktop';

export type RecommendationCategory =
  | 'lcp'
  | 'inp'
  | 'cls'
  | 'technical-seo'
  | 'on-page-seo'
  | 'structured-data'
  | 'security-caching';

export type RecommendationSeverity = 'critical' | 'high' | 'medium' | 'pass';

export type MetricRating = 'good' | 'needs-improvement' | 'poor' | 'unknown';

export type CwvTag = 'LCP' | 'INP' | 'CLS' | 'FCP' | 'TTFB' | 'SEO' | 'A11y' | 'Security';

export interface StructuredRecommendation {
  id: string;
  source: 'lighthouse' | 'html-inspector';
  category: RecommendationCategory;
  tags: CwvTag[];
  severity: RecommendationSeverity;
  title: string;
  measuredValue: string;
  targetValue: string;
  summary: string;
  affectedItems?: string[];
  actionSteps: string[];
  estimatedGain?: string;
}

export interface WebVitalMetric {
  id: 'lcp' | 'inp' | 'cls' | 'fcp' | 'tbt' | 'ttfb' | 'si';
  label: string;
  valueMsOrScore: number | null;
  displayValue: string;
  targetValue: string;
  rating: MetricRating;
  source: 'psi-lab' | 'psi-field' | 'server-measured' | 'html-heuristic';
}

export interface PsiLighthouseSummary {
  status: 'ok' | 'unavailable';
  strategy: AuditStrategy;
  fetchedAt: string;
  unavailableReason?: string;
  scores: {
    performance: number | null;
    seo: number | null;
    accessibility: number | null;
    bestPractices: number | null;
  };
  labMetrics: WebVitalMetric[];
  fieldMetrics: {
    overallCategory?: string;
    originFallback?: boolean;
    metrics: WebVitalMetric[];
  };
}

export interface RedirectHop {
  url: string;
  status: number;
}

export interface ImageAuditSample {
  src: string;
  alt: string | null;
  hasDimensions: boolean;
  loading: string | null;
  fetchPriority: string | null;
  isModernFormat: boolean;
}

export interface LinkAuditSummary {
  total: number;
  internal: number;
  external: number;
  emptyAnchors: number;
  genericAnchors: number;
  unsafeBlankTargets: number;
}

export interface HtmlSeoTelemetry {
  title: string;
  titleLength: number;
  titlePixelWidth: number;
  metaDescription: string;
  metaDescriptionLength: number;
  metaDescriptionPixelWidth: number;
  canonicalUrl: string;
  canonicalMatchesFinalUrl: boolean;
  robotsMeta: string;
  xRobotsTag: string;
  isIndexable: boolean;
  lang: string;
  viewport: string;
  hreflangCount: number;
  h1Count: number;
  h1Texts: string[];
  h2Count: number;
  h3Count: number;
  headingsSample: Array<{ level: 'H1' | 'H2' | 'H3'; text: string }>;
  wordCount: number;
  htmlBytes: number;
  domElementEstimate: number;
  inlineScriptBytes: number;
  inlineStyleBytes: number;
  renderBlockingStylesheets: string[];
  blockingHeadScripts: string[];
  externalScriptDomains: string[];
  externalFontLinks: string[];
  preloadedAssetsCount: number;
  preconnectCount: number;
  imagesTotal: number;
  imagesMissingAlt: number;
  imagesMissingDimensions: number;
  imagesLegacyFormat: number;
  heroImageLazyLoaded: boolean;
  imageSamples: ImageAuditSample[];
  links: LinkAuditSummary;
  openGraph: {
    title: string;
    description: string;
    image: string;
    url: string;
  };
  twitterCard: {
    card: string;
    image: string;
  };
  jsonLdBlocksCount: number;
  jsonLdInvalidCount: number;
  jsonLdTypes: string[];
  securityHeaders: {
    hsts: boolean;
    csp: boolean;
    xContentTypeOptions: boolean;
    referrerPolicy: boolean;
    cacheControl: string;
    contentEncoding: string;
    serverHeader: string;
  };
}

export interface CwvSeoAuditReport {
  auditId: string;
  requestedUrl: string;
  finalUrl: string;
  hostname: string;
  strategy: AuditStrategy;
  auditedAt: string;
  httpStatus: number;
  redirects: RedirectHop[];
  ttfbMs: number;
  totalFetchMs: number;
  httpsEnforced: boolean;
  scores: {
    performance: number;
    performanceSource: 'psi-lighthouse' | 'heuristic-estimate';
    seo: number;
    seoSource: 'blended' | 'html-audit';
    cwvReadiness: number;
    accessibility: number | null;
    bestPractices: number | null;
  };
  vitals: WebVitalMetric[];
  psi: PsiLighthouseSummary;
  telemetry: HtmlSeoTelemetry;
  recommendations: StructuredRecommendation[];
  summary: {
    criticalCount: number;
    highCount: number;
    mediumCount: number;
    passCount: number;
    headline: string;
  };
}
