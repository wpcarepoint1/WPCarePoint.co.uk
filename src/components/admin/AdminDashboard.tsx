import { lazy, useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Bot,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Eye,
  EyeOff,
  Globe,
  Headphones,
  HelpCircle,
  Inbox,
  KeyRound,
  Layers,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';
import {
  isAdminPath,
  scrubAuthActionParamsFromUrl,
  validateNewPassword,
} from '../../lib/adminAuthUtils';
import { useSiteContent } from '../../context/SiteContentContext';
import { BUILTIN_BLOG_SLUGS } from '../../lib/blogContent';
import {
  evaluateSeoCatalogHealth,
  routePathToSeoDocId,
  type CanonicalRouteSeoEntry,
} from '../../lib/seoRegistry';
import {
  AdminBackendUnavailableError,
  AdminUnauthorizedError,
  approveAdvisorProposal,
  askAiAdvisor,
  classifyAdminFetchFailure,
  createContentBrief,
  deleteAppointmentRecord,
  deleteBlogArticle,
  deleteCarePlan,
  deleteClientLead,
  deleteContentBrief,
  deleteFaqItem,
  deletePageSeo,
  deletePortfolioItem,
  deleteServiceTrack,
  dismissAdvisorProposal,
  executeAdvisorProposal,
  fetchAdminAuthStatus,
  fetchAdvisorBackendHealth,
  generateAdvisorProposals,
  isStaticAdminSession,
  loadAdminWorkspace,
  loadAiAdvisorSnapshot,
  loginAdminPassword,
  logoutAdminSession,
  runWithBoundedRetry,
  markAppointmentConvertedToLead,
  queueContentImprovement,
  refreshContentStrategy,
  rejectAdvisorProposal,
  rescheduleAppointmentSlot,
  retryAdvisorProposalExecution,
  rollbackAdvisorExecution,
  runAdvisorAutomationCycle,
  runAiAdvisorDailyAudit,
  runUkLocalKeywordResearch,
  saveBlogArticle,
  saveBookingSchedule,
  saveCareBotConfig,
  saveCarePlan,
  saveClientLead,
  saveFaqItem,
  savePageSeo,
  savePortfolioItem,
  saveServiceTrack,
  saveSiteSettings,
  scanLiveCompetitors,
  seedDefaultSiteData,
  sendBriefToApprovalQueue,
  setupFirstRunPassword,
  syncSearchConsole,
  updateBlogArticleStatus,
  toggleManualSlotBlock,
  transitionAdvisorProposalStatus,
  updateAdvisorAutomationConfig,
  updateAdvisorProposal,
  updateAiAdvisorSettings,
  updateAppointmentDetails,
  updateContentBrief,
  addLeadFollowUp,
  addLeadNote,
  downloadBusinessIntelligenceReportCsv,
  downloadAdminLeadsExport,
  downloadGrowthAnalyticsCsv,
  fetchBusinessIntelligenceReport,
  fetchGrowthAnalytics,
  loadEnquiryNotificationStatus,
  queueBusinessRecommendation,
  queueConversionRecommendation,
  updateLeadFollowUp,
  verifyAdvisorExecution,
  type AdminAuthMode,
  type AdminSessionPayload,
  type AdminWorkspaceSnapshot,
  type AdvisorBlogProposalDraft,
  type AdvisorImprovementProposalDraft,
  type AdvisorSeoProposalDraft,
  type AiAdvisorStoreSnapshot,
  type BlogOpportunityBrief,
  type UkRegionFocus,
} from '../../lib/adminService';
import type {
  AdvisorAutomationConfig,
  AdvisorProposalCategory,
  ContentBriefInput,
  ContentBriefPatch,
} from '../../types/aiAdvisor';
import { AdminOverviewTab } from './AdminOverviewTab';
import { AdminAiAdvisorPanel, type AdvisorSubTab } from './AdminAiAdvisorPanel';
import { AdminBusinessIntelligenceTab } from './AdminBusinessIntelligenceTab';
import { AdminBrandTab } from './AdminBrandTab';
import {
  AdminCarePlansTab,
  AdminFaqsTab,
  AdminPortfolioTab,
  AdminServicesTab,
} from './AdminContentTabs';
import { AdminPortfolioManagerTab } from './AdminPortfolioManagerTab';
import { AdminAppointmentsTab } from './AdminAppointmentsTab';
import { AdminGuidesTab } from './AdminGuidesTab';
import { AdminSeoTab, type SeoWorkspaceView } from './AdminSeoTab';
import { AdminLeadsTab } from './AdminLeadsTab';
import {
  AdminAccountSystemTab,
  AdminAuditTab,
  AdminCareBotTab,
} from './AdminSystemTabs';
import { AdminCareOperationsTab } from './AdminCareOperationsTab';
import {
  acknowledgeCareReminderApi,
  addCareIncidentNoteApi,
  archiveCareClientApi,
  archiveCareWebsiteApi,
  completeCareTaskApi,
  createCareBackupApi,
  createCareClientApi,
  createCareIncidentApi,
  createCareSecurityIssueApi,
  createCareTaskApi,
  createCareWebsiteApi,
  downloadCareReportCsvApi,
  fetchCareOverview,
  generateCareReportApi,
  queueCareRecommendationApi,
  rescheduleCareTaskApi,
  runCareAutomationApi,
  runCareWebsiteCheckApi,
  updateCareBackupApi,
  updateCareIncidentApi,
  updateCareSecurityIssueApi,
} from '../../lib/careOperationsService';
import type { CareOperationsStoreSnapshot } from '../../types/careOperations';
import { AdminSupportDeskTab } from './AdminSupportDeskTab';
import {
  acknowledgeSupportReminderApi,
  addSupportTicketEntryApi,
  archiveSupportTicketApi,
  createIncidentFromTicketApi,
  createKbArticleApi,
  createSupportTicketApi,
  createTaskFromTicketApi,
  downloadSupportReportCsvApi,
  fetchSupportOverview,
  generateSupportReportApi,
  queueSupportRecommendationApi,
  runSupportAutomationApi,
  saveSupportSlaSettingsApi,
  updateKbArticleApi,
  updateSupportTicketApi,
} from '../../lib/supportDeskService';
import type { SupportDeskSnapshot } from '../../types/supportDesk';
import {
  askAdvisorPlatformChatApi,
  convertStrategyToPlanApi,
  createActionPlanApi,
  createCentralResearchApi,
  createProjectMemoryApi,
  exportPlatformReportApi,
  fetchAdvisorPlatform,
  fetchAdvisorPlatformSettingsApi,
  generateBusinessStrategyApi,
  queuePlatformRecommendationApi,
  refreshAdvisorPlatformContext,
  runPlatformFeatureApi,
  togglePlatformFeatureApi,
  updateActionPlanApi,
  updateBusinessStrategyApi,
  updateProjectMemoryApi,
  validateRecommendationQualityApi,
} from '../../lib/advisorPlatformService';
import type {
  AdvisorClientHealthState,
  AdvisorPlatformSnapshot,
  AiPlatformSettingsSummary,
} from '../../types/advisorPlatform';
import {
  activateAllReadyFeaturesApi,
  cancelOperationsJobApi,
  enqueueOperationsWorkflowApi,
  fetchAiOperations,
  queueOperationsRecommendationApi,
  removeOperationsCompetitorApi,
  retryOperationsJobApi,
  runAllAvailableFeaturesApi,
  runOperationsScheduleNowApi,
  updateOperationsScheduleApi,
  upsertOperationsCompetitorApi,
} from '../../lib/aiOperationsService';
import type { AiOperationsSnapshot } from '../../types/aiOperations';

const INITIAL_ADVISOR_HEALTH: AdvisorClientHealthState = {
  backendStatus: 'connecting',
  authStatus: 'connecting',
  providerStatus: 'connecting',
  storageStatus: 'unknown',
  isStaticBrowserMode: false,
  lastCheckedIso: null,
  lastSuccessIso: null,
  lastFailureIso: null,
  latencyMs: null,
  retryAttempt: 0,
  errorCode: null,
  issueMessage: null,
  diagnosticDetail: null,
  recommendedAction: null,
  serverHealth: null,
};

type TabId =
  | 'overview'
  | 'bi'
  | 'advisor'
  | 'care'
  | 'support'
  | 'appointments'
  | 'leads'
  | 'brand'
  | 'services'
  | 'carePlans'
  | 'faqs'
  | 'portfolio'
  | 'seo'
  | 'cwvAudit'
  | 'guides'
  | 'carebot'
  | 'audit'
  | 'system';

type NavGroup = 'Workspace' | 'Website Content' | 'Operations & Security';

interface AdminDashboardProps {
  onClose: () => void;
}

const EMPTY_SNAPSHOT: AdminWorkspaceSnapshot = {
  siteSettings: null,
  services: [],
  carePlans: [],
  faqs: [],
  portfolio: [],
  seoPages: [],
  blogPosts: [],
  leads: [],
  appointments: [],
  blockedSlots: [],
  bookingSchedule: null,
  carebotConfig: null,
  auditLogs: [],
};

export default function AdminDashboard({ onClose }: AdminDashboardProps) {
  const {
    applySiteSettingsOverride,
    applyServicesOverride,
    applyCarePlansOverride,
    applyFaqsOverride,
    applyPortfolioOverride,
    applySeoPagesOverride,
    applyBlogPostsOverride,
    applyCareBotOverride,
  } = useSiteContent();

  const isDedicatedRoute =
    typeof window !== 'undefined' && isAdminPath(window.location.pathname);

  // Auth status & ephemeral in-memory session state (never persisted to localStorage)
  const [statusLoading, setStatusLoading] = useState(true);
  const [authMode, setAuthMode] = useState<AdminAuthMode | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [sessionMode, setSessionMode] =
    useState<Exclude<AdminAuthMode, 'setup-required'>>('claimed');
  const [sessionExpiresAt, setSessionExpiresAt] = useState<number | null>(null);

  const [passwordInput, setPasswordInput] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [setupPasswordInput, setSetupPasswordInput] = useState('');
  const [setupConfirmInput, setSetupConfirmInput] = useState('');
  const [showSetupPassword, setShowSetupPassword] = useState(false);
  const [showSetupConfirm, setShowSetupConfirm] = useState(false);
  const [setupAttemptedSubmit, setSetupAttemptedSubmit] = useState(false);

  const [submittingAuth, setSubmittingAuth] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [seoViewRequest, setSeoViewRequest] = useState<{
    view: SeoWorkspaceView;
    key: number;
  }>({ view: 'routes', key: 0 });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [snapshot, setSnapshot] = useState<AdminWorkspaceSnapshot>(EMPTY_SNAPSHOT);
  const [loadingData, setLoadingData] = useState(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);

  // Daily AI Advisor state
  const [advisorSnapshot, setAdvisorSnapshot] =
    useState<AiAdvisorStoreSnapshot | null>(null);
  const [advisorLoading, setAdvisorLoading] = useState(false);
  const [advisorRunningAudit, setAdvisorRunningAudit] = useState(false);
  const [advisorScanningCompetitors, setAdvisorScanningCompetitors] =
    useState(false);
  const [advisorRunningUkResearch, setAdvisorRunningUkResearch] =
    useState(false);
  const [advisorAsking, setAdvisorAsking] = useState(false);
  const [advisorSavingWatchlist, setAdvisorSavingWatchlist] = useState(false);
  const [advisorGeneratingProposals, setAdvisorGeneratingProposals] =
    useState(false);
  const [advisorBusyProposalId, setAdvisorBusyProposalId] = useState<string | null>(
    null
  );
  const [advisorBusyExecutionId, setAdvisorBusyExecutionId] = useState<string | null>(
    null
  );
  const [advisorSyncingGsc, setAdvisorSyncingGsc] = useState(false);
  const [advisorRefreshingStrategy, setAdvisorRefreshingStrategy] = useState(false);
  const [advisorBusyBriefId, setAdvisorBusyBriefId] = useState<string | null>(null);
  const [advisorBusyStrategyRoute, setAdvisorBusyStrategyRoute] = useState<string | null>(null);
  const [advisorRunningAutomation, setAdvisorRunningAutomation] = useState(false);
  const [advisorSavingAutomation, setAdvisorSavingAutomation] = useState(false);
  const [advisorBackendUnavailable, setAdvisorBackendUnavailable] =
    useState(false);
  const [advisorError, setAdvisorError] = useState<string | null>(null);
  const [careSnapshot, setCareSnapshot] = useState<CareOperationsStoreSnapshot | null>(null);
  const [enquiryNotificationStatus, setEnquiryNotificationStatus] = useState<
    import('../../lib/adminTypes').EnquiryNotificationConfigStatus | null
  >(null);
  const [careLoading, setCareLoading] = useState(false);
  const [careError, setCareError] = useState<string | null>(null);
  const [supportSnapshot, setSupportSnapshot] = useState<SupportDeskSnapshot | null>(null);
  const [supportLoading, setSupportLoading] = useState(false);
  const [supportError, setSupportError] = useState<string | null>(null);
  const [platformSnapshot, setPlatformSnapshot] = useState<AdvisorPlatformSnapshot | null>(null);
  const [platformLoading, setPlatformLoading] = useState(false);
  const [platformError, setPlatformError] = useState<string | null>(null);
  const [platformSettings, setPlatformSettings] = useState<AiPlatformSettingsSummary | null>(null);
  const [platformSettingsLoading, setPlatformSettingsLoading] = useState(false);
  const [operationsSnapshot, setOperationsSnapshot] = useState<AiOperationsSnapshot | null>(null);
  const [operationsLoading, setOperationsLoading] = useState(false);
  const [operationsError, setOperationsError] = useState<string | null>(null);
  const [advisorHealth, setAdvisorHealth] =
    useState<AdvisorClientHealthState>(INITIAL_ADVISOR_HEALTH);
  const [advisorHealthChecking, setAdvisorHealthChecking] = useState(false);
  const [advisorRetryingConnection, setAdvisorRetryingConnection] = useState(false);
  const [advisorSubTabRequest, setAdvisorSubTabRequest] = useState<{
    tab: AdvisorSubTab;
    key: number;
  }>({ tab: 'platform', key: 0 });
  const [pendingBlogDraft, setPendingBlogDraft] =
    useState<BlogOpportunityBrief | null>(null);
  const [blogCreateSignal, setBlogCreateSignal] = useState(0);

  const passwordInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const advisorInFlightRef = useRef<Promise<boolean> | null>(null);
  const platformInFlightRef = useRef<Promise<boolean> | null>(null);
  const healthInFlightRef = useRef<Promise<boolean> | null>(null);
  const operationsInFlightRef = useRef(false);
  const operationsPollErrorsRef = useRef(0);
  const pollErrorCountRef = useRef(0);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
      toastTimerRef.current = null;
    }, 3400);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    scrubAuthActionParamsFromUrl(true);
  }, []);

  const checkBackendAuthStatus = useCallback(async () => {
    setStatusLoading(true);
    setAuthError(null);
    try {
      const status = await fetchAdminAuthStatus();
      setAuthMode(status.mode);
    } catch {
      setAuthMode('static');
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkBackendAuthStatus();
  }, [checkBackendAuthStatus]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [sidebarOpen]);

  useEffect(() => {
    if (isDedicatedRoute || authToken) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isDedicatedRoute, authToken, onClose]);

  const handleSessionExpired = useCallback(
    (message = 'Your admin session expired. Enter your password again.') => {
      setAuthToken(null);
      setSessionExpiresAt(null);
      setSnapshot(EMPTY_SNAPSHOT);
      setAdvisorSnapshot(null);
      setPlatformSnapshot(null);
      setOperationsSnapshot(null);
      setPlatformSettings(null);
      setAdvisorBackendUnavailable(false);
      setAdvisorError(null);
      setPlatformError(null);
      setOperationsSnapshot(null);
      setOperationsLoading(false);
      setOperationsError(null);
      setAdvisorHealth({
        ...INITIAL_ADVISOR_HEALTH,
        backendStatus: 'unavailable',
        authStatus: 'auth_required',
        providerStatus: 'unavailable',
        storageStatus: 'unknown',
        errorCode: 'auth_expired',
        issueMessage: message,
        recommendedAction: 'Sign in again with your administrator password.',
        lastFailureIso: new Date().toISOString(),
      });
      setLastRefreshedAt(null);
      setDataError(null);
      setAuthError(null);
      setAuthNotice(message);
      void checkBackendAuthStatus();
    },
    [checkBackendAuthStatus]
  );

  const runMutation = useCallback(
    async <T,>(fn: (token: string) => Promise<T>): Promise<T> => {
      if (!authToken) {
        throw new AdminUnauthorizedError();
      }
      try {
        return await fn(authToken);
      } catch (err) {
        if (err instanceof AdminUnauthorizedError) {
          handleSessionExpired(err.message);
        }
        throw err;
      }
    },
    [authToken, handleSessionExpired]
  );

  const refreshWorkspace = useCallback(async () => {
    if (!authToken) return;
    setLoadingData(true);
    setDataError(null);
    try {
      const data = await loadAdminWorkspace(authToken);
      setSnapshot(data);
      setLastRefreshedAt(new Date().toISOString());
      if (data.siteSettings) applySiteSettingsOverride(data.siteSettings);
      if (data.services.length > 0) applyServicesOverride(data.services);
      if (data.carePlans.length > 0) applyCarePlansOverride(data.carePlans);
      if (data.faqs.length > 0) applyFaqsOverride(data.faqs);
      if (data.portfolio.length > 0) applyPortfolioOverride(data.portfolio);
      applySeoPagesOverride(data.seoPages);
      applyBlogPostsOverride(data.blogPosts);
      if (data.carebotConfig) applyCareBotOverride(data.carebotConfig);
    } catch (err) {
      if (err instanceof AdminUnauthorizedError) {
        handleSessionExpired(err.message);
        return;
      }
      setDataError(
        err instanceof Error
          ? err.message
          : 'Could not load workspace data from the admin backend.'
      );
    } finally {
      setLoadingData(false);
    }
  }, [
    authToken,
    handleSessionExpired,
    applySiteSettingsOverride,
    applyServicesOverride,
    applyCarePlansOverride,
    applyFaqsOverride,
    applyPortfolioOverride,
    applySeoPagesOverride,
    applyBlogPostsOverride,
    applyCareBotOverride,
  ]);

  const recordAdvisorFailureHealth = useCallback(
    (err: unknown, staticMode = false) => {
      const info = classifyAdminFetchFailure(err);
      const nowIso = new Date().toISOString();
      setAdvisorHealth((prev) => ({
        ...prev,
        backendStatus:
          info.code === 'timeout'
            ? 'timeout'
            : info.code === 'auth_expired'
              ? prev.backendStatus
              : 'unavailable',
        authStatus:
          staticMode || info.code === 'static_host_no_backend'
            ? 'auth_required'
            : info.code === 'auth_expired'
              ? 'auth_required'
              : prev.authStatus,
        providerStatus:
          info.code === 'provider_config_missing'
            ? 'provider_config_required'
            : info.code === 'provider_error'
              ? 'provider_error'
              : info.code === 'timeout'
                ? 'timeout'
                : 'unavailable',
        storageStatus: staticMode ? 'unavailable' : prev.storageStatus,
        isStaticBrowserMode: staticMode || info.code === 'static_host_no_backend',
        lastCheckedIso: nowIso,
        lastFailureIso: nowIso,
        errorCode: info.code,
        issueMessage: info.message,
        diagnosticDetail: info.detail,
        recommendedAction: info.recommendedAction,
      }));
    },
    []
  );

  const refreshAdvisorHealth = useCallback(async (): Promise<boolean> => {
    if (!authToken) return false;
    if (healthInFlightRef.current) return healthInFlightRef.current;

    if (isStaticAdminSession(authToken)) {
      const nowIso = new Date().toISOString();
      setAdvisorHealth({
        ...INITIAL_ADVISOR_HEALTH,
        backendStatus: 'unavailable',
        authStatus: 'auth_required',
        providerStatus: 'unavailable',
        storageStatus: 'unavailable',
        isStaticBrowserMode: true,
        lastCheckedIso: nowIso,
        lastFailureIso: nowIso,
        errorCode: 'static_host_no_backend',
        issueMessage:
          'This session is running in browser-only static mode because no Node.js/Express backend is reachable on this host.',
        diagnosticDetail: 'GET /api/admin/auth/status returned non-JSON or HTTP 404.',
        recommendedAction:
          'Open /69admin on your full-stack Node.js/Express server to use AI Advisor, Control Centre, Reports Centre, and Execution History.',
      });
      return false;
    }

    const promise = (async () => {
      setAdvisorHealthChecking(true);
      try {
        const { health, latencyMs } = await fetchAdvisorBackendHealth(authToken);
        setAdvisorHealth((prev) => ({
          ...prev,
          backendStatus: health.backend.status,
          authStatus: health.auth.status,
          providerStatus: health.provider.status,
          storageStatus: health.storage.status,
          isStaticBrowserMode: false,
          lastCheckedIso: health.checkedAtIso,
          lastSuccessIso: health.checkedAtIso,
          latencyMs,
          errorCode: null,
          issueMessage: health.provider.issue,
          diagnosticDetail: null,
          recommendedAction: health.summary.recommendedAction,
          serverHealth: health,
        }));
        return health.ok;
      } catch (err) {
        if (err instanceof AdminUnauthorizedError) {
          handleSessionExpired(err.message);
          return false;
        }
        recordAdvisorFailureHealth(err, false);
        return false;
      } finally {
        setAdvisorHealthChecking(false);
        healthInFlightRef.current = null;
      }
    })();

    healthInFlightRef.current = promise;
    return promise;
  }, [authToken, handleSessionExpired, recordAdvisorFailureHealth]);

  const refreshAdvisor = useCallback(
    async (options?: { silent?: boolean }): Promise<boolean> => {
      if (!authToken) return false;
      if (advisorInFlightRef.current) return advisorInFlightRef.current;

      const silent = Boolean(options?.silent);
      const staticSession = isStaticAdminSession(authToken);
      const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();

      const promise = (async () => {
        if (!silent) {
          setAdvisorLoading(true);
          setAdvisorError(null);
        }
        try {
          const adv = await loadAiAdvisorSnapshot(authToken);
          const finishedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
          const latencyMs = Math.max(0, Math.round(finishedAt - startedAt));
          const nowIso = new Date().toISOString();
          pollErrorCountRef.current = 0;
          setAdvisorSnapshot(adv);
          setAdvisorBackendUnavailable(false);
          setAdvisorHealth((prev) => ({
            ...prev,
            backendStatus: 'connected',
            authStatus: 'connected',
            providerStatus:
              prev.serverHealth?.provider.status ??
              (adv.geminiConfigured ? 'connected' : 'provider_config_required'),
            storageStatus: 'connected',
            isStaticBrowserMode: false,
            lastCheckedIso: nowIso,
            lastSuccessIso: nowIso,
            latencyMs,
            retryAttempt: 0,
            errorCode: null,
            issueMessage: prev.serverHealth?.provider.issue ?? null,
            diagnosticDetail: null,
            recommendedAction: prev.serverHealth?.summary.recommendedAction ?? null,
          }));
          return true;
        } catch (err) {
          if (err instanceof AdminUnauthorizedError) {
            handleSessionExpired(err.message);
            return false;
          }
          pollErrorCountRef.current += 1;
          recordAdvisorFailureHealth(err, staticSession);
          if (err instanceof AdminBackendUnavailableError) {
            setAdvisorBackendUnavailable(true);
          } else if (!silent) {
            setAdvisorError(
              err instanceof Error ? err.message : 'Unable to load AI Advisor status.'
            );
          }
          return false;
        } finally {
          if (!silent) {
            setAdvisorLoading(false);
          }
          advisorInFlightRef.current = null;
        }
      })();

      advisorInFlightRef.current = promise;
      return promise;
    },
    [authToken, handleSessionExpired, recordAdvisorFailureHealth]
  );

  useEffect(() => {
    if (authToken) {
      pollErrorCountRef.current = 0;
      void refreshWorkspace();
      void refreshAdvisorHealth();
      void refreshAdvisor();
    }
  }, [authToken, refreshWorkspace, refreshAdvisorHealth, refreshAdvisor]);

  const advisorNeedsBootstrapPoll = Boolean(
    authToken &&
      !isStaticAdminSession(authToken) &&
      !advisorBackendUnavailable &&
      (!advisorSnapshot ||
        !advisorSnapshot.latestReport ||
        !advisorSnapshot.liveCompetitorScan ||
        !advisorSnapshot.ukLocalResearch ||
        advisorSnapshot.proposals.length === 0)
  );

  useEffect(() => {
    if (!advisorNeedsBootstrapPoll) return;
    let attempts = 0;
    const timer = window.setInterval(() => {
      attempts += 1;
      if (attempts > 24 || pollErrorCountRef.current >= 2) {
        window.clearInterval(timer);
        return;
      }
      void refreshAdvisor({ silent: true });
    }, 3500);
    return () => window.clearInterval(timer);
  }, [advisorNeedsBootstrapPoll, refreshAdvisor]);

  useEffect(() => {
    if (
      (activeTab === 'advisor' || activeTab === 'bi') &&
      authToken &&
      !isStaticAdminSession(authToken) &&
      !advisorBackendUnavailable &&
      (!advisorSnapshot ||
        !advisorSnapshot.latestReport ||
        !advisorSnapshot.liveCompetitorScan ||
        !advisorSnapshot.ukLocalResearch)
    ) {
      void refreshAdvisor({ silent: Boolean(advisorSnapshot) });
    }
  }, [activeTab, authToken, advisorBackendUnavailable, advisorSnapshot, refreshAdvisor]);

  const refreshCare = useCallback(async () => {
    if (!authToken || isStaticAdminSession(authToken)) return;
    setCareLoading(true);
    setCareError(null);
    try {
      const snap = await fetchCareOverview(authToken);
      setCareSnapshot(snap);
    } catch (err) {
      if (err instanceof AdminUnauthorizedError) {
        handleSessionExpired();
        return;
      }
      setCareError(err instanceof Error ? err.message : 'Unable to load Care & Maintenance data.');
    } finally {
      setCareLoading(false);
    }
  }, [authToken, handleSessionExpired]);

  const refreshSupport = useCallback(async () => {
    if (!authToken || isStaticAdminSession(authToken)) return;
    setSupportLoading(true);
    setSupportError(null);
    try {
      const snap = await fetchSupportOverview(authToken);
      setSupportSnapshot(snap);
    } catch (err) {
      if (err instanceof AdminUnauthorizedError) {
        handleSessionExpired();
        return;
      }
      setSupportError(err instanceof Error ? err.message : 'Unable to load Support Desk data.');
    } finally {
      setSupportLoading(false);
    }
  }, [authToken, handleSessionExpired]);

  useEffect(() => {
    if (
      (activeTab === 'care' || activeTab === 'support') &&
      authToken &&
      !isStaticAdminSession(authToken) &&
      !careSnapshot
    ) {
      void refreshCare();
    }
  }, [activeTab, authToken, careSnapshot, refreshCare]);

  useEffect(() => {
    if (activeTab === 'leads' && authToken && !isStaticAdminSession(authToken)) {
      void loadEnquiryNotificationStatus(authToken)
        .then((status) => setEnquiryNotificationStatus(status))
        .catch(() => {});
    }
  }, [activeTab, authToken]);

  const refreshOperations = useCallback(async (): Promise<boolean> => {
    if (!authToken || isStaticAdminSession(authToken)) return false;
    setOperationsLoading(true);
    setOperationsError(null);
    try {
      const ops = await fetchAiOperations(authToken);
      operationsPollErrorsRef.current = 0;
      setOperationsSnapshot(ops);
      return true;
    } catch (err) {
      if (err instanceof AdminUnauthorizedError) {
        handleSessionExpired(err.message);
        return false;
      }
      const info = classifyAdminFetchFailure(err);
      setOperationsError(info.message);
      return false;
    } finally {
      setOperationsLoading(false);
    }
  }, [authToken, handleSessionExpired]);

  const refreshPlatform = useCallback(async (): Promise<boolean> => {
    if (!authToken || isStaticAdminSession(authToken)) return false;
    if (platformInFlightRef.current) return platformInFlightRef.current;

    const promise = (async () => {
      setPlatformLoading(true);
      setPlatformError(null);
      try {
        const snap = await fetchAdvisorPlatform(authToken);
        setPlatformSnapshot(snap);
        setAdvisorHealth((prev) => ({
          ...prev,
          lastSuccessIso: new Date().toISOString(),
        }));
        void fetchAdvisorPlatformSettingsApi(authToken)
          .then((cfg) => setPlatformSettings(cfg))
          .catch((err) => {
            if (err instanceof AdminUnauthorizedError) {
              handleSessionExpired(err.message);
            }
          });
        void refreshOperations();
        return true;
      } catch (err) {
        if (err instanceof AdminUnauthorizedError) {
          handleSessionExpired(err.message);
          return false;
        }
        const info = classifyAdminFetchFailure(err);
        setPlatformError(info.message);
        recordAdvisorFailureHealth(err, false);
        return false;
      } finally {
        setPlatformLoading(false);
        platformInFlightRef.current = null;
      }
    })();

    platformInFlightRef.current = promise;
    return promise;
  }, [authToken, handleSessionExpired, recordAdvisorFailureHealth, refreshOperations]);

  const retryAdvisorConnection = useCallback(async () => {
    if (advisorRetryingConnection) return;
    setAdvisorRetryingConnection(true);
    setAdvisorError(null);
    setPlatformError(null);
    pollErrorCountRef.current = 0;
    setAdvisorHealth((prev) => ({
      ...prev,
      backendStatus: 'connecting',
      retryAttempt: 0,
    }));
    try {
      await checkBackendAuthStatus();
      if (!authToken || isStaticAdminSession(authToken)) {
        await refreshAdvisorHealth();
        return;
      }
      await runWithBoundedRetry(
        async () => {
          const { health, latencyMs } = await fetchAdvisorBackendHealth(authToken);
          setAdvisorHealth((prev) => ({
            ...prev,
            backendStatus: health.backend.status,
            authStatus: health.auth.status,
            providerStatus: health.provider.status,
            storageStatus: health.storage.status,
            isStaticBrowserMode: false,
            lastCheckedIso: health.checkedAtIso,
            lastSuccessIso: health.checkedAtIso,
            latencyMs,
            errorCode: null,
            issueMessage: health.provider.issue,
            diagnosticDetail: null,
            recommendedAction: health.summary.recommendedAction,
            serverHealth: health,
          }));
          if (!health.ok) {
            throw new AdminBackendUnavailableError('Local workspace storage is unavailable.', {
              code: 'server_error',
              statusCode: 503,
              recommendedAction: 'Check local server storage permissions and retry.',
            });
          }
        },
        {
          maxRetries: 2,
          baseDelayMs: 500,
          onRetry: (attempt) => {
            setAdvisorHealth((prev) => ({ ...prev, retryAttempt: attempt }));
          },
        }
      );
      setAdvisorBackendUnavailable(false);
      await Promise.all([refreshAdvisor(), refreshPlatform()]);
    } catch (err) {
      if (err instanceof AdminUnauthorizedError) {
        handleSessionExpired(err.message);
        return;
      }
      recordAdvisorFailureHealth(err, isStaticAdminSession(authToken));
      setAdvisorBackendUnavailable(true);
    } finally {
      setAdvisorRetryingConnection(false);
    }
  }, [
    advisorRetryingConnection,
    authToken,
    checkBackendAuthStatus,
    handleSessionExpired,
    recordAdvisorFailureHealth,
    refreshAdvisor,
    refreshAdvisorHealth,
    refreshPlatform,
  ]);

  useEffect(() => {
    if (
      activeTab === 'advisor' &&
      authToken &&
      !isStaticAdminSession(authToken) &&
      !advisorBackendUnavailable &&
      !platformSnapshot &&
      !platformError
    ) {
      void refreshPlatform();
    }
  }, [activeTab, authToken, advisorBackendUnavailable, platformSnapshot, platformError, refreshPlatform]);

  const hasActiveOperationsJob = Boolean(
    operationsSnapshot &&
      (operationsSnapshot.metrics.runningJobs > 0 ||
        operationsSnapshot.metrics.queuedJobs > 0 ||
        operationsSnapshot.metrics.retryingJobs > 0)
  );

  useEffect(() => {
    if (
      activeTab !== 'advisor' ||
      !authToken ||
      isStaticAdminSession(authToken) ||
      !hasActiveOperationsJob
    ) {
      return;
    }
    operationsPollErrorsRef.current = 0;
    const timer = window.setInterval(() => {
      if (operationsInFlightRef.current || operationsPollErrorsRef.current >= 2) {
        return;
      }
      operationsInFlightRef.current = true;
      void fetchAiOperations(authToken)
        .then((ops) => {
          operationsPollErrorsRef.current = 0;
          setOperationsSnapshot(ops);
        })
        .catch((err) => {
          if (err instanceof AdminUnauthorizedError) {
            handleSessionExpired(err.message);
            return;
          }
          operationsPollErrorsRef.current += 1;
          if (operationsPollErrorsRef.current >= 2) {
            const info = classifyAdminFetchFailure(err);
            setOperationsError(info.message);
          }
        })
        .finally(() => {
          operationsInFlightRef.current = false;
        });
    }, 3500);
    return () => window.clearInterval(timer);
  }, [activeTab, authToken, hasActiveOperationsJob]);

  useEffect(() => {
    if (activeTab === 'support' && authToken && !isStaticAdminSession(authToken) && !supportSnapshot) {
      void refreshSupport();
    }
  }, [activeTab, authToken, supportSnapshot, refreshSupport]);

  const applyAuthenticatedSession = (session: AdminSessionPayload) => {
    setAuthToken(session.token);
    setSessionMode(session.mode);
    setSessionExpiresAt(session.expiresAt);
    setAuthMode(session.mode);
    setAuthError(null);
    setAuthNotice(null);
  };

  const handlePasswordLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!passwordInput) {
      setAuthError('Please enter your admin password.');
      return;
    }
    setSubmittingAuth(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      const session = await loginAdminPassword(
        passwordInput,
        authMode === 'static'
      );
      setPasswordInput('');
      setShowLoginPassword(false);
      applyAuthenticatedSession(session);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to verify admin password.'
      );
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleFirstRunSetup = async (e: FormEvent) => {
    e.preventDefault();
    setSetupAttemptedSubmit(true);
    setAuthError(null);
    setAuthNotice(null);

    const validation = validateNewPassword(setupPasswordInput, setupConfirmInput);
    if (!validation.canSubmit) {
      setAuthError(validation.errorMessage || 'Please check your password entries.');
      return;
    }

    setSubmittingAuth(true);
    try {
      const session = await setupFirstRunPassword(setupPasswordInput);
      setSetupPasswordInput('');
      setSetupConfirmInput('');
      setShowSetupPassword(false);
      setShowSetupConfirm(false);
      setSetupAttemptedSubmit(false);
      applyAuthenticatedSession(session);
      showToast('Admin password saved and workspace unlocked.');
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Could not save the admin password.'
      );
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleSignOut = async () => {
    const tokenToRevoke = authToken;
    setAuthToken(null);
    setSessionExpiresAt(null);
    setSnapshot(EMPTY_SNAPSHOT);
    setLastRefreshedAt(null);
    setDataError(null);
    setAuthError(null);
    setPasswordInput('');
    setShowLoginPassword(false);
    if (tokenToRevoke) {
      await logoutAdminSession(tokenToRevoke);
    }
    setAuthNotice('Admin workspace locked. Enter your password to sign back in.');
    await checkBackendAuthStatus();
    window.requestAnimationFrame(() => {
      passwordInputRef.current?.focus();
    });
  };

  const handleSeedDefaults = async () => {
    if (!authToken) return;
    setSeeding(true);
    try {
      await runMutation((token) => seedDefaultSiteData(token));
      await refreshWorkspace();
      showToast('Default WPCarePoint site content imported into Admin Workspace.');
    } catch (err) {
      if (!(err instanceof AdminUnauthorizedError)) {
        setDataError('Failed to import default site data.');
      }
    } finally {
      setSeeding(false);
    }
  };

  const newLeadCount = snapshot.leads.filter((l) => l.status === 'new').length;
  const upcomingAppointmentCount = snapshot.appointments.filter(
    (a) =>
      (a.status === 'confirmed' || a.status === 'rescheduled') &&
      a.date >= new Date().toISOString().slice(0, 10)
  ).length;
  const customPublishedBlogRoutes: CanonicalRouteSeoEntry[] = snapshot.blogPosts
    .filter((a) => a.status === 'published' && !BUILTIN_BLOG_SLUGS.has(a.slug))
    .map((a) => {
      const routePath = `/blog/${a.slug}/`;
      return {
        docId: routePathToSeoDocId(routePath),
        routePath,
        canonicalUrl: `https://wpcarepoint.co.uk${routePath}`,
        pageLabel: a.title,
        category: 'Partner & Guides',
        schemaType: 'Article + BreadcrumbList',
        defaultTitle: a.metaTitle || a.title,
        defaultDescription: a.description,
        coreProtected: false,
      };
    });
  const seoWarningCount = evaluateSeoCatalogHealth(
    snapshot.seoPages,
    customPublishedBlogRoutes
  ).warningCount;

  const pendingAdvisorCount = (advisorSnapshot?.proposals || []).filter(
    (p) => p.status === 'pending' || p.status === 'new'
  ).length;

  const navItems: Array<{
    id: TabId;
    label: string;
    group: NavGroup;
    icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { id: 'overview', label: 'Overview', group: 'Workspace', icon: LayoutDashboard },
    { id: 'bi', label: 'Business Intelligence', group: 'Workspace', icon: BarChart3 },
    {
      id: 'advisor',
      label: 'AI Advisor',
      group: 'Workspace',
      icon: Sparkles,
      badge: pendingAdvisorCount > 0 ? pendingAdvisorCount : undefined,
    },
    {
      id: 'care',
      label: 'Care & Maintenance',
      group: 'Workspace',
      icon: Wrench,
      badge:
        careSnapshot && careSnapshot.summary.metrics.overdueTasks + careSnapshot.summary.metrics.openIncidents > 0
          ? careSnapshot.summary.metrics.overdueTasks + careSnapshot.summary.metrics.openIncidents
          : undefined,
    },
    {
      id: 'support',
      label: 'Support Desk',
      group: 'Workspace',
      icon: Headphones,
      badge:
        supportSnapshot &&
        supportSnapshot.metrics.newTickets + supportSnapshot.metrics.escalatedTickets > 0
          ? supportSnapshot.metrics.newTickets + supportSnapshot.metrics.escalatedTickets
          : undefined,
    },
    {
      id: 'appointments',
      label: 'Appointments',
      group: 'Workspace',
      icon: Calendar,
      badge: upcomingAppointmentCount > 0 ? upcomingAppointmentCount : undefined,
    },
    {
      id: 'leads',
      label: 'Enquiries & Leads',
      group: 'Workspace',
      icon: Inbox,
      badge: newLeadCount,
    },
    { id: 'brand', label: 'Site & Brand', group: 'Website Content', icon: Settings },
    { id: 'services', label: 'Services', group: 'Website Content', icon: Layers },
    { id: 'carePlans', label: 'Care Plans', group: 'Website Content', icon: ShieldCheck },
    { id: 'faqs', label: 'FAQs', group: 'Website Content', icon: HelpCircle },
    { id: 'portfolio', label: 'Portfolio', group: 'Website Content', icon: Briefcase },
    {
      id: 'seo',
      label: 'SEO & Metadata',
      group: 'Website Content',
      icon: Search,
      badge: seoWarningCount > 0 ? seoWarningCount : undefined,
    },
    {
      id: 'cwvAudit',
      label: 'CWV & SEO Audit',
      group: 'Website Content',
      icon: Activity,
    },
    { id: 'guides', label: 'Blog Management', group: 'Website Content', icon: BookOpen },
    { id: 'carebot', label: 'CareBot AI', group: 'Operations & Security', icon: Bot },
    { id: 'audit', label: 'Audit Log', group: 'Operations & Security', icon: ClipboardList },
    {
      id: 'system',
      label: 'Password & System',
      group: 'Operations & Security',
      icon: SlidersHorizontal,
    },
  ];

  const currentNav =
    activeTab === 'seo' && seoViewRequest.view === 'cwvAudit'
      ? navItems.find((n) => n.id === 'cwvAudit') || navItems[0]
      : navItems.find((n) => n.id === activeTab) || navItems[0];

  const navGroups: NavGroup[] = [
    'Workspace',
    'Website Content',
    'Operations & Security',
  ];

  const setupValidation = validateNewPassword(
    setupPasswordInput,
    setupConfirmInput
  );

  const shellPositionClass = isDedicatedRoute
    ? 'min-h-screen'
    : 'fixed inset-0 z-[80]';

  /* ==========================================================================
   * GATE 1: Initial Auth Status Check
   * ======================================================================== */
  if (statusLoading && !authToken) {
    return (
      <div
        role={isDedicatedRoute ? undefined : 'dialog'}
        aria-modal={isDedicatedRoute ? undefined : true}
        aria-label="Loading admin access"
        className={`${shellPositionClass} flex items-center justify-center bg-[#f7f9fa] p-4`}
      >
        <div className="rounded-2xl border border-[#dde6eb] bg-white px-8 py-7 text-center shadow-lg space-y-3">
          <Loader2
            className="mx-auto h-7 w-7 animate-spin text-[#00749c]"
            aria-hidden="true"
          />
          <p className="text-sm font-semibold text-[#003b4f]">
            Checking admin security status…
          </p>
        </div>
      </div>
    );
  }

  /* ==========================================================================
   * GATE 2A / 2B: Password-Only First-Run Setup or Unlock Form
   * ======================================================================== */
  if (!authToken) {
    const isSetupRequired = authMode === 'setup-required';

    return (
      <div
        role={isDedicatedRoute ? undefined : 'dialog'}
        aria-modal={isDedicatedRoute ? undefined : true}
        aria-labelledby="wpc-admin-signin-heading"
        className={`${shellPositionClass} flex flex-col justify-between bg-[#f7f9fa] bg-architectural-grid p-4 sm:p-6 overflow-y-auto`}
      >
        <div className="max-w-md w-full mx-auto flex items-center justify-between pt-1 pb-3">
          <span className="inline-flex items-center gap-2 text-xs font-mono text-[#57626c]">
            <Lock className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
            <span>/69admin · Password Protected</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#dde6eb] bg-white px-3 py-1.5 text-xs font-semibold text-[#003b4f] hover:border-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] cursor-pointer"
          >
            <Globe className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
            <span>Return to Website</span>
          </button>
        </div>

        <div className="w-full max-w-md mx-auto rounded-3xl border border-[#dde6eb] bg-white p-7 sm:p-8 shadow-[0_24px_60px_-30px_rgba(0,59,79,0.22)] space-y-6 my-auto">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-2.5">
              <BrandLogo size={38} surface="light" />
              <div>
                <p className="text-sm font-semibold text-[#003b4f] leading-tight">
                  WPCarePoint UK
                </p>
                <p className="text-[11px] text-[#57626c]">Operations Workspace</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#dde6eb] text-[#57626c] hover:text-[#003b4f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] cursor-pointer"
              aria-label="Close admin panel"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-1.5">
            <h1
              id="wpc-admin-signin-heading"
              className="text-2xl font-semibold tracking-tight text-[#003b4f]"
            >
              {isSetupRequired ? 'Set Admin Password' : 'Admin Sign In'}
            </h1>
            <p className="text-sm text-[#57626c]">
              {isSetupRequired
                ? 'Choose a strong password to lock the WPCarePoint admin dashboard. No email or Gmail account is required.'
                : 'Enter your administrator password to manage wpcarepoint.co.uk. No email or Gmail sign-in required.'}
            </p>
          </div>

          {authNotice && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-xl border border-[#b3e4cc] bg-[#e7f7ef] p-3 text-xs text-[#0d653b] leading-relaxed"
            >
              {authNotice}
            </div>
          )}

          {authError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 leading-relaxed"
            >
              {authError}
            </div>
          )}

          {isSetupRequired ? (
            <form
              onSubmit={(e) => void handleFirstRunSetup(e)}
              noValidate
              className="space-y-4"
            >
              <div className="space-y-1">
                <label
                  htmlFor="wpc-setup-password"
                  className="block text-xs font-semibold text-[#2e2e2e]"
                >
                  New Admin Password
                </label>
                <div className="relative">
                  <input
                    id="wpc-setup-password"
                    type={showSetupPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    disabled={submittingAuth}
                    value={setupPasswordInput}
                    onChange={(e) => setSetupPasswordInput(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full rounded-xl border border-[#ccd9e0] bg-white px-3.5 py-2.5 pr-11 text-sm text-[#003b4f] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20 disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSetupPassword((prev) => !prev)}
                    aria-label={
                      showSetupPassword ? 'Hide password' : 'Show password'
                    }
                    aria-pressed={showSetupPassword}
                    className="absolute inset-y-0 right-0 inline-flex w-10 items-center justify-center text-[#57626c] hover:text-[#003b4f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-r-xl cursor-pointer"
                  >
                    {showSetupPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <ul
                aria-label="Password requirements"
                className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3 text-[11px]"
              >
                {[
                  { ok: setupValidation.minLength, label: '8+ characters' },
                  { ok: setupValidation.hasUppercase, label: 'Uppercase (A–Z)' },
                  { ok: setupValidation.hasLowercase, label: 'Lowercase (a–z)' },
                  { ok: setupValidation.hasNumber, label: 'Number (0–9)' },
                ].map((rule) => (
                  <li
                    key={rule.label}
                    className={`inline-flex items-center gap-1.5 font-medium ${
                      rule.ok ? 'text-[#0d653b]' : 'text-[#57626c]'
                    }`}
                  >
                    <CheckCircle2
                      className={`h-3.5 w-3.5 shrink-0 ${
                        rule.ok ? 'text-[#0d653b]' : 'text-[#9aa8b4]'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{rule.label}</span>
                  </li>
                ))}
              </ul>

              <div className="space-y-1">
                <label
                  htmlFor="wpc-setup-confirm-password"
                  className="block text-xs font-semibold text-[#2e2e2e]"
                >
                  Confirm Admin Password
                </label>
                <div className="relative">
                  <input
                    id="wpc-setup-confirm-password"
                    type={showSetupConfirm ? 'text' : 'password'}
                    required
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    disabled={submittingAuth}
                    value={setupConfirmInput}
                    onChange={(e) => setSetupConfirmInput(e.target.value)}
                    placeholder="Re-enter your password"
                    aria-invalid={
                      setupConfirmInput.length > 0 && !setupValidation.matches
                    }
                    className="w-full rounded-xl border border-[#ccd9e0] bg-white px-3.5 py-2.5 pr-11 text-sm text-[#003b4f] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20 disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSetupConfirm((prev) => !prev)}
                    aria-label={
                      showSetupConfirm
                        ? 'Hide confirmation password'
                        : 'Show confirmation password'
                    }
                    aria-pressed={showSetupConfirm}
                    className="absolute inset-y-0 right-0 inline-flex w-10 items-center justify-center text-[#57626c] hover:text-[#003b4f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-r-xl cursor-pointer"
                  >
                    {showSetupConfirm ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {(setupConfirmInput.length > 0 || setupAttemptedSubmit) &&
                  !setupValidation.matches && (
                    <p className="text-[11px] font-medium text-red-700 pt-0.5">
                      Passwords do not match.
                    </p>
                  )}
              </div>

              <button
                type="submit"
                disabled={submittingAuth}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] rounded-xl bg-[#00749c] hover:bg-[#003b4f] disabled:opacity-60 text-white px-5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] focus-visible:ring-offset-2 cursor-pointer"
              >
                {submittingAuth ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <KeyRound className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {submittingAuth
                    ? 'Saving Password…'
                    : 'Create Admin Password & Unlock'}
                </span>
              </button>
            </form>
          ) : (
            <form
              onSubmit={(e) => void handlePasswordLogin(e)}
              className="space-y-4"
            >
              <div className="space-y-1">
                <label
                  htmlFor="wpc-admin-password"
                  className="block text-xs font-semibold text-[#2e2e2e]"
                >
                  Admin Password
                </label>
                <div className="relative">
                  <input
                    id="wpc-admin-password"
                    ref={passwordInputRef}
                    type={showLoginPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    disabled={submittingAuth}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Enter administrator password"
                    className="w-full rounded-xl border border-[#ccd9e0] bg-white px-3.5 py-2.5 pr-11 text-sm text-[#003b4f] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20 disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    aria-label={
                      showLoginPassword ? 'Hide password' : 'Show password'
                    }
                    aria-pressed={showLoginPassword}
                    className="absolute inset-y-0 right-0 inline-flex w-10 items-center justify-center text-[#57626c] hover:text-[#003b4f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-r-xl cursor-pointer"
                  >
                    {showLoginPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submittingAuth}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] rounded-xl bg-[#003b4f] hover:bg-[#00749c] disabled:opacity-60 text-white px-5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] focus-visible:ring-offset-2 cursor-pointer"
              >
                {submittingAuth ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Lock className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {submittingAuth ? 'Unlocking…' : 'Unlock Admin Workspace'}
                </span>
              </button>
            </form>
          )}

          <p className="text-[11px] text-[#57626c] text-center leading-relaxed">
            Protected by server-verified password authentication. You can also set{' '}
            <code className="font-mono text-[#003b4f]">ADMIN_PASSCODE</code> in Settings → Secrets.
          </p>
        </div>

        <p className="text-center text-[11px] font-mono text-[#57626c] pt-3 pb-1">
          Noindex Protected · Password-Only Admin Access
        </p>
      </div>
    );
  }

  /* ==========================================================================
   * AUTHENTICATED ADMIN WORKSPACE
   * ======================================================================== */
  const renderNavContent = (isCompactDesktop: boolean) => (
    <>
      <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
        <div className="inline-flex items-center gap-2.5 min-w-0">
          <BrandLogo
            size={36}
            surface="dark"
            decorative={!isCompactDesktop}
            alt="WPCarePoint"
          />
          {!isCompactDesktop && (
            <div className="min-w-0">
              <p className="text-sm font-semibold leading-tight truncate">
                WPCarePoint
              </p>
              <p className="text-[11px] text-[#00b2d4] font-mono uppercase tracking-wider truncate">
                Admin Suite
              </p>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-lg hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00b2d4] cursor-pointer"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <nav
        className="flex-1 overflow-y-auto px-3 py-4 space-y-5"
        aria-label="Admin sections"
      >
        {navGroups.map((group) => {
          const groupItems = navItems.filter((item) => item.group === group);
          if (groupItems.length === 0) return null;
          return (
            <div key={group} className="space-y-1">
              {!isCompactDesktop ? (
                <p className="px-3 pb-1 text-[10px] font-mono font-semibold uppercase tracking-[0.14em] text-white/55">
                  {group}
                </p>
              ) : (
                <div className="mx-2 my-1 border-t border-white/10" aria-hidden="true" />
              )}
              {groupItems.map((item) => {
                const Icon = item.icon;
                const active =
                  item.id === 'cwvAudit'
                    ? activeTab === 'seo' && seoViewRequest.view === 'cwvAudit'
                    : item.id === 'seo'
                      ? activeTab === 'seo' && seoViewRequest.view !== 'cwvAudit'
                      : activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    title={isCompactDesktop ? item.label : undefined}
                    aria-label={item.label}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => {
                      if (item.id === 'cwvAudit') {
                        setSeoViewRequest((prev) => ({
                          view: 'cwvAudit',
                          key: prev.key + 1,
                        }));
                        setActiveTab('seo');
                      } else if (item.id === 'seo') {
                        setSeoViewRequest((prev) => ({
                          view: 'routes',
                          key: prev.key + 1,
                        }));
                        setActiveTab('seo');
                      } else {
                        setActiveTab(item.id);
                      }
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center ${
                      isCompactDesktop ? 'justify-center px-2' : 'justify-between px-3'
                    } min-h-[40px] rounded-xl py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00b2d4] cursor-pointer ${
                      active
                        ? 'bg-[#00749c] text-white shadow-sm'
                        : 'text-white/85 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span className="inline-flex items-center gap-3 min-w-0">
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {!isCompactDesktop && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </span>
                    {!isCompactDesktop &&
                      typeof item.badge === 'number' &&
                      item.badge > 0 && (
                        <span className="ml-2 rounded-md bg-[#00b2d4] px-1.5 py-0.5 text-[10px] font-mono font-bold text-[#003b4f] tabular-nums">
                          {item.badge}
                        </span>
                      )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-2.5 shrink-0">
        <div
          className={`flex items-center ${
            isCompactDesktop ? 'justify-center' : 'gap-2.5'
          } min-w-0 px-1`}
        >
          <span className="h-8 w-8 rounded-full bg-[#00749c] text-xs font-semibold inline-flex items-center justify-center shrink-0">
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          {!isCompactDesktop && (
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">
                WPCarePoint Admin
              </p>
              <p className="text-[11px] text-white/75 truncate">
                {sessionMode === 'static' || isStaticAdminSession(authToken)
                  ? 'Static Browser Mode (No Server)'
                  : 'Owner · Password Session'}
              </p>
            </div>
          )}
        </div>

        <div className={isCompactDesktop ? 'space-y-2' : 'grid grid-cols-2 gap-2'}>
          <button
            type="button"
            title="View live website"
            onClick={onClose}
            className="w-full inline-flex items-center justify-center gap-1.5 h-9 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00b2d4] cursor-pointer"
          >
            <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {!isCompactDesktop && <span>Live Site</span>}
          </button>
          <button
            type="button"
            title="Lock and sign out"
            onClick={() => void handleSignOut()}
            className="w-full inline-flex items-center justify-center gap-1.5 h-9 rounded-lg border border-white/20 hover:bg-white/10 text-xs font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00b2d4] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {!isCompactDesktop && <span>Sign Out</span>}
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div
      className={`${
        isDedicatedRoute ? 'min-h-screen' : 'fixed inset-0 z-[80]'
      } flex bg-[#f7f9fa] text-[#2e2e2e]`}
    >
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-[82] bg-[#002330]/45 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile Slide-Over Sidebar */}
      <aside
        aria-label="Mobile admin navigation"
        className={`fixed inset-y-0 left-0 z-[85] w-64 bg-[#003b4f] text-white flex flex-col transition-transform duration-200 lg:hidden ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {renderNavContent(false)}
      </aside>

      {/* Desktop Collapsible Sidebar */}
      <aside
        aria-label="Admin navigation"
        className={`hidden lg:flex shrink-0 bg-[#003b4f] text-white flex-col transition-[width] duration-200 sticky top-0 h-screen ${
          sidebarCollapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {renderNavContent(sidebarCollapsed)}
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 shrink-0 border-b border-[#dde6eb] bg-white px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[#dde6eb] text-[#003b4f] hover:border-[#00749c] cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              className="hidden lg:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#dde6eb] text-[#003b4f] hover:border-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] cursor-pointer"
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#57626c]">
                <span className="hidden sm:inline">{currentNav.group}</span>
                <ChevronRight className="hidden sm:inline h-3 w-3" aria-hidden="true" />
                <span className="text-[#00749c] font-semibold">/69admin</span>
              </div>
              <h1 className="text-base sm:text-lg font-semibold text-[#003b4f] truncate leading-tight">
                {currentNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {toast && (
              <span
                role="status"
                aria-live="polite"
                className="hidden md:inline-flex items-center gap-1.5 rounded-lg bg-[#e7f7ef] border border-[#b3e4cc] px-3 py-1.5 text-xs font-semibold text-[#0d653b]"
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{toast}</span>
              </span>
            )}
            <button
              type="button"
              disabled={loadingData}
              aria-busy={loadingData}
              onClick={() => void refreshWorkspace()}
              className="inline-flex items-center gap-1.5 h-9 rounded-lg border border-[#dde6eb] bg-white hover:border-[#00749c] px-3 text-xs font-semibold text-[#003b4f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {toast && (
            <div
              role="status"
              aria-live="polite"
              className="md:hidden mb-4 flex items-center gap-2 rounded-xl bg-[#e7f7ef] border border-[#b3e4cc] px-3.5 py-2.5 text-xs font-semibold text-[#0d653b]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{toast}</span>
            </div>
          )}

          {dataError && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 flex items-center justify-between gap-3"
            >
              <span>{dataError}</span>
              <button
                type="button"
                onClick={() => setDataError(null)}
                aria-label="Dismiss error"
                className="text-xs font-semibold underline underline-offset-2 shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {loadingData && !lastRefreshedAt ? (
            <div
              role="status"
              aria-live="polite"
              className="space-y-4 animate-pulse"
            >
              <div className="h-24 rounded-2xl border border-[#dde6eb] bg-white" />
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-32 rounded-2xl border border-[#dde6eb] bg-white"
                  />
                ))}
              </div>
              <div className="h-64 rounded-2xl border border-[#dde6eb] bg-white" />
            </div>
          ) : (
            activeTab === 'overview' && (
              <AdminOverviewTab
                snapshot={snapshot}
                role="admin"
                seeding={seeding}
                loadingData={loadingData}
                lastRefreshedAt={lastRefreshedAt}
                authToken={authToken}
                onCreateBlogPost={() => {
                  setBlogCreateSignal((n) => n + 1);
                  setActiveTab('guides');
                }}
                onSeedDefaults={() => void handleSeedDefaults()}
                advisorSnapshot={advisorSnapshot}
                advisorRunningAudit={advisorRunningAudit}
                advisorScanningCompetitors={advisorScanningCompetitors}
                advisorRunningUkResearch={advisorRunningUkResearch}
                advisorBackendUnavailable={advisorBackendUnavailable}
                onRunAdvisorAudit={() => {
                  if (!authToken || advisorRunningAudit) return;
                  setAdvisorRunningAudit(true);
                  setAdvisorError(null);
                  void runMutation((token) => runAiAdvisorDailyAudit(token))
                    .then((res) => {
                      setAdvisorSnapshot(res.snapshot);
                      setActiveTab('advisor');
                      showToast(
                        `Daily AI Advisor audit finished (${res.report.quantitative.scores.overall}/100).`
                      );
                    })
                    .catch((err) => {
                      if (err instanceof AdminUnauthorizedError) return;
                      if (err instanceof AdminBackendUnavailableError) {
                        setAdvisorBackendUnavailable(true);
                      } else {
                        setAdvisorError(
                          err instanceof Error
                            ? err.message
                            : 'Failed to run daily AI Advisor audit.'
                        );
                      }
                    })
                    .finally(() => setAdvisorRunningAudit(false));
                }}
                onScanCompetitors={() => {
                  if (!authToken || advisorScanningCompetitors) return;
                  setAdvisorScanningCompetitors(true);
                  setAdvisorError(null);
                  void runMutation((token) => scanLiveCompetitors(token))
                    .then((res) => {
                      setAdvisorSnapshot(res.snapshot);
                      setAdvisorSubTabRequest((prev) => ({
                        tab: 'competitors',
                        key: prev.key + 1,
                      }));
                      setActiveTab('advisor');
                      showToast(
                        `Scanned ${res.scan.agenciesReachable}/${res.scan.agenciesScanned} UK competitors live.`
                      );
                    })
                    .catch((err) => {
                      if (err instanceof AdminUnauthorizedError) return;
                      if (err instanceof AdminBackendUnavailableError) {
                        setAdvisorBackendUnavailable(true);
                      } else {
                        setAdvisorError(
                          err instanceof Error
                            ? err.message
                            : 'Failed to run live competitor scan.'
                        );
                      }
                    })
                    .finally(() => setAdvisorScanningCompetitors(false));
                }}
                onRunUkResearch={() => {
                  if (!authToken || advisorRunningUkResearch) return;
                  setAdvisorRunningUkResearch(true);
                  setAdvisorError(null);
                  void runMutation((token) =>
                    runUkLocalKeywordResearch(token, 'All England & Surrey', '')
                  )
                    .then((res) => {
                      setAdvisorSnapshot(res.snapshot);
                      setAdvisorSubTabRequest((prev) => ({
                        tab: 'ukLocal',
                        key: prev.key + 1,
                      }));
                      setActiveTab('advisor');
                      showToast(
                        `UK & Surrey research ready (${res.research.ukLocalReadinessScore}/100 local readiness).`
                      );
                    })
                    .catch((err) => {
                      if (err instanceof AdminUnauthorizedError) return;
                      if (err instanceof AdminBackendUnavailableError) {
                        setAdvisorBackendUnavailable(true);
                      } else {
                        setAdvisorError(
                          err instanceof Error
                            ? err.message
                            : 'Failed to run UK & Surrey keyword research.'
                        );
                      }
                    })
                    .finally(() => setAdvisorRunningUkResearch(false));
                }}
                onSelectTab={(tab) => {
                  if (tab === 'advisor:competitors') {
                    setAdvisorSubTabRequest((prev) => ({
                      tab: 'competitors',
                      key: prev.key + 1,
                    }));
                    setActiveTab('advisor');
                    return;
                  }
                  if (tab === 'advisor:ukLocal') {
                    setAdvisorSubTabRequest((prev) => ({
                      tab: 'ukLocal',
                      key: prev.key + 1,
                    }));
                    setActiveTab('advisor');
                    return;
                  }
                  if (tab === 'advisor:queue' || tab === 'advisor') {
                    setAdvisorSubTabRequest((prev) => ({
                      tab: 'queue',
                      key: prev.key + 1,
                    }));
                    setActiveTab('advisor');
                    return;
                  }
                  if (tab === 'seo-cwv-audit') {
                    setSeoViewRequest((prev) => ({
                      view: 'cwvAudit',
                      key: prev.key + 1,
                    }));
                    setActiveTab('seo');
                    return;
                  }
                  if (tab === 'seo-analyzer') {
                    setSeoViewRequest((prev) => ({
                      view: 'analyzer',
                      key: prev.key + 1,
                    }));
                    setActiveTab('seo');
                    return;
                  }
                  if (tab === 'seo') {
                    setSeoViewRequest((prev) => ({
                      view: 'routes',
                      key: prev.key + 1,
                    }));
                  }
                  setActiveTab(tab as TabId);
                }}
              />
            )
          )}

          {activeTab === 'bi' && (
            authToken && isStaticAdminSession(authToken) ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
                Business Intelligence requires the live Express backend session. Static fallback sessions do not have access to server-side analytics stores.
              </div>
            ) : advisorSnapshot?.businessIntelligence ? (
              <AdminBusinessIntelligenceTab
                data={advisorSnapshot.businessIntelligence}
                busy={advisorLoading}
                onRefresh={() => {
                  void refreshAdvisor({ silent: false });
                }}
                onFetchReport={async (params) =>
                  runMutation((token) => fetchBusinessIntelligenceReport(token, params))
                }
                onExportReportCsv={async (params) => {
                  const exported = await runMutation((token) =>
                    downloadBusinessIntelligenceReportCsv(token, params)
                  );
                  showToast(`Exported ${exported.filename}`);
                  return exported;
                }}
                onFetchGrowthAnalytics={async (params) =>
                  runMutation((token) => fetchGrowthAnalytics(token, params))
                }
                onExportGrowthAnalyticsCsv={async (params) => {
                  const exported = await runMutation((token) =>
                    downloadGrowthAnalyticsCsv(token, params)
                  );
                  showToast(`Exported ${exported.filename}`);
                  return exported;
                }}
                onQueueRecommendation={async (rec) => {
                  setAdvisorError(null);
                  try {
                    const res = await runMutation((token) =>
                      queueBusinessRecommendation(token, {
                        recommendationId: rec.id,
                        title: rec.title,
                        businessArea: rec.businessArea,
                        targetRouteOrModule: rec.targetRouteOrModule,
                        suggestedAction: rec.implementationSteps.join(' '),
                        priority: rec.priority,
                        verifiedEvidence: rec.verifiedEvidence,
                        aiInterpretation: rec.aiInterpretation,
                        expectedBenefit: rec.expectedBenefit,
                      })
                    );
                    setAdvisorSnapshot(res.snapshot);
                    showToast('Queued BI recommendation for human approval.');
                  } catch (err) {
                    if (!(err instanceof AdminUnauthorizedError)) {
                      setAdvisorError(
                        err instanceof Error
                          ? err.message
                          : 'Could not queue BI recommendation.'
                      );
                    }
                  }
                }}
                onOpenQueueTab={() => {
                  setAdvisorSubTabRequest((prev) => ({ tab: 'queue', key: prev.key + 1 }));
                  setActiveTab('advisor');
                }}
                onOpenLeadsTab={() => setActiveTab('leads')}
              />
            ) : (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
                {advisorLoading ? (
                  <div className="flex items-center justify-center gap-2 text-sm text-[#6c757d]">
                    <Loader2 className="h-4 w-4 animate-spin text-[#00749c]" />
                    Loading Business Intelligence analytics…
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-sm font-medium text-[#2e2e2e]">
                      {advisorError || 'Business Intelligence data is not loaded yet.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => void refreshAdvisor({ silent: false })}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#00749c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#003b4f] cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Retry Loading BI
                    </button>
                  </div>
                )}
              </div>
            )
          )}

          {activeTab === 'advisor' && (
            <AdminAiAdvisorPanel
              snapshot={advisorSnapshot}
              loading={advisorLoading}
              runningAudit={advisorRunningAudit}
              scanningCompetitors={advisorScanningCompetitors}
              runningUkResearch={advisorRunningUkResearch}
              asking={advisorAsking}
              savingWatchlist={advisorSavingWatchlist}
              generatingProposals={advisorGeneratingProposals}
              busyProposalId={advisorBusyProposalId}
              busyExecutionId={advisorBusyExecutionId}
              syncingGsc={advisorSyncingGsc}
              refreshingStrategy={advisorRefreshingStrategy}
              busyBriefId={advisorBusyBriefId}
              busyStrategyRoute={advisorBusyStrategyRoute}
              backendUnavailable={advisorBackendUnavailable}
              error={advisorError}
              initialSubTab={advisorSubTabRequest.tab}
              initialSubTabKey={advisorSubTabRequest.key}
              onDismissError={() => setAdvisorError(null)}
              onRetryConnection={() => {
                void retryAdvisorConnection();
              }}
              healthState={advisorHealth}
              healthChecking={advisorHealthChecking}
              retryingConnection={advisorRetryingConnection}
              onRefreshHealth={() => {
                void refreshAdvisorHealth();
              }}
              onSignInAgain={() => {
                handleSessionExpired('Please sign in again with your administrator password.');
              }}
              onPlatformRetryLoad={() => {
                void refreshPlatform();
              }}
              onRefresh={() => {
                void refreshAdvisorHealth();
                void refreshAdvisor();
                void refreshPlatform();
              }}
              onRunDailyAudit={() => {
                if (!authToken || advisorRunningAudit) return;
                setAdvisorRunningAudit(true);
                setAdvisorError(null);
                void runMutation((token) => runAiAdvisorDailyAudit(token))
                  .then((res) => {
                    setAdvisorSnapshot(res.snapshot);
                    showToast(
                      `Completed daily audit (${res.report.quantitative.scores.overall}/100).`
                    );
                  })
                  .catch((err) => {
                    if (err instanceof AdminUnauthorizedError) return;
                    if (err instanceof AdminBackendUnavailableError) {
                      setAdvisorBackendUnavailable(true);
                    } else {
                      setAdvisorError(
                        err instanceof Error
                          ? err.message
                          : 'Failed to run daily AI Advisor audit.'
                      );
                    }
                  })
                  .finally(() => setAdvisorRunningAudit(false));
              }}
              onScanCompetitors={() => {
                if (!authToken || advisorScanningCompetitors) return;
                setAdvisorScanningCompetitors(true);
                setAdvisorError(null);
                void runMutation((token) => scanLiveCompetitors(token))
                  .then((res) => {
                    setAdvisorSnapshot(res.snapshot);
                    showToast(
                      `Live scan finished (${res.scan.agenciesReachable}/${res.scan.agenciesScanned} UK competitors inspected).`
                    );
                  })
                  .catch((err) => {
                    if (err instanceof AdminUnauthorizedError) return;
                    if (err instanceof AdminBackendUnavailableError) {
                      setAdvisorBackendUnavailable(true);
                    } else {
                      setAdvisorError(
                        err instanceof Error
                          ? err.message
                          : 'Failed to run live competitor scan.'
                      );
                    }
                  })
                  .finally(() => setAdvisorScanningCompetitors(false));
              }}
              onRunUkResearch={(regionFocus: UkRegionFocus, seedTopic: string) => {
                if (!authToken || advisorRunningUkResearch) return;
                setAdvisorRunningUkResearch(true);
                setAdvisorError(null);
                void runMutation((token) =>
                  runUkLocalKeywordResearch(token, regionFocus, seedTopic)
                )
                  .then((res) => {
                    setAdvisorSnapshot(res.snapshot);
                    showToast(
                      `Completed ${res.research.regionFocus} keyword research (${res.research.ukLocalReadinessScore}/100 local readiness).`
                    );
                  })
                  .catch((err) => {
                    if (err instanceof AdminUnauthorizedError) return;
                    if (err instanceof AdminBackendUnavailableError) {
                      setAdvisorBackendUnavailable(true);
                    } else {
                      setAdvisorError(
                        err instanceof Error
                          ? err.message
                          : 'Failed to run UK & Surrey keyword research.'
                      );
                    }
                  })
                  .finally(() => setAdvisorRunningUkResearch(false));
              }}
              onGenerateProposals={async (customTopic?: string) => {
                if (!authToken || advisorGeneratingProposals) return;
                setAdvisorGeneratingProposals(true);
                setAdvisorError(null);
                try {
                  const res = await runMutation((token) =>
                    generateAdvisorProposals(token, customTopic)
                  );
                  setAdvisorSnapshot(res.snapshot);
                  showToast('Prepared new competitor-beating blog & SEO work.');
                } catch (err) {
                  if (err instanceof AdminUnauthorizedError) return;
                  if (err instanceof AdminBackendUnavailableError) {
                    setAdvisorBackendUnavailable(true);
                  } else {
                    setAdvisorError(
                      err instanceof Error
                        ? err.message
                        : 'Unable to auto-prepare blog & SEO proposals.'
                    );
                  }
                } finally {
                  setAdvisorGeneratingProposals(false);
                }
              }}
              onForceScanCompetitors={() => {
                if (!authToken || advisorScanningCompetitors) return;
                setAdvisorScanningCompetitors(true);
                setAdvisorError(null);
                void runMutation((token) =>
                  scanLiveCompetitors(token, { force: true })
                )
                  .then((res) => {
                    setAdvisorSnapshot(res.snapshot);
                    showToast(
                      `Forced live scan finished (${res.scan.agenciesReachable}/${res.scan.agenciesScanned} UK competitors inspected).`
                    );
                  })
                  .catch((err) => {
                    if (err instanceof AdminUnauthorizedError) return;
                    if (err instanceof AdminBackendUnavailableError) {
                      setAdvisorBackendUnavailable(true);
                    } else {
                      setAdvisorError(
                        err instanceof Error
                          ? err.message
                          : 'Failed to force live competitor scan.'
                      );
                    }
                  })
                  .finally(() => setAdvisorScanningCompetitors(false));
              }}
              runningAutomationCycle={advisorRunningAutomation}
              savingAutomation={advisorSavingAutomation}
              onUpdateProposal={async (
                id: string,
                patch: {
                  blogDraft?: Partial<AdvisorBlogProposalDraft>;
                  seoDraft?: Partial<AdvisorSeoProposalDraft>;
                  improvementDraft?: Partial<AdvisorImprovementProposalDraft>;
                  category?: AdvisorProposalCategory;
                  priority?: 'critical' | 'high' | 'medium';
                }
              ) => {
                if (!authToken) return;
                setAdvisorBusyProposalId(id);
                setAdvisorError(null);
                try {
                  const res = await runMutation((token) =>
                    updateAdvisorProposal(token, id, patch)
                  );
                  setAdvisorSnapshot(res.snapshot);
                  showToast('Saved proposal modifications.');
                } catch (err) {
                  if (!(err instanceof AdminUnauthorizedError)) {
                    setAdvisorError(
                      err instanceof Error
                        ? err.message
                        : 'Could not save proposal edits.'
                    );
                  }
                  throw err;
                } finally {
                  setAdvisorBusyProposalId(null);
                }
              }}
              onTransitionProposalStatus={async (
                id: string,
                status: 'new' | 'pending',
                note?: string
              ) => {
                if (!authToken) return;
                setAdvisorBusyProposalId(id);
                setAdvisorError(null);
                try {
                  const res = await runMutation((token) =>
                    transitionAdvisorProposalStatus(token, id, status, note)
                  );
                  setAdvisorSnapshot(res.snapshot);
                  showToast(`Proposal moved to ${status}.`);
                } catch (err) {
                  if (!(err instanceof AdminUnauthorizedError)) {
                    setAdvisorError(
                      err instanceof Error
                        ? err.message
                        : 'Could not update proposal status.'
                    );
                  }
                } finally {
                  setAdvisorBusyProposalId(null);
                }
              }}
              onApproveProposal={async (
                id: string,
                options?: {
                  blogStatus?: 'published' | 'draft';
                  decisionNote?: string;
                  executeImmediately?: boolean;
                  confirmExecution?: boolean;
                  allowOverwriteBuiltIn?: boolean;
                }
              ) => {
                if (!authToken) return;
                setAdvisorBusyProposalId(id);
                setAdvisorError(null);
                try {
                  const res = await runMutation((token) =>
                    approveAdvisorProposal(token, id, options)
                  );
                  setAdvisorSnapshot(res.snapshot);
                  const publishedBlog = res.publishedBlog;
                  if (publishedBlog) {
                    setSnapshot((prev) => {
                      const next = [
                        publishedBlog,
                        ...prev.blogPosts.filter((b) => b.id !== publishedBlog.id),
                      ].sort((a, b) => b.datePublished.localeCompare(a.datePublished));
                      applyBlogPostsOverride(next);
                      return { ...prev, blogPosts: next };
                    });
                    showToast(
                      publishedBlog.status === 'published'
                        ? `Approved & published live to /blog/${publishedBlog.slug}/!`
                        : `Saved "${publishedBlog.title}" as draft in Blog & Guides.`
                    );
                  } else if (res.savedSeo) {
                    const savedSeo = res.savedSeo;
                    setSnapshot((prev) => {
                      const next = [
                        ...prev.seoPages.filter((p) => p.id !== savedSeo.id),
                        savedSeo,
                      ].sort((a, b) => a.routePath.localeCompare(b.routePath));
                      applySeoPagesOverride(next);
                      return { ...prev, seoPages: next };
                    });
                    showToast(
                      `Approved & applied live SEO override for ${savedSeo.routePath}.`
                    );
                  } else {
                    showToast('Proposal approved. Confirm execution to apply live changes.');
                  }
                } catch (err) {
                  if (!(err instanceof AdminUnauthorizedError)) {
                    setAdvisorError(
                      err instanceof Error
                        ? err.message
                        : 'Could not approve AI Advisor recommendation.'
                    );
                  }
                } finally {
                  setAdvisorBusyProposalId(null);
                }
              }}
              onExecuteProposal={async (
                id: string,
                options: {
                  confirmExecution: boolean;
                  blogStatus?: 'published' | 'draft';
                  allowOverwriteBuiltIn?: boolean;
                }
              ) => {
                if (!authToken) return;
                setAdvisorBusyProposalId(id);
                setAdvisorError(null);
                try {
                  const res = await runMutation((token) =>
                    executeAdvisorProposal(token, id, options)
                  );
                  setAdvisorSnapshot(res.snapshot);
                  if (res.publishedBlog) {
                    const publishedBlog = res.publishedBlog;
                    setSnapshot((prev) => {
                      const next = [
                        publishedBlog,
                        ...prev.blogPosts.filter((b) => b.id !== publishedBlog.id),
                      ].sort((a, b) => b.datePublished.localeCompare(a.datePublished));
                      applyBlogPostsOverride(next);
                      return { ...prev, blogPosts: next };
                    });
                    showToast(
                      publishedBlog.status === 'published'
                        ? `Executed & published live to /blog/${publishedBlog.slug}/!`
                        : `Executed & saved "${publishedBlog.title}" as draft.`
                    );
                  } else if (res.savedSeo) {
                    const savedSeo = res.savedSeo;
                    setSnapshot((prev) => {
                      const next = [
                        ...prev.seoPages.filter((p) => p.id !== savedSeo.id),
                        savedSeo,
                      ].sort((a, b) => a.routePath.localeCompare(b.routePath));
                      applySeoPagesOverride(next);
                      return { ...prev, seoPages: next };
                    });
                    showToast(
                      `Executed live SEO update for ${savedSeo.routePath}.`
                    );
                  } else {
                    showToast('Execution completed.');
                  }
                } catch (err) {
                  if (!(err instanceof AdminUnauthorizedError)) {
                    setAdvisorError(
                      err instanceof Error
                        ? err.message
                        : 'Could not execute approved proposal.'
                    );
                  }
                } finally {
                  setAdvisorBusyProposalId(null);
                }
              }}
              onRetryProposal={async (
                id: string,
                options?: {
                  blogStatus?: 'published' | 'draft';
                  allowOverwriteBuiltIn?: boolean;
                }
              ) => {
                if (!authToken) return;
                setAdvisorBusyProposalId(id);
                setAdvisorError(null);
                try {
                  const res = await runMutation((token) =>
                    retryAdvisorProposalExecution(token, id, options)
                  );
                  setAdvisorSnapshot(res.snapshot);
                  if (res.publishedBlog) {
                    const publishedBlog = res.publishedBlog;
                    setSnapshot((prev) => {
                      const next = [
                        publishedBlog,
                        ...prev.blogPosts.filter((b) => b.id !== publishedBlog.id),
                      ].sort((a, b) => b.datePublished.localeCompare(a.datePublished));
                      applyBlogPostsOverride(next);
                      return { ...prev, blogPosts: next };
                    });
                  } else if (res.savedSeo) {
                    const savedSeo = res.savedSeo;
                    setSnapshot((prev) => {
                      const next = [
                        ...prev.seoPages.filter((p) => p.id !== savedSeo.id),
                        savedSeo,
                      ].sort((a, b) => a.routePath.localeCompare(b.routePath));
                      applySeoPagesOverride(next);
                      return { ...prev, seoPages: next };
                    });
                  }
                  showToast('Retry execution succeeded.');
                } catch (err) {
                  if (!(err instanceof AdminUnauthorizedError)) {
                    setAdvisorError(
                      err instanceof Error
                        ? err.message
                        : 'Retry execution failed.'
                    );
                  }
                } finally {
                  setAdvisorBusyProposalId(null);
                }
              }}
              onRejectProposal={async (id: string, reason?: string) => {
                if (!authToken) return;
                setAdvisorBusyProposalId(id);
                setAdvisorError(null);
                try {
                  const res = await runMutation((token) =>
                    rejectAdvisorProposal(token, id, reason)
                  );
                  setAdvisorSnapshot(res.snapshot);
                  showToast('Rejected AI Advisor proposal.');
                } catch (err) {
                  if (!(err instanceof AdminUnauthorizedError)) {
                    setAdvisorError(
                      err instanceof Error
                        ? err.message
                        : 'Could not reject proposal.'
                    );
                  }
                } finally {
                  setAdvisorBusyProposalId(null);
                }
              }}
              onDismissProposal={async (id: string, reason?: string) => {
                if (!authToken) return;
                setAdvisorBusyProposalId(id);
                setAdvisorError(null);
                try {
                  const res = await runMutation((token) =>
                    dismissAdvisorProposal(token, id, reason)
                  );
                  setAdvisorSnapshot(res.snapshot);
                  showToast('Rejected AI Advisor proposal.');
                } catch (err) {
                  if (!(err instanceof AdminUnauthorizedError)) {
                    setAdvisorError(
                      err instanceof Error
                        ? err.message
                        : 'Could not reject proposal.'
                    );
                  }
                } finally {
                  setAdvisorBusyProposalId(null);
                }
              }}
              onUpdateAutomationConfig={async (
                patch: Partial<AdvisorAutomationConfig>
              ) => {
                setAdvisorSavingAutomation(true);
                setAdvisorError(null);
                try {
                  const updated = await runMutation((token) =>
                    updateAdvisorAutomationConfig(token, patch)
                  );
                  setAdvisorSnapshot(updated);
                  showToast('Automation schedule settings saved.');
                } catch (err) {
                  if (!(err instanceof AdminUnauthorizedError)) {
                    setAdvisorError(
                      err instanceof Error
                        ? err.message
                        : 'Could not save automation settings.'
                    );
                  }
                  throw err;
                } finally {
                  setAdvisorSavingAutomation(false);
                }
              }}
              onRunAutomationCycle={async (options?: { force?: boolean }) => {
                setAdvisorRunningAutomation(true);
                setAdvisorError(null);
                try {
                  const res = await runMutation((token) =>
                    runAdvisorAutomationCycle(token, options)
                  );
                  setAdvisorSnapshot(res.snapshot);
                  showToast(
                    `Automation cycle finished (${res.ranJobs.length} ran, ${res.skippedJobs.length} skipped, ${res.failedJobs.length} failed).`
                  );
                } catch (err) {
                  if (!(err instanceof AdminUnauthorizedError)) {
                    setAdvisorError(
                      err instanceof Error
                        ? err.message
                        : 'Automation cycle failed.'
                    );
                  }
                } finally {
                  setAdvisorRunningAutomation(false);
                }
              }}
              onVerifyExecution={async (executionId: string) => {
                setAdvisorBusyExecutionId(executionId);
                setAdvisorError(null);
                try {
                  const res = await runMutation((token) =>
                    verifyAdvisorExecution(token, executionId)
                  );
                  setAdvisorSnapshot(res.snapshot);
                  showToast(
                    `Verification finished for ${res.execution.target}: ${res.execution.verification?.status || 'checked'}.`
                  );
                } catch (err) {
                  if (!(err instanceof AdminUnauthorizedError)) {
                    setAdvisorError(
                      err instanceof Error
                        ? err.message
                        : 'Could not verify execution record.'
                    );
                  }
                } finally {
                  setAdvisorBusyExecutionId(null);
                }
              }}
              onRollbackExecution={async (
                executionId: string,
                options: { confirmRollback: boolean; reason?: string }
              ) => {
                setAdvisorBusyExecutionId(executionId);
                setAdvisorError(null);
                try {
                  const res = await runMutation((token) =>
                    rollbackAdvisorExecution(token, executionId, options)
                  );
                  setAdvisorSnapshot(res.snapshot);
                  if (res.originalExecution.proposalKind === 'seo') {
                    const targetRoute = res.originalExecution.target;
                    setSnapshot((prev) => {
                      const next = res.restoredSeo
                        ? [
                            ...prev.seoPages.filter((p) => p.routePath !== targetRoute),
                            res.restoredSeo,
                          ].sort((a, b) => a.routePath.localeCompare(b.routePath))
                        : prev.seoPages.filter((p) => p.routePath !== targetRoute);
                      applySeoPagesOverride(next);
                      return { ...prev, seoPages: next };
                    });
                  } else if (res.originalExecution.proposalKind === 'blog') {
                    const slug = res.originalExecution.target
                      .replace(/^\/blog\//, '')
                      .replace(/\/$/, '');
                    setSnapshot((prev) => {
                      const next = res.restoredBlog
                        ? [
                            res.restoredBlog,
                            ...prev.blogPosts.filter((b) => b.slug !== slug),
                          ].sort((a, b) => b.datePublished.localeCompare(a.datePublished))
                        : prev.blogPosts.filter((b) => b.slug !== slug);
                      applyBlogPostsOverride(next);
                      return { ...prev, blogPosts: next };
                    });
                  }
                  showToast(
                    `Rolled back ${res.originalExecution.target} (${res.rollbackExecution.verification?.status || 'done'}).`
                  );
                } catch (err) {
                  if (!(err instanceof AdminUnauthorizedError)) {
                    setAdvisorError(
                      err instanceof Error
                        ? err.message
                        : 'Could not roll back execution record.'
                    );
                  }
                } finally {
                  setAdvisorBusyExecutionId(null);
                }
              }}
              onSyncSearchConsole={async (days = 28) => {
                setAdvisorSyncingGsc(true);
                setAdvisorError(null);
                try {
                  const res = await runMutation((token) =>
                    syncSearchConsole(token, days)
                  );
                  setAdvisorSnapshot(res.snapshot);
                  showToast(res.message);
                } catch (err) {
                  if (!(err instanceof AdminUnauthorizedError)) {
                    setAdvisorError(
                      err instanceof Error
                        ? err.message
                        : 'Could not sync Google Search Console metrics.'
                    );
                  }
                } finally {
                  setAdvisorSyncingGsc(false);
                }
              }}
              onRefreshStrategy={async () => {
                setAdvisorRefreshingStrategy(true);
                setAdvisorError(null);
                try {
                  const res = await runMutation((token) => refreshContentStrategy(token));
                  setAdvisorSnapshot(res.snapshot);
                  showToast(
                    `Content strategy refreshed (${res.strategy.pagesAnalyzed} canonical routes analysed).`
                  );
                } catch (err) {
                  if (!(err instanceof AdminUnauthorizedError)) {
                    setAdvisorError(
                      err instanceof Error
                        ? err.message
                        : 'Could not refresh content strategy intelligence.'
                    );
                  }
                } finally {
                  setAdvisorRefreshingStrategy(false);
                }
              }}
              onQueueContentImprovement={async (input) => {
                setAdvisorBusyStrategyRoute(input.routePath);
                setAdvisorError(null);
                try {
                  const res = await runMutation((token) =>
                    queueContentImprovement(token, input)
                  );
                  setAdvisorSnapshot(res.snapshot);
                  showToast(
                    `Queued SEO improvement for ${input.routePath} (awaiting approval).`
                  );
                } catch (err) {
                  if (!(err instanceof AdminUnauthorizedError)) {
                    setAdvisorError(
                      err instanceof Error
                        ? err.message
                        : 'Could not queue content improvement proposal.'
                    );
                  }
                } finally {
                  setAdvisorBusyStrategyRoute(null);
                }
              }}
              onCreateContentBrief={async (input: ContentBriefInput) => {
                setAdvisorError(null);
                try {
                  const res = await runMutation((token) =>
                    createContentBrief(token, input)
                  );
                  setAdvisorSnapshot(res.snapshot);
                  showToast(`Created editable brief: "${res.brief.title}".`);
                } catch (err) {
                  if (!(err instanceof AdminUnauthorizedError)) {
                    setAdvisorError(
                      err instanceof Error
                        ? err.message
                        : 'Could not create content brief.'
                    );
                  }
                }
              }}
              onUpdateContentBrief={async (briefId: string, patch: ContentBriefPatch) => {
                setAdvisorBusyBriefId(briefId);
                setAdvisorError(null);
                try {
                  const res = await runMutation((token) =>
                    updateContentBrief(token, briefId, patch)
                  );
                  setAdvisorSnapshot(res.snapshot);
                  showToast(`Saved changes to "${res.brief.title}".`);
                } catch (err) {
                  if (!(err instanceof AdminUnauthorizedError)) {
                    setAdvisorError(
                      err instanceof Error
                        ? err.message
                        : 'Could not update content brief.'
                    );
                  }
                } finally {
                  setAdvisorBusyBriefId(null);
                }
              }}
              onQueueContentBrief={async (briefId: string) => {
                setAdvisorBusyBriefId(briefId);
                setAdvisorError(null);
                try {
                  const res = await runMutation((token) =>
                    sendBriefToApprovalQueue(token, briefId)
                  );
                  setAdvisorSnapshot(res.snapshot);
                  showToast(
                    `Sent brief "${res.brief.title}" to Approvals & Execution queue.`
                  );
                } catch (err) {
                  if (!(err instanceof AdminUnauthorizedError)) {
                    setAdvisorError(
                      err instanceof Error
                        ? err.message
                        : 'Could not send brief to approval queue.'
                    );
                  }
                } finally {
                  setAdvisorBusyBriefId(null);
                }
              }}
              onDeleteContentBrief={async (briefId: string) => {
                setAdvisorBusyBriefId(briefId);
                setAdvisorError(null);
                try {
                  const res = await runMutation((token) =>
                    deleteContentBrief(token, briefId)
                  );
                  setAdvisorSnapshot(res.snapshot);
                  showToast('Deleted content brief.');
                } catch (err) {
                  if (!(err instanceof AdminUnauthorizedError)) {
                    setAdvisorError(
                      err instanceof Error
                        ? err.message
                        : 'Could not delete content brief.'
                    );
                  }
                } finally {
                  setAdvisorBusyBriefId(null);
                }
              }}
              onQueueConversionRecommendation={async (rec) => {
                setAdvisorError(null);
                try {
                  const res = await runMutation((token) =>
                    queueConversionRecommendation(token, {
                      recommendationId: rec.id,
                      targetRoute: rec.targetRoute,
                      title: rec.title,
                      recommendedChange: rec.recommendedChange,
                      priority: rec.priority,
                      evidence: rec.evidence,
                      aiInterpretation: rec.aiInterpretation,
                      category: rec.category,
                    })
                  );
                  setAdvisorSnapshot(res.snapshot);
                  showToast('Queued conversion recommendation for human approval.');
                } catch (err) {
                  if (!(err instanceof AdminUnauthorizedError)) {
                    setAdvisorError(
                      err instanceof Error
                        ? err.message
                        : 'Could not queue conversion recommendation.'
                    );
                  }
                }
              }}
              onFetchBiReport={async (params) =>
                runMutation((token) => fetchBusinessIntelligenceReport(token, params))
              }
              onExportBiReportCsv={async (params) => {
                const exported = await runMutation((token) =>
                  downloadBusinessIntelligenceReportCsv(token, params)
                );
                showToast(`Exported ${exported.filename}`);
                return exported;
              }}
              onFetchGrowthAnalytics={async (params) =>
                runMutation((token) => fetchGrowthAnalytics(token, params))
              }
              onExportGrowthAnalyticsCsv={async (params) => {
                const exported = await runMutation((token) =>
                  downloadGrowthAnalyticsCsv(token, params)
                );
                showToast(`Exported ${exported.filename}`);
                return exported;
              }}
              onQueueBiRecommendation={async (rec) => {
                setAdvisorError(null);
                try {
                  const res = await runMutation((token) =>
                    queueBusinessRecommendation(token, {
                      recommendationId: rec.id,
                      title: rec.title,
                      businessArea: rec.businessArea,
                      targetRouteOrModule: rec.targetRouteOrModule,
                      suggestedAction: rec.implementationSteps.join(' '),
                      priority: rec.priority,
                      verifiedEvidence: rec.verifiedEvidence,
                      aiInterpretation: rec.aiInterpretation,
                      expectedBenefit: rec.expectedBenefit,
                    })
                  );
                  setAdvisorSnapshot(res.snapshot);
                  showToast('Queued BI recommendation for human approval.');
                } catch (err) {
                  if (!(err instanceof AdminUnauthorizedError)) {
                    setAdvisorError(
                      err instanceof Error
                        ? err.message
                        : 'Could not queue BI recommendation.'
                    );
                  }
                }
              }}
              platformSnapshot={platformSnapshot}
              platformLoading={platformLoading}
              platformError={platformError}
              onPlatformRefresh={async () => {
                setPlatformError(null);
                const snap = await runMutation((token) => refreshAdvisorPlatformContext(token));
                setPlatformSnapshot(snap);
              }}
              onPlatformGenerateStrategy={async (input) => {
                const res = await runMutation((token) => generateBusinessStrategyApi(token, input));
                setPlatformSnapshot(res.snapshot);
              }}
              onPlatformUpdateStrategy={async (id, patch) => {
                const res = await runMutation((token) => updateBusinessStrategyApi(token, id, patch));
                setPlatformSnapshot(res.snapshot);
              }}
              onPlatformConvertStrategyToPlan={async (id) => {
                const res = await runMutation((token) => convertStrategyToPlanApi(token, id));
                setPlatformSnapshot(res.snapshot);
              }}
              onPlatformCreatePlan={async (input) => {
                const res = await runMutation((token) => createActionPlanApi(token, input));
                setPlatformSnapshot(res.snapshot);
              }}
              onPlatformUpdatePlan={async (id, patch) => {
                const res = await runMutation((token) => updateActionPlanApi(token, id, patch));
                setPlatformSnapshot(res.snapshot);
              }}
              onPlatformCreateResearch={async (input) => {
                const res = await runMutation((token) => createCentralResearchApi(token, input));
                setPlatformSnapshot(res.snapshot);
              }}
              onPlatformSendChat={async (input) => {
                const res = await runMutation((token) => askAdvisorPlatformChatApi(token, input));
                setPlatformSnapshot(res.snapshot);
                return res.session.id;
              }}
              onPlatformCreateMemory={async (input) => {
                const res = await runMutation((token) => createProjectMemoryApi(token, input));
                setPlatformSnapshot(res.snapshot);
              }}
              onPlatformUpdateMemory={async (id, patch) => {
                const res = await runMutation((token) => updateProjectMemoryApi(token, id, patch));
                setPlatformSnapshot(res.snapshot);
              }}
              onPlatformValidateQuality={(input) =>
                runMutation((token) => validateRecommendationQualityApi(token, input))
              }
              onPlatformQueueRecommendation={async (input) => {
                const res = await runMutation((token) => queuePlatformRecommendationApi(token, input));
                setPlatformSnapshot(res.snapshot);
                void refreshAdvisor({ silent: true });
                showToast('Queued Intelligence Hub recommendation for human approval.');
              }}
              onPlatformToggleFeature={async (featureId, enabled) => {
                const res = await runMutation((token) =>
                  togglePlatformFeatureApi(token, featureId, enabled)
                );
                setPlatformSnapshot(res.snapshot);
                void refreshOperations();
                showToast(enabled ? 'AI feature enabled.' : 'AI feature disabled.');
              }}
              onPlatformRunFeature={async (featureId, options) => {
                const res = await runMutation((token) =>
                  runPlatformFeatureApi(token, featureId, options)
                );
                setPlatformSnapshot(res.snapshot);
                void refreshAdvisor({ silent: true });
                void refreshOperations();
                showToast(res.summary);
              }}
              onPlatformExportReport={async (reportId, format) => {
                const res = await runMutation((token) =>
                  exportPlatformReportApi(token, reportId, format)
                );
                showToast(`Downloaded ${res.filename}`);
              }}
              platformSettings={platformSettings}
              loadingPlatformSettings={platformSettingsLoading}
              operationsSnapshot={operationsSnapshot}
              operationsLoading={operationsLoading}
              operationsError={operationsError}
              onRefreshOperations={async () => {
                await refreshOperations();
              }}
              onActivateAllReadyFeatures={async () => {
                const res = await runMutation((token) => activateAllReadyFeaturesApi(token));
                setOperationsSnapshot(res.operations);
                if (res.platformSnapshot) {
                  setPlatformSnapshot(res.platformSnapshot);
                } else {
                  void refreshPlatform();
                }
                setOperationsError(null);
                showToast(
                  `Activated ${res.activated.length} feature(s). Skipped ${res.skippedConfigRequired.length} requiring config.`
                );
              }}
              onRunAllAvailableFeatures={async () => {
                const res = await runMutation((token) => runAllAvailableFeaturesApi(token));
                setOperationsSnapshot(res.operations);
                setOperationsError(null);
                showToast(`Queued ${res.queuedCount} available feature(s) sequentially.`);
              }}
              onRunOperationsWorkflow={async (workflowType) => {
                const res = await runMutation((token) => enqueueOperationsWorkflowApi(token, workflowType));
                setOperationsSnapshot(res.operations);
                setOperationsError(null);
                showToast(
                  res.deduplicated
                    ? 'Workflow is already queued or running.'
                    : `Queued ${workflowType.replace(/_/g, ' ')} workflow.`
                );
              }}
              onCancelOperationsJob={async (jobId) => {
                const res = await runMutation((token) => cancelOperationsJobApi(token, jobId));
                setOperationsSnapshot(res.operations);
                setOperationsError(null);
                showToast('Cancelled queued job.');
              }}
              onRetryOperationsJob={async (jobId) => {
                const res = await runMutation((token) => retryOperationsJobApi(token, jobId));
                setOperationsSnapshot(res.operations);
                setOperationsError(null);
                showToast('Re-queued job.');
              }}
              onUpdateOperationsSchedule={async (scheduleId, patch) => {
                const res = await runMutation((token) => updateOperationsScheduleApi(token, scheduleId, patch));
                setOperationsSnapshot(res.operations);
                setOperationsError(null);
                showToast('Updated recurring schedule.');
              }}
              onRunOperationsScheduleNow={async (scheduleId) => {
                const res = await runMutation((token) => runOperationsScheduleNowApi(token, scheduleId));
                setOperationsSnapshot(res.operations);
                setOperationsError(null);
                showToast('Queued schedule run.');
              }}
              onUpsertOperationsCompetitor={async (input) => {
                const res = await runMutation((token) => upsertOperationsCompetitorApi(token, input));
                setOperationsSnapshot(res.operations);
                if (res.advisorSnapshot) setAdvisorSnapshot(res.advisorSnapshot);
                setOperationsError(null);
                showToast('Saved competitor watchlist entry.');
              }}
              onRemoveOperationsCompetitor={async (url) => {
                const res = await runMutation((token) => removeOperationsCompetitorApi(token, url));
                setOperationsSnapshot(res.operations);
                if (res.advisorSnapshot) setAdvisorSnapshot(res.advisorSnapshot);
                setOperationsError(null);
                showToast('Removed competitor entry.');
              }}
              onQueueOperationsRecommendation={async (input) => {
                const res = await runMutation((token) => queueOperationsRecommendationApi(token, input));
                setOperationsSnapshot(res.operations);
                if (res.advisorSnapshot) setAdvisorSnapshot(res.advisorSnapshot);
                void refreshAdvisor({ silent: true });
                setOperationsError(null);
                showToast('Queued recommendation for human approval (Pending).');
              }}
              onRefreshPlatformSettings={async () => {
                if (!authToken || isStaticAdminSession(authToken)) return;
                setPlatformSettingsLoading(true);
                try {
                  const cfg = await fetchAdvisorPlatformSettingsApi(authToken);
                  setPlatformSettings(cfg);
                } catch (err) {
                  if (err instanceof AdminUnauthorizedError) {
                    handleSessionExpired(err.message);
                  } else {
                    setPlatformError(
                      err instanceof Error ? err.message : 'Unable to refresh AI settings summary.'
                    );
                  }
                } finally {
                  setPlatformSettingsLoading(false);
                }
              }}
              onSaveCareBotConfig={async (input) => {
                const saved = await runMutation((token) =>
                  saveCareBotConfig(token, input)
                );
                setSnapshot((prev) => ({ ...prev, carebotConfig: saved }));
                applyCareBotOverride(saved);
                if (authToken && !isStaticAdminSession(authToken)) {
                  const [snap, cfg] = await Promise.all([
                    fetchAdvisorPlatform(authToken),
                    fetchAdvisorPlatformSettingsApi(authToken),
                  ]);
                  setPlatformSnapshot(snap);
                  setPlatformSettings(cfg);
                }
                showToast('CareBot configuration saved.');
              }}
              onUpdateLeadFollowUpStatus={async (leadId, followUpId, status) => {
                setAdvisorError(null);
                try {
                  const updated = await runMutation((token) =>
                    updateLeadFollowUp(token, leadId, followUpId, { status })
                  );
                  setSnapshot((prev) => ({
                    ...prev,
                    leads: prev.leads.map((l) => (l.id === updated.id ? updated : l)),
                  }));
                  const refreshed = await runMutation((token) =>
                    loadAiAdvisorSnapshot(token)
                  );
                  setAdvisorSnapshot(refreshed);
                  showToast(`Follow-up marked ${status}.`);
                } catch (err) {
                  if (!(err instanceof AdminUnauthorizedError)) {
                    setAdvisorError(
                      err instanceof Error
                        ? err.message
                        : 'Could not update follow-up status.'
                    );
                  }
                }
              }}
              onUpdateSettings={async (input) => {
                setAdvisorSavingWatchlist(true);
                setAdvisorError(null);
                try {
                  const updated = await runMutation((token) =>
                    updateAiAdvisorSettings(token, input)
                  );
                  setAdvisorSnapshot(updated);
                  showToast('AI Advisor settings saved.');
                } catch (err) {
                  if (!(err instanceof AdminUnauthorizedError)) {
                    setAdvisorError(
                      err instanceof Error
                        ? err.message
                        : 'Could not save AI Advisor settings.'
                    );
                  }
                  throw err;
                } finally {
                  setAdvisorSavingWatchlist(false);
                }
              }}
              onAskQuestion={async (question, targetKeywords) => {
                setAdvisorAsking(true);
                setAdvisorError(null);
                try {
                  const res = await runMutation((token) =>
                    askAiAdvisor(token, question, targetKeywords)
                  );
                  setAdvisorSnapshot(res.snapshot);
                } catch (err) {
                  if (!(err instanceof AdminUnauthorizedError)) {
                    setAdvisorError(
                      err instanceof Error
                        ? err.message
                        : 'AI Advisor query failed.'
                    );
                  }
                } finally {
                  setAdvisorAsking(false);
                }
              }}
              onSelectAdminTab={(tab) => {
                if (tab === 'seo-cwv-audit') {
                  setSeoViewRequest((prev) => ({
                    view: 'cwvAudit',
                    key: prev.key + 1,
                  }));
                  setActiveTab('seo');
                  return;
                }
                if (tab === 'seo') {
                  setSeoViewRequest((prev) => ({
                    view: 'routes',
                    key: prev.key + 1,
                  }));
                }
                setActiveTab(tab as TabId);
              }}
              onCreateBlogDraft={(opportunity) => {
                setPendingBlogDraft(opportunity);
                setActiveTab('guides');
                showToast('Loaded blog opportunity draft in Blog & Guides.');
              }}
            />
          )}

          {activeTab === 'brand' && (
            <AdminBrandTab
              initial={snapshot.siteSettings}
              canEdit={true}
              onSave={async (input) => {
                const saved = await runMutation((token) =>
                  saveSiteSettings(token, input)
                );
                setSnapshot((prev) => ({ ...prev, siteSettings: saved }));
                applySiteSettingsOverride(saved);
                showToast('Site & Brand settings saved.');
              }}
            />
          )}

          {activeTab === 'services' && (
            <AdminServicesTab
              items={snapshot.services}
              canDelete={true}
              onSave={async (id, input) => {
                const saved = await runMutation((token) =>
                  saveServiceTrack(token, id, input)
                );
                setSnapshot((prev) => {
                  const next = [
                    ...prev.services.filter((s) => s.id !== saved.id),
                    saved,
                  ].sort((a, b) => a.sortOrder - b.sortOrder);
                  applyServicesOverride(next);
                  return { ...prev, services: next };
                });
                showToast(`Saved service "${saved.title}".`);
              }}
              onDelete={async (id, title) => {
                await runMutation((token) => deleteServiceTrack(token, id));
                setSnapshot((prev) => {
                  const next = prev.services.filter((s) => s.id !== id);
                  applyServicesOverride(next);
                  return { ...prev, services: next };
                });
                showToast(`Deleted service "${title}".`);
              }}
            />
          )}

          {activeTab === 'carePlans' && (
            <AdminCarePlansTab
              items={snapshot.carePlans}
              canDelete={true}
              onSave={async (id, input) => {
                const saved = await runMutation((token) =>
                  saveCarePlan(token, id, input)
                );
                setSnapshot((prev) => {
                  const next = [
                    ...prev.carePlans.filter((p) => p.id !== saved.id),
                    saved,
                  ].sort((a, b) => a.sortOrder - b.sortOrder);
                  applyCarePlansOverride(next);
                  return { ...prev, carePlans: next };
                });
                showToast(`Saved care plan "${saved.name}".`);
              }}
              onDelete={async (id, name) => {
                await runMutation((token) => deleteCarePlan(token, id));
                setSnapshot((prev) => {
                  const next = prev.carePlans.filter((p) => p.id !== id);
                  applyCarePlansOverride(next);
                  return { ...prev, carePlans: next };
                });
                showToast(`Deleted care plan "${name}".`);
              }}
            />
          )}

          {activeTab === 'faqs' && (
            <AdminFaqsTab
              items={snapshot.faqs}
              canDelete={true}
              onSave={async (id, input) => {
                const saved = await runMutation((token) =>
                  saveFaqItem(token, id, input)
                );
                setSnapshot((prev) => {
                  const next = [
                    ...prev.faqs.filter((f) => f.id !== saved.id),
                    saved,
                  ].sort((a, b) => a.sortOrder - b.sortOrder);
                  applyFaqsOverride(next);
                  return { ...prev, faqs: next };
                });
                showToast('FAQ entry saved.');
              }}
              onDelete={async (id) => {
                await runMutation((token) => deleteFaqItem(token, id));
                setSnapshot((prev) => {
                  const next = prev.faqs.filter((f) => f.id !== id);
                  applyFaqsOverride(next);
                  return { ...prev, faqs: next };
                });
                showToast('FAQ entry deleted.');
              }}
            />
          )}

          {activeTab === 'portfolio' && (
            <div className="space-y-8">
              <AdminPortfolioManagerTab
                authToken={authToken || ''}
                onUnauthorized={() => {
                  setAuthToken(null);
                  setSnapshot(EMPTY_SNAPSHOT);
                }}
              />
              <details className="rounded-2xl border border-[#dde6eb] bg-[#f7f9fa] p-4">
                <summary className="cursor-pointer text-xs font-semibold text-[#57626c] hover:text-[#003b4f]">
                  Legacy Homepage Portfolio Card (Quick Link Fallback)
                </summary>
                <div className="mt-4">
                  <AdminPortfolioTab
                    items={snapshot.portfolio}
                    canDelete={true}
              onSave={async (id, input) => {
                const saved = await runMutation((token) =>
                  savePortfolioItem(token, id, input)
                );
                setSnapshot((prev) => {
                  const next = [
                    ...prev.portfolio.filter((p) => p.id !== saved.id),
                    saved,
                  ].sort((a, b) => a.sortOrder - b.sortOrder);
                  applyPortfolioOverride(next);
                  return { ...prev, portfolio: next };
                });
                showToast(`Saved portfolio item "${saved.title}".`);
              }}
              onDelete={async (id, title) => {
                await runMutation((token) => deletePortfolioItem(token, id));
                setSnapshot((prev) => {
                  const next = prev.portfolio.filter((p) => p.id !== id);
                  applyPortfolioOverride(next);
                  return { ...prev, portfolio: next };
                });
                showToast(`Deleted portfolio item "${title}".`);
              }}
                  />
                </div>
              </details>
            </div>
          )}

          {activeTab === 'seo' && (
            <AdminSeoTab
              authToken={authToken}
              seoPages={snapshot.seoPages}
              blogArticles={snapshot.blogPosts}
              canDelete={true}
              initialView={seoViewRequest.view}
              initialViewKey={seoViewRequest.key}
              onSave={async (input) => {
                const saved = await runMutation((token) =>
                  savePageSeo(token, input)
                );
                setSnapshot((prev) => {
                  const next = [
                    ...prev.seoPages.filter((p) => p.id !== saved.id),
                    saved,
                  ].sort((a, b) => a.routePath.localeCompare(b.routePath));
                  applySeoPagesOverride(next);
                  return { ...prev, seoPages: next };
                });
                showToast(`Saved SEO metadata for ${saved.routePath}.`);
              }}
              onDelete={async (id, routePath) => {
                await runMutation((token) => deletePageSeo(token, id));
                setSnapshot((prev) => {
                  const next = prev.seoPages.filter((p) => p.id !== id);
                  applySeoPagesOverride(next);
                  return { ...prev, seoPages: next };
                });
                showToast(`Reverted SEO override for ${routePath}.`);
              }}
            />
          )}

          {activeTab === 'guides' && (
            <AdminGuidesTab
              cmsArticles={snapshot.blogPosts}
              canDelete={true}
              authToken={authToken}
              createSignal={blogCreateSignal}
              initialDraft={
                pendingBlogDraft
                  ? {
                      title: pendingBlogDraft.title,
                      metaTitle: pendingBlogDraft.metaTitle || pendingBlogDraft.title,
                      slug: pendingBlogDraft.slugSuggestion,
                      description: pendingBlogDraft.description || pendingBlogDraft.whyDemandNow,
                      summaryAnswer: pendingBlogDraft.summaryAnswer || '',
                      category: pendingBlogDraft.category || 'Technical Guide',
                      readingTime: pendingBlogDraft.readingTime || '6 min read',
                      relatedServicePath: pendingBlogDraft.internalLinkTarget || '/services/',
                      relatedServiceLabel:
                        pendingBlogDraft.relatedServiceLabel || 'Explore Services',
                      bodyMarkdown:
                        pendingBlogDraft.bodyMarkdown ||
                        pendingBlogDraft.recommendedH2s
                          .map((h) => `## ${h}\n\nWrite guidance here.`)
                          .join('\n\n'),
                    }
                  : null
              }
              onConsumeInitialDraft={() => setPendingBlogDraft(null)}
              onSave={async (existingId, input) => {
                const saved = await runMutation((token) =>
                  saveBlogArticle(token, existingId, input)
                );
                setSnapshot((prev) => {
                  const next = [
                    saved,
                    ...prev.blogPosts.filter((b) => b.id !== saved.id),
                  ].sort((a, b) => b.datePublished.localeCompare(a.datePublished));
                  applyBlogPostsOverride(next);
                  return { ...prev, blogPosts: next };
                });
                showToast(
                  saved.status === 'published'
                    ? `Published guide "/blog/${saved.slug}/".`
                    : saved.status === 'archived'
                      ? `Archived "${saved.title}".`
                      : `Saved draft "${saved.title}".`
                );
                return saved;
              }}
              onStatusChange={async (id, nextStatus, expectedUpdatedAt) => {
                const updated = await runMutation((token) =>
                  updateBlogArticleStatus(token, id, nextStatus, expectedUpdatedAt)
                );
                setSnapshot((prev) => {
                  const next = [
                    updated,
                    ...prev.blogPosts.filter((b) => b.id !== updated.id),
                  ].sort((a, b) => b.datePublished.localeCompare(a.datePublished));
                  applyBlogPostsOverride(next);
                  return { ...prev, blogPosts: next };
                });
                showToast(
                  nextStatus === 'published'
                    ? `Published "/blog/${updated.slug}/".`
                    : nextStatus === 'archived'
                      ? `Archived "${updated.title}".`
                      : `Reverted "${updated.title}" to draft.`
                );
              }}
              onDelete={async (id, title) => {
                await runMutation((token) => deleteBlogArticle(token, id));
                setSnapshot((prev) => {
                  const next = prev.blogPosts.filter((b) => b.id !== id);
                  applyBlogPostsOverride(next);
                  return { ...prev, blogPosts: next };
                });
                showToast(`Removed guide record "${title}".`);
              }}
              onArticlesMutated={(docs) => {
                if (!docs.length) return;
                setSnapshot((prev) => {
                  const incomingIds = new Set(docs.map((d) => d.id));
                  const next = [
                    ...docs,
                    ...prev.blogPosts.filter((b) => !incomingIds.has(b.id)),
                  ].sort((a, b) => b.datePublished.localeCompare(a.datePublished));
                  applyBlogPostsOverride(next);
                  return { ...prev, blogPosts: next };
                });
              }}
            />
          )}

          {activeTab === 'appointments' && (
            <AdminAppointmentsTab
              items={snapshot.appointments}
              blockedSlots={snapshot.blockedSlots}
              schedule={snapshot.bookingSchedule}
              onUpdateStatus={async (appt, nextStatus, adminNotes) => {
                const updated = await runMutation((token) =>
                  updateAppointmentDetails(token, appt, nextStatus, adminNotes)
                );
                setSnapshot((prev) => ({
                  ...prev,
                  appointments: prev.appointments.map((a) =>
                    a.id === updated.id ? updated : a
                  ),
                }));
                showToast(
                  `Updated appointment ${updated.bookingRef} to ${updated.status}.`
                );
              }}
              onReschedule={async (appt, newDate, newTime) => {
                const updated = await runMutation((token) =>
                  rescheduleAppointmentSlot(token, appt, newDate, newTime)
                );
                setSnapshot((prev) => ({
                  ...prev,
                  appointments: prev.appointments.map((a) =>
                    a.id === updated.id ? updated : a
                  ),
                }));
                showToast(
                  `Rescheduled ${updated.bookingRef} to ${newDate} · ${newTime} UK.`
                );
              }}
              onDelete={async (appt) => {
                await runMutation((token) => deleteAppointmentRecord(token, appt));
                setSnapshot((prev) => ({
                  ...prev,
                  appointments: prev.appointments.filter((a) => a.id !== appt.id),
                }));
                showToast(`Deleted booking ${appt.bookingRef}.`);
              }}
              onConvertToLead={async (appt) => {
                const { lead, updatedAppt } = await runMutation(async (token) => {
                  const createdLead = await saveClientLead(token, null, {
                    clientName: appt.clientName,
                    clientEmail: appt.clientEmail,
                    company: appt.company,
                    serviceInterest: appt.serviceInterest,
                    budgetGbp: '',
                    status: 'qualified',
                    followUpDate: appt.date,
                    nextAction: `${appt.consultationType} (${appt.date} ${appt.time} UK)`,
                    source: `Booking ${appt.bookingRef}`,
                    notes: [
                      appt.websiteUrl ? `Website: ${appt.websiteUrl}` : '',
                      appt.notes ? `Booking Notes: ${appt.notes}` : '',
                    ]
                      .filter(Boolean)
                      .join('\n'),
                  });
                  const converted = await markAppointmentConvertedToLead(
                    token,
                    appt,
                    createdLead.id
                  );
                  return { lead: createdLead, updatedAppt: converted };
                });
                setSnapshot((prev) => ({
                  ...prev,
                  leads: [lead, ...prev.leads],
                  appointments: prev.appointments.map((a) =>
                    a.id === updatedAppt.id ? updatedAppt : a
                  ),
                }));
                showToast(`Converted ${appt.bookingRef} to Leads CRM.`);
              }}
              onSaveSchedule={async (input) => {
                const saved = await runMutation((token) =>
                  saveBookingSchedule(token, input)
                );
                setSnapshot((prev) => ({ ...prev, bookingSchedule: saved }));
                showToast('Saved UK booking schedule.');
              }}
              onToggleSlotBlock={async (dateIso, timeHHMM, currentlyBlocked) => {
                const created = await runMutation((token) =>
                  toggleManualSlotBlock(token, dateIso, timeHHMM, currentlyBlocked)
                );
                const slotKey = `${dateIso}_${timeHHMM.replace(':', '')}`;
                setSnapshot((prev) => ({
                  ...prev,
                  blockedSlots: created
                    ? [
                        created,
                        ...prev.blockedSlots.filter((s) => s.slotKey !== slotKey),
                      ]
                    : prev.blockedSlots.filter((s) => s.slotKey !== slotKey),
                }));
                showToast(
                  currentlyBlocked
                    ? `Unblocked ${dateIso} ${timeHHMM} UK.`
                    : `Blocked ${dateIso} ${timeHHMM} UK.`
                );
              }}
            />
          )}

          {activeTab === 'leads' && (
            <AdminLeadsTab
              items={snapshot.leads}
              notificationStatus={enquiryNotificationStatus}
              onExportServer={async (format) => {
                await runMutation((token) => downloadAdminLeadsExport(token, format));
                showToast(`Downloaded leads export (${format.toUpperCase()}).`);
              }}
              onSave={async (existing, input) => {
                const saved = await runMutation((token) =>
                  saveClientLead(token, existing, input)
                );
                setSnapshot((prev) => ({
                  ...prev,
                  leads: [saved, ...prev.leads.filter((l) => l.id !== saved.id)],
                }));
                void runMutation((token) => loadAiAdvisorSnapshot(token))
                  .then((adv) => setAdvisorSnapshot(adv))
                  .catch(() => {});
                showToast(`Saved lead "${saved.clientName}".`);
              }}
              onDelete={async (id, clientName) => {
                await runMutation((token) => deleteClientLead(token, id));
                setSnapshot((prev) => ({
                  ...prev,
                  leads: prev.leads.filter((l) => l.id !== id),
                }));
                void runMutation((token) => loadAiAdvisorSnapshot(token))
                  .then((adv) => setAdvisorSnapshot(adv))
                  .catch(() => {});
                showToast(`Deleted lead "${clientName}".`);
              }}
              onAddFollowUp={async (leadId, input) => {
                const updated = await runMutation((token) =>
                  addLeadFollowUp(token, leadId, input)
                );
                setSnapshot((prev) => ({
                  ...prev,
                  leads: prev.leads.map((l) => (l.id === updated.id ? updated : l)),
                }));
                void runMutation((token) => loadAiAdvisorSnapshot(token))
                  .then((adv) => setAdvisorSnapshot(adv))
                  .catch(() => {});
                showToast('Scheduled lead follow-up.');
                return updated;
              }}
              onUpdateFollowUp={async (leadId, followUpId, patch) => {
                const updated = await runMutation((token) =>
                  updateLeadFollowUp(token, leadId, followUpId, patch)
                );
                setSnapshot((prev) => ({
                  ...prev,
                  leads: prev.leads.map((l) => (l.id === updated.id ? updated : l)),
                }));
                void runMutation((token) => loadAiAdvisorSnapshot(token))
                  .then((adv) => setAdvisorSnapshot(adv))
                  .catch(() => {});
                showToast(`Updated follow-up (${patch.status || 'saved'}).`);
                return updated;
              }}
              onAddNote={async (leadId, note) => {
                const updated = await runMutation((token) =>
                  addLeadNote(token, leadId, note)
                );
                setSnapshot((prev) => ({
                  ...prev,
                  leads: prev.leads.map((l) => (l.id === updated.id ? updated : l)),
                }));
                void runMutation((token) => loadAiAdvisorSnapshot(token))
                  .then((adv) => setAdvisorSnapshot(adv))
                  .catch(() => {});
                showToast('Added lead note.');
                return updated;
              }}
            />
          )}

          {activeTab === 'care' && (
            <AdminCareOperationsTab
              snapshot={careSnapshot}
              loading={careLoading}
              error={careError}
              onRefresh={refreshCare}
              onCreateClient={async (input) => {
                const res = await runMutation((token) => createCareClientApi(token, input));
                setCareSnapshot(res.snapshot);
              }}
              onArchiveClient={async (id, archived) => {
                const res = await runMutation((token) => archiveCareClientApi(token, id, archived));
                setCareSnapshot(res.snapshot);
              }}
              onCreateWebsite={async (input) => {
                const res = await runMutation((token) => createCareWebsiteApi(token, input));
                setCareSnapshot(res.snapshot);
              }}
              onArchiveWebsite={async (id, archived) => {
                const res = await runMutation((token) => archiveCareWebsiteApi(token, id, archived));
                setCareSnapshot(res.snapshot);
              }}
              onRunHealthCheck={async (websiteId) => {
                const res = await runMutation((token) => runCareWebsiteCheckApi(token, websiteId));
                setCareSnapshot(res.snapshot);
              }}
              onCreateTask={async (input) => {
                const res = await runMutation((token) => createCareTaskApi(token, input));
                setCareSnapshot(res.snapshot);
              }}
              onCompleteTask={async (id, note) => {
                const res = await runMutation((token) => completeCareTaskApi(token, id, note));
                setCareSnapshot(res.snapshot);
              }}
              onRescheduleTask={async (id, dueDateIso, reason) => {
                const res = await runMutation((token) => rescheduleCareTaskApi(token, id, dueDateIso, reason));
                setCareSnapshot(res.snapshot);
              }}
              onCreateBackup={async (input) => {
                const res = await runMutation((token) => createCareBackupApi(token, input));
                setCareSnapshot(res.snapshot);
              }}
              onUpdateBackup={async (id, input) => {
                const res = await runMutation((token) => updateCareBackupApi(token, id, input));
                setCareSnapshot(res.snapshot);
              }}
              onCreateSecurityIssue={async (input) => {
                const res = await runMutation((token) => createCareSecurityIssueApi(token, input));
                setCareSnapshot(res.snapshot);
              }}
              onUpdateSecurityIssue={async (id, input) => {
                const res = await runMutation((token) => updateCareSecurityIssueApi(token, id, input));
                setCareSnapshot(res.snapshot);
              }}
              onCreateIncident={async (input) => {
                const res = await runMutation((token) => createCareIncidentApi(token, input));
                setCareSnapshot(res.snapshot);
              }}
              onUpdateIncident={async (id, input) => {
                const res = await runMutation((token) => updateCareIncidentApi(token, id, input));
                setCareSnapshot(res.snapshot);
              }}
              onAddIncidentNote={async (id, message, internalOnly) => {
                const res = await runMutation((token) => addCareIncidentNoteApi(token, id, message, internalOnly));
                setCareSnapshot(res.snapshot);
              }}
              onGenerateReport={(params) =>
                runMutation((token) => generateCareReportApi(token, params))
              }
              onExportReportCsv={(params) =>
                runMutation((token) => downloadCareReportCsvApi(token, params))
              }
              onRunAutomation={async () => {
                const res = await runMutation((token) => runCareAutomationApi(token));
                setCareSnapshot(res.snapshot);
              }}
              onAcknowledgeReminder={async (id) => {
                const res = await runMutation((token) => acknowledgeCareReminderApi(token, id));
                setCareSnapshot(res.snapshot);
              }}
              onQueueRecommendation={async (rec) => {
                const res = await runMutation((token) =>
                  queueCareRecommendationApi(token, {
                    recommendationId: rec.id,
                    title: rec.title,
                    websiteName: rec.websiteName,
                    category: rec.category,
                    suggestedAction: rec.suggestedAction,
                    priority: rec.priority,
                    verifiedEvidence: rec.verifiedEvidence,
                    aiInterpretation: rec.aiInterpretation,
                  })
                );
                setCareSnapshot(res.snapshot);
                void refreshAdvisor({ silent: true });
              }}
            />
          )}

          {activeTab === 'support' && (
            <AdminSupportDeskTab
              snapshot={supportSnapshot}
              careSnapshot={careSnapshot}
              loading={supportLoading}
              error={supportError}
              onRefresh={refreshSupport}
              onCreateTicket={async (input) => {
                const res = await runMutation((token) => createSupportTicketApi(token, input));
                setSupportSnapshot(res.snapshot);
                return res.ticket;
              }}
              onUpdateTicket={async (id, input) => {
                const res = await runMutation((token) => updateSupportTicketApi(token, id, input));
                setSupportSnapshot(res.snapshot);
              }}
              onArchiveTicket={async (id, archived) => {
                const res = await runMutation((token) => archiveSupportTicketApi(token, id, archived));
                setSupportSnapshot(res.snapshot);
              }}
              onAddEntry={async (id, input) => {
                const res = await runMutation((token) => addSupportTicketEntryApi(token, id, input));
                setSupportSnapshot(res.snapshot);
              }}
              onCreateIncidentFromTicket={async (id) => {
                const res = await runMutation((token) => createIncidentFromTicketApi(token, id));
                setSupportSnapshot(res.snapshot);
                void refreshCare();
                return res.incidentId;
              }}
              onCreateTaskFromTicket={async (id, dueDateIso) => {
                const res = await runMutation((token) => createTaskFromTicketApi(token, id, dueDateIso));
                setSupportSnapshot(res.snapshot);
                void refreshCare();
                return res.taskId;
              }}
              onCreateKb={async (input) => {
                const res = await runMutation((token) => createKbArticleApi(token, input));
                setSupportSnapshot(res.snapshot);
              }}
              onUpdateKb={async (id, input) => {
                const res = await runMutation((token) => updateKbArticleApi(token, id, input));
                setSupportSnapshot(res.snapshot);
              }}
              onSaveSla={async (slaConfig) => {
                const res = await runMutation((token) => saveSupportSlaSettingsApi(token, slaConfig));
                setSupportSnapshot(res.snapshot);
              }}
              onRunAutomation={async () => {
                const res = await runMutation((token) => runSupportAutomationApi(token));
                setSupportSnapshot(res.snapshot);
              }}
              onAcknowledgeReminder={async (id) => {
                const res = await runMutation((token) => acknowledgeSupportReminderApi(token, id));
                setSupportSnapshot(res.snapshot);
              }}
              onGenerateReport={(params) =>
                runMutation((token) => generateSupportReportApi(token, params))
              }
              onExportReportCsv={(params) =>
                runMutation((token) => downloadSupportReportCsvApi(token, params))
              }
              onQueueRecommendation={async (rec) => {
                const res = await runMutation((token) =>
                  queueSupportRecommendationApi(token, {
                    recommendationId: rec.id,
                    title: rec.title,
                    kind: rec.kind,
                    suggestedNextAction: rec.suggestedNextAction,
                    priority: rec.priority,
                    verifiedEvidence: rec.verifiedEvidence,
                    aiInterpretation: rec.aiInterpretation,
                    ticketId: rec.ticketId,
                  })
                );
                setSupportSnapshot(res.snapshot);
                void refreshAdvisor({ silent: true });
              }}
            />
          )}

          {activeTab === 'carebot' && (
            <AdminCareBotTab
              initial={snapshot.carebotConfig}
              canEdit={true}
              onSave={async (input) => {
                const saved = await runMutation((token) =>
                  saveCareBotConfig(token, input)
                );
                setSnapshot((prev) => ({ ...prev, carebotConfig: saved }));
                applyCareBotOverride(saved);
                showToast('CareBot AI UK settings saved.');
              }}
              onOpenLegacyCareBotAdmin={() => {
                if (isDedicatedRoute) {
                  window.location.assign('/#carebot-admin');
                } else {
                  window.location.hash = '#carebot-admin';
                }
              }}
            />
          )}

          {activeTab === 'audit' && <AdminAuditTab items={snapshot.auditLogs} />}

          {activeTab === 'system' && authToken && (
            <AdminAccountSystemTab
              authToken={authToken}
              authMode={sessionMode}
              expiresAt={sessionExpiresAt}
              snapshot={snapshot}
              onPasswordChanged={(nextSession) => {
                applyAuthenticatedSession(nextSession);
                showToast('Admin password updated cleanly.');
              }}
              onSessionExpired={handleSessionExpired}
            />
          )}
        </main>
      </div>
    </div>
  );
}
