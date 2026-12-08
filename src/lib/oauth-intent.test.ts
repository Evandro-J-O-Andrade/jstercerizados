import { afterEach, describe, expect, it } from 'vitest';
import {
  clearOAuthIntent,
  getOAuthIntent,
  setOAuthIntent,
} from './oauth-intent';

describe('oauth intent', () => {
  afterEach(() => {
    window.sessionStorage.clear();
  });

  it('stores and reads only the candidate signup intent', () => {
    setOAuthIntent('candidate-signup');

    expect(getOAuthIntent()).toBe('candidate-signup');
  });

  it('clears a one-shot intent', () => {
    setOAuthIntent('candidate-signin');

    clearOAuthIntent();

    expect(getOAuthIntent()).toBeNull();
  });

  it('ignores invalid persisted values', () => {
    window.sessionStorage.setItem('jse.oauth.intent', 'admin');

    expect(getOAuthIntent()).toBeNull();
  });
});
