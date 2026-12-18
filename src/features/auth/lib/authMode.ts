export type AuthMode = 'signup' | 'login' | 'forgot';

export function authModeFromSearchParams(params: URLSearchParams): AuthMode {
  return params.get('mode') === 'signup' ? 'signup' : 'login';
}
