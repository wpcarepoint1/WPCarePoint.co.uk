import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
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
  AlertCircle,
  ArrowLeft,
  Bot,
  Briefcase,
  CheckCircle2,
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
  RefreshCw,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  getInvalidResetLinkMessage,
  isValidAdminEmail,
  mapFirebaseAuthError,
  scrubAuthActionParamsFromUrl,
  validateNewPassword,
  type ParsedResetAction,
  type SafeAuthError,
} from '../../lib/adminAuthUtils';
import { useSiteContent } from '../../context/SiteContentContext';
import {
  auth,
  getFirebaseProjectMeta,
  googleProvider,
  PRIMARY_ADMIN_EMAIL,
  testFirestoreConnection,
} from '../../lib/firebase';
import {
  deleteAdminUser,
  deleteCarePlan,
  deleteClientLead,
  deleteFaqItem,
  deletePortfolioItem,
  deleteServiceTrack,
  loadAdminWorkspace,
  resolveAdminAccess,
  saveAdminUser,
  saveCareBotConfig,
  saveCarePlan,
  saveClientLead,
  saveFaqItem,
  savePortfolioItem,
  saveServiceTrack,
  saveSiteSettings,
  seedDefaultSiteData,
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
import { AdminLeadsTab } from './AdminLeadsTab';
import {
  AdminAuditTab,
  AdminCareBotTab,
  AdminTeamTab,
} from './AdminSystemTabs';

type TabId =
  | 'overview'
  | 'brand'
  | 'services'
  | 'carePlans'
  | 'faqs'
  | 'portfolio'
  | 'leads'
  | 'carebot'
  | 'team'
  | 'audit';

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
  leads: [],
  carebotConfig: null,
  adminUsers: [],
  auditLogs: [],
};

export default function AdminDashboard({
  onClose,
  initialResetAction,
  onResetActionHandled,
}: AdminDashboardProps) {
  const siteContent = useSiteContent();
  const [authReady, setAuthReady] = useState(false);
  const [checkingAccess, setCheckingAccess] = useState(false);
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

  const authSeqRef = useRef(0);
  const resetVerifySeqRef = useRef(0);
  const lastHandledResetKeyRef = useRef<string | null>(null);
  const emailInputRef = useRef<HTMLInputElement | null>(null);

  const signingIn = authAction !== 'idle';

  const firebaseProjectId = getFirebaseProjectMeta().projectId;
  const providersConsoleUrl = `https://console.firebase.google.com/project/${firebaseProjectId}/authentication/providers`;
  const domainsConsoleUrl = `https://console.firebase.google.com/project/${firebaseProjectId}/authentication/settings`;

  const applySafeAuthError = useCallback(
    (mapped: SafeAuthError) => {
      setAuthError(mapped.message);
      if (mapped.helpType === 'providers') {
        setAuthHelpLink({
          href: providersConsoleUrl,
          label: 'Open Sign-in method in Firebase Console →',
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
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [snapshot, setSnapshot] = useState<AdminWorkspaceSnapshot>(EMPTY_SNAPSHOT);
  const [loadingData, setLoadingData] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3400);
  }, []);

  useEffect(() => {
    void testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      const seq = ++authSeqRef.current;
      setAuthError(null);
      if (nextUser) {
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
        setCheckingAccess(false);
        setAuthReady(true);
      }
    });
    return () => {
      authSeqRef.current += 1;
      unsub();
    };
  }, []);

  // Process incoming Firebase password reset link (`mode=resetPassword&oobCode=...`)
  useEffect(() => {
    if (!initialResetAction || initialResetAction.kind === 'none') {
      return;
    }

    // Compare exact code/reason in ephemeral ref (never logged or rendered)
    // to prevent 4-char prefix collisions between distinct Firebase reset links.
    const actionKey =
      initialResetAction.kind === 'resetPassword'
        ? `reset:${initialResetAction.oobCode}`
        : `invalid:${initialResetAction.reason}`;

    if (lastHandledResetKeyRef.current === actionKey) {
      return;
    }
    lastHandledResetKeyRef.current = actionKey;

    // Immediately scrub sensitive query params (`oobCode`, `apiKey`, `mode`) from URL bar
    scrubAuthActionParamsFromUrl(true);

    if (initialResetAction.kind === 'invalid') {
      setActiveOobCode(null);
      setResetEmail(null);
      setResetHelpLink(null);
      setResetError(getInvalidResetLinkMessage(initialResetAction.reason));
      setResetStage('error');
      return;
    }

    const codeToVerify = initialResetAction.oobCode;
    const seq = ++resetVerifySeqRef.current;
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
    if (!access?.allowed || !access.role) return;
    setLoadingData(true);
    setDataError(null);
    try {
      const data = await loadAdminWorkspace(access.role);
      setSnapshot(data);
      if (data.siteSettings) siteContent.applySiteSettingsOverride(data.siteSettings);
      if (data.services.length > 0) siteContent.applyServicesOverride(data.services);
      if (data.carePlans.length > 0) siteContent.applyCarePlansOverride(data.carePlans);
      if (data.faqs.length > 0) siteContent.applyFaqsOverride(data.faqs);
      if (data.portfolio.length > 0) siteContent.applyPortfolioOverride(data.portfolio);
      if (data.carebotConfig) siteContent.applyCareBotOverride(data.carebotConfig);
    } catch {
      setDataError(
        'Could not load workspace data from Firestore. Check your connection or Firestore rules.'
      );
    } finally {
      setLoadingData(false);
    }
  }, [access, siteContent]);

  useEffect(() => {
    if (access?.allowed && access.role) {
      void refreshWorkspace();
    }
  }, [access?.allowed, access?.role]); // eslint-disable-line react-hooks/exhaustive-deps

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

  const handlePasswordReset = async () => {
    const cleanEmail = emailInput.trim();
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
      const continueUrl = `${window.location.origin}/#admin`;
      try {
        await sendPasswordResetEmail(auth, cleanEmail, { url: continueUrl });
      } catch (innerErr) {
        const innerCode =
          typeof innerErr === 'object' && innerErr !== null && 'code' in innerErr
            ? String((innerErr as { code?: unknown }).code ?? '')
            : '';
        // If current preview/custom domain is not yet in Firebase Authorized Domains,
        // retry using Firebase's default action URL so the request still completes safely.
        if (
          innerCode === 'auth/unauthorized-continue-uri' ||
          innerCode === 'auth/invalid-continue-uri'
        ) {
          await sendPasswordResetEmail(auth, cleanEmail);
        } else {
          throw innerErr;
        }
      }
      setAuthNotice(
        `If an authorised account exists for ${cleanEmail} and Email/Password sign-in is enabled in Firebase, a password reset link has been dispatched. Check your inbox and spam folder.`
      );
      setAuthHelpLink({
        href: providersConsoleUrl,
        label: 'Check Email/Password setting in Firebase Console →',
      });
    } catch (err) {
      applySafeAuthError(mapFirebaseAuthError(err, 'reset-request'));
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
      // Immediately clear sensitive values from memory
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

  const navItems: Array<{
    id: TabId;
    label: string;
    icon: typeof LayoutDashboard;
    adminOnly?: boolean;
  }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'brand', label: 'Site & Brand', icon: Settings },
    { id: 'services', label: 'Services', icon: Layers },
    { id: 'carePlans', label: 'Care Plans', icon: ShieldCheck },
    { id: 'faqs', label: 'FAQs', icon: HelpCircle },
    { id: 'portfolio', label: 'Portfolio', icon: Briefcase },
    { id: 'leads', label: 'Leads CRM', icon: Inbox, adminOnly: true },
    { id: 'carebot', label: 'CareBot AI', icon: Bot },
    { id: 'team', label: 'Team & Access', icon: Users, adminOnly: true },
    { id: 'audit', label: 'Audit Log', icon: ClipboardList, adminOnly: true },
  ];

  const isAdmin = access?.role === 'admin';
  const visibleNav = navItems.filter((item) => !item.adminOnly || isAdmin);
  const currentNav = visibleNav.find((n) => n.id === activeTab) || visibleNav[0];

  const passwordValidation = validateNewPassword(
    newPasswordInput,
    confirmPasswordInput
  );

  /* ==========================================================================
   * GATE 0: Secure Firebase Password Reset Completion (`mode=resetPassword`)
   * ======================================================================== */
  if (resetStage !== 'idle') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="wpc-admin-reset-heading"
        className="fixed inset-0 z-[80] flex items-center justify-center bg-[#f7f9fa] p-4 overflow-y-auto"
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
   * GATE 1: Loading auth state & RBAC verification
   * ======================================================================== */
  if (!authReady || checkingAccess) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed inset-0 z-[80] flex items-center justify-center bg-[#f7f9fa]"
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
        role="dialog"
        aria-modal="true"
        aria-labelledby="wpc-admin-signin-heading"
        className="fixed inset-0 z-[80] flex items-center justify-center bg-[#f7f9fa] p-4 overflow-y-auto"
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
                <p className="text-[11px] text-[#57626c]">Admin Dashboard</p>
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
              Owner-only access to manage wpcarepoint.co.uk.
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

          <button
            type="button"
            disabled={signingIn}
            onClick={() => void handleGoogleSignIn()}
            className="w-full inline-flex items-center justify-center gap-2.5 min-h-[46px] rounded-xl bg-[#003b4f] hover:bg-[#00749c] disabled:opacity-60 text-white px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] focus-visible:ring-offset-2 cursor-pointer"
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

          <div className="relative flex items-center py-0.5">
            <span className="flex-1 border-t border-[#e9eff2]" />
            <span className="px-3 text-[11px] font-medium uppercase tracking-wider text-[#57626c]">
              or email &amp; password
            </span>
            <span className="flex-1 border-t border-[#e9eff2]" />
          </div>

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

          <p className="text-[11px] text-[#57626c] text-center leading-relaxed">
            Restricted to verified owner ({PRIMARY_ADMIN_EMAIL}) and owner-approved accounts. Public registration is disabled.
          </p>
        </div>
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
        role="dialog"
        aria-modal="true"
        aria-labelledby="wpc-admin-verify-heading"
        className="fixed inset-0 z-[80] flex items-center justify-center bg-[#f7f9fa] p-4"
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
   * GATE 3: Signed in, but not authorised
   * ======================================================================== */
  if (!access?.allowed) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="wpc-admin-restricted-heading"
        className="fixed inset-0 z-[80] flex items-center justify-center bg-[#f7f9fa] p-4"
      >
        <div className="w-full max-w-md rounded-3xl border border-[#dde6eb] bg-white p-8 shadow-xl space-y-5 text-center">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-[#fef6e4] border border-[#f6dc9c] text-[#8a5300] inline-flex items-center justify-center">
            <Lock className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h1
              id="wpc-admin-restricted-heading"
              className="text-xl font-semibold text-[#003b4f]"
            >
              Access Restricted
            </h1>
            <p className="text-sm text-[#57626c]">
              Signed in as <strong className="text-[#003b4f]">{user.email}</strong>. This account does not have admin or editor access.
            </p>
          </div>
          <div className="rounded-xl bg-[#f7f9fa] border border-[#e9eff2] p-3 text-left text-xs space-y-1">
            <p className="text-[#57626c]">Your Firebase UID (share with owner to request access):</p>
            <p className="font-mono font-semibold text-[#003b4f] break-all select-all">
              {user.uid}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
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
  return (
    <div className="fixed inset-0 z-[80] flex bg-[#f7f9fa] text-[#2e2e2e] overflow-hidden">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-[82] bg-[#002330]/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-[85] w-64 shrink-0 bg-[#003b4f] text-white flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
          <div className="inline-flex items-center gap-2.5">
            <span className="h-8 w-8 rounded-lg bg-[#00749c] border border-white/20 font-mono text-xs font-bold inline-flex items-center justify-center">
              WP
            </span>
            <div>
              <p className="text-sm font-semibold leading-tight">WPCarePoint</p>
              <p className="text-[11px] text-[#00b2d4] font-mono uppercase tracking-wider">
                Admin CMS
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden h-8 w-8 inline-flex items-center justify-center rounded-lg hover:bg-white/10 cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Admin sections">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#00749c] text-white shadow-sm'
                    : 'text-white/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="flex items-center gap-2.5 min-w-0">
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
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">
                {user.displayName || user.email}
              </p>
              <p className="text-[11px] text-white/70 capitalize">
                {access.isPrimaryOwner ? 'Owner · Admin' : access.role}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center gap-1.5 h-9 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Live Site</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex items-center justify-center gap-1.5 h-9 rounded-lg border border-white/20 hover:bg-white/10 text-xs font-semibold text-white cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 shrink-0 border-b border-[#dde6eb] bg-white px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[#dde6eb] text-[#003b4f] cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg font-semibold text-[#003b4f] truncate">
                {currentNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {toast && (
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[#e7f7ef] border border-[#b3e4cc] px-3 py-1.5 text-xs font-semibold text-[#0d653b]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {toast}
              </span>
            )}
            <button
              type="button"
              disabled={loadingData}
              onClick={() => void refreshWorkspace()}
              className="inline-flex items-center gap-1.5 h-9 rounded-lg border border-[#dde6eb] bg-white hover:border-[#00749c] px-3 text-xs font-semibold text-[#003b4f] cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {toast && (
            <div className="sm:hidden mb-4 flex items-center gap-2 rounded-xl bg-[#e7f7ef] border border-[#b3e4cc] px-3.5 py-2.5 text-xs font-semibold text-[#0d653b]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{toast}</span>
            </div>
          )}

          {dataError && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {dataError}
            </div>
          )}

          {activeTab === 'overview' && access.role && (
            <AdminOverviewTab
              snapshot={snapshot}
              role={access.role}
              seeding={seeding}
              onSeedDefaults={() => void handleSeedDefaults()}
              onSelectTab={(tab) => setActiveTab(tab as TabId)}
            />
          )}

          {activeTab === 'brand' && (
            <AdminBrandTab
              initial={snapshot.siteSettings}
              canEdit={isAdmin}
              onSave={async (input) => {
                const saved = await saveSiteSettings(user, input);
                setSnapshot((prev) => ({ ...prev, siteSettings: saved }));
                siteContent.applySiteSettingsOverride(saved);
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
                  siteContent.applyServicesOverride(next);
                  return { ...prev, services: next };
                });
                showToast(`Saved service "${saved.title}".`);
              }}
              onDelete={async (id, title) => {
                await deleteServiceTrack(user, id, title);
                setSnapshot((prev) => {
                  const next = prev.services.filter((s) => s.id !== id);
                  siteContent.applyServicesOverride(next);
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
                  siteContent.applyCarePlansOverride(next);
                  return { ...prev, carePlans: next };
                });
                showToast(`Saved care plan "${saved.name}".`);
              }}
              onDelete={async (id, name) => {
                await deleteCarePlan(user, id, name);
                setSnapshot((prev) => {
                  const next = prev.carePlans.filter((p) => p.id !== id);
                  siteContent.applyCarePlansOverride(next);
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
                  siteContent.applyFaqsOverride(next);
                  return { ...prev, faqs: next };
                });
                showToast('FAQ entry saved.');
              }}
              onDelete={async (id, question) => {
                await deleteFaqItem(user, id, question);
                setSnapshot((prev) => {
                  const next = prev.faqs.filter((f) => f.id !== id);
                  siteContent.applyFaqsOverride(next);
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
                  siteContent.applyPortfolioOverride(next);
                  return { ...prev, portfolio: next };
                });
                showToast(`Saved portfolio item "${saved.title}".`);
              }}
              onDelete={async (id, title) => {
                await deletePortfolioItem(user, id, title);
                setSnapshot((prev) => {
                  const next = prev.portfolio.filter((p) => p.id !== id);
                  siteContent.applyPortfolioOverride(next);
                  return { ...prev, portfolio: next };
                });
                showToast(`Deleted portfolio item "${title}".`);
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
                siteContent.applyCareBotOverride(saved);
                showToast('CareBot AI UK settings saved.');
              }}
              onOpenLegacyCareBotAdmin={() => {
                window.location.hash = '#carebot-admin';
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
        </main>
      </div>
    </div>
  );
}
