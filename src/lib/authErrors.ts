// src/lib/authErrors.ts — formuliercontrole en leesbare foutmeldingen voor login/registratie
// Puur (geen React/Supabase), zodat het zonder mocks te testen is. Geeft i18n-sleutels
// terug; het scherm vertaalt ze. Supabase geeft machineleesbare codes terug
// (error.code), die we hier op één plek naar een begrijpelijke melding vertalen.

export type AuthMessageKey =
  | 'fill_fields'
  | 'fill_fields_signup'
  | 'auth_err_username_format'
  | 'auth_err_invalid_email'
  | 'auth_err_weak_password'
  | 'auth_err_invalid_credentials'
  | 'auth_err_not_confirmed'
  | 'auth_err_rate_limit_email'
  | 'auth_err_rate_limit'
  | 'auth_err_user_exists'
  | 'auth_err_signup_disabled'
  | 'auth_err_network'
  | 'auth_err_unknown';

export type AuthErrorCode =
  | 'invalid_credentials'
  | 'email_not_confirmed'
  | 'over_email_send_rate_limit'
  | 'over_request_rate_limit'
  | 'email_address_invalid'
  | 'weak_password'
  | 'user_already_exists'
  | 'signup_disabled'
  | 'network'
  | string;

export const MIN_PASSWORD_LENGTH = 6; // zelfde minimum als Supabase Auth hanteert
const USERNAME_RE = /^[a-z0-9_.]{3,30}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

// Controle vóór het versturen, zodat de gebruiker meteen ziet wat er mis is.
export function validateSignUp(input: { username: string; email: string; password: string }): AuthMessageKey | null {
  const username = normalizeUsername(input.username);
  const email = input.email.trim();
  if (!username || !email || !input.password) return 'fill_fields_signup';
  if (!USERNAME_RE.test(username)) return 'auth_err_username_format';
  if (!EMAIL_RE.test(email)) return 'auth_err_invalid_email';
  if (input.password.length < MIN_PASSWORD_LENGTH) return 'auth_err_weak_password';
  return null;
}

export function validateSignIn(input: { identifier: string; password: string }): AuthMessageKey | null {
  if (!input.identifier.trim() || !input.password) return 'fill_fields';
  return null;
}

export function authErrorKey(code: AuthErrorCode | undefined, status?: number): AuthMessageKey {
  switch (code) {
    case 'invalid_credentials':
      return 'auth_err_invalid_credentials';
    case 'email_not_confirmed':
      return 'auth_err_not_confirmed';
    case 'over_email_send_rate_limit':
      return 'auth_err_rate_limit_email';
    case 'over_request_rate_limit':
      return 'auth_err_rate_limit';
    case 'email_address_invalid':
    case 'validation_failed':
      return 'auth_err_invalid_email';
    case 'weak_password':
      return 'auth_err_weak_password';
    case 'user_already_exists':
    case 'email_exists':
      return 'auth_err_user_exists';
    case 'signup_disabled':
      return 'auth_err_signup_disabled';
    case 'network':
      return 'auth_err_network';
  }
  // supabase-js gooit offline niet, maar geeft status 0 terug; 502-504 betekent dat
  // Supabase zelf (tijdelijk) onbereikbaar is, bv. tijdens het herstarten.
  if (status === 0 || status === 502 || status === 503 || status === 504) return 'auth_err_network';
  if (status === 429) return 'auth_err_rate_limit';
  return 'auth_err_unknown';
}
