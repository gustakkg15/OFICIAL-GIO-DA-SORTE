/**
 * Privacy-respecting local preference storing ONLY the last authentication
 * method type used on this device ('google' | 'email').
 * Never stores email addresses, names, tokens, UIDs, or any PII.
 */

export type AuthMethodType = 'google' | 'email';

export const LAST_AUTH_METHOD_STORAGE_KEY = 'gio_last_auth_method';

export function getLastAuthMethod(): AuthMethodType | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LAST_AUTH_METHOD_STORAGE_KEY);
    if (raw === 'google' || raw === 'email') {
      return raw;
    }
  } catch {
    // Ignore storage restrictions (private mode / blocked storage)
  }
  return null;
}

export function saveLastAuthMethod(method: AuthMethodType): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LAST_AUTH_METHOD_STORAGE_KEY, method);
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function clearLastAuthMethod(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LAST_AUTH_METHOD_STORAGE_KEY);
  } catch {
    // Ignore storage restrictions
  }
}
