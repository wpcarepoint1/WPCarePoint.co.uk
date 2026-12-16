export type ParsedResetAction =
  | { kind: 'none' }
  | { kind: 'resetPassword'; oobCode: string }
  | { kind: 'verifyEmail'; oobCode: string }
  | {
      kind: 'invalid';
      reason: 'missing-code' | 'malformed-code' | 'unsupported-mode';
    };

const KNOWN_FIREBASE_ACTION_MODES = new Set([
  'resetPassword',
  'verifyEmail',
  'recoverEmail',
  'revertSecondFactorAddition',
  'verifyAndChangeEmail',
  'signIn',
]);

const AUTH_QUERY_KEYS = ['mode', 'oobCode', 'apiKey', 'continueUrl', 'lang'];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OOB_CODE_PATTERN = /^[A-Za-z0-9\-_+=.]{10,512}$/;

function extractParamsFromHash(hash: string): URLSearchParams | null {
  const qIndex = hash.indexOf('?');
  if (qIndex === -1) return null;
  return new URLSearchParams(hash.slice(qIndex + 1));
}

/**
 * Safely parses Firebase Authentication action parameters (`mode`, `oobCode`)
 * from either `window.location.search` or a `#admin?...` hash query string.
 * Never logs or echoes the raw `oobCode`.
 */
export function parseAdminResetAction(
  search: string,
  hash = ''
): ParsedResetAction {
  const searchParams = new URLSearchParams(search);
  const hashParams = extractParamsFromHash(hash);

  const hasMode =
    searchParams.has('mode') || Boolean(hashParams?.has('mode'));
  const hasOobCode =
    searchParams.has('oobCode') || Boolean(hashParams?.has('oobCode'));

  if (!hasMode && !hasOobCode) {
    return { kind: 'none' };
  }

  const rawMode = (
    searchParams.get('mode') ??
    hashParams?.get('mode') ??
    ''
  ).trim();
  const rawCode = (
    searchParams.get('oobCode') ??
    hashParams?.get('oobCode') ??
    ''
  ).trim();

  // Ignore unrelated query strings that happen to use `mode=` without `oobCode`
  // unless it matches a known Firebase auth action mode.
  if (!hasOobCode && !KNOWN_FIREBASE_ACTION_MODES.has(rawMode)) {
    return { kind: 'none' };
  }

  if (rawMode !== 'resetPassword' && rawMode !== 'verifyEmail') {
    return { kind: 'invalid', reason: 'unsupported-mode' };
  }

  if (!rawCode) {
    return { kind: 'invalid', reason: 'missing-code' };
  }

  if (!OOB_CODE_PATTERN.test(rawCode)) {
    return { kind: 'invalid', reason: 'malformed-code' };
  }

  if (rawMode === 'verifyEmail') {
    return { kind: 'verifyEmail', oobCode: rawCode };
  }

  return { kind: 'resetPassword', oobCode: rawCode };
}

/**
 * Checks whether the current URL pathname targets the dedicated Admin route (`/69admin` or `/69admin/`).
 */
export function isAdminPath(pathname: string): boolean {
  const cleaned = pathname.trim().toLowerCase().replace(/\/+$/, '') || '/';
  return cleaned === '/69admin';
}

/**
 * Checks whether the current URL hash targets the Admin dashboard (`#admin` or `#admin?...`).
 */
export function isAdminHash(hash: string): boolean {
  return hash === '#admin' || hash.startsWith('#admin?');
}

/**
 * Removes sensitive Firebase action query parameters (`oobCode`, `apiKey`, `mode`, etc.)
 * from the browser address bar without triggering a page reload or navigation loop.
 */
export function scrubAuthActionParamsFromUrl(keepAdminContext = true): void {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location.search);
  let searchChanged = false;
  for (const key of AUTH_QUERY_KEYS) {
    if (params.has(key)) {
      params.delete(key);
      searchChanged = true;
    }
  }

  const nextSearch = params.toString();
  const searchSuffix = nextSearch ? `?${nextSearch}` : '';
  const currentHash = window.location.hash;
  const onAdminRoute = isAdminPath(window.location.pathname);

  let nextHash = currentHash;
  if (onAdminRoute) {
    nextHash = isAdminHash(currentHash) ? '' : currentHash;
  } else if (keepAdminContext) {
    nextHash = '#admin';
  } else if (isAdminHash(currentHash)) {
    nextHash = '';
  }

  if (searchChanged || currentHash !== nextHash) {
    window.history.replaceState(
      {},
      '',
      `${window.location.pathname}${searchSuffix}${nextHash}`
    );
  }
}

export function isValidAdminEmail(value: string): boolean {
  const clean = value.trim();
  return clean.length >= 5 && clean.length <= 160 && EMAIL_PATTERN.test(clean);
}

export interface PasswordValidationResult {
  minLength: boolean;
  maxLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumber: boolean;
  isStrong: boolean;
  matches: boolean;
  canSubmit: boolean;
  errorMessage: string | null;
}

export function validateNewPassword(
  password: string,
  confirmPassword: string
): PasswordValidationResult {
  const minLength = password.length >= 8;
  const maxLength = password.length <= 128;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const isStrong =
    minLength && maxLength && hasUppercase && hasLowercase && hasNumber;
  const matches = confirmPassword.length > 0 && password === confirmPassword;
  const canSubmit = isStrong && matches;

  let errorMessage: string | null = null;
  if (!minLength) {
    errorMessage = 'Password must be at least 8 characters long.';
  } else if (!maxLength) {
    errorMessage = 'Password must be 128 characters or fewer.';
  } else if (!hasUppercase || !hasLowercase || !hasNumber) {
    errorMessage =
      'Password must include an uppercase letter, a lowercase letter, and a number.';
  } else if (confirmPassword.length === 0) {
    errorMessage = 'Please confirm your new password.';
  } else if (!matches) {
    errorMessage = 'Both password fields must match.';
  }

  return {
    minLength,
    maxLength,
    hasUppercase,
    hasLowercase,
    hasNumber,
    isStrong,
    matches,
    canSubmit,
    errorMessage,
  };
}

export type AuthErrorContext =
  | 'google'
  | 'email'
  | 'reset-request'
  | 'reset-verify'
  | 'reset-confirm'
  | 'verify-email'
  | 'verify-apply'
  | 'sign-out';

export interface SafeAuthError {
  message: string;
  helpType?: 'providers' | 'domains';
}

/**
 * Maps Firebase Auth error codes to safe, user-facing messages.
 * Never exposes raw Firebase stack/error messages, tokens, or `oobCode` values.
 */
export function mapFirebaseAuthError(
  error: unknown,
  context: AuthErrorContext,
  hostname?: string
): SafeAuthError {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';
  const rawMessage = error instanceof Error ? error.message : '';

  if (
    code === 'auth/operation-not-allowed' ||
    code === 'auth/admin-restricted-operation' ||
    rawMessage.includes('PASSWORD_LOGIN_DISABLED')
  ) {
    return {
      message:
        'Email/Password sign-in is turned off in Firebase Authentication for this project. Use "Continue with Google" above to sign in immediately, or enable Email/Password in Firebase Console → Authentication → Sign-in method.',
      helpType: 'providers',
    };
  }

  if (code === 'auth/unauthorized-domain') {
    const safeHost = hostname || 'this domain';
    return {
      message: `Add "${safeHost}" under Firebase Authentication Authorized domains to enable Google Sign-In on this domain.`,
      helpType: 'domains',
    };
  }

  if (
    code === 'auth/popup-closed-by-user' ||
    code === 'auth/cancelled-popup-request'
  ) {
    return {
      message: 'Sign-in popup was closed before completing. Please try again.',
    };
  }

  if (code === 'auth/popup-blocked') {
    return {
      message:
        'Your browser blocked the sign-in popup. Allow popups for this site and try again.',
    };
  }

  if (code === 'auth/expired-action-code') {
    if (context === 'verify-apply') {
      return {
        message:
          'This email verification link has expired. Sign in to request a fresh verification email.',
      };
    }
    return {
      message:
        'This password reset link has expired. Request a new password reset link from the Admin Sign In screen.',
    };
  }

  if (code === 'auth/invalid-action-code') {
    if (context === 'verify-apply') {
      return {
        message:
          'This email verification link is invalid or has already been used. Sign in to check verification status.',
      };
    }
    return {
      message:
        'This password reset link is invalid or has already been used. Request a new password reset link to continue.',
    };
  }

  if (code === 'auth/weak-password') {
    return {
      message:
        'This password does not meet security requirements. Choose a stronger password with at least 8 characters, uppercase, lowercase, and a number.',
    };
  }

  if (code === 'auth/invalid-email') {
    return {
      message: 'Please enter a valid email address.',
    };
  }

  if (code === 'auth/user-disabled') {
    return {
      message:
        'This administrator account has been disabled. Contact the site owner for assistance.',
    };
  }

  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found' ||
    code === 'auth/missing-password'
  ) {
    if (context === 'reset-verify' || context === 'reset-confirm') {
      return {
        message:
          'This password reset link is no longer valid. Request a new password reset link to continue.',
      };
    }
    return {
      message:
        'Invalid email or password. Public registration is disabled—only authorised accounts created by the owner can sign in.',
    };
  }

  if (code === 'auth/too-many-requests') {
    return {
      message:
        'Too many authentication attempts. Please wait a few minutes before trying again.',
    };
  }

  if (code === 'auth/network-request-failed') {
    return {
      message:
        'Network error while contacting the authentication service. Check your connection and try again.',
    };
  }

  switch (context) {
    case 'google':
      return { message: 'Google Sign-In could not be completed. Please try again.' };
    case 'email':
      return { message: 'Sign-in could not be completed. Please check your credentials and try again.' };
    case 'reset-request':
      return { message: 'Could not send a password reset email right now. Please try again shortly.' };
    case 'reset-verify':
      return { message: 'Could not verify this password reset link. Please request a new link.' };
    case 'reset-confirm':
      return { message: 'Could not update your password. The link may have expired—please request a new link.' };
    case 'verify-email':
      return { message: 'Could not resend the verification email right now. Try again shortly.' };
    case 'verify-apply':
      return { message: 'Could not verify your email with this link. Request a fresh verification email.' };
    case 'sign-out':
      return { message: 'Could not complete sign-out cleanly. Please reload the page.' };
  }
}

export function getInvalidResetLinkMessage(
  reason: 'missing-code' | 'malformed-code' | 'unsupported-mode'
): string {
  switch (reason) {
    case 'missing-code':
      return 'This authentication link is incomplete (missing action code). Request a fresh link from Admin Sign In.';
    case 'malformed-code':
      return 'This authentication link appears malformed. Request a fresh link from Admin Sign In.';
    case 'unsupported-mode':
      return 'This authentication link is not supported here. Return to Admin Sign In to continue.';
  }
}
