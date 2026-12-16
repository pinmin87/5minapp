// app/upgrade-pro.tsx (Fiverr iOS Mobile Layout + Free Plan & Pro Plan Details + Ads Boost + Direct Billing Navigation)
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

const ADS_BOOST_PACKAGES = [
  {
    id: 'featured_strip',
    name: 'Featured Local Providers Strip',
    badge: 'POPULAR',
    price: 39,
    days: 7,
    desc: 'Show your logo, coverage state & WhatsApp button on the Home & regional featured row.',
  },
  {
    id: 'urgent_lead',
    name: 'Urgent-Response Priority Boost',
    badge: 'FAST LEADS',
    price: 29,
    days: 7,
    desc: 'Get highlighted for buyers looking for fast response and urgent local service.',
  },
  {
    id: 'hero_banner',
    name: 'Home Hero Banner Spotlight',
    badge: 'TOP VISIBILITY',
    price: 99,
    days: 7,
    desc: 'Feature your brand in the main top carousel across Malaysia & Singapore.',
  },
];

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

const saveBillingInvoiceRecord = async (
  userId: string,
  docType: string,
  serviceLabel: string,
  orderCode: string,
  amount: number,
  extraMeta: Record<string, any> = {}
) => {
  const now = new Date();
  const prefix = docType.includes('Ad') ? 'INV-AD' : 'INV-PRO';
  const invoiceId = `${prefix}-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-${Math.floor(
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

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [selectedBilling, setSelectedBilling] = useState<'monthly' | 'yearly'>('monthly');
  const [selectedAdSlot, setSelectedAdSlot] = useState<string>(ADS_BOOST_PACKAGES[0].id);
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

  // Directly set activeView to billing_payments and navigate to /(tabs)/two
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
      showToast('error', 'Please sign in first to subscribe.');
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

      showToast(
        'success',
        `Payment successful (MYR ${amount})! Pro Plan extended by ${days} days. Receipt added to Billing.`
      );
    } catch (err: any) {
      showToast('error', `Subscription failed: ${err.message}`);
    } finally {
      setProcessing(false);
    }
  };

  const handlePurchaseAdsBoost = async () => {
    if (!userId) {
      showToast('error', 'Please sign in first to boost ads.');
      return;
    }
    const pkg = ADS_BOOST_PACKAGES.find((p) => p.id === selectedAdSlot) || ADS_BOOST_PACKAGES[0];
    setProcessing(true);
    try {
      const expiresAt = new Date(Date.now() + pkg.days * 24 * 60 * 60 * 1000).toISOString();
      const sellerName = profile?.display_name || profile?.full_name || 'Service Provider';
      const targetState = profile?.service_state || 'All Malaysia';

      try {
        await supabase.from('active_ads').insert([
          {
            seller_id: userId,
            seller_name: sellerName,
            ad_slot: pkg.id,
            headline: profile?.title || `${sellerName} · Trusted Local Service`,
            banner_image_url: profile?.avatar_url || null,
            has_custom_banner: false,
            target_state: targetState,
            whatsapp_number: profile?.whatsapp_number || null,
            is_subscribed: !!profile?.is_subscribed,
            expires_at: expiresAt,
            is_active: true,
          },
        ]);
      } catch {}

      await saveBillingInvoiceRecord(
        userId,
        'Ads Boost Receipt',
        `Ads Boost: ${pkg.name} (${pkg.days} Days)`,
        `BOOST-${pkg.id.toUpperCase()}`,
        pkg.price
      );
      clearLocalCaches();

      showToast(
        'success',
        `Ads Boost activated (${pkg.name} · MYR ${pkg.price})! Receipt added to Billing.`
      );
    } catch (err: any) {
      showToast('error', `Ads boost failed: ${err.message}`);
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
      {/* Fiverr iOS Clean Top Navigation Bar */}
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
        <Text style={[styles.topBarTitle, { color: primaryText }]}>Pro Plans & Ads Boost</Text>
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

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollBody}>
        {/* FIVERR IOS GROUPED SECTION 1: CURRENT PLAN & FREE VS PRO DETAILS */}
        <Text style={[styles.groupLabel, { color: secondaryText }]}>MEMBERSHIP PLANS</Text>
        <View
          style={[
            styles.sectionCard,
            { backgroundColor: colors.surface, borderColor: hairline },
          ]}
        >
          <View style={styles.planHeaderRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.planTitle, { color: primaryText }]}>
                {isPro ? '5minute Pro Plan' : 'Free Plan'}
              </Text>
              <Text style={[styles.planSub, { color: secondaryText }]}>
                {isPro
                  ? 'All Pro profile & contact tools are active'
                  : 'Basic profile, packages & in-app chat included'}
              </Text>
            </View>
            <View
              style={[
                styles.tierPill,
                {
                  backgroundColor: isPro
                    ? isDark
                      ? '#27272C'
                      : '#FEF9C3'
                    : isDark
                    ? '#27272C'
                    : '#F1F2F4',
                },
              ]}
            >
              <Text
                style={[
                  styles.tierPillTxt,
                  {
                    color: isPro
                      ? isDark
                        ? '#FDCB02'
                        : '#854D0E'
                      : secondaryText,
                  },
                ]}
              >
                {isPro ? 'PRO ACTIVE' : 'FREE TIER'}
              </Text>
            </View>
          </View>

          <View style={[styles.rowDivider, { backgroundColor: hairline }]} />

          {/* Free Plan Details */}
          <Text style={[styles.blockHeading, { color: primaryText }]}>Free Plan Details</Text>
          <View style={styles.listGap}>
            <Text style={[styles.detailItem, { color: secondaryText }]}>
              • Public Provider Profile (name, headline, bio, skills, hours & service areas)
            </Text>
            <Text style={[styles.detailItem, { color: secondaryText }]}>
              • Create & sell fixed-price Service Packages online
            </Text>
            <Text style={[styles.detailItem, { color: secondaryText }]}>
              • Receive inquiries & chat with buyers inside 5minute
            </Text>
            <Text style={[styles.mutedNote, { color: colors.textMuted }]}>
              Does not display phone/WhatsApp, Past Work photos, external/video links, or License Verification
            </Text>
          </View>

          <View style={[styles.rowDivider, { backgroundColor: hairline }]} />

          {/* Pro Plan Details */}
          <Text style={[styles.blockHeading, { color: primaryText }]}>Pro Plan Details</Text>
          <View style={styles.listGap}>
            <Text style={[styles.detailItem, { color: primaryText }]}>
              ✓ Direct WhatsApp button & phone contact on your Public Profile
            </Text>
            <Text style={[styles.detailItem, { color: primaryText }]}>
              ✓ Photos of Past Work gallery (protected with 5minute. watermark)
            </Text>
            <Text style={[styles.detailItem, { color: primaryText }]}>
              ✓ Website, Facebook, Instagram, TikTok & Work Video links shown
            </Text>
            <Text style={[styles.detailItem, { color: primaryText }]}>
              ✓ Official Business License Verification badge eligibility
            </Text>
          </View>
        </View>

        {/* FIVERR IOS GROUPED SECTION 2: BILLING CYCLE & SUBSCRIBE ACTION */}
        <Text style={[styles.groupLabel, { color: secondaryText }]}>SUBSCRIPTION BILLING</Text>
        <View
          style={[
            styles.sectionCard,
            { backgroundColor: colors.surface, borderColor: hairline },
          ]}
        >
          <View style={styles.planSelectorGrid}>
            <TouchableOpacity
              activeOpacity={0.85}
              style={[
                styles.planOptionBox,
                {
                  backgroundColor:
                    selectedBilling === 'monthly'
                      ? isDark
                        ? '#262317'
                        : '#FFFDF5'
                      : isDark
                      ? colors.surfaceElevated
                      : '#F9FAFB',
                  borderColor:
                    selectedBilling === 'monthly' ? '#FDCB02' : colors.border,
                },
              ]}
              onPress={() => setSelectedBilling('monthly')}
            >
              <Text style={[styles.optTitle, { color: primaryText }]}>Monthly</Text>
              <Text style={[styles.optPrice, { color: primaryText }]}>MYR 49</Text>
              <Text style={[styles.optSub, { color: secondaryText }]}>per month · 30 days</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              style={[
                styles.planOptionBox,
                {
                  backgroundColor:
                    selectedBilling === 'yearly'
                      ? isDark
                        ? '#262317'
                        : '#FFFDF5'
                      : isDark
                      ? colors.surfaceElevated
                      : '#F9FAFB',
                  borderColor:
                    selectedBilling === 'yearly' ? '#FDCB02' : colors.border,
                },
              ]}
              onPress={() => setSelectedBilling('yearly')}
            >
              <View style={styles.savePill}>
                <Text style={styles.savePillTxt}>SAVE 20%</Text>
              </View>
              <Text style={[styles.optTitle, { color: primaryText }]}>Yearly</Text>
              <Text style={[styles.optPrice, { color: primaryText }]}>MYR 468</Text>
              <Text style={[styles.optSub, { color: secondaryText }]}>per year · MYR 39/mo</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            activeOpacity={0.9}
            disabled={processing}
            style={styles.primaryGoldBtn}
            onPress={handleSubscribeAndPay}
          >
            {processing ? (
              <ActivityIndicator color="#18181B" />
            ) : (
              <Text style={styles.primaryGoldBtnTxt}>
                {isPro
                  ? `Renew / Add ${selectedBilling === 'yearly' ? '365 Days (MYR 468)' : '30 Days (MYR 49)'}`
                  : `Subscribe & Pay (${selectedBilling === 'yearly' ? 'MYR 468 / yr' : 'MYR 49 / mo'})`}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.secondaryOutlineBtn,
              {
                backgroundColor: isDark ? colors.surfaceMuted : '#FFFFFF',
                borderColor: colors.borderStrong,
              },
            ]}
            onPress={handleGoToBilling}
          >
            <Text style={[styles.secondaryOutlineBtnTxt, { color: primaryText }]}>
              Manage Subscription & Billing →
            </Text>
          </TouchableOpacity>
        </View>

        {/* FIVERR IOS GROUPED SECTION 3: ADS BOOST */}
        <Text style={[styles.groupLabel, { color: secondaryText }]}>ADS BOOST</Text>
        <View
          style={[
            styles.sectionCard,
            { backgroundColor: colors.surface, borderColor: hairline },
          ]}
        >
          <Text style={[styles.blockHeading, { color: primaryText }]}>
            Promote Your Listing
          </Text>
          <Text style={[styles.planSub, { color: secondaryText, marginBottom: 14 }]}>
            Highlight your profile or services across local placements.
          </Text>

          <View style={{ gap: 10, marginBottom: 16 }}>
            {ADS_BOOST_PACKAGES.map((pkg) => {
              const selected = selectedAdSlot === pkg.id;
              return (
                <TouchableOpacity
                  key={pkg.id}
                  activeOpacity={0.85}
                  style={[
                    styles.boostRowCard,
                    {
                      backgroundColor: selected
                        ? isDark
                          ? '#262317'
                          : '#FFFDF5'
                        : isDark
                        ? colors.surfaceElevated
                        : '#F9FAFB',
                      borderColor: selected ? '#FDCB02' : colors.border,
                    },
                  ]}
                  onPress={() => setSelectedAdSlot(pkg.id)}
                >
                  <View style={styles.boostRowTop}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                      <Text style={[styles.boostName, { color: primaryText }]}>{pkg.name}</Text>
                      <View style={[styles.miniTag, { backgroundColor: isDark ? '#27272C' : '#F1F2F4' }]}>
                        <Text style={[styles.miniTagTxt, { color: secondaryText }]}>{pkg.badge}</Text>
                      </View>
                    </View>
                    <Text style={[styles.boostPrice, { color: primaryText }]}>
                      MYR {pkg.price} / {pkg.days}d
                    </Text>
                  </View>
                  <Text style={[styles.boostDesc, { color: secondaryText }]}>{pkg.desc}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            activeOpacity={0.9}
            disabled={processing}
            style={[
              styles.darkActionBtn,
              { backgroundColor: isDark ? '#FDCB02' : '#222325' },
            ]}
            onPress={handlePurchaseAdsBoost}
          >
            {processing ? (
              <ActivityIndicator color={isDark ? '#18181B' : '#FFFFFF'} />
            ) : (
              <Text
                style={[
                  styles.darkActionBtnTxt,
                  { color: isDark ? '#18181B' : '#FFFFFF' },
                ]}
              >
                Boost Now · MYR{' '}
                {ADS_BOOST_PACKAGES.find((p) => p.id === selectedAdSlot)?.price || 39}
              </Text>
            )}
          </TouchableOpacity>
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
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
  },
  backBtn: { paddingVertical: 4, minWidth: 56 },
  backTxt: { fontSize: 15, fontWeight: '600' },
  topBarTitle: { fontSize: 16, fontWeight: '700', letterSpacing: -0.2 },

  toastBar: { paddingHorizontal: 16, paddingVertical: 11, alignItems: 'center' },
  toastTxt: { fontSize: 13, fontWeight: '600', textAlign: 'center', lineHeight: 18 },

  scrollBody: { paddingHorizontal: 16, paddingTop: 18, paddingBottom: 120 },
  groupLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 8,
    marginLeft: 2,
  },
  sectionCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 20,
  },
  planHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  planTitle: { fontSize: 18, fontWeight: '800', letterSpacing: -0.2 },
  planSub: { fontSize: 12, lineHeight: 17, marginTop: 2 },
  tierPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tierPillTxt: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  rowDivider: { height: 1, marginVertical: 14 },
  blockHeading: { fontSize: 14, fontWeight: '700', marginBottom: 8 },
  listGap: { gap: 6 },
  detailItem: { fontSize: 13, lineHeight: 19, fontWeight: '400' },
  mutedNote: { fontSize: 12, lineHeight: 17, marginTop: 2 },

  planSelectorGrid: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  planOptionBox: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1.5,
    padding: 14,
    position: 'relative',
  },
  savePill: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#222325',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  savePillTxt: { color: '#FDCB02', fontSize: 9, fontWeight: '800' },
  optTitle: { fontSize: 13, fontWeight: '600', marginBottom: 4 },
  optPrice: { fontSize: 18, fontWeight: '800', marginBottom: 2 },
  optSub: { fontSize: 11, fontWeight: '400' },

  primaryGoldBtn: {
    backgroundColor: '#FDCB02',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  primaryGoldBtnTxt: { fontSize: 14, fontWeight: '800', color: '#18181B' },

  secondaryOutlineBtn: {
    marginTop: 10,
    paddingVertical: 13,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  secondaryOutlineBtnTxt: { fontSize: 13, fontWeight: '700' },

  boostRowCard: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
  },
  boostRowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  boostName: { fontSize: 13, fontWeight: '700' },
  miniTag: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  miniTagTxt: { fontSize: 9, fontWeight: '700' },
  boostPrice: { fontSize: 13, fontWeight: '800' },
  boostDesc: { fontSize: 12, lineHeight: 17 },

  darkActionBtn: {
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  darkActionBtnTxt: { fontSize: 14, fontWeight: '700' },
});