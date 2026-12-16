const LEGACY_AUTH_QUERY_KEYS = ['mode', 'oobCode', 'apiKey', 'continueUrl', 'lang'];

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
 * Removes legacy query parameters from the browser address bar cleanly.
 */
export function scrubAuthActionParamsFromUrl(keepAdminContext = true): void {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location.search);
  let searchChanged = false;
  for (const key of LEGACY_AUTH_QUERY_KEYS) {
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
    errorMessage = 'Please confirm your password.';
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
