// app/auth.tsx (Upwork-Style 2-Step Sign Up + Anti-Autofill Blank Login Fields + Verified Email Banner + Reliable Provider Onboarding Redirect)
import { router, useLocalSearchParams } from 'expo-router';
import { createElement, useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { supabase } from '../lib/supabase';
import { FONT_SANS } from '../theme';

type AppRole = 'buyer' | 'seller';
type AuthStep = 'login' | 'role' | 'signup' | 'verify_email';

const COUNTRIES = ['Malaysia', 'Singapore'];
const webStyle = (obj: Record<string, any>) => (Platform.OS === 'web' ? (obj as any) : null);

// Safely ensure CatDoesStore preserves subscribe/setRole so tab layout stays in sync
const ensureCatDoesStore = () => {
  const g = global as any;
  if (!g.CatDoesStore || typeof g.CatDoesStore !== 'object') {
    g.CatDoesStore = {};
  }
  if (!g.CatDoesStore.role) g.CatDoesStore.role = 'buyer';
  if (!Array.isArray(g.CatDoesStore.listeners)) g.CatDoesStore.listeners = [];
  if (typeof g.CatDoesStore.setRole !== 'function') {
    g.CatDoesStore.setRole = function setRole(newRole: AppRole) {
      this.role = newRole;
      (this.listeners || []).forEach((l: any) => {
        try {
          l(newRole);
        } catch {}
      });
    };
  }
  if (typeof g.CatDoesStore.subscribe !== 'function') {
    g.CatDoesStore.subscribe = function subscribe(listener: any) {
      if (!Array.isArray(this.listeners)) this.listeners = [];
      this.listeners.push(listener);
      return () => {
        this.listeners = (this.listeners || []).filter((l: any) => l !== listener);
      };
    };
  }
  return g.CatDoesStore;
};

const showAlert = (title: string, message: string) => {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.alert === 'function') {
    window.alert(`${title}\n${message}`);
  } else {
    Alert.alert(title, message);
  }
};

function BuyerRoleIcon({ size = 44, color = '#18181B' }: { size?: number; color?: string }) {
  if (Platform.OS !== 'web') {
    return <Text style={{ fontSize: 34 }}>🛍️</Text>;
  }
  return createElement(
    'svg' as any,
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: color,
      strokeWidth: 1.6,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      style: { display: 'block' },
    },
    [
      createElement('circle' as any, { key: '1', cx: 9, cy: 7, r: 3.2 }),
      createElement('path' as any, { key: '2', d: 'M3 19a6 6 0 0 1 9-5.2' }),
      createElement('rect' as any, { key: '3', x: 12.5, y: 12.5, width: 8.5, height: 6.5, rx: 1.4 }),
      createElement('path' as any, { key: '4', d: 'M15 12.5V11a1.5 1.5 0 0 1 3 0v1.5' }),
    ]
  );
}

function ProviderRoleIcon({ size = 44, color = '#18181B' }: { size?: number; color?: string }) {
  if (Platform.OS !== 'web') {
    return <Text style={{ fontSize: 34 }}>💼</Text>;
  }
  return createElement(
    'svg' as any,
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: color,
      strokeWidth: 1.6,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      style: { display: 'block' },
    },
    [
      createElement('circle' as any, { key: '1', cx: 9, cy: 7, r: 3.2 }),
      createElement('path' as any, { key: '2', d: 'M3 19a6 6 0 0 1 6.5-5.9' }),
      createElement('path' as any, { key: '3', d: 'M12 13.5h8.2l-1.1 5.5H11l1-5.5z' }),
      createElement('path' as any, { key: '4', d: 'M9.5 19h11.5' }),
    ]
  );
}

function EyeIcon({ visible, color = '#52525B' }: { visible: boolean; color?: string }) {
  if (Platform.OS !== 'web') {
    return <Text style={{ fontSize: 12, fontWeight: '600', color }}>{visible ? 'Hide' : 'Show'}</Text>;
  }
  return createElement(
    'svg' as any,
    {
      width: 18,
      height: 18,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: color,
      strokeWidth: 1.8,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      style: { display: 'block' },
    },
    visible
      ? [
          createElement('path' as any, { key: '1', d: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z' }),
          createElement('circle' as any, { key: '2', cx: 12, cy: 12, r: 3 }),
        ]
      : [
          createElement('path' as any, { key: '1', d: 'M17.94 17.94A10.94 10.94 0 0 1 12 19c-6.5 0-10-7-10-7a21.8 21.8 0 0 1 5.06-5.94' }),
          createElement('path' as any, { key: '2', d: 'M9.9 4.24A10.94 10.94 0 0 1 12 4c6.5 0 10 7 10 7a21.8 21.8 0 0 1-3.17 4.49' }),
          createElement('path' as any, { key: '3', d: 'M1 1l22 22' }),
        ]
  );
}

function ChevronDownIcon({ color = '#52525B' }: { color?: string }) {
  if (Platform.OS !== 'web') {
    return <Text style={{ fontSize: 11, color }}>▼</Text>;
  }
  return createElement(
    'svg' as any,
    {
      width: 16,
      height: 16,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: color,
      strokeWidth: 2,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      style: { display: 'block' },
    },
    createElement('path' as any, { d: 'M6 9l6 6 6-6' })
  );
}

function MailVerifyIcon() {
  if (Platform.OS !== 'web') {
    return <Text style={{ fontSize: 40 }}>✉️</Text>;
  }
  return createElement(
    'svg' as any,
    {
      width: 44,
      height: 44,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: '#18181B',
      strokeWidth: 1.6,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      style: { display: 'block' },
    },
    [
      createElement('rect' as any, { key: '1', x: 3, y: 5, width: 18, height: 14, rx: 2.5 }),
      createElement('path' as any, { key: '2', d: 'M3.5 7l8.5 6 8.5-6' }),
    ]
  );
}

export default function AuthScreen() {
  const params = useLocalSearchParams<{ mode?: string | string[]; verified?: string | string[] }>();
  const resolvedMode = Array.isArray(params.mode) ? params.mode[0] : params.mode;
  const isVerifiedRedirect = (Array.isArray(params.verified) ? params.verified[0] : params.verified) === '1';

  const { width: rawWidth } = useWindowDimensions();
  const viewportWidth = rawWidth > 0 ? rawWidth : 390;
  const isWideRole = viewportWidth >= 640;
  const isWideForm = viewportWidth >= 520;

  const [step, setStep] = useState<AuthStep>(() => {
    if (resolvedMode === 'signup') return 'role';
    if (resolvedMode === 'buyer' || resolvedMode === 'provider') return 'signup';
    return 'login';
  });
  const [selectedRole, setSelectedRole] = useState<AppRole>(() =>
    resolvedMode === 'provider' ? 'seller' : 'buyer'
  );

  // Shared & Sign-Up form fields (always blank by default)
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [country, setCountry] = useState('Malaysia');
  const [countryMenuOpen, setCountryMenuOpen] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(true);
  const [agreedTerms, setAgreedTerms] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showVerifiedNotice, setShowVerifiedNotice] = useState(isVerifiedRedirect);
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [hoveredCard, setHoveredCard] = useState<AppRole | null>(null);

  const loginEmailRef = useRef<any>(null);
  const loginPasswordRef = useRef<any>(null);
  const isRoutingRef = useRef(false);
  const postAuthHomeRoute = Platform.OS === 'web' ? '/(tabs)/search' : '/(tabs)';

  const resetLoginInputs = useCallback(() => {
    setEmail('');
    setPassword('');
    setShowPassword(false);
    setErrorMsg('');
    if (Platform.OS === 'web') {
      if (loginEmailRef.current && 'value' in loginEmailRef.current) {
        loginEmailRef.current.value = '';
      }
      if (loginPasswordRef.current && 'value' in loginPasswordRef.current) {
        loginPasswordRef.current.value = '';
      }
    }
  }, []);

  const unlockWebInput = (el: any) => {
    if (Platform.OS === 'web' && typeof el?.removeAttribute === 'function') {
      el.removeAttribute('readonly');
    }
  };

  // Block aggressive browser password-manager autofill on Web until the user clicks/focuses the field
  useEffect(() => {
    if (Platform.OS !== 'web' || step !== 'login') return;
    const applyAntiAutofill = (el: any, fieldName: string, autoCompleteVal: string) => {
      if (!el || typeof el.setAttribute !== 'function') return;
      el.setAttribute('name', fieldName);
      el.setAttribute('autocomplete', autoCompleteVal);
      el.setAttribute('readonly', 'readonly');
      el.setAttribute('data-lpignore', 'true');
      el.setAttribute('data-1p-ignore', 'true');
      el.setAttribute('data-form-type', 'other');
    };
    const raf = requestAnimationFrame(() => {
      applyAntiAutofill(loginEmailRef.current, 'five_min_email_entry', 'off');
      applyAntiAutofill(loginPasswordRef.current, 'five_min_pass_entry', 'new-password');
    });
    return () => cancelAnimationFrame(raf);
  }, [step, isVerifiedRedirect]);

  // Sync step when navigated via /auth?mode=signup, /auth?verified=1, or /auth
  useEffect(() => {
    if (resolvedMode === 'signup') {
      setStep('role');
      setShowVerifiedNotice(false);
      setErrorMsg('');
    } else if (resolvedMode === 'buyer') {
      setSelectedRole('buyer');
      setStep('signup');
      setShowVerifiedNotice(false);
      setErrorMsg('');
    } else if (resolvedMode === 'provider') {
      setSelectedRole('seller');
      setStep('signup');
      setShowVerifiedNotice(false);
      setErrorMsg('');
    } else if (resolvedMode === 'login' || isVerifiedRedirect) {
      setStep('login');
      setShowVerifiedNotice(isVerifiedRedirect);
      resetLoginInputs();
    }
  }, [resolvedMode, isVerifiedRedirect, resetLoginInputs]);

  // Countdown timer for resending verification email
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Sync basic profile fields (isolated so DB issues never block routing) & route Buyer -> Home, Provider -> Onboarding
  const routeAfterAuth = useCallback(
    async (user: any, fallbackRole?: AppRole) => {
      if (!user?.id || isRoutingRef.current) return;
      isRoutingRef.current = true;

      try {
        // Fetch fresh user metadata from Supabase so signup_role & onboarding status are never stale
        let activeUser = user;
        try {
          const { data: freshRes } = await supabase.auth.getUser();
          if (freshRes?.user?.id === user.id) {
            activeUser = freshRes.user;
          }
        } catch {}

        const meta = activeUser.user_metadata || {};
        const rawRole = String(meta.signup_role || '').toLowerCase();
        const isProvider =
          rawRole === 'seller' ||
          rawRole === 'provider' ||
          (!rawRole && fallbackRole === 'seller');
        const resolvedRole: AppRole = isProvider ? 'seller' : 'buyer';

        ensureCatDoesStore().setRole(resolvedRole);

        let existingProfile: any = null;
        try {
          const { data: profData } = await supabase
            .from('profiles')
            .select('id, full_name, display_name, country, title, primary_category')
            .eq('id', activeUser.id)
            .maybeSingle();
          existingProfile = profData || null;

          const metaFullName = String(
            meta.full_name ||
              [meta.first_name, meta.last_name].filter(Boolean).join(' ')
          ).trim();
          const metaCountry = String(meta.country || '').trim();

          if (!existingProfile) {
            await supabase.from('profiles').insert([
              {
                id: activeUser.id,
                full_name: metaFullName || undefined,
                display_name: metaFullName || undefined,
                country: metaCountry || 'Malaysia',
              },
            ]);
          } else {
            const patch: Record<string, any> = {};
            if (!existingProfile.full_name && metaFullName) patch.full_name = metaFullName;
            if (!existingProfile.display_name && metaFullName) patch.display_name = metaFullName;
            if (!existingProfile.country && metaCountry) patch.country = metaCountry;
            if (Object.keys(patch).length > 0) {
              await supabase.from('profiles').update(patch).eq('id', activeUser.id);
            }
          }
        } catch (profileErr) {
          console.warn('Profile sync skipped:', profileErr);
        }

        if (isProvider) {
          const hasExplicitDone = meta.provider_onboarding_done === true;
          const hasExplicitPending = meta.provider_onboarding_done === false;
          const hasFilledLegacyProfile = Boolean(
            String(existingProfile?.title || '').trim() &&
              String(existingProfile?.primary_category || '').trim()
          );

          if (!hasExplicitDone && (hasExplicitPending || !hasFilledLegacyProfile)) {
            router.replace('/become-seller?onboarding=1' as any);
            return;
          }
        }

        router.replace(postAuthHomeRoute as any);
      } catch {
        isRoutingRef.current = false;
        router.replace(postAuthHomeRoute as any);
      }
    },
    [postAuthHomeRoute]
  );

  // Handle returning from email verification link or already-signed-in visitors
  useEffect(() => {
    let mounted = true;
    const checkSession = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (mounted && data?.session?.user) {
          routeAfterAuth(data.session.user);
        }
      } catch {}
    };
    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if ((event === 'SIGNED_IN' || event === 'USER_UPDATED') && session?.user) {
        routeAfterAuth(session.user);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [routeAfterAuth]);

  const handleLogin = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setErrorMsg('Please enter both your email address and password.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    Keyboard.dismiss();

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) throw error;

      if (data?.session?.user) {
        await routeAfterAuth(data.session.user);
      } else {
        setErrorMsg('Could not establish a session. Please try again.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Sign in failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async () => {
    const cleanFirst = firstName.trim();
    const cleanLast = lastName.trim();
    const cleanEmail = email.trim();

    if (!cleanFirst || !cleanLast) {
      setErrorMsg('Please enter your first and last name.');
      return;
    }
    if (!cleanEmail) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }
    if (!agreedTerms) {
      setErrorMsg('Please agree to the Terms of Service and Privacy Policy to continue.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    Keyboard.dismiss();

    try {
      const fullName = `${cleanFirst} ${cleanLast}`.trim();
      const emailRedirectTo =
        Platform.OS === 'web' && typeof window !== 'undefined'
          ? `${window.location.origin}/auth?verified=1`
          : undefined;

      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo,
          data: {
            first_name: cleanFirst,
            last_name: cleanLast,
            full_name: fullName,
            display_name: fullName,
            country,
            signup_role: selectedRole,
            marketing_opt_in: marketingOptIn,
            provider_onboarding_done: selectedRole === 'buyer',
          },
        },
      });

      if (error) throw error;

      // Supabase returns empty identities when email is already registered (enumeration protection)
      if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setErrorMsg('This email is already registered. Please log in instead.');
        return;
      }

      // If email verification is disabled in Supabase, session is returned immediately
      if (data?.session?.user) {
        await routeAfterAuth(data.session.user, selectedRole);
        return;
      }

      // Otherwise show dedicated email verification screen
      setPendingVerifyEmail(cleanEmail);
      setResendCooldown(60);
      setStep('verify_email');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!pendingVerifyEmail || resendCooldown > 0) return;
    setLoading(true);
    try {
      const emailRedirectTo =
        Platform.OS === 'web' && typeof window !== 'undefined'
          ? `${window.location.origin}/auth?verified=1`
          : undefined;
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: pendingVerifyEmail,
        options: { emailRedirectTo },
      });
      if (error) throw error;
      setResendCooldown(60);
      showAlert('Email Sent', `We've sent a new verification link to ${pendingVerifyEmail}.`);
    } catch (err: any) {
      showAlert('Resend Failed', err?.message || 'Could not resend verification email.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoToLogin = () => {
    setShowVerifiedNotice(false);
    resetLoginInputs();
    setStep('login');
  };

  const handleGoBrandHome = () => {
    router.replace((Platform.OS === 'web' ? '/' : '/(tabs)') as any);
  };

  const isBuyer = selectedRole === 'buyer';

  // Top Header Bar (5minute. on left + optional role switch link on right during signup)
  const renderTopBar = () => (
    <View
      style={[
        styles.topBar,
        step !== 'role' && styles.topBarBordered,
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={handleGoBrandHome}
        style={webStyle({ cursor: 'pointer' })}
      >
        <Text style={styles.brandMark}>
          5minute<Text style={styles.brandDot}>.</Text>
        </Text>
      </TouchableOpacity>

      {step === 'signup' && (
        <View style={styles.topSwitchRow}>
          {viewportWidth >= 420 && (
            <Text style={styles.topSwitchMuted}>
              {isBuyer ? 'Looking for work?' : 'Here to hire?'}
            </Text>
          )}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => {
              setSelectedRole(isBuyer ? 'seller' : 'buyer');
              setErrorMsg('');
            }}
            style={webStyle({ cursor: 'pointer' })}
          >
            <Text style={styles.topSwitchLink}>
              {isBuyer ? 'Join as a provider' : 'Join as a buyer'}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        step === 'role' &&
          webStyle({
            backgroundImage:
              'radial-gradient(circle at 82% 0%, rgba(253, 203, 2, 0.12) 0%, transparent 46%), radial-gradient(circle at 18% 0%, rgba(254, 240, 138, 0.18) 0%, transparent 42%)',
          }),
      ]}
    >
      {renderTopBar()}

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          step === 'role' && styles.scrollContentCentered,
          step === 'login' && styles.scrollContentCentered,
          step === 'verify_email' && styles.scrollContentCentered,
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* STEP 1: ROLE PICKER (Buyer vs Provider) */}
        {step === 'role' && (
          <View style={styles.roleWrap}>
            <Text style={[styles.roleHeading, viewportWidth >= 640 && styles.roleHeadingWide]}>
              Welcome to 5minute
            </Text>
            <Text style={styles.roleSub}>Which describes you best?</Text>

            <View style={[styles.roleGrid, isWideRole && styles.roleGridWide]}>
              {/* Buyer Card */}
              <Pressable
                onPress={() => {
                  setSelectedRole('buyer');
                  setErrorMsg('');
                  setStep('signup');
                }}
                onHoverIn={() => setHoveredCard('buyer')}
                onHoverOut={() => setHoveredCard((prev) => (prev === 'buyer' ? null : prev))}
                style={[
                  styles.roleCard,
                  isWideRole && styles.roleCardWide,
                  hoveredCard === 'buyer' && styles.roleCardHovered,
                  webStyle({
                    cursor: 'pointer',
                    transition: 'border-color 150ms ease, transform 150ms ease, box-shadow 150ms ease',
                  }),
                ]}
              >
                <View
                  style={[
                    styles.roleArtBox,
                    styles.roleArtBuyer,
                    webStyle({
                      backgroundImage:
                        'linear-gradient(135deg, #FEF9C3 0%, #FDE68A 55%, #FEF3C7 100%)',
                    }),
                  ]}
                >
                  <BuyerRoleIcon />
                </View>
                <Text style={styles.roleCardTitle}>I&apos;m a buyer →</Text>
                <Text style={styles.roleCardDesc}>Post jobs and hire local pros</Text>
              </Pressable>

              {/* Provider Card */}
              <Pressable
                onPress={() => {
                  setSelectedRole('seller');
                  setErrorMsg('');
                  setStep('signup');
                }}
                onHoverIn={() => setHoveredCard('seller')}
                onHoverOut={() => setHoveredCard((prev) => (prev === 'seller' ? null : prev))}
                style={[
                  styles.roleCard,
                  isWideRole && styles.roleCardWide,
                  hoveredCard === 'seller' && styles.roleCardHovered,
                  webStyle({
                    cursor: 'pointer',
                    transition: 'border-color 150ms ease, transform 150ms ease, box-shadow 150ms ease',
                  }),
                ]}
              >
                <View
                  style={[
                    styles.roleArtBox,
                    styles.roleArtProvider,
                    webStyle({
                      backgroundImage:
                        'linear-gradient(135deg, #FEF3C7 0%, #FDE047 65%, #FEF08A 100%)',
                    }),
                  ]}
                >
                  <ProviderRoleIcon />
                </View>
                <Text style={styles.roleCardTitle}>I&apos;m a provider →</Text>
                <Text style={styles.roleCardDesc}>Find jobs and get paid</Text>
              </Pressable>
            </View>

            <View style={styles.bottomSwitchRow}>
              <Text style={styles.bottomSwitchMuted}>Already have an account? </Text>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={handleGoToLogin}
                style={webStyle({ cursor: 'pointer' })}
              >
                <Text style={styles.bottomSwitchLink}>Log in</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* STEP 2: SIGN UP FORM (Buyer or Provider) */}
        {step === 'signup' && (
          <View style={styles.formWrap}>
            <Text style={[styles.formHeading, viewportWidth >= 640 && styles.formHeadingWide]}>
              {isBuyer ? 'Sign up to hire local pros' : 'Sign up to find work you love'}
            </Text>

            {errorMsg ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorTxt}>{errorMsg}</Text>
              </View>
            ) : null}

            {/* First & Last Name */}
            <View style={[styles.nameRow, isWideForm && styles.nameRowWide]}>
              <View style={styles.fieldCol}>
                <Text style={styles.label}>First name</Text>
                <TextInput
                  style={styles.input}
                  value={firstName}
                  onChangeText={setFirstName}
                  placeholder=""
                  placeholderTextColor="#9CA3AF"
                  autoCapitalize="words"
                />
              </View>
              <View style={styles.fieldCol}>
                <Text style={styles.label}>Last name</Text>
                <TextInput
                  style={styles.input}
                  value={lastName}
                  onChangeText={setLastName}
                  placeholder=""
                  placeholderTextColor="#9CA3AF"
                  autoCapitalize="words"
                />
              </View>
            </View>

            {/* Email */}
            <View style={styles.fieldBlock}>
              <Text style={styles.label}>{isBuyer ? 'Work email address' : 'Email'}</Text>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder=""
                placeholderTextColor="#9CA3AF"
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
              />
            </View>

            {/* Password */}
            <View style={styles.fieldBlock}>
              <Text style={styles.label}>Password</Text>
              <View style={styles.passwordWrap}>
                <TextInput
                  style={styles.passwordInput}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Password (8 or more characters)"
                  placeholderTextColor="#9CA3AF"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="new-password"
                  textContentType="newPassword"
                  returnKeyType="done"
                />
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setShowPassword((prev) => !prev)}
                  style={[styles.eyeBtn, webStyle({ cursor: 'pointer' })]}
                  accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                >
                  <EyeIcon visible={showPassword} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Country Dropdown */}
            <View style={[styles.fieldBlock, { zIndex: 20 }]}>
              <Text style={styles.label}>Country</Text>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setCountryMenuOpen((prev) => !prev)}
                style={[styles.selectBtn, webStyle({ cursor: 'pointer' })]}
              >
                <Text style={styles.selectBtnTxt}>{country}</Text>
                <ChevronDownIcon />
              </TouchableOpacity>

              {countryMenuOpen && (
                <View style={styles.selectMenu}>
                  {COUNTRIES.map((item) => {
                    const active = item === country;
                    return (
                      <TouchableOpacity
                        key={item}
                        activeOpacity={0.75}
                        onPress={() => {
                          setCountry(item);
                          setCountryMenuOpen(false);
                        }}
                        style={[
                          styles.selectOption,
                          active && styles.selectOptionActive,
                          webStyle({ cursor: 'pointer' }),
                        ]}
                      >
                        <Text style={[styles.selectOptionTxt, active && { fontWeight: '600' }]}>
                          {item}
                        </Text>
                        {active && <Text style={styles.selectCheck}>✓</Text>}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>

            {/* Marketing Emails Checkbox */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setMarketingOptIn((prev) => !prev)}
              style={[styles.checkRow, webStyle({ cursor: 'pointer' })]}
            >
              <View style={[styles.checkbox, marketingOptIn && styles.checkboxChecked]}>
                {marketingOptIn && <Text style={styles.checkboxMark}>✓</Text>}
              </View>
              <Text style={styles.checkTxt}>
                {isBuyer
                  ? 'Send me emails with tips on how to find talent that fits my needs.'
                  : 'Send me helpful emails to find rewarding work and job leads.'}
              </Text>
            </TouchableOpacity>

            {/* Terms Agreement Checkbox */}
            <View style={styles.checkRow}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setAgreedTerms((prev) => !prev)}
                style={[
                  styles.checkbox,
                  agreedTerms && styles.checkboxChecked,
                  webStyle({ cursor: 'pointer' }),
                ]}
              >
                {agreedTerms && <Text style={styles.checkboxMark}>✓</Text>}
              </TouchableOpacity>
              <Text style={styles.checkTxt}>
                Yes, I understand and agree to the{' '}
                <Text
                  style={styles.inlineLink}
                  onPress={() => router.push('/terms-of-service' as any)}
                >
                  5minute Terms of Service
                </Text>
                , including the{' '}
                <Text
                  style={styles.inlineLink}
                  onPress={() => router.push('/privacy-policy' as any)}
                >
                  Privacy Policy
                </Text>
                .
              </Text>
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              activeOpacity={0.88}
              disabled={loading}
              onPress={handleSignUp}
              style={[
                styles.primaryPillBtn,
                loading && { opacity: 0.7 },
                webStyle({ cursor: 'pointer' }),
              ]}
            >
              {loading ? (
                <ActivityIndicator color="#18181B" />
              ) : (
                <Text style={styles.primaryPillBtnTxt}>Create my account</Text>
              )}
            </TouchableOpacity>

            <View style={styles.bottomSwitchRow}>
              <Text style={styles.bottomSwitchMuted}>Already have an account? </Text>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={handleGoToLogin}
                style={webStyle({ cursor: 'pointer' })}
              >
                <Text style={styles.bottomSwitchLink}>Log in</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* STEP 3: EMAIL VERIFICATION SCREEN */}
        {step === 'verify_email' && (
          <View style={styles.verifyWrap}>
            <View style={styles.verifyIconCircle}>
              <MailVerifyIcon />
            </View>
            <Text style={styles.verifyHeading}>Verify your email to continue</Text>
            <Text style={styles.verifySub}>
              We just sent a verification link to{' '}
              <Text style={{ fontWeight: '600', color: '#18181B' }}>{pendingVerifyEmail}</Text>.
              {'\n'}
              Check your inbox and click the link to finish setting up your{' '}
              {isBuyer ? 'buyer' : 'provider'} account.
            </Text>

            <TouchableOpacity
              activeOpacity={0.88}
              disabled={loading || resendCooldown > 0}
              onPress={handleResendVerification}
              style={[
                styles.primaryPillBtn,
                (loading || resendCooldown > 0) && { opacity: 0.55 },
                webStyle({ cursor: resendCooldown > 0 ? 'default' : 'pointer' }),
              ]}
            >
              {loading ? (
                <ActivityIndicator color="#18181B" />
              ) : (
                <Text style={styles.primaryPillBtnTxt}>
                  {resendCooldown > 0
                    ? `Resend email in ${resendCooldown}s`
                    : 'Resend verification email'}
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={handleGoToLogin}
              style={[{ marginTop: 18 }, webStyle({ cursor: 'pointer' })]}
            >
              <Text style={styles.bottomSwitchLink}>Go to Log in</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* LOGIN VIEW (Blank by default; prevents browser autofill on load) */}
        {step === 'login' && (
          <View style={styles.loginCard}>
            <Text style={styles.loginHeading}>Log in to 5minute</Text>
            <Text style={styles.loginSub}>Welcome back. Enter your email and password.</Text>

            {showVerifiedNotice && !errorMsg ? (
              <View style={styles.successBox}>
                <Text style={styles.successTxt}>
                  ✓ Email verified! Please enter your email and password to continue.
                </Text>
              </View>
            ) : null}

            {errorMsg ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorTxt}>{errorMsg}</Text>
              </View>
            ) : null}

            <View style={styles.fieldBlock}>
              <Text style={styles.label}>Email address</Text>
              <TextInput
                ref={loginEmailRef}
                key={isVerifiedRedirect ? 'login_email_verified' : 'login_email_default'}
                style={styles.input}
                placeholder="name@example.com"
                placeholderTextColor="#9CA3AF"
                value={email}
                onChangeText={setEmail}
                onFocus={() => unlockWebInput(loginEmailRef.current)}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                autoComplete="off"
                textContentType="none"
                importantForAutofill="no"
                {...(Platform.OS === 'web'
                  ? ({ onPointerDown: () => unlockWebInput(loginEmailRef.current) } as any)
                  : {})}
              />
            </View>

            <View style={styles.fieldBlock}>
              <Text style={styles.label}>Password</Text>
              <View style={styles.passwordWrap}>
                <TextInput
                  ref={loginPasswordRef}
                  key={isVerifiedRedirect ? 'login_pw_verified' : 'login_pw_default'}
                  style={styles.passwordInput}
                  placeholder="••••••••"
                  placeholderTextColor="#9CA3AF"
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={setPassword}
                  onFocus={() => unlockWebInput(loginPasswordRef.current)}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="new-password"
                  textContentType="none"
                  importantForAutofill="no"
                  returnKeyType="go"
                  onSubmitEditing={handleLogin}
                  {...(Platform.OS === 'web'
                    ? ({ onPointerDown: () => unlockWebInput(loginPasswordRef.current) } as any)
                    : {})}
                />
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setShowPassword((prev) => !prev)}
                  style={[styles.eyeBtn, webStyle({ cursor: 'pointer' })]}
                >
                  <EyeIcon visible={showPassword} />
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.88}
              disabled={loading}
              onPress={handleLogin}
              style={[
                styles.primaryPillBtn,
                { width: '100%', marginTop: 8 },
                loading && { opacity: 0.7 },
                webStyle({ cursor: 'pointer' }),
              ]}
            >
              {loading ? (
                <ActivityIndicator color="#18181B" />
              ) : (
                <Text style={styles.primaryPillBtnTxt}>Log in</Text>
              )}
            </TouchableOpacity>

            <View style={[styles.bottomSwitchRow, { marginTop: 22 }]}>
              <Text style={styles.bottomSwitchMuted}>Don&apos;t have an account? </Text>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => {
                  setShowVerifiedNotice(false);
                  resetLoginInputs();
                  setStep('role');
                }}
                style={webStyle({ cursor: 'pointer' })}
              >
                <Text style={styles.bottomSwitchLink}>Sign up</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const webNoOutline = Platform.select({
  web: { outlineStyle: 'none' as any },
  default: {},
});

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  topBar: {
    width: '100%',
    paddingHorizontal: 28,
    paddingVertical: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
  },
  topBarBordered: {
    borderBottomWidth: 1,
    borderBottomColor: '#EFEFEF',
  },
  brandMark: {
    fontFamily: FONT_SANS,
    fontSize: 22,
    fontWeight: '700',
    color: '#18181B',
    letterSpacing: -0.7,
  },
  brandDot: {
    color: '#FDCB02',
  },
  topSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  topSwitchMuted: {
    fontFamily: FONT_SANS,
    fontSize: 13.5,
    color: '#52525B',
  },
  topSwitchLink: {
    fontFamily: FONT_SANS,
    fontSize: 13.5,
    fontWeight: '600',
    color: '#A16207',
  },

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 56,
    alignItems: 'center',
  },
  scrollContentCentered: {
    justifyContent: 'center',
  },

  // Step 1: Role Picker
  roleWrap: {
    width: '100%',
    maxWidth: 640,
    alignItems: 'center',
  },
  roleHeading: {
    fontFamily: FONT_SANS,
    fontSize: 28,
    fontWeight: '600',
    color: '#18181B',
    letterSpacing: -0.7,
    textAlign: 'center',
  },
  roleHeadingWide: {
    fontSize: 36,
    letterSpacing: -1.0,
  },
  roleSub: {
    fontFamily: FONT_SANS,
    fontSize: 15,
    fontWeight: '400',
    color: '#52525B',
    marginTop: 10,
    marginBottom: 34,
    textAlign: 'center',
  },
  roleGrid: {
    width: '100%',
    flexDirection: 'column',
    gap: 16,
    alignItems: 'center',
  },
  roleGridWide: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
  },
  roleCard: {
    width: '100%',
    maxWidth: 288,
    backgroundColor: '#F7F7F8',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#EFEFEF',
    padding: 16,
    paddingBottom: 22,
    alignItems: 'center',
  },
  roleCardWide: {
    flex: 1,
    maxWidth: 278,
  },
  roleCardHovered: {
    borderColor: '#18181B',
    backgroundColor: '#FFFFFF',
    transform: [{ translateY: -2 }],
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 22,
    elevation: 4,
  },
  roleArtBox: {
    width: '100%',
    aspectRatio: 1.18,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  roleArtBuyer: {
    backgroundColor: '#FEF3C7',
  },
  roleArtProvider: {
    backgroundColor: '#FDE68A',
  },
  roleCardTitle: {
    fontFamily: FONT_SANS,
    fontSize: 18,
    fontWeight: '600',
    color: '#18181B',
    letterSpacing: -0.2,
    marginBottom: 4,
  },
  roleCardDesc: {
    fontFamily: FONT_SANS,
    fontSize: 13.5,
    fontWeight: '400',
    color: '#62646A',
    textAlign: 'center',
  },

  // Step 2: Sign Up Form
  formWrap: {
    width: '100%',
    maxWidth: 500,
    alignSelf: 'center',
  },
  formHeading: {
    fontFamily: FONT_SANS,
    fontSize: 26,
    fontWeight: '600',
    color: '#18181B',
    letterSpacing: -0.6,
    textAlign: 'center',
    marginBottom: 28,
  },
  formHeadingWide: {
    fontSize: 32,
    letterSpacing: -0.8,
    marginBottom: 32,
  },
  nameRow: {
    flexDirection: 'column',
    gap: 16,
    marginBottom: 18,
  },
  nameRowWide: {
    flexDirection: 'row',
    gap: 14,
  },
  fieldCol: {
    flex: 1,
    minWidth: 0,
  },
  fieldBlock: {
    marginBottom: 18,
    position: 'relative',
  },
  label: {
    fontFamily: FONT_SANS,
    fontSize: 13.5,
    fontWeight: '500',
    color: '#18181B',
    marginBottom: 7,
  },
  input: {
    fontFamily: FONT_SANS,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D4D4D8',
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 44,
    fontSize: 14.5,
    color: '#18181B',
    ...webNoOutline,
  },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D4D4D8',
    borderRadius: 10,
    height: 44,
    paddingLeft: 14,
    paddingRight: 8,
  },
  passwordInput: {
    fontFamily: FONT_SANS,
    flex: 1,
    fontSize: 14.5,
    color: '#18181B',
    height: '100%',
    ...webNoOutline,
  },
  eyeBtn: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  selectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D4D4D8',
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 44,
  },
  selectBtnTxt: {
    fontFamily: FONT_SANS,
    fontSize: 14.5,
    color: '#18181B',
  },
  selectMenu: {
    marginTop: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E4E4E7',
    borderRadius: 10,
    overflow: 'hidden',
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  selectOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  selectOptionActive: {
    backgroundColor: '#FFFDF2',
  },
  selectOptionTxt: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    color: '#18181B',
  },
  selectCheck: {
    fontSize: 14,
    fontWeight: '700',
    color: '#18181B',
  },

  checkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 14,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#A1A1AA',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    flexShrink: 0,
  },
  checkboxChecked: {
    backgroundColor: '#18181B',
    borderColor: '#18181B',
  },
  checkboxMark: {
    color: '#FDCB02',
    fontSize: 11,
    fontWeight: '800',
    lineHeight: 13,
  },
  checkTxt: {
    fontFamily: FONT_SANS,
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: '#3F3F46',
  },
  inlineLink: {
    color: '#A16207',
    fontWeight: '600',
    textDecorationLine: 'underline',
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },

  primaryPillBtn: {
    backgroundColor: '#FDCB02',
    borderRadius: 999,
    height: 46,
    paddingHorizontal: 32,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: 18,
    minWidth: 200,
  },
  primaryPillBtnTxt: {
    fontFamily: FONT_SANS,
    fontSize: 14.5,
    fontWeight: '600',
    color: '#18181B',
  },

  successBox: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 18,
  },
  successTxt: {
    fontFamily: FONT_SANS,
    fontSize: 13,
    fontWeight: '500',
    color: '#065F46',
    lineHeight: 18,
  },

  errorBox: {
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 18,
  },
  errorTxt: {
    fontFamily: FONT_SANS,
    fontSize: 13,
    fontWeight: '500',
    color: '#BE123C',
    lineHeight: 18,
  },

  bottomSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 26,
  },
  bottomSwitchMuted: {
    fontFamily: FONT_SANS,
    fontSize: 13.5,
    color: '#52525B',
  },
  bottomSwitchLink: {
    fontFamily: FONT_SANS,
    fontSize: 13.5,
    fontWeight: '600',
    color: '#A16207',
    textDecorationLine: 'underline',
  },

  // Step 3: Verify Email
  verifyWrap: {
    width: '100%',
    maxWidth: 440,
    alignItems: 'center',
  },
  verifyIconCircle: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: '#FEF9C3',
    borderWidth: 1,
    borderColor: '#FDE047',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  verifyHeading: {
    fontFamily: FONT_SANS,
    fontSize: 24,
    fontWeight: '600',
    color: '#18181B',
    letterSpacing: -0.5,
    textAlign: 'center',
    marginBottom: 10,
  },
  verifySub: {
    fontFamily: FONT_SANS,
    fontSize: 14.5,
    lineHeight: 22,
    color: '#52525B',
    textAlign: 'center',
    marginBottom: 10,
  },

  // Login Card
  loginCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E4E4E7',
    padding: 28,
  },
  loginHeading: {
    fontFamily: FONT_SANS,
    fontSize: 26,
    fontWeight: '600',
    color: '#18181B',
    letterSpacing: -0.6,
    textAlign: 'center',
    marginBottom: 6,
  },
  loginSub: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    color: '#62646A',
    textAlign: 'center',
    marginBottom: 26,
  },
});