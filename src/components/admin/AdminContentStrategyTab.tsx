import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Edit3,
  FilePlus2,
  Layers,
  Link2,
  Loader2,
  RefreshCw,
  Save,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ContentBrief,
  ContentBriefInput,
  ContentBriefPatch,
  ContentGapOpportunity,
  ContentImprovementSuggestion,
  ContentIntentType,
  ContentStrategySnapshot,
  PageContentIntelligenceItem,
  QualityCheckDimension,
} from '../../types/aiAdvisor';

type StrategyViewId =
  | 'improvements'
  | 'gaps'
  | 'keywords'
  | 'links'
  | 'briefs'
  | 'outcomes';

interface AdminContentStrategyTabProps {
  strategy: ContentStrategySnapshot;
  refreshing?: boolean;
  busyBriefId?: string | null;
  busyRoute?: string | null;
  onRefreshStrategy: () => Promise<void>;
  onQueueImprovement: (input: {
    routePath: string;
    recommendedTitle?: string;
    recommendedMetaDescription?: string;
    h1Recommendation?: string;
    contentOptimizationNote?: string;
    internalLinksToAdd?: Array<{ targetRoute: string; anchorText: string }>;
    faqSuggestions?: string[];
  }) => Promise<void>;
  onCreateBrief: (input: ContentBriefInput) => Promise<void>;
  onUpdateBrief: (briefId: string, patch: ContentBriefPatch) => Promise<void>;
  onQueueBrief: (briefId: string) => Promise<void>;
  onDeleteBrief: (briefId: string) => Promise<void>;
  onOpenQueueTab?: () => void;
}

const INTENT_OPTIONS: ContentIntentType[] = [
  'Informational',
  'Commercial',
  'Local Commercial',
  'Transactional',
  'Navigational',
];

function toneForStatus(status: QualityCheckDimension['status']): string {
  if (status === 'strong') return 'text-[#0d653b] bg-[#ecfdf3] border-[#bbf7d0]';
  if (status === 'needs_work') return 'text-[#8a5300] bg-[#fff8eb] border-[#fde68a]';
  return 'text-[#b91c1c] bg-[#fef2f2] border-[#fecaca]';
}

function scoreColor(score: number): string {
  if (score >= 75) return 'text-[#0d653b]';
  if (score >= 55) return 'text-[#8a5300]';
  return 'text-[#b91c1c]';
}

function priorityStyle(priority: 'critical' | 'high' | 'medium'): string {
  if (priority === 'critical') return 'bg-[#fef2f2] text-[#b91c1c] border-[#fecaca]';
  if (priority === 'high') return 'bg-[#fff8eb] text-[#8a5300] border-[#fde68a]';
  return 'bg-[#f0f9ff] text-[#00749c] border-[#bae6fd]';
}

function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return 'Not run yet';
  try {
    return new Date(iso).toLocaleString('en-GB', {
      dateStyle: 'short',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

export function AdminContentStrategyTab({
  strategy,
  refreshing = false,
  busyBriefId = null,
  busyRoute = null,
  onRefreshStrategy,
  onQueueImprovement,
  onCreateBrief,
  onUpdateBrief,
  onQueueBrief,
  onDeleteBrief,
  onOpenQueueTab,
}: AdminContentStrategyTabProps) {
  const [view, setView] = useState<StrategyViewId>('improvements');
  const [routeSearch, setRouteSearch] = useState('');
  const [selectedRoute, setSelectedRoute] = useState<string | null>(null);
  const [editingImprovement, setEditingImprovement] = useState<{
    routePath: string;
    recommendedTitle: string;
    recommendedMetaDescription: string;
    contentOptimizationNote: string;
  } | null>(null);

  const [kwSearch, setKwSearch] = useState('');
  const [kwStatusFilter, setKwStatusFilter] = useState<
    'all' | 'mapped' | 'weak' | 'missing_page' | 'cannibalised'
  >('all');

  // Content Brief form state
  const [newBriefType, setNewBriefType] = useState<'blog' | 'service'>('blog');
  const [newBriefKeyword, setNewBriefKeyword] = useState('');
  const [newBriefTitle, setNewBriefTitle] = useState('');
  const [newBriefIntent, setNewBriefIntent] = useState<ContentIntentType>('Informational');
  const [newBriefRegion, setNewBriefRegion] = useState<
    'Surrey' | 'London & South East' | 'England' | 'UK'
  >('Surrey');
  const [newBriefSecondary, setNewBriefSecondary] = useState('');
  const [newBriefNotes, setNewBriefNotes] = useState('');
  const [creatingBrief, setCreatingBrief] = useState(false);

  const [editingBriefId, setEditingBriefId] = useState<string | null>(null);
  const [briefEditDraft, setBriefEditDraft] = useState<{
    title: string;
    primaryKeyword: string;
    targetIntent: ContentIntentType;
    recommendedMetaTitle: string;
    recommendedMetaDescription: string;
    secondaryTopicsText: string;
    headingsText: string;
    questionsText: string;
    notes: string;
  } | null>(null);
  const [confirmDeleteBriefId, setConfirmDeleteBriefId] = useState<string | null>(null);

  const filteredPages = useMemo(() => {
    const q = routeSearch.trim().toLowerCase();
    if (!q) return strategy.pages;
    return strategy.pages.filter(
      (p) =>
        p.routePath.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.primaryKeyword.toLowerCase().includes(q)
    );
  }, [strategy.pages, routeSearch]);

  const improvementByRoute = useMemo(() => {
    const m = new Map<string, ContentImprovementSuggestion>();
    for (const imp of strategy.improvements) {
      m.set(imp.routePath, imp);
    }
    return m;
  }, [strategy.improvements]);

  const selectedPage: PageContentIntelligenceItem | null = useMemo(() => {
    if (!selectedRoute) return null;
    return strategy.pages.find((p) => p.routePath === selectedRoute) || null;
  }, [selectedRoute, strategy.pages]);

  const filteredKeywords = useMemo(() => {
    const q = kwSearch.trim().toLowerCase();
    return strategy.keywordMap.filter((k) => {
      if (kwStatusFilter !== 'all' && k.coverageStatus !== kwStatusFilter) return false;
      if (!q) return true;
      return (
        k.primaryKeyword.toLowerCase().includes(q) ||
        k.targetRoute.toLowerCase().includes(q) ||
        k.region.toLowerCase().includes(q)
      );
    });
  }, [strategy.keywordMap, kwSearch, kwStatusFilter]);

  const handleCreateBriefSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (newBriefKeyword.trim().length < 3 || creatingBrief) return;
    setCreatingBrief(true);
    try {
      await onCreateBrief({
        targetType: newBriefType,
        primaryKeyword: newBriefKeyword.trim(),
        ...(newBriefTitle.trim() ? { title: newBriefTitle.trim() } : {}),
        targetIntent: newBriefIntent,
        region: newBriefRegion,
        secondaryTopics: newBriefSecondary
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        ...(newBriefNotes.trim() ? { notes: newBriefNotes.trim() } : {}),
      });
      setNewBriefKeyword('');
      setNewBriefTitle('');
      setNewBriefSecondary('');
      setNewBriefNotes('');
    } finally {
      setCreatingBrief(false);
    }
  };

  const handleDraftBriefFromGap = async (gap: ContentGapOpportunity) => {
    setCreatingBrief(true);
    try {
      await onCreateBrief({
        targetType: gap.targetType === 'service' ? 'service' : 'blog',
        primaryKeyword: gap.topic,
        region: gap.region,
        targetIntent: gap.targetType === 'service' ? 'Commercial' : 'Informational',
        notes: gap.aiInterpretation,
        sourceGapId: gap.id,
      });
      setView('briefs');
    } finally {
      setCreatingBrief(false);
    }
  };

  const startEditBrief = (b: ContentBrief) => {
    setEditingBriefId(b.id);
    setBriefEditDraft({
      title: b.title,
      primaryKeyword: b.primaryKeyword,
      targetIntent: b.targetIntent,
      recommendedMetaTitle: b.recommendedMetaTitle,
      recommendedMetaDescription: b.recommendedMetaDescription,
      secondaryTopicsText: b.secondaryTopics.join('\n'),
      headingsText: b.suggestedHeadings.join('\n'),
      questionsText: b.questionsToAnswer.join('\n'),
      notes: b.notes,
    });
  };

  const saveEditBrief = async (briefId: string) => {
    if (!briefEditDraft) return;
    await onUpdateBrief(briefId, {
      title: briefEditDraft.title,
      primaryKeyword: briefEditDraft.primaryKeyword,
      targetIntent: briefEditDraft.targetIntent,
      recommendedMetaTitle: briefEditDraft.recommendedMetaTitle,
      recommendedMetaDescription: briefEditDraft.recommendedMetaDescription,
      secondaryTopics: briefEditDraft.secondaryTopicsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      suggestedHeadings: briefEditDraft.headingsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      questionsToAnswer: briefEditDraft.questionsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      notes: briefEditDraft.notes,
    });
    setEditingBriefId(null);
    setBriefEditDraft(null);
  };

  return (
    <div className="space-y-5">
      {/* Header & Research Freshness Strip */}
      <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 max-w-3xl">
            <h2 className="text-lg font-bold text-[#003b4f] flex items-center gap-2">
              <Layers className="h-5 w-5 text-[#00749c]" aria-hidden="true" />
              Content Strategy &amp; SEO Intelligence
            </h2>
            <p className="text-xs text-[#57626c] leading-relaxed">
              {strategy.dataIntegrityNotice}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void onRefreshStrategy()}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl bg-[#003b4f] px-4 py-2 text-xs font-semibold text-white hover:bg-[#002d3d] disabled:opacity-60 cursor-pointer"
          >
            {refreshing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Refresh Strategy Snapshot
          </button>
        </div>

        {/* Research Freshness & Reuse Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-2 border-t border-[#e9eff2]">
          {strategy.researchFreshness.map((item) => (
            <div
              key={item.key}
              className="rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-3 py-2.5 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#003b4f] truncate">
                  {item.label}
                </span>
                <span
                  className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                    item.isStale
                      ? 'bg-[#fff8eb] text-[#8a5300] border-[#fde68a]'
                      : 'bg-[#ecfdf3] text-[#0d653b] border-[#bbf7d0]'
                  }`}
                >
                  {item.lastRunAtIso ? (item.isStale ? 'Stale' : 'Fresh') : 'Empty'}
                </span>
              </div>
              <p className="text-[11px] font-mono text-[#57626c]">
                {formatShortDate(item.lastRunAtIso)}
                {item.ageHours !== null ? ` (${item.ageHours}h)` : ''}
              </p>
              <p className="text-[10px] text-[#57626c] line-clamp-2">
                {item.source} · {item.historyCount} saved
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Strategic KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
        {[
          { label: 'Canonical Routes', value: strategy.pagesAnalyzed, tone: 'text-[#003b4f]' },
          { label: 'Need Improvement', value: strategy.counts.pagesNeedingImprovement, tone: 'text-[#8a5300]' },
          { label: 'Opportunities', value: strategy.counts.contentOpportunities, tone: 'text-[#00749c]' },
          { label: 'Overlap Alerts', value: strategy.counts.overlapAlerts, tone: strategy.counts.overlapAlerts > 0 ? 'text-[#b91c1c]' : 'text-[#0d653b]' },
          { label: 'Cannibalisation', value: strategy.counts.cannibalisationAlerts, tone: strategy.counts.cannibalisationAlerts > 0 ? 'text-[#8a5300]' : 'text-[#0d653b]' },
          { label: 'Link Ideas', value: strategy.counts.internalLinkOpportunities, tone: 'text-[#00749c]' },
          { label: 'Pending Briefs', value: strategy.counts.pendingBriefs, tone: 'text-[#003b4f]' },
          { label: 'Completed Fixes', value: strategy.counts.completedOptimisations, tone: 'text-[#0d653b]' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-[#dde6eb] bg-white px-3 py-2.5"
          >
            <p className="text-[10px] font-medium text-[#57626c]">{kpi.label}</p>
            <p className={`text-xl font-bold font-mono tabular-nums mt-0.5 ${kpi.tone}`}>
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Sub-view Tabs */}
      <div className="overflow-x-auto pb-1">
        <div
          role="tablist"
          aria-label="Content strategy views"
          className="inline-flex items-center gap-1 rounded-xl border border-[#dde6eb] bg-white p-1 min-w-max"
        >
          {(
            [
              { id: 'improvements', label: 'Pages & Improvements', count: strategy.counts.pagesNeedingImprovement },
              { id: 'gaps', label: 'Content Gaps', count: strategy.counts.contentOpportunities },
              { id: 'keywords', label: 'Keyword Map', count: strategy.keywordMap.length },
              { id: 'links', label: 'Internal Links', count: strategy.counts.internalLinkOpportunities },
              { id: 'briefs', label: 'Content Briefs', count: strategy.briefs.filter((b) => b.status !== 'archived').length },
              { id: 'outcomes', label: 'Approved & Completed', count: strategy.counts.approvedContentRecommendations + strategy.counts.completedOptimisations },
            ] as Array<{ id: StrategyViewId; label: string; count: number }>
          ).map((t) => {
            const active = view === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setView(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#00749c] text-white'
                    : 'text-[#57626c] hover:text-[#003b4f] hover:bg-[#f7f9fa]'
                }`}
              >
                {t.label}
                <span
                  className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${
                    active ? 'bg-white/20 text-white' : 'bg-[#eef3f6] text-[#003b4f]'
                  }`}
                >
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* VIEW 1: Pages & Improvements + 8-Dimension Heuristic Breakdown */}
      {view === 'improvements' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#fde68a] bg-[#fff8eb] px-4 py-2.5 text-xs text-[#8a5300] flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Quality assessments below are <strong>internal heuristic checks</strong> based on metadata, structure, links, and readability — not actual Google ranking factors. Queuing an improvement never auto-modifies published content.
            </span>
          </div>

          {strategy.overlaps.length > 0 && (
            <div className="rounded-2xl border border-[#fecaca] bg-[#fef2f2] p-4 space-y-2">
              <h3 className="text-sm font-bold text-[#b91c1c]">
                Overlapping Content / Conflicting Targeting ({strategy.overlaps.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {strategy.overlaps.slice(0, 6).map((ov, idx) => (
                  <div key={idx} className="rounded-xl border border-[#fecaca] bg-white p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-[#003b4f]">
                        {ov.routes.join(' ↔ ')}
                      </span>
                      <span className="font-mono font-bold text-[#b91c1c]">
                        {ov.overlapScore}% overlap
                      </span>
                    </div>
                    <p className="text-[#57626c]">{ov.recommendation}</p>
                    <p className="text-[11px] text-[#57626c]">
                      Shared terms: {ov.sharedTerms.join(', ')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="h-4 w-4 text-[#57626c] absolute left-3 top-2.5" aria-hidden="true" />
              <input
                type="search"
                value={routeSearch}
                onChange={(e) => setRouteSearch(e.target.value)}
                placeholder="Filter canonical route, title, or keyword..."
                className="w-full rounded-xl border border-[#dde6eb] bg-white pl-9 pr-3 py-2 text-xs text-[#2e2e2e] focus:outline-none focus:border-[#00749c]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Page Matrix Table */}
            <div className="lg:col-span-7 rounded-2xl border border-[#dde6eb] bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#f7f9fa] border-b border-[#dde6eb] text-[#57626c]">
                    <tr>
                      <th className="px-3.5 py-2.5 font-semibold">Route &amp; Intent</th>
                      <th className="px-3 py-2.5 font-semibold">Words</th>
                      <th className="px-3 py-2.5 font-semibold">Links (Out/In)</th>
                      <th className="px-3 py-2.5 font-semibold">Heuristic</th>
                      <th className="px-3 py-2.5 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef3f6]">
                    {filteredPages.map((p) => {
                      const imp = improvementByRoute.get(p.routePath);
                      const isSel = selectedRoute === p.routePath;
                      return (
                        <tr
                          key={p.routePath}
                          onClick={() => setSelectedRoute(p.routePath)}
                          className={`cursor-pointer transition-colors ${
                            isSel ? 'bg-[#f0f9ff]' : 'hover:bg-[#f7f9fa]'
                          }`}
                        >
                          <td className="px-3.5 py-2.5">
                            <div className="font-mono font-semibold text-[#003b4f] break-all">
                              {p.routePath}
                            </div>
                            <div className="text-[11px] text-[#57626c] mt-0.5 flex flex-wrap gap-1.5 items-center">
                              <span>{p.intent}</span>
                              <span>·</span>
                              <span className="truncate max-w-[180px]">{p.primaryKeyword}</span>
                              {imp?.alreadyInQueue && (
                                <span className="text-[10px] font-semibold text-[#00749c] bg-[#e0f2fe] px-1.5 py-0.5 rounded">
                                  In Queue
                                </span>
                              )}
                              {imp?.alreadyCompleted && (
                                <span className="text-[10px] font-semibold text-[#0d653b] bg-[#ecfdf3] px-1.5 py-0.5 rounded">
                                  Optimised
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 font-mono tabular-nums text-[#2e2e2e]">
                            {p.wordCount}
                          </td>
                          <td className="px-3 py-2.5 font-mono tabular-nums text-[#2e2e2e]">
                            {p.internalLinkCount}/{p.inboundLinkCount}
                          </td>
                          <td className="px-3 py-2.5">
                            <span
                              className={`font-mono font-bold tabular-nums ${scoreColor(
                                p.qualityAssessment.overallHeuristicScore
                              )}`}
                            >
                              {p.qualityAssessment.overallHeuristicScore}/100
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedRoute(p.routePath);
                                setEditingImprovement({
                                  routePath: p.routePath,
                                  recommendedTitle: imp?.recommendedTitle || p.title,
                                  recommendedMetaDescription:
                                    imp?.recommendedMetaDescription || p.metaDescription,
                                  contentOptimizationNote:
                                    imp?.reasons.join(' ') || '',
                                });
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#dde6eb] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#003b4f] hover:border-[#00749c] cursor-pointer"
                            >
                              <Edit3 className="h-3 w-3" aria-hidden="true" />
                              Review
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Detail & Queue Panel */}
            <div className="lg:col-span-5 space-y-4">
              {selectedPage ? (
                <div className="rounded-2xl border border-[#dde6eb] bg-white p-4 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs font-bold text-[#003b4f]">
                        {selectedPage.routePath}
                      </p>
                      <p className="text-xs text-[#57626c] mt-0.5">
                        {selectedPage.pageType} · {selectedPage.intent}
                        {selectedPage.isBuiltInGuide ? ' · Built-in published guide' : ''}
                      </p>
                    </div>
                    <span
                      className={`font-mono text-lg font-bold ${scoreColor(
                        selectedPage.qualityAssessment.overallHeuristicScore
                      )}`}
                    >
                      {selectedPage.qualityAssessment.overallHeuristicScore}/100
                    </span>
                  </div>

                  {/* 8 Quality Heuristic Dimensions */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-[#003b4f]">
                      Internal Quality Heuristic Checks (not Google ranking factors)
                    </p>
                    <div className="grid grid-cols-1 gap-1.5">
                      {(
                        [
                          ['Search Intent', selectedPage.qualityAssessment.searchIntentAlignment],
                          ['Topical Completeness', selectedPage.qualityAssessment.topicalCompleteness],
                          ['Content Clarity', selectedPage.qualityAssessment.contentClarity],
                          ['Heading Structure', selectedPage.qualityAssessment.headingStructure],
                          ['Internal Linking', selectedPage.qualityAssessment.internalLinking],
                          ['Duplicate Safety', selectedPage.qualityAssessment.duplicateRisk],
                          ['Metadata Length', selectedPage.qualityAssessment.metadataCompleteness],
                          ['Readability', selectedPage.qualityAssessment.readability],
                        ] as Array<[string, QualityCheckDimension]>
                      ).map(([label, dim]) => (
                        <div
                          key={label}
                          className={`rounded-lg border px-2.5 py-1.5 text-[11px] ${toneForStatus(dim.status)}`}
                        >
                          <div className="flex items-center justify-between font-semibold">
                            <span>{label}</span>
                            <span className="font-mono tabular-nums">{dim.score}/100</span>
                          </div>
                          <p className="mt-0.5 opacity-90">{dim.reason}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Editable Queue SEO Improvement Form */}
                  {(() => {
                    const imp = improvementByRoute.get(selectedPage.routePath);
                    const isEditing = editingImprovement?.routePath === selectedPage.routePath;
                    const draft = isEditing
                      ? editingImprovement
                      : {
                          routePath: selectedPage.routePath,
                          recommendedTitle: imp?.recommendedTitle || selectedPage.title,
                          recommendedMetaDescription:
                            imp?.recommendedMetaDescription || selectedPage.metaDescription,
                          contentOptimizationNote: imp?.reasons.join(' ') || '',
                        };
                    return (
                      <div className="border-t border-[#e9eff2] pt-3 space-y-2.5">
                        <p className="text-xs font-bold text-[#003b4f]">
                          Send Editable Improvement to Approval Queue
                        </p>
                        <label className="block space-y-1">
                          <span className="text-[11px] font-medium text-[#57626c]">
                            Recommended SEO Title ({draft.recommendedTitle.length} chars)
                          </span>
                          <input
                            type="text"
                            value={draft.recommendedTitle}
                            onChange={(e) =>
                              setEditingImprovement({
                                ...draft,
                                recommendedTitle: e.target.value,
                              })
                            }
                            className="w-full rounded-lg border border-[#dde6eb] px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#00749c]"
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="text-[11px] font-medium text-[#57626c]">
                            Recommended Meta Description ({draft.recommendedMetaDescription.length} chars)
                          </span>
                          <textarea
                            rows={3}
                            value={draft.recommendedMetaDescription}
                            onChange={(e) =>
                              setEditingImprovement({
                                ...draft,
                                recommendedMetaDescription: e.target.value,
                              })
                            }
                            className="w-full rounded-lg border border-[#dde6eb] px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#00749c]"
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="text-[11px] font-medium text-[#57626c]">
                            Notes / Reasoning
                          </span>
                          <textarea
                            rows={2}
                            value={draft.contentOptimizationNote}
                            onChange={(e) =>
                              setEditingImprovement({
                                ...draft,
                                contentOptimizationNote: e.target.value,
                              })
                            }
                            className="w-full rounded-lg border border-[#dde6eb] px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#00749c]"
                          />
                        </label>
                        <button
                          type="button"
                          disabled={busyRoute === selectedPage.routePath}
                          onClick={() =>
                            void onQueueImprovement({
                              routePath: selectedPage.routePath,
                              recommendedTitle: draft.recommendedTitle,
                              recommendedMetaDescription: draft.recommendedMetaDescription,
                              contentOptimizationNote: draft.contentOptimizationNote,
                              internalLinksToAdd: imp?.internalLinkSuggestions,
                              faqSuggestions: imp?.faqSuggestions,
                            }).then(() => {
                              setEditingImprovement(null);
                            })
                          }
                          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#003b4f] px-3 py-2 text-xs font-semibold text-white hover:bg-[#002d3d] disabled:opacity-60 cursor-pointer"
                        >
                          {busyRoute === selectedPage.routePath ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <Send className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          Queue for Human Approval
                        </button>
                      </div>
                    );
                  })()}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[#dde6eb] bg-[#f7f9fa] p-8 text-center text-xs text-[#57626c]">
                  Select any canonical route on the left to inspect its 8-dimension internal heuristic breakdown and queue an editable SEO improvement.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: Content Gaps (Competitor Evidence vs AI Interpretation) */}
      {view === 'gaps' && (
        <div className="space-y-4">
          {strategy.gapHistory.length > 0 && (
            <div className="rounded-2xl border border-[#dde6eb] bg-white p-4">
              <h3 className="text-xs font-bold text-[#003b4f] mb-2">
                Historical Strategy Snapshots ({strategy.gapHistory.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {strategy.gapHistory.slice(0, 5).map((h, idx) => (
                  <div
                    key={`${h.capturedAtIso}-${idx}`}
                    className="rounded-lg border border-[#dde6eb] bg-[#f7f9fa] px-3 py-1.5 text-[11px]"
                  >
                    <span className="font-mono text-[#57626c]">{formatShortDate(h.capturedAtIso)}</span>
                    <span className="ml-2 font-semibold text-[#003b4f]">
                      {h.totalGaps} gaps ({h.highValueGaps} high-value) · {h.overlapAlerts} overlaps
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {strategy.contentGaps.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#dde6eb] bg-white p-8 text-center text-xs text-[#57626c]">
              No content gaps detected yet. Run a UK Competitor Scan or UK &amp; Surrey Keyword Research to compare external evidence against WPCarePoint routes.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {strategy.contentGaps.map((gap) => (
                <article
                  key={gap.id}
                  className="rounded-2xl border border-[#dde6eb] bg-white p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#003b4f]">{gap.topic}</h3>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded border uppercase shrink-0 ${priorityStyle(
                          gap.priority
                        )}`}
                      >
                        {gap.priority}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2 text-[11px] text-[#57626c]">
                      <span>Region: <strong className="text-[#003b4f]">{gap.region}</strong></span>
                      <span>·</span>
                      <span>Value: <strong className="text-[#003b4f]">{gap.businessValue}</strong></span>
                      <span>·</span>
                      <span>Target: <code className="font-mono text-[#00749c]">{gap.suggestedTargetRoute}</code></span>
                    </div>

                    <div className="rounded-lg border border-[#d1fae5] bg-[#ecfdf3] p-2.5 text-[11px] text-[#065f46] space-y-1">
                      <p className="font-semibold flex items-center gap-1">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Actual Evidence ({gap.source})
                      </p>
                      {gap.competitorEvidence.map((ev, i) => (
                        <p key={i}>{ev}</p>
                      ))}
                    </div>

                    <div className="rounded-lg border border-[#dde6eb] bg-[#f7f9fa] p-2.5 text-[11px] text-[#2e2e2e] space-y-0.5">
                      <p className="font-semibold text-[#003b4f]">AI / Heuristic Interpretation</p>
                      <p>{gap.aiInterpretation}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#e9eff2]">
                    <span className="text-[11px] text-[#57626c] font-mono">
                      Relevance {gap.relevanceScore}/100
                    </span>
                    <button
                      type="button"
                      disabled={creatingBrief}
                      onClick={() => void handleDraftBriefFromGap(gap)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#00749c] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#005f80] disabled:opacity-60 cursor-pointer"
                    >
                      <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Draft Content Brief
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* VIEW 3: Keyword-to-Page Mapping */}
      {view === 'keywords' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search className="h-4 w-4 text-[#57626c] absolute left-3 top-2.5" aria-hidden="true" />
              <input
                type="search"
                value={kwSearch}
                onChange={(e) => setKwSearch(e.target.value)}
                placeholder="Search keyword, route, or region..."
                className="w-full rounded-xl border border-[#dde6eb] bg-white pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-[#00749c]"
              />
            </div>
            <select
              value={kwStatusFilter}
              onChange={(e) =>
                setKwStatusFilter(e.target.value as typeof kwStatusFilter)
              }
              className="rounded-xl border border-[#dde6eb] bg-white px-3 py-2 text-xs text-[#003b4f]"
            >
              <option value="all">All coverage statuses</option>
              <option value="cannibalised">Cannibalised</option>
              <option value="missing_page">Missing page opportunity</option>
              <option value="weak">Weak coverage</option>
              <option value="mapped">Mapped</option>
            </select>
          </div>

          <div className="rounded-2xl border border-[#dde6eb] bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f7f9fa] border-b border-[#dde6eb] text-[#57626c]">
                  <tr>
                    <th className="px-3.5 py-2.5 font-semibold">Primary Keyword &amp; Secondary</th>
                    <th className="px-3 py-2.5 font-semibold">Intent / Region</th>
                    <th className="px-3 py-2.5 font-semibold">Target Route</th>
                    <th className="px-3 py-2.5 font-semibold">Status</th>
                    <th className="px-3 py-2.5 font-semibold">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef3f6]">
                  {filteredKeywords.map((kw, i) => (
                    <tr key={`${kw.primaryKeyword}-${i}`} className="hover:bg-[#f7f9fa]">
                      <td className="px-3.5 py-2.5">
                        <div className="font-semibold text-[#003b4f]">{kw.primaryKeyword}</div>
                        {kw.secondaryKeywords.length > 0 && (
                          <div className="text-[11px] text-[#57626c] mt-0.5">
                            {kw.secondaryKeywords.join(' · ')}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-[#2e2e2e]">
                        <div>{kw.intent}</div>
                        <div className="text-[11px] text-[#57626c]">{kw.region}</div>
                      </td>
                      <td className="px-3 py-2.5">
                        <code className="font-mono text-[11px] text-[#00749c]">{kw.targetRoute}</code>
                        {kw.conflictingRoutes.length > 0 && (
                          <div className="text-[10px] text-[#b91c1c] mt-0.5">
                            Conflicts: {kw.conflictingRoutes.join(', ')}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                            kw.coverageStatus === 'mapped'
                              ? 'bg-[#ecfdf3] text-[#0d653b] border-[#bbf7d0]'
                              : kw.coverageStatus === 'cannibalised'
                                ? 'bg-[#fef2f2] text-[#b91c1c] border-[#fecaca]'
                                : 'bg-[#fff8eb] text-[#8a5300] border-[#fde68a]'
                          }`}
                        >
                          {kw.coverageStatus.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-[11px] font-mono text-[#57626c]">
                        {kw.source}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <p className="text-[11px] text-[#57626c]">
            No search volumes, ranking positions, or traffic estimates are displayed unless synced from verified Google Search Console data.
          </p>
        </div>
      )}

      {/* VIEW 4: Internal Linking Opportunities */}
      {view === 'links' && (
        <div className="rounded-2xl border border-[#dde6eb] bg-white overflow-hidden">
          {strategy.internalLinkOpportunities.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#57626c]">
              Internal link graph looks balanced across analyzed routes.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f7f9fa] border-b border-[#dde6eb] text-[#57626c]">
                  <tr>
                    <th className="px-3.5 py-2.5 font-semibold">From Route</th>
                    <th className="px-3 py-2.5 font-semibold">To Route</th>
                    <th className="px-3 py-2.5 font-semibold">Suggested Anchor</th>
                    <th className="px-3 py-2.5 font-semibold">Why</th>
                    <th className="px-3 py-2.5 font-semibold">Priority</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef3f6]">
                  {strategy.internalLinkOpportunities.map((lnk, idx) => (
                    <tr key={`${lnk.fromRoute}-${lnk.toRoute}-${idx}`} className="hover:bg-[#f7f9fa]">
                      <td className="px-3.5 py-2.5 font-mono text-[11px] text-[#003b4f]">{lnk.fromRoute}</td>
                      <td className="px-3 py-2.5 font-mono text-[11px] text-[#00749c]">
                        <span className="inline-flex items-center gap-1">
                          <Link2 className="h-3 w-3" aria-hidden="true" />
                          {lnk.toRoute}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 font-medium text-[#2e2e2e]">{lnk.suggestedAnchorText}</td>
                      <td className="px-3 py-2.5 text-[#57626c]">{lnk.reason}</td>
                      <td className="px-3 py-2.5">
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border uppercase ${priorityStyle(lnk.priority)}`}>
                          {lnk.priority}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* VIEW 5: Content Brief Generator & Editable Briefs */}
      {view === 'briefs' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => void handleCreateBriefSubmit(e)}
            className="rounded-2xl border border-[#dde6eb] bg-white p-4 space-y-3"
          >
            <h3 className="text-sm font-bold text-[#003b4f] flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
              Create New Editable Content Brief
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-[#57626c]">Content Type</span>
                <select
                  value={newBriefType}
                  onChange={(e) => setNewBriefType(e.target.value as 'blog' | 'service')}
                  className="w-full rounded-lg border border-[#dde6eb] px-2.5 py-2 text-xs"
                >
                  <option value="blog">Blog Guide</option>
                  <option value="service">Service Page</option>
                </select>
              </label>
              <label className="block space-y-1 md:col-span-2">
                <span className="text-[11px] font-medium text-[#57626c]">Primary Keyword *</span>
                <input
                  required
                  type="text"
                  value={newBriefKeyword}
                  onChange={(e) => setNewBriefKeyword(e.target.value)}
                  placeholder="e.g. WordPress maintenance agency Surrey"
                  className="w-full rounded-lg border border-[#dde6eb] px-2.5 py-2 text-xs focus:outline-none focus:border-[#00749c]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-[#57626c]">Region Focus</span>
                <select
                  value={newBriefRegion}
                  onChange={(e) =>
                    setNewBriefRegion(
                      e.target.value as 'Surrey' | 'London & South East' | 'England' | 'UK'
                    )
                  }
                  className="w-full rounded-lg border border-[#dde6eb] px-2.5 py-2 text-xs"
                >
                  <option value="Surrey">Surrey</option>
                  <option value="London & South East">London &amp; South East</option>
                  <option value="England">England</option>
                  <option value="UK">UK</option>
                </select>
              </label>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-[#57626c]">Optional Working Title</span>
                <input
                  type="text"
                  value={newBriefTitle}
                  onChange={(e) => setNewBriefTitle(e.target.value)}
                  placeholder="Leave blank to auto-structure"
                  className="w-full rounded-lg border border-[#dde6eb] px-2.5 py-2 text-xs"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-[#57626c]">Search Intent</span>
                <select
                  value={newBriefIntent}
                  onChange={(e) => setNewBriefIntent(e.target.value as ContentIntentType)}
                  className="w-full rounded-lg border border-[#dde6eb] px-2.5 py-2 text-xs"
                >
                  {INTENT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-[#57626c]">Secondary Topics (comma-separated)</span>
                <input
                  type="text"
                  value={newBriefSecondary}
                  onChange={(e) => setNewBriefSecondary(e.target.value)}
                  placeholder="backups, security updates, SLA"
                  className="w-full rounded-lg border border-[#dde6eb] px-2.5 py-2 text-xs"
                />
              </label>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="text"
                value={newBriefNotes}
                onChange={(e) => setNewBriefNotes(e.target.value)}
                placeholder="Optional editorial notes or business goal..."
                className="flex-1 min-w-[220px] rounded-lg border border-[#dde6eb] px-2.5 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={creatingBrief || newBriefKeyword.trim().length < 3}
                className="inline-flex items-center gap-2 rounded-xl bg-[#003b4f] px-4 py-2 text-xs font-semibold text-white hover:bg-[#002d3d] disabled:opacity-60 cursor-pointer"
              >
                {creatingBrief ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                Generate Brief
              </button>
            </div>
          </form>

          {strategy.briefs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#dde6eb] bg-white p-8 text-center text-xs text-[#57626c]">
              No content briefs created yet. Use the form above or click “Draft Content Brief” on any Content Gap.
            </div>
          ) : (
            <div className="space-y-3">
              {strategy.briefs.map((brief) => {
                const isEditing = editingBriefId === brief.id && briefEditDraft;
                const isBusy = busyBriefId === brief.id;
                return (
                  <article
                    key={brief.id}
                    className="rounded-2xl border border-[#dde6eb] bg-white p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-bold text-[#003b4f]">{brief.title}</h4>
                          <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-[#eef3f6] text-[#003b4f]">
                            {brief.targetType}
                          </span>
                          <span
                            className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded border ${
                              brief.status === 'sent_to_queue'
                                ? 'bg-[#ecfdf3] text-[#0d653b] border-[#bbf7d0]'
                                : 'bg-[#fff8eb] text-[#8a5300] border-[#fde68a]'
                            }`}
                          >
                            {brief.status.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#57626c]">
                          Keyword: <strong className="text-[#2e2e2e]">{brief.primaryKeyword}</strong> · Intent: {brief.targetIntent} · Route: <code className="font-mono text-[#00749c]">{brief.targetRoute}</code>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {!isEditing && (
                          <button
                            type="button"
                            onClick={() => startEditBrief(brief)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#dde6eb] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#003b4f] hover:border-[#00749c] cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </button>
                        )}
                        {brief.status !== 'sent_to_queue' ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void onQueueBrief(brief.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#00749c] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#005f80] disabled:opacity-60 cursor-pointer"
                          >
                            {isBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <Send className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            Send to Approval Queue
                          </button>
                        ) : (
                          onOpenQueueTab && (
                            <button
                              type="button"
                              onClick={onOpenQueueTab}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#bbf7d0] bg-[#ecfdf3] px-3 py-1.5 text-xs font-semibold text-[#0d653b] cursor-pointer"
                            >
                              View in Queue
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )
                        )}
                        {confirmDeleteBriefId === brief.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void onDeleteBrief(brief.id).then(() =>
                                  setConfirmDeleteBriefId(null)
                                )
                              }
                              className="rounded-lg bg-[#b91c1c] px-2.5 py-1.5 text-[11px] font-semibold text-white cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteBriefId(null)}
                              className="rounded-lg border border-[#dde6eb] px-2 py-1.5 text-[11px] text-[#57626c] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteBriefId(brief.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#dde6eb] px-2 py-1.5 text-xs text-[#b91c1c] hover:bg-[#fef2f2] cursor-pointer"
                            aria-label="Delete brief"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>

                    {isEditing && briefEditDraft ? (
                      <div className="border-t border-[#e9eff2] pt-3 space-y-2.5">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                          <label className="block space-y-1 md:col-span-2">
                            <span className="text-[11px] font-medium text-[#57626c]">Title</span>
                            <input
                              type="text"
                              value={briefEditDraft.title}
                              onChange={(e) =>
                                setBriefEditDraft({ ...briefEditDraft, title: e.target.value })
                              }
                              className="w-full rounded-lg border border-[#dde6eb] px-2.5 py-1.5 text-xs"
                            />
                          </label>
                          <label className="block space-y-1">
                            <span className="text-[11px] font-medium text-[#57626c]">Intent</span>
                            <select
                              value={briefEditDraft.targetIntent}
                              onChange={(e) =>
                                setBriefEditDraft({
                                  ...briefEditDraft,
                                  targetIntent: e.target.value as ContentIntentType,
                                })
                              }
                              className="w-full rounded-lg border border-[#dde6eb] px-2.5 py-1.5 text-xs"
                            >
                              {INTENT_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>{opt}</option>
                              ))}
                            </select>
                          </label>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          <label className="block space-y-1">
                            <span className="text-[11px] font-medium text-[#57626c]">Meta Title</span>
                            <input
                              type="text"
                              value={briefEditDraft.recommendedMetaTitle}
                              onChange={(e) =>
                                setBriefEditDraft({
                                  ...briefEditDraft,
                                  recommendedMetaTitle: e.target.value,
                                })
                              }
                              className="w-full rounded-lg border border-[#dde6eb] px-2.5 py-1.5 text-xs"
                            />
                          </label>
                          <label className="block space-y-1">
                            <span className="text-[11px] font-medium text-[#57626c]">Primary Keyword</span>
                            <input
                              type="text"
                              value={briefEditDraft.primaryKeyword}
                              onChange={(e) =>
                                setBriefEditDraft({
                                  ...briefEditDraft,
                                  primaryKeyword: e.target.value,
                                })
                              }
                              className="w-full rounded-lg border border-[#dde6eb] px-2.5 py-1.5 text-xs"
                            />
                          </label>
                        </div>
                        <label className="block space-y-1">
                          <span className="text-[11px] font-medium text-[#57626c]">Meta Description</span>
                          <textarea
                            rows={2}
                            value={briefEditDraft.recommendedMetaDescription}
                            onChange={(e) =>
                              setBriefEditDraft({
                                ...briefEditDraft,
                                recommendedMetaDescription: e.target.value,
                              })
                            }
                            className="w-full rounded-lg border border-[#dde6eb] px-2.5 py-1.5 text-xs"
                          />
                        </label>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          <label className="block space-y-1">
                            <span className="text-[11px] font-medium text-[#57626c]">Suggested Headings (one per line)</span>
                            <textarea
                              rows={4}
                              value={briefEditDraft.headingsText}
                              onChange={(e) =>
                                setBriefEditDraft({
                                  ...briefEditDraft,
                                  headingsText: e.target.value,
                                })
                              }
                              className="w-full rounded-lg border border-[#dde6eb] px-2.5 py-1.5 text-xs"
                            />
                          </label>
                          <label className="block space-y-1">
                            <span className="text-[11px] font-medium text-[#57626c]">Questions to Answer (one per line)</span>
                            <textarea
                              rows={4}
                              value={briefEditDraft.questionsText}
                              onChange={(e) =>
                                setBriefEditDraft({
                                  ...briefEditDraft,
                                  questionsText: e.target.value,
                                })
                              }
                              className="w-full rounded-lg border border-[#dde6eb] px-2.5 py-1.5 text-xs"
                            />
                          </label>
                        </div>
                        <div className="flex items-center gap-2 justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBriefId(null);
                              setBriefEditDraft(null);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#dde6eb] px-3 py-1.5 text-xs font-semibold text-[#57626c] cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void saveEditBrief(brief.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#003b4f] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                          >
                            <Save className="h-3.5 w-3.5" aria-hidden="true" />
                            Save Changes
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px] border-t border-[#e9eff2] pt-3">
                        <div className="space-y-1">
                          <p className="font-semibold text-[#003b4f]">Suggested H2 Headings</p>
                          <ul className="list-disc pl-4 space-y-0.5 text-[#2e2e2e]">
                            {brief.suggestedHeadings.map((h, i) => (
                              <li key={i}>{h}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="space-y-1">
                          <p className="font-semibold text-[#003b4f]">Questions to Answer</p>
                          <ul className="list-disc pl-4 space-y-0.5 text-[#2e2e2e]">
                            {brief.questionsToAnswer.map((q, i) => (
                              <li key={i}>{q}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="space-y-1.5">
                          <p className="font-semibold text-[#003b4f]">Meta &amp; Internal Links</p>
                          <p className="text-[#57626c]">{brief.recommendedMetaTitle}</p>
                          <div className="flex flex-wrap gap-1">
                            {brief.internalLinkOpportunities.map((l, i) => (
                              <code
                                key={i}
                                className="px-1.5 py-0.5 rounded bg-[#f7f9fa] border border-[#dde6eb] text-[10px] text-[#00749c]"
                              >
                                {l.targetRoute}
                              </code>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* VIEW 6: Approved Content Recommendations & Completed Optimisations */}
      {view === 'outcomes' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="rounded-2xl border border-[#dde6eb] bg-white p-4 space-y-3">
            <h3 className="text-sm font-bold text-[#003b4f] flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#8a5300]" aria-hidden="true" />
              Approved Awaiting / In Execution ({strategy.approvedContentRecommendations.length})
            </h3>
            {strategy.approvedContentRecommendations.length === 0 ? (
              <p className="text-xs text-[#57626c]">
                No approved items currently waiting for execution.
              </p>
            ) : (
              <div className="space-y-2">
                {strategy.approvedContentRecommendations.map((item) => (
                  <div
                    key={item.proposalId}
                    className="rounded-xl border border-[#dde6eb] bg-[#f7f9fa] p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#003b4f]">{item.title}</span>
                      <span className="font-mono text-[10px] uppercase text-[#8a5300]">{item.status}</span>
                    </div>
                    <p className="font-mono text-[11px] text-[#00749c]">{item.target}</p>
                    <p className="text-[11px] text-[#57626c]">
                      Approved by {item.approvedBy || 'Admin'} · {formatShortDate(item.approvedAtIso)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[#dde6eb] bg-white p-4 space-y-3">
            <h3 className="text-sm font-bold text-[#003b4f] flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#0d653b]" aria-hidden="true" />
              Completed Optimisation Records ({strategy.completedOptimisations.length})
            </h3>
            {strategy.completedOptimisations.length === 0 ? (
              <p className="text-xs text-[#57626c]">
                No completed optimisation records stored yet.
              </p>
            ) : (
              <div className="space-y-2">
                {strategy.completedOptimisations.map((opt) => (
                  <div
                    key={opt.executionId}
                    className="rounded-xl border border-[#bbf7d0] bg-[#ecfdf3] p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <code className="font-mono font-semibold text-[#003b4f]">{opt.target}</code>
                      <span className="text-[10px] font-semibold uppercase text-[#0d653b]">
                        {opt.verificationStatus}
                      </span>
                    </div>
                    <p className="text-[#2e2e2e]">{opt.summary}</p>
                    <p className="text-[11px] text-[#57626c] font-mono">
                      {opt.operation} · {formatShortDate(opt.completedAtIso)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
