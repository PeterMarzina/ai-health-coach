import { authErrorKey, normalizeUsername, validateSignIn, validateSignUp } from './authErrors';

describe('validateSignUp', () => {
  const ok = { username: 'Peter_92', email: 'peter@example.nl', password: 'geheim1' };

  it('accepteert een geldige registratie (gebruikersnaam hoofdletterongevoelig)', () => {
    expect(validateSignUp(ok)).toBeNull();
    expect(normalizeUsername('  Peter_92 ')).toBe('peter_92');
  });

  it('meldt lege velden', () => {
    expect(validateSignUp({ ...ok, email: '  ' })).toBe('fill_fields_signup');
    expect(validateSignUp({ ...ok, password: '' })).toBe('fill_fields_signup');
  });

  it('controleert gebruikersnaam, e-mail en wachtwoordlengte', () => {
    expect(validateSignUp({ ...ok, username: 'ab' })).toBe('auth_err_username_format');
    expect(validateSignUp({ ...ok, username: 'peter marzina' })).toBe('auth_err_username_format');
    expect(validateSignUp({ ...ok, email: 'peter@' })).toBe('auth_err_invalid_email');
    expect(validateSignUp({ ...ok, email: 'peter.nl' })).toBe('auth_err_invalid_email');
    expect(validateSignUp({ ...ok, password: '12345' })).toBe('auth_err_weak_password');
  });
});

describe('validateSignIn', () => {
  it('vereist identifier en wachtwoord', () => {
    expect(validateSignIn({ identifier: ' ', password: 'x' })).toBe('fill_fields');
    expect(validateSignIn({ identifier: 'peter', password: '' })).toBe('fill_fields');
    expect(validateSignIn({ identifier: 'peter', password: 'x' })).toBeNull();
  });
});

describe('authErrorKey', () => {
  it('vertaalt Supabase-codes naar meldingen', () => {
    expect(authErrorKey('invalid_credentials')).toBe('auth_err_invalid_credentials');
    expect(authErrorKey('email_not_confirmed')).toBe('auth_err_not_confirmed');
    expect(authErrorKey('over_email_send_rate_limit', 429)).toBe('auth_err_rate_limit_email');
    expect(authErrorKey('email_address_invalid')).toBe('auth_err_invalid_email');
    expect(authErrorKey('weak_password')).toBe('auth_err_weak_password');
    expect(authErrorKey('user_already_exists')).toBe('auth_err_user_exists');
    expect(authErrorKey('network')).toBe('auth_err_network');
  });

  it('valt terug op de HTTP-status of een algemene melding', () => {
    expect(authErrorKey(undefined, 429)).toBe('auth_err_rate_limit');
    expect(authErrorKey('iets_nieuws', 500)).toBe('auth_err_unknown');
  });

  it('herkent offline en een onbereikbare server als netwerkfout', () => {
    expect(authErrorKey(undefined, 0)).toBe('auth_err_network');
    expect(authErrorKey(undefined, 503)).toBe('auth_err_network');
  });
});
