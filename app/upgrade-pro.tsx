// app/upgrade-pro.tsx (Pro Plans & Ads Boost — Subscribe & Pay, Auto-Record Billing Invoice, View Status in Billing)
import { router, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { supabase } from '../lib/supabase';
import { useTheme } from '../theme';

const PROFILE_CACHE_KEY = '5min_provider_profile_cache_v5';
const ADS_CACHE_KEY = '5min_cache_active_ads_v1';

const clearLocalCaches = () => {
  const g = global as any;
  if (g.CatDoesStore) {
    delete g.CatDoesStore[PROFILE_CACHE_KEY];
    delete g.CatDoesStore[ADS_CACHE_KEY];
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(PROFILE_CACHE_KEY);
      window.localStorage.removeItem(ADS_CACHE_KEY);
    } catch {}
  }
};

const saveSubscriptionInvoiceRecord = async (
  userId: string,
  planType: 'monthly' | 'yearly',
  amount: number,
  expiresAtIso: string
) => {
  const now = new Date();
  const invoiceId = `INV-PRO-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-${Math.floor(
    1000 + Math.random() * 9000
  )}`;
  const dateStr = now.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const serviceLabel =
    planType === 'yearly'
      ? '5minute Pro Plan Subscription (Yearly · 365 Days)'
      : '5minute Pro Plan Subscription (Monthly · 30 Days)';

  const invoiceObj = {
    id: invoiceId,
    date: dateStr,
    created_at: now.toISOString(),
    type: 'Subscription Receipt',
    service: serviceLabel,
    order: `SUB-${planType.toUpperCase()}`,
    currency: 'MYR',
    total: amount.toFixed(2),
    isSubscriptionInvoice: true,
    plan: planType,
    expires_at: expiresAtIso,
  };

  // 1. Save locally per user so Billing History & Ongoing Payments always display it immediately
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      const storageKey = `5min_sub_invoices_${userId}`;
      const existingRaw = window.localStorage.getItem(storageKey);
      const existingList = existingRaw ? JSON.parse(existingRaw) : [];
      window.localStorage.setItem(storageKey, JSON.stringify([invoiceObj, ...existingList]));
    } catch {}
  }

  // 2. Persist in Supabase orders table for cross-device billing sync
  try {
    await supabase.from('orders').insert([
      {
        buyer_id: userId,
        seller_id: userId,
        total_price: amount,
        status: 'completed',
        notes: `${invoiceId} | ${serviceLabel}`,
      },
    ]);
  } catch {}
};

export default function UpgradeProScreen() {
  const navigation = useNavigation();
  const { colors, isDark } = useTheme();

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [selectedBilling, setSelectedBilling] = useState<'monthly' | 'yearly'>('monthly');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    async function loadSubscriptionStatus() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) {
          setLoading(false);
          return;
        }
        setUserId(session.user.id);
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .maybeSingle();

        if (data) setProfile(data);
      } catch (err: any) {
        console.error('Load subscription error:', err.message);
      } finally {
        setLoading(false);
      }
    }
    loadSubscriptionStatus();
  }, []);

  const handleSafeBack = () => {
    if (navigation.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/two');
    }
  };

  // Subscribe & Pay -> Activates Pro Plan + Logs Payment Receipt to Billing
  const handleSubscribeAndPay = async () => {
    if (!userId) {
      showToast('error', 'Please sign in first to subscribe.');
      return;
    }
    setProcessing(true);
    try {
      const days = selectedBilling === 'yearly' ? 365 : 30;
      const amount = selectedBilling === 'yearly' ? 468 : 49;
      const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

      const { error } = await supabase
        .from('profiles')
        .update({
          is_subscribed: true,
          subscription_plan: selectedBilling,
          subscription_expires_at: expiresAt,
        })
        .eq('id', userId);

      if (error) {
        const { error: fallbackErr } = await supabase
          .from('profiles')
          .update({ is_subscribed: true })
          .eq('id', userId);
        if (fallbackErr) throw fallbackErr;
      }

      await saveSubscriptionInvoiceRecord(userId, selectedBilling, amount, expiresAt);
      clearLocalCaches();

      setProfile((prev: any) => ({
        ...(prev || {}),
        is_subscribed: true,
        subscription_plan: selectedBilling,
        subscription_expires_at: expiresAt,
      }));

      showToast(
        'success',
        `✓ Payment successful (MYR ${amount})! Pro Plan activated (${days} days). Receipt added to Billing.`
      );
    } catch (err: any) {
      showToast('error', `Subscription failed: ${err.message}`);
    } finally {
      setProcessing(false);
    }
  };

  const isPro = !!profile?.is_subscribed;
  const hairline = isDark ? colors.border : '#EFEFEF';
  const primaryText = isDark ? colors.text : '#222325';
  const secondaryText = isDark ? colors.textSecondary : '#62646A';

  if (loading) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: isDark ? colors.bg : '#FFFFFF' }]}>
        <ActivityIndicator size="large" color={colors.brand} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? colors.bg : '#F7F7F7' }]}>
      <View
        style={[
          styles.header,
          {
            backgroundColor: isDark ? colors.surface : '#FFFFFF',
            borderBottomColor: hairline,
          },
        ]}
      >
        <TouchableOpacity onPress={handleSafeBack} style={styles.backBtn}>
          <Text style={[styles.backTxt, { color: primaryText }]}>← Back</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: primaryText }]}>Pro Plans & Ads Boost</Text>
        <View style={{ width: 60 }} />
      </View>

      {toast && (
        <View
          style={[
            styles.toastBar,
            { backgroundColor: toast.type === 'success' ? colors.successSoft : colors.dangerSoft },
          ]}
        >
          <Text
            style={[
              styles.toastTxt,
              { color: toast.type === 'success' ? colors.success : colors.danger },
            ]}
          >
            {toast.text}
          </Text>
        </View>
      )}

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollBody}>
        {/* CURRENT PLAN OVERVIEW */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: isPro ? '#FDCB02' : colors.border,
              borderWidth: isPro ? 1.5 : 1,
            },
          ]}
        >
          <View style={styles.planStatusHeader}>
            <View>
              <Text style={[styles.planOverline, { color: colors.textMuted }]}>MEMBERSHIP TIER</Text>
              <Text style={[styles.planNameTitle, { color: primaryText }]}>
                {isPro ? '👑 5minute Pro Plan' : 'Free Plan'}
              </Text>
            </View>

            <View
              style={[
                styles.statusBadge,
                { backgroundColor: isPro ? '#18181B' : colors.surfaceMuted },
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeTxt,
                  { color: isPro ? '#FDCB02' : secondaryText },
                ]}
              >
                {isPro ? 'SUBSCRIBED' : 'FREE'}
              </Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: hairline }]} />

          <Text style={[styles.sectionSubTitle, { color: primaryText }]}>
            What You Unlock with 5minute Pro:
          </Text>
          <View style={{ gap: 8 }}>
            <Text style={[styles.benefitRow, { color: primaryText }]}>
              ✓ Show direct WhatsApp button & phone contact on your Public Profile
            </Text>
            <Text style={[styles.benefitRow, { color: primaryText }]}>
              ✓ Display Photos of Past Work gallery (with 5minute. watermark protection)
            </Text>
            <Text style={[styles.benefitRow, { color: primaryText }]}>
              ✓ Display Website, Facebook, Instagram, TikTok & Work Video links
            </Text>
            <Text style={[styles.benefitRow, { color: primaryText }]}>
              ✓ Eligible for Official Business License Verification badge
            </Text>
          </View>
        </View>

        {/* SUBSCRIPTION SELECTION & PAYMENT */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionSubTitle, { color: primaryText }]}>
            {isPro ? 'Extend or Upgrade Your Pro Plan' : 'Choose a Pro Subscription Plan'}
          </Text>
          <Text style={[styles.helperDesc, { color: secondaryText }]}>
            After payment, your invoice receipt, remaining days countdown, and cancellation option will be available in Profile → Billing and payments.
          </Text>

          <View style={styles.billingToggleRow}>
            <TouchableOpacity
              activeOpacity={0.85}
              style={[
                styles.billingOptionCard,
                {
                  backgroundColor:
                    selectedBilling === 'monthly' ? colors.brandSoft : colors.surfaceMuted,
                  borderColor: selectedBilling === 'monthly' ? '#FDCB02' : colors.border,
                },
              ]}
              onPress={() => setSelectedBilling('monthly')}
            >
              <Text style={[styles.billingTitle, { color: primaryText }]}>Monthly Pro</Text>
              <Text style={[styles.billingPrice, { color: primaryText }]}>MYR 49 / mo</Text>
              <Text style={[styles.billingNote, { color: secondaryText }]}>30 days access</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              style={[
                styles.billingOptionCard,
                {
                  backgroundColor:
                    selectedBilling === 'yearly' ? colors.brandSoft : colors.surfaceMuted,
                  borderColor: selectedBilling === 'yearly' ? '#FDCB02' : colors.border,
                },
              ]}
              onPress={() => setSelectedBilling('yearly')}
            >
              <View style={styles.saveTag}>
                <Text style={styles.saveTagTxt}>SAVE 20%</Text>
              </View>
              <Text style={[styles.billingTitle, { color: primaryText }]}>Yearly Pro</Text>
              <Text style={[styles.billingPrice, { color: primaryText }]}>MYR 468 / yr</Text>
              <Text style={[styles.billingNote, { color: secondaryText }]}>365 days · MYR 39/mo</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            activeOpacity={0.9}
            disabled={processing}
            style={styles.upgradeBtn}
            onPress={handleSubscribeAndPay}
          >
            {processing ? (
              <ActivityIndicator color="#18181B" />
            ) : (
              <Text style={styles.upgradeBtnTxt}>
                {isPro
                  ? `Renew / Add ${selectedBilling === 'yearly' ? '365 Days (MYR 468)' : '30 Days (MYR 49)'}`
                  : `Subscribe & Pay (${selectedBilling === 'yearly' ? 'MYR 468 / yr' : 'MYR 49 / mo'})`}
              </Text>
            )}
          </TouchableOpacity>

          {isPro && (
            <TouchableOpacity
              activeOpacity={0.85}
              style={[
                styles.goBillingBtn,
                { backgroundColor: colors.surfaceMuted, borderColor: colors.borderStrong },
              ]}
              onPress={() => router.replace('/(tabs)/two')}
            >
              <Text style={[styles.goBillingBtnTxt, { color: primaryText }]}>
                View Status, Days Left & Cancel in Billing →
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  backBtn: { paddingVertical: 4, minWidth: 60 },
  backTxt: { fontSize: 15, fontWeight: '700' },
  headerTitle: { fontSize: 17, fontWeight: '800', letterSpacing: -0.2 },

  toastBar: { padding: 12, alignItems: 'center' },
  toastTxt: { fontSize: 13, fontWeight: '800', textAlign: 'center' },

  scrollBody: { padding: 18, paddingBottom: 120 },
  card: {
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
  },
  planStatusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  planOverline: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5, marginBottom: 4 },
  planNameTitle: { fontSize: 20, fontWeight: '800' },
  statusBadge: { paddingHorizontal: 11, paddingVertical: 5, borderRadius: 999 },
  statusBadgeTxt: { fontSize: 11, fontWeight: '800', letterSpacing: 0.4 },
  divider: { height: 1, marginVertical: 16 },

  sectionSubTitle: { fontSize: 15, fontWeight: '800', marginBottom: 10 },
  benefitRow: { fontSize: 13, lineHeight: 20, fontWeight: '500' },
  helperDesc: { fontSize: 13, lineHeight: 20, marginBottom: 16 },

  billingToggleRow: { flexDirection: 'row', gap: 12, marginBottom: 18 },
  billingOptionCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1.5,
    padding: 16,
    position: 'relative',
  },
  saveTag: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: '#18181B',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  saveTagTxt: { color: '#FDCB02', fontSize: 9, fontWeight: '800' },
  billingTitle: { fontSize: 13, fontWeight: '700', marginBottom: 4 },
  billingPrice: { fontSize: 18, fontWeight: '900', marginBottom: 2 },
  billingNote: { fontSize: 11 },

  upgradeBtn: {
    backgroundColor: '#FDCB02',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  upgradeBtnTxt: { fontSize: 15, fontWeight: '800', color: '#18181B' },

  goBillingBtn: {
    marginTop: 12,
    paddingVertical: 13,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  goBillingBtnTxt: {
    fontSize: 13,
    fontWeight: '700',
  },
});