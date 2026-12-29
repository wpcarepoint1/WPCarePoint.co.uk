import type { BlogArticleDoc, FaqItemDoc, PageSeoDoc } from '../../src/lib/adminTypes.ts';
import type {
  AdvisorApprovalProposal,
  AdvisorExecutionMonitoringMetrics,
  AdvisorExecutionRecord,
  CompetitorScanDiffSummary,
  DailyAiAdvisorReport,
  ExecutionVerificationCheck,
  ExecutionVerificationResult,
  ExecutionVerificationStatus,
  KeywordIntelligenceSummary,
  LiveCompetitorScanReport,
  PageImprovementHistoryItem,
  SeoAuditIssueTrack,
  SeoFieldDiff,
  SeoPerformanceIntelligence,
  UkLocalKeywordResearchReport,
} from '../../src/types/aiAdvisor.ts';

function asString(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return JSON.stringify(value);
}

function summarizeInternalLinks(value: unknown): string {
  if (!Array.isArray(value) || value.length === 0) return '(none)';
  return value
    .map((item) => {
      if (!item || typeof item !== 'object') return '';
      const anchor = asString((item as { anchorText?: unknown }).anchorText);
      const target = asString((item as { targetPath?: unknown }).targetPath);
      return anchor && target ? `${anchor} -> ${target}` : '';
    })
    .filter(Boolean)
    .join('; ');
}

function extractBodyPreview(value: unknown): string {
  const s = asString(value).trim();
  if (!s) return '';
  return s.length > 220 ? `${s.slice(0, 220)}... (${s.length} chars)` : s;
}

export function buildSeoFieldDiffs(
  before: Record<string, unknown> | null | undefined,
  after: Record<string, unknown> | null | undefined,
  kind: 'seo' | 'blog' | 'improvement'
): SeoFieldDiff[] {
  const b = before || {};
  const a = after || {};

  if (kind === 'seo') {
    const fields: Array<{ key: string; label: string; format?: (v: unknown) => string }> = [
      { key: 'metaTitle', label: 'SEO Title' },
      { key: 'metaDescription', label: 'Meta Description' },
      { key: 'canonicalUrl', label: 'Canonical URL' },
      { key: 'schemaType', label: 'Structured Data Schema' },
      { key: 'ogTitle', label: 'OpenGraph Title' },
      { key: 'ogDescription', label: 'OpenGraph Description' },
      {
        key: 'internalLinks',
        label: 'Internal Links',
        format: summarizeInternalLinks,
      },
      { key: 'contentOptimizationNote', label: 'Content Optimisation Note' },
    ];
    return fields.map(({ key, label, format }) => {
      const prev = format ? format(b[key]) : asString(b[key]).trim() || '(built-in default)';
      const next = format ? format(a[key]) : asString(a[key]).trim() || '(built-in default)';
      return {
        field: key,
        label,
        previousValue: prev,
        updatedValue: next,
        changed: prev !== next,
      };
    });
  }

  if (kind === 'blog') {
    const fields: Array<{ key: string; label: string; format?: (v: unknown) => string }> = [
      { key: 'title', label: 'Article Title' },
      { key: 'metaTitle', label: 'SEO Title' },
      { key: 'description', label: 'Meta Description' },
      { key: 'status', label: 'Publication Status' },
      { key: 'category', label: 'Category' },
      { key: 'relatedServicePath', label: 'Related Service Link' },
      {
        key: 'bodyMarkdown',
        label: 'Article Content',
        format: extractBodyPreview,
      },
    ];
    return fields.map(({ key, label, format }) => {
      const prev = before
        ? format
          ? format(b[key])
          : asString(b[key]).trim() || '(none)'
        : '(not present)';
      const next = after
        ? format
          ? format(a[key])
          : asString(a[key]).trim() || '(none)'
        : '(removed)';
      return {
        field: key,
        label,
        previousValue: prev,
        updatedValue: next,
        changed: prev !== next,
      };
    });
  }

  return [
    {
      field: 'action',
      label: 'Action Recorded',
      previousValue: asString(b.action) || '(not executed)',
      updatedValue: asString(a.action) || '(none)',
      changed: asString(b.action) !== asString(a.action),
    },
    {
      field: 'notes',
      label: 'Implementation Notes',
      previousValue: asString(b.notes) || '(none)',
      updatedValue: asString(a.notes) || '(none)',
      changed: asString(b.notes) !== asString(a.notes),
    },
  ];
}

export function verifyStoredSeoChange(
  expected: {
    metaTitle: string;
    metaDescription: string;
    canonicalUrl?: string;
    schemaType: string;
    internalLinks?: Array<{ anchorText: string; targetPath: string }>;
  },
  actual: PageSeoDoc | null,
  expectedFaqsAdded?: Array<{ question: string }>,
  currentFaqs?: FaqItemDoc[]
): ExecutionVerificationResult {
  const verifiedAtIso = new Date().toISOString();
  const checks: ExecutionVerificationCheck[] = [];
  const notes: string[] = [];

  if (!actual) {
    return {
      status: 'failed',
      verifiedAtIso,
      checks: [
        {
          field: 'record',
          expected: 'Saved SEO override document',
          actual: 'Missing from workspace store',
          matched: false,
          source: 'workspace-store',
        },
      ],
      publicOutputChecked: false,
      notes: ['Stored SEO override was not found in the workspace store after execution.'],
    };
  }

  checks.push({
    field: 'SEO Title',
    expected: expected.metaTitle.trim(),
    actual: actual.metaTitle.trim(),
    matched: actual.metaTitle.trim() === expected.metaTitle.trim(),
    source: 'workspace-store',
  });
  checks.push({
    field: 'Meta Description',
    expected: expected.metaDescription.trim(),
    actual: actual.metaDescription.trim(),
    matched: actual.metaDescription.trim() === expected.metaDescription.trim(),
    source: 'workspace-store',
  });
  checks.push({
    field: 'Schema Type',
    expected: expected.schemaType.trim(),
    actual: actual.schemaType.trim(),
    matched: actual.schemaType.trim() === expected.schemaType.trim(),
    source: 'workspace-store',
  });

  if (expected.canonicalUrl) {
    checks.push({
      field: 'Canonical URL',
      expected: expected.canonicalUrl.trim(),
      actual: (actual.canonicalUrl || '').trim(),
      matched: (actual.canonicalUrl || '').trim() === expected.canonicalUrl.trim(),
      source: 'workspace-store',
    });
  }

  if (expected.internalLinks && expected.internalLinks.length > 0) {
    const actualTargets = new Set(
      (actual.internalLinks || []).map((l) => `${l.anchorText.trim()}|${l.targetPath.trim()}`)
    );
    const matchedLinks = expected.internalLinks.filter((l) =>
      actualTargets.has(`${l.anchorText.trim()}|${l.targetPath.trim()}`)
    ).length;
    checks.push({
      field: 'Internal Links',
      expected: `${expected.internalLinks.length} managed link(s)`,
      actual: `${matchedLinks}/${expected.internalLinks.length} verified`,
      matched: matchedLinks === expected.internalLinks.length,
      source: 'workspace-store',
    });
  }

  if (expectedFaqsAdded && expectedFaqsAdded.length > 0 && currentFaqs) {
    const existingSet = new Set(currentFaqs.map((f) => f.question.trim().toLowerCase()));
    const matchedCount = expectedFaqsAdded.filter((f) =>
      existingSet.has(f.question.trim().toLowerCase())
    ).length;
    checks.push({
      field: 'FAQ Entries',
      expected: `${expectedFaqsAdded.length} FAQ item(s)`,
      actual: `${matchedCount}/${expectedFaqsAdded.length} present`,
      matched: matchedCount === expectedFaqsAdded.length,
      source: 'workspace-store',
    });
  }

  const allMatched = checks.every((c) => c.matched);
  const anyMatched = checks.some((c) => c.matched);
  const status: ExecutionVerificationStatus = allMatched
    ? 'verified'
    : anyMatched
      ? 'partial'
      : 'failed';

  if (allMatched) {
    notes.push('All expected SEO fields match the persisted workspace store.');
  } else {
    notes.push('One or more persisted SEO fields did not match the expected proposal values.');
  }

  return {
    status,
    verifiedAtIso,
    checks,
    publicOutputChecked: false,
    notes,
  };
}

export function verifyStoredBlogChange(
  expected: {
    slug: string;
    title: string;
    status: 'published' | 'draft' | 'archived';
    metaTitle?: string;
    description?: string;
  } | null,
  actual: BlogArticleDoc | null
): ExecutionVerificationResult {
  const verifiedAtIso = new Date().toISOString();
  if (!expected) {
    const removedOk = actual === null;
    return {
      status: removedOk ? 'verified' : 'failed',
      verifiedAtIso,
      checks: [
        {
          field: 'Blog Record',
          expected: 'Removed (restored to absent)',
          actual: actual ? `Still present (${actual.slug})` : 'Absent as expected',
          matched: removedOk,
          source: 'workspace-store',
        },
      ],
      publicOutputChecked: false,
      notes: [
        removedOk
          ? 'Newly created blog article was cleanly removed during rollback.'
          : 'Blog article could not be removed from the workspace store.',
      ],
    };
  }

  if (!actual) {
    return {
      status: 'failed',
      verifiedAtIso,
      checks: [
        {
          field: 'Blog Record',
          expected: `Slug "${expected.slug}"`,
          actual: 'Missing from workspace store',
          matched: false,
          source: 'workspace-store',
        },
      ],
      publicOutputChecked: false,
      notes: ['Blog article was not found in workspace store after save.'],
    };
  }

  const checks: ExecutionVerificationCheck[] = [
    {
      field: 'Blog Slug',
      expected: expected.slug,
      actual: actual.slug,
      matched: actual.slug === expected.slug,
      source: 'workspace-store',
    },
    {
      field: 'Blog Title',
      expected: expected.title.trim(),
      actual: actual.title.trim(),
      matched: actual.title.trim() === expected.title.trim(),
      source: 'workspace-store',
    },
    {
      field: 'Publication Status',
      expected: expected.status,
      actual: actual.status,
      matched: actual.status === expected.status,
      source: 'workspace-store',
    },
  ];
  if (expected.metaTitle) {
    checks.push({
      field: 'SEO Title',
      expected: expected.metaTitle.trim(),
      actual: actual.metaTitle.trim(),
      matched: actual.metaTitle.trim() === expected.metaTitle.trim(),
      source: 'workspace-store',
    });
  }

  const allMatched = checks.every((c) => c.matched);
  const anyMatched = checks.some((c) => c.matched);
  return {
    status: allMatched ? 'verified' : anyMatched ? 'partial' : 'failed',
    verifiedAtIso,
    checks,
    publicOutputChecked: false,
    notes: [
      allMatched
        ? 'Stored blog record matches expected title, slug, and publication status.'
        : 'Stored blog record differs from expected values.',
    ],
  };
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

export async function verifyPublicHtmlOutput(
  routePath: string,
  expected: {
    metaTitle?: string;
    metaDescription?: string;
    canonicalUrl?: string;
  }
): Promise<{
  checked: boolean;
  statusLabel: string;
  checks: ExecutionVerificationCheck[];
  note: string;
}> {
  if (!routePath.startsWith('/') || routePath.startsWith('//') || routePath.includes('..')) {
    return {
      checked: false,
      statusLabel: 'skipped-invalid-route',
      checks: [],
      note: 'Public HTML check skipped because the target route is not a valid local path.',
    };
  }

  const port = Number(process.env.PORT || 3000) || 3000;
  const localUrl = `http://127.0.0.1:${port}${routePath}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5_000);

  try {
    const resp = await fetch(localUrl, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': 'WPCarePoint-Advisor-Verifier/1.0' },
    });
    if (!resp.ok) {
      return {
        checked: true,
        statusLabel: `http-${resp.status}`,
        checks: [],
        note: `Local HTML probe returned HTTP ${resp.status} for ${routePath}. Manual browser verification recommended.`,
      };
    }

    const html = await resp.text();
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const descMatch = html.match(
      /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["'][^>]*>/i
    );
    const canonicalMatch = html.match(
      /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']*)["'][^>]*>/i
    );

    const checks: ExecutionVerificationCheck[] = [];
    if (expected.metaTitle) {
      const actualTitle = titleMatch ? decodeHtmlEntities(titleMatch[1].trim()) : '';
      checks.push({
        field: 'Public <title>',
        expected: expected.metaTitle.trim(),
        actual: actualTitle || '(missing)',
        matched: actualTitle === expected.metaTitle.trim(),
        source: 'public-html',
      });
    }
    if (expected.metaDescription) {
      const actualDesc = descMatch ? decodeHtmlEntities(descMatch[1].trim()) : '';
      checks.push({
        field: 'Public meta description',
        expected: expected.metaDescription.trim(),
        actual: actualDesc || '(missing)',
        matched: actualDesc === expected.metaDescription.trim(),
        source: 'public-html',
      });
    }
    if (expected.canonicalUrl) {
      const actualCan = canonicalMatch ? canonicalMatch[1].trim() : '';
      checks.push({
        field: 'Public canonical link',
        expected: expected.canonicalUrl.trim(),
        actual: actualCan || '(missing)',
        matched: actualCan === expected.canonicalUrl.trim(),
        source: 'public-html',
      });
    }

    const allMatched = checks.length > 0 && checks.every((c) => c.matched);
    return {
      checked: true,
      statusLabel: allMatched ? 'matched-raw-html' : 'spa-hydrated-override',
      checks,
      note: allMatched
        ? 'Raw server HTML matches the expected SEO metadata.'
        : 'Raw HTML reflects static/prerendered defaults; CMS overrides are hydrated client-side via /api/cms/public. Verify in browser dev tools if server-side injection is required.',
    };
  } catch (err) {
    return {
      checked: false,
      statusLabel: 'probe-unreachable',
      checks: [],
      note: `Could not reach local HTML endpoint (${err instanceof Error ? err.message : String(err)}). Manual verification required.`,
    };
  } finally {
    clearTimeout(timer);
  }
}

export function annotateRollbackEligibility(
  records: AdvisorExecutionRecord[],
  currentSeoPages: PageSeoDoc[],
  currentBlogPosts: BlogArticleDoc[]
): AdvisorExecutionRecord[] {
  const seoByRoute = new Map(currentSeoPages.map((s) => [s.routePath, s]));
  const blogBySlug = new Map(
    currentBlogPosts.map((b) => [b.slug, b])
  );

  return records.map((rec) => {
    const isRollbackRecord =
      rec.operation === 'seo-rollback' || rec.operation === 'blog-rollback';
    if (isRollbackRecord) {
      return {
        ...rec,
        eligibleForRollback: false,
        rollbackBlockedReason: 'Rollback records cannot be rolled back again.',
      };
    }
    if (rec.status !== 'completed') {
      return {
        ...rec,
        eligibleForRollback: false,
        rollbackBlockedReason: 'Only completed executions can be rolled back.',
      };
    }
    if (rec.rolledBackAtIso) {
      return {
        ...rec,
        eligibleForRollback: false,
        rollbackBlockedReason: `Already rolled back on ${rec.rolledBackAtIso.slice(0, 10)}.`,
      };
    }
    if (rec.operation === 'improvement-record') {
      return {
        ...rec,
        eligibleForRollback: false,
        rollbackBlockedReason: 'Advisory improvement records do not modify stored site data.',
      };
    }

    // Check whether another completed execution touched the same target more recently
    const recTime = Date.parse(rec.completedAtIso) || 0;
    const newerExec = records.find(
      (other) =>
        other.id !== rec.id &&
        other.status === 'completed' &&
        !other.rolledBackAtIso &&
        other.operation !== 'seo-rollback' &&
        other.operation !== 'blog-rollback' &&
        other.target === rec.target &&
        (Date.parse(other.completedAtIso) || 0) > recTime
    );
    if (newerExec) {
      return {
        ...rec,
        eligibleForRollback: false,
        rollbackBlockedReason: `Blocked: a newer execution (${newerExec.id}) modified ${rec.target}. Roll back the newer change first.`,
      };
    }

    if (rec.proposalKind === 'seo') {
      const current = seoByRoute.get(rec.target);
      if (
        rec.appliedTimestamp &&
        current &&
        current.updatedAt !== rec.appliedTimestamp
      ) {
        return {
          ...rec,
          eligibleForRollback: false,
          rollbackBlockedReason:
            'Blocked: unrelated newer manual SEO edits were detected on this route after this execution.',
        };
      }
      if (!current && rec.afterState) {
        return {
          ...rec,
          eligibleForRollback: false,
          rollbackBlockedReason:
            'Blocked: the SEO override record no longer exists (likely deleted manually).',
        };
      }
      return {
        ...rec,
        eligibleForRollback: true,
        rollbackBlockedReason: undefined,
      };
    }

    if (rec.proposalKind === 'blog') {
      const slug = rec.target.replace(/^\/blog\//, '').replace(/\/$/, '');
      const current = blogBySlug.get(slug);
      if (
        rec.appliedTimestamp &&
        current &&
        current.updatedAt !== rec.appliedTimestamp
      ) {
        return {
          ...rec,
          eligibleForRollback: false,
          rollbackBlockedReason:
            'Blocked: unrelated newer edits were detected on this blog post after execution.',
        };
      }
      if (!current && rec.afterState) {
        return {
          ...rec,
          eligibleForRollback: false,
          rollbackBlockedReason:
            'Blocked: the blog record was already removed manually.',
        };
      }
      return {
        ...rec,
        eligibleForRollback: true,
        rollbackBlockedReason: undefined,
      };
    }

    return {
      ...rec,
      eligibleForRollback: false,
      rollbackBlockedReason: 'This execution type does not support automated rollback.',
    };
  });
}

export function buildSeoPerformanceIntelligence(input: {
  reports: DailyAiAdvisorReport[];
  executions: AdvisorExecutionRecord[];
  proposals: AdvisorApprovalProposal[];
  seoPages: PageSeoDoc[];
  keywordIntelligence: KeywordIntelligenceSummary;
  competitorScanDiff: CompetitorScanDiffSummary | null;
  liveCompetitorScan: LiveCompetitorScanReport | null;
}): SeoPerformanceIntelligence {
  const latest = input.reports[0] || null;
  const previous = input.reports[1] || null;

  const delta = (a?: number, b?: number): number | null =>
    typeof a === 'number' && typeof b === 'number' ? Number((a - b).toFixed(1)) : null;

  const latestIssues = new Map<string, { routePath: string; issue: string }>();
  for (const page of latest?.quantitative.pages || []) {
    for (const issue of page.issues || []) {
      latestIssues.set(`${page.routePath}::${issue}`, { routePath: page.routePath, issue });
    }
  }
  const prevIssues = new Map<string, { routePath: string; issue: string }>();
  for (const page of previous?.quantitative.pages || []) {
    for (const issue of page.issues || []) {
      prevIssues.set(`${page.routePath}::${issue}`, { routePath: page.routePath, issue });
    }
  }

  const issueTracks: SeoAuditIssueTrack[] = [];
  for (const [key, item] of latestIssues.entries()) {
    issueTracks.push({
      routePath: item.routePath,
      issue: item.issue,
      status: previous && prevIssues.has(key) ? 'persistent' : 'new',
    });
  }
  if (previous) {
    for (const [key, item] of prevIssues.entries()) {
      if (!latestIssues.has(key)) {
        issueTracks.push({
          routePath: item.routePath,
          issue: item.issue,
          status: 'resolved',
        });
      }
    }
  }

  const pageImprovementHistory: PageImprovementHistoryItem[] = input.executions
    .slice(0, 40)
    .map((exec) => ({
      routePath: exec.target,
      executionId: exec.id,
      proposalId: exec.proposalId,
      operation: exec.operation,
      timestampIso: exec.completedAtIso,
      actor: exec.actor,
      verificationStatus: exec.verification?.status || 'unverified',
      rolledBack: Boolean(exec.rolledBackAtIso),
      summary: exec.summary,
    }));

  const completedBlogPublishes = input.executions.filter(
    (e) => e.operation === 'blog-publish' && e.status === 'completed' && !e.rolledBackAtIso
  ).length;
  const completedBlogDrafts = input.executions.filter(
    (e) => e.operation === 'blog-draft-save' && e.status === 'completed' && !e.rolledBackAtIso
  ).length;
  const completedSeoUpdates = input.executions.filter(
    (e) =>
      e.proposalKind === 'seo' &&
      e.operation !== 'seo-rollback' &&
      e.status === 'completed' &&
      !e.rolledBackAtIso
  ).length;

  const pagesWithLinkOverrides = input.seoPages.filter(
    (s) => Array.isArray(s.internalLinks) && s.internalLinks.length > 0
  ).length;
  const totalManagedInternalLinks = input.seoPages.reduce(
    (acc, s) => acc + (Array.isArray(s.internalLinks) ? s.internalLinks.length : 0),
    0
  );
  const auditedPages = latest?.quantitative.pages || [];
  const averageInternalLinksPerAuditedPage =
    auditedPages.length > 0
      ? Number(
          (
            auditedPages.reduce((acc, p) => acc + (p.internalLinks || 0), 0) /
            auditedPages.length
          ).toFixed(1)
        )
      : null;

  const surreyGroup = input.keywordIntelligence.regionalGroups.find(
    (g) => g.region === 'Surrey'
  );

  return {
    auditComparison: {
      latestReportId: latest?.id || null,
      previousReportId: previous?.id || null,
      latestDateKey: latest?.ukDateKey || null,
      previousDateKey: previous?.ukDateKey || null,
      overallScore: latest?.quantitative.scores.overall ?? null,
      overallDelta: delta(
        latest?.quantitative.scores.overall,
        previous?.quantitative.scores.overall
      ),
      googleSeoScore: latest?.quantitative.scores.googleSeo ?? null,
      googleSeoDelta: delta(
        latest?.quantitative.scores.googleSeo,
        previous?.quantitative.scores.googleSeo
      ),
      aiLlmRankScore: latest?.quantitative.scores.aiLlmRank ?? null,
      aiLlmRankDelta: delta(
        latest?.quantitative.scores.aiLlmRank,
        previous?.quantitative.scores.aiLlmRank
      ),
      uxScore: latest?.quantitative.scores.uxAndWebVitals ?? null,
      uxDelta: delta(
        latest?.quantitative.scores.uxAndWebVitals,
        previous?.quantitative.scores.uxAndWebVitals
      ),
      ukLocalScore: latest?.quantitative.scores.ukLocalReadiness ?? null,
      ukLocalDelta: delta(
        latest?.quantitative.scores.ukLocalReadiness,
        previous?.quantitative.scores.ukLocalReadiness
      ),
      series: input.reports
        .slice(0, 10)
        .reverse()
        .map((r) => ({
          ukDateKey: r.ukDateKey,
          overall: r.quantitative.scores.overall,
          googleSeo: r.quantitative.scores.googleSeo,
          aiLlmRank: r.quantitative.scores.aiLlmRank,
          uxAndWebVitals: r.quantitative.scores.uxAndWebVitals,
        })),
    },
    technicalIssues: {
      openCount: latestIssues.size,
      newCount: issueTracks.filter((i) => i.status === 'new').length,
      persistentCount: issueTracks.filter((i) => i.status === 'persistent').length,
      resolvedCount: issueTracks.filter((i) => i.status === 'resolved').length,
      items: issueTracks.slice(0, 50),
    },
    pageImprovementHistory,
    contentProgress: {
      completedBlogPublishes,
      completedBlogDrafts,
      completedSeoUpdates,
      pendingProposals: input.proposals.filter(
        (p) => p.status === 'pending' || p.status === 'new'
      ).length,
      rejectedProposals: input.proposals.filter(
        (p) => p.status === 'rejected' || p.status === 'dismissed'
      ).length,
    },
    internalLinkingProgress: {
      pagesWithLinkOverrides,
      totalManagedInternalLinks,
      averageInternalLinksPerAuditedPage,
    },
    keywordProgress: {
      totalMappedKeywords: input.keywordIntelligence.mappings.length,
      surreyKeywordCount: surreyGroup?.keywords.length || 0,
      cannibalisationWarningCount:
        input.keywordIntelligence.cannibalisationWarnings.length,
      currentCompetitorGapCount:
        input.liveCompetitorScan?.competitorTermGaps.length || 0,
      resolvedGapsSinceLastScan:
        input.competitorScanDiff?.resolvedGapTerms.length || 0,
    },
    dataIntegrityNotice:
      'Completed SEO implementations and local audit scores reflect verified workspace state only. Real Google rankings, impressions, clicks, and CTR require live Google Search Console data and are never estimated or fabricated.',
  };
}

export function buildExecutionMonitoringMetrics(input: {
  executions: AdvisorExecutionRecord[];
  proposals: AdvisorApprovalProposal[];
  latestReport: DailyAiAdvisorReport | null;
  liveCompetitorScan: LiveCompetitorScanReport | null;
  ukLocalResearch: UkLocalKeywordResearchReport | null;
}): AdvisorExecutionMonitoringMetrics {
  const nonRollbackExecutions = input.executions.filter(
    (e) => e.operation !== 'seo-rollback' && e.operation !== 'blog-rollback'
  );
  return {
    totalAttempts: nonRollbackExecutions.length,
    successfulExecutions: nonRollbackExecutions.filter(
      (e) => e.status === 'completed'
    ).length,
    partialVerifications: nonRollbackExecutions.filter(
      (e) => e.verification?.status === 'partial'
    ).length,
    failedExecutions: nonRollbackExecutions.filter((e) => e.status === 'failed').length,
    manualVerificationRequired: nonRollbackExecutions.filter(
      (e) => e.verification?.status === 'manual_required'
    ).length,
    pendingApprovals: input.proposals.filter((p) => p.status === 'pending').length,
    newProposals: input.proposals.filter((p) => p.status === 'new').length,
    approvedAwaitingExecution: input.proposals.filter((p) => p.status === 'approved')
      .length,
    totalRollbacks: input.executions.filter(
      (e) =>
        (e.operation === 'seo-rollback' || e.operation === 'blog-rollback') &&
        e.status === 'completed'
    ).length,
    latestAuditAtIso: input.latestReport?.generatedAtIso || null,
    latestCompetitorScanAtIso: input.liveCompetitorScan?.scannedAtIso || null,
    latestKeywordResearchAtIso: input.ukLocalResearch?.generatedAtIso || null,
    latestPerformanceReportAtIso: input.latestReport?.generatedAtIso || null,
  };
}

export function enrichProposalQuality(
  proposal: AdvisorApprovalProposal,
  allProposals: AdvisorApprovalProposal[],
  latestReport: DailyAiAdvisorReport | null
): AdvisorApprovalProposal {
  const verifiedFacts: string[] = [];
  const aiSuggestions: string[] = [];

  const targetRoute =
    proposal.seoDraft?.routePath ||
    proposal.improvementDraft?.targetPath ||
    proposal.blogDraft?.relatedServicePath;

  const auditedPage = targetRoute
    ? latestReport?.quantitative.pages.find((p) => p.routePath === targetRoute)
    : undefined;

  if (auditedPage) {
    verifiedFacts.push(
      `Audited ${auditedPage.routePath}: SEO ${auditedPage.seoScore}/100, AI extractability ${auditedPage.aiExtractabilityScore}/100, ${auditedPage.wordCount} words, ${auditedPage.internalLinks} internal links.`
    );
    if (auditedPage.issues.length > 0) {
      verifiedFacts.push(
        `Detected issues on ${auditedPage.routePath}: ${auditedPage.issues.slice(0, 3).join('; ')}.`
      );
    }
  }
  if (proposal.competitorReference) {
    verifiedFacts.push(`Competitor scan reference: ${proposal.competitorReference}`);
  }
  if (proposal.supportingEvidence?.length) {
    verifiedFacts.push(...proposal.supportingEvidence.slice(0, 2));
  }
  if (verifiedFacts.length === 0) {
    verifiedFacts.push(
      `Generated from current WPCarePoint workspace audit and proposal queue (${proposal.category || 'SEO'}).`
    );
  }

  if (proposal.kind === 'seo' && proposal.seoDraft) {
    aiSuggestions.push(
      `Proposed SEO title: "${proposal.seoDraft.metaTitle}" (${proposal.seoDraft.metaTitle.length} chars).`
    );
    aiSuggestions.push(
      `Proposed meta description (${proposal.seoDraft.metaDescription.length} chars) and ${proposal.seoDraft.structuredDataType || 'WebPage'} schema.`
    );
  } else if (proposal.kind === 'blog' && proposal.blogDraft) {
    aiSuggestions.push(
      `Drafted article "${proposal.blogDraft.title}" targeting /blog/${proposal.blogDraft.slug}/.`
    );
    aiSuggestions.push(
      `Links internally to ${proposal.blogDraft.relatedServicePath} with summary answer optimised for LLM citations.`
    );
  } else if (proposal.kind === 'improvement' && proposal.improvementDraft) {
    aiSuggestions.push(proposal.improvementDraft.action);
  }

  const relatedHistory = allProposals.filter(
    (other) =>
      other.id !== proposal.id &&
      (other.status === 'completed' || other.status === 'rejected') &&
      ((targetRoute &&
        (other.seoDraft?.routePath === targetRoute ||
          other.improvementDraft?.targetPath === targetRoute)) ||
        (proposal.dedupeKey && other.dedupeKey === proposal.dedupeKey))
  );
  const previouslyCompletedContext =
    relatedHistory.length > 0
      ? `Prior history on this target: ${relatedHistory
          .slice(0, 2)
          .map(
            (h) =>
              `${h.status} (${(h.executedAtIso || h.rejectedAtIso || h.updatedAtIso).slice(0, 10)})`
          )
          .join(', ')}. Review before approving to avoid duplicate or reversed edits.`
      : undefined;

  const expectedBenefits =
    proposal.kind === 'seo'
      ? `Clearer search-result snippets and structured entity coverage for ${proposal.seoDraft?.routePath || 'the target route'}. Actual click/ranking impact depends on indexing and Search Console data.`
      : proposal.kind === 'blog'
        ? `Expands topical authority and internal linking into ${proposal.blogDraft?.relatedServicePath || '/services/'}. Does not guarantee specific rankings.`
        : `Targeted ${proposal.improvementDraft?.area || 'site'} refinement aligned with audited technical priorities.`;

  const limitations =
    'AI-generated proposal only. Does not include verified Google ranking, search volume, or conversion guarantees. Public HTML overrides may hydrate client-side depending on hosting mode.';

  return {
    ...proposal,
    verifiedFacts,
    aiSuggestions,
    expectedBenefits,
    limitations,
    ...(previouslyCompletedContext ? { previouslyCompletedContext } : {}),
  };
}
