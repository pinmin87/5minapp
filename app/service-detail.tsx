// app/service-detail.tsx (Aligned with Real Supabase Schema + Cloud Save Package via lib/savedAndReviews + Real Provider Rating + Fiverr 3-Tier Package UI/UX + Light/Dark Sync)
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { createElement, useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  fetchSavedPackageIds,
  isPackageSavedLocally,
  showFeedback,
  subscribeSavedChanges,
  toggleSavePackage,
} from '../lib/savedAndReviews';
import { supabase } from '../lib/supabase';
import { useResponsiveUI, useTheme } from '../theme';

type TierKey = 'basic' | 'standard' | 'premium';

interface PackageTierInfo {
  key: TierKey;
  label: string;
  price: number;
  description: string;
  deliveryDays: number;
  revisions: string;
  features: string[];
}

const parseJsonArray = (val: any): string[] => {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((v) => String(v || '').trim()).filter(Boolean);
  const str = String(val).trim();
  if (!str) return [];
  if (str.startsWith('[')) {
    try {
      const arr = JSON.parse(str);
      if (Array.isArray(arr)) return arr.map((v) => String(v || '').trim()).filter(Boolean);
    } catch {}
  }
  return str.split(',').map((s) => s.trim()).filter(Boolean);
};

const normalizeWhatsAppNumber = (raw: string): string => {
  let digits = (raw || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('600')) digits = '60' + digits.slice(3);
  else if (digits.startsWith('01')) digits = '60' + digits.slice(1);
  else if (digits.startsWith('650')) digits = '65' + digits.slice(3);
  return digits;
};

const formatRevisions = (rev: any, fallback: string): string => {
  if (rev === null || rev === undefined || rev === '') return fallback;
  const n = Number(rev);
  if (!Number.isFinite(n) || n < 0) return fallback;
  if (n === 0) return 'No Revisions';
  return `${Math.floor(n)} Revision${Math.floor(n) === 1 ? '' : 's'}`;
};

function HeartIcon({ saved, size, color }: { saved: boolean; size: number; color: string }) {
  if (Platform.OS === 'web') {
    return createElement(
      'svg' as any,
      {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: saved ? color : 'none',
        stroke: color,
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        style: { display: 'block', flexShrink: 0 },
      },
      createElement('path' as any, {
        d: 'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z',
      })
    );
  }
  return (
    <Text style={{ fontSize: size + 1, color, lineHeight: size + 2 }}>
      {saved ? '♥\uFE0E' : '♡'}
    </Text>
  );
}

export default function ServiceDetailScreen() {
  const { id } = useLocalSearchParams();
  const serviceId = Array.isArray(id) ? String(id[0] || '') : String(id || '');
  const navigation = useNavigation();
  const { colors, isDark } = useTheme();
  const { isDesktop, containerMaxWidth, bottomSafeSpace } = useResponsiveUI();

  const [service, setService] = useState<any>(null);
  const [seller, setSeller] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [selectedTier, setSelectedTier] = useState<TierKey>('basic');

  // Cloud Saved Package state
  const [isPackageSaved, setIsPackageSaved] = useState(false);
  const savingPackageRef = useRef(false);

  // Monetization rules from DB (real columns: buyer_fee_pct, buyer_fee_min_myr, buyer_fee_max_myr, comm_free_pct, comm_monthly_pct, comm_yearly_pct)
  const [feeRules, setFeeRules] = useState({
    buyerPct: 5,
    buyerMin: 3,
    buyerMax: 30,
    freeCommPct: 12,
    proMonthlyCommPct: 8,
    proYearlyCommPct: 5,
  });

  // Checkout & Alert Modals
  const [checkoutVisible, setCheckoutVisible] = useState(false);
  const [buyerNotes, setBuyerNotes] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [contacting, setContacting] = useState(false);
  const [bannerAlert, setBannerAlert] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const syncSavedPackageState = useCallback(async () => {
    if (!serviceId) return;
    setIsPackageSaved(isPackageSavedLocally(serviceId));
    try {
      const ids = await fetchSavedPackageIds();
      setIsPackageSaved(ids.has(serviceId));
    } catch {}
  }, [serviceId]);

  useEffect(() => {
    syncSavedPackageState();
    const unsubSaved = subscribeSavedChanges(() => {
      if (serviceId) setIsPackageSaved(isPackageSavedLocally(serviceId));
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      syncSavedPackageState();
    });
    return () => {
      unsubSaved();
      subscription.unsubscribe();
    };
  }, [serviceId, syncSavedPackageState]);

  useEffect(() => {
    let active = true;
    async function loadServiceAndSettings() {
      if (!serviceId) {
        if (active) setLoading(false);
        return;
      }
      try {
        const [svcRes, settingsRes] = await Promise.all([
          supabase.from('services').select('*').eq('id', serviceId).single(),
          supabase.from('monetization_settings').select('*').limit(1).maybeSingle(),
        ]);

        if (svcRes.error) throw svcRes.error;
        const svc = svcRes.data;
        if (!active) return;
        setService(svc);

        if (settingsRes.data) {
          const s = settingsRes.data;
          setFeeRules({
            buyerPct: Number(s.buyer_fee_pct ?? 5),
            buyerMin: Number(s.buyer_fee_min_myr ?? 3),
            buyerMax: Number(s.buyer_fee_max_myr ?? 30),
            freeCommPct: Number(s.comm_free_pct ?? 12),
            proMonthlyCommPct: Number(s.comm_monthly_pct ?? 8),
            proYearlyCommPct: Number(s.comm_yearly_pct ?? 5),
          });
        }

        if (svc?.seller_id) {
          const { data: prof } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', svc.seller_id)
            .maybeSingle();
          if (active) setSeller(prof || null);
        }
      } catch (err: any) {
        if (active) {
          setBannerAlert({ type: 'error', text: `Failed to load service: ${err.message}` });
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadServiceAndSettings();
    return () => {
      active = false;
    };
  }, [serviceId]);

  const handleToggleSavePackage = useCallback(async () => {
    if (!serviceId || savingPackageRef.current) return;
    const next = !isPackageSaved;
    savingPackageRef.current = true;
    setIsPackageSaved(next);

    try {
      const res = await toggleSavePackage(serviceId, next);
      if (!res.ok) {
        setIsPackageSaved(!next);
        showFeedback(
          res.requiresAuth ? 'Sign In Required' : 'Could Not Save',
          res.error || 'Please try again.'
        );
      }
    } catch (err: any) {
      setIsPackageSaved(!next);
      showFeedback('Could Not Save', err?.message || 'Please try again.');
    } finally {
      savingPackageRef.current = false;
    }
  }, [serviceId, isPackageSaved]);

  const handleSafeBack = () => {
    if (navigation.canGoBack()) router.back();
    else router.replace('/(tabs)');
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bg }]}>
        <ActivityIndicator size="large" color={colors.brand} />
      </View>
    );
  }

  if (!service) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bg }]}>
        <Text style={{ color: colors.textSecondary, fontWeight: '700' }}>Service not found.</Text>
      </View>
    );
  }

  // Build Fiverr 3-tier packages strictly from real services table columns
  const basicPrice = Number(service.price_lite) || 0;
  const stdPrice = Number(service.price_plus) || 0;
  const premPrice = Number(service.price_pro) || 0;
  const baseDeliveryDays = Number(service.delivery_days);

  const tiers: PackageTierInfo[] = [
    {
      key: 'basic',
      label: 'Basic',
      price: basicPrice,
      description:
        service.desc_lite ||
        'Essential service package covering core scope and standard workmanship.',
      deliveryDays: Number.isFinite(baseDeliveryDays) && baseDeliveryDays > 0 ? baseDeliveryDays : 2,
      revisions: formatRevisions(service.revisions, '2 Revisions'),
      features: [
        'Verified local specialist',
        'Standard materials / checklist included',
        '5minute Buyer Payment Protection',
      ],
    },
  ];

  if (stdPrice > 0) {
    tiers.push({
      key: 'standard',
      label: 'Standard',
      price: stdPrice,
      description:
        service.desc_plus ||
        'Most popular option with extended coverage, priority scheduling, and full inspection.',
      deliveryDays: Number.isFinite(baseDeliveryDays) && baseDeliveryDays > 0 ? baseDeliveryDays : 3,
      revisions: formatRevisions(service.revisions, '3 Revisions'),
      features: [
        'Everything in Basic package',
        'Priority booking slot',
        'Extended workmanship warranty',
      ],
    });
  }

  if (premPrice > 0) {
    tiers.push({
      key: 'premium',
      label: 'Premium',
      price: premPrice,
      description:
        service.desc_pro ||
        'Complete VIP end-to-end service with comprehensive maintenance and dedicated support.',
      deliveryDays: Number.isFinite(baseDeliveryDays) && baseDeliveryDays > 0 ? baseDeliveryDays : 5,
      revisions: formatRevisions(service.revisions, 'Unlimited Revisions'),
      features: [
        'Everything in Standard package',
        'Full deep-clean / complete overhaul',
        'VIP after-service support',
      ],
    });
  }

  const currentTier = tiers.find((t) => t.key === selectedTier) || tiers[0];
  const images = parseJsonArray(service.image_urls);
  const sellerName = seller?.display_name || seller?.full_name || 'Verified Pro';
  const cleanWa = normalizeWhatsAppNumber(seller?.whatsapp_number || '');
  const hasWhatsAppDirect = !!seller?.is_subscribed && cleanWa.length >= 8;
  const isLicenseVerified = !!seller?.is_subscribed && !!seller?.license_verified;

  // Real Rating display (prefers provider review aggregate, falls back to service rating, never fakes 5.0)
  const sellerRating = Number(seller?.rating ?? 0);
  const sellerReviewCount = Number(seller?.review_count ?? 0);
  const svcRating = Number(service.rating ?? 0);
  const ratingDisplay =
    Number.isFinite(sellerReviewCount) && sellerReviewCount > 0 && sellerRating > 0
      ? `★ ${sellerRating.toFixed(1)} (${Math.floor(sellerReviewCount)})`
      : Number.isFinite(svcRating) && svcRating > 0
      ? `★ ${svcRating.toFixed(1)}`
      : '☆ New (0)';

  // Buyer Protection Fee calculation (from monetization_settings.buyer_fee_*)
  const rawBuyerFee = (currentTier.price * feeRules.buyerPct) / 100;
  const flooredBuyerFee = Math.max(feeRules.buyerMin, rawBuyerFee);
  const buyerProtectionFee =
    currentTier.price > 0
      ? Number(
          (feeRules.buyerMax > 0
            ? Math.min(feeRules.buyerMax, flooredBuyerFee)
            : flooredBuyerFee
          ).toFixed(2)
        )
      : 0;
  const totalPayable = Number((currentTier.price + buyerProtectionFee).toFixed(2));

  // Seller tiered commission calculation (from monetization_settings.comm_*)
  const subPlan = (seller?.subscription_plan || 'free').toLowerCase();
  const sellerCommPct = !seller?.is_subscribed
    ? feeRules.freeCommPct
    : subPlan === 'yearly'
    ? feeRules.proYearlyCommPct
    : feeRules.proMonthlyCommPct;
  const platformCommission = Number(((currentTier.price * sellerCommPct) / 100).toFixed(2));
  const sellerNetPayout = Number((currentTier.price - platformCommission).toFixed(2));

  const handleOpenWhatsApp = () => {
    if (!hasWhatsAppDirect) return;
    const msg = encodeURIComponent(
      `Hi ${sellerName}, I saw your "${service.title}" (${currentTier.label} - MYR ${currentTier.price}) on 5minute and would like to book.`
    );
    const waUrl = `https://wa.me/${cleanWa}?text=${msg}`;
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    } else {
      Linking.openURL(waUrl);
    }
  };

  const handleInAppChat = async () => {
    if (contacting) return;
    setContacting(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        setBannerAlert({
          type: 'error',
          text: 'Please sign in from the Profile tab to message this provider.',
        });
        setContacting(false);
        return;
      }
      if (session.user.id === service.seller_id) {
        setBannerAlert({ type: 'error', text: 'This is your own service listing.' });
        setContacting(false);
        return;
      }

      const buyerId = session.user.id;
      const { data: existingConvo } = await supabase
        .from('conversations')
        .select('id')
        .eq('buyer_id', buyerId)
        .eq('seller_id', service.seller_id)
        .limit(1)
        .maybeSingle();

      if (existingConvo) {
        router.push({ pathname: '/chat/[id]', params: { id: existingConvo.id } });
      } else {
        const { data: newConvo, error } = await supabase
          .from('conversations')
          .insert([
            {
              job_title: service.title,
              buyer_id: buyerId,
              seller_id: service.seller_id,
              last_message: `Hi ${sellerName}, I am interested in "${service.title}" (${currentTier.label} Package).`,
            },
          ])
          .select()
          .single();
        if (error) throw error;
        router.push({ pathname: '/chat/[id]', params: { id: newConvo.id } });
      }
    } catch (err: any) {
      setBannerAlert({ type: 'error', text: `Chat failed: ${err.message}` });
    } finally {
      setContacting(false);
    }
  };

  const handleConfirmBooking = async () => {
    setSubmittingOrder(true);
    setBannerAlert(null);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        setCheckoutVisible(false);
        setBannerAlert({ type: 'error', text: 'Please sign in first to place an order.' });
        setSubmittingOrder(false);
        return;
      }
      if (session.user.id === service.seller_id) {
        setCheckoutVisible(false);
        setBannerAlert({ type: 'error', text: 'You cannot book your own service.' });
        setSubmittingOrder(false);
        return;
      }

      const trimmedNotes = buyerNotes.trim();
      const orderPayload = {
        buyer_id: session.user.id,
        seller_id: service.seller_id,
        service_id: service.id,
        package_selected: `${currentTier.label} Package`,
        base_amount: currentTier.price,
        buyer_service_fee: buyerProtectionFee,
        platform_commission: platformCommission,
        price_paid: totalPayable,
        seller_net_payout: sellerNetPayout,
        requirements: trimmedNotes ? { notes: trimmedNotes } : null,
        status: 'pending',
      };

      const { error } = await supabase.from('orders').insert([orderPayload]);
      if (error) throw error;

      setCheckoutVisible(false);
      setBuyerNotes('');
      setBannerAlert({
        type: 'success',
        text: 'Order placed! Your payment is held safely under 5minute Protection. Opening My Orders...',
      });
      setTimeout(() => {
        router.push('/orders');
      }, 900);
    } catch (err: any) {
      setCheckoutVisible(false);
      setBannerAlert({ type: 'error', text: `Order failed: ${err.message}` });
    } finally {
      setSubmittingOrder(false);
    }
  };

  const heartColor = isPackageSaved ? '#EF4444' : colors.text;

  // Reusable Fiverr 3-Tier Package Selector Card (rendered in Right Column on Desktop, Inline on Mobile)
  const renderPackageBox = () => (
    <View
      style={[
        styles.packageCard,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      {/* Fiverr Package Tier Tabs */}
      {tiers.length > 1 && (
        <View style={[styles.tierTabsRow, { borderBottomColor: colors.border }]}>
          {tiers.map((t) => {
            const active = t.key === currentTier.key;
            return (
              <TouchableOpacity
                key={t.key}
                activeOpacity={0.8}
                onPress={() => setSelectedTier(t.key)}
                style={[
                  styles.tierTabBtn,
                  {
                    backgroundColor: active ? colors.surface : colors.surfaceMuted,
                    borderBottomColor: active ? colors.brand : 'transparent',
                    borderBottomWidth: active ? 3 : 0,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tierTabTxt,
                    { color: active ? colors.text : colors.textSecondary },
                  ]}
                >
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      <View style={styles.packageInner}>
        <View style={styles.pkgPriceRow}>
          <Text style={[styles.pkgTitle, { color: colors.text }]}>
            {currentTier.label} Package
          </Text>
          <Text style={[styles.pkgPrice, { color: colors.accentPrice }]}>
            MYR {currentTier.price.toFixed(2)}
          </Text>
        </View>

        <Text style={[styles.pkgDesc, { color: colors.textSecondary }]}>
          {currentTier.description}
        </Text>

        <View style={styles.pkgMetaRow}>
          <Text style={[styles.pkgMetaItem, { color: colors.text }]}>
            ⏱ {currentTier.deliveryDays}-Day Delivery
          </Text>
          <Text style={[styles.pkgMetaItem, { color: colors.text }]}>
            ↻ {currentTier.revisions}
          </Text>
        </View>

        <View style={styles.featuresList}>
          {currentTier.features.map((feat, idx) => (
            <View key={idx} style={styles.featureRow}>
              <Text style={styles.checkMark}>✓</Text>
              <Text style={[styles.featureTxt, { color: colors.textSecondary }]}>{feat}</Text>
            </View>
          ))}
        </View>

        {/* Transparent Buyer Protection Fee Summary */}
        <View
          style={[
            styles.feeSummaryBox,
            { backgroundColor: colors.bg, borderColor: colors.border },
          ]}
        >
          <View style={styles.feeLine}>
            <Text style={[styles.feeLabel, { color: colors.textSecondary }]}>Package Subtotal</Text>
            <Text style={[styles.feeVal, { color: colors.text }]}>
              MYR {currentTier.price.toFixed(2)}
            </Text>
          </View>
          <View style={styles.feeLine}>
            <Text style={[styles.feeLabel, { color: colors.textSecondary }]}>
              5minute Buyer Protection ({feeRules.buyerPct}%, min MYR {feeRules.buyerMin})
            </Text>
            <Text style={[styles.feeVal, { color: colors.text }]}>
              MYR {buyerProtectionFee.toFixed(2)}
            </Text>
          </View>
          <View style={[styles.feeDivider, { backgroundColor: colors.border }]} />
          <View style={styles.feeLine}>
            <Text style={[styles.totalLabel, { color: colors.text }]}>Total Payable</Text>
            <Text style={[styles.totalVal, { color: colors.accentPrice }]}>
              MYR {totalPayable.toFixed(2)}
            </Text>
          </View>
        </View>

        {/* Primary Fiverr Order CTA */}
        <TouchableOpacity
          activeOpacity={0.9}
          style={[styles.continueBtn, { backgroundColor: colors.brand }]}
          onPress={() => setCheckoutVisible(true)}
        >
          <Text style={[styles.continueBtnTxt, { color: colors.brandText }]}>
            Continue (MYR {totalPayable.toFixed(2)}) →
          </Text>
        </TouchableOpacity>

        {/* Secondary Direct Contact / WhatsApp Direct */}
        {hasWhatsAppDirect ? (
          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.waDirectBtn}
            onPress={handleOpenWhatsApp}
          >
            <Text style={styles.waDirectTxt}>💬 WhatsApp Direct · Ask Before Booking</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            activeOpacity={0.85}
            style={[
              styles.contactOutlineBtn,
              { borderColor: colors.borderStrong, backgroundColor: colors.surfaceMuted },
            ]}
            onPress={handleInAppChat}
            disabled={contacting}
          >
            {contacting ? (
              <ActivityIndicator size="small" color={colors.text} />
            ) : (
              <Text style={[styles.contactOutlineTxt, { color: colors.text }]}>
                Contact Provider
              </Text>
            )}
          </TouchableOpacity>
        )}

        {/* Save Package Action inside Desktop Card */}
        {isDesktop && (
          <TouchableOpacity
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={isPackageSaved ? 'Remove package from saved' : 'Save package'}
            accessibilityState={{ selected: isPackageSaved }}
            onPress={handleToggleSavePackage}
            style={[
              styles.savePkgCardBtn,
              {
                borderColor: isPackageSaved ? 'rgba(239,68,68,0.4)' : colors.borderStrong,
                backgroundColor: isPackageSaved
                  ? isDark
                    ? 'rgba(239,68,68,0.12)'
                    : '#FEF2F2'
                  : 'transparent',
              },
            ]}
          >
            <HeartIcon saved={isPackageSaved} size={16} color={heartColor} />
            <Text
              style={[
                styles.savePkgCardTxt,
                { color: isPackageSaved ? '#EF4444' : colors.text },
              ]}
            >
              {isPackageSaved ? 'Saved to Favorites' : 'Save Package'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Top Navigation Bar */}
      <View
        style={[
          styles.topBar,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <View style={[styles.topBarInner, { maxWidth: containerMaxWidth }]}>
          <TouchableOpacity onPress={handleSafeBack} style={styles.backBtn}>
            <Text style={[styles.backTxt, { color: colors.text }]}>← Back</Text>
          </TouchableOpacity>
          <Text style={[styles.topBarCategory, { color: colors.textSecondary }]} numberOfLines={1}>
            {service.category_name || 'Local Service'}
          </Text>
          <TouchableOpacity
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={isPackageSaved ? 'Remove package from saved' : 'Save package'}
            accessibilityState={{ selected: isPackageSaved }}
            onPress={handleToggleSavePackage}
            style={[
              styles.saveHeaderPill,
              {
                borderColor: isPackageSaved ? 'rgba(239,68,68,0.45)' : colors.borderStrong,
                backgroundColor: isPackageSaved
                  ? isDark
                    ? 'rgba(239,68,68,0.14)'
                    : '#FEF2F2'
                  : colors.surface,
              },
            ]}
          >
            <HeartIcon saved={isPackageSaved} size={15} color={heartColor} />
            <Text
              style={[
                styles.saveHeaderPillTxt,
                { color: isPackageSaved ? '#EF4444' : colors.text },
              ]}
            >
              {isPackageSaved ? 'Saved' : 'Save'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {bannerAlert && (
        <View
          style={[
            styles.alertStrip,
            {
              backgroundColor:
                bannerAlert.type === 'success' ? colors.successSoft : colors.dangerSoft,
            },
          ]}
        >
          <Text
            style={[
              styles.alertStripTxt,
              { color: bannerAlert.type === 'success' ? colors.success : colors.danger },
            ]}
          >
            {bannerAlert.text}
          </Text>
        </View>
      )}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: isDesktop ? 80 : bottomSafeSpace + 40,
          paddingTop: 16,
          paddingHorizontal: 16,
        }}
      >
        <View
          style={[
            styles.mainColumnsWrap,
            {
              maxWidth: containerMaxWidth,
              flexDirection: isDesktop ? 'row' : 'column',
              alignItems: 'flex-start',
            },
          ]}
        >
          {/* LEFT COLUMN: Gig Header, Seller Bar, Image Gallery, About & Seller Profile */}
          <View style={{ flex: isDesktop ? 1.45 : undefined, width: '100%' }}>
            <Text style={[styles.gigMainTitle, { color: colors.text }]}>{service.title}</Text>

            {/* Fiverr Seller Mini Strip */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() =>
                router.push({ pathname: '/public-profile', params: { id: service.seller_id } })
              }
              style={styles.sellerStrip}
            >
              {seller?.avatar_url ? (
                <Image source={{ uri: seller.avatar_url }} style={styles.stripAvatar} />
              ) : (
                <View
                  style={[
                    styles.stripAvatarFallback,
                    { backgroundColor: colors.brandSoft, borderColor: colors.brand },
                  ]}
                >
                  <Text style={{ fontWeight: '900', color: isDark ? colors.brand : '#18181B' }}>
                    {sellerName.charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}

              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <Text style={[styles.stripName, { color: colors.text }]}>{sellerName}</Text>
                  {seller?.is_subscribed && (
                    <View style={styles.proTag}>
                      <Text style={styles.proTagTxt}>👑 PRO</Text>
                    </View>
                  )}
                  {isLicenseVerified && (
                    <View style={[styles.licTag, { backgroundColor: colors.successSoft }]}>
                      <Text style={[styles.licTagTxt, { color: colors.success }]}>
                        🏅 VERIFIED
                      </Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.stripMeta, { color: colors.textSecondary }]}>
                  {ratingDisplay} · 📍 {seller?.service_state || seller?.country || 'Malaysia'}
                </Text>
              </View>

              <Text style={[styles.viewProfileLink, { color: isDark ? colors.brand : '#D97706' }]}>
                Profile ›
              </Text>
            </TouchableOpacity>

            {/* Main Showcase Gallery */}
            <View
              style={[
                styles.galleryBox,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              {images.length > 0 ? (
                <Image
                  source={{ uri: images[activeImgIdx] || images[0] }}
                  style={styles.mainGalleryImg}
                />
              ) : (
                <View style={[styles.mainGalleryFallback, { backgroundColor: colors.brandSoft }]}>
                  <Text style={{ fontSize: 42 }}>⚡️</Text>
                </View>
              )}

              {images.length > 1 && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.thumbStrip}
                >
                  {images.map((imgUrl, idx) => (
                    <TouchableOpacity
                      key={idx}
                      onPress={() => setActiveImgIdx(idx)}
                      style={[
                        styles.thumbItem,
                        {
                          borderColor: idx === activeImgIdx ? colors.brand : colors.border,
                          borderWidth: idx === activeImgIdx ? 2 : 1,
                        },
                      ]}
                    >
                      <Image source={{ uri: imgUrl }} style={styles.thumbImg} />
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}
            </View>

            {/* Mobile Inline Package Box */}
            {!isDesktop && <View style={{ marginTop: 16 }}>{renderPackageBox()}</View>}

            {/* About This Service */}
            <View
              style={[
                styles.infoCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.sectionHeading, { color: colors.text }]}>About This Service</Text>
              <Text style={[styles.descBody, { color: colors.textSecondary }]}>
                {service.description ||
                  'Professional local service delivered on time with transparent pricing and full 5minute payment protection.'}
              </Text>
            </View>

            {/* About The Provider Card */}
            <View
              style={[
                styles.infoCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.sectionHeading, { color: colors.text }]}>About The Provider</Text>
              <Text style={[styles.descBody, { color: colors.textSecondary, marginBottom: 12 }]}>
                {seller?.about ||
                  `${sellerName} is an active local service specialist on 5minute.`}
              </Text>
              <TouchableOpacity
                style={[
                  styles.visitStoreBtn,
                  { backgroundColor: colors.surfaceMuted, borderColor: colors.borderStrong },
                ]}
                onPress={() =>
                  router.push({ pathname: '/public-profile', params: { id: service.seller_id } })
                }
              >
                <Text style={[styles.visitStoreTxt, { color: colors.text }]}>
                  View Full Profile, Portfolio & Reviews →
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* RIGHT COLUMN (Desktop Sticky Package & Checkout Card) */}
          {isDesktop && (
            <View style={{ flex: 1, marginLeft: 24 }}>{renderPackageBox()}</View>
          )}
        </View>
      </ScrollView>

      {/* Mobile Sticky Bottom Action Bar */}
      {!isDesktop && (
        <View
          style={[
            styles.mobileStickyBar,
            { backgroundColor: colors.surface, borderTopColor: colors.border },
          ]}
        >
          <View>
            <Text style={[styles.stickyTierLabel, { color: colors.textSecondary }]}>
              {currentTier.label} · Incl. Protection
            </Text>
            <Text style={[styles.stickyPriceTxt, { color: colors.accentPrice }]}>
              MYR {totalPayable.toFixed(2)}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity
              style={[
                styles.stickyChatBtn,
                hasWhatsAppDirect
                  ? { backgroundColor: '#25D366', borderColor: '#25D366' }
                  : { backgroundColor: colors.surfaceMuted, borderColor: colors.borderStrong },
              ]}
              onPress={hasWhatsAppDirect ? handleOpenWhatsApp : handleInAppChat}
            >
              <Text
                style={[
                  styles.stickyChatTxt,
                  { color: hasWhatsAppDirect ? '#FFFFFF' : colors.text },
                ]}
              >
                {hasWhatsAppDirect ? 'WhatsApp' : 'Chat'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.stickyOrderBtn, { backgroundColor: colors.brand }]}
              onPress={() => setCheckoutVisible(true)}
            >
              <Text style={[styles.stickyOrderTxt, { color: colors.brandText }]}>Book Now</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Checkout Confirmation Modal */}
      <Modal visible={checkoutVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Confirm Your Booking</Text>
              <TouchableOpacity onPress={() => setCheckoutVisible(false)}>
                <Text style={[styles.closeIcon, { color: colors.textMuted }]}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={{ padding: 20 }}>
              <Text style={[styles.modalSvcTitle, { color: colors.text }]}>{service.title}</Text>
              <Text style={[styles.modalTierSub, { color: colors.textSecondary }]}>
                Selected: {currentTier.label} Package · Delivery in {currentTier.deliveryDays} day(s)
              </Text>

              <Text style={[styles.notesLabel, { color: colors.text }]}>
                Job Address & Special Instructions (Optional)
              </Text>
              <TextInput
                style={[
                  styles.notesInput,
                  {
                    backgroundColor: colors.bg,
                    borderColor: colors.borderStrong,
                    color: colors.text,
                  },
                ]}
                placeholder="e.g. Address in Mount Austin JB, preferred date/time, unit details..."
                placeholderTextColor={colors.textMuted}
                value={buyerNotes}
                onChangeText={setBuyerNotes}
                multiline
                textAlignVertical="top"
              />

              <View
                style={[
                  styles.feeSummaryBox,
                  { backgroundColor: colors.bg, borderColor: colors.border, marginTop: 14 },
                ]}
              >
                <View style={styles.feeLine}>
                  <Text style={[styles.feeLabel, { color: colors.textSecondary }]}>
                    {currentTier.label} Package
                  </Text>
                  <Text style={[styles.feeVal, { color: colors.text }]}>
                    MYR {currentTier.price.toFixed(2)}
                  </Text>
                </View>
                <View style={styles.feeLine}>
                  <Text style={[styles.feeLabel, { color: colors.textSecondary }]}>
                    Buyer Protection Fee ({feeRules.buyerPct}%)
                  </Text>
                  <Text style={[styles.feeVal, { color: colors.text }]}>
                    MYR {buyerProtectionFee.toFixed(2)}
                  </Text>
                </View>
                <View style={[styles.feeDivider, { backgroundColor: colors.border }]} />
                <View style={styles.feeLine}>
                  <Text style={[styles.totalLabel, { color: colors.text }]}>Total Amount</Text>
                  <Text style={[styles.totalVal, { color: colors.accentPrice }]}>
                    MYR {totalPayable.toFixed(2)}
                  </Text>
                </View>
              </View>

              <Text style={[styles.escrowNote, { color: colors.textSecondary }]}>
                🛡️ Payment is protected until the provider completes your job.
              </Text>

              <TouchableOpacity
                style={[styles.continueBtn, { backgroundColor: colors.brand, marginTop: 14 }]}
                onPress={handleConfirmBooking}
                disabled={submittingOrder}
              >
                {submittingOrder ? (
                  <ActivityIndicator color={colors.brandText} />
                ) : (
                  <Text style={[styles.continueBtnTxt, { color: colors.brandText }]}>
                    Confirm & Place Order (MYR {totalPayable.toFixed(2)})
                  </Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  topBar: {
    borderBottomWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  topBarInner: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  backBtn: { paddingVertical: 4, minWidth: 58, flexShrink: 0 },
  backTxt: { fontSize: 15, fontWeight: '800' },
  topBarCategory: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
    textAlign: 'center',
    paddingHorizontal: 4,
  },
  saveHeaderPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    flexShrink: 0,
  },
  saveHeaderPillTxt: { fontSize: 12.5, fontWeight: '700' },

  alertStrip: { padding: 12, alignItems: 'center' },
  alertStripTxt: { fontSize: 13, fontWeight: '800', textAlign: 'center' },

  mainColumnsWrap: {
    width: '100%',
    alignSelf: 'center',
  },
  gigMainTitle: {
    fontSize: 22,
    fontWeight: '900',
    lineHeight: 29,
    marginBottom: 14,
  },
  sellerStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  stripAvatar: { width: 42, height: 42, borderRadius: 21 },
  stripAvatarFallback: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stripName: { fontSize: 14, fontWeight: '900' },
  stripMeta: { fontSize: 12, marginTop: 2 },
  proTag: {
    backgroundColor: '#18181B',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#FDCB02',
  },
  proTagTxt: { fontSize: 9, fontWeight: '900', color: '#FDCB02' },
  licTag: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  licTagTxt: { fontSize: 9, fontWeight: '900' },
  viewProfileLink: { fontSize: 13, fontWeight: '800' },

  galleryBox: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  mainGalleryImg: {
    width: '100%',
    aspectRatio: 1.55,
    resizeMode: 'cover',
  },
  mainGalleryFallback: {
    width: '100%',
    aspectRatio: 1.65,
    justifyContent: 'center',
    alignItems: 'center',
  },
  thumbStrip: {
    padding: 10,
    gap: 8,
  },
  thumbItem: {
    width: 64,
    height: 46,
    borderRadius: 6,
    overflow: 'hidden',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },

  packageCard: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  tierTabsRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tierTabBtn: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
  },
  tierTabTxt: {
    fontSize: 14,
    fontWeight: '900',
  },
  packageInner: {
    padding: 18,
  },
  pkgPriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  pkgTitle: { fontSize: 16, fontWeight: '900' },
  pkgPrice: { fontSize: 20, fontWeight: '900' },
  pkgDesc: { fontSize: 13, lineHeight: 20, marginBottom: 14 },
  pkgMetaRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 14,
  },
  pkgMetaItem: { fontSize: 12, fontWeight: '800' },
  featuresList: { gap: 6, marginBottom: 16 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  checkMark: { color: '#22C55E', fontSize: 14, fontWeight: '900' },
  featureTxt: { fontSize: 13, fontWeight: '600' },

  feeSummaryBox: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    marginBottom: 14,
    gap: 6,
  },
  feeLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  feeLabel: { fontSize: 12, flex: 1, paddingRight: 8 },
  feeVal: { fontSize: 12, fontWeight: '700' },
  feeDivider: { height: 1, marginVertical: 4 },
  totalLabel: { fontSize: 14, fontWeight: '900' },
  totalVal: { fontSize: 16, fontWeight: '900' },

  continueBtn: {
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10,
  },
  continueBtnTxt: { fontSize: 15, fontWeight: '900' },
  waDirectBtn: {
    backgroundColor: '#25D366',
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
  },
  waDirectTxt: { color: '#FFFFFF', fontSize: 14, fontWeight: '900' },
  contactOutlineBtn: {
    paddingVertical: 13,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  contactOutlineTxt: { fontSize: 14, fontWeight: '800' },
  savePkgCardBtn: {
    marginTop: 10,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  savePkgCardTxt: { fontSize: 13.5, fontWeight: '700' },

  infoCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 18,
    marginTop: 16,
  },
  sectionHeading: { fontSize: 16, fontWeight: '900', marginBottom: 10 },
  descBody: { fontSize: 14, lineHeight: 22 },
  visitStoreBtn: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  visitStoreTxt: { fontSize: 13, fontWeight: '800' },

  mobileStickyBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    zIndex: 50,
  },
  stickyTierLabel: { fontSize: 11, fontWeight: '700' },
  stickyPriceTxt: { fontSize: 17, fontWeight: '900' },
  stickyChatBtn: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 9,
    borderWidth: 1,
  },
  stickyChatTxt: { fontSize: 13, fontWeight: '900' },
  stickyOrderBtn: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 9,
  },
  stickyOrderTxt: { fontSize: 13, fontWeight: '900' },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    maxHeight: '88%',
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 18,
    borderBottomWidth: 1,
  },
  modalTitle: { fontSize: 17, fontWeight: '900' },
  closeIcon: { fontSize: 20, paddingHorizontal: 6 },
  modalSvcTitle: { fontSize: 16, fontWeight: '900', marginBottom: 4 },
  modalTierSub: { fontSize: 13, marginBottom: 14 },
  notesLabel: { fontSize: 13, fontWeight: '800', marginBottom: 6 },
  notesInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    height: 90,
    fontSize: 14,
    ...Platform.select({ web: { outlineStyle: 'none' as any }, default: {} }),
  },
  escrowNote: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 12,
    fontWeight: '600',
  },
});