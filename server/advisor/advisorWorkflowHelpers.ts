import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AdvisorApprovalHistoryEntry,
  AdvisorApprovalProposal,
  AdvisorAutomationConfig,
  AdvisorAutomationJobId,
  AdvisorAutomationJobState,
  AdvisorProposalCategory,
  AdvisorProposalStatus,
  CompetitorScanDiffSummary,
  DailyAiAdvisorReport,
  KeywordCannibalisationWarning,
  KeywordIntelligenceSummary,
  KeywordMappingEntry,
  LiveCompetitorScanReport,
  TelemetrySnapshot,
  UkLocalKeywordResearchReport,
} from '../../src/types/aiAdvisor.ts';

export const ALLOWED_SCHEMA_TYPES = [
  'WebPage',
  'Service',
  'FAQPage',
  'LocalBusiness',
  'ProfessionalService',
  'Article',
  'HowTo',
  'BreadcrumbList',
  'CollectionPage',
] as const;

export const DEFAULT_AUTOMATION_CONFIG: AdvisorAutomationConfig = {
  dailyAuditEnabled: true,
  competitorScanEnabled: true,
  competitorScanIntervalHours: 24,
  keywordResearchEnabled: true,
  keywordResearchIntervalHours: 24,
  autoProposalGenerationEnabled: true,
  maxRetries: 2,
};

export function createDefaultAutomationJobs(
  config: AdvisorAutomationConfig = DEFAULT_AUTOMATION_CONFIG
): AdvisorAutomationJobState[] {
  return [
    {
      id: 'dailyAudit',
      label: 'Full-Site SEO & AI Audit',
      enabled: config.dailyAuditEnabled,
      status: 'idle',
      lastRunAtIso: null,
      lastSuccessAtIso: null,
      nextDueAtIso: null,
      attemptCount: 0,
      retryCount: 0,
      durationMs: null,
      lastError: null,
      lastSummary: null,
    },
    {
      id: 'competitorScan',
      label: 'UK Competitor Structure Scan',
      enabled: config.competitorScanEnabled,
      status: 'idle',
      lastRunAtIso: null,
      lastSuccessAtIso: null,
      nextDueAtIso: null,
      attemptCount: 0,
      retryCount: 0,
      durationMs: null,
      lastError: null,
      lastSummary: null,
    },
    {
      id: 'keywordResearch',
      label: 'UK & Surrey Keyword Research',
      enabled: config.keywordResearchEnabled,
      status: 'idle',
      lastRunAtIso: null,
      lastSuccessAtIso: null,
      nextDueAtIso: null,
      attemptCount: 0,
      retryCount: 0,
      durationMs: null,
      lastError: null,
      lastSummary: null,
    },
    {
      id: 'proposalSync',
      label: 'Automatic Proposal Generation',
      enabled: config.autoProposalGenerationEnabled,
      status: 'idle',
      lastRunAtIso: null,
      lastSuccessAtIso: null,
      nextDueAtIso: null,
      attemptCount: 0,
      retryCount: 0,
      durationMs: null,
      lastError: null,
      lastSummary: null,
    },
    {
      id: 'dailyReport',
      label: 'Daily UK Executive Report',
      enabled: config.dailyAuditEnabled,
      status: 'idle',
      lastRunAtIso: null,
      lastSuccessAtIso: null,
      nextDueAtIso: null,
      attemptCount: 0,
      retryCount: 0,
      durationMs: null,
      lastError: null,
      lastSummary: null,
    },
  ];
}

export function sanitizeAutomationConfig(
  current: AdvisorAutomationConfig,
  patch: Record<string, unknown>
): AdvisorAutomationConfig {
  const clampInt = (raw: unknown, fallback: number, min: number, max: number) => {
    if (typeof raw !== 'number' || !Number.isFinite(raw)) return fallback;
    return Math.max(min, Math.min(max, Math.round(raw)));
  };

  return {
    dailyAuditEnabled:
      typeof patch.dailyAuditEnabled === 'boolean'
        ? patch.dailyAuditEnabled
        : current.dailyAuditEnabled,
    competitorScanEnabled:
      typeof patch.competitorScanEnabled === 'boolean'
        ? patch.competitorScanEnabled
        : current.competitorScanEnabled,
    competitorScanIntervalHours: clampInt(
      patch.competitorScanIntervalHours,
      current.competitorScanIntervalHours,
      6,
      168
    ),
    keywordResearchEnabled:
      typeof patch.keywordResearchEnabled === 'boolean'
        ? patch.keywordResearchEnabled
        : current.keywordResearchEnabled,
    keywordResearchIntervalHours: clampInt(
      patch.keywordResearchIntervalHours,
      current.keywordResearchIntervalHours,
      6,
      168
    ),
    autoProposalGenerationEnabled:
      typeof patch.autoProposalGenerationEnabled === 'boolean'
        ? patch.autoProposalGenerationEnabled
        : current.autoProposalGenerationEnabled,
    maxRetries: clampInt(patch.maxRetries, current.maxRetries, 0, 3),
  };
}

export function hydrateAutomationJobs(
  existing: unknown,
  config: AdvisorAutomationConfig
): AdvisorAutomationJobState[] {
  const defaults = createDefaultAutomationJobs(config);
  if (!Array.isArray(existing)) return defaults;
  const byId = new Map<string, Partial<AdvisorAutomationJobState>>();
  for (const raw of existing) {
    if (raw && typeof raw === 'object' && typeof (raw as { id?: unknown }).id === 'string') {
      byId.set((raw as { id: string }).id, raw as Partial<AdvisorAutomationJobState>);
    }
  }
  return defaults.map((def) => {
    const prev = byId.get(def.id);
    if (!prev) return def;
    const validStatus = new Set(['idle', 'running', 'succeeded', 'failed', 'skipped']);
    return {
      ...def,
      enabled: def.enabled,
      status:
        typeof prev.status === 'string' && validStatus.has(prev.status)
          ? (prev.status === 'running' ? 'idle' : (prev.status as AdvisorAutomationJobState['status']))
          : def.status,
      lastRunAtIso: typeof prev.lastRunAtIso === 'string' ? prev.lastRunAtIso : null,
      lastSuccessAtIso:
        typeof prev.lastSuccessAtIso === 'string' ? prev.lastSuccessAtIso : null,
      nextDueAtIso: typeof prev.nextDueAtIso === 'string' ? prev.nextDueAtIso : null,
      attemptCount: typeof prev.attemptCount === 'number' ? prev.attemptCount : 0,
      retryCount: typeof prev.retryCount === 'number' ? prev.retryCount : 0,
      durationMs: typeof prev.durationMs === 'number' ? prev.durationMs : null,
      lastError: typeof prev.lastError === 'string' ? prev.lastError : null,
      lastSummary: typeof prev.lastSummary === 'string' ? prev.lastSummary : null,
    };
  });
}

export function inferProposalCategory(proposal: Pick<AdvisorApprovalProposal, 'kind' | 'improvementDraft' | 'seoDraft' | 'blogDraft'>): AdvisorProposalCategory {
  if (proposal.kind === 'blog') return 'Content';
  if (proposal.kind === 'seo') {
    const hasSchemaOrCanonical = Boolean(
      proposal.seoDraft?.canonicalUrl ||
        (proposal.seoDraft?.structuredDataType &&
          /Schema|JSON-LD|FAQPage|LocalBusiness/i.test(proposal.seoDraft.structuredDataType))
    );
    return hasSchemaOrCanonical ? 'Technical SEO' : 'SEO';
  }
  const area = proposal.improvementDraft?.area;
  if (area === 'Speed & Code') return 'Performance';
  if (area === 'UX & Conversion') return 'UX';
  if (area === 'Blog & Content') return 'Content';
  if (area === 'AI / LLM Rank') return 'Technical SEO';
  return 'SEO';
}

export function inferPotentialImpact(
  priority: AdvisorApprovalProposal['priority']
): 'High' | 'Medium' | 'Low' {
  if (priority === 'critical') return 'High';
  if (priority === 'high') return 'Medium';
  return 'Low';
}

export function normalizeLegacyStatus(raw: AdvisorProposalStatus): AdvisorProposalStatus {
  if (raw === 'dismissed') return 'rejected';
  return raw;
}

export function computeProposalDedupeKey(
  proposal: Pick<AdvisorApprovalProposal, 'kind' | 'blogDraft' | 'seoDraft' | 'improvementDraft'>
): string {
  const norm = (v: string) =>
    v
      .toLowerCase()
      .replace(/[^a-z0-9/]+/g, ' ')
      .trim()
      .slice(0, 120);

  if (proposal.kind === 'blog' && proposal.blogDraft) {
    return `blog:${norm(proposal.blogDraft.slug || proposal.blogDraft.title)}`;
  }
  if (proposal.kind === 'seo' && proposal.seoDraft) {
    return `seo:${norm(proposal.seoDraft.routePath)}`;
  }
  if (proposal.kind === 'improvement' && proposal.improvementDraft) {
    return `imp:${norm(proposal.improvementDraft.targetPath)}:${norm(proposal.improvementDraft.action).slice(0, 60)}`;
  }
  return `other:${crypto.createHash('sha1').update(JSON.stringify(proposal)).digest('hex').slice(0, 12)}`;
}

export function appendHistoryEntry(
  proposal: AdvisorApprovalProposal,
  entry: Omit<AdvisorApprovalHistoryEntry, 'id' | 'timestampIso'>
): void {
  const list = Array.isArray(proposal.approvalHistory)
    ? [...proposal.approvalHistory]
    : [];
  list.push({
    id: `hist-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`,
    timestampIso: new Date().toISOString(),
    ...entry,
  });
  proposal.approvalHistory = list.slice(-25);
}

export function normalizeAndAnnotateProposals(
  proposals: AdvisorApprovalProposal[],
  builtInSlugs: Set<string>
): AdvisorApprovalProposal[] {
  const firstByKey = new Map<string, AdvisorApprovalProposal>();

  // Oldest first so newer matching entries get flagged as duplicates of the original
  const sortedOldestFirst = [...proposals].sort((a, b) =>
    a.createdAtIso.localeCompare(b.createdAtIso)
  );

  for (const p of sortedOldestFirst) {
    p.status = normalizeLegacyStatus(p.status);
    p.category = p.category || inferProposalCategory(p);
    p.potentialImpact = p.potentialImpact || inferPotentialImpact(p.priority);
    p.dedupeKey = computeProposalDedupeKey(p);
    if (p.kind === 'blog' && p.blogDraft) {
      p.blogDraft.overwriteProtected = builtInSlugs.has(
        p.blogDraft.slug.toLowerCase()
      );
    }
    if (!Array.isArray(p.approvalHistory) || p.approvalHistory.length === 0) {
      p.approvalHistory = [
        {
          id: `hist-seed-${p.id.slice(-6)}`,
          timestampIso: p.createdAtIso,
          actor: p.advisedBy || 'AI Advisor',
          action: 'created',
          toStatus: p.status === 'rejected' ? 'pending' : p.status,
          note: 'Imported into WPCP-P2.50-V01 approval lifecycle.',
        },
      ];
    }
    if (!Array.isArray(p.supportingEvidence) || p.supportingEvidence.length === 0) {
      const ev: string[] = [];
      if (p.competitorReference) {
        ev.push(`Competitor benchmark: ${p.competitorReference}`);
      }
      if (p.targetKeywords.length > 0) {
        ev.push(`Target keywords: ${p.targetKeywords.slice(0, 4).join(', ')}`);
      }
      if (p.sourceRunId) {
        ev.push(`Source run ID: ${p.sourceRunId}`);
      }
      p.supportingEvidence = ev;
    }

    const activePrev = firstByKey.get(p.dedupeKey);
    if (
      activePrev &&
      activePrev.id !== p.id &&
      activePrev.status !== 'rejected' &&
      p.status !== 'rejected'
    ) {
      p.duplicateOfId = activePrev.id;
      p.duplicateWarning = `Possible duplicate of active proposal ${activePrev.id} (${activePrev.status}). Review before executing.`;
    } else {
      delete p.duplicateOfId;
      delete p.duplicateWarning;
      if (p.status !== 'rejected') {
        firstByKey.set(p.dedupeKey, p);
      }
    }
  }

  return proposals;
}

export function getBuiltInBlogSlugs(rootDir: string): string[] {
  const dir = path.join(rootDir, 'content', 'blog');
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => f.slice(0, -3).toLowerCase())
    .sort();
}

export function validateSeoExecutionInput(
  proposal: AdvisorApprovalProposal,
  allowedRoutesSet: Set<string>
): { valid: true; normalizedRoute: string; normalizedCanonical: string; schemaType: string } | { valid: false; error: string } {
  const draft = proposal.seoDraft;
  if (!draft) {
    return { valid: false, error: 'Missing SEO draft payload.' };
  }

  let route = (draft.routePath || '').trim();
  if (!route.startsWith('/')) route = `/${route}`;
  if (route !== '/' && !route.endsWith('/')) route = `${route}/`;
  if (!allowedRoutesSet.has(route) && !route.startsWith('/blog/')) {
    return {
      valid: false,
      error: `Route "${route}" is not an approved canonical route on wpcarepoint.co.uk.`,
    };
  }

  const title = (draft.metaTitle || '').trim();
  if (title.length < 3 || title.length > 70) {
    return {
      valid: false,
      error: `Meta title length (${title.length}) must be between 3 and 70 characters before execution.`,
    };
  }

  const desc = (draft.metaDescription || '').trim();
  if (desc.length < 15 || desc.length > 165) {
    return {
      valid: false,
      error: `Meta description length (${desc.length}) must be between 15 and 165 characters before execution.`,
    };
  }

  let normalizedCanonical = `https://wpcarepoint.co.uk${route}`;
  if (draft.canonicalUrl && draft.canonicalUrl.trim()) {
    const raw = draft.canonicalUrl.trim();
    if (raw.startsWith('https://wpcarepoint.co.uk/')) {
      normalizedCanonical = raw;
    } else if (raw.startsWith('/') && !raw.startsWith('//')) {
      normalizedCanonical = `https://wpcarepoint.co.uk${raw}`;
    } else {
      return {
        valid: false,
        error: 'Canonical URL must stay on https://wpcarepoint.co.uk/ (or start with /).',
      };
    }
  }

  const rawSchema = (draft.structuredDataType || 'Service').trim();
  const matchedSchema =
    ALLOWED_SCHEMA_TYPES.find((t) =>
      rawSchema.toLowerCase().includes(t.toLowerCase())
    ) || 'WebPage';

  return {
    valid: true,
    normalizedRoute: route,
    normalizedCanonical,
    schemaType: draft.schemaRecommendation
      ? draft.schemaRecommendation.slice(0, 80)
      : matchedSchema,
  };
}

export function validateBlogExecutionInput(
  proposal: AdvisorApprovalProposal,
  builtInSlugs: Set<string>,
  allowOverwriteBuiltIn = false
): { valid: true; slug: string } | { valid: false; error: string } {
  const draft = proposal.blogDraft;
  if (!draft) {
    return { valid: false, error: 'Missing blog draft payload.' };
  }
  const slug = (draft.slug || '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  if (!slug || slug.length < 3) {
    return { valid: false, error: 'Blog slug must be at least 3 URL-safe characters.' };
  }
  if (builtInSlugs.has(slug) && !allowOverwriteBuiltIn) {
    return {
      valid: false,
      error: `Protected canonical guide "/blog/${slug}/" already exists among the 12 built-in Markdown guides. Change the slug or explicitly confirm overwrite.`,
    };
  }
  if ((draft.title || '').trim().length < 5) {
    return { valid: false, error: 'Blog title must be at least 5 characters.' };
  }
  if ((draft.description || '').trim().length < 20) {
    return { valid: false, error: 'Blog meta description must be at least 20 characters.' };
  }
  if ((draft.bodyMarkdown || '').trim().length < 120) {
    return { valid: false, error: 'Blog Markdown body is too short to publish (minimum 120 characters).' };
  }
  return { valid: true, slug };
}

export function computeCompetitorScanDiff(
  latest: LiveCompetitorScanReport | null,
  previous: LiveCompetitorScanReport | null
): CompetitorScanDiffSummary | null {
  if (!latest || !previous || latest.id === previous.id) {
    return null;
  }

  const latestTerms = new Set(
    latest.keywordGapMatrix.map((g) => g.keyword.toLowerCase())
  );
  const prevTerms = new Set(
    previous.keywordGapMatrix.map((g) => g.keyword.toLowerCase())
  );

  const addedGapTerms = latest.keywordGapMatrix
    .map((g) => g.keyword)
    .filter((k) => !prevTerms.has(k.toLowerCase()))
    .slice(0, 10);

  const resolvedGapTerms = previous.keywordGapMatrix
    .map((g) => g.keyword)
    .filter((k) => !latestTerms.has(k.toLowerCase()))
    .slice(0, 10);

  const prevByUrl = new Map(previous.competitors.map((c) => [c.url, c]));
  const changedCompetitors: CompetitorScanDiffSummary['changedCompetitors'] = [];

  for (const cur of latest.competitors) {
    const prev = prevByUrl.get(cur.url);
    if (!prev) continue;
    const curSchemas = new Set(cur.schemaTypes);
    const prevSchemas = new Set(prev.schemaTypes);
    const addedSchemas = cur.schemaTypes.filter((s) => !prevSchemas.has(s));
    const removedSchemas = prev.schemaTypes.filter((s) => !curSchemas.has(s));
    const wordCountDelta = cur.wordCount - prev.wordCount;
    const aiScoreDelta = cur.aiExtractabilityScore - prev.aiExtractabilityScore;

    if (
      wordCountDelta !== 0 ||
      aiScoreDelta !== 0 ||
      addedSchemas.length > 0 ||
      removedSchemas.length > 0
    ) {
      changedCompetitors.push({
        url: cur.url,
        wordCountDelta,
        aiScoreDelta,
        addedSchemas,
        removedSchemas,
      });
    }
  }

  return {
    previousScanId: previous.id,
    previousScanAtIso: previous.scannedAtIso,
    cosineDelta: Number(
      (latest.ownVsCompetitorCosine - previous.ownVsCompetitorCosine).toFixed(4)
    ),
    reachableDelta: latest.agenciesReachable - previous.agenciesReachable,
    addedGapTerms,
    resolvedGapTerms,
    changedCompetitors,
  };
}

function classifyRegion(
  rawRegion: string | undefined,
  keyword: string
): 'Surrey' | 'London & South East' | 'England' | 'UK' {
  if (rawRegion === 'Surrey') return 'Surrey';
  if (rawRegion === 'London & South East') return 'London & South East';
  if (rawRegion === 'England') return 'England';
  const lk = keyword.toLowerCase();
  if (/surrey|nutfield|redhill|reigate|guildford|woking|rh1/.test(lk)) return 'Surrey';
  if (/london|south east|kent|sussex|home counties/.test(lk)) {
    return 'London & South East';
  }
  if (/england/.test(lk)) return 'England';
  return 'UK';
}

export function buildKeywordIntelligenceSummary(input: {
  ukResearch: UkLocalKeywordResearchReport | null;
  latestReport: DailyAiAdvisorReport | null;
  proposals: AdvisorApprovalProposal[];
  telemetry: TelemetrySnapshot;
}): KeywordIntelligenceSummary {
  const viewsByRoute = new Map(
    input.telemetry.topRoutes.map((r) => [r.path, r.views])
  );

  const keywordBuckets = new Map<
    string,
    {
      keyword: string;
      region: 'Surrey' | 'London & South East' | 'England' | 'UK';
      intent: string;
      routes: Set<string>;
      source: KeywordMappingEntry['source'];
    }
  >();

  const register = (
    rawKw: string,
    route: string,
    regionHint: string | undefined,
    intent: string,
    source: KeywordMappingEntry['source']
  ) => {
    const clean = rawKw.trim();
    if (!clean || clean.length < 3) return;
    const key = clean.toLowerCase();
    const existing = keywordBuckets.get(key);
    if (existing) {
      if (route) existing.routes.add(route);
      return;
    }
    keywordBuckets.set(key, {
      keyword: clean,
      region: classifyRegion(regionHint, clean),
      intent,
      routes: new Set(route ? [route] : []),
      source,
    });
  };

  for (const q of input.ukResearch?.regionalSearchQueries || []) {
    register(q.query, q.targetRoute, q.region, q.intent, 'uk-research');
  }
  for (const k of input.latestReport?.multiKeywordPlaybook || []) {
    register(
      k.keywordCluster,
      k.targetRoute,
      undefined,
      k.searchIntent,
      'daily-report'
    );
  }
  for (const p of input.proposals) {
    if (p.status === 'rejected' || p.status === 'dismissed') continue;
    const targetRoute =
      p.seoDraft?.routePath ||
      (p.blogDraft?.slug ? `/blog/${p.blogDraft.slug}/` : '') ||
      p.improvementDraft?.targetPath ||
      '';
    for (const kw of p.targetKeywords) {
      register(kw, targetRoute, undefined, p.category || 'SEO', 'proposal');
    }
  }

  const mappings: KeywordMappingEntry[] = [];
  const cannibalisationWarnings: KeywordCannibalisationWarning[] = [];
  const regionalSets: Record<'Surrey' | 'London & South East' | 'England' | 'UK', Set<string>> = {
    Surrey: new Set(),
    'London & South East': new Set(),
    England: new Set(),
    UK: new Set(),
  };

  for (const entry of keywordBuckets.values()) {
    const mappedRoutes = Array.from(entry.routes).sort();
    const cannibalised = mappedRoutes.length >= 2;
    regionalSets[entry.region].add(entry.keyword);
    const totalViews = mappedRoutes.reduce(
      (sum, r) => sum + (viewsByRoute.get(r) || 0),
      0
    );

    mappings.push({
      keyword: entry.keyword,
      region: entry.region,
      intent: entry.intent,
      mappedRoutes,
      source: entry.source,
      cannibalised,
      ...(totalViews > 0 ? { verifiedFirstPartyViews: totalViews } : {}),
    });

    if (cannibalised) {
      const commercialOverlap =
        mappedRoutes.filter((r) => !r.startsWith('/blog/')).length >= 2;
      cannibalisationWarnings.push({
        keyword: entry.keyword,
        routes: mappedRoutes,
        severity: commercialOverlap ? 'high' : 'medium',
        recommendation: commercialOverlap
          ? `Assign "${entry.keyword}" to one primary commercial route and differentiate the secondary route's title/H1 to avoid splitting relevance.`
          : `Link supporting blog post(s) clearly back to the primary commercial landing page for "${entry.keyword}" using consistent anchor text.`,
      });
    }
  }

  return {
    regionalGroups: (
      ['Surrey', 'London & South East', 'England', 'UK'] as const
    ).map((region) => ({
      region,
      keywords: Array.from(regionalSets[region]).slice(0, 16),
    })),
    mappings: mappings.slice(0, 40),
    cannibalisationWarnings: cannibalisationWarnings.slice(0, 15),
    dataBoundaryNotice:
      'Keyword groups and intents reflect research insights from competitor scans, UK seasonal analysis, and site HTML audits. Search volumes, ranking positions, and organic traffic estimates are intentionally omitted until verified first-party Search Console data is connected.',
  };
}

export async function runWithBoundedRetry<T>(
  task: (attempt: number) => Promise<T>,
  maxRetries: number,
  onRetry?: (attempt: number, err: unknown) => void
): Promise<{ result: T; retriesUsed: number }> {
  let retriesUsed = 0;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      const result = await task(attempt);
      return { result, retriesUsed };
    } catch (err) {
      if (attempt >= maxRetries) {
        throw err;
      }
      retriesUsed += 1;
      onRetry?.(attempt + 1, err);
      const delayMs = 600 * (attempt + 1);
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  throw new Error('Retry loop exited unexpectedly.');
}

export function isJobDue(
  job: AdvisorAutomationJobState,
  intervalHours: number,
  nowMs = Date.now()
): boolean {
  if (!job.enabled) return false;
  if (job.status === 'running') return false;
  if (!job.lastSuccessAtIso) return true;
  const elapsed = nowMs - new Date(job.lastSuccessAtIso).getTime();
  return elapsed >= intervalHours * 60 * 60 * 1000;
}

export function updateJobState(
  jobs: AdvisorAutomationJobState[],
  jobId: AdvisorAutomationJobId,
  patch: Partial<AdvisorAutomationJobState>
): AdvisorAutomationJobState[] {
  return jobs.map((j) => (j.id === jobId ? { ...j, ...patch } : j));
}
