import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookOpen,
  Brain,
  Briefcase,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Edit3,
  ExternalLink,
  FileSearch,
  Globe,
  History,
  Loader2,
  MapPin,
  MessageSquare,
  Plus,
  Radar,
  RefreshCw,
  Save,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import type {
  AdvisorApprovalProposal,
  AdvisorAutomationConfig,
  AdvisorBlogProposalDraft,
  AdvisorImprovementProposalDraft,
  AdvisorPersonaBrief,
  AdvisorProposalCategory,
  AdvisorProposalStatus,
  AdvisorSeoProposalDraft,
  AiAdvisorStoreSnapshot,
  BlogOpportunityBrief,
  ContentBriefInput,
  ContentBriefPatch,
  UkRegionFocus,
} from '../../types/aiAdvisor';
import {
  AdvisorAutomationAndLogsTab,
  AdvisorCompetitorHistorySection,
  AdvisorExecutionHistorySection,
  AdvisorKeywordIntelligenceSection,
} from './AdminAdvisorExtras';
import { AdminAdvisorIntelligenceTab } from './AdminAdvisorIntelligenceTab';
import { AdminContentStrategyTab } from './AdminContentStrategyTab';
import { AdminConversionIntelligenceTab } from './AdminConversionIntelligenceTab';
import { AdminBusinessIntelligenceTab } from './AdminBusinessIntelligenceTab';
import { AdminAdvisorPlatformTab, type PlatformSection } from './AdminAdvisorPlatformTab';
import { AdminAdvisorHealthPanel } from './AdminAdvisorHealthPanel';
import type {
  AdvisorAnalysisType,
  AdvisorClientHealthState,
  AdvisorPlatformSnapshot,
  AiPlatformSettingsSummary,
  RecommendationQualityAssessment,
} from '../../types/advisorPlatform';
import type {
  AiOperationsSnapshot,
  OperationsWorkflowType,
  RecurringScheduleId,
} from '../../types/aiOperations';
import type { FollowUpStatus } from '../../lib/adminTypes';
import type {
  BiBusinessRecommendation,
  BiGrowthAnalyticsPayload,
  BiPeriodPreset,
  BiReportCategory,
  BiReportPayload,
  ConversionRecommendationItem,
} from '../../types/aiAdvisor';

export type AdvisorSubTab =
  | 'platform'
  | 'queue'
  | 'council'
  | 'competitors'
  | 'ukLocal'
  | 'blogPlan'
  | 'pages'
  | 'strategy'
  | 'conversion'
  | 'bi'
  | 'performance'
  | 'automation'
  | 'ask';

const PRESET_UK_AGENCIES: string[] = [
  'https://www.pragmatic.digital/',
  'https://wholegraindigital.com/',
  'https://www.20i.com/wordpress-hosting',
  'https://wpbuffs.com/',
  'https://www.mooveagency.com/',
  'https://www.rareloop.com/',
];

const UK_REGION_OPTIONS: UkRegionFocus[] = [
  'All England & Surrey',
  'Surrey & South East',
  'London & Home Counties',
  'UK National',
];

interface AdminAiAdvisorPanelProps {
  snapshot: AiAdvisorStoreSnapshot | null;
  loading: boolean;
  runningAudit: boolean;
  scanningCompetitors: boolean;
  runningUkResearch: boolean;
  asking: boolean;
  savingWatchlist: boolean;
  generatingProposals?: boolean;
  busyProposalId?: string | null;
  busyExecutionId?: string | null;
  syncingGsc?: boolean;
  runningAutomationCycle?: boolean;
  savingAutomation?: boolean;
  backendUnavailable: boolean;
  error: string | null;
  initialSubTab?: AdvisorSubTab;
  initialSubTabKey?: number;
  onDismissError: () => void;
  onRetryConnection?: () => void;
  onRefresh: () => void;
  onRunDailyAudit: () => void;
  onScanCompetitors: () => void;
  onForceScanCompetitors?: () => void;
  onRunUkResearch: (regionFocus: UkRegionFocus, seedTopic: string) => void;
  onGenerateProposals: (customTopic?: string) => Promise<void>;
  onUpdateProposal: (
    id: string,
    patch: {
      blogDraft?: Partial<AdvisorBlogProposalDraft>;
      seoDraft?: Partial<AdvisorSeoProposalDraft>;
      improvementDraft?: Partial<AdvisorImprovementProposalDraft>;
      category?: AdvisorProposalCategory;
      priority?: 'critical' | 'high' | 'medium';
    }
  ) => Promise<void>;
  onTransitionProposalStatus?: (
    id: string,
    status: 'new' | 'pending',
    note?: string
  ) => Promise<void>;
  onApproveProposal: (
    id: string,
    options?: {
      blogStatus?: 'published' | 'draft';
      decisionNote?: string;
      executeImmediately?: boolean;
      confirmExecution?: boolean;
      allowOverwriteBuiltIn?: boolean;
    }
  ) => Promise<void>;
  onExecuteProposal?: (
    id: string,
    options: {
      confirmExecution: boolean;
      blogStatus?: 'published' | 'draft';
      allowOverwriteBuiltIn?: boolean;
    }
  ) => Promise<void>;
  onRetryProposal?: (
    id: string,
    options?: {
      blogStatus?: 'published' | 'draft';
      allowOverwriteBuiltIn?: boolean;
    }
  ) => Promise<void>;
  onRejectProposal?: (id: string, reason?: string) => Promise<void>;
  onDismissProposal: (id: string, reason?: string) => Promise<void>;
  onUpdateSettings: (input: {
    competitorWatchlist?: string[];
    dailyAutoEnabled?: boolean;
  }) => Promise<void>;
  onUpdateAutomationConfig?: (
    patch: Partial<AdvisorAutomationConfig>
  ) => Promise<void>;
  onRunAutomationCycle?: (options?: { force?: boolean }) => Promise<void>;
  onVerifyExecution?: (executionId: string) => Promise<void>;
  onRollbackExecution?: (
    executionId: string,
    options: { confirmRollback: boolean; reason?: string }
  ) => Promise<void>;
  onSyncSearchConsole?: (days?: number) => Promise<void>;
  refreshingStrategy?: boolean;
  busyBriefId?: string | null;
  busyStrategyRoute?: string | null;
  onRefreshStrategy?: () => Promise<void>;
  onQueueContentImprovement?: (input: {
    routePath: string;
    recommendedTitle?: string;
    recommendedMetaDescription?: string;
    h1Recommendation?: string;
    contentOptimizationNote?: string;
    internalLinksToAdd?: Array<{ targetRoute: string; anchorText: string }>;
    faqSuggestions?: string[];
  }) => Promise<void>;
  onCreateContentBrief?: (input: ContentBriefInput) => Promise<void>;
  onUpdateContentBrief?: (briefId: string, patch: ContentBriefPatch) => Promise<void>;
  onQueueContentBrief?: (briefId: string) => Promise<void>;
  onDeleteContentBrief?: (briefId: string) => Promise<void>;
  onQueueConversionRecommendation?: (rec: ConversionRecommendationItem) => Promise<void>;
  onUpdateLeadFollowUpStatus?: (
    leadId: string,
    followUpId: string,
    status: FollowUpStatus
  ) => Promise<void>;
  onFetchBiReport?: (params: {
    category: BiReportCategory;
    period: BiPeriodPreset;
    startDate?: string;
    endDate?: string;
  }) => Promise<BiReportPayload>;
  onExportBiReportCsv?: (params: {
    category: BiReportCategory;
    period: BiPeriodPreset;
    startDate?: string;
    endDate?: string;
  }) => Promise<{ filename: string }>;
  onFetchGrowthAnalytics?: (params: {
    period: BiPeriodPreset;
    startDate?: string;
    endDate?: string;
  }) => Promise<BiGrowthAnalyticsPayload>;
  onExportGrowthAnalyticsCsv?: (params: {
    period: BiPeriodPreset;
    startDate?: string;
    endDate?: string;
  }) => Promise<{ filename: string }>;
  onQueueBiRecommendation?: (rec: BiBusinessRecommendation) => Promise<void>;
  platformSnapshot?: AdvisorPlatformSnapshot | null;
  platformLoading?: boolean;
  platformError?: string | null;
  onPlatformRefresh?: () => Promise<void>;
  onPlatformGenerateStrategy?: (input: { businessArea: string; focusPrompt?: string; useGemini?: boolean }) => Promise<void>;
  onPlatformUpdateStrategy?: (id: string, patch: Record<string, unknown>) => Promise<void>;
  onPlatformConvertStrategyToPlan?: (id: string) => Promise<void>;
  onPlatformCreatePlan?: (input: Record<string, unknown>) => Promise<void>;
  onPlatformUpdatePlan?: (id: string, patch: Record<string, unknown>) => Promise<void>;
  onPlatformCreateResearch?: (input: Record<string, unknown>) => Promise<void>;
  onPlatformSendChat?: (input: {
    question: string;
    sessionId?: string;
    specialistRole: string;
    reportingPeriod: string;
    analysisType?: AdvisorAnalysisType;
    useGemini?: boolean;
  }) => Promise<string>;
  onPlatformCreateMemory?: (input: Record<string, unknown>) => Promise<void>;
  onPlatformUpdateMemory?: (id: string, patch: Record<string, unknown>) => Promise<void>;
  onPlatformValidateQuality?: (input: {
    title: string;
    whyRecommended?: string;
    actionText?: string;
    supportingEvidence?: string[];
  }) => Promise<RecommendationQualityAssessment>;
  onPlatformQueueRecommendation?: (input: {
    sourceRef: string;
    title: string;
    summary: string;
    recommendedAction: string;
    priority: 'critical' | 'high' | 'medium';
    evidence: string[];
    specialistRole?: string;
    category?: 'Technical SEO' | 'Content Strategy' | 'UX & Conversion';
  }) => Promise<void>;
  onPlatformToggleFeature?: (featureId: string, enabled: boolean) => Promise<void>;
  onPlatformRunFeature?: (featureId: string, options?: Record<string, unknown>) => Promise<void>;
  onPlatformExportReport?: (reportId: string, format: 'csv' | 'md') => Promise<void>;
  onPlatformRetryLoad?: () => void;
  platformSettings?: AiPlatformSettingsSummary | null;
  loadingPlatformSettings?: boolean;
  onRefreshPlatformSettings?: () => Promise<void>;
  onSaveCareBotConfig?: (patch: {
    enabled: boolean;
    launcherLabel: string;
    launcherSubLabel: string;
    welcomeMessage: string;
    quickPrompts: string[];
    customNotes: string;
  }) => Promise<void>;
  healthState?: AdvisorClientHealthState;
  healthChecking?: boolean;
  retryingConnection?: boolean;
  onRefreshHealth?: () => void;
  onSignInAgain?: () => void;
  onAskQuestion: (question: string, targetKeywords: string[]) => Promise<void>;
  onSelectAdminTab: (tab: string) => void;
  onCreateBlogDraft: (opportunity: BlogOpportunityBrief) => void;
  operationsSnapshot?: AiOperationsSnapshot | null;
  operationsLoading?: boolean;
  operationsError?: string | null;
  onRefreshOperations?: () => Promise<void>;
  onActivateAllReadyFeatures?: () => Promise<void>;
  onRunAllAvailableFeatures?: () => Promise<void>;
  onRunOperationsWorkflow?: (workflowType: OperationsWorkflowType) => Promise<void>;
  onCancelOperationsJob?: (jobId: string) => Promise<void>;
  onRetryOperationsJob?: (jobId: string) => Promise<void>;
  onUpdateOperationsSchedule?: (
    scheduleId: RecurringScheduleId,
    patch: { enabled?: boolean; paused?: boolean; intervalHours?: number }
  ) => Promise<void>;
  onRunOperationsScheduleNow?: (scheduleId: RecurringScheduleId) => Promise<void>;
  onUpsertOperationsCompetitor?: (input: {
    url: string;
    label?: string;
    focusServices?: string;
    notes?: string;
  }) => Promise<void>;
  onRemoveOperationsCompetitor?: (url: string) => Promise<void>;
  onQueueOperationsRecommendation?: (input: {
    sourceRef: string;
    title: string;
    summary: string;
    recommendedAction: string;
    priority: 'critical' | 'high' | 'medium';
    evidence: string[];
    category?: 'Technical SEO' | 'Content Strategy' | 'UX & Conversion';
  }) => Promise<void>;
}

type PersonaKey =
  | 'experienceMarketer'
  | 'ukMarketResearcher'
  | 'seoAiSearchExpert'
  | 'seniorDeveloper'
  | 'seniorBusinessMentor';

const PRESET_PROMPTS: Array<{
  label: string;
  question: string;
  keywords: string[];
}> = [
  {
    label: 'Rank top 3 for WordPress Speed UK across Google & LLMs',
    question:
      'Give us an exact page-by-page plan to rank top 3 across Google Search, Bing, ChatGPT Search, Perplexity, Gemini, and Claude for UK WordPress speed optimisation and Core Web Vitals.',
    keywords: [
      'wordpress speed optimisation uk',
      'woocommerce speed optimisation uk',
      'core web vitals wordpress uk',
    ],
  },
  {
    label: 'Win Managed WordPress Care Plan buyers over UK competitors',
    question:
      'Compare our current site and Care Plan positioning against our competitor watchlist. What exact UX, proof, Schema, and content updates will win higher UK retainer conversions right now?',
    keywords: [
      'wordpress maintenance uk',
      'wordpress care plans uk',
      'monthly wordpress support uk',
    ],
  },
  {
    label: 'Current UK blog & seasonal buyer demand opportunities',
    question:
      'Based on today’s UK date, competitor gaps, and visitor behaviour telemetry, what 3 commercial UK WordPress / WooCommerce guides should we publish this week to capture high-intent traffic?',
    keywords: [
      'woocommerce agency uk',
      'white label wordpress agency uk',
      'ai search optimisation wordpress',
    ],
  },
];

function scoreTone(score: number): string {
  if (score >= 80) return 'text-[#0d653b]';
  if (score >= 60) return 'text-[#8a5300]';
  return 'text-[#b91c1c]';
}

function priorityTone(priority: 'critical' | 'high' | 'medium'): string {
  if (priority === 'critical') return 'text-[#b91c1c]';
  if (priority === 'high') return 'text-[#8a5300]';
  return 'text-[#00749c]';
}

function mapHintToTab(
  hint: 'overview' | 'seo' | 'seo-cwv-audit' | 'guides' | 'services' | 'brand'
): string {
  if (hint === 'seo-cwv-audit') return 'seo-cwv-audit';
  return hint;
}

export function AdminAiAdvisorPanel({
  snapshot,
  loading,
  runningAudit,
  scanningCompetitors,
  runningUkResearch,
  asking,
  savingWatchlist,
  generatingProposals = false,
  busyProposalId = null,
  busyExecutionId = null,
  syncingGsc = false,
  runningAutomationCycle = false,
  savingAutomation = false,
  backendUnavailable,
  error,
  initialSubTab = 'platform',
  initialSubTabKey = 0,
  onDismissError,
  onRetryConnection,
  onRefresh,
  onRunDailyAudit,
  onScanCompetitors,
  onForceScanCompetitors,
  onRunUkResearch,
  onGenerateProposals,
  onUpdateProposal,
  onTransitionProposalStatus,
  onApproveProposal,
  onExecuteProposal,
  onRetryProposal,
  onRejectProposal,
  onDismissProposal,
  onUpdateSettings,
  onUpdateAutomationConfig,
  onRunAutomationCycle,
  onVerifyExecution,
  onRollbackExecution,
  onSyncSearchConsole,
  refreshingStrategy = false,
  busyBriefId = null,
  busyStrategyRoute = null,
  onRefreshStrategy,
  onQueueContentImprovement,
  onCreateContentBrief,
  onUpdateContentBrief,
  onQueueContentBrief,
  onDeleteContentBrief,
  onQueueConversionRecommendation,
  onUpdateLeadFollowUpStatus,
  onFetchBiReport,
  onExportBiReportCsv,
  onFetchGrowthAnalytics,
  onExportGrowthAnalyticsCsv,
  onQueueBiRecommendation,
  platformSnapshot = null,
  platformLoading = false,
  platformError = null,
  onPlatformRefresh,
  onPlatformGenerateStrategy,
  onPlatformUpdateStrategy,
  onPlatformConvertStrategyToPlan,
  onPlatformCreatePlan,
  onPlatformUpdatePlan,
  onPlatformCreateResearch,
  onPlatformSendChat,
  onPlatformCreateMemory,
  onPlatformUpdateMemory,
  onPlatformValidateQuality,
  onPlatformQueueRecommendation,
  onPlatformToggleFeature,
  onPlatformRunFeature,
  onPlatformExportReport,
  onPlatformRetryLoad,
  platformSettings = null,
  loadingPlatformSettings = false,
  onRefreshPlatformSettings,
  onSaveCareBotConfig,
  healthState,
  healthChecking = false,
  retryingConnection = false,
  onRefreshHealth,
  onSignInAgain,
  onAskQuestion,
  onSelectAdminTab,
  onCreateBlogDraft,
  operationsSnapshot = null,
  operationsLoading = false,
  operationsError = null,
  onRefreshOperations,
  onActivateAllReadyFeatures,
  onRunAllAvailableFeatures,
  onRunOperationsWorkflow,
  onCancelOperationsJob,
  onRetryOperationsJob,
  onUpdateOperationsSchedule,
  onRunOperationsScheduleNow,
  onUpsertOperationsCompetitor,
  onRemoveOperationsCompetitor,
  onQueueOperationsRecommendation,
}: AdminAiAdvisorPanelProps) {
  const [subTab, setSubTab] = useState<AdvisorSubTab>(initialSubTab);
  const [requestedPlatformSection, setRequestedPlatformSection] = useState<PlatformSection | null>(null);
  const [activePersona, setActivePersona] =
    useState<PersonaKey>('experienceMarketer');
  const [newCompetitorUrl, setNewCompetitorUrl] = useState('');
  const [watchlistDraft, setWatchlistDraft] = useState<string[] | null>(null);
  const [watchlistLocalError, setWatchlistLocalError] = useState<string | null>(
    null
  );
  const [pageFilter, setPageFilter] = useState('');
  const [regionFocus, setRegionFocus] = useState<UkRegionFocus>(
    snapshot?.ukLocalResearch?.regionFocus || 'All England & Surrey'
  );
  const [seedTopic, setSeedTopic] = useState(
    snapshot?.ukLocalResearch?.seedTopic || ''
  );

  const [questionInput, setQuestionInput] = useState('');
  const [keywordsInput, setKeywordsInput] = useState('');

  // Queue / Approval & Activity controls
  const [customProposalTopic, setCustomProposalTopic] = useState('');
  const [proposalStatusFilter, setProposalStatusFilter] = useState<
    'new' | 'pending' | 'approved' | 'in_progress' | 'completed' | 'failed' | 'rejected' | 'all'
  >('pending');
  const [proposalKindFilter, setProposalKindFilter] = useState<
    'all' | 'blog' | 'seo' | 'improvement'
  >('all');
  const [proposalCategoryFilter, setProposalCategoryFilter] = useState<
    'all' | AdvisorProposalCategory
  >('all');
  const [expandedBlogIds, setExpandedBlogIds] = useState<Record<string, boolean>>({});
  const [expandedHistoryIds, setExpandedHistoryIds] = useState<Record<string, boolean>>({});
  const [confirmExecuteId, setConfirmExecuteId] = useState<string | null>(null);
  const [confirmExecuteBlogMode, setConfirmExecuteBlogMode] = useState<'published' | 'draft'>('draft');
  const [allowOverwriteBuiltInMap, setAllowOverwriteBuiltInMap] = useState<Record<string, boolean>>({});
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReasonInput, setRejectReasonInput] = useState('');
  const [editingProposalId, setEditingProposalId] = useState<string | null>(null);
  const [blogEditDraft, setBlogEditDraft] = useState<AdvisorBlogProposalDraft | null>(null);
  const [seoEditDraft, setSeoEditDraft] = useState<AdvisorSeoProposalDraft | null>(null);
  const [impEditDraft, setImpEditDraft] =
    useState<AdvisorImprovementProposalDraft | null>(null);

  useEffect(() => {
    if (initialSubTabKey > 0) {
      setSubTab(initialSubTab);
    }
  }, [initialSubTab, initialSubTabKey]);

  const normalizeStatus = (status: AdvisorProposalStatus): Exclude<AdvisorProposalStatus, 'dismissed'> =>
    status === 'dismissed' ? 'rejected' : status;

  const report = snapshot?.latestReport || null;
  const quant = report?.quantitative || null;
  const liveCompScan = snapshot?.liveCompetitorScan || null;
  const ukResearch = snapshot?.ukLocalResearch || null;
  const proposals = snapshot?.proposals || [];
  const activityLog = snapshot?.activityLog || [];
  const builtInBlogSlugs = snapshot?.builtInBlogSlugs || [];
  const executionHistory = snapshot?.executionHistory || [];
  const pendingProposalsCount = proposals.filter((p) => {
    const st = normalizeStatus(p.status);
    return st === 'pending' || st === 'new';
  }).length;
  const effectiveWatchlist =
    watchlistDraft ?? snapshot?.competitorWatchlist ?? [];

  const filteredProposals = useMemo(() => {
    return proposals.filter((p) => {
      const normalized = normalizeStatus(p.status);
      if (proposalStatusFilter !== 'all' && normalized !== proposalStatusFilter) {
        return false;
      }
      if (proposalKindFilter !== 'all' && p.kind !== proposalKindFilter) {
        return false;
      }
      if (
        proposalCategoryFilter !== 'all' &&
        (p.category || 'SEO') !== proposalCategoryFilter
      ) {
        return false;
      }
      return true;
    });
  }, [proposals, proposalStatusFilter, proposalKindFilter, proposalCategoryFilter]);

  const beginEditProposal = (proposal: AdvisorApprovalProposal) => {
    setEditingProposalId(proposal.id);
    if (proposal.kind === 'blog' && proposal.blogDraft) {
      setBlogEditDraft({ ...proposal.blogDraft });
      setSeoEditDraft(null);
      setImpEditDraft(null);
    } else if (proposal.kind === 'seo' && proposal.seoDraft) {
      setSeoEditDraft({ ...proposal.seoDraft });
      setBlogEditDraft(null);
      setImpEditDraft(null);
    } else if (proposal.kind === 'improvement' && proposal.improvementDraft) {
      setImpEditDraft({ ...proposal.improvementDraft });
      setBlogEditDraft(null);
      setSeoEditDraft(null);
    }
  };

  const cancelEditProposal = () => {
    setEditingProposalId(null);
    setBlogEditDraft(null);
    setSeoEditDraft(null);
    setImpEditDraft(null);
  };

  const handleSaveInlineEdit = async (proposal: AdvisorApprovalProposal) => {
    if (proposal.kind === 'blog' && blogEditDraft) {
      await onUpdateProposal(proposal.id, { blogDraft: blogEditDraft });
    } else if (proposal.kind === 'seo' && seoEditDraft) {
      await onUpdateProposal(proposal.id, { seoDraft: seoEditDraft });
    } else if (proposal.kind === 'improvement' && impEditDraft) {
      await onUpdateProposal(proposal.id, { improvementDraft: impEditDraft });
    }
    cancelEditProposal();
  };

  const filteredPages = useMemo(() => {
    const pages = quant?.pages || [];
    const q = pageFilter.trim().toLowerCase();
    if (!q) return pages;
    return pages.filter(
      (p) =>
        p.routePath.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.issues.some((i) => i.toLowerCase().includes(q))
    );
  }, [quant, pageFilter]);

  if (backendUnavailable) {
    const fallbackHealth: AdvisorClientHealthState = healthState ?? {
      backendStatus: 'unavailable',
      authStatus: 'connected',
      providerStatus: 'unavailable',
      storageStatus: 'unavailable',
      isStaticBrowserMode: false,
      lastCheckedIso: null,
      lastSuccessIso: null,
      lastFailureIso: null,
      latencyMs: null,
      retryAttempt: 0,
      errorCode: 'backend_unreachable',
      issueMessage:
        error ||
        'The AI Advisor could not communicate with the Node.js/Express server.',
      diagnosticDetail: null,
      recommendedAction:
        'Check that the Express backend server is running and retry connecting.',
      serverHealth: null,
    };

    return (
      <AdminAdvisorHealthPanel
        variant="recovery"
        health={fallbackHealth}
        checking={healthChecking}
        retrying={retryingConnection}
        onRefreshHealth={() => onRefreshHealth?.()}
        onRetryConnection={() => onRetryConnection?.()}
        onSignInAgain={onSignInAgain}
      />
    );
  }

  const handleToggleDailyAuto = () => {
    if (!snapshot) return;
    void onUpdateSettings({ dailyAutoEnabled: !snapshot.dailyAutoEnabled });
  };

  const handleAddCompetitor = () => {
    setWatchlistLocalError(null);
    const trimmed = newCompetitorUrl.trim();
    if (!trimmed) return;
    let normalized: string;
    try {
      const candidate = /^https?:\/\//i.test(trimmed)
        ? trimmed
        : `https://${trimmed}`;
      const parsed = new URL(candidate);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        setWatchlistLocalError('Use an https:// or http:// competitor URL.');
        return;
      }
      normalized = parsed.toString();
    } catch {
      setWatchlistLocalError('Enter a valid public competitor URL (e.g. https://wpbuffs.com/).');
      return;
    }

    if (effectiveWatchlist.includes(normalized)) {
      setWatchlistLocalError('That competitor URL is already in the watchlist.');
      return;
    }
    if (effectiveWatchlist.length >= 8) {
      setWatchlistLocalError('Maximum 8 competitors can be tracked per scan.');
      return;
    }
    setWatchlistDraft([...effectiveWatchlist, normalized]);
    setNewCompetitorUrl('');
  };

  const handleLoadPresetAgencies = () => {
    setWatchlistLocalError(null);
    const merged = Array.from(new Set([...effectiveWatchlist, ...PRESET_UK_AGENCIES])).slice(
      0,
      8
    );
    setWatchlistDraft(merged);
  };

  const handleRemoveCompetitor = (urlToRemove: string) => {
    setWatchlistLocalError(null);
    if (effectiveWatchlist.length <= 1) {
      setWatchlistLocalError('Keep at least one competitor URL in the watchlist.');
      return;
    }
    setWatchlistDraft(effectiveWatchlist.filter((u) => u !== urlToRemove));
  };

  const handleSaveWatchlist = async () => {
    setWatchlistLocalError(null);
    if (effectiveWatchlist.length === 0) return;
    try {
      await onUpdateSettings({ competitorWatchlist: effectiveWatchlist });
      setWatchlistDraft(null);
    } catch (err) {
      setWatchlistLocalError(
        err instanceof Error ? err.message : 'Could not update competitor watchlist.'
      );
    }
  };

  const handleScanCompetitorsClick = async () => {
    if (scanningCompetitors || savingWatchlist) return;
    setWatchlistLocalError(null);
    if (watchlistDraft && watchlistDraft.length > 0) {
      try {
        await onUpdateSettings({ competitorWatchlist: watchlistDraft });
        setWatchlistDraft(null);
      } catch (err) {
        setWatchlistLocalError(
          err instanceof Error
            ? err.message
            : 'Could not save competitor watchlist before scanning.'
        );
        return;
      }
    }
    onScanCompetitors();
  };

  const handleAskSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const q = questionInput.trim();
    if (q.length < 4 || asking) return;
    const kwList = keywordsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);
    try {
      await onAskQuestion(q, kwList);
      setQuestionInput('');
    } catch {
      // Keep user's typed question intact if the backend/AI request fails.
    }
  };

  const personaMeta: Array<{
    key: PersonaKey;
    label: string;
    icon: typeof TrendingUp;
    brief: AdvisorPersonaBrief | null;
  }> = [
    {
      key: 'experienceMarketer',
      label: 'Experience Marketer',
      icon: TrendingUp,
      brief: report?.personas.experienceMarketer || null,
    },
    {
      key: 'ukMarketResearcher',
      label: 'UK Researcher',
      icon: Users,
      brief: report?.personas.ukMarketResearcher || null,
    },
    {
      key: 'seoAiSearchExpert',
      label: 'SEO & AI Search Expert',
      icon: Target,
      brief: report?.personas.seoAiSearchExpert || null,
    },
    {
      key: 'seniorDeveloper',
      label: 'Senior Developer',
      icon: Code2,
      brief: report?.personas.seniorDeveloper || null,
    },
    {
      key: 'seniorBusinessMentor',
      label: 'Business Mentor',
      icon: Briefcase,
      brief: report?.personas.seniorBusinessMentor || null,
    },
  ];

  const selectedPersonaItem =
    personaMeta.find((p) => p.key === activePersona) || personaMeta[0];

  const telemetry = snapshot?.telemetry;

  return (
    <div className="space-y-6">
      {healthState && (
        <AdminAdvisorHealthPanel
          variant="inline"
          health={healthState}
          checking={healthChecking}
          retrying={retryingConnection}
          onRefreshHealth={() => onRefreshHealth?.()}
          onRetryConnection={() => onRetryConnection?.()}
          onSignInAgain={onSignInAgain}
        />
      )}

      {/* Executive Command Header */}
      <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-[#57626c]">
              <span className="font-semibold text-[#00749c]">
                5-in-1 Growth &amp; Search Council
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {report?.modelUsed || 'Python 3.11 + C++17 + Gemini AI'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {report
                  ? report.ukTimestampLabel
                  : 'Europe/London Daily Scheduler Ready'}
              </span>
            </div>
            <h2 className="text-xl font-semibold tracking-tight text-[#003b4f] text-balance">
              {report
                ? report.headline
                : 'Daily Site, Competitor, UK Demand & AI Ranking Advisor'}
            </h2>
            <p className="text-sm text-[#57626c] max-w-3xl leading-relaxed">
              {report
                ? report.executiveSummary
                : 'Run your first full-site polyglot audit to benchmark all canonical routes, inspect top UK competitors’ HTML & Schema structures, analyse live first-party visitor telemetry, and generate a multi-engine ranking roadmap.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleDailyAuto}
              disabled={savingWatchlist || !snapshot}
              aria-pressed={Boolean(snapshot?.dailyAutoEnabled)}
              className={`inline-flex items-center gap-2 h-10 rounded-xl border px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-60 ${
                snapshot?.dailyAutoEnabled
                  ? 'border-[#0d653b]/30 bg-[#e7f7ef] text-[#0d653b]'
                  : 'border-[#dde6eb] bg-[#f7f9fa] text-[#57626c]'
              }`}
            >
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                Daily UK Auto-Audit:{' '}
                {snapshot?.dailyAutoEnabled ? 'On' : 'Off'}
              </span>
            </button>

            <button
              type="button"
              onClick={onRefresh}
              disabled={loading || runningAudit}
              className="inline-flex items-center gap-1.5 h-10 rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] px-3.5 text-xs font-semibold text-[#003b4f] whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={onRunDailyAudit}
              disabled={runningAudit}
              aria-busy={runningAudit}
              className="inline-flex items-center gap-2 h-10 rounded-xl bg-[#003b4f] hover:bg-[#00749c] text-white px-4 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-60"
            >
              {runningAudit ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {runningAudit
                  ? 'Auditing Site & Competitors…'
                  : 'Run Full Daily Audit'}
              </span>
            </button>
          </div>
        </div>

        {/* Status Warnings for Missing Gemini Key or Errors */}
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 flex items-center justify-between gap-3"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={onDismissError}
              className="font-semibold underline underline-offset-2 shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {report && report.geminiStatus !== 'connected' && (
          <div
            role="status"
            className="rounded-xl border border-[#e7cfa0] bg-[#fff9eb] px-4 py-3 text-xs text-[#694200] flex items-start gap-2.5"
          >
            <AlertTriangle
              className="h-4 w-4 text-[#8a5300] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-0.5">
              <p className="font-semibold text-[#694200]">
                {report.geminiStatus === 'key-missing'
                  ? 'Gemini API Key Required for Live Google Search Grounding & AI Synthesis'
                  : 'Gemini Live Step Returned an Upstream Notice'}
              </p>
              <p className="leading-relaxed">
                {report.geminiError ||
                  'Add GEMINI_API_KEY in Settings > Secrets to enable live UK demand grounding and multi-engine AI commentary.'}{' '}
                All Python 3.11 + C++17 quantitative scores below reflect real measured site HTML and telemetry data.
              </p>
            </div>
          </div>
        )}

        {report &&
          report.geminiStatus === 'connected' &&
          report.searchGroundingNotice && (
            <div
              role="status"
              className="rounded-xl bg-[#f7f9fa] px-4 py-2.5 text-xs text-[#57626c] leading-relaxed"
            >
              {report.searchGroundingNotice}
            </div>
          )}

        {(!report || !liveCompScan || !ukResearch || proposals.length === 0) && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl bg-[#eef8fc] px-4 py-3 text-xs text-[#003b4f] flex flex-wrap items-center justify-between gap-2"
          >
            <div className="inline-flex items-center gap-2 min-w-0">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#00749c] shrink-0" aria-hidden="true" />
              <span className="leading-relaxed">
                <span className="font-semibold">Preparing live AI Advisor data:</span>{' '}
                {[
                  report ? 'Site Audit ready' : 'Site Audit running',
                  liveCompScan ? 'Competitors ready' : 'Competitor Scan queued',
                  ukResearch ? 'UK Keywords ready' : 'UK & Surrey Research queued',
                  proposals.length > 0
                    ? `${proposals.length} proposals ready`
                    : 'Drafting proposals',
                ].join(' · ')}
              </span>
            </div>
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="font-semibold text-[#00749c] hover:text-[#003b4f] underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Check now
            </button>
          </div>
        )}
      </section>

      {/* Primary KPI Strip */}
      <section
        aria-label="Overall SEO, AI search, and UX scores"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <div className="rounded-2xl border border-[#dde6eb] bg-white p-5">
          <p className="text-xs font-semibold text-[#57626c]">Overall Health</p>
          <p
            className={`mt-2 text-3xl font-semibold font-mono tabular-nums ${
              quant ? scoreTone(quant.scores.overall) : 'text-[#003b4f]'
            }`}
          >
            {quant ? `${quant.scores.overall}/100` : '—'}
          </p>
          <p className="mt-1.5 text-xs text-[#57626c] font-mono tabular-nums">
            {quant
              ? `${quant.scores.pagesAudited} canonical routes audited`
              : 'Run audit to measure site'}
          </p>
        </div>

        <div className="rounded-2xl border border-[#dde6eb] bg-white p-5">
          <p className="text-xs font-semibold text-[#57626c]">
            Google &amp; Bing SEO
          </p>
          <p
            className={`mt-2 text-3xl font-semibold font-mono tabular-nums ${
              quant ? scoreTone(quant.scores.googleSeo) : 'text-[#003b4f]'
            }`}
          >
            {quant ? `${quant.scores.googleSeo}/100` : '—'}
          </p>
          <p className="mt-1.5 text-xs text-[#57626c] font-mono tabular-nums">
            {quant
              ? `Avg ${quant.scores.averageWordCount} words · Cosine ${(
                  quant.ownVsCompetitorCosine * 100
                ).toFixed(0)}%`
              : 'Title, H1/H2 & Schema scoring'}
          </p>
        </div>

        <div className="rounded-2xl border border-[#dde6eb] bg-white p-5">
          <p className="text-xs font-semibold text-[#57626c]">
            AI / LLM Citability
          </p>
          <p
            className={`mt-2 text-3xl font-semibold font-mono tabular-nums ${
              quant ? scoreTone(quant.scores.aiLlmRank) : 'text-[#003b4f]'
            }`}
          >
            {quant ? `${quant.scores.aiLlmRank}/100` : '—'}
          </p>
          <p className="mt-1.5 text-xs text-[#57626c]">
            ChatGPT · Perplexity · Gemini · Claude
          </p>
        </div>

        <div className="rounded-2xl border border-[#dde6eb] bg-white p-5">
          <p className="text-xs font-semibold text-[#57626c]">
            UX &amp; Core Web Vitals
          </p>
          <p
            className={`mt-2 text-3xl font-semibold font-mono tabular-nums ${
              quant ? scoreTone(quant.scores.uxAndWebVitals) : 'text-[#003b4f]'
            }`}
          >
            {quant ? `${quant.scores.uxAndWebVitals}/100` : '—'}
          </p>
          <p className="mt-1.5 text-xs text-[#57626c] font-mono tabular-nums">
            {telemetry
              ? `${telemetry.totalViews} views · ${
                  telemetry.lcpP75Ms !== null
                    ? `LCP ${(telemetry.lcpP75Ms / 1000).toFixed(2)}s`
                    : 'LCP sampling'
                }${telemetry.clsP75 !== null ? ` · CLS ${telemetry.clsP75}` : ''}`
              : 'First-party telemetry'}
          </p>
        </div>
      </section>

      {/* Workspace Sub-Navigation Tabs — single-line horizontal scroll on narrow screens */}
      <div className="overflow-x-auto pb-1 -mx-1 px-1">
        <div
          role="tablist"
          aria-label="AI Advisor modules"
          className="inline-flex flex-nowrap items-center gap-1 rounded-xl border border-[#dde6eb] bg-white p-1.5 min-w-max"
        >
          {(
            [
              {
                id: 'platform',
                label: 'Control Centre',
                icon: Brain,
                count: platformSnapshot?.controlCentre?.summary?.totalDiscovered || undefined,
              },
              {
                id: 'queue',
                label: 'Approvals & Execution',
                icon: CheckCircle2,
                count: pendingProposalsCount > 0 ? pendingProposalsCount : undefined,
              },
              { id: 'council', label: 'Council & UK Demand', icon: Users },
              {
                id: 'competitors',
                label: 'Competitors',
                icon: Radar,
                count: liveCompScan?.agenciesReachable || undefined,
              },
              {
                id: 'ukLocal',
                label: 'UK & Surrey Keywords',
                icon: MapPin,
                count: ukResearch?.regionalSearchQueries?.length || undefined,
              },
              { id: 'blogPlan', label: 'Blog Plan', icon: BookOpen },
              { id: 'pages', label: '31-Page Matrix', icon: FileSearch },
              {
                id: 'strategy',
                label: 'Content Strategy',
                icon: Target,
                count: snapshot?.contentStrategy?.counts?.contentOpportunities || undefined,
              },
              {
                id: 'conversion',
                label: 'Conversion & Leads',
                icon: Users,
                count:
                  snapshot?.conversionIntelligence?.leadPipeline?.overdueFollowUps ||
                  snapshot?.conversionIntelligence?.recommendations?.length ||
                  undefined,
              },
              {
                id: 'bi',
                label: 'Business Intelligence',
                icon: BarChart3,
                count:
                  snapshot?.businessIntelligence?.recommendations?.filter(
                    (r) => !r.alreadyInQueue
                  ).length || undefined,
              },
              {
                id: 'performance',
                label: 'Performance & GSC',
                icon: TrendingUp,
              },
              {
                id: 'automation',
                label: 'Automation & Logs',
                icon: Clock,
                count: snapshot?.automationJobs?.filter((j) => j.status === 'failed').length || undefined,
              },
              { id: 'ask', label: 'Ask Advisor', icon: MessageSquare },
            ] as Array<{
              id: AdvisorSubTab;
              label: string;
              icon: typeof Users;
              count?: number;
            }>
          ).map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#003b4f] text-white'
                    : 'text-[#57626c] hover:text-[#003b4f] hover:bg-[#f7f9fa]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && tab.count > 0 && (
                  <span
                    className={`font-mono tabular-nums text-[11px] leading-none ${
                      active ? 'text-[#9bdcf1]' : 'text-[#00749c]'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* SUB-TAB 0: Ready Approvals Queue, Clear Plain-English Advice, Activity Log & Report History */}
      {subTab === 'queue' && (
        <div className="space-y-6">
          {/* Plain-English What Needs Doing Summary (SEO + Blogs + Visitor Telemetry) */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-2.5 flex flex-col justify-between">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#00749c]">
                  <span className="font-semibold">1. SEO Work Needed</span>
                  <span>
                    {proposals.filter((p) => p.kind === 'seo' && p.status === 'pending').length}{' '}
                    ready
                  </span>
                </div>
                <p className="text-sm font-semibold text-[#003b4f]">
                  {quant && quant.weakestPages.length > 0
                    ? `${quant.weakestPages[0].routePath} (${quant.weakestPages[0].seoScore}/100 SEO)`
                    : 'Run audit to rank weak routes'}
                </p>
                <p className="text-xs text-[#57626c] leading-relaxed">
                  {quant && quant.weakestPages.length > 0
                    ? quant.weakestPages[0].issues[0] ||
                      'Upgrade meta title, meta description, H1 entity keywords & Schema.'
                    : 'Python + C++ inspects all 31 routes and drafts ready SEO titles and meta descriptions.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectAdminTab('seo')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#00749c] hover:text-[#003b4f] cursor-pointer w-fit"
              >
                <span>Open SEO &amp; Metadata</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-2.5 flex flex-col justify-between">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#00749c]">
                  <span className="font-semibold">2. Blogs to Publish</span>
                  <span>
                    {proposals.filter((p) => p.kind === 'blog' && p.status === 'pending').length}{' '}
                    waiting
                  </span>
                </div>
                <p className="text-sm font-semibold text-[#003b4f]">
                  {proposals.find((p) => p.kind === 'blog' && p.status === 'pending')?.blogDraft
                    ?.title ||
                    report?.blogContentPlan[0]?.title ||
                    'Auto-drafting competitor-beating UK guides'}
                </p>
                <p className="text-xs text-[#57626c] leading-relaxed">
                  {report?.blogContentPlan[0]?.whyDemandNow ||
                    'AI Advisor writes 100%-complete UK blog articles targeting competitor keyword gaps and waits for your publish approval.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectAdminTab('guides')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#00749c] hover:text-[#003b4f] cursor-pointer w-fit"
              >
                <span>Open Blog &amp; Guides</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-2.5 flex flex-col justify-between">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#00749c]">
                  <span className="font-semibold">3. Visitor &amp; UX Activity</span>
                  <span className="tabular-nums">{telemetry?.totalViews ?? 0} views</span>
                </div>
                <p className="text-sm font-semibold text-[#003b4f]">
                  {telemetry && telemetry.topRoutes.length > 0
                    ? `Top route: ${telemetry.topRoutes[0].path} (${telemetry.topRoutes[0].views} views)`
                    : 'Telemetry listening across all UK routes'}
                </p>
                <p className="text-xs text-[#57626c] leading-relaxed">
                  {telemetry
                    ? `Mobile share ${telemetry.mobileSharePct}% · ${
                        telemetry.lcpP75Ms !== null
                          ? `LCP ${(telemetry.lcpP75Ms / 1000).toFixed(2)}s`
                          : 'Sampling Core Web Vitals'
                      } · ${telemetry.topCarebotTopics.length} CareBot visitor topics tracked.`
                    : 'Tracks route views, scroll depth, CTAs, and CareBot topics.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSubTab('council')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#00749c] hover:text-[#003b4f] cursor-pointer w-fit"
              >
                <span>Inspect Council &amp; Telemetry</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </section>

          {/* Automated Work Pattern Generator Bar */}
          <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-[#003b4f]">
                  Automated Work Queue — Modify &amp; Approve Before Publishing
                </h3>
                <p className="text-xs text-[#57626c] mt-0.5">
                  Every audit, UK competitor scan, and keyword run automatically drafts publish-ready blog posts, SEO metadata fixes, and UX tasks below with clear proof of who advised them and why.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onScanCompetitors}
                  disabled={scanningCompetitors}
                  className="inline-flex items-center gap-1.5 h-9 rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] px-3 text-xs font-semibold text-[#003b4f] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                >
                  {scanningCompetitors ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Radar className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                  )}
                  <span>Scan Competitors</span>
                </button>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (generatingProposals) return;
                void onGenerateProposals(customProposalTopic.trim() || undefined).then(() => {
                  setCustomProposalTopic('');
                  setProposalStatusFilter('pending');
                });
              }}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="text"
                maxLength={160}
                aria-label="Custom topic for competitor-beating blog draft (optional)"
                value={customProposalTopic}
                onChange={(e) => setCustomProposalTopic(e.target.value)}
                placeholder="Optional topic (e.g. WooCommerce HPOS Speed Guide Surrey) — or leave blank to auto-pick top gap"
                className="flex-1 rounded-xl border border-[#ccd9e0] bg-white px-3.5 py-2.5 text-sm text-[#003b4f] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20"
              />
              <button
                type="submit"
                disabled={generatingProposals}
                className="inline-flex items-center justify-center gap-1.5 h-10 rounded-xl bg-[#00749c] hover:bg-[#003b4f] disabled:opacity-60 text-white px-4 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                {generatingProposals ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>
                  {generatingProposals
                    ? 'Preparing Full Drafts…'
                    : 'Auto-Create Competitor-Beating Blog & SEO Work'}
                </span>
              </button>
            </form>

            {/* Filter Bar */}
            <div className="space-y-2.5 pt-2 border-t border-[#e9eff2]">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    {
                      id: 'new',
                      label: `New (${proposals.filter((p) => normalizeStatus(p.status) === 'new').length})`,
                    },
                    {
                      id: 'pending',
                      label: `Pending (${proposals.filter((p) => normalizeStatus(p.status) === 'pending').length})`,
                    },
                    {
                      id: 'approved',
                      label: `Approved (${proposals.filter((p) => normalizeStatus(p.status) === 'approved').length})`,
                    },
                    {
                      id: 'in_progress',
                      label: `In Progress (${proposals.filter((p) => normalizeStatus(p.status) === 'in_progress').length})`,
                    },
                    {
                      id: 'completed',
                      label: `Completed (${proposals.filter((p) => normalizeStatus(p.status) === 'completed').length})`,
                    },
                    {
                      id: 'failed',
                      label: `Failed (${proposals.filter((p) => normalizeStatus(p.status) === 'failed').length})`,
                    },
                    {
                      id: 'rejected',
                      label: `Rejected (${proposals.filter((p) => normalizeStatus(p.status) === 'rejected').length})`,
                    },
                    { id: 'all', label: `All (${proposals.length})` },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setProposalStatusFilter(st.id)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      proposalStatusFilter === st.id
                        ? 'bg-[#003b4f] text-white'
                        : 'bg-[#f7f9fa] text-[#57626c] hover:text-[#003b4f]'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: 'All Types' },
                      { id: 'blog', label: 'Ready Blogs' },
                      { id: 'seo', label: 'SEO Fixes' },
                      { id: 'improvement', label: 'UX & Code' },
                    ] as const
                  ).map((kd) => (
                    <button
                      key={kd.id}
                      type="button"
                      onClick={() => setProposalKindFilter(kd.id)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                        proposalKindFilter === kd.id
                          ? 'border-[#00749c] bg-[#eef8fc] text-[#003b4f]'
                          : 'border-[#dde6eb] bg-white text-[#57626c]'
                      }`}
                    >
                      {kd.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      'all',
                      'SEO',
                      'Content',
                      'Technical SEO',
                      'Performance',
                      'UX',
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setProposalCategoryFilter(cat)}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                        proposalCategoryFilter === cat
                          ? 'border-[#003b4f] bg-[#003b4f] text-white'
                          : 'border-[#e9eff2] bg-[#f7f9fa] text-[#57626c] hover:text-[#003b4f]'
                      }`}
                    >
                      {cat === 'all' ? 'All Categories' : cat}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Proposals List */}
            {filteredProposals.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#ccd9e0] bg-[#f7f9fa] p-6 text-center space-y-3">
                <p className="text-sm text-[#57626c]">
                  {proposals.length === 0
                    ? 'Preparing automated competitor-beating blog posts and SEO recommendations from your live site audit. Click above to generate immediately.'
                    : 'No proposals match this filter. Switch to "All" or generate a new competitor-beating blog draft.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#e9eff2] border-t border-[#e9eff2]">
                {filteredProposals.map((proposal) => {
                  const isBusy = busyProposalId === proposal.id;
                  const isEditing = editingProposalId === proposal.id;
                  const blogExpanded = Boolean(expandedBlogIds[proposal.id]);
                  const historyExpanded = Boolean(expandedHistoryIds[proposal.id]);
                  const normStatus = normalizeStatus(proposal.status);
                  const kindLabel =
                    proposal.kind === 'blog'
                      ? 'Blog Post'
                      : proposal.kind === 'seo'
                        ? 'SEO Upgrade'
                        : 'UX & Code Task';
                  const statusLabelMap: Record<Exclude<AdvisorProposalStatus, 'dismissed'>, string> = {
                    new: 'New',
                    pending: 'Pending Approval',
                    approved: 'Approved (Ready to Execute)',
                    in_progress: 'In Progress',
                    completed: 'Completed',
                    failed: 'Execution Failed',
                    rejected: 'Rejected',
                  };
                  const statusColorMap: Record<Exclude<AdvisorProposalStatus, 'dismissed'>, string> = {
                    new: 'text-[#00749c]',
                    pending: 'text-[#8a5300]',
                    approved: 'text-[#00749c]',
                    in_progress: 'text-[#00749c]',
                    completed: 'text-[#0d653b]',
                    failed: 'text-[#b91c1c]',
                    rejected: 'text-[#57626c]',
                  };
                  const isOverwriteProtected = Boolean(
                    proposal.kind === 'blog' &&
                      proposal.blogDraft &&
                      (proposal.blogDraft.overwriteProtected ||
                        builtInBlogSlugs.includes(proposal.blogDraft.slug))
                  );
                  const isLocked = normStatus === 'completed' || normStatus === 'in_progress';

                  return (
                    <article
                      key={proposal.id}
                      className="py-5 first:pt-4 last:pb-1 space-y-3.5"
                    >
                      {/* Clean Unboxed Metadata Header */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono min-w-0">
                          <span className="font-semibold text-[#003b4f]">
                            {kindLabel}
                          </span>
                          <span aria-hidden="true" className="text-[#ccd9e0]">·</span>
                          <span className="text-[#00749c] font-semibold">
                            {proposal.category || 'SEO'}
                          </span>
                          <span aria-hidden="true" className="text-[#ccd9e0]">·</span>
                          <span className={`font-semibold uppercase ${priorityTone(proposal.priority)}`}>
                            {proposal.priority}
                          </span>
                          {proposal.potentialImpact && (
                            <>
                              <span aria-hidden="true" className="text-[#ccd9e0]">·</span>
                              <span className="text-[#57626c]">
                                Impact: {proposal.potentialImpact}
                              </span>
                            </>
                          )}
                          <span aria-hidden="true" className="text-[#ccd9e0]">·</span>
                          <span className={`font-semibold ${statusColorMap[normStatus]}`}>
                            {statusLabelMap[normStatus]}
                          </span>
                          <span aria-hidden="true" className="text-[#ccd9e0]">·</span>
                          <span className="text-[#57626c] tabular-nums">
                            {new Date(proposal.updatedAtIso).toLocaleString('en-GB', {
                              dateStyle: 'short',
                              timeStyle: 'short',
                            })}
                          </span>
                        </div>

                        {proposal.publishedUrl && (
                          <a
                            href={proposal.publishedUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0d653b] hover:underline whitespace-nowrap shrink-0"
                          >
                            <span>View Live: {proposal.publishedUrl}</span>
                            <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                          </a>
                        )}
                      </div>

                      {/* Duplicate / Overwrite / Execution Error Alerts */}
                      {proposal.duplicateWarning && (
                        <div className="rounded-xl bg-[#fdf6ea] border border-[#efd9b2] px-3.5 py-2 text-xs text-[#8a5300] flex items-center gap-2">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Duplicate warning: {proposal.duplicateWarning}</span>
                        </div>
                      )}
                      {isOverwriteProtected && (
                        <div className="rounded-xl bg-[#fdf6ea] border border-[#efd9b2] px-3.5 py-2 text-xs text-[#8a5300] flex items-start gap-2">
                          <ShieldAlert className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>
                            Built-in Markdown guide protection: <span className="font-mono">/blog/{proposal.blogDraft?.slug}/</span> matches one of the 12 core guides in <span className="font-mono">/content/blog/</span>. Overwriting is blocked unless you explicitly confirm below.
                          </span>
                        </div>
                      )}
                      {normStatus === 'failed' && proposal.executionError && (
                        <div className="rounded-xl bg-red-50 border border-[#e3d2d2] px-3.5 py-2 text-xs text-[#b91c1c] flex items-start gap-2">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>
                            Execution failed (retries: {proposal.executionRetries ?? 0}):{' '}
                            {proposal.executionError}
                          </span>
                        </div>
                      )}

                      {/* Flat Tonal Provenance Strip: Who Advised + Why + Evidence + Actors */}
                      <div className="rounded-xl bg-[#f4f8fa] px-4 py-3 space-y-1.5 text-xs">
                        <p className="text-[#003b4f]">
                          <span className="font-semibold">Advised by </span>
                          <span className="font-mono text-[#00749c]">{proposal.advisedBy}</span>
                          {proposal.competitorReference && (
                            <span className="text-[#57626c]">
                              {' '}
                              · Target competitor:{' '}
                              <span className="font-mono">{proposal.competitorReference}</span>
                            </span>
                          )}
                        </p>
                        <p className="text-[#2e2e2e] leading-relaxed">
                          <span className="font-semibold text-[#003b4f]">Why: </span>
                          {proposal.whyRecommended}
                        </p>
                        {proposal.supportingEvidence && proposal.supportingEvidence.length > 0 && (
                          <ul className="text-[#57626c] space-y-0.5 pl-3 list-disc">
                            {proposal.supportingEvidence.slice(0, 4).map((ev, i) => (
                              <li key={i}>{ev}</li>
                            ))}
                          </ul>
                        )}
                        {(proposal.verifiedFacts?.length || proposal.aiSuggestions?.length) ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1 text-[11px]">
                            {proposal.verifiedFacts && proposal.verifiedFacts.length > 0 && (
                              <div className="rounded-lg bg-white border border-[#e9eff2] p-2.5 space-y-1">
                                <p className="font-semibold text-[#0d653b]">Verified Facts</p>
                                <ul className="space-y-0.5 text-[#57626c] list-disc pl-3">
                                  {proposal.verifiedFacts.slice(0, 3).map((fact, idx) => (
                                    <li key={idx}>{fact}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                            {proposal.aiSuggestions && proposal.aiSuggestions.length > 0 && (
                              <div className="rounded-lg bg-white border border-[#e9eff2] p-2.5 space-y-1">
                                <p className="font-semibold text-[#00749c]">AI Suggestions</p>
                                <ul className="space-y-0.5 text-[#2e2e2e] list-disc pl-3">
                                  {proposal.aiSuggestions.slice(0, 3).map((sug, idx) => (
                                    <li key={idx}>{sug}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        ) : null}
                        {(proposal.expectedBenefits || proposal.limitations || proposal.previouslyCompletedContext) && (
                          <div className="space-y-1 text-[11px] text-[#57626c]">
                            {proposal.expectedBenefits && (
                              <p>
                                <span className="font-semibold text-[#003b4f]">Expected Benefit: </span>
                                {proposal.expectedBenefits}
                              </p>
                            )}
                            {proposal.limitations && (
                              <p>
                                <span className="font-semibold text-[#8a5300]">Limitations: </span>
                                {proposal.limitations}
                              </p>
                            )}
                            {proposal.previouslyCompletedContext && (
                              <p className="font-medium text-[#8a5300]">
                                {proposal.previouslyCompletedContext}
                              </p>
                            )}
                          </div>
                        )}
                        {proposal.targetKeywords.length > 0 && (
                          <p className="text-[#57626c] font-mono">
                            Keywords: {proposal.targetKeywords.join(' · ')}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-[#57626c]">
                          {proposal.approvedBy && (
                            <span>
                              Approved by {proposal.approvedBy} ({proposal.approvedAtIso ? new Date(proposal.approvedAtIso).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' }) : '—'})
                            </span>
                          )}
                          {proposal.rejectedBy && (
                            <span>
                              Rejected by {proposal.rejectedBy}
                            </span>
                          )}
                          {proposal.executedBy && (
                            <span className="text-[#0d653b]">
                              Executed by {proposal.executedBy} ({proposal.executedAtIso ? new Date(proposal.executedAtIso).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' }) : '—'})
                            </span>
                          )}
                        </div>
                        {proposal.decisionNote && (
                          <p className={normStatus === 'rejected' ? 'text-[#b91c1c] font-semibold' : 'text-[#0d653b] font-semibold'}>
                            {proposal.decisionNote}
                          </p>
                        )}

                        {proposal.approvalHistory && proposal.approvalHistory.length > 0 && (
                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedHistoryIds((prev) => ({
                                  ...prev,
                                  [proposal.id]: !historyExpanded,
                                }))
                              }
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#00749c] hover:text-[#003b4f] cursor-pointer"
                            >
                              <History className="h-3 w-3" aria-hidden="true" />
                              <span>
                                {historyExpanded
                                  ? 'Hide Approval History'
                                  : `Approval History (${proposal.approvalHistory.length})`}
                              </span>
                            </button>
                            {historyExpanded && (
                              <ul className="mt-1.5 space-y-1 border-t border-[#dde6eb] pt-1.5 font-mono text-[11px] text-[#57626c]">
                                {proposal.approvalHistory.map((h) => (
                                  <li key={h.id}>
                                    <span className="text-[#003b4f] font-semibold">{h.action}</span>
                                    {' · '}
                                    <span>{h.actor}</span>
                                    {' · '}
                                    <span>
                                      {new Date(h.timestampIso).toLocaleString('en-GB', {
                                        dateStyle: 'short',
                                        timeStyle: 'short',
                                      })}
                                    </span>
                                    {h.note ? ` — ${h.note}` : ''}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        )}
                      </div>

                      {/* BLOG PROPOSAL BODY */}
                      {proposal.kind === 'blog' && proposal.blogDraft && (
                        isEditing && blogEditDraft ? (
                          <div className="space-y-3 border-t border-[#e9eff2] pt-3 text-xs">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <div className="space-y-1">
                                <label className="font-semibold text-[#003b4f]">Article Title</label>
                                <input
                                  type="text"
                                  value={blogEditDraft.title}
                                  onChange={(e) =>
                                    setBlogEditDraft({ ...blogEditDraft, title: e.target.value })
                                  }
                                  className="w-full rounded-xl border border-[#ccd9e0] bg-white px-3 py-2 text-sm text-[#003b4f]"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="font-semibold text-[#003b4f]">
                                  Meta Title ({blogEditDraft.metaTitle.length}/60 recommended)
                                </label>
                                <input
                                  type="text"
                                  value={blogEditDraft.metaTitle}
                                  onChange={(e) =>
                                    setBlogEditDraft({ ...blogEditDraft, metaTitle: e.target.value })
                                  }
                                  className="w-full rounded-xl border border-[#ccd9e0] bg-white px-3 py-2 text-sm text-[#003b4f]"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="font-semibold text-[#003b4f]">URL Slug (/blog/…/)</label>
                                <input
                                  type="text"
                                  value={blogEditDraft.slug}
                                  onChange={(e) =>
                                    setBlogEditDraft({ ...blogEditDraft, slug: e.target.value })
                                  }
                                  className="w-full rounded-xl border border-[#ccd9e0] bg-white px-3 py-2 text-sm font-mono text-[#003b4f]"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="font-semibold text-[#003b4f]">Category &amp; Reading Time</label>
                                <div className="grid grid-cols-2 gap-2">
                                  <input
                                    type="text"
                                    value={blogEditDraft.category}
                                    onChange={(e) =>
                                      setBlogEditDraft({ ...blogEditDraft, category: e.target.value })
                                    }
                                    className="w-full rounded-xl border border-[#ccd9e0] bg-white px-3 py-2 text-sm text-[#003b4f]"
                                  />
                                  <input
                                    type="text"
                                    value={blogEditDraft.readingTime}
                                    onChange={(e) =>
                                      setBlogEditDraft({
                                        ...blogEditDraft,
                                        readingTime: e.target.value,
                                      })
                                    }
                                    className="w-full rounded-xl border border-[#ccd9e0] bg-white px-3 py-2 text-sm text-[#003b4f]"
                                  />
                                </div>
                              </div>
                            </div>
                            <div className="space-y-1">
                              <label className="font-semibold text-[#003b4f]">
                                Meta Description ({blogEditDraft.description.length}/155 recommended)
                              </label>
                              <textarea
                                rows={2}
                                value={blogEditDraft.description}
                                onChange={(e) =>
                                  setBlogEditDraft({ ...blogEditDraft, description: e.target.value })
                                }
                                className="w-full rounded-xl border border-[#ccd9e0] bg-white px-3 py-2 text-sm text-[#003b4f]"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="font-semibold text-[#003b4f]">
                                AI Overview / Answer-First Summary
                              </label>
                              <textarea
                                rows={2}
                                value={blogEditDraft.summaryAnswer}
                                onChange={(e) =>
                                  setBlogEditDraft({
                                    ...blogEditDraft,
                                    summaryAnswer: e.target.value,
                                  })
                                }
                                className="w-full rounded-xl border border-[#ccd9e0] bg-white px-3 py-2 text-sm text-[#003b4f]"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="font-semibold text-[#003b4f]">
                                Complete Article Markdown Body
                              </label>
                              <textarea
                                rows={12}
                                value={blogEditDraft.bodyMarkdown}
                                onChange={(e) =>
                                  setBlogEditDraft({
                                    ...blogEditDraft,
                                    bodyMarkdown: e.target.value,
                                  })
                                }
                                className="w-full rounded-xl border border-[#ccd9e0] bg-white px-3 py-2.5 text-xs font-mono text-[#003b4f]"
                              />
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleSaveInlineEdit(proposal)}
                                className="inline-flex items-center gap-1.5 h-9 rounded-xl bg-[#003b4f] hover:bg-[#00749c] text-white px-4 text-xs font-semibold cursor-pointer disabled:opacity-60"
                              >
                                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Save Modifications</span>
                              </button>
                              <button
                                type="button"
                                onClick={cancelEditProposal}
                                className="inline-flex items-center gap-1.5 h-9 rounded-xl border border-[#ccd9e0] bg-white px-3.5 text-xs font-semibold text-[#57626c] cursor-pointer"
                              >
                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Cancel</span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            <div className="space-y-1">
                              <p className="text-xs font-mono text-[#00749c]">
                                /blog/{proposal.blogDraft.slug}/ · {proposal.blogDraft.category} ·{' '}
                                {proposal.blogDraft.readingTime} ·{' '}
                                {proposal.blogDraft.bodyMarkdown.split(/\s+/).filter(Boolean).length}{' '}
                                words · CTA link: {proposal.blogDraft.relatedServicePath}
                              </p>
                              <h4 className="text-base font-semibold text-[#003b4f]">
                                {proposal.blogDraft.title}
                              </h4>
                              <p className="text-xs text-[#57626c]">
                                <span className="font-semibold text-[#003b4f]">SEO Meta Title: </span>
                                {proposal.blogDraft.metaTitle} ({proposal.blogDraft.metaTitle.length} chars) ·{' '}
                                <span className="font-semibold text-[#003b4f]">Description: </span>
                                {proposal.blogDraft.description}
                              </p>
                              <p className="text-sm text-[#2e2e2e] leading-relaxed pt-1">
                                <span className="font-semibold text-[#003b4f]">Quick Answer: </span>
                                {proposal.blogDraft.summaryAnswer}
                              </p>
                            </div>

                            {blogExpanded && (
                              <div className="rounded-xl bg-[#f7f9fa] p-4 max-h-96 overflow-y-auto text-sm text-[#2e2e2e] whitespace-pre-wrap leading-relaxed max-w-4xl">
                                {proposal.blogDraft.bodyMarkdown}
                              </div>
                            )}

                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedBlogIds((prev) => ({
                                    ...prev,
                                    [proposal.id]: !blogExpanded,
                                  }))
                                }
                                className="inline-flex items-center gap-1.5 h-9 rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] px-3 text-xs font-semibold text-[#003b4f] whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <BookOpen className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                                <span>{blogExpanded ? 'Hide Full Article' : 'Read Full Article'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => beginEditProposal(proposal)}
                                className="inline-flex items-center gap-1.5 h-9 rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] px-3 text-xs font-semibold text-[#003b4f] whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <Edit3 className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                                <span>Modify Draft</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  const bd = proposal.blogDraft!;
                                  onCreateBlogDraft({
                                    title: bd.title,
                                    slugSuggestion: bd.slug,
                                    targetKeywords: proposal.targetKeywords,
                                    whyDemandNow: proposal.whyRecommended,
                                    recommendedH2s: [],
                                    faqQuestions: [],
                                    internalLinkTarget: bd.relatedServicePath,
                                    metaTitle: bd.metaTitle,
                                    description: bd.description,
                                    summaryAnswer: bd.summaryAnswer,
                                    category: bd.category,
                                    readingTime: bd.readingTime,
                                    author: bd.author,
                                    relatedServiceLabel: bd.relatedServiceLabel,
                                    bodyMarkdown: bd.bodyMarkdown,
                                  });
                                }}
                                className="inline-flex items-center gap-1.5 h-9 rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] px-3 text-xs font-semibold text-[#003b4f] whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                  <ArrowRight className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                                  <span>Open Full Editor</span>
                                </button>

                                {proposal.blogDraft.focusKeywords && proposal.blogDraft.focusKeywords.length > 0 && (
                                  <span className="text-[11px] font-mono text-[#57626c]">
                                    Focus: {proposal.blogDraft.focusKeywords.join(', ')}
                                  </span>
                                )}
                              </div>

                              {/* Separated Human Approval & Execution Bar */}
                              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#e9eff2]">
                                {!isLocked && (normStatus === 'new' || normStatus === 'rejected') && onTransitionProposalStatus && (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void onTransitionProposalStatus(proposal.id, 'pending')}
                                    className="inline-flex items-center gap-1.5 h-9 rounded-xl border border-[#00749c] bg-[#eef8fc] px-3.5 text-xs font-semibold text-[#003b4f] cursor-pointer disabled:opacity-60"
                                  >
                                    <span>Submit for Review</span>
                                  </button>
                                )}

                                {!isLocked && (normStatus === 'new' || normStatus === 'pending' || normStatus === 'rejected') && (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void onApproveProposal(proposal.id)}
                                    className="inline-flex items-center gap-1.5 h-9 rounded-xl bg-[#00749c] hover:bg-[#003b4f] disabled:opacity-60 text-white px-4 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                                  >
                                    {isBusy ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                    ) : (
                                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                    )}
                                    <span>Approve Proposal</span>
                                  </button>
                                )}

                                {normStatus === 'approved' && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => {
                                        setConfirmExecuteId(proposal.id);
                                        setConfirmExecuteBlogMode('published');
                                      }}
                                      className="inline-flex items-center gap-1.5 h-9 rounded-xl bg-[#0d653b] hover:bg-[#094e2d] disabled:opacity-60 text-white px-4 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                                    >
                                      <span>Execute: Publish Live…</span>
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => {
                                        setConfirmExecuteId(proposal.id);
                                        setConfirmExecuteBlogMode('draft');
                                      }}
                                      className="inline-flex items-center gap-1.5 h-9 rounded-xl border border-[#00749c] bg-[#eef8fc] hover:bg-[#dff1f9] disabled:opacity-60 text-[#003b4f] px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                                    >
                                      <span>Execute: Save as Draft…</span>
                                    </button>
                                  </>
                                )}

                                {normStatus === 'failed' && onRetryProposal && (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() =>
                                      void onRetryProposal(proposal.id, {
                                        blogStatus: 'draft',
                                        allowOverwriteBuiltIn: Boolean(allowOverwriteBuiltInMap[proposal.id]),
                                      })
                                    }
                                    className="inline-flex items-center gap-1.5 h-9 rounded-xl bg-[#8a5300] hover:bg-[#694200] text-white px-3.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
                                  >
                                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Retry Execution</span>
                                  </button>
                                )}

                                {!isLocked && normStatus !== 'rejected' && (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => {
                                      setRejectingId(proposal.id);
                                      setRejectReasonInput('');
                                    }}
                                    className="inline-flex items-center gap-1 h-9 rounded-xl border border-[#e3d2d2] bg-white hover:bg-red-50 px-3 text-xs font-semibold text-[#b91c1c] whitespace-nowrap shrink-0 cursor-pointer"
                                  >
                                    <span>Reject</span>
                                  </button>
                                )}
                              </div>

                              {/* Inline Execution Confirmation (no window.confirm) */}
                              {confirmExecuteId === proposal.id && (
                                <div className="rounded-xl border border-[#0d653b]/40 bg-[#eef8f3] p-3.5 space-y-2.5 text-xs">
                                  <p className="font-semibold text-[#003b4f]">
                                    Confirm Execution:{' '}
                                    {confirmExecuteBlogMode === 'published'
                                      ? `Publish live to /blog/${proposal.blogDraft.slug}/`
                                      : `Save "${proposal.blogDraft.title}" as draft`}
                                  </p>
                                  {isOverwriteProtected && (
                                    <label className="flex items-center gap-2 text-[#8a5300] cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={Boolean(allowOverwriteBuiltInMap[proposal.id])}
                                        onChange={(e) =>
                                          setAllowOverwriteBuiltInMap((prev) => ({
                                            ...prev,
                                            [proposal.id]: e.target.checked,
                                          }))
                                        }
                                        className="accent-[#8a5300]"
                                      />
                                      <span>
                                        I confirm overwriting built-in Markdown guide <span className="font-mono">{proposal.blogDraft.slug}</span>.
                                      </span>
                                    </label>
                                  )}
                                  <div className="flex flex-wrap items-center gap-2">
                                    <button
                                      type="button"
                                      disabled={
                                        isBusy ||
                                        (isOverwriteProtected && !allowOverwriteBuiltInMap[proposal.id])
                                      }
                                      onClick={() => {
                                        const run = onExecuteProposal
                                          ? onExecuteProposal(proposal.id, {
                                              confirmExecution: true,
                                              blogStatus: confirmExecuteBlogMode,
                                              allowOverwriteBuiltIn: Boolean(allowOverwriteBuiltInMap[proposal.id]),
                                            })
                                          : onApproveProposal(proposal.id, {
                                              blogStatus: confirmExecuteBlogMode,
                                              executeImmediately: true,
                                              confirmExecution: true,
                                              allowOverwriteBuiltIn: Boolean(allowOverwriteBuiltInMap[proposal.id]),
                                            });
                                        void run.finally(() => setConfirmExecuteId(null));
                                      }}
                                      className="inline-flex items-center gap-1.5 h-8 rounded-lg bg-[#0d653b] hover:bg-[#094e2d] disabled:opacity-50 text-white px-3.5 font-semibold cursor-pointer"
                                    >
                                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                      <span>Confirm &amp; Execute</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmExecuteId(null)}
                                      className="h-8 rounded-lg border border-[#ccd9e0] bg-white px-3 font-semibold text-[#57626c] cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              )}

                              {/* Inline Rejection Input */}
                              {rejectingId === proposal.id && (
                                <div className="rounded-xl border border-[#e3d2d2] bg-red-50/50 p-3 flex flex-col sm:flex-row gap-2 text-xs">
                                  <input
                                    type="text"
                                    value={rejectReasonInput}
                                    onChange={(e) => setRejectReasonInput(e.target.value)}
                                    placeholder="Optional rejection reason (recorded in approval history)"
                                    className="flex-1 rounded-lg border border-[#ccd9e0] bg-white px-3 py-1.5 text-[#003b4f]"
                                  />
                                  <div className="flex items-center gap-2 shrink-0">
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => {
                                        const fn = onRejectProposal || onDismissProposal;
                                        void fn(proposal.id, rejectReasonInput.trim() || undefined).finally(() => {
                                          setRejectingId(null);
                                          setRejectReasonInput('');
                                        });
                                      }}
                                      className="h-8 rounded-lg bg-[#b91c1c] text-white px-3 font-semibold cursor-pointer"
                                    >
                                      Confirm Reject
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setRejectingId(null)}
                                      className="h-8 rounded-lg border border-[#ccd9e0] bg-white px-3 font-semibold text-[#57626c] cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          )
                        )}

                      {/* SEO PROPOSAL BODY */}
                      {proposal.kind === 'seo' && proposal.seoDraft && (
                        isEditing && seoEditDraft ? (
                          <div className="space-y-3 border-t border-[#e9eff2] pt-3 text-xs">
                            <div className="space-y-1">
                              <label className="font-semibold text-[#003b4f]">
                                Proposed Meta Title ({seoEditDraft.metaTitle.length}/60 recommended)
                              </label>
                              <input
                                type="text"
                                value={seoEditDraft.metaTitle}
                                onChange={(e) =>
                                  setSeoEditDraft({ ...seoEditDraft, metaTitle: e.target.value })
                                }
                                className="w-full rounded-xl border border-[#ccd9e0] bg-white px-3 py-2 text-sm text-[#003b4f]"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="font-semibold text-[#003b4f]">
                                Proposed Meta Description ({seoEditDraft.metaDescription.length}/155 recommended)
                              </label>
                              <textarea
                                rows={2}
                                value={seoEditDraft.metaDescription}
                                onChange={(e) =>
                                  setSeoEditDraft({
                                    ...seoEditDraft,
                                    metaDescription: e.target.value,
                                  })
                                }
                                className="w-full rounded-xl border border-[#ccd9e0] bg-white px-3 py-2 text-sm text-[#003b4f]"
                              />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <div className="space-y-1">
                                <label className="font-semibold text-[#003b4f]">H1 Recommendation</label>
                                <input
                                  type="text"
                                  value={seoEditDraft.h1Recommendation}
                                  onChange={(e) =>
                                    setSeoEditDraft({
                                      ...seoEditDraft,
                                      h1Recommendation: e.target.value,
                                    })
                                  }
                                  className="w-full rounded-xl border border-[#ccd9e0] bg-white px-3 py-2 text-xs text-[#003b4f]"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="font-semibold text-[#003b4f]">Schema Target</label>
                                <input
                                  type="text"
                                  value={seoEditDraft.schemaRecommendation}
                                  onChange={(e) =>
                                    setSeoEditDraft({
                                      ...seoEditDraft,
                                      schemaRecommendation: e.target.value,
                                    })
                                  }
                                  className="w-full rounded-xl border border-[#ccd9e0] bg-white px-3 py-2 text-xs text-[#003b4f]"
                                />
                              </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <div className="space-y-1">
                                <label className="font-semibold text-[#003b4f]">
                                  Canonical URL (optional)
                                </label>
                                <input
                                  type="text"
                                  value={seoEditDraft.canonicalUrl || ''}
                                  onChange={(e) =>
                                    setSeoEditDraft({
                                      ...seoEditDraft,
                                      canonicalUrl: e.target.value,
                                    })
                                  }
                                  placeholder={`https://wpcarepoint.co.uk${seoEditDraft.routePath}`}
                                  className="w-full rounded-xl border border-[#ccd9e0] bg-white px-3 py-2 text-xs font-mono text-[#003b4f]"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="font-semibold text-[#003b4f]">
                                  Structured Data Type (optional)
                                </label>
                                <input
                                  type="text"
                                  value={seoEditDraft.structuredDataType || ''}
                                  onChange={(e) =>
                                    setSeoEditDraft({
                                      ...seoEditDraft,
                                      structuredDataType: e.target.value,
                                    })
                                  }
                                  placeholder="Service, FAQPage, LocalBusiness, Article…"
                                  className="w-full rounded-xl border border-[#ccd9e0] bg-white px-3 py-2 text-xs font-mono text-[#003b4f]"
                                />
                              </div>
                            </div>
                            <div className="space-y-1">
                              <label className="font-semibold text-[#003b4f]">
                                Content Optimisation Note (optional)
                              </label>
                              <textarea
                                rows={2}
                                value={seoEditDraft.contentOptimizationNote || ''}
                                onChange={(e) =>
                                  setSeoEditDraft({
                                    ...seoEditDraft,
                                    contentOptimizationNote: e.target.value,
                                  })
                                }
                                placeholder="Notes applied alongside metadata update…"
                                className="w-full rounded-xl border border-[#ccd9e0] bg-white px-3 py-2 text-xs text-[#003b4f]"
                              />
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleSaveInlineEdit(proposal)}
                                className="inline-flex items-center gap-1.5 h-9 rounded-xl bg-[#003b4f] hover:bg-[#00749c] text-white px-4 text-xs font-semibold cursor-pointer"
                              >
                                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Save SEO Modifications</span>
                              </button>
                              <button
                                type="button"
                                onClick={cancelEditProposal}
                                className="inline-flex items-center gap-1.5 h-9 rounded-xl border border-[#ccd9e0] bg-white px-3.5 text-xs font-semibold text-[#57626c] cursor-pointer"
                              >
                                <span>Cancel</span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            <p className="text-xs font-mono font-semibold text-[#00749c]">
                              Target Route: {proposal.seoDraft.routePath}
                              {proposal.seoDraft.canonicalUrl
                                ? ` · Canonical: ${proposal.seoDraft.canonicalUrl}`
                                : ''}
                            </p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                              <div className="rounded-xl bg-[#f7f9fa] p-3.5 space-y-1">
                                <p className="font-semibold text-[#57626c]">Current Live Title &amp; Meta</p>
                                <p className="font-semibold text-[#003b4f]">
                                  {proposal.seoDraft.currentTitle || '—'}
                                </p>
                                <p className="text-[#57626c] leading-relaxed">
                                  {proposal.seoDraft.currentDescription || 'Default route description'}
                                </p>
                              </div>
                              <div className="rounded-xl bg-[#eef8fc] p-3.5 space-y-1">
                                <p className="font-semibold text-[#00749c] tabular-nums">
                                  Proposed Upgrade ({proposal.seoDraft.metaTitle.length} chars ·{' '}
                                  {proposal.seoDraft.metaDescription.length} chars)
                                </p>
                                <p className="font-semibold text-[#003b4f]">
                                  {proposal.seoDraft.metaTitle}
                                </p>
                                <p className="text-[#2e2e2e] leading-relaxed">{proposal.seoDraft.metaDescription}</p>
                              </div>
                            </div>
                            <p className="text-xs text-[#57626c]">
                              <span className="font-semibold text-[#003b4f]">H1 &amp; Schema Plan: </span>
                              {proposal.seoDraft.h1Recommendation} · Schema: {proposal.seoDraft.structuredDataType || proposal.seoDraft.schemaRecommendation}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              {!isLocked && (
                                <button
                                  type="button"
                                  onClick={() => beginEditProposal(proposal)}
                                  className="inline-flex items-center gap-1.5 h-9 rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] px-3 text-xs font-semibold text-[#003b4f] cursor-pointer"
                                >
                                  <Edit3 className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                                  <span>Modify SEO</span>
                                </button>
                              )}
                              {!isLocked && (normStatus === 'new' || normStatus === 'rejected') && onTransitionProposalStatus && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void onTransitionProposalStatus(proposal.id, 'pending')}
                                  className="inline-flex items-center gap-1.5 h-9 rounded-xl border border-[#00749c] bg-[#eef8fc] px-3.5 text-xs font-semibold text-[#003b4f] cursor-pointer"
                                >
                                  <span>Submit for Review</span>
                                </button>
                              )}
                              {!isLocked && (normStatus === 'new' || normStatus === 'pending' || normStatus === 'rejected') && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void onApproveProposal(proposal.id)}
                                  className="inline-flex items-center gap-1.5 h-9 rounded-xl bg-[#00749c] hover:bg-[#003b4f] disabled:opacity-60 text-white px-4 text-xs font-semibold cursor-pointer"
                                >
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Approve Proposal</span>
                                </button>
                              )}
                              {normStatus === 'approved' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setConfirmExecuteId(proposal.id)}
                                  className="inline-flex items-center gap-1.5 h-9 rounded-xl bg-[#0d653b] hover:bg-[#094e2d] disabled:opacity-60 text-white px-4 text-xs font-semibold cursor-pointer"
                                >
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Execute SEO Update…</span>
                                </button>
                              )}
                              {normStatus === 'failed' && onRetryProposal && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void onRetryProposal(proposal.id)}
                                  className="inline-flex items-center gap-1.5 h-9 rounded-xl bg-[#8a5300] hover:bg-[#694200] text-white px-3.5 text-xs font-semibold cursor-pointer"
                                >
                                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Retry Execution</span>
                                </button>
                              )}
                              {!isLocked && normStatus !== 'rejected' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => {
                                    setRejectingId(proposal.id);
                                    setRejectReasonInput('');
                                  }}
                                  className="inline-flex items-center gap-1 h-9 rounded-xl border border-[#e3d2d2] bg-white hover:bg-red-50 px-3 text-xs font-semibold text-[#b91c1c] cursor-pointer"
                                >
                                  <span>Reject</span>
                                </button>
                              )}
                            </div>

                            {confirmExecuteId === proposal.id && (
                              <div className="rounded-xl border border-[#0d653b]/40 bg-[#eef8f3] p-3.5 space-y-2 text-xs">
                                <p className="font-semibold text-[#003b4f]">
                                  Confirm Live SEO Update for <span className="font-mono">{proposal.seoDraft.routePath}</span>
                                </p>
                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => {
                                      const run = onExecuteProposal
                                        ? onExecuteProposal(proposal.id, { confirmExecution: true })
                                        : onApproveProposal(proposal.id, {
                                            executeImmediately: true,
                                            confirmExecution: true,
                                          });
                                      void run.finally(() => setConfirmExecuteId(null));
                                    }}
                                    className="inline-flex items-center gap-1.5 h-8 rounded-lg bg-[#0d653b] hover:bg-[#094e2d] text-white px-3.5 font-semibold cursor-pointer"
                                  >
                                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Confirm &amp; Execute</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmExecuteId(null)}
                                    className="h-8 rounded-lg border border-[#ccd9e0] bg-white px-3 font-semibold text-[#57626c] cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            )}

                            {rejectingId === proposal.id && (
                              <div className="rounded-xl border border-[#e3d2d2] bg-red-50/50 p-3 flex flex-col sm:flex-row gap-2 text-xs">
                                <input
                                  type="text"
                                  value={rejectReasonInput}
                                  onChange={(e) => setRejectReasonInput(e.target.value)}
                                  placeholder="Optional rejection reason (recorded in approval history)"
                                  className="flex-1 rounded-lg border border-[#ccd9e0] bg-white px-3 py-1.5 text-[#003b4f]"
                                />
                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => {
                                      const fn = onRejectProposal || onDismissProposal;
                                      void fn(proposal.id, rejectReasonInput.trim() || undefined).finally(() => {
                                        setRejectingId(null);
                                        setRejectReasonInput('');
                                      });
                                    }}
                                    className="h-8 rounded-lg bg-[#b91c1c] text-white px-3 font-semibold cursor-pointer"
                                  >
                                    Confirm Reject
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setRejectingId(null)}
                                    className="h-8 rounded-lg border border-[#ccd9e0] bg-white px-3 font-semibold text-[#57626c] cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        )
                      )}

                      {/* IMPROVEMENT PROPOSAL BODY */}
                      {proposal.kind === 'improvement' && proposal.improvementDraft && (
                        isEditing && impEditDraft ? (
                          <div className="space-y-3 border-t border-[#e9eff2] pt-3 text-xs">
                            <div className="space-y-1">
                              <label className="font-semibold text-[#003b4f]">Action Description</label>
                              <textarea
                                rows={2}
                                value={impEditDraft.action}
                                onChange={(e) =>
                                  setImpEditDraft({ ...impEditDraft, action: e.target.value })
                                }
                                className="w-full rounded-xl border border-[#ccd9e0] bg-white px-3 py-2 text-sm text-[#003b4f]"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="font-semibold text-[#003b4f]">Admin Notes</label>
                              <input
                                type="text"
                                value={impEditDraft.notes}
                                onChange={(e) =>
                                  setImpEditDraft({ ...impEditDraft, notes: e.target.value })
                                }
                                placeholder="Add implementation notes or target timing…"
                                className="w-full rounded-xl border border-[#ccd9e0] bg-white px-3 py-2 text-xs text-[#003b4f]"
                              />
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleSaveInlineEdit(proposal)}
                                className="inline-flex items-center gap-1.5 h-9 rounded-xl bg-[#003b4f] text-white px-4 text-xs font-semibold cursor-pointer"
                              >
                                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Save Task</span>
                              </button>
                              <button
                                type="button"
                                onClick={cancelEditProposal}
                                className="inline-flex items-center gap-1.5 h-9 rounded-xl border border-[#ccd9e0] bg-white px-3.5 text-xs font-semibold text-[#57626c] cursor-pointer"
                              >
                                <span>Cancel</span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            <p className="text-xs font-mono text-[#00749c]">
                              {proposal.improvementDraft.area} · Route:{' '}
                              {proposal.improvementDraft.targetPath}
                            </p>
                            <p className="text-sm text-[#2e2e2e]">
                              {proposal.improvementDraft.action}
                            </p>
                            {proposal.improvementDraft.notes && (
                              <p className="text-xs text-[#57626c]">
                                Notes: {proposal.improvementDraft.notes}
                              </p>
                            )}
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => beginEditProposal(proposal)}
                                className="inline-flex items-center gap-1.5 h-9 rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] px-3 text-xs font-semibold text-[#003b4f] cursor-pointer"
                              >
                                <Edit3 className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                                <span>Modify Task</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onSelectAdminTab(
                                    mapHintToTab(proposal.improvementDraft!.adminToolHint)
                                  )
                                }
                                className="inline-flex items-center gap-1.5 h-9 rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] px-3 text-xs font-semibold text-[#003b4f] cursor-pointer"
                              >
                                <span>Open Workspace Tool</span>
                                <ArrowRight className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                              </button>
                              {!isLocked && (normStatus === 'new' || normStatus === 'pending' || normStatus === 'rejected') && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void onApproveProposal(proposal.id)}
                                  className="inline-flex items-center gap-1.5 h-9 rounded-xl bg-[#00749c] hover:bg-[#003b4f] text-white px-4 text-xs font-semibold cursor-pointer"
                                >
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Approve Task</span>
                                </button>
                              )}
                              {normStatus === 'approved' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => {
                                    const run = onExecuteProposal
                                      ? onExecuteProposal(proposal.id, { confirmExecution: true })
                                      : onApproveProposal(proposal.id, {
                                          executeImmediately: true,
                                          confirmExecution: true,
                                        });
                                    void run;
                                  }}
                                  className="inline-flex items-center gap-1.5 h-9 rounded-xl bg-[#0d653b] hover:bg-[#094e2d] text-white px-4 text-xs font-semibold cursor-pointer"
                                >
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Mark Completed</span>
                                </button>
                              )}
                              {!isLocked && normStatus !== 'rejected' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => {
                                    const fn = onRejectProposal || onDismissProposal;
                                    void fn(proposal.id);
                                  }}
                                  className="inline-flex items-center gap-1 h-9 rounded-xl border border-[#e3d2d2] bg-white hover:bg-red-50 px-3 text-xs font-semibold text-[#b91c1c] cursor-pointer"
                                >
                                  <span>Reject</span>
                                </button>
                              )}
                            </div>
                          </div>
                        )
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <AdvisorExecutionHistorySection
            records={executionHistory}
            busyExecutionId={busyExecutionId}
            onVerifyExecution={onVerifyExecution}
            onRollbackExecution={onRollbackExecution}
          />

          {/* Visible AI Advisor Activity Timeline & Historical Reports */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <section className="lg:col-span-7 rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
                  <h3 className="text-base font-semibold text-[#003b4f]">
                    AI Advisor Activity Feed
                  </h3>
                </div>
                <span className="text-xs font-mono text-[#57626c] tabular-nums">
                  {activityLog.length} logged actions
                </span>
              </div>

              {activityLog.length === 0 ? (
                <p className="text-xs text-[#57626c] py-2">
                  Audits, competitor scans, auto-drafted competitor-beating posts, edits, and approvals appear here automatically.
                </p>
              ) : (
                <ul className="divide-y divide-[#e9eff2] max-h-96 overflow-y-auto">
                  {activityLog.map((entry) => (
                    <li key={entry.id} className="py-2.5 space-y-0.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono font-semibold text-[#00749c]">
                          {entry.actor}
                        </span>
                        <span className="font-mono text-[#57626c] tabular-nums">
                          {new Date(entry.timestampIso).toLocaleString('en-GB', {
                            dateStyle: 'short',
                            timeStyle: 'short',
                          })}
                        </span>
                      </div>
                      <p className="text-sm text-[#003b4f] font-medium">{entry.summary}</p>
                      {entry.details && (
                        <p className="text-[#57626c]">{entry.details}</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="lg:col-span-5 rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
                  <h3 className="text-base font-semibold text-[#003b4f]">
                    Saved Audit Report History
                  </h3>
                </div>
                <span className="text-xs font-mono text-[#57626c] tabular-nums">
                  {snapshot?.reportHistory.length ?? 0} reports
                </span>
              </div>

              {!snapshot || snapshot.reportHistory.length === 0 ? (
                <p className="text-xs text-[#57626c] py-2">
                  Daily and manual site audit reports will appear here with historical SEO &amp; AI Rank score progression.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#e9eff2] text-[#57626c]">
                        <th className="py-2 pr-2 font-semibold">Date (UK)</th>
                        <th className="py-2 px-2 font-semibold text-right">Overall</th>
                        <th className="py-2 px-2 font-semibold text-right">SEO</th>
                        <th className="py-2 pl-2 font-semibold text-right">AI</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e9eff2] font-mono tabular-nums">
                      {snapshot.reportHistory.map((rep) => (
                        <tr key={rep.id} className="hover:bg-[#f7f9fa]">
                          <td className="py-2 pr-2 text-[#003b4f]">
                            <div>{rep.ukDateKey}</div>
                            <div className="font-sans text-[11px] text-[#57626c] truncate max-w-[180px]">
                              {rep.headline}
                            </div>
                          </td>
                          <td className={`py-2 px-2 text-right font-semibold ${scoreTone(rep.overallScore)}`}>
                            {rep.overallScore}
                          </td>
                          <td className="py-2 px-2 text-right text-[#2e2e2e]">
                            {rep.googleSeo}
                          </td>
                          <td className="py-2 pl-2 text-right text-[#2e2e2e]">
                            {rep.aiLlmRank}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* SUB-TAB 1: 5-Persona Executive Briefings + UK Demand + Visitor Telemetry */}
      {subTab === 'council' && (
        <div className="space-y-6">
          {/* 5 Persona Interactive Selector + Active Briefing */}
          <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-[#003b4f]">
                  Specialist Advisory Council
                </h3>
                <p className="text-xs text-[#57626c]">
                  Switch roles to review UX marketing, live UK research, multi-engine SEO, engineering, and business strategy.
                </p>
              </div>
              {report?.quantitative.temporalContext && (
                <span className="text-xs font-mono text-[#00749c] tabular-nums">
                  {report.quantitative.temporalContext.weekday} ·{' '}
                  {report.quantitative.temporalContext.ukDate}
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5 border-b border-[#e9eff2] pb-4">
              {personaMeta.map((p) => {
                const Icon = p.icon;
                const active = activePersona === p.key;
                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => setActivePersona(p.key)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'border-[#00749c] bg-[#eef8fc] text-[#003b4f]'
                        : 'border-[#dde6eb] bg-white text-[#57626c] hover:text-[#003b4f]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                    <span>{p.label}</span>
                  </button>
                );
              })}
            </div>

            {selectedPersonaItem.brief ? (
              <div className="space-y-4">
                <div>
                  <h4 className="text-base font-semibold text-[#003b4f]">
                    {selectedPersonaItem.brief.title}
                  </h4>
                  <p className="mt-1.5 text-sm text-[#2e2e2e] leading-relaxed">
                    {selectedPersonaItem.brief.diagnosis}
                  </p>
                </div>

                <div className="border-t border-[#e9eff2] pt-4 space-y-2">
                  <p className="text-xs font-semibold text-[#003b4f]">
                    Recommended Priority Actions
                  </p>
                  <ul className="space-y-2">
                    {selectedPersonaItem.brief.topActions.map((act, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-sm text-[#2e2e2e]"
                      >
                        <CheckCircle2
                          className="h-4 w-4 text-[#00749c] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{act}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl bg-[#f7f9fa] px-4 py-3 text-xs text-[#003b4f]">
                  <span className="font-semibold">Expected Outcome: </span>
                  <span>{selectedPersonaItem.brief.expectedImpact}</span>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-[#f7f9fa] p-6 text-center space-y-3">
                <p className="text-sm text-[#57626c]">
                  No daily audit report stored yet. Run a full audit to generate role-by-role guidance from your live website and UK search trends.
                </p>
                <button
                  type="button"
                  onClick={onRunDailyAudit}
                  disabled={runningAudit}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#00749c] hover:bg-[#003b4f] text-white px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Run First Full Daily Audit</span>
                </button>
              </div>
            )}
          </section>

          {/* Live UK Demand + Visitor Telemetry Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <section className="lg:col-span-6 rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
              <div>
                <h3 className="text-base font-semibold text-[#003b4f]">
                  UK Problems &amp; Buyer Demand Right Now
                </h3>
                <p className="text-xs text-[#57626c] mt-0.5">
                  {report?.ukDemandNow.seasonalTimingAngle ||
                    'Real-time Europe/London seasonal WordPress & WooCommerce commercial context.'}
                </p>
              </div>

              {report ? (
                <div className="space-y-4">
                  <div className="space-y-2 border-t border-[#e9eff2] pt-3">
                    <p className="text-xs font-semibold text-[#00749c]">
                      Current UK Market Frustrations
                    </p>
                    <ul className="space-y-1.5 text-sm text-[#2e2e2e]">
                      {report.ukDemandNow.currentUkProblems.map((item, idx) => (
                        <li key={idx} className="leading-relaxed">
                          · {item}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2 border-t border-[#e9eff2] pt-3">
                    <p className="text-xs font-semibold text-[#00749c]">
                      Active UK Buyer Needs Today
                    </p>
                    <ul className="space-y-1.5 text-sm text-[#2e2e2e]">
                      {report.ukDemandNow.ukBuyerNeedsToday.map((item, idx) => (
                        <li key={idx} className="leading-relaxed">
                          · {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[#57626c]">
                  Run an audit to gather live UK search demand grounded in today’s date.
                </p>
              )}
            </section>

            <section className="lg:col-span-6 rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-[#003b4f]">
                    First-Party Visitor Behaviour &amp; CareBot Intents
                  </h3>
                  <p className="text-xs text-[#57626c] mt-0.5">
                    Cookie-free route views, scroll depth, dwell time, and real CareBot UK topics
                  </p>
                </div>
                <span className="text-xs font-mono text-[#00749c] tabular-nums">
                  {telemetry ? `${telemetry.mobileSharePct}% mobile` : '0%'}
                </span>
              </div>

              {telemetry && telemetry.topRoutes.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#e9eff2] text-[#57626c]">
                        <th className="py-2 pr-3 font-semibold">Route</th>
                        <th className="py-2 px-2 font-semibold text-right">Views</th>
                        <th className="py-2 px-2 font-semibold text-right">Scroll</th>
                        <th className="py-2 pl-2 font-semibold text-right">Dwell</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e9eff2] font-mono tabular-nums">
                      {telemetry.topRoutes.slice(0, 6).map((rt) => (
                        <tr key={rt.path} className="hover:bg-[#f7f9fa]">
                          <td className="py-2 pr-3 text-[#003b4f] truncate max-w-[190px]">
                            {rt.path}
                          </td>
                          <td className="py-2 px-2 text-right text-[#2e2e2e]">
                            {rt.views}
                          </td>
                          <td className="py-2 px-2 text-right text-[#2e2e2e]">
                            {rt.avgScrollDepth}%
                          </td>
                          <td className="py-2 pl-2 text-right text-[#2e2e2e]">
                            {rt.avgDwellSeconds}s
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-xs text-[#57626c] py-3">
                  First-party anonymous telemetry records page scroll depth, Core Web Vitals (LCP, CLS, INP), CTA clicks, and CareBot question categories automatically as visitors browse the site.
                </p>
              )}

              {telemetry && telemetry.topCarebotTopics.length > 0 && (
                <div className="border-t border-[#e9eff2] pt-3 space-y-1.5">
                  <p className="text-xs font-semibold text-[#57626c]">
                    Top Visitor CareBot Topics
                  </p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-[#003b4f]">
                    {telemetry.topCarebotTopics.slice(0, 4).map((t) => (
                      <span key={t.topic}>
                        {t.topic} ({t.count})
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="border-t border-[#e9eff2] pt-3 space-y-1.5">
                <p className="text-xs font-semibold text-[#57626c]">
                  Measured Conversion Events ({telemetry?.totalConversions ?? 0} total)
                </p>
                {telemetry?.conversionEvents && telemetry.conversionEvents.length > 0 ? (
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-[#003b4f]">
                    {telemetry.conversionEvents.map((ev) => (
                      <span key={ev.event}>
                        {ev.event} ({ev.count})
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#57626c]">
                    No conversion events recorded yet.
                  </p>
                )}
              </div>
            </section>
          </div>

          {/* Multi-Keyword Search + AI Engine Playbook */}
          {report && report.multiKeywordPlaybook.length > 0 && (
            <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
              <div>
                <h3 className="text-base font-semibold text-[#003b4f]">
                  Multi-Keyword Search &amp; AI/LLM Ranking Playbook
                </h3>
                <p className="text-xs text-[#57626c] mt-0.5">
                  Targeted execution across Google Search, Bing, ChatGPT Search, Perplexity, Gemini AI Overviews, and Claude
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#e9eff2] text-[#57626c]">
                      <th className="py-2.5 pr-4 font-semibold">Keyword Cluster</th>
                      <th className="py-2.5 px-3 font-semibold">Intent &amp; Route</th>
                      <th className="py-2.5 px-3 font-semibold">Google / Bing Action</th>
                      <th className="py-2.5 pl-3 font-semibold">ChatGPT / Perplexity / Gemini GEO</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e9eff2] align-top">
                    {report.multiKeywordPlaybook.map((item, idx) => (
                      <tr key={idx} className="hover:bg-[#f7f9fa]">
                        <td className="py-3 pr-4 font-semibold text-[#003b4f]">
                          {item.keywordCluster}
                        </td>
                        <td className="py-3 px-3 font-mono text-[#00749c] whitespace-nowrap">
                          {item.searchIntent} · {item.targetRoute}
                        </td>
                        <td className="py-3 px-3 text-[#2e2e2e] leading-relaxed">
                          {item.googleStrategy}
                        </td>
                        <td className="py-3 pl-3 text-[#2e2e2e] leading-relaxed">
                          {item.aiLlmStrategy}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Actionable Developer & UX Action Queue */}
          {report && report.uxAndConversionActions.length > 0 && (
            <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-[#003b4f]">
                    Prioritised UX, Conversion &amp; Engineering Queue
                  </h3>
                  <p className="text-xs text-[#57626c] mt-0.5">
                    Direct shortcuts to apply improvements inside this admin dashboard
                  </p>
                </div>
              </div>
              <ul className="divide-y divide-[#e9eff2]">
                {report.uxAndConversionActions.map((act, idx) => (
                  <li
                    key={idx}
                    className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                        <span className={`font-bold uppercase ${priorityTone(act.priority)}`}>
                          {act.priority}
                        </span>
                        <span aria-hidden="true" className="text-[#ccd9e0]">·</span>
                        <span className="font-semibold text-[#003b4f]">{act.area}</span>
                        <span aria-hidden="true" className="text-[#ccd9e0]">·</span>
                        <span className="text-[#57626c]">{act.targetPath}</span>
                      </div>
                      <p className="text-sm text-[#2e2e2e]">{act.action}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectAdminTab(mapHintToTab(act.adminToolHint))}
                      className="inline-flex items-center gap-1.5 h-9 rounded-lg border border-[#ccd9e0] hover:border-[#00749c] px-3 text-xs font-semibold text-[#003b4f] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Open Workspace Tool</span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Grounded Citations */}
          {report && report.citations.length > 0 && (
            <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-2.5">
              <h3 className="text-xs font-semibold text-[#003b4f]">
                Grounded Google Search Sources Verified Today
              </h3>
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs">
                {report.citations.map((c) => (
                  <a
                    key={c.url}
                    href={c.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#00749c] hover:text-[#003b4f] underline underline-offset-4"
                  >
                    <span className="truncate max-w-[260px]">
                      {c.title || new URL(c.url).hostname}
                    </span>
                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* SUB-TAB 2: Live UK Competitor Tracking (Watchlist, Keyword Gaps, Content Strategy & Schema) */}
      {subTab === 'competitors' && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
            <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-[#57626c]">
                  <span className="font-semibold text-[#00749c]">
                    Live UK Competitor Tracker
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {liveCompScan
                      ? `Last scanned ${liveCompScan.ukTimestampLabel}${liveCompScan.modelUsed ? ` · ${liveCompScan.modelUsed}` : ''}`
                      : 'Python 3.11 + C++17 + Gemini AI'}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-[#003b4f] mt-1">
                  UK WordPress Agency Watchlist (Up to 8 Sites)
                </h3>
                <p className="text-xs text-[#57626c] mt-0.5">
                  Scans live public competitor HTML to extract keyword gaps, content strategies (pricing, proof, CTAs, FAQs), and Schema.org JSON-LD implementations.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleLoadPresetAgencies}
                  className="inline-flex items-center gap-1.5 h-9 rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] px-3 text-xs font-semibold text-[#003b4f] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Globe className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                  <span>Load Preset UK Agencies</span>
                </button>
                {watchlistDraft && (
                  <button
                    type="button"
                    onClick={() => void handleSaveWatchlist()}
                    disabled={savingWatchlist}
                    className="inline-flex items-center gap-1.5 h-9 rounded-xl bg-[#00749c] hover:bg-[#003b4f] text-white px-4 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    {savingWatchlist && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    )}
                    <span>Save Watchlist</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleScanCompetitorsClick()}
                  disabled={scanningCompetitors || savingWatchlist}
                  className="inline-flex items-center gap-1.5 h-9 rounded-xl bg-[#003b4f] hover:bg-[#00749c] disabled:opacity-60 text-white px-4 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {scanningCompetitors ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Radar className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {scanningCompetitors
                      ? 'Scanning Competitors Live…'
                      : watchlistDraft
                        ? 'Save & Scan Competitors Live'
                        : 'Scan UK Competitors Live'}
                  </span>
                </button>
                {onForceScanCompetitors && (
                  <button
                    type="button"
                    onClick={onForceScanCompetitors}
                    disabled={scanningCompetitors || savingWatchlist}
                    className="inline-flex items-center gap-1.5 h-9 rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] disabled:opacity-60 text-[#003b4f] px-3 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                    <span>Force Rescan</span>
                  </button>
                )}
              </div>
            </div>

            {watchlistLocalError && (
              <p className="text-xs font-medium text-[#b91c1c]" role="alert">
                {watchlistLocalError}
              </p>
            )}

            {liveCompScan && liveCompScan.geminiStatus !== 'connected' && (
              <div
                role="status"
                className="rounded-xl border border-[#e7cfa0] bg-[#fff9eb] px-4 py-3 text-xs text-[#694200] flex items-start gap-2.5"
              >
                <AlertTriangle
                  className="h-4 w-4 text-[#8a5300] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p className="leading-relaxed">
                  {liveCompScan.geminiError ||
                    'Add GEMINI_API_KEY in Settings > Secrets to overlay live Google Search competitor commentary. All HTML, Schema, content signal, and C++17 TF-IDF keyword gap metrics below are real measured values.'}
                </p>
              </div>
            )}

            {liveCompScan &&
              liveCompScan.geminiStatus === 'connected' &&
              liveCompScan.searchGroundingNotice && (
                <div
                  role="status"
                  className="rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-4 py-2.5 text-xs text-[#57626c] leading-relaxed"
                >
                  {liveCompScan.searchGroundingNotice}
                </div>
              )}

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                aria-label="Add competitor website URL"
                value={newCompetitorUrl}
                onChange={(e) => setNewCompetitorUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCompetitor();
                  }
                }}
                placeholder="https://competitor-wordpress-agency.co.uk/"
                className="flex-1 rounded-xl border border-[#ccd9e0] bg-white px-3.5 py-2.5 text-sm text-[#003b4f] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20"
              />
              <button
                type="button"
                onClick={handleAddCompetitor}
                className="inline-flex items-center justify-center gap-1.5 h-10 rounded-xl border border-[#003b4f] bg-[#003b4f] hover:bg-[#00749c] text-white px-4 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add URL</span>
              </button>
            </div>

            <ul className="divide-y divide-[#e9eff2] border-t border-[#e9eff2]">
              {effectiveWatchlist.map((url) => (
                <li
                  key={url}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <span className="font-mono text-[#003b4f] truncate">{url}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveCompetitor(url)}
                    aria-label={`Remove ${url}`}
                    className="inline-flex items-center gap-1 text-[#b91c1c] hover:underline font-semibold shrink-0 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          {/* Empty / Loading State for Live Competitor Tracking */}
          {!liveCompScan && (
            <section className="rounded-2xl border border-[#dde6eb] bg-white p-6 text-center space-y-3">
              <p className="text-sm text-[#57626c] max-w-xl mx-auto leading-relaxed">
                {scanningCompetitors
                  ? 'Scanning UK WordPress agencies live to extract keyword gaps, content strategies, and Schema.org implementations…'
                  : 'No live competitor scan stored yet. Scans run automatically on startup, or launch one now to inspect your watchlist.'}
              </p>
              <button
                type="button"
                disabled={scanningCompetitors || savingWatchlist}
                onClick={() => void handleScanCompetitorsClick()}
                className="inline-flex items-center gap-1.5 h-9 rounded-xl bg-[#003b4f] hover:bg-[#00749c] disabled:opacity-60 text-white px-4 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                {scanningCompetitors ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Radar className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{scanningCompetitors ? 'Scanning Competitors…' : 'Run Competitor Scan Now'}</span>
              </button>
            </section>
          )}

          {/* Schema & Content Strategy Takeaways */}
          {liveCompScan && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-2.5">
                <h3 className="text-sm font-semibold text-[#003b4f]">
                  Competitor Schema Implementation Patterns
                </h3>
                <ul className="space-y-1.5 text-xs text-[#2e2e2e]">
                  {liveCompScan.schemaPatternsSummary.map((item, i) => (
                    <li key={i} className="leading-relaxed">
                      · {item}
                    </li>
                  ))}
                </ul>
              </section>
              <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-2.5">
                <h3 className="text-sm font-semibold text-[#003b4f]">
                  Content Strategy &amp; Funnel Signals
                </h3>
                <ul className="space-y-1.5 text-xs text-[#2e2e2e]">
                  {liveCompScan.contentStrategyTakeaways.map((item, i) => (
                    <li key={i} className="leading-relaxed">
                      · {item}
                    </li>
                  ))}
                </ul>
                {liveCompScan.newGapTermsSinceLastScan.length > 0 && (
                  <p className="pt-2 border-t border-[#e9eff2] text-xs font-mono text-[#00749c]">
                    New terms since previous scan:{' '}
                    {liveCompScan.newGapTermsSinceLastScan.join(', ')}
                  </p>
                )}
              </section>
            </div>
          )}

          {/* C++17 TF-IDF Keyword Gap Frequency Matrix */}
          {((liveCompScan?.keywordGapMatrix?.length || 0) > 0 ||
            (quant?.competitorTermGaps?.length || 0) > 0) && (
            <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#003b4f]">
                  C++17 TF-IDF Keyword Gaps vs wpcarepoint.co.uk
                </h3>
                <span className="text-xs font-mono text-[#57626c] tabular-nums">
                  Cosine Similarity:{' '}
                  {(
                    (liveCompScan?.ownVsCompetitorCosine ??
                      quant?.ownVsCompetitorCosine ??
                      0) * 100
                  ).toFixed(1)}
                  %
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#e9eff2] text-[#57626c]">
                      <th className="py-2 pr-3 font-semibold">Keyword / Topic Term</th>
                      <th className="py-2 px-3 font-semibold text-right">Competitor Freq</th>
                      <th className="py-2 px-3 font-semibold text-right">WPCarePoint Freq</th>
                      <th className="py-2 pl-3 font-semibold text-right">Opportunity Gap</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e9eff2] font-mono tabular-nums">
                    {(
                      liveCompScan?.keywordGapMatrix ||
                      quant?.keywordGapMatrix ||
                      quant?.competitorTermGaps.map((g) => ({
                        keyword: g.term,
                        competitorFreq: g.gap,
                        wpcFreq: 0,
                        gap: g.gap,
                      })) ||
                      []
                    ).map((row) => (
                      <tr key={row.keyword} className="hover:bg-[#f7f9fa]">
                        <td className="py-2 pr-3 font-semibold text-[#003b4f]">
                          {row.keyword}
                        </td>
                        <td className="py-2 px-3 text-right text-[#2e2e2e]">
                          {row.competitorFreq}
                        </td>
                        <td className="py-2 px-3 text-right text-[#57626c]">
                          {row.wpcFreq}
                        </td>
                        <td className="py-2 pl-3 text-right font-semibold text-[#00749c]">
                          +{row.gap}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Live Inspected Competitors: HTML, Schema Implementations & Content Signals */}
          {(liveCompScan?.competitors || quant?.competitors || []).length > 0 && (
            <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
              <h3 className="text-base font-semibold text-[#003b4f]">
                Competitor HTML, Schema Implementations &amp; Content Signals
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#e9eff2] text-[#57626c]">
                      <th className="py-2.5 pr-3 font-semibold">Competitor</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Words · AI</th>
                      <th className="py-2.5 px-3 font-semibold">Schema Implementations</th>
                      <th className="py-2.5 px-3 font-semibold">Content Strategy Signals</th>
                      <th className="py-2.5 pl-3 font-semibold">Headings &amp; Top Terms</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e9eff2] align-top">
                    {(liveCompScan?.competitors || quant?.competitors || []).map(
                      (comp) => {
                        const sig = comp.contentSignals;
                        const activeSignals = [
                          sig?.hasPricingOrPackages ? 'Pricing' : null,
                          sig?.hasCaseStudiesOrProof ? 'Case Studies' : null,
                          sig?.hasBlogOrGuides ? 'Blog' : null,
                          sig?.hasFaqSection ? 'FAQ' : null,
                          sig?.hasLocalUkSignals ? 'UK Signals' : null,
                        ].filter((v): v is string => Boolean(v));
                        return (
                          <tr key={comp.url} className="hover:bg-[#f7f9fa]">
                            <td className="py-3 pr-3 min-w-[200px]">
                              <p className="font-mono font-semibold text-[#003b4f]">
                                {comp.url}
                              </p>
                              <p className="text-[11px] text-[#57626c] mt-0.5">
                                {comp.reachable
                                  ? comp.title || 'HTML Inspected'
                                  : comp.error || `HTTP ${comp.statusCode}`}
                              </p>
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums text-[#2e2e2e] whitespace-nowrap">
                              {comp.reachable
                                ? `${comp.wordCount}w · ${comp.aiExtractabilityScore}/100`
                                : '—'}
                            </td>
                            <td className="py-3 px-3 text-[#2e2e2e] min-w-[180px]">
                              {comp.schemaDetails && comp.schemaDetails.length > 0 ? (
                                <ul className="space-y-1 font-mono text-[11px]">
                                  {comp.schemaDetails.slice(0, 4).map((sd) => {
                                    const flags = [
                                      sd.hasAreaServed ? 'areaServed' : null,
                                      sd.hasPostalOrGeo ? 'Geo/NAP' : null,
                                      sd.hasSameAs ? 'sameAs' : null,
                                      sd.hasFaqOrHowTo ? 'FAQ' : null,
                                    ].filter(Boolean);
                                    return (
                                      <li key={sd.type}>
                                        <span className="font-semibold text-[#00749c]">
                                          {sd.type}
                                        </span>{' '}
                                        <span className="text-[#57626c]">
                                          ({sd.propertiesCount} props
                                          {flags.length ? ` · ${flags.join(', ')}` : ''})
                                        </span>
                                      </li>
                                    );
                                  })}
                                </ul>
                              ) : (
                                <span className="font-mono text-[#00749c]">
                                  {comp.schemaTypes.length > 0
                                    ? comp.schemaTypes.slice(0, 4).join(', ')
                                    : 'None detected'}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-3 text-[#2e2e2e] min-w-[180px]">
                              {activeSignals.length > 0 ? (
                                <p className="font-medium text-[#003b4f]">
                                  {activeSignals.join(' · ')}
                                </p>
                              ) : (
                                <p className="text-[#57626c]">Minimal funnel blocks</p>
                              )}
                              {sig?.ctaPatterns && sig.ctaPatterns.length > 0 && (
                                <p className="text-[11px] text-[#57626c] mt-0.5">
                                  CTAs: {sig.ctaPatterns.slice(0, 3).join(' · ')}
                                </p>
                              )}
                            </td>
                            <td className="py-3 pl-3 text-[#2e2e2e] min-w-[220px]">
                              {comp.h1[0] && (
                                <p className="font-semibold text-[#003b4f]">
                                  H1: {comp.h1[0]}
                                </p>
                              )}
                              {comp.h2.length > 0 && (
                                <p className="text-[11px] text-[#57626c] mt-0.5">
                                  H2: {comp.h2.slice(0, 3).join(' · ')}
                                </p>
                              )}
                              {comp.topKeywords && comp.topKeywords.length > 0 && (
                                <p className="text-[11px] font-mono text-[#00749c] mt-0.5">
                                  Terms:{' '}
                                  {comp.topKeywords
                                    .slice(0, 5)
                                    .map((tk) => `${tk.term}(${tk.count})`)
                                    .join(', ')}
                                </p>
                              )}
                            </td>
                          </tr>
                        );
                      }
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Strategic Counter-Positioning & Schema Recommendations */}
          {((liveCompScan?.strategicBreakdowns?.length || 0) > 0 ||
            (report?.competitorBreakdown?.length || 0) > 0) && (
            <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
              <h3 className="text-base font-semibold text-[#003b4f]">
                Strategic Counter-Positioning &amp; Schema Blueprint
              </h3>
              <div className="divide-y divide-[#e9eff2]">
                {(
                  liveCompScan?.strategicBreakdowns ||
                  report?.competitorBreakdown ||
                  []
                ).map((item, idx) => (
                  <div key={idx} className="py-4 first:pt-0 last:pb-0 space-y-2.5">
                    <p className="font-mono text-xs font-semibold text-[#00749c]">
                      {item.competitorUrl}
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs leading-relaxed">
                      <div>
                        <p className="font-semibold text-[#003b4f]">What They Do Well</p>
                        <p className="mt-1 text-[#2e2e2e]">{item.whatTheyDoWell}</p>
                      </div>
                      <div>
                        <p className="font-semibold text-[#8a5300]">Structural Weakness</p>
                        <p className="mt-1 text-[#2e2e2e]">{item.structuralWeakness}</p>
                      </div>
                      <div>
                        <p className="font-semibold text-[#0d653b]">How WPCarePoint Beats Them</p>
                        <p className="mt-1 text-[#2e2e2e]">{item.howWpcBeatsThem}</p>
                      </div>
                    </div>
                    {(item.schemaRecommendation || item.contentStrategySummary) && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 text-xs text-[#57626c]">
                        {item.schemaRecommendation && (
                          <p>
                            <span className="font-semibold text-[#003b4f]">
                              Schema Target:{' '}
                            </span>
                            {item.schemaRecommendation}
                          </p>
                        )}
                        {item.contentStrategySummary && (
                          <p>
                            <span className="font-semibold text-[#003b4f]">
                              Content Funnel:{' '}
                            </span>
                            {item.contentStrategySummary}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
              {liveCompScan && liveCompScan.citations.length > 0 && (
                <div className="border-t border-[#e9eff2] pt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                  <span className="font-semibold text-[#57626c]">Sources:</span>
                  {liveCompScan.citations.map((c) => (
                    <a
                      key={c.url}
                      href={c.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#00749c] hover:text-[#003b4f] underline underline-offset-4"
                    >
                      <span className="truncate max-w-[240px]">
                        {c.title || new URL(c.url).hostname}
                      </span>
                      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                    </a>
                  ))}
                </div>
              )}
            </section>
          )}

          <AdvisorCompetitorHistorySection
            diff={snapshot?.competitorScanDiff || null}
            history={snapshot?.competitorScanHistory || []}
          />
        </div>
      )}

      {/* SUB-TAB 3: UK & Surrey Local Intent Keyword Research Module */}
      {subTab === 'ukLocal' && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
            <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-[#57626c]">
                  <span className="font-semibold text-[#00749c]">
                    UK &amp; Surrey Keyword Research
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {ukResearch
                      ? `${ukResearch.ukTimestampLabel}${ukResearch.modelUsed ? ` · ${ukResearch.modelUsed}` : ''}`
                      : 'England & Surrey Seasonal Demand'}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-[#003b4f] mt-1">
                  Regional Queries, Seasonal Demand &amp; Target SEO Structures
                </h3>
                <p className="text-xs text-[#57626c] mt-0.5">
                  Analyses live England and Surrey commercial searches (Nutfield, Redhill, Reigate, Guildford, Woking, London) and scores every canonical route’s UK local readiness.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-4 space-y-1">
                <label
                  htmlFor="wpc-uk-region-select"
                  className="block text-xs font-semibold text-[#2e2e2e]"
                >
                  UK Region Focus
                </label>
                <select
                  id="wpc-uk-region-select"
                  value={regionFocus}
                  onChange={(e) => setRegionFocus(e.target.value as UkRegionFocus)}
                  className="w-full h-10 rounded-xl border border-[#ccd9e0] bg-white px-3 text-sm text-[#003b4f] focus:border-[#00749c] focus:outline-none"
                >
                  {UK_REGION_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-5 space-y-1">
                <label
                  htmlFor="wpc-uk-seed-topic"
                  className="block text-xs font-semibold text-[#2e2e2e]"
                >
                  Service or Topic Focus (optional)
                </label>
                <input
                  id="wpc-uk-seed-topic"
                  type="text"
                  maxLength={160}
                  value={seedTopic}
                  onChange={(e) => setSeedTopic(e.target.value)}
                  placeholder="e.g. WooCommerce speed, WordPress care plan Surrey"
                  className="w-full h-10 rounded-xl border border-[#ccd9e0] bg-white px-3.5 text-sm text-[#003b4f] focus:border-[#00749c] focus:outline-none"
                />
              </div>
              <div className="md:col-span-3">
                <button
                  type="button"
                  disabled={runningUkResearch}
                  onClick={() => onRunUkResearch(regionFocus, seedTopic)}
                  className="w-full inline-flex items-center justify-center gap-1.5 h-10 rounded-xl bg-[#00749c] hover:bg-[#003b4f] disabled:opacity-60 text-white px-4 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {runningUkResearch ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {runningUkResearch
                      ? 'Researching UK…'
                      : 'Run UK & Surrey Research'}
                  </span>
                </button>
              </div>
            </div>

            {ukResearch && ukResearch.geminiStatus !== 'connected' && (
              <div
                role="status"
                className="rounded-xl border border-[#e7cfa0] bg-[#fff9eb] px-4 py-3 text-xs text-[#694200] flex items-start gap-2.5"
              >
                <AlertTriangle
                  className="h-4 w-4 text-[#8a5300] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p className="leading-relaxed">
                  {ukResearch.geminiError ||
                    'Add GEMINI_API_KEY in Settings > Secrets to unlock live Google Search regional queries across Surrey and England.'}
                </p>
              </div>
            )}

            {ukResearch &&
              ukResearch.geminiStatus === 'connected' &&
              ukResearch.searchGroundingNotice && (
                <div
                  role="status"
                  className="rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-4 py-2.5 text-xs text-[#57626c] leading-relaxed"
                >
                  {ukResearch.searchGroundingNotice}
                </div>
              )}

            {ukResearch && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-[#e9eff2] text-xs font-mono tabular-nums">
                <div>
                  <p className="text-[#57626c]">UK Local Readiness</p>
                  <p
                    className={`mt-0.5 text-2xl font-semibold ${scoreTone(
                      ukResearch.ukLocalReadinessScore
                    )}`}
                  >
                    {ukResearch.ukLocalReadinessScore}/100
                  </p>
                </div>
                <div>
                  <p className="text-[#57626c]">Surrey Entity Signals</p>
                  <p className="mt-0.5 text-2xl font-semibold text-[#003b4f]">
                    {ukResearch.surreyMentionCount}
                  </p>
                </div>
                <div>
                  <p className="text-[#57626c]">England &amp; UK Signals</p>
                  <p className="mt-0.5 text-2xl font-semibold text-[#003b4f]">
                    {ukResearch.ukEntityMentionCount}
                  </p>
                </div>
                <div>
                  <p className="text-[#57626c]">Live Regional Queries</p>
                  <p className="mt-0.5 text-2xl font-semibold text-[#003b4f]">
                    {ukResearch.regionalSearchQueries.length}
                  </p>
                </div>
              </div>
            )}
          </section>

          {!ukResearch && (
            <section className="rounded-2xl border border-[#dde6eb] bg-white p-6 text-center space-y-3">
              <p className="text-sm text-[#57626c] max-w-xl mx-auto leading-relaxed">
                {runningUkResearch
                  ? 'Researching live England & Surrey regional search queries, seasonal demand triggers, and route SEO blueprints…'
                  : 'No UK & Surrey keyword research report stored yet. Research runs automatically on startup, or launch it now for your chosen region.'}
              </p>
              <button
                type="button"
                disabled={runningUkResearch}
                onClick={() => onRunUkResearch(regionFocus, seedTopic)}
                className="inline-flex items-center gap-1.5 h-9 rounded-xl bg-[#00749c] hover:bg-[#003b4f] disabled:opacity-60 text-white px-4 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                {runningUkResearch ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{runningUkResearch ? 'Researching UK…' : 'Run UK & Surrey Research Now'}</span>
              </button>
            </section>
          )}

          {ukResearch && (
            <>
              <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-[#003b4f]">
                    England &amp; Surrey Seasonal Demand Context
                  </h3>
                  <span className="text-xs font-mono text-[#00749c]">
                    {ukResearch.seasonalContextLabel}
                  </span>
                </div>
                <p className="text-sm text-[#2e2e2e] leading-relaxed">
                  {ukResearch.executiveOverview}
                </p>

                {ukResearch.seasonalDemandEnglandSurrey.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                    {ukResearch.seasonalDemandEnglandSurrey.map((sd, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl bg-[#f7f9fa] p-4 space-y-1.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2 font-mono text-[#00749c]">
                          <span className="font-semibold">{sd.windowLabel}</span>
                          <span>{sd.priorityRegion}</span>
                        </div>
                        <p className="font-semibold text-[#003b4f]">{sd.buyerProblem}</p>
                        <p className="text-[#57626c] leading-relaxed">
                          {sd.highIntentAngle}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {ukResearch.regionalSearchQueries.length > 0 && (
                <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
                  <h3 className="text-base font-semibold text-[#003b4f]">
                    Real-Time Regional Search Queries
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-[#e9eff2] text-[#57626c]">
                          <th className="py-2.5 pr-3 font-semibold">Search Query</th>
                          <th className="py-2.5 px-3 font-semibold">Region &amp; Intent</th>
                          <th className="py-2.5 px-3 font-semibold">Seasonal Driver</th>
                          <th className="py-2.5 px-3 font-semibold">Target Route</th>
                          <th className="py-2.5 pl-3 font-semibold">Schema Entities</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e9eff2] align-top">
                        {ukResearch.regionalSearchQueries.map((rq, idx) => (
                          <tr key={idx} className="hover:bg-[#f7f9fa]">
                            <td className="py-3 pr-3 font-semibold text-[#003b4f]">
                              {rq.query}
                            </td>
                            <td className="py-3 px-3 font-mono text-[#00749c] whitespace-nowrap">
                              {rq.region} · {rq.intent}
                            </td>
                            <td className="py-3 px-3 text-[#2e2e2e] leading-relaxed">
                              {rq.seasonalDriver}
                            </td>
                            <td className="py-3 px-3 font-mono text-[#003b4f] whitespace-nowrap">
                              {rq.targetRoute}
                            </td>
                            <td className="py-3 pl-3 font-mono text-[#57626c]">
                              {rq.recommendedSchema.join(', ')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {ukResearch.targetSeoStructures.length > 0 && (
                <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-semibold text-[#003b4f]">
                        Target SEO &amp; Local Schema Structure Blueprints
                      </h3>
                      <p className="text-xs text-[#57626c] mt-0.5">
                        Recommended titles, H1/H2 hierarchy, UK local trust signals, and Schema.org entities mapped directly to canonical routes.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectAdminTab('seo')}
                      className="inline-flex items-center gap-1.5 h-8 rounded-lg border border-[#ccd9e0] hover:border-[#00749c] px-3 text-xs font-semibold text-[#003b4f] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Open SEO &amp; Metadata</span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="divide-y divide-[#e9eff2]">
                    {ukResearch.targetSeoStructures.map((bp) => (
                      <div key={bp.routePath} className="py-4 first:pt-1 last:pb-1 space-y-2.5 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-[#00749c]">
                            {bp.routePath}
                          </span>
                          <span className="font-mono text-[#57626c]">
                            Schema: {bp.requiredSchemaEntities.join(' + ')}
                          </span>
                        </div>
                        <p className="font-semibold text-[#003b4f]">
                          Title: {bp.targetTitleTemplate}
                        </p>
                        <p className="text-[#2e2e2e]">
                          <span className="font-semibold">H1: </span>
                          {bp.recommendedH1}
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[#57626c]">
                          <div>
                            <p className="font-semibold text-[#003b4f]">Recommended H2s</p>
                            <ul className="mt-1 space-y-0.5">
                              {bp.recommendedH2s.map((h, i) => (
                                <li key={i}>· {h}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <p className="font-semibold text-[#003b4f]">
                              Surrey &amp; UK Trust Signals · Linking
                            </p>
                            <ul className="mt-1 space-y-0.5">
                              {bp.localTrustSignals.map((sig, i) => (
                                <li key={i}>· {sig}</li>
                              ))}
                              <li>· {bp.internalLinkPlan}</li>
                            </ul>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
                <h3 className="text-base font-semibold text-[#003b4f]">
                  31-Route Surrey &amp; UK Local Readiness Matrix (Python + C++)
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#e9eff2] text-[#57626c]">
                        <th className="py-2 pr-3 font-semibold">Route</th>
                        <th className="py-2 px-2 font-semibold text-right">Local Score</th>
                        <th className="py-2 px-2 font-semibold text-right">Surrey</th>
                        <th className="py-2 px-2 font-semibold text-right">UK</th>
                        <th className="py-2 pl-3 font-semibold">Schema Types</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e9eff2] font-mono tabular-nums">
                      {ukResearch.routeReadinessMatrix.slice(0, 15).map((rt) => (
                        <tr key={rt.routePath} className="hover:bg-[#f7f9fa]">
                          <td className="py-2 pr-3 text-[#003b4f]">{rt.routePath}</td>
                          <td
                            className={`py-2 px-2 text-right font-semibold ${scoreTone(
                              rt.ukLocalScore
                            )}`}
                          >
                            {rt.ukLocalScore}/100
                          </td>
                          <td className="py-2 px-2 text-right text-[#2e2e2e]">
                            {rt.surreySignals}
                          </td>
                          <td className="py-2 px-2 text-right text-[#2e2e2e]">
                            {rt.ukSignals}
                          </td>
                          <td className="py-2 pl-3 text-[#57626c]">
                            {rt.schemaTypes.join(', ') || 'None'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {ukResearch.citations.length > 0 && (
                  <div className="border-t border-[#e9eff2] pt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                    <span className="font-semibold text-[#57626c]">Sources:</span>
                    {ukResearch.citations.map((c) => (
                      <a
                        key={c.url}
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#00749c] hover:text-[#003b4f] underline underline-offset-4"
                      >
                        <span className="truncate max-w-[240px]">
                          {c.title || new URL(c.url).hostname}
                        </span>
                        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}

          {snapshot?.keywordIntelligence && (
            <AdvisorKeywordIntelligenceSection
              intelligence={snapshot.keywordIntelligence}
              history={snapshot.ukResearchHistory || []}
            />
          )}
        </div>
      )}

      {/* SUB-TAB 3: UK Blog & Demand Opportunities */}
      {subTab === 'blogPlan' && (
        <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-[#003b4f]">
                High-Demand UK Blog &amp; Answer-Engine Opportunities
              </h3>
              <p className="text-xs text-[#57626c] mt-0.5">
                Grounded in today’s UK date, competitor topics, and commercial service links. Click any brief to open a pre-filled draft in Blog &amp; Guides.
              </p>
            </div>
            <span className="text-xs font-mono text-[#0d653b] whitespace-nowrap">
              {builtInBlogSlugs.length || 12} built-in Markdown guides protected
            </span>
          </div>

          {!report || report.blogContentPlan.length === 0 ? (
            <div className="rounded-xl bg-[#f7f9fa] p-6 text-center space-y-3">
              <p className="text-sm text-[#57626c]">
                {report && report.geminiStatus !== 'connected'
                  ? 'Add GEMINI_API_KEY in Settings > Secrets and re-run the daily audit to generate live Google Search grounded UK blog topic briefs.'
                  : 'Run the full daily audit to research timely UK WordPress & WooCommerce blog topics.'}
              </p>
              <button
                type="button"
                onClick={onRunDailyAudit}
                disabled={runningAudit}
                className="inline-flex items-center gap-2 rounded-xl bg-[#00749c] hover:bg-[#003b4f] text-white px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Generate UK Blog Plan</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#e9eff2]">
              {report.blogContentPlan.map((opp, idx) => (
                <article key={idx} className="py-5 first:pt-1 last:pb-1 space-y-3">
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-xs font-mono text-[#57626c]">
                        /blog/{opp.slugSuggestion}/ · Links to {opp.internalLinkTarget}
                      </p>
                      <h4 className="text-base font-semibold text-[#003b4f]">
                        {opp.title}
                      </h4>
                      <p className="text-sm text-[#2e2e2e] leading-relaxed">
                        {opp.whyDemandNow}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onCreateBlogDraft(opp)}
                      className="inline-flex items-center gap-1.5 h-9 rounded-xl bg-[#00749c] hover:bg-[#003b4f] text-white px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Draft in Blog &amp; Guides</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 text-xs">
                    <div>
                      <p className="font-semibold text-[#003b4f]">Recommended H2 Sections</p>
                      <ul className="mt-1 space-y-1 text-[#57626c]">
                        {opp.recommendedH2s.map((h, i) => (
                          <li key={i}>· {h}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="font-semibold text-[#003b4f]">Target Keywords &amp; FAQ Prompts</p>
                      <p className="mt-1 font-mono text-[#00749c]">
                        {opp.targetKeywords.join(' · ')}
                      </p>
                      {opp.faqQuestions.length > 0 && (
                        <ul className="mt-1 space-y-1 text-[#57626c]">
                          {opp.faqQuestions.map((fq, i) => (
                            <li key={i}>? {fq}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* SUB-TAB 4: Full 31-Page Quantitative Matrix */}
      {subTab === 'pages' && (
        <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-[#003b4f]">
                Python 3.11 + C++17 Full-Site Quantitative Audit
              </h3>
              <p className="text-xs text-[#57626c]">
                Per-route SEO hygiene, AI/LLM Quick-Answer &amp; Schema extractability, Flesch readability, and top priority fixes.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search
                className="h-3.5 w-3.5 text-[#57626c] absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Filter audited routes"
                value={pageFilter}
                onChange={(e) => setPageFilter(e.target.value)}
                placeholder="Filter routes or issues…"
                className="w-full rounded-xl border border-[#ccd9e0] bg-white pl-8 pr-3 py-1.5 text-xs text-[#003b4f] focus:border-[#00749c] focus:outline-none"
              />
            </div>
          </div>

          {!quant ? (
            <p className="text-sm text-[#57626c] py-4">
              Run a full daily audit to score every canonical page across wpcarepoint.co.uk.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#e9eff2] text-[#57626c]">
                    <th className="py-2.5 pr-3 font-semibold">Route</th>
                    <th className="py-2.5 px-2 font-semibold text-right">SEO</th>
                    <th className="py-2.5 px-2 font-semibold text-right">AI/LLM</th>
                    <th className="py-2.5 px-2 font-semibold text-right">Words</th>
                    <th className="py-2.5 px-2 font-semibold text-right">Readability</th>
                    <th className="py-2.5 pl-3 font-semibold">Top Finding</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e9eff2]">
                  {filteredPages.map((pg) => (
                    <tr key={pg.routePath} className="hover:bg-[#f7f9fa]">
                      <td className="py-2.5 pr-3 font-mono text-[#003b4f]">
                        {pg.routePath}
                      </td>
                      <td
                        className={`py-2.5 px-2 text-right font-mono tabular-nums font-semibold ${scoreTone(
                          pg.seoScore
                        )}`}
                      >
                        {pg.seoScore}
                      </td>
                      <td
                        className={`py-2.5 px-2 text-right font-mono tabular-nums font-semibold ${scoreTone(
                          pg.aiExtractabilityScore
                        )}`}
                      >
                        {pg.aiExtractabilityScore}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#2e2e2e]">
                        {pg.wordCount}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#57626c]">
                        {pg.fleschReadingEase}
                      </td>
                      <td className="py-2.5 pl-3 text-[#2e2e2e]">
                        {pg.issues[0] || 'Clean SEO & Schema structure'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* SUB-TAB 5: Interactive Multi-Engine Ranking Q&A */}
      {subTab === 'ask' && (
        <div className="space-y-5">
          <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
            <div>
              <h3 className="text-base font-semibold text-[#003b4f]">
                Ask the 5-in-1 SEO, UX &amp; AI Ranking Advisor
              </h3>
              <p className="text-xs text-[#57626c] mt-0.5">
                Ask how to rank on multiple keywords across Google Search, Bing, ChatGPT Search, Perplexity, Gemini AI Overviews, and Claude with live site telemetry &amp; search citations.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {PRESET_PROMPTS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setQuestionInput(preset.question);
                    setKeywordsInput(preset.keywords.join(', '));
                  }}
                  className="rounded-lg border border-[#ccd9e0] bg-[#f7f9fa] hover:border-[#00749c] px-3 py-1.5 text-xs font-semibold text-[#003b4f] text-left cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <form onSubmit={(e) => void handleAskSubmit(e)} className="space-y-3">
              <div className="space-y-1">
                <label
                  htmlFor="wpc-advisor-keywords"
                  className="block text-xs font-semibold text-[#2e2e2e]"
                >
                  Target Keywords (comma-separated, optional)
                </label>
                <input
                  id="wpc-advisor-keywords"
                  type="text"
                  value={keywordsInput}
                  onChange={(e) => setKeywordsInput(e.target.value)}
                  placeholder="wordpress maintenance uk, woocommerce speed optimisation, white label wordpress agency"
                  className="w-full rounded-xl border border-[#ccd9e0] bg-white px-3.5 py-2 text-sm text-[#003b4f] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="wpc-advisor-question"
                  className="block text-xs font-semibold text-[#2e2e2e]"
                >
                  Your Strategy Question
                </label>
                <textarea
                  id="wpc-advisor-question"
                  rows={3}
                  required
                  minLength={4}
                  maxLength={2000}
                  value={questionInput}
                  onChange={(e) => setQuestionInput(e.target.value)}
                  placeholder="Ask how to beat UK competitors, improve conversion UX, or rank top for multiple keywords across Google Search & AI/LLM engines..."
                  className="w-full rounded-xl border border-[#ccd9e0] bg-white px-3.5 py-2.5 text-sm text-[#003b4f] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 flex items-center justify-between gap-3"
                >
                  <span>{error}</span>
                  <button
                    type="button"
                    onClick={onDismissError}
                    className="font-semibold underline underline-offset-2 shrink-0 cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#57626c]">
                  Uses Gemini AI synthesis + real site telemetry &amp; Python/C++ audit
                </span>
                <button
                  type="submit"
                  disabled={asking || questionInput.trim().length < 4}
                  className="inline-flex items-center gap-2 h-10 rounded-xl bg-[#003b4f] hover:bg-[#00749c] disabled:opacity-60 text-white px-4 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {asking ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{asking ? 'Researching…' : 'Ask AI Advisor'}</span>
                </button>
              </div>
            </form>
          </section>

          {/* Q&A History */}
          {snapshot && snapshot.askHistory.length > 0 && (
            <div className="space-y-4">
              {snapshot.askHistory.map((turn) => (
                <article
                  key={turn.id}
                  className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e9eff2] pb-3">
                    <h4 className="text-sm font-semibold text-[#003b4f]">
                      {turn.question}
                    </h4>
                    <span className="text-[11px] font-mono text-[#57626c] tabular-nums">
                      {turn.modelUsed ? `${turn.modelUsed} · ` : ''}
                      {new Date(turn.createdAtIso).toLocaleString('en-GB', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>

                  <div className="text-sm text-[#2e2e2e] whitespace-pre-wrap leading-relaxed">
                    {turn.answerMarkdown}
                  </div>

                  {turn.multiEngineChecklist.length > 0 && (
                    <div className="border-t border-[#e9eff2] pt-3 space-y-2">
                      <p className="text-xs font-semibold text-[#003b4f]">
                        Multi-Engine Action Checklist
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {turn.multiEngineChecklist.map((item, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl bg-[#f7f9fa] px-3.5 py-2.5 text-xs"
                          >
                            <p className="font-mono font-semibold text-[#00749c]">
                              {item.engine}
                            </p>
                            <p className="mt-0.5 text-[#2e2e2e] leading-relaxed">
                              {item.tactic}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {turn.citations.length > 0 && (
                    <div className="border-t border-[#e9eff2] pt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                      <span className="font-semibold text-[#57626c]">Sources:</span>
                      {turn.citations.map((c) => (
                        <a
                          key={c.url}
                          href={c.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#00749c] hover:text-[#003b4f] underline underline-offset-4"
                        >
                          <span className="truncate max-w-[220px]">
                            {c.title || new URL(c.url).hostname}
                          </span>
                          <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                        </a>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB: Content Strategy Intelligence (WPCP-P2.52-V01) */}
      {subTab === 'strategy' && snapshot?.contentStrategy && (
        <AdminContentStrategyTab
          strategy={snapshot.contentStrategy}
          refreshing={refreshingStrategy}
          busyBriefId={busyBriefId}
          busyRoute={busyStrategyRoute}
          onRefreshStrategy={async () => {
            if (onRefreshStrategy) await onRefreshStrategy();
          }}
          onQueueImprovement={async (input) => {
            if (onQueueContentImprovement) await onQueueContentImprovement(input);
          }}
          onCreateBrief={async (input) => {
            if (onCreateContentBrief) await onCreateContentBrief(input);
          }}
          onUpdateBrief={async (briefId, patch) => {
            if (onUpdateContentBrief) await onUpdateContentBrief(briefId, patch);
          }}
          onQueueBrief={async (briefId) => {
            if (onQueueContentBrief) await onQueueContentBrief(briefId);
          }}
          onDeleteBrief={async (briefId) => {
            if (onDeleteContentBrief) await onDeleteContentBrief(briefId);
          }}
          onOpenQueueTab={() => setSubTab('queue')}
        />
      )}

      {/* SUB-TAB: Conversion Intelligence & Lead Growth (WPCP-P2.53-V01) */}
      {subTab === 'conversion' && snapshot?.conversionIntelligence && (
        <AdminConversionIntelligenceTab
          data={snapshot.conversionIntelligence}
          busy={Boolean(busyProposalId || loading)}
          onQueueRecommendation={async (rec) => {
            if (onQueueConversionRecommendation) {
              await onQueueConversionRecommendation(rec);
            }
          }}
          onOpenLeadsTab={() => onSelectAdminTab('leads')}
          onUpdateFollowUpStatus={async (leadId, followUpId, status) => {
            if (onUpdateLeadFollowUpStatus) {
              await onUpdateLeadFollowUpStatus(leadId, followUpId, status);
            }
          }}
        />
      )}

      {/* SUB-TAB: Unified Business Intelligence & Executive Reporting (WPCP-P2.54-V01) */}
      {subTab === 'bi' && snapshot?.businessIntelligence && (
        <AdminBusinessIntelligenceTab
          data={snapshot.businessIntelligence}
          busy={Boolean(busyProposalId || loading)}
          onRefresh={onRefresh}
          onFetchReport={async (params) => {
            if (!onFetchBiReport) {
              throw new Error('BI report handler is unavailable in this mode.');
            }
            return onFetchBiReport(params);
          }}
          onExportReportCsv={async (params) => {
            if (!onExportBiReportCsv) {
              throw new Error('BI CSV export handler is unavailable in this mode.');
            }
            return onExportBiReportCsv(params);
          }}
          onQueueRecommendation={async (rec) => {
            if (onQueueBiRecommendation) {
              await onQueueBiRecommendation(rec);
            }
          }}
          onOpenQueueTab={() => setSubTab('queue')}
          onOpenLeadsTab={() => onSelectAdminTab('leads')}
          onFetchGrowthAnalytics={onFetchGrowthAnalytics}
          onExportGrowthAnalyticsCsv={onExportGrowthAnalyticsCsv}
        />
      )}

      {/* SUB-TAB: Advanced AI Intelligence Hub (WPCP-P2.57-V01) */}
      {subTab === 'platform' && (
        <AdminAdvisorPlatformTab
          snapshot={platformSnapshot}
          loading={platformLoading}
          error={platformError}
          onRefreshContext={async () => {
            if (onPlatformRefresh) await onPlatformRefresh();
          }}
          onGenerateStrategy={async (input) => {
            if (onPlatformGenerateStrategy) await onPlatformGenerateStrategy(input);
          }}
          onUpdateStrategy={async (id, patch) => {
            if (onPlatformUpdateStrategy) await onPlatformUpdateStrategy(id, patch);
          }}
          onConvertStrategyToPlan={async (id) => {
            if (onPlatformConvertStrategyToPlan) await onPlatformConvertStrategyToPlan(id);
          }}
          onCreatePlan={async (input) => {
            if (onPlatformCreatePlan) await onPlatformCreatePlan(input);
          }}
          onUpdatePlan={async (id, patch) => {
            if (onPlatformUpdatePlan) await onPlatformUpdatePlan(id, patch);
          }}
          onCreateResearch={async (input) => {
            if (onPlatformCreateResearch) await onPlatformCreateResearch(input);
          }}
          onSendChat={async (input) => {
            if (!onPlatformSendChat) throw new Error('Chat handler unavailable.');
            return onPlatformSendChat(input);
          }}
          onCreateMemory={async (input) => {
            if (onPlatformCreateMemory) await onPlatformCreateMemory(input);
          }}
          onUpdateMemory={async (id, patch) => {
            if (onPlatformUpdateMemory) await onPlatformUpdateMemory(id, patch);
          }}
          onValidateQuality={async (input) => {
            if (!onPlatformValidateQuality) throw new Error('Validator unavailable.');
            return onPlatformValidateQuality(input);
          }}
          onQueueRecommendation={async (input) => {
            if (onPlatformQueueRecommendation) await onPlatformQueueRecommendation(input);
          }}
          onOpenQueueTab={() => setSubTab('queue')}
          onOpenUkResearchTab={() => setSubTab('ukLocal')}
          onOpenClassicAskTab={() => setSubTab('ask')}
          onOpenTarget={(target) => {
            if (target.kind === 'advisorSubTab') {
              setSubTab(target.value as AdvisorSubTab);
              return;
            }
            if (target.kind === 'adminTab') {
              onSelectAdminTab(target.value);
            }
          }}
          onToggleFeature={onPlatformToggleFeature}
          onRunFeature={onPlatformRunFeature}
          onExportReport={onPlatformExportReport}
          onRetryLoad={onPlatformRetryLoad}
          healthState={healthState}
          checkingHealth={healthChecking}
          retryingHealth={retryingConnection}
          onRefreshHealth={onRefreshHealth}
          onRetryConnection={onRetryConnection}
          onSignInAgain={onSignInAgain}
          platformSettings={platformSettings}
          loadingSettings={loadingPlatformSettings}
          onRefreshSettings={onRefreshPlatformSettings}
          onSaveCareBotConfig={onSaveCareBotConfig}
          requestedSection={requestedPlatformSection}
          onClearRequestedSection={() => setRequestedPlatformSection(null)}
          operationsSnapshot={operationsSnapshot}
          operationsLoading={operationsLoading}
          operationsError={operationsError}
          onRefreshOperations={onRefreshOperations}
          onActivateAllReadyFeatures={onActivateAllReadyFeatures}
          onRunAllAvailableFeatures={onRunAllAvailableFeatures}
          onRunOperationsWorkflow={onRunOperationsWorkflow}
          onCancelOperationsJob={onCancelOperationsJob}
          onRetryOperationsJob={onRetryOperationsJob}
          onUpdateOperationsSchedule={onUpdateOperationsSchedule}
          onRunOperationsScheduleNow={onRunOperationsScheduleNow}
          onUpsertOperationsCompetitor={onUpsertOperationsCompetitor}
          onRemoveOperationsCompetitor={onRemoveOperationsCompetitor}
          onQueueOperationsRecommendation={onQueueOperationsRecommendation}
        />
      )}

      {/* SUB-TAB: Performance & GSC */}
      {subTab === 'performance' && snapshot?.performanceIntelligence && snapshot?.searchConsole && (
        <AdminAdvisorIntelligenceTab
          intelligence={snapshot.performanceIntelligence}
          searchConsole={snapshot.searchConsole}
          syncingGsc={syncingGsc}
          onSyncSearchConsole={async (days) => {
            if (onSyncSearchConsole) {
              await onSyncSearchConsole(days);
            }
          }}
        />
      )}

      {/* SUB-TAB: Automation & Logs */}
      {subTab === 'automation' && snapshot?.automationConfig && (
        <AdvisorAutomationAndLogsTab
          config={snapshot.automationConfig}
          jobs={snapshot.automationJobs || []}
          activityLog={activityLog}
          monitoring={snapshot.executionMonitoring}
          saving={savingAutomation}
          runningCycle={runningAutomationCycle}
          onSaveConfig={async (patch) => {
            if (onUpdateAutomationConfig) {
              await onUpdateAutomationConfig(patch);
            }
          }}
          onRunCycle={async (options) => {
            if (onRunAutomationCycle) {
              await onRunAutomationCycle(options);
            }
          }}
        />
      )}
    </div>
  );
}
