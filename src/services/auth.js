import { supabase } from '../lib/supabase'
import { functionErrorMessage } from '../lib/functionError'

// Username is stored on the auth user's metadata at signup time (no session
// exists yet if email confirmation is required, so it can't be written to the
// RLS-protected `profiles` table until the user's first login/onboarding).
export const signUp = async (email, password, username) => {
  return supabase.auth.signUp({
    email: email.trim(),
    password,
    options: { data: { username: username.trim().toLowerCase() } },
  })
}

// Accepts either an email address or a username. Supabase Auth only authenticates
// by email, so a username login runs server-side in the `username-login` Edge
// Function: it resolves the email, signs in and returns only the session tokens.
// The client never sees the email (the old public RPC leaked it to anyone).
export const signIn = async (identifier, password) => {
  const isEmail = identifier.includes('@')
  if (isEmail) {
    return supabase.auth.signInWithPassword({ email: identifier.trim(), password })
  }

  const { data, error } = await supabase.functions.invoke('username-login', {
    body: { username: identifier.trim().toLowerCase(), password },
  })
  if (error) {
    const message = await functionErrorMessage(error, 'Inloggen mislukt, probeer het later opnieuw.')
    return { error: { message, code: usernameLoginCode(error, message) } }
  }
  return supabase.auth.setSession({
    access_token: data.access_token,
    refresh_token: data.refresh_token,
  })
}

// De Edge Function geeft alleen een HTTP-status + Nederlandse melding terug; vertaal
// dat naar dezelfde codes die Supabase Auth zelf gebruikt, zodat het scherm één
// foutafhandeling heeft (src/lib/authErrors.ts).
function usernameLoginCode(error, message) {
  const status = error?.context?.status
  if (!status) return 'network' // geen antwoord van de server
  if (status === 429) return 'over_request_rate_limit'
  if (status === 401) return message.startsWith('Bevestig') ? 'email_not_confirmed' : 'invalid_credentials'
  return 'unknown'
}

// Stuurt de bevestigingsmail opnieuw (bv. als hij in de spam belandde).
export const resendConfirmation = async (email) => {
  return supabase.auth.resend({ type: 'signup', email: email.trim() })
}

export const signOut = async () => {
  return supabase.auth.signOut()
}
