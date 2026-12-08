export type OAuthIntent = 'candidate-signin' | 'candidate-signup';

const STORAGE_KEY = 'jse.oauth.intent';

function canUseSessionStorage(): boolean {
  return typeof window !== 'undefined' && !!window.sessionStorage;
}

export function setOAuthIntent(intent: OAuthIntent): void {
  if (!canUseSessionStorage()) return;
  window.sessionStorage.setItem(STORAGE_KEY, intent);
}

export function getOAuthIntent(): OAuthIntent | null {
  if (!canUseSessionStorage()) return null;
  const value = window.sessionStorage.getItem(STORAGE_KEY);
  return value === 'candidate-signin' || value === 'candidate-signup'
    ? value
    : null;
}

export function clearOAuthIntent(): void {
  if (!canUseSessionStorage()) return;
  window.sessionStorage.removeItem(STORAGE_KEY);
}
