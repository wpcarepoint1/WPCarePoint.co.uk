import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  applyActionCode,
  confirmPasswordReset,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  verifyPasswordResetCode,
  type User,
} from 'firebase/auth';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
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
  Users,
  X,
} from 'lucide-react';
import {
  getInvalidResetLinkMessage,
  isAdminPath,
  isValidAdminEmail,
  mapFirebaseAuthError,
  scrubAuthActionParamsFromUrl,
  validateNewPassword,
  type ParsedResetAction,
  type SafeAuthError,
} from '../../lib/adminAuthUtils';
import { useSiteContent } from '../../context/SiteContentContext';
import { BUILTIN_BLOG_SLUGS } from '../../lib/blogContent';
import {
  evaluateSeoCatalogHealth,
  routePathToSeoDocId,
  type CanonicalRouteSeoEntry,
} from '../../lib/seoRegistry';
import {
  auth,
  getFirebaseProjectMeta,
  googleProvider,
  PRIMARY_ADMIN_EMAIL,
} from '../../lib/firebase';
import {
  deleteAdminUser,
  deleteAppointmentRecord,
  deleteBlogArticle,
  deleteCarePlan,
  deleteClientLead,
  deleteFaqItem,
  deletePageSeo,
  deletePortfolioItem,
  deleteServiceTrack,
  loadAdminWorkspace,
  markAppointmentConvertedToLead,
  rescheduleAppointmentSlot,
  resolveAdminAccess,
  saveAdminUser,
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
  seedDefaultSiteData,
  toggleManualSlotBlock,
  updateAppointmentDetails,
  type AdminWorkspaceSnapshot,
  type ResolvedAdminAccess,
} from '../../lib/adminService';
import { AdminOverviewTab } from './AdminOverviewTab';
import { AdminBrandTab } from './AdminBrandTab';
import {
  AdminCarePlansTab,
  AdminFaqsTab,
  AdminPortfolioTab,
  AdminServicesTab,
} from './AdminContentTabs';
import { AdminAppointmentsTab } from './AdminAppointmentsTab';
import { AdminGuidesTab } from './AdminGuidesTab';
import { AdminSeoTab, type SeoWorkspaceView } from './AdminSeoTab';
import { AdminLeadsTab } from './AdminLeadsTab';
import {
  AdminAccountSystemTab,
  AdminAuditTab,
  AdminCareBotTab,
  AdminTeamTab,
} from './AdminSystemTabs';

type TabId =
  | 'overview'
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
  | 'team'
  | 'audit'
  | 'system';

type NavGroup = 'Workspace' | 'Website Content' | 'Operations & Security';

type AuthActionState = 'idle' | 'google' | 'email' | 'reset-request';
type ResetFlowStage =
  | 'idle'
  | 'verifying'
  | 'ready'
  | 'submitting'
  | 'success'
  | 'error';

interface AdminDashboardProps {
  onClose: () => void;
  initialResetAction?: ParsedResetAction;
  onResetActionHandled?: () => void;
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
  adminUsers: [],
  auditLogs: [],
};

export default function AdminDashboard({
  onClose,
  initialResetAction,
  onResetActionHandled,
}: AdminDashboardProps) {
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

  const [authReady, setAuthReady] = useState(false);
  const [checkingAccess, setCheckingAccess] = useState(false);
  const [retryingAccess, setRetryingAccess] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [access, setAccess] = useState<ResolvedAdminAccess | null>(null);
  const [authAction, setAuthAction] = useState<AuthActionState>('idle');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [authHelpLink, setAuthHelpLink] = useState<{
    href: string;
    label: string;
  } | null>(null);
  const [emailInput, setEmailInput] = useState(PRIMARY_ADMIN_EMAIL);
  const [passwordInput, setPasswordInput] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showEmailPasswordForm, setShowEmailPasswordForm] = useState(false);
  const [emailPasswordDisabledDetected, setEmailPasswordDisabledDetected] =
    useState(false);
  const [verifying, setVerifying] = useState(false);

  // Secure Password Reset Completion state (never persisted to storage or logged)
  const [resetStage, setResetStage] = useState<ResetFlowStage>('idle');
  const [activeOobCode, setActiveOobCode] = useState<string | null>(null);
  const [resetEmail, setResetEmail] = useState<string | null>(null);
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetHelpLink, setResetHelpLink] = useState<{
    href: string;
    label: string;
  } | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [resetAttemptedSubmit, setResetAttemptedSubmit] = useState(false);

  // Email Verification action link state (`mode=verifyEmail&oobCode=...`)
  const [verifyActionStage, setVerifyActionStage] = useState<
    'idle' | 'applying' | 'success' | 'error'
  >('idle');
  const [verifyActionError, setVerifyActionError] = useState<string | null>(null);

  const authSeqRef = useRef(0);
  const resetVerifySeqRef = useRef(0);
  const lastHandledResetKeyRef = useRef<string | null>(null);
  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const signingIn = authAction !== 'idle';

  const firebaseProjectId = getFirebaseProjectMeta().projectId;
  const providersConsoleUrl = `https://console.firebase.google.com/project/${firebaseProjectId}/authentication/providers`;
  const domainsConsoleUrl = `https://console.firebase.google.com/project/${firebaseProjectId}/authentication/settings`;

  const applySafeAuthError = useCallback(
    (mapped: SafeAuthError) => {
      setAuthError(mapped.message);
      if (mapped.helpType === 'providers') {
        setEmailPasswordDisabledDetected(true);
        setAuthHelpLink({
          href: providersConsoleUrl,
          label: 'Enable Email/Password in Firebase Console →',
        });
      } else if (mapped.helpType === 'domains') {
        setAuthHelpLink({
          href: domainsConsoleUrl,
          label: 'Open Authorized domains in Firebase Console →',
        });
      } else {
        setAuthHelpLink(null);
      }
    },
    [providersConsoleUrl, domainsConsoleUrl]
  );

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
  const [ruleSyncBannerDismissed, setRuleSyncBannerDismissed] = useState(false);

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
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      const seq = ++authSeqRef.current;
      setAuthError(null);
      if (nextUser) {
        setAuthNotice(null);
        setAuthHelpLink(null);
        setCheckingAccess(true);
        setUser(nextUser);
        try {
          const resolved = await resolveAdminAccess(nextUser);
          if (seq !== authSeqRef.current) return;
          setAccess(resolved);
        } catch {
          if (seq !== authSeqRef.current) return;
          setAccess({ allowed: false, role: null, isPrimaryOwner: false });
        } finally {
          if (seq === authSeqRef.current) {
            setCheckingAccess(false);
            setAuthReady(true);
          }
        }
      } else {
        setUser(null);
        setAccess(null);
        setSnapshot(EMPTY_SNAPSHOT);
        setLastRefreshedAt(null);
        setCheckingAccess(false);
        setAuthReady(true);
      }
    });
    return () => {
      authSeqRef.current += 1;
      unsub();
    };
  }, []);

  // Process incoming Firebase Auth action links (`resetPassword`, `verifyEmail`)
  useEffect(() => {
    if (!initialResetAction || initialResetAction.kind === 'none') {
      return;
    }

    const actionKey =
      initialResetAction.kind === 'resetPassword'
        ? `reset:${initialResetAction.oobCode}`
        : initialResetAction.kind === 'verifyEmail'
          ? `verify:${initialResetAction.oobCode}`
          : `invalid:${initialResetAction.reason}`;

    if (lastHandledResetKeyRef.current === actionKey) {
      return;
    }
    lastHandledResetKeyRef.current = actionKey;

    scrubAuthActionParamsFromUrl(true);

    if (initialResetAction.kind === 'invalid') {
      setVerifyActionStage('idle');
      setVerifyActionError(null);
      setActiveOobCode(null);
      setResetEmail(null);
      setResetHelpLink(null);
      setResetError(getInvalidResetLinkMessage(initialResetAction.reason));
      setResetStage('error');
      return;
    }

    if (initialResetAction.kind === 'verifyEmail') {
      const codeToApply = initialResetAction.oobCode;
      const seq = ++resetVerifySeqRef.current;
      setResetStage('idle');
      setVerifyActionStage('applying');
      setVerifyActionError(null);

      void applyActionCode(auth, codeToApply)
        .then(async () => {
          if (resetVerifySeqRef.current !== seq) return;
          if (auth.currentUser) {
            await auth.currentUser.reload();
            await auth.currentUser.getIdToken(true);
            const refreshed = auth.currentUser;
            if (resetVerifySeqRef.current !== seq) return;
            if (refreshed) {
              setUser(refreshed);
              const resolved = await resolveAdminAccess(refreshed);
              if (resetVerifySeqRef.current !== seq) return;
              setAccess(resolved);
            }
          }
          setVerifyActionStage('success');
        })
        .catch((err) => {
          if (resetVerifySeqRef.current !== seq) return;
          const mapped = mapFirebaseAuthError(err, 'verify-apply');
          setVerifyActionError(mapped.message);
          setVerifyActionStage('error');
        });
      return;
    }

    const codeToVerify = initialResetAction.oobCode;
    const seq = ++resetVerifySeqRef.current;
    setVerifyActionStage('idle');
    setVerifyActionError(null);
    setResetStage('verifying');
    setResetError(null);
    setResetHelpLink(null);
    setResetEmail(null);
    setNewPasswordInput('');
    setConfirmPasswordInput('');
    setResetAttemptedSubmit(false);
    setActiveOobCode(codeToVerify);

    void verifyPasswordResetCode(auth, codeToVerify)
      .then((verifiedEmail) => {
        if (resetVerifySeqRef.current !== seq) return;
        setResetEmail(verifiedEmail);
        setEmailInput(verifiedEmail);
        setResetStage('ready');
      })
      .catch((err) => {
        if (resetVerifySeqRef.current !== seq) return;
        const mapped = mapFirebaseAuthError(err, 'reset-verify');
        setActiveOobCode(null);
        setResetError(mapped.message);
        setResetHelpLink(
          mapped.helpType === 'providers'
            ? {
                href: providersConsoleUrl,
                label: 'Open Sign-in method in Firebase Console →',
              }
            : null
        );
        setResetStage('error');
      });
  }, [initialResetAction, providersConsoleUrl]);

  const refreshWorkspace = useCallback(async () => {
    if (!user?.emailVerified || !access?.allowed || !access.role) return;
    setLoadingData(true);
    setDataError(null);
    setRuleSyncBannerDismissed(false);
    try {
      const data = await loadAdminWorkspace(access.role);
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
    } catch {
      setDataError(
        'Could not load workspace data from Firestore. Check your connection or Firestore security rules.'
      );
    } finally {
      setLoadingData(false);
    }
  }, [
    user?.emailVerified,
    access?.allowed,
    access?.role,
    applySiteSettingsOverride,
    applyServicesOverride,
    applyCarePlansOverride,
    applyFaqsOverride,
    applyPortfolioOverride,
    applySeoPagesOverride,
    applyBlogPostsOverride,
    applyCareBotOverride,
  ]);

  useEffect(() => {
    if (user?.emailVerified && access?.allowed && access.role) {
      void refreshWorkspace();
    }
  }, [user?.emailVerified, access?.allowed, access?.role, refreshWorkspace]);

  const handleGoogleSignIn = async () => {
    setAuthAction('google');
    setAuthError(null);
    setAuthNotice(null);
    setAuthHelpLink(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      applySafeAuthError(
        mapFirebaseAuthError(err, 'google', window.location.hostname)
      );
    } finally {
      setAuthAction('idle');
    }
  };

  const handleEmailAuth = async (e: FormEvent) => {
    e.preventDefault();
    const cleanEmail = emailInput.trim();
    if (!isValidAdminEmail(cleanEmail)) {
      setAuthError('Please enter a valid administrator email address.');
      setAuthHelpLink(null);
      return;
    }
    if (!passwordInput) {
      setAuthError('Please enter your password.');
      setAuthHelpLink(null);
      return;
    }
    setAuthAction('email');
    setAuthError(null);
    setAuthNotice(null);
    setAuthHelpLink(null);
    try {
      await signInWithEmailAndPassword(auth, cleanEmail, passwordInput);
      setPasswordInput('');
      setShowLoginPassword(false);
    } catch (err) {
      applySafeAuthError(mapFirebaseAuthError(err, 'email'));
    } finally {
      setAuthAction('idle');
    }
  };

  const handlePasswordReset = async (targetEmail?: string) => {
    const cleanEmail = (targetEmail ?? emailInput).trim();
    if (!isValidAdminEmail(cleanEmail)) {
      setAuthError(
        'Enter a valid administrator email address first to receive a password reset link.'
      );
      setAuthHelpLink(null);
      return;
    }
    setAuthAction('reset-request');
    setAuthError(null);
    setAuthNotice(null);
    setAuthHelpLink(null);
    try {
      const continueUrl = `${window.location.origin}/69admin/`;
      try {
        await sendPasswordResetEmail(auth, cleanEmail, { url: continueUrl });
      } catch (innerErr) {
        const innerCode =
          typeof innerErr === 'object' && innerErr !== null && 'code' in innerErr
            ? String((innerErr as { code?: unknown }).code ?? '')
            : '';
        if (
          innerCode === 'auth/unauthorized-continue-uri' ||
          innerCode === 'auth/invalid-continue-uri'
        ) {
          await sendPasswordResetEmail(auth, cleanEmail);
        } else {
          throw innerErr;
        }
      }
      const message = `If an authorised account exists for ${cleanEmail} and Email/Password sign-in is enabled in Firebase, a password reset link has been dispatched.`;
      setAuthNotice(message);
      if (user?.emailVerified && access?.allowed) {
        showToast(message);
      }
      setAuthHelpLink({
        href: providersConsoleUrl,
        label: 'Check Email/Password setting in Firebase Console →',
      });
    } catch (err) {
      const mapped = mapFirebaseAuthError(err, 'reset-request');
      applySafeAuthError(mapped);
      if (user?.emailVerified && access?.allowed) {
        setDataError(mapped.message);
      }
    } finally {
      setAuthAction('idle');
    }
  };

  const handleConfirmPasswordReset = async (e: FormEvent) => {
    e.preventDefault();
    setResetAttemptedSubmit(true);
    setResetError(null);

    const validation = validateNewPassword(
      newPasswordInput,
      confirmPasswordInput
    );
    if (!validation.canSubmit) {
      setResetError(
        validation.errorMessage || 'Please check your new password entries.'
      );
      return;
    }

    if (!activeOobCode) {
      setResetError(
        'This password reset session is no longer active. Request a new password reset link.'
      );
      setResetStage('error');
      return;
    }

    setResetStage('submitting');
    try {
      await confirmPasswordReset(auth, activeOobCode, newPasswordInput);
      setActiveOobCode(null);
      setNewPasswordInput('');
      setConfirmPasswordInput('');
      setShowNewPassword(false);
      setShowConfirmPassword(false);
      setResetStage('success');
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code ?? '')
          : '';
      const mapped = mapFirebaseAuthError(err, 'reset-confirm');
      setResetError(mapped.message);
      if (
        code === 'auth/expired-action-code' ||
        code === 'auth/invalid-action-code' ||
        code === 'auth/user-disabled' ||
        code === 'auth/user-not-found'
      ) {
        setActiveOobCode(null);
        setResetStage('error');
      } else {
        setResetStage('ready');
      }
    }
  };

  const exitResetToLogin = async (options?: {
    notice?: string;
    focusEmail?: boolean;
    signOutCurrent?: boolean;
  }) => {
    resetVerifySeqRef.current += 1;
    setActiveOobCode(null);
    setNewPasswordInput('');
    setConfirmPasswordInput('');
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    setResetAttemptedSubmit(false);
    setResetError(null);
    setResetHelpLink(null);
    setResetStage('idle');
    lastHandledResetKeyRef.current = null;
    onResetActionHandled?.();
    scrubAuthActionParamsFromUrl(true);

    if (options?.signOutCurrent && auth.currentUser) {
      try {
        await signOut(auth);
      } catch {
        // Ignore non-critical sign-out error during reset transition
      }
    }

    setAuthError(null);
    setAuthHelpLink(null);
    setAuthNotice(options?.notice ?? null);

    if (options?.focusEmail) {
      window.requestAnimationFrame(() => {
        emailInputRef.current?.focus();
      });
    }
  };

  const handleResendVerification = async () => {
    if (!user) return;
    setVerifying(true);
    setAuthError(null);
    try {
      await sendEmailVerification(user);
      setAuthNotice(`Verification email sent to ${user.email}. Check your inbox.`);
    } catch (err) {
      applySafeAuthError(mapFirebaseAuthError(err, 'verify-email'));
    } finally {
      setVerifying(false);
    }
  };

  const handleCheckVerified = async () => {
    if (!user) return;
    setVerifying(true);
    setAuthError(null);
    try {
      await user.reload();
      await user.getIdToken(true);
      const refreshed = auth.currentUser;
      if (refreshed) {
        setUser(refreshed);
        const resolved = await resolveAdminAccess(refreshed);
        setAccess(resolved);
        if (!refreshed.emailVerified) {
          setAuthError('Email is still unverified. Click the link in your inbox first.');
        }
      }
    } catch (err) {
      applySafeAuthError(mapFirebaseAuthError(err, 'verify-email'));
    } finally {
      setVerifying(false);
    }
  };

  const handleRetryAccessCheck = async () => {
    if (!user) return;
    setRetryingAccess(true);
    try {
      await user.reload();
      await user.getIdToken(true);
      const refreshed = auth.currentUser || user;
      setUser(refreshed);
      const resolved = await resolveAdminAccess(refreshed);
      setAccess(resolved);
    } catch {
      setAccess({
        allowed: false,
        role: null,
        isPrimaryOwner: false,
        checkError: 'permission-check-failed',
      });
    } finally {
      setRetryingAccess(false);
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    setAuthHelpLink(null);
    setDataError(null);
    setPasswordInput('');
    setShowLoginPassword(false);
    try {
      await signOut(auth);
      setSnapshot(EMPTY_SNAPSHOT);
      setAccess(null);
      setUser(null);
      setLastRefreshedAt(null);
      setAuthNotice('You have been signed out of WPCarePoint Admin.');
    } catch (err) {
      applySafeAuthError(mapFirebaseAuthError(err, 'sign-out'));
    }
  };

  const handleSeedDefaults = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      await seedDefaultSiteData(user);
      await refreshWorkspace();
      showToast('Default WPCarePoint site content imported into Firestore.');
    } catch {
      setDataError('Failed to import default site data.');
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

  const navItems: Array<{
    id: TabId;
    label: string;
    group: NavGroup;
    icon: typeof LayoutDashboard;
    adminOnly?: boolean;
    badge?: number;
  }> = [
    { id: 'overview', label: 'Overview', group: 'Workspace', icon: LayoutDashboard },
    {
      id: 'appointments',
      label: 'Appointments',
      group: 'Workspace',
      icon: Calendar,
      adminOnly: true,
      badge: upcomingAppointmentCount > 0 ? upcomingAppointmentCount : undefined,
    },
    {
      id: 'leads',
      label: 'Enquiries & Leads',
      group: 'Workspace',
      icon: Inbox,
      adminOnly: true,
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
    { id: 'guides', label: 'Blog & Guides', group: 'Website Content', icon: BookOpen },
    { id: 'carebot', label: 'CareBot AI', group: 'Operations & Security', icon: Bot },
    { id: 'team', label: 'Team & RBAC', group: 'Operations & Security', icon: Users, adminOnly: true },
    { id: 'audit', label: 'Audit Log', group: 'Operations & Security', icon: ClipboardList, adminOnly: true },
    { id: 'system', label: 'Account & System', group: 'Operations & Security', icon: SlidersHorizontal },
  ];

  const isAdmin = access?.role === 'admin';
  const visibleNav = navItems.filter((item) => !item.adminOnly || isAdmin);
  const currentNav =
    activeTab === 'seo' && seoViewRequest.view === 'cwvAudit'
      ? visibleNav.find((n) => n.id === 'cwvAudit') || visibleNav[0]
      : visibleNav.find((n) => n.id === activeTab) || visibleNav[0];

  useEffect(() => {
    if (
      access?.allowed &&
      access.role === 'editor' &&
      (activeTab === 'appointments' ||
        activeTab === 'leads' ||
        activeTab === 'team' ||
        activeTab === 'audit')
    ) {
      setActiveTab('overview');
    }
  }, [access?.allowed, access?.role, activeTab]);

  useEffect(() => {
    if (isDedicatedRoute) return;
    const isGateModalVisible =
      resetStage !== 'idle' ||
      verifyActionStage !== 'idle' ||
      !user ||
      !access?.allowed;
    if (!isGateModalVisible) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isDedicatedRoute, resetStage, verifyActionStage, user, access?.allowed, onClose]);

  const navGroups: NavGroup[] = ['Workspace', 'Website Content', 'Operations & Security'];

  const passwordValidation = validateNewPassword(
    newPasswordInput,
    confirmPasswordInput
  );

  const shellPositionClass = isDedicatedRoute
    ? 'min-h-screen'
    : 'fixed inset-0 z-[80]';

  /* ==========================================================================
   * GATE 0: Secure Firebase Password Reset Completion (`mode=resetPassword`)
   * ======================================================================== */
  if (resetStage !== 'idle') {
    return (
      <div
        role={isDedicatedRoute ? undefined : 'dialog'}
        aria-modal={isDedicatedRoute ? undefined : true}
        aria-labelledby="wpc-admin-reset-heading"
        className={`${shellPositionClass} flex items-center justify-center bg-[#f7f9fa] bg-architectural-grid p-4 overflow-y-auto`}
      >
        <div className="w-full max-w-md rounded-3xl border border-[#dde6eb] bg-white p-7 sm:p-8 shadow-[0_24px_60px_-30px_rgba(0,59,79,0.22)] space-y-5">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-2.5">
              <span className="h-9 w-9 rounded-xl bg-[#003b4f] text-white font-mono text-xs font-bold inline-flex items-center justify-center">
                WP
              </span>
              <div>
                <p className="text-sm font-semibold text-[#003b4f] leading-tight">
                  WPCarePoint
                </p>
                <p className="text-[11px] text-[#57626c]">Admin Password Reset</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#dde6eb] text-[#57626c] hover:text-[#003b4f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] cursor-pointer"
              aria-label="Return to website"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {resetStage === 'verifying' && (
            <div className="py-8 text-center space-y-3" role="status" aria-live="polite">
              <Loader2
                className="mx-auto h-7 w-7 animate-spin text-[#00749c]"
                aria-hidden="true"
              />
              <h1
                id="wpc-admin-reset-heading"
                className="text-lg font-semibold text-[#003b4f]"
              >
                Verifying reset link…
              </h1>
              <p className="text-xs text-[#57626c]">
                Checking your password reset code with Firebase Authentication.
              </p>
            </div>
          )}

          {resetStage === 'error' && (
            <div className="space-y-4">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-red-50 border border-red-200 text-red-700">
                <AlertCircle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <h1
                  id="wpc-admin-reset-heading"
                  className="text-xl font-semibold tracking-tight text-[#003b4f]"
                >
                  Password Reset Link Unavailable
                </h1>
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 leading-relaxed space-y-1.5"
                >
                  <p>
                    {resetError ||
                      'This password reset link is invalid or has expired. Please request a new reset link.'}
                  </p>
                  {resetHelpLink && (
                    <a
                      href={resetHelpLink.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block font-semibold underline underline-offset-4 text-red-900 hover:text-[#003b4f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded"
                    >
                      {resetHelpLink.label}
                    </a>
                  )}
                </div>
              </div>
              <div className="flex flex-col gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    void exitResetToLogin({
                      notice:
                        'Enter your administrator email below and select "Forgot password?" to request a fresh reset link.',
                      focusEmail: true,
                    })
                  }
                  className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] rounded-xl bg-[#00749c] hover:bg-[#00b2d4] hover:text-[#003b4f] text-white px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] focus-visible:ring-offset-2 cursor-pointer"
                >
                  <span>Request a New Reset Link</span>
                </button>
                <button
                  type="button"
                  onClick={() => void exitResetToLogin()}
                  className="w-full inline-flex items-center justify-center gap-1.5 min-h-[42px] rounded-xl border border-[#ccd9e0] bg-white hover:bg-[#f2f7f9] text-[#003b4f] px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Back to Admin Sign In</span>
                </button>
              </div>
            </div>
          )}

          {(resetStage === 'ready' || resetStage === 'submitting') && (
            <form
              onSubmit={(e) => void handleConfirmPasswordReset(e)}
              noValidate
              className="space-y-4"
            >
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#e6f5fa] border border-[#b4dfee] text-[#00749c]">
                <KeyRound className="h-5 w-5" aria-hidden="true" />
              </div>

              <div className="space-y-1">
                <h1
                  id="wpc-admin-reset-heading"
                  className="text-xl font-semibold tracking-tight text-[#003b4f]"
                >
                  Set New Password
                </h1>
                <p className="text-xs text-[#57626c] leading-relaxed">
                  {resetEmail ? (
                    <>
                      Resetting password for{' '}
                      <strong className="text-[#003b4f]">{resetEmail}</strong>.
                    </>
                  ) : (
                    'Enter and confirm a strong new password for your administrator account.'
                  )}
                </p>
              </div>

              {resetError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 leading-relaxed"
                >
                  {resetError}
                </div>
              )}

              <div className="space-y-1">
                <label
                  htmlFor="wpc-reset-new-password"
                  className="block text-xs font-semibold text-[#2e2e2e]"
                >
                  New Password
                </label>
                <div className="relative">
                  <input
                    id="wpc-reset-new-password"
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    disabled={resetStage === 'submitting'}
                    value={newPasswordInput}
                    onChange={(e) => setNewPasswordInput(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full rounded-xl border border-[#ccd9e0] bg-white px-3.5 py-2.5 pr-11 text-sm text-[#003b4f] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20 disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label={
                      showNewPassword ? 'Hide new password' : 'Show new password'
                    }
                    aria-pressed={showNewPassword}
                    className="absolute inset-y-0 right-0 inline-flex w-10 items-center justify-center text-[#57626c] hover:text-[#003b4f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-r-xl cursor-pointer"
                  >
                    {showNewPassword ? (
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
                  { ok: passwordValidation.minLength, label: '8+ characters' },
                  { ok: passwordValidation.hasUppercase, label: 'Uppercase (A–Z)' },
                  { ok: passwordValidation.hasLowercase, label: 'Lowercase (a–z)' },
                  { ok: passwordValidation.hasNumber, label: 'Number (0–9)' },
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
                  htmlFor="wpc-reset-confirm-password"
                  className="block text-xs font-semibold text-[#2e2e2e]"
                >
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    id="wpc-reset-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    disabled={resetStage === 'submitting'}
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    placeholder="Re-enter your new password"
                    aria-invalid={
                      confirmPasswordInput.length > 0 &&
                      !passwordValidation.matches
                    }
                    className="w-full rounded-xl border border-[#ccd9e0] bg-white px-3.5 py-2.5 pr-11 text-sm text-[#003b4f] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20 disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword
                        ? 'Hide confirmation password'
                        : 'Show confirmation password'
                    }
                    aria-pressed={showConfirmPassword}
                    className="absolute inset-y-0 right-0 inline-flex w-10 items-center justify-center text-[#57626c] hover:text-[#003b4f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-r-xl cursor-pointer"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {(confirmPasswordInput.length > 0 || resetAttemptedSubmit) &&
                  !passwordValidation.matches && (
                    <p className="text-[11px] font-medium text-red-700 pt-0.5">
                      Passwords do not match.
                    </p>
                  )}
              </div>

              <button
                type="submit"
                disabled={resetStage === 'submitting'}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] rounded-xl bg-[#00749c] hover:bg-[#00b2d4] hover:text-[#003b4f] disabled:opacity-60 text-white px-5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] focus-visible:ring-offset-2 cursor-pointer"
              >
                {resetStage === 'submitting' && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                <span>
                  {resetStage === 'submitting'
                    ? 'Updating Password…'
                    : 'Save New Password'}
                </span>
              </button>

              <button
                type="button"
                disabled={resetStage === 'submitting'}
                onClick={() => void exitResetToLogin()}
                className="w-full inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-xl text-xs font-semibold text-[#57626c] hover:text-[#003b4f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] cursor-pointer disabled:opacity-60"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Cancel and return to Admin Sign In</span>
              </button>
            </form>
          )}

          {resetStage === 'success' && (
            <div className="space-y-4 text-center py-2">
              <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e7f7ef] border border-[#b3e4cc] text-[#0d653b]">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="space-y-1.5" role="status" aria-live="polite">
                <h1
                  id="wpc-admin-reset-heading"
                  className="text-xl font-semibold tracking-tight text-[#003b4f]"
                >
                  Password Updated
                </h1>
                <p className="text-sm text-[#57626c] leading-relaxed">
                  {resetEmail ? (
                    <>
                      Your password for{' '}
                      <strong className="text-[#003b4f]">{resetEmail}</strong>{' '}
                      has been updated successfully.
                    </>
                  ) : (
                    'Your administrator password has been updated successfully.'
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  void exitResetToLogin({
                    notice:
                      'Password reset complete. Sign in below with your new password.',
                    signOutCurrent: true,
                  })
                }
                className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] rounded-xl bg-[#003b4f] hover:bg-[#00749c] text-white px-5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] focus-visible:ring-offset-2 cursor-pointer"
              >
                <span>Return to Admin Sign In</span>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  /* ==========================================================================
   * GATE 0B: Email Verification Action Link Completion (`mode=verifyEmail`)
   * ======================================================================== */
  if (verifyActionStage !== 'idle') {
    const finishVerifyFlow = (notice?: string) => {
      resetVerifySeqRef.current += 1;
      setVerifyActionStage('idle');
      setVerifyActionError(null);
      lastHandledResetKeyRef.current = null;
      onResetActionHandled?.();
      scrubAuthActionParamsFromUrl(true);
      if (notice) {
        setAuthNotice(notice);
      }
    };

    return (
      <div
        role={isDedicatedRoute ? undefined : 'dialog'}
        aria-modal={isDedicatedRoute ? undefined : true}
        aria-labelledby="wpc-admin-verify-action-heading"
        className={`${shellPositionClass} flex items-center justify-center bg-[#f7f9fa] bg-architectural-grid p-4 overflow-y-auto`}
      >
        <div className="w-full max-w-md rounded-3xl border border-[#dde6eb] bg-white p-7 sm:p-8 shadow-[0_24px_60px_-30px_rgba(0,59,79,0.22)] space-y-5">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-2.5">
              <span className="h-9 w-9 rounded-xl bg-[#003b4f] text-white font-mono text-xs font-bold inline-flex items-center justify-center">
                WP
              </span>
              <div>
                <p className="text-sm font-semibold text-[#003b4f] leading-tight">
                  WPCarePoint
                </p>
                <p className="text-[11px] text-[#57626c]">Email Verification</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#dde6eb] text-[#57626c] hover:text-[#003b4f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] cursor-pointer"
              aria-label="Return to website"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {verifyActionStage === 'applying' && (
            <div className="py-8 text-center space-y-3" role="status" aria-live="polite">
              <Loader2
                className="mx-auto h-7 w-7 animate-spin text-[#00749c]"
                aria-hidden="true"
              />
              <h1
                id="wpc-admin-verify-action-heading"
                className="text-lg font-semibold text-[#003b4f]"
              >
                Confirming email address…
              </h1>
              <p className="text-xs text-[#57626c]">
                Applying your verification code with Firebase Authentication.
              </p>
            </div>
          )}

          {verifyActionStage === 'success' && (
            <div className="space-y-4 text-center py-2">
              <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e7f7ef] border border-[#b3e4cc] text-[#0d653b]">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="space-y-1.5" role="status" aria-live="polite">
                <h1
                  id="wpc-admin-verify-action-heading"
                  className="text-xl font-semibold tracking-tight text-[#003b4f]"
                >
                  Email Verified
                </h1>
                <p className="text-sm text-[#57626c] leading-relaxed">
                  Your administrator email address has been verified successfully.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  finishVerifyFlow(
                    user ? undefined : 'Email verified. Sign in below to open the Admin workspace.'
                  )
                }
                className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] rounded-xl bg-[#003b4f] hover:bg-[#00749c] text-white px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
              >
                <span>
                  {user && access?.allowed ? 'Open Admin Dashboard' : 'Continue to Admin Sign In'}
                </span>
              </button>
            </div>
          )}

          {verifyActionStage === 'error' && (
            <div className="space-y-4">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-red-50 border border-red-200 text-red-700">
                <AlertCircle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <h1
                  id="wpc-admin-verify-action-heading"
                  className="text-xl font-semibold tracking-tight text-[#003b4f]"
                >
                  Verification Link Unavailable
                </h1>
                <p
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 leading-relaxed"
                >
                  {verifyActionError ||
                    'This verification link is invalid or has expired. Sign in to check status or request a fresh email.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => finishVerifyFlow()}
                className="w-full inline-flex items-center justify-center gap-1.5 min-h-[44px] rounded-xl bg-[#003b4f] hover:bg-[#00749c] text-white px-4 py-2 text-sm font-semibold transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Continue to Admin Sign In</span>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  /* ==========================================================================
   * GATE 1: Loading auth state & RBAC verification
   * ======================================================================== */
  if (!authReady || checkingAccess) {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`${shellPositionClass} flex items-center justify-center bg-[#f7f9fa]`}
      >
        <div className="flex items-center gap-3 text-sm font-medium text-[#003b4f]">
          <Loader2 className="h-5 w-5 animate-spin text-[#00749c]" aria-hidden="true" />
          <span>
            {checkingAccess
              ? 'Verifying administrator permissions…'
              : 'Loading WPCarePoint Admin…'}
          </span>
        </div>
      </div>
    );
  }

  /* ==========================================================================
   * GATE 2: Email/Password & Google Sign-In screen (Public registration OFF)
   * ======================================================================== */
  if (!user) {
    return (
      <div
        role={isDedicatedRoute ? undefined : 'dialog'}
        aria-modal={isDedicatedRoute ? undefined : true}
        aria-labelledby="wpc-admin-signin-heading"
        className={`${shellPositionClass} flex flex-col justify-between bg-[#f7f9fa] bg-architectural-grid p-4 sm:p-6 overflow-y-auto`}
      >
        <div className="max-w-md w-full mx-auto flex items-center justify-between pt-1 pb-3">
          <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[#57626c]">
            <Lock className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
            <span>/69admin · Restricted Access</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 min-h-[36px] rounded-xl border border-[#ccd9e0] bg-white px-3 text-xs font-semibold text-[#003b4f] hover:border-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] cursor-pointer"
          >
            <Globe className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
            <span>Return to Website</span>
          </button>
        </div>

        <div className="w-full max-w-md mx-auto rounded-3xl border border-[#dde6eb] bg-white p-7 sm:p-8 shadow-[0_24px_60px_-30px_rgba(0,59,79,0.22)] space-y-5">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-2.5">
              <span className="h-10 w-10 rounded-xl bg-[#003b4f] text-white font-mono text-xs font-bold inline-flex items-center justify-center">
                WP
              </span>
              <div>
                <p className="text-sm font-semibold text-[#003b4f] leading-tight">
                  WPCarePoint UK
                </p>
                <p className="text-[11px] font-mono text-[#57626c]">Operations Workspace</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#dde6eb] text-[#57626c] hover:text-[#003b4f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] cursor-pointer"
              aria-label="Return to website"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-1.5">
            <h1
              id="wpc-admin-signin-heading"
              className="text-2xl font-semibold tracking-tight text-[#003b4f]"
            >
              Admin Sign In
            </h1>
            <p className="text-sm text-[#57626c] leading-relaxed">
              Sign in with an authorised owner or editor account to manage wpcarepoint.co.uk.
            </p>
          </div>

          {authNotice && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-xl border border-[#b3e4cc] bg-[#e7f7ef] p-3 text-xs text-[#0d653b] leading-relaxed space-y-1.5"
            >
              <p>{authNotice}</p>
              {authHelpLink && !authError && (
                <a
                  href={authHelpLink.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block font-semibold underline underline-offset-4 text-[#003b4f] hover:text-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded"
                >
                  {authHelpLink.label}
                </a>
              )}
            </div>
          )}

          {authError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 leading-relaxed space-y-1.5"
            >
              <p>{authError}</p>
              {authHelpLink && (
                <a
                  href={authHelpLink.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block font-semibold underline underline-offset-4 text-red-900 hover:text-[#003b4f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded"
                >
                  {authHelpLink.label}
                </a>
              )}
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={signingIn}
              onClick={() => void handleGoogleSignIn()}
              className="w-full inline-flex items-center justify-center gap-2.5 min-h-[48px] rounded-xl bg-[#003b4f] hover:bg-[#00749c] disabled:opacity-60 text-white px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] focus-visible:ring-offset-2 cursor-pointer"
            >
              {authAction === 'google' ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1H12v2.98h5.38c-.23 1.5-1.69 4.4-5.38 4.4-3.24 0-5.88-2.68-5.88-5.98s2.64-5.98 5.88-5.98c1.84 0 3.08.79 3.78 1.47l2.58-2.49C16.71 3.96 14.57 3 12 3 6.97 3 2.9 7.03 2.9 12s4.07 9 9.1 9c5.25 0 8.74-3.69 8.74-8.89 0-.6-.06-1.01-.14-1.01Z"
                  />
                </svg>
              )}
              <span>
                {authAction === 'google'
                  ? 'Connecting to Google…'
                  : 'Continue with Google'}
              </span>
            </button>
            <p className="text-[11px] text-[#57626c] text-center leading-relaxed">
              Recommended · Instant sign-in with your authorised Google account ({PRIMARY_ADMIN_EMAIL}).
            </p>
          </div>

          <div className="border-t border-[#e9eff2] pt-3.5 space-y-3">
            <button
              type="button"
              aria-expanded={showEmailPasswordForm}
              onClick={() => setShowEmailPasswordForm((prev) => !prev)}
              className="w-full inline-flex items-center justify-between gap-2 rounded-xl border border-[#dde6eb] bg-[#f7f9fa] hover:border-[#00749c] px-3.5 py-2.5 text-xs font-semibold text-[#003b4f] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] cursor-pointer"
            >
              <span>Use Email &amp; Password instead</span>
              <ChevronRight
                className={`h-3.5 w-3.5 text-[#57626c] transition-transform ${
                  showEmailPasswordForm ? 'rotate-90' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {showEmailPasswordForm && (
              <div className="space-y-3.5 pt-1">
                {emailPasswordDisabledDetected && (
                  <div className="rounded-xl border border-[#e6d5a7] bg-[#fefaf0] p-3 text-xs text-[#5f4300] space-y-1.5 leading-relaxed">
                    <p className="font-semibold">
                      Firebase Email/Password provider is currently off
                    </p>
                    <ol className="list-decimal list-inside space-y-0.5 text-[11px]">
                      <li>
                        Open Firebase Console → Authentication → Sign-in method (project{' '}
                        <span className="font-mono font-semibold">{firebaseProjectId}</span>).
                      </li>
                      <li>Enable the Email/Password provider and click Save.</li>
                      <li>Return here and sign in, or click Continue with Google above.</li>
                    </ol>
                  </div>
                )}

                <form
                  onSubmit={(e) => void handleEmailAuth(e)}
                  noValidate
                  className="space-y-3.5"
                >
                  <div className="space-y-1">
                    <label
                      htmlFor="wpc-admin-email"
                      className="block text-xs font-semibold text-[#2e2e2e]"
                    >
                      Email
                    </label>
                    <input
                      ref={emailInputRef}
                      id="wpc-admin-email"
                      type="email"
                      required
                      autoComplete="username"
                      disabled={signingIn}
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="wpcarepoint@gmail.com"
                      className="w-full rounded-xl border border-[#ccd9e0] bg-white px-3.5 py-2.5 text-sm text-[#003b4f] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20 disabled:opacity-60"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="wpc-admin-password"
                        className="text-xs font-semibold text-[#2e2e2e]"
                      >
                        Password
                      </label>
                      <button
                        type="button"
                        disabled={signingIn}
                        onClick={() => void handlePasswordReset()}
                        className="text-[11px] font-semibold text-[#00749c] hover:text-[#003b4f] underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded cursor-pointer disabled:opacity-60"
                      >
                        {authAction === 'reset-request'
                          ? 'Sending reset link…'
                          : 'Forgot password?'}
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        id="wpc-admin-password"
                        type={showLoginPassword ? 'text' : 'password'}
                        required
                        minLength={1}
                        autoComplete="current-password"
                        disabled={signingIn}
                        value={passwordInput}
                        onChange={(e) => setPasswordInput(e.target.value)}
                        placeholder="Enter your password"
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
                    disabled={signingIn}
                    className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] rounded-xl border border-[#00749c] bg-[#00749c] hover:bg-[#00b2d4] hover:border-[#00b2d4] hover:text-[#003b4f] disabled:opacity-60 text-white px-5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] focus-visible:ring-offset-2 cursor-pointer"
                  >
                    {authAction === 'email' && (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    )}
                    <span>
                      {authAction === 'email'
                        ? 'Signing In…'
                        : 'Sign In with Email & Password'}
                    </span>
                  </button>
                </form>
              </div>
            )}
          </div>

          <p className="text-[11px] text-[#57626c] text-center leading-relaxed">
            Restricted to verified owner ({PRIMARY_ADMIN_EMAIL}) and owner-approved accounts. Public registration is disabled.
          </p>
        </div>

        <p className="text-center text-[11px] font-mono text-[#57626c] pt-3 pb-1">
          Noindex Protected · Firebase RBAC Enforced
        </p>
      </div>
    );
  }

  /* ==========================================================================
   * GATE 2B: Authorised account signed in with unverified email
   * ======================================================================== */
  if (
    ((user.email || '').toLowerCase() === PRIMARY_ADMIN_EMAIL ||
      Boolean(access?.allowed)) &&
    !user.emailVerified
  ) {
    return (
      <div
        role={isDedicatedRoute ? undefined : 'dialog'}
        aria-modal={isDedicatedRoute ? undefined : true}
        aria-labelledby="wpc-admin-verify-heading"
        className={`${shellPositionClass} flex items-center justify-center bg-[#f7f9fa] p-4`}
      >
        <div className="w-full max-w-md rounded-3xl border border-[#dde6eb] bg-white p-8 shadow-xl space-y-5 text-center">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-[#e6f5fa] border border-[#b4dfee] text-[#00749c] inline-flex items-center justify-center">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h1
              id="wpc-admin-verify-heading"
              className="text-xl font-semibold text-[#003b4f]"
            >
              Verify your email once
            </h1>
            <p className="text-sm text-[#57626c]">
              Click the verification link sent to{' '}
              <strong className="text-[#003b4f]">{user.email}</strong> to unlock full Admin access.
            </p>
          </div>
          {authNotice && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-xl border border-[#b3e4cc] bg-[#e7f7ef] p-3 text-xs text-[#0d653b]"
            >
              {authNotice}
            </div>
          )}
          {authError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
            >
              {authError}
            </div>
          )}
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              disabled={verifying}
              onClick={() => void handleCheckVerified()}
              className="h-11 rounded-xl bg-[#003b4f] hover:bg-[#00749c] text-white px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] focus-visible:ring-offset-2 cursor-pointer disabled:opacity-60"
            >
              {verifying ? 'Checking…' : "I've verified — Open Dashboard"}
            </button>
            <button
              type="button"
              disabled={verifying}
              onClick={() => void handleResendVerification()}
              className="h-10 rounded-xl border border-[#ccd9e0] hover:border-[#00749c] px-4 text-xs font-semibold text-[#003b4f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] cursor-pointer disabled:opacity-60"
            >
              Resend Verification Email
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="text-xs font-medium text-[#57626c] hover:text-[#003b4f] pt-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ==========================================================================
   * GATE 3: Signed in, but not authorised OR permission check failed offline
   * ======================================================================== */
  if (!access?.allowed) {
    const isCheckError = Boolean(access?.checkError);
    return (
      <div
        role={isDedicatedRoute ? undefined : 'dialog'}
        aria-modal={isDedicatedRoute ? undefined : true}
        aria-labelledby="wpc-admin-restricted-heading"
        className={`${shellPositionClass} flex items-center justify-center bg-[#f7f9fa] p-4`}
      >
        <div className="w-full max-w-md rounded-3xl border border-[#dde6eb] bg-white p-8 shadow-xl space-y-5 text-center">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-[#fef6e4] border border-[#f6dc9c] text-[#8a5300] inline-flex items-center justify-center">
            {isCheckError ? (
              <AlertCircle className="h-6 w-6" aria-hidden="true" />
            ) : (
              <Lock className="h-6 w-6" aria-hidden="true" />
            )}
          </div>
          <div className="space-y-1.5">
            <h1
              id="wpc-admin-restricted-heading"
              className="text-xl font-semibold text-[#003b4f]"
            >
              {isCheckError ? 'Unable to Verify Permissions' : 'Access Restricted'}
            </h1>
            <p className="text-sm text-[#57626c]">
              {isCheckError ? (
                <>
                  Signed in as <strong className="text-[#003b4f]">{user.email}</strong>, but Cloud Firestore could not be reached right now to verify your team role. Check your connection and retry.
                </>
              ) : (
                <>
                  Signed in as <strong className="text-[#003b4f]">{user.email}</strong>. This account does not have admin or editor access.
                </>
              )}
            </p>
          </div>
          <div className="rounded-xl bg-[#f7f9fa] border border-[#e9eff2] p-3 text-left text-xs space-y-1">
            <p className="text-[#57626c]">Your Firebase UID (share with owner to request access):</p>
            <p className="font-mono font-semibold text-[#003b4f] break-all select-all">
              {user.uid}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {isCheckError && (
              <button
                type="button"
                disabled={retryingAccess}
                onClick={() => void handleRetryAccessCheck()}
                className="inline-flex items-center gap-1.5 h-10 rounded-xl bg-[#00749c] hover:bg-[#003b4f] text-white px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] cursor-pointer disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${retryingAccess ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{retryingAccess ? 'Checking…' : 'Retry Permission Check'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="h-10 rounded-xl bg-[#003b4f] hover:bg-[#00749c] text-white px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] focus-visible:ring-offset-2 cursor-pointer"
            >
              Sign Out &amp; Switch Account
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-xl border border-[#ccd9e0] px-4 text-sm font-semibold text-[#2e2e2e] hover:border-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] cursor-pointer"
            >
              Back to Site
            </button>
          </div>
        </div>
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
          <span className="h-9 w-9 rounded-xl bg-[#00749c] border border-white/20 font-mono text-xs font-bold inline-flex items-center justify-center shrink-0">
            WP
          </span>
          {!isCompactDesktop && (
            <div className="min-w-0">
              <p className="text-sm font-semibold leading-tight truncate">WPCarePoint</p>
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
          const groupItems = visibleNav.filter((item) => item.group === group);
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
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt=""
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-full border border-white/20 shrink-0"
            />
          ) : (
            <span className="h-8 w-8 rounded-full bg-[#00749c] text-xs font-semibold inline-flex items-center justify-center shrink-0">
              {(user.email || 'A').slice(0, 1).toUpperCase()}
            </span>
          )}
          {!isCompactDesktop && (
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">
                {user.displayName || user.email}
              </p>
              <p className="text-[11px] text-white/75 capitalize">
                {access.isPrimaryOwner ? 'Owner · Admin' : access.role}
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
            title="Sign out"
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

          {snapshot.partialRuleSyncWarning && !ruleSyncBannerDismissed && (
            <div
              role="status"
              className="mb-5 rounded-xl border border-[#f6dc9c] bg-[#fef6e4] px-4 py-3 text-xs text-[#8a5300] flex items-center justify-between gap-3"
            >
              <span>{snapshot.partialRuleSyncWarning}</span>
              <button
                type="button"
                onClick={() => setRuleSyncBannerDismissed(true)}
                aria-label="Dismiss sync notice"
                className="font-semibold underline underline-offset-2 shrink-0 cursor-pointer"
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
            activeTab === 'overview' &&
            access.role && (
              <AdminOverviewTab
                snapshot={snapshot}
                role={access.role}
                seeding={seeding}
                loadingData={loadingData}
                lastRefreshedAt={lastRefreshedAt}
                onSeedDefaults={() => void handleSeedDefaults()}
                onSelectTab={(tab) => {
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

          {activeTab === 'brand' && (
            <AdminBrandTab
              initial={snapshot.siteSettings}
              canEdit={isAdmin}
              onSave={async (input) => {
                const saved = await saveSiteSettings(user, input);
                setSnapshot((prev) => ({ ...prev, siteSettings: saved }));
                applySiteSettingsOverride(saved);
                showToast('Site & Brand settings saved.');
              }}
            />
          )}

          {activeTab === 'services' && (
            <AdminServicesTab
              items={snapshot.services}
              canDelete={isAdmin}
              onSave={async (id, input) => {
                const saved = await saveServiceTrack(user, id, input);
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
                await deleteServiceTrack(user, id, title);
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
              canDelete={isAdmin}
              onSave={async (id, input) => {
                const saved = await saveCarePlan(user, id, input);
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
                await deleteCarePlan(user, id, name);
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
              canDelete={isAdmin}
              onSave={async (id, input) => {
                const saved = await saveFaqItem(user, id, input);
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
              onDelete={async (id, question) => {
                await deleteFaqItem(user, id, question);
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
            <AdminPortfolioTab
              items={snapshot.portfolio}
              canDelete={isAdmin}
              onSave={async (id, input) => {
                const saved = await savePortfolioItem(user, id, input);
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
                await deletePortfolioItem(user, id, title);
                setSnapshot((prev) => {
                  const next = prev.portfolio.filter((p) => p.id !== id);
                  applyPortfolioOverride(next);
                  return { ...prev, portfolio: next };
                });
                showToast(`Deleted portfolio item "${title}".`);
              }}
            />
          )}

          {activeTab === 'seo' && (
            <AdminSeoTab
              user={user}
              seoPages={snapshot.seoPages}
              blogArticles={snapshot.blogPosts}
              canDelete={isAdmin}
              initialView={seoViewRequest.view}
              initialViewKey={seoViewRequest.key}
              onSave={async (input) => {
                const saved = await savePageSeo(user, input);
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
                await deletePageSeo(user, id, routePath);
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
              canDelete={isAdmin}
              onSave={async (existingId, input) => {
                const saved = await saveBlogArticle(user, existingId, input);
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
                    : `Saved draft "${saved.title}".`
                );
              }}
              onDelete={async (id, title) => {
                await deleteBlogArticle(user, id, title);
                setSnapshot((prev) => {
                  const next = prev.blogPosts.filter((b) => b.id !== id);
                  applyBlogPostsOverride(next);
                  return { ...prev, blogPosts: next };
                });
                showToast(`Removed guide record "${title}".`);
              }}
            />
          )}

          {activeTab === 'appointments' && isAdmin && (
            <AdminAppointmentsTab
              items={snapshot.appointments}
              blockedSlots={snapshot.blockedSlots}
              schedule={snapshot.bookingSchedule}
              onUpdateStatus={async (appt, nextStatus, adminNotes) => {
                const updated = await updateAppointmentDetails(
                  user,
                  appt,
                  nextStatus,
                  adminNotes
                );
                setSnapshot((prev) => ({
                  ...prev,
                  appointments: prev.appointments.map((a) =>
                    a.id === updated.id ? updated : a
                  ),
                }));
                showToast(`Updated appointment ${updated.bookingRef} to ${updated.status}.`);
              }}
              onReschedule={async (appt, newDate, newTime) => {
                const updated = await rescheduleAppointmentSlot(
                  user,
                  appt,
                  newDate,
                  newTime
                );
                setSnapshot((prev) => ({
                  ...prev,
                  appointments: prev.appointments.map((a) =>
                    a.id === updated.id ? updated : a
                  ),
                }));
                showToast(`Rescheduled ${updated.bookingRef} to ${newDate} · ${newTime} UK.`);
              }}
              onDelete={async (appt) => {
                await deleteAppointmentRecord(user, appt);
                setSnapshot((prev) => ({
                  ...prev,
                  appointments: prev.appointments.filter((a) => a.id !== appt.id),
                }));
                showToast(`Deleted booking ${appt.bookingRef}.`);
              }}
              onConvertToLead={async (appt) => {
                const lead = await saveClientLead(user, null, {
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
                const updatedAppt = await markAppointmentConvertedToLead(
                  user,
                  appt,
                  lead.id
                );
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
                const saved = await saveBookingSchedule(user, input);
                setSnapshot((prev) => ({ ...prev, bookingSchedule: saved }));
                showToast('Saved UK booking schedule.');
              }}
              onToggleSlotBlock={async (dateIso, timeHHMM, currentlyBlocked) => {
                const created = await toggleManualSlotBlock(
                  user,
                  dateIso,
                  timeHHMM,
                  currentlyBlocked
                );
                const slotKey = `${dateIso}_${timeHHMM.replace(':', '')}`;
                setSnapshot((prev) => ({
                  ...prev,
                  blockedSlots: created
                    ? [created, ...prev.blockedSlots.filter((s) => s.slotKey !== slotKey)]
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

          {activeTab === 'leads' && isAdmin && (
            <AdminLeadsTab
              items={snapshot.leads}
              onSave={async (existing, input) => {
                const saved = await saveClientLead(user, existing, input);
                setSnapshot((prev) => ({
                  ...prev,
                  leads: [saved, ...prev.leads.filter((l) => l.id !== saved.id)],
                }));
                showToast(`Saved lead "${saved.clientName}".`);
              }}
              onDelete={async (id, clientName) => {
                await deleteClientLead(user, id, clientName);
                setSnapshot((prev) => ({
                  ...prev,
                  leads: prev.leads.filter((l) => l.id !== id),
                }));
                showToast(`Deleted lead "${clientName}".`);
              }}
            />
          )}

          {activeTab === 'carebot' && (
            <AdminCareBotTab
              initial={snapshot.carebotConfig}
              canEdit={isAdmin}
              onSave={async (input) => {
                const saved = await saveCareBotConfig(user, input);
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

          {activeTab === 'team' && isAdmin && (
            <AdminTeamTab
              items={snapshot.adminUsers}
              currentUid={user.uid}
              onSave={async (uid, existing, input) => {
                const saved = await saveAdminUser(user, uid, existing, input);
                setSnapshot((prev) => ({
                  ...prev,
                  adminUsers: [
                    ...prev.adminUsers.filter((m) => m.id !== saved.id),
                    saved,
                  ],
                }));
                showToast(`Saved ${saved.role} access for ${saved.email}.`);
              }}
              onDelete={async (uid, email) => {
                await deleteAdminUser(user, uid, email);
                setSnapshot((prev) => ({
                  ...prev,
                  adminUsers: prev.adminUsers.filter((m) => m.id !== uid),
                }));
                showToast(`Revoked access for ${email}.`);
              }}
            />
          )}

          {activeTab === 'audit' && isAdmin && (
            <AdminAuditTab items={snapshot.auditLogs} />
          )}

          {activeTab === 'system' && access.role && (
            <AdminAccountSystemTab
              user={user}
              role={access.role}
              isPrimaryOwner={access.isPrimaryOwner}
              snapshot={snapshot}
              onRequestPasswordReset={(targetEmail) =>
                void handlePasswordReset(targetEmail)
              }
              resetRequesting={authAction === 'reset-request'}
            />
          )}
        </main>
      </div>
    </div>
  );
}
