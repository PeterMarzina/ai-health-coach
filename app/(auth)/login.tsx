// app/(auth)/login.tsx — Inlog-/registratiescherm in design-stijl
// Gebruikt je bestaande backend-functies signIn/signUp (Supabase) en je eigen
// thema + componenten. Na succesvol inloggen stuurt de auth-poort in app/_layout.tsx
// je automatisch door naar de tabs.
import { useState } from 'react';
import { View, Text, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useLang } from '@/components/store';
import { Input, Button } from '@/components/ui';
import { signIn, signUp, resendConfirmation } from '../../src/services/auth';
import { authErrorKey, validateSignIn, validateSignUp } from '@/src/lib/authErrors';
import { fill } from '@/constants/i18n';

// Meldingen staan in het scherm zelf: Alert.alert doet niets in de webversie,
// waardoor registreren daar "niets deed" (geen bevestiging, geen fout).
type Status = { kind: 'error' | 'info'; text: string } | null;

export default function LoginScreen() {
  const { c } = useTheme();
  const { t } = useLang();
  const insets = useSafeAreaInsets();
  const [identifier, setIdentifier] = useState(''); // login: email of gebruikersnaam
  const [email, setEmail] = useState('');            // registreren: e-mail (verplicht door Supabase Auth)
  const [username, setUsername] = useState('');       // registreren: gebruikersnaam
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false); // false = inloggen, true = registreren
  const [status, setStatus] = useState<Status>(null);
  // E-mailadres waarvoor een bevestigingsmail is verstuurd: toont "check je inbox" + opnieuw sturen.
  const [awaitingConfirm, setAwaitingConfirm] = useState<string | null>(null);

  const switchMode = () => {
    setIsSignUp(!isSignUp);
    setStatus(null);
  };

  // Roept de juiste backend-functie aan en toont het resultaat in het scherm.
  const handleAuth = async () => {
    const invalid = isSignUp ? validateSignUp({ username, email, password }) : validateSignIn({ identifier, password });
    if (invalid) {
      setStatus({ kind: 'error', text: t(invalid) });
      return;
    }

    setStatus(null);
    setLoading(true);
    try {
      if (isSignUp) {
        const { data, error } = await signUp(email, password, username);
        if (error) {
          setStatus({ kind: 'error', text: t(authErrorKey(error.code, error.status)) });
        } else if (data.user && (data.user.identities ?? []).length === 0) {
          // Supabase verbergt bewust dat een e-mailadres al bestaat: dan zijn er geen identities.
          setStatus({ kind: 'error', text: t('auth_err_user_exists') });
        } else if (!data.session) {
          // Bevestiging per e-mail vereist; met een sessie navigeert de auth-poort zelf.
          setAwaitingConfirm(email.trim());
        }
      } else {
        const { error } = await signIn(identifier, password);
        if (error) {
          const key = authErrorKey(error.code, 'status' in error ? error.status : undefined);
          setStatus({ kind: 'error', text: t(key) });
          if (key === 'auth_err_not_confirmed' && identifier.includes('@')) setAwaitingConfirm(identifier.trim());
        }
        // Gelukt: de auth-poort merkt de sessie op en navigeert vanzelf.
      }
    } catch {
      setStatus({ kind: 'error', text: t('auth_err_network') });
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!awaitingConfirm) return;
    setLoading(true);
    try {
      const { error } = await resendConfirmation(awaitingConfirm);
      setStatus(error
        ? { kind: 'error', text: t(authErrorKey(error.code, error.status)) }
        : { kind: 'info', text: t('auth_resent') });
    } catch {
      setStatus({ kind: 'error', text: t('auth_err_network') });
    } finally {
      setLoading(false);
    }
  };

  const statusBox = status ? (
    <View
      accessibilityRole="alert"
      style={{ marginTop: 16, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: status.kind === 'error' ? c.bad : c.accent, backgroundColor: c.card }}
    >
      <Text style={{ color: status.kind === 'error' ? c.bad : c.accentText, fontSize: 13.5, lineHeight: 19 }}>{status.text}</Text>
    </View>
  ) : null;

  if (awaitingConfirm) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, justifyContent: 'center', paddingHorizontal: 24, paddingTop: insets.top, paddingBottom: insets.bottom }}>
        <Text style={{ fontSize: 24, fontWeight: '800', color: c.text, letterSpacing: -0.4, textAlign: 'center' }}>{t('auth_check_inbox_title')}</Text>
        <Text style={{ fontSize: 14, color: c.sub, marginTop: 10, marginBottom: 24, textAlign: 'center', lineHeight: 20 }}>
          {fill(t('auth_check_inbox_msg'), { email: awaitingConfirm })}
        </Text>
        <Button label={t('auth_resend')} onPress={handleResend} loading={loading} />
        {statusBox}
        <TouchableOpacity
          accessibilityRole="button"
          activeOpacity={0.7}
          onPress={() => { setAwaitingConfirm(null); setIsSignUp(false); setStatus(null); setIdentifier(identifier || email.trim()); }}
          style={{ marginTop: 20, alignItems: 'center' }}
        >
          <Text style={{ color: c.accentText, fontWeight: '700', fontSize: 13.5 }}>{t('auth_back_to_login')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: c.bg }}
    >
      <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 24, paddingTop: insets.top, paddingBottom: insets.bottom }}>
        {/* Logo + titel */}
        <View style={{ alignItems: 'center', marginBottom: 32 }}>
          <View style={{ width: 64, height: 64, borderRadius: 20, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
            <Text style={{ fontWeight: '800', fontSize: 30, color: c.accentText, fontStyle: 'italic' }}>A</Text>
          </View>
          <Text style={{ fontSize: 24, fontWeight: '800', color: c.text, letterSpacing: -0.4 }}>
            {isSignUp ? t('signup_title') : t('login_title')}
          </Text>
          <Text style={{ fontSize: 13.5, color: c.sub, marginTop: 6 }}>
            {isSignUp ? t('signup_subtitle') : t('login_subtitle')}
          </Text>
        </View>

        {isSignUp ? (
          <>
            {/* Gebruikersnaam (alleen bij registreren) */}
            <Input
              label={t('username')}
              placeholder={t('username_ph')}
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              autoCorrect={false}
              style={{ marginBottom: 14 }}
            />
            {/* E-mailveld */}
            <Input
              label={t('email')}
              placeholder={t('email_ph')}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              style={{ marginBottom: 14 }}
            />
          </>
        ) : (
          // Inloggen: één veld voor e-mail óf gebruikersnaam
          <Input
            label={t('login_id_label')}
            placeholder={t('login_id_ph')}
            value={identifier}
            onChangeText={setIdentifier}
            autoCapitalize="none"
            style={{ marginBottom: 14 }}
          />
        )}

        {/* Wachtwoordveld */}
        <Input
          label={t('password')}
          placeholder="••••••••"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          style={{ marginBottom: 22 }}
        />

        {/* Hoofdknop */}
        <Button
          label={isSignUp ? t('btn_signup') : t('btn_login')}
          onPress={handleAuth}
          loading={loading}
          icon="chevR"
        />
        {statusBox}

        {/* Schakelaar tussen inloggen en registreren */}
        <TouchableOpacity accessibilityRole="button" activeOpacity={0.7} onPress={switchMode} style={{ marginTop: 20, alignItems: 'center' }}>
          <Text style={{ color: c.sub, fontSize: 13.5 }}>
            {isSignUp ? t('switch_to_login') : t('switch_to_signup')}
            <Text style={{ color: c.accentText, fontWeight: '700' }}>
              {isSignUp ? t('btn_login') : t('btn_signup')}
            </Text>
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}
