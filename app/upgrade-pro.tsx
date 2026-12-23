// app/upgrade-pro.tsx (Full-Width Edge-to-Edge + Pro Subscription Only; Ads Boost moved to Ads Manager)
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
  useWindowDimensions,
  View,
} from 'react-native';
import { supabase } from '../lib/supabase';
import { useTheme } from '../theme';

const PROFILE_CACHE_KEY = '5min_provider_profile_cache_v5';

const clearLocalCaches = () => {
  const g = global as any;
  if (g.CatDoesStore) {
    delete g.CatDoesStore[PROFILE_CACHE_KEY];
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(PROFILE_CACHE_KEY);
    } catch {}
  }
};

const saveBillingInvoiceRecord = async (
  userId: string,
  docType: string,
  serviceLabel: string,
  orderCode: string,
  amount: number,
  extraMeta: Record<string, any> = {}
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

  const invoiceObj = {
    id: invoiceId,
    date: dateStr,
    created_at: now.toISOString(),
    type: docType,
    service: serviceLabel,
    order: orderCode,
    currency: 'MYR',
    total: amount.toFixed(2),
    isSubscriptionInvoice: true,
    ...extraMeta,
  };

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      const storageKey = `5min_sub_invoices_${userId}`;
      const existingRaw = window.localStorage.getItem(storageKey);
      const existingList = existingRaw ? JSON.parse(existingRaw) : [];
      window.localStorage.setItem(storageKey, JSON.stringify([invoiceObj, ...existingList]));
    } catch {}
  }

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
  const { width } = useWindowDimensions();
  const isWide = width >= 768;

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

        if (data) {
          setProfile(data);

          if (data.is_subscribed && Platform.OS === 'web' && typeof window !== 'undefined') {
            try {
              const storageKey = `5min_sub_invoices_${session.user.id}`;
              const existingRaw = window.localStorage.getItem(storageKey);
              const existingList = existingRaw ? JSON.parse(existingRaw) : [];
              if (!Array.isArray(existingList) || existingList.length === 0) {
                const planType = data.subscription_plan === 'yearly' ? 'yearly' : 'monthly';
                const amt = planType === 'yearly' ? 468 : 49;
                const seedInv = {
                  id: `INV-PRO-ACTIVE-${String(session.user.id).slice(0, 6).toUpperCase()}`,
                  date: new Date().toLocaleDateString('en-GB', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  }),
                  type: 'Subscription Receipt',
                  service:
                    planType === 'yearly'
                      ? '5minute Pro Plan Subscription (Yearly · 365 Days)'
                      : '5minute Pro Plan Subscription (Monthly · 30 Days)',
                  order: `SUB-${planType.toUpperCase()}`,
                  currency: 'MYR',
                  total: amt.toFixed(2),
                  isSubscriptionInvoice: true,
                };
                window.localStorage.setItem(storageKey, JSON.stringify([seedInv]));
              }
            } catch {}
          }
        }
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

  const handleGoToBilling = () => {
    const g = global as any;
    if (g.CatDoesStore) {
      g.CatDoesStore.activeView = 'billing_payments';
      if (Array.isArray(g.CatDoesStore.viewListeners)) {
        g.CatDoesStore.viewListeners.forEach((fn: any) => fn('billing_payments'));
      }
    }
    router.navigate({
      pathname: '/(tabs)/two',
      params: { openView: 'billing_payments', t: String(Date.now()) },
    });
  };

  const handleSubscribeAndPay = async () => {
    if (!userId) {
      showToast('error', 'Please sign in first.');
      return;
    }
    setProcessing(true);
    try {
      const days = selectedBilling === 'yearly' ? 365 : 30;
      const amount = selectedBilling === 'yearly' ? 468 : 49;
      const currentExpMs =
        profile?.is_subscribed && profile?.subscription_expires_at
          ? Math.max(Date.now(), new Date(profile.subscription_expires_at).getTime())
          : Date.now();
      const expiresAt = new Date(currentExpMs + days * 24 * 60 * 60 * 1000).toISOString();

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

      const serviceLabel =
        selectedBilling === 'yearly'
          ? '5minute Pro Plan Subscription (Yearly · 365 Days)'
          : '5minute Pro Plan Subscription (Monthly · 30 Days)';

      await saveBillingInvoiceRecord(
        userId,
        'Subscription Receipt',
        serviceLabel,
        `SUB-${selectedBilling.toUpperCase()}`,
        amount,
        { plan: selectedBilling, expires_at: expiresAt }
      );
      clearLocalCaches();

      setProfile((prev: any) => ({
        ...(prev || {}),
        is_subscribed: true,
        subscription_plan: selectedBilling,
        subscription_expires_at: expiresAt,
      }));

      showToast('success', `Pro activated (+${days} days). Receipt saved in Billing.`);
    } catch (err: any) {
      showToast('error', `Failed: ${err.message}`);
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
      <SafeAreaView style={[styles.center, { backgroundColor: isDark ? colors.bg : '#F7F7F7' }]}>
        <ActivityIndicator size="large" color={colors.brand} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? colors.bg : '#F7F7F7' }]}>
      {/* Full-Width Top Navigation */}
      <View
        style={[
          styles.topBar,
          {
            backgroundColor: isDark ? colors.surface : '#FFFFFF',
            borderBottomColor: hairline,
          },
        ]}
      >
        <TouchableOpacity onPress={handleSafeBack} style={styles.backBtn}>
          <Text style={[styles.backTxt, { color: primaryText }]}>← Back</Text>
        </TouchableOpacity>
        <Text style={[styles.topBarTitle, { color: primaryText }]}>Pro Subscription</Text>
        <View style={{ width: 56 }} />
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

      {/* Full-Width Edge-to-Edge Scroll Container */}
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollBody}>
        <View style={styles.fullWidthContainer}>
          {/* 1. COMPARE PLANS */}
          <Text style={[styles.stepLabel, { color: secondaryText }]}>1. COMPARE PLANS</Text>
          <View style={[styles.compareGrid, isWide && styles.compareGridRow]}>
            {/* Free Plan Card */}
            <View
              style={[
                styles.planCard,
                isWide && { flex: 1 },
                {
                  backgroundColor: colors.surface,
                  borderColor: !isPro ? '#222325' : hairline,
                },
              ]}
            >
              <View style={styles.planTopRow}>
                <Text style={[styles.planName, { color: primaryText }]}>Free Plan</Text>
                <View style={[styles.pillBadge, { backgroundColor: isDark ? '#27272C' : '#F1F2F4' }]}>
                  <Text style={[styles.pillBadgeTxt, { color: secondaryText }]}>
                    {!isPro ? 'CURRENT' : 'BASIC'}
                  </Text>
                </View>
              </View>
              <Text style={[styles.planPriceBig, { color: primaryText }]}>MYR 0</Text>

              <View style={styles.checkList}>
                <Text style={[styles.checkItem, { color: secondaryText }]}>✓ Basic Profile & Areas</Text>
                <Text style={[styles.checkItem, { color: secondaryText }]}>✓ Sell Fixed Packages</Text>
                <Text style={[styles.checkItem, { color: secondaryText }]}>✓ In-App Chat Only</Text>
                <Text style={[styles.crossItem, { color: colors.textMuted }]}>✕ No WhatsApp / Phone</Text>
                <Text style={[styles.crossItem, { color: colors.textMuted }]}>✕ No Work Photos / Links</Text>
              </View>
            </View>

            {/* Pro Plan Card */}
            <View
              style={[
                styles.planCard,
                isWide && { flex: 1 },
                {
                  backgroundColor: isDark ? '#222017' : '#FFFDF5',
                  borderColor: '#FDCB02',
                  borderWidth: 1.5,
                },
              ]}
            >
              <View style={styles.planTopRow}>
                <Text style={[styles.planName, { color: primaryText }]}>👑 Pro Plan</Text>
                <View style={[styles.pillBadge, { backgroundColor: '#18181B' }]}>
                  <Text style={[styles.pillBadgeTxt, { color: '#FDCB02' }]}>
                    {isPro ? 'ACTIVE' : 'RECOMMENDED'}
                  </Text>
                </View>
              </View>
              <Text style={[styles.planPriceBig, { color: primaryText }]}>
                MYR 49 <Text style={[styles.planPriceUnit, { color: secondaryText }]}>/ mo</Text>
              </Text>

              <View style={styles.checkList}>
                <Text style={[styles.checkItemBold, { color: primaryText }]}>✓ Direct WhatsApp Button</Text>
                <Text style={[styles.checkItemBold, { color: primaryText }]}>✓ Past Work Photo Gallery</Text>
                <Text style={[styles.checkItemBold, { color: primaryText }]}>✓ Social & Video Links</Text>
                <Text style={[styles.checkItemBold, { color: primaryText }]}>✓ Verified License Badge</Text>
                <Text style={[styles.checkItem, { color: secondaryText }]}>✓ Everything in Free Plan</Text>
              </View>
            </View>
          </View>

          {/* 2. SUBSCRIBE TO PRO */}
          <Text style={[styles.stepLabel, { color: secondaryText }]}>2. SUBSCRIBE TO PRO</Text>
          <View
            style={[
              styles.sectionBox,
              { backgroundColor: colors.surface, borderColor: hairline },
            ]}
          >
            <View style={styles.cycleRow}>
              <TouchableOpacity
                activeOpacity={0.85}
                style={[
                  styles.cycleCard,
                  {
                    backgroundColor:
                      selectedBilling === 'monthly'
                        ? isDark
                          ? '#262317'
                          : '#FFFDF5'
                        : isDark
                        ? colors.surfaceElevated
                        : '#F9FAFB',
                    borderColor: selectedBilling === 'monthly' ? '#FDCB02' : colors.border,
                  },
                ]}
                onPress={() => setSelectedBilling('monthly')}
              >
                <Text style={[styles.cycleTitle, { color: primaryText }]}>Monthly</Text>
                <Text style={[styles.cyclePrice, { color: primaryText }]}>MYR 49</Text>
                <Text style={[styles.cycleSub, { color: secondaryText }]}>30 days</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                style={[
                  styles.cycleCard,
                  {
                    backgroundColor:
                      selectedBilling === 'yearly'
                        ? isDark
                          ? '#262317'
                          : '#FFFDF5'
                        : isDark
                        ? colors.surfaceElevated
                        : '#F9FAFB',
                    borderColor: selectedBilling === 'yearly' ? '#FDCB02' : colors.border,
                  },
                ]}
                onPress={() => setSelectedBilling('yearly')}
              >
                <View style={styles.saveTag}>
                  <Text style={styles.saveTagTxt}>SAVE 20%</Text>
                </View>
                <Text style={[styles.cycleTitle, { color: primaryText }]}>Yearly</Text>
                <Text style={[styles.cyclePrice, { color: primaryText }]}>MYR 468</Text>
                <Text style={[styles.cycleSub, { color: secondaryText }]}>365 days (MYR 39/mo)</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              activeOpacity={0.9}
              disabled={processing}
              style={styles.goldCtaBtn}
              onPress={handleSubscribeAndPay}
            >
              {processing ? (
                <ActivityIndicator color="#18181B" />
              ) : (
                <Text style={styles.goldCtaTxt}>
                  {isPro
                    ? `Extend Pro (+${selectedBilling === 'yearly' ? '365d · MYR 468' : '30d · MYR 49'})`
                    : `Subscribe Now · ${selectedBilling === 'yearly' ? 'MYR 468' : 'MYR 49'}`}
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.75}
              style={styles.billingTextLink}
              onPress={handleGoToBilling}
            >
              <Text style={[styles.billingTextLinkTxt, { color: secondaryText }]}>
                Manage in Billing →
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  backBtn: { paddingVertical: 4, minWidth: 56 },
  backTxt: { fontSize: 15, fontWeight: '600' },
  topBarTitle: { fontSize: 17, fontWeight: '800', letterSpacing: -0.2 },

  toastBar: { paddingHorizontal: 16, paddingVertical: 11, alignItems: 'center' },
  toastTxt: { fontSize: 13, fontWeight: '700', textAlign: 'center' },

  scrollBody: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 130 },
  fullWidthContainer: { width: '100%' },

  stepLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 8,
    marginLeft: 2,
  },

  compareGrid: { gap: 14, marginBottom: 22 },
  compareGridRow: { flexDirection: 'row' },
  planCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 18,
  },
  planTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  planName: { fontSize: 17, fontWeight: '800' },
  pillBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  pillBadgeTxt: { fontSize: 9, fontWeight: '800', letterSpacing: 0.4 },
  planPriceBig: { fontSize: 24, fontWeight: '900', marginBottom: 12 },
  planPriceUnit: { fontSize: 13, fontWeight: '500' },
  checkList: { gap: 6 },
  checkItem: { fontSize: 13, lineHeight: 19 },
  checkItemBold: { fontSize: 13, lineHeight: 19, fontWeight: '600' },
  crossItem: { fontSize: 12, lineHeight: 19 },

  sectionBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 18,
    marginBottom: 22,
  },
  cycleRow: { flexDirection: 'row', gap: 12, marginBottom: 14 },
  cycleCard: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1.5,
    padding: 14,
    position: 'relative',
  },
  saveTag: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#18181B',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  saveTagTxt: { color: '#FDCB02', fontSize: 9, fontWeight: '800' },
  cycleTitle: { fontSize: 13, fontWeight: '600', marginBottom: 3 },
  cyclePrice: { fontSize: 20, fontWeight: '800', marginBottom: 2 },
  cycleSub: { fontSize: 11 },

  goldCtaBtn: {
    backgroundColor: '#FDCB02',
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  goldCtaTxt: { fontSize: 14, fontWeight: '800', color: '#18181B' },

  billingTextLink: {
    marginTop: 12,
    alignItems: 'center',
    paddingVertical: 4,
  },
  billingTextLinkTxt: {
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
});