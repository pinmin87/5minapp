// app/upgrade-pro.tsx (Full-Width Edge-to-Edge + Simplified Free/Pro Plans + Ads Boost (Optional) with Visual Placement Diagrams)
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
const ADS_CACHE_KEY = '5min_cache_active_ads_v1';

const ADS_BOOST_PACKAGES = [
  {
    id: 'featured_strip',
    name: 'Featured Provider Row',
    tag: 'POPULAR',
    price: 39,
    days: 7,
    locationLabel: 'Home Screen · Middle Row (Below Categories)',
    shortDesc: 'Pinned on Home & local featured list with your logo',
  },
  {
    id: 'urgent_lead',
    name: 'Urgent Lead Highlight',
    tag: 'FAST LEADS',
    price: 29,
    days: 7,
    locationLabel: 'Job Board · Top Priority Strip (Above Job Requests)',
    shortDesc: 'Priority badge pinned at the top of urgent job leads',
  },
  {
    id: 'hero_banner',
    name: 'Top Home Banner',
    tag: 'TOP SPOT',
    price: 99,
    days: 7,
    locationLabel: 'Home Screen · Top Full-Width Carousel',
    shortDesc: 'Full-width top slider across Malaysia & Singapore',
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

// Visual Phone Wireframe Diagram showing exact screen placement for each Ad Boost type
function AdPlacementDiagram({
  slotId,
  sellerName,
  isDark,
}: {
  slotId: string;
  sellerName: string;
  isDark: boolean;
}) {
  const frameBg = isDark ? '#18181B' : '#FFFFFF';
  const frameBorder = isDark ? '#3F3F46' : '#CBD5E1';
  const mutedBlock = isDark ? '#27272A' : '#F1F5F9';
  const mutedText = isDark ? '#A1A1AA' : '#64748B';

  if (slotId === 'hero_banner') {
    return (
      <View style={[diagramStyles.phoneShell, { backgroundColor: frameBg, borderColor: frameBorder }]}>
        {/* App Top Header */}
        <View style={diagramStyles.phoneHeaderBar}>
          <Text style={[diagramStyles.phoneBrandTxt, { color: isDark ? '#FFFFFF' : '#18181B' }]}>
            5minute<Text style={{ color: '#FDCB02' }}>.</Text>
          </Text>
          <Text style={[diagramStyles.screenTagTxt, { color: mutedText }]}>HOME SCREEN</Text>
        </View>

        {/* HIGHLIGHTED ZONE: Top Home Banner */}
        <View style={diagramStyles.highlightBannerBox}>
          <View style={diagramStyles.youAreHerePill}>
            <Text style={diagramStyles.youAreHereTxt}>★ YOUR TOP HOME BANNER</Text>
          </View>
          <Text style={diagramStyles.highlightBannerTitle} numberOfLines={1}>
            {sellerName}
          </Text>
          <Text style={diagramStyles.highlightBannerSub}>Full-width top slider · First thing buyers see</Text>
        </View>

        {/* Below: Categories & Services */}
        <View style={diagramStyles.mockRow}>
          <View style={[diagramStyles.mockCatBox, { backgroundColor: mutedBlock }]} />
          <View style={[diagramStyles.mockCatBox, { backgroundColor: mutedBlock }]} />
          <View style={[diagramStyles.mockCatBox, { backgroundColor: mutedBlock }]} />
          <View style={[diagramStyles.mockCatBox, { backgroundColor: mutedBlock }]} />
        </View>
        <View style={[diagramStyles.mockLineBar, { backgroundColor: mutedBlock, width: '65%' }]} />
      </View>
    );
  }

  if (slotId === 'urgent_lead') {
    return (
      <View style={[diagramStyles.phoneShell, { backgroundColor: frameBg, borderColor: frameBorder }]}>
        {/* Job Board Header */}
        <View style={diagramStyles.phoneHeaderBar}>
          <Text style={[diagramStyles.phoneBrandTxt, { color: isDark ? '#FFFFFF' : '#18181B' }]}>
            Job Board (Leads)
          </Text>
          <Text style={[diagramStyles.screenTagTxt, { color: mutedText }]}>URGENT LEADS</Text>
        </View>

        {/* HIGHLIGHTED ZONE: Urgent Lead Highlight Strip */}
        <View style={diagramStyles.highlightUrgentStrip}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 }}>
              <View style={diagramStyles.youAreHerePill}>
                <Text style={diagramStyles.youAreHereTxt}>⚡ URGENT PUSH · YOUR SHOP</Text>
              </View>
            </View>
            <Text style={diagramStyles.highlightUrgentName} numberOfLines={1}>
              {sellerName} · Fast Response Specialist
            </Text>
          </View>
          <Text style={diagramStyles.highlightUrgentArrow}>View →</Text>
        </View>

        {/* Below: Regular Job Requests */}
        <View style={[diagramStyles.mockJobRow, { backgroundColor: mutedBlock }]}>
          <Text style={[diagramStyles.mockJobTxt, { color: mutedText }]}>
            Customer Job Request #1 · Aircond Service
          </Text>
        </View>
        <View style={[diagramStyles.mockJobRow, { backgroundColor: mutedBlock }]}>
          <Text style={[diagramStyles.mockJobTxt, { color: mutedText }]}>
            Customer Job Request #2 · House Repair
          </Text>
        </View>
      </View>
    );
  }

  // Default: featured_strip (Featured Provider Row)
  return (
    <View style={[diagramStyles.phoneShell, { backgroundColor: frameBg, borderColor: frameBorder }]}>
      {/* App Header + Categories */}
      <View style={diagramStyles.phoneHeaderBar}>
        <Text style={[diagramStyles.phoneBrandTxt, { color: isDark ? '#FFFFFF' : '#18181B' }]}>
          5minute<Text style={{ color: '#FDCB02' }}>.</Text>
        </Text>
        <Text style={[diagramStyles.screenTagTxt, { color: mutedText }]}>HOME SCREEN</Text>
      </View>

      <View style={diagramStyles.mockRow}>
        <View style={[diagramStyles.mockCatBox, { backgroundColor: mutedBlock }]} />
        <View style={[diagramStyles.mockCatBox, { backgroundColor: mutedBlock }]} />
        <View style={[diagramStyles.mockCatBox, { backgroundColor: mutedBlock }]} />
        <View style={[diagramStyles.mockCatBox, { backgroundColor: mutedBlock }]} />
      </View>

      {/* HIGHLIGHTED ZONE: Featured Provider Row */}
      <View style={diagramStyles.highlightFeaturedRow}>
        <View style={diagramStyles.featuredCardMini}>
          <View style={diagramStyles.youAreHerePill}>
            <Text style={diagramStyles.youAreHereTxt}>★ YOUR FEATURED CARD</Text>
          </View>
          <Text style={diagramStyles.featuredMiniName} numberOfLines={1}>
            {sellerName}
          </Text>
          <Text style={diagramStyles.featuredMiniSub}>★ 5.0 · Featured Pro</Text>
        </View>
        <View style={[diagramStyles.featuredCardGhost, { backgroundColor: mutedBlock }]}>
          <Text style={[diagramStyles.ghostTxt, { color: mutedText }]}>Other Pro</Text>
        </View>
      </View>
    </View>
  );
}

// Compact Thumbnail Mini-Wireframe inside each Ad Option Card
function AdMiniThumbnail({ slotId }: { slotId: string }) {
  return (
    <View style={diagramStyles.miniThumbPhone}>
      <View style={diagramStyles.miniThumbTopBar} />
      {slotId === 'hero_banner' ? (
        <>
          <View style={[diagramStyles.miniThumbHighlight, { height: 18 }]} />
          <View style={diagramStyles.miniThumbGreyRow} />
          <View style={diagramStyles.miniThumbGreyRow} />
        </>
      ) : slotId === 'urgent_lead' ? (
        <>
          <View style={[diagramStyles.miniThumbHighlight, { height: 12, marginTop: 2 }]} />
          <View style={diagramStyles.miniThumbGreyRow} />
          <View style={diagramStyles.miniThumbGreyRow} />
        </>
      ) : (
        <>
          <View style={diagramStyles.miniThumbGreyRow} />
          <View style={[diagramStyles.miniThumbHighlight, { height: 15 }]} />
          <View style={diagramStyles.miniThumbGreyRow} />
        </>
      )}
    </View>
  );
}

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

  const handlePurchaseAdsBoost = async () => {
    if (!userId) {
      showToast('error', 'Please sign in first.');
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
            headline: profile?.title || `${sellerName} · Local Specialist`,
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

      showToast('success', `${pkg.name} activated (${pkg.days} days). Receipt saved in Billing.`);
    } catch (err: any) {
      showToast('error', `Failed: ${err.message}`);
    } finally {
      setProcessing(false);
    }
  };

  const isPro = !!profile?.is_subscribed;
  const sellerDisplayName = profile?.display_name || profile?.full_name || 'Your Business Name';
  const activeAdObj = ADS_BOOST_PACKAGES.find((p) => p.id === selectedAdSlot) || ADS_BOOST_PACKAGES[0];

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

          {/* 3. ADS BOOST (OPTIONAL) WITH VISUAL PLACEMENT DIAGRAMS */}
          <Text style={[styles.stepLabel, { color: secondaryText }]}>3. ADS BOOST (OPTIONAL)</Text>
          <View
            style={[
              styles.sectionBox,
              { backgroundColor: colors.surface, borderColor: hairline },
            ]}
          >
            <View style={styles.adsBoostHeaderRow}>
              <Text style={[styles.adsBoostMainHeading, { color: primaryText }]}>
                Ads Boost <Text style={[styles.optionalInlineTxt, { color: secondaryText }]}>(Optional)</Text>
              </Text>
              <View style={[styles.optionalBadge, { backgroundColor: isDark ? '#27272C' : '#F1F2F4' }]}>
                <Text style={[styles.optionalBadgeTxt, { color: secondaryText }]}>OPTIONAL · 7 DAYS</Text>
              </View>
            </View>

            {/* 3 Ad Placement Options with Mini Screen Thumbnails */}
            <View style={{ gap: 10, marginBottom: 16 }}>
              {ADS_BOOST_PACKAGES.map((pkg) => {
                const selected = selectedAdSlot === pkg.id;
                return (
                  <TouchableOpacity
                    key={pkg.id}
                    activeOpacity={0.85}
                    style={[
                      styles.adRow,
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
                    <AdMiniThumbnail slotId={pkg.id} />

                    <View style={{ flex: 1, paddingHorizontal: 12 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                        <Text style={[styles.adTitle, { color: primaryText }]}>{pkg.name}</Text>
                        <View style={[styles.miniPill, { backgroundColor: isDark ? '#27272C' : '#EFEFEF' }]}>
                          <Text style={[styles.miniPillTxt, { color: secondaryText }]}>{pkg.tag}</Text>
                        </View>
                      </View>
                      <Text style={[styles.adSub, { color: secondaryText }]}>{pkg.shortDesc}</Text>
                    </View>

                    <Text style={[styles.adPrice, { color: primaryText }]}>
                      MYR {pkg.price}/{pkg.days}d
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Live Visual Screen Placement Preview Box */}
            <View
              style={[
                styles.previewStageBox,
                {
                  backgroundColor: isDark ? colors.bg : '#F8FAFC',
                  borderColor: hairline,
                },
              ]}
            >
              <View style={styles.previewStageHeader}>
                <Text style={[styles.previewStageLabel, { color: primaryText }]}>
                  📍 Where "{activeAdObj.name}" Appears:
                </Text>
                <Text style={[styles.previewStageSub, { color: secondaryText }]}>
                  {activeAdObj.locationLabel}
                </Text>
              </View>

              <AdPlacementDiagram
                slotId={selectedAdSlot}
                sellerName={sellerDisplayName}
                isDark={isDark}
              />
            </View>

            <TouchableOpacity
              activeOpacity={0.9}
              disabled={processing}
              style={[
                styles.darkCtaBtn,
                { backgroundColor: isDark ? '#FDCB02' : '#222325' },
              ]}
              onPress={handlePurchaseAdsBoost}
            >
              {processing ? (
                <ActivityIndicator color={isDark ? '#18181B' : '#FFFFFF'} />
              ) : (
                <Text
                  style={[
                    styles.darkCtaTxt,
                    { color: isDark ? '#18181B' : '#FFFFFF' },
                  ]}
                >
                  Boost Now · MYR {activeAdObj.price}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const diagramStyles = StyleSheet.create({
  miniThumbPhone: {
    width: 44,
    height: 58,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    padding: 4,
    justifyContent: 'space-between',
  },
  miniThumbTopBar: {
    height: 4,
    width: '55%',
    alignSelf: 'center',
    borderRadius: 2,
    backgroundColor: '#94A3B8',
  },
  miniThumbHighlight: {
    width: '100%',
    borderRadius: 3,
    backgroundColor: '#FDCB02',
    borderWidth: 1,
    borderColor: '#18181B',
  },
  miniThumbGreyRow: {
    height: 7,
    width: '100%',
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
  },

  phoneShell: {
    width: '100%',
    borderRadius: 12,
    borderWidth: 1.5,
    padding: 12,
    gap: 8,
  },
  phoneHeaderBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(148,163,184,0.2)',
  },
  phoneBrandTxt: {
    fontSize: 13,
    fontWeight: '900',
  },
  screenTagTxt: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  youAreHerePill: {
    backgroundColor: '#FDCB02',
    alignSelf: 'flex-start',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
    marginBottom: 4,
  },
  youAreHereTxt: {
    fontSize: 8,
    fontWeight: '900',
    color: '#18181B',
    letterSpacing: 0.4,
  },

  // Hero Banner Preview
  highlightBannerBox: {
    backgroundColor: '#18181B',
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#FDCB02',
    padding: 12,
  },
  highlightBannerTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FDCB02',
  },
  highlightBannerSub: {
    fontSize: 11,
    color: '#E4E4E7',
    marginTop: 2,
  },

  // Featured Provider Row Preview
  highlightFeaturedRow: {
    flexDirection: 'row',
    gap: 8,
  },
  featuredCardMini: {
    flex: 1.4,
    backgroundColor: '#FFFDF5',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#FDCB02',
    padding: 9,
  },
  featuredMiniName: {
    fontSize: 12,
    fontWeight: '800',
    color: '#18181B',
  },
  featuredMiniSub: {
    fontSize: 10,
    fontWeight: '700',
    color: '#D97706',
    marginTop: 2,
  },
  featuredCardGhost: {
    flex: 1,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
  },
  ghostTxt: {
    fontSize: 10,
    fontWeight: '600',
  },

  // Urgent Lead Strip Preview
  highlightUrgentStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FEFCE8',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#FDCB02',
    padding: 10,
  },
  highlightUrgentName: {
    fontSize: 12,
    fontWeight: '800',
    color: '#18181B',
  },
  highlightUrgentArrow: {
    fontSize: 11,
    fontWeight: '900',
    color: '#18181B',
  },

  mockRow: {
    flexDirection: 'row',
    gap: 6,
  },
  mockCatBox: {
    flex: 1,
    height: 26,
    borderRadius: 6,
  },
  mockLineBar: {
    height: 10,
    borderRadius: 5,
  },
  mockJobRow: {
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 6,
  },
  mockJobTxt: {
    fontSize: 10,
    fontWeight: '600',
  },
});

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

  adsBoostHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  adsBoostMainHeading: {
    fontSize: 16,
    fontWeight: '800',
  },
  optionalInlineTxt: {
    fontSize: 13,
    fontWeight: '500',
  },
  optionalBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  optionalBadgeTxt: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
  },

  adRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 10,
    borderWidth: 1.5,
    padding: 12,
  },
  adTitle: { fontSize: 14, fontWeight: '700' },
  miniPill: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  miniPillTxt: { fontSize: 9, fontWeight: '700' },
  adSub: { fontSize: 12, lineHeight: 16 },
  adPrice: { fontSize: 14, fontWeight: '800' },

  previewStageBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    marginBottom: 16,
  },
  previewStageHeader: {
    marginBottom: 10,
  },
  previewStageLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  previewStageSub: {
    fontSize: 11,
    marginTop: 2,
  },

  darkCtaBtn: {
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  darkCtaTxt: { fontSize: 14, fontWeight: '700' },
});