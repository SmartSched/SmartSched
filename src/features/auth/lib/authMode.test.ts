import { describe, expect, it } from 'vitest';
import { authModeFromSearchParams } from './authMode';

describe('authModeFromSearchParams', () => {
  it('starts in signup mode when mode=signup is in the query string', () => {
    expect(authModeFromSearchParams(new URLSearchParams('mode=signup'))).toBe('signup');
  });

  it('defaults to login mode for missing or unrecognized values', () => {
    expect(authModeFromSearchParams(new URLSearchParams())).toBe('login');
    expect(authModeFromSearchParams(new URLSearchParams('mode=login'))).toBe('login');
    expect(authModeFromSearchParams(new URLSearchParams('mode=other'))).toBe('login');
  });
});
