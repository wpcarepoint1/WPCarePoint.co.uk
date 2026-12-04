import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  Bot,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  Globe,
  HelpCircle,
  Inbox,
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

interface AdminDashboardProps {
  onClose: () => void;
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

export default function AdminDashboard({ onClose }: AdminDashboardProps) {
  const siteContent = useSiteContent();
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [access, setAccess] = useState<ResolvedAdminAccess | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [authHelpLink, setAuthHelpLink] = useState<{
    href: string;
    label: string;
  } | null>(null);
  const [authMode, setAuthMode] = useState<'signin' | 'register'>('signin');
  const [emailInput, setEmailInput] = useState(PRIMARY_ADMIN_EMAIL);
  const [passwordInput, setPasswordInput] = useState('');
  const [verifying, setVerifying] = useState(false);

  const firebaseProjectId = getFirebaseProjectMeta().projectId;
  const providersConsoleUrl = `https://console.firebase.google.com/project/${firebaseProjectId}/authentication/providers`;
  const domainsConsoleUrl = `https://console.firebase.google.com/project/${firebaseProjectId}/authentication/settings`;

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
      setUser(nextUser);
      setAuthError(null);
      if (nextUser) {
        const resolved = await resolveAdminAccess(nextUser);
        setAccess(resolved);
      } else {
        setAccess(null);
        setSnapshot(EMPTY_SNAPSHOT);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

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
    setSigningIn(true);
    setAuthError(null);
    setAuthNotice(null);
    setAuthHelpLink(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Sign-in popup was closed before completing.');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError(
          `Add "${window.location.hostname}" under Firebase Authorized domains once to enable Google Sign-In on this domain (or use Email & Password below).`
        );
        setAuthHelpLink({
          href: domainsConsoleUrl,
          label: 'Open Authorized Domains in Firebase Console →',
        });
      } else {
        setAuthError(
          err instanceof Error ? err.message : 'Google Sign-In failed. Please try again.'
        );
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleEmailAuth = async (e: FormEvent) => {
    e.preventDefault();
    const cleanEmail = emailInput.trim();
    if (!cleanEmail || !passwordInput) {
      setAuthError('Please enter both your email address and password.');
      return;
    }
    if (authMode === 'register' && passwordInput.length < 8) {
      setAuthError('Please choose a password of at least 8 characters.');
      return;
    }
    setSigningIn(true);
    setAuthError(null);
    setAuthNotice(null);
    setAuthHelpLink(null);
    try {
      if (authMode === 'register') {
        const cred = await createUserWithEmailAndPassword(
          auth,
          cleanEmail,
          passwordInput
        );
        try {
          await sendEmailVerification(cred.user);
          setAuthNotice(
            `Verification email sent to ${cleanEmail}. Check your inbox, click the link, then click "I've verified".`
          );
        } catch {
          // User can click resend on the verification gate
        }
      } else {
        await signInWithEmailAndPassword(auth, cleanEmail, passwordInput);
      }
      setPasswordInput('');
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      const msg = err instanceof Error ? err.message : '';
      if (
        code === 'auth/operation-not-allowed' ||
        code === 'auth/admin-restricted-operation' ||
        msg.includes('PASSWORD_LOGIN_DISABLED')
      ) {
        setAuthError(
          'Email/Password login is currently turned OFF in your Firebase project. Click below to enable Email/Password (then click Save), or use "Continue with Google" above.'
        );
        setAuthHelpLink({
          href: providersConsoleUrl,
          label: 'Enable Email/Password in Firebase Console →',
        });
      } else if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setAuthError(
          'No matching email/password found. If this is your first time using a password, click "First-time setup? Create your password" below.'
        );
      } else if (code === 'auth/email-already-in-use') {
        setAuthError(
          'An account already exists for this email. Switch to "Sign in" or click "Forgot / Set password?" to receive a reset link.'
        );
      } else if (code === 'auth/too-many-requests') {
        setAuthError('Too many attempts. Please wait a minute and try again.');
      } else {
        setAuthError(msg || 'Sign-in failed. Please try again.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handlePasswordReset = async () => {
    const cleanEmail = emailInput.trim();
    if (!cleanEmail) {
      setAuthError('Enter your email address first to receive a password reset link.');
      return;
    }
    setSigningIn(true);
    setAuthError(null);
    setAuthNotice(null);
    setAuthHelpLink(null);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setAuthNotice(
        `Reset request sent for ${cleanEmail}. Note: an email only arrives if Email/Password is enabled in Firebase AND an account exists for this email (check spam, or enable Email/Password first).`
      );
      setAuthHelpLink({
        href: providersConsoleUrl,
        label: 'Check Email/Password setting in Firebase Console →',
      });
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'Email/Password is turned OFF in your Firebase project. Enable it once below first.'
        );
        setAuthHelpLink({
          href: providersConsoleUrl,
          label: 'Enable Email/Password in Firebase Console →',
        });
      } else {
        setAuthError(
          err instanceof Error
            ? err.message
            : 'Could not send password reset email.'
        );
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleResendVerification = async () => {
    if (!user) return;
    setVerifying(true);
    setAuthError(null);
    try {
      await sendEmailVerification(user);
      setAuthNotice(`Verification email sent to ${user.email}. Check your inbox.`);
    } catch {
      setAuthError('Could not resend verification email right now. Try again shortly.');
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
    } finally {
      setVerifying(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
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

  /* ==========================================================================
   * GATE 1: Loading auth state
   * ======================================================================== */
  if (!authReady) {
    return (
      <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#f7f9fa]">
        <div className="flex items-center gap-3 text-sm font-medium text-[#003b4f]">
          <Loader2 className="h-5 w-5 animate-spin text-[#00749c]" aria-hidden="true" />
          <span>Loading WPCarePoint Admin...</span>
        </div>
      </div>
    );
  }

  /* ==========================================================================
   * GATE 2: Email/Password & Google Sign-In screen
   * ======================================================================== */
  if (!user) {
    return (
      <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#f7f9fa] p-4 overflow-y-auto">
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
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#dde6eb] text-[#57626c] hover:text-[#003b4f] cursor-pointer"
              aria-label="Return to website"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-1.5">
            <h1 className="text-2xl font-semibold tracking-tight text-[#003b4f]">
              {authMode === 'signin'
                ? 'Admin Sign In'
                : 'Create Admin Password'}
            </h1>
            <p className="text-sm text-[#57626c] leading-relaxed">
              Sign in with your email and password to manage wpcarepoint.co.uk.
            </p>
          </div>

          {authNotice && (
            <div className="rounded-xl border border-[#b3e4cc] bg-[#e7f7ef] p-3 text-xs text-[#0d653b] leading-relaxed space-y-1.5">
              <p>{authNotice}</p>
              {authHelpLink && !authError && (
                <a
                  href={authHelpLink.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block font-semibold underline underline-offset-4 text-[#003b4f] hover:text-[#00749c]"
                >
                  {authHelpLink.label}
                </a>
              )}
            </div>
          )}

          {authError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 leading-relaxed space-y-1.5">
              <p>{authError}</p>
              {authHelpLink && (
                <a
                  href={authHelpLink.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block font-semibold underline underline-offset-4 text-red-900 hover:text-[#003b4f]"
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
            className="w-full inline-flex items-center justify-center gap-2.5 min-h-[46px] rounded-xl bg-[#003b4f] hover:bg-[#00749c] disabled:opacity-60 text-white px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1H12v2.98h5.38c-.23 1.5-1.69 4.4-5.38 4.4-3.24 0-5.88-2.68-5.88-5.98s2.64-5.98 5.88-5.98c1.84 0 3.08.79 3.78 1.47l2.58-2.49C16.71 3.96 14.57 3 12 3 6.97 3 2.9 7.03 2.9 12s4.07 9 9.1 9c5.25 0 8.74-3.69 8.74-8.89 0-.6-.06-1.01-.14-1.01Z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          <div className="relative flex items-center py-0.5">
            <span className="flex-1 border-t border-[#e9eff2]" />
            <span className="px-3 text-[11px] font-medium uppercase tracking-wider text-[#7c8a96]">
              or email &amp; password
            </span>
            <span className="flex-1 border-t border-[#e9eff2]" />
          </div>

          <form onSubmit={(e) => void handleEmailAuth(e)} className="space-y-3.5">
            <div className="space-y-1">
              <label
                htmlFor="wpc-admin-email"
                className="block text-xs font-semibold text-[#2e2e2e]"
              >
                Email
              </label>
              <input
                id="wpc-admin-email"
                type="email"
                required
                autoComplete="username"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="wpcarepoint@gmail.com"
                className="w-full rounded-xl border border-[#ccd9e0] bg-white px-3.5 py-2.5 text-sm text-[#003b4f] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20"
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
                {authMode === 'signin' && (
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={() => void handlePasswordReset()}
                    className="text-[11px] font-semibold text-[#00749c] hover:text-[#003b4f] underline underline-offset-2 cursor-pointer"
                  >
                    Forgot / Set password?
                  </button>
                )}
              </div>
              <input
                id="wpc-admin-password"
                type="password"
                required
                minLength={authMode === 'register' ? 8 : 1}
                autoComplete={
                  authMode === 'register' ? 'new-password' : 'current-password'
                }
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder={
                  authMode === 'register'
                    ? 'Choose a strong password (8+ chars)'
                    : 'Enter your password'
                }
                className="w-full rounded-xl border border-[#ccd9e0] bg-white px-3.5 py-2.5 text-sm text-[#003b4f] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20"
              />
            </div>

            <button
              type="submit"
              disabled={signingIn}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] rounded-xl border border-[#003b4f] bg-white hover:bg-[#f2f7f9] disabled:opacity-60 text-[#003b4f] px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
            >
              {signingIn && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              <span>
                {signingIn
                  ? 'Please wait...'
                  : authMode === 'signin'
                  ? 'Sign In with Email & Password'
                  : 'Create Password & Continue'}
              </span>
            </button>
          </form>

          <div className="text-center">
            <button
              type="button"
              onClick={() => {
                setAuthMode((m) => (m === 'signin' ? 'register' : 'signin'));
                setAuthError(null);
                setAuthNotice(null);
                setAuthHelpLink(null);
              }}
              className="text-xs font-semibold text-[#00749c] hover:text-[#003b4f] underline underline-offset-4 cursor-pointer"
            >
              {authMode === 'signin'
                ? 'First-time setup? Create your password'
                : 'Already have a password? Sign in'}
            </button>
          </div>

          <p className="text-[11px] text-[#57626c] text-center">
            Restricted to verified owner ({PRIMARY_ADMIN_EMAIL}) and authorised team accounts.
          </p>
        </div>
      </div>
    );
  }

  /* ==========================================================================
   * GATE 2B: Owner signed in with Email/Password but email not verified yet
   * ======================================================================== */
  if (
    (user.email || '').toLowerCase() === PRIMARY_ADMIN_EMAIL &&
    !user.emailVerified
  ) {
    return (
      <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#f7f9fa] p-4">
        <div className="w-full max-w-md rounded-3xl border border-[#dde6eb] bg-white p-8 shadow-xl space-y-5 text-center">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-[#e6f5fa] border border-[#b4dfee] text-[#00749c] inline-flex items-center justify-center">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-semibold text-[#003b4f]">
              Verify your email once
            </h1>
            <p className="text-sm text-[#57626c]">
              Click the verification link sent to{' '}
              <strong className="text-[#003b4f]">{user.email}</strong> to unlock full Admin access.
            </p>
          </div>
          {authNotice && (
            <div className="rounded-xl border border-[#b3e4cc] bg-[#e7f7ef] p-3 text-xs text-[#0d653b]">
              {authNotice}
            </div>
          )}
          {authError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {authError}
            </div>
          )}
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              disabled={verifying}
              onClick={() => void handleCheckVerified()}
              className="h-11 rounded-xl bg-[#003b4f] hover:bg-[#00749c] text-white px-4 text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {verifying ? 'Checking...' : "I've verified — Open Dashboard"}
            </button>
            <button
              type="button"
              disabled={verifying}
              onClick={() => void handleResendVerification()}
              className="h-10 rounded-xl border border-[#ccd9e0] hover:border-[#00749c] px-4 text-xs font-semibold text-[#003b4f] cursor-pointer disabled:opacity-60"
            >
              Resend Verification Email
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="text-xs font-medium text-[#57626c] hover:text-[#003b4f] pt-1 cursor-pointer"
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
      <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#f7f9fa] p-4">
        <div className="w-full max-w-md rounded-3xl border border-[#dde6eb] bg-white p-8 shadow-xl space-y-5 text-center">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-[#fef6e4] border border-[#f6dc9c] text-[#8a5300] inline-flex items-center justify-center">
            <Lock className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-semibold text-[#003b4f]">
              Access Restricted
            </h1>
            <p className="text-sm text-[#57626c]">
              Signed in as <strong className="text-[#003b4f]">{user.email}</strong>. This Google account does not have admin or editor access.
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
              className="h-10 rounded-xl bg-[#003b4f] hover:bg-[#00749c] text-white px-4 text-sm font-semibold cursor-pointer"
            >
              Sign Out &amp; Switch Account
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-xl border border-[#ccd9e0] px-4 text-sm font-semibold text-[#2e2e2e] cursor-pointer"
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
