import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Clock,
  Code2,
  ExternalLink,
  FileSearch,
  Globe,
  Loader2,
  MapPin,
  MessageSquare,
  Plus,
  Radar,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import type {
  AdvisorPersonaBrief,
  AiAdvisorStoreSnapshot,
  BlogOpportunityBrief,
  UkRegionFocus,
} from '../../types/aiAdvisor';

export type AdvisorSubTab =
  | 'council'
  | 'competitors'
  | 'ukLocal'
  | 'blogPlan'
  | 'pages'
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
  backendUnavailable: boolean;
  error: string | null;
  initialSubTab?: AdvisorSubTab;
  initialSubTabKey?: number;
  onDismissError: () => void;
  onRefresh: () => void;
  onRunDailyAudit: () => void;
  onScanCompetitors: () => void;
  onRunUkResearch: (regionFocus: UkRegionFocus, seedTopic: string) => void;
  onUpdateSettings: (input: {
    competitorWatchlist?: string[];
    dailyAutoEnabled?: boolean;
  }) => Promise<void>;
  onAskQuestion: (question: string, targetKeywords: string[]) => Promise<void>;
  onSelectAdminTab: (tab: string) => void;
  onCreateBlogDraft: (opportunity: BlogOpportunityBrief) => void;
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
  backendUnavailable,
  error,
  initialSubTab = 'council',
  initialSubTabKey = 0,
  onDismissError,
  onRefresh,
  onRunDailyAudit,
  onScanCompetitors,
  onRunUkResearch,
  onUpdateSettings,
  onAskQuestion,
  onSelectAdminTab,
  onCreateBlogDraft,
}: AdminAiAdvisorPanelProps) {
  const [subTab, setSubTab] = useState<AdvisorSubTab>(initialSubTab);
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

  useEffect(() => {
    if (initialSubTabKey > 0) {
      setSubTab(initialSubTab);
    }
  }, [initialSubTab, initialSubTabKey]);

  const report = snapshot?.latestReport || null;
  const quant = report?.quantitative || null;
  const liveCompScan = snapshot?.liveCompetitorScan || null;
  const ukResearch = snapshot?.ukLocalResearch || null;
  const effectiveWatchlist =
    watchlistDraft ?? snapshot?.competitorWatchlist ?? [];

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
    return (
      <div className="rounded-2xl border border-[#dde6eb] bg-white p-6 space-y-4">
        <div className="flex items-start gap-3">
          <ShieldAlert
            className="h-5 w-5 text-[#8a5300] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="space-y-1.5">
            <h2 className="text-base font-semibold text-[#003b4f]">
              Full-Stack Server Required for Python + C++ + Gemini 4 AI Advisor
            </h2>
            <p className="text-sm text-[#57626c] leading-relaxed">
              The Daily AI Advisor runs Python 3.11 HTML/Schema analysis, native C++17 TF-IDF &amp; readability scoring, competitor inspections, and Google Search grounded Gemini 4 reports on the Node.js server. Launch the full-stack server to activate these live reports.
            </p>
          </div>
        </div>
      </div>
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
    await onAskQuestion(q, kwList);
    setQuestionInput('');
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
              className="rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-4 py-2.5 text-xs text-[#57626c] leading-relaxed"
            >
              {report.searchGroundingNotice}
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

      {/* Workspace Sub-Navigation Tabs */}
      <div
        role="tablist"
        aria-label="AI Advisor modules"
        className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#dde6eb] bg-white p-1.5 w-fit max-w-full"
      >
        {(
          [
            { id: 'council', label: '5-Persona Council & UK Demand', icon: Users },
            { id: 'competitors', label: 'Live Competitor Tracking', icon: Radar },
            { id: 'ukLocal', label: 'UK & Surrey Keyword Research', icon: MapPin },
            { id: 'blogPlan', label: 'UK Blog & Demand Plan', icon: BookOpen },
            { id: 'pages', label: '31-Page C++/Python Matrix', icon: FileSearch },
            { id: 'ask', label: 'Ask AI Advisor', icon: MessageSquare },
          ] as const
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
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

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
                        className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-4 space-y-1.5 text-xs"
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
    </div>
  );
}
