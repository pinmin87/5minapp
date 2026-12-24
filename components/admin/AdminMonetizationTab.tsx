// components/admin/AdminMonetizationTab.tsx (Compact Responsive Admin Dashboard + Split Status/Slot Filters + Thumbnail Banner Review + Order Timelines)
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { supabase } from '../../lib/supabase';

const MAX_HERO_SLIDES = 5;
const ADS_CACHE_KEY = '5min_cache_active_ads_v1';

const SLOT_LABELS: Record<string, string> = {
  hero_banner: 'HERO BANNER',
  featured_strip: 'FEATURED ROW',
  urgent_lead: 'URGENT LEAD',
  category_top: 'CATEGORY TOP',
};

const QUICK_REJECT_REASONS = [
  'Blurry or low-resolution image. Please upload 1440 × 540 px.',
  'Text or logo is cropped on the edges. Keep it inside the center safe zone.',
  'Contains unverified claims, misleading pricing, or restricted content.',
  'Headline or banner does not match your registered service category.',
];

type AdStatusFilter = 'all' | 'pending' | 'live' | 'paused' | 'expired';
type AdSlotFilter = 'all' | 'hero_banner' | 'featured_strip' | 'urgent_lead' | 'category_top';
type OrderStatusFilter = 'all' | 'pending' | 'approved' | 'rejected';

const clearAdsCache = () => {
  const g = global as any;
  if (g.CatDoesStore) {
    delete g.CatDoesStore[ADS_CACHE_KEY];
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(ADS_CACHE_KEY);
    } catch {}
  }
};

const formatDateShort = (iso?: string | null): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatDateCompact = (iso?: string | null): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const datePart = d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: '2-digit',
  });
  const timePart = d.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${datePart}, ${timePart}`;
};

const getExpiryInfo = (expiresAt?: string | null) => {
  if (!expiresAt) {
    return {
      isExpired: false,
      isExpiringSoon: false,
      daysLeft: null as number | null,
      countdownText: 'No expiry',
    };
  }
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  if (Number.isNaN(diffMs)) {
    return { isExpired: false, isExpiringSoon: false, daysLeft: null, countdownText: '—' };
  }
  if (diffMs <= 0) {
    const agoDays = Math.floor(Math.abs(diffMs) / (1000 * 3600 * 24));
    return {
      isExpired: true,
      isExpiringSoon: false,
      daysLeft: 0,
      countdownText: agoDays === 0 ? 'Expired today' : `Expired ${agoDays}d ago`,
    };
  }
  const hoursLeft = Math.ceil(diffMs / (1000 * 3600));
  const daysLeft = Math.ceil(diffMs / (1000 * 3600 * 24));
  const isExpiringSoon = daysLeft <= 2;
  const countdownText =
    hoursLeft < 24
      ? `Ends in ${hoursLeft}h`
      : daysLeft === 1
      ? '1d left'
      : `${daysLeft}d left`;

  return { isExpired: false, isExpiringSoon, daysLeft, countdownText };
};

export default function AdminMonetizationTab({ canEditPricing, showBanner, onRefreshParent }: any) {
  const { width } = useWindowDimensions();
  const isWide = width >= 860;
  const isMedium = width >= 640;

  const [subTab, setSubTab] = useState<'requests' | 'active_ads' | 'pricing'>('requests');
  const [orderFilter, setOrderFilter] = useState<OrderStatusFilter>('all');
  const [adStatusFilter, setAdStatusFilter] = useState<AdStatusFilter>('all');
  const [adSlotFilter, setAdSlotFilter] = useState<AdSlotFilter>('all');

  const [requests, setRequests] = useState<any[]>([]);
  const [activeAds, setActiveAds] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  // Reject Creative Modal state
  const [rejectTargetAd, setRejectTargetAd] = useState<any | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Fullscreen Banner Preview Modal state
  const [previewImage, setPreviewImage] = useState<{ uri: string; title: string } | null>(null);

  const didAutoPickTabRef = useRef(false);

  const loadMonetization = async () => {
    setLoading(true);
    try {
      const [reqRes, adsRes, setRes] = await Promise.all([
        supabase.from('monetization_requests').select('*').order('created_at', { ascending: false }),
        supabase.from('active_ads').select('*').order('created_at', { ascending: false }),
        supabase.from('monetization_settings').select('*').eq('id', 1).maybeSingle(),
      ]);
      const nextReqs = reqRes.data || [];
      const nextAds = adsRes.data || [];
      setRequests(nextReqs);
      setActiveAds(nextAds);
      setSettings(setRes.data || {});

      // On first load, jump straight to Ads & Creatives if there are pending banners and no pending orders
      if (!didAutoPickTabRef.current) {
        didAutoPickTabRef.current = true;
        const hasPendingOrders = nextReqs.some((r: any) => r.status === 'pending');
        const hasPendingCreatives = nextAds.some((a: any) => a.creative_status === 'pending_review');
        if (!hasPendingOrders && hasPendingCreatives) {
          setSubTab('active_ads');
        }
      }
    } catch (err: any) {
      showBanner?.('error', `Failed to load monetization data: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMonetization();
  }, []);

  const liveHeroAdsCount = activeAds.filter(
    (a) => a.ad_slot === 'hero_banner' && !!a.is_active && !getExpiryInfo(a.expires_at).isExpired
  ).length;

  const handleApproveRequest = async (req: any) => {
    if (
      req.request_type === 'ad_boost' &&
      req.item_code === 'hero_banner' &&
      liveHeroAdsCount >= MAX_HERO_SLIDES
    ) {
      showBanner(
        'error',
        `All ${MAX_HERO_SLIDES} Home Hero Banner slots are currently live. Turn off one banner before approving a new slot.`
      );
      return;
    }

    setBusyId(req.id);
    try {
      const expiresAt = new Date(
        Date.now() + (req.duration_days || 30) * 24 * 3600 * 1000
      ).toISOString();

      const { error: reqErr } = await supabase
        .from('monetization_requests')
        .update({
          status: 'approved',
          approved_at: new Date().toISOString(),
        })
        .eq('id', req.id);
      if (reqErr) throw reqErr;

      const { data: sellerProf } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', req.seller_id)
        .maybeSingle();

      if (req.request_type === 'subscription') {
        const { error: profErr } = await supabase
          .from('profiles')
          .update({
            is_subscribed: true,
            subscription_plan: req.item_code,
            subscription_expires_at: expiresAt,
          })
          .eq('id', req.seller_id);
        if (profErr) throw profErr;
      } else if (req.request_type === 'ad_boost') {
        await supabase
          .from('profiles')
          .update({ is_featured_ad: true })
          .eq('id', req.seller_id);

        const { error: adErr } = await supabase.from('active_ads').insert({
          seller_id: req.seller_id,
          seller_name:
            sellerProf?.display_name ||
            sellerProf?.full_name ||
            req.seller_name ||
            'Verified Provider',
          ad_slot: req.item_code,
          headline:
            sellerProf?.title ||
            sellerProf?.about?.slice(0, 60) ||
            'Trusted Local Specialist · Fast Response',
          banner_image_url: sellerProf?.avatar_url || '',
          has_custom_banner: false,
          creative_status: 'approved',
          target_state: sellerProf?.service_state || 'All Malaysia',
          target_category: sellerProf?.skills_and_expertise || 'All',
          whatsapp_number: sellerProf?.whatsapp_number || '',
          is_subscribed: !!sellerProf?.is_subscribed,
          expires_at: expiresAt,
          is_active: true,
        });
        if (adErr) throw adErr;
        clearAdsCache();
      }

      showBanner('success', `Approved & Activated "${req.item_label}" for ${req.seller_name}!`);
      await loadMonetization();
      onRefreshParent?.();
    } catch (err: any) {
      showBanner('error', `Approve failed: ${err.message}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectRequest = async (req: any) => {
    setBusyId(req.id);
    try {
      const { error } = await supabase
        .from('monetization_requests')
        .update({ status: 'rejected' })
        .eq('id', req.id);
      if (error) throw error;
      showBanner('success', 'Request rejected.');
      await loadMonetization();
    } catch (err: any) {
      showBanner('error', `Error: ${err.message}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleApproveCreative = async (ad: any) => {
    setBusyId(ad.id);
    try {
      const hasPendingBanner =
        ad.pending_banner_url !== null &&
        ad.pending_banner_url !== undefined &&
        ad.pending_banner_url !== '';
      const nextBanner = hasPendingBanner ? ad.pending_banner_url : ad.banner_image_url;
      const nextHasCustomBanner =
        ad.ad_slot === 'hero_banner' &&
        !!(hasPendingBanner || (ad.has_custom_banner && ad.banner_image_url));

      const { error } = await supabase
        .from('active_ads')
        .update({
          banner_image_url: nextBanner,
          has_custom_banner: nextHasCustomBanner,
          headline: ad.pending_headline || ad.headline,
          target_state: ad.pending_target_state || ad.target_state,
          target_service_id: ad.pending_target_service_id || null,
          pending_banner_url: null,
          pending_headline: null,
          pending_target_state: null,
          pending_target_service_id: null,
          creative_status: 'approved',
          creative_reject_reason: null,
        })
        .eq('id', ad.id);

      if (error) throw error;
      clearAdsCache();
      showBanner(
        'success',
        ad.is_active
          ? `Creative approved & published live for ${ad.seller_name}!`
          : `Creative approved for ${ad.seller_name}. (Ad is currently paused — tap "Turn On" to publish.)`
      );
      await loadMonetization();
    } catch (err: any) {
      showBanner('error', `Approve creative failed: ${err.message}`);
    } finally {
      setBusyId(null);
    }
  };

  const openRejectCreativeModal = (ad: any) => {
    setRejectTargetAd(ad);
    setRejectReason('');
  };

  const confirmRejectCreative = async () => {
    if (!rejectTargetAd) return;
    const ad = rejectTargetAd;
    const finalReason =
      rejectReason.trim() || 'Banner or headline did not meet platform guidelines.';

    setRejectTargetAd(null);
    setBusyId(ad.id);
    try {
      const { error } = await supabase
        .from('active_ads')
        .update({
          pending_banner_url: null,
          pending_headline: null,
          pending_target_state: null,
          pending_target_service_id: null,
          creative_status: 'rejected',
          creative_reject_reason: finalReason,
        })
        .eq('id', ad.id);

      if (error) throw error;
      clearAdsCache();
      showBanner('success', `Creative update declined for ${ad.seller_name}.`);
      await loadMonetization();
    } catch (err: any) {
      showBanner('error', `Error: ${err.message}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleAdStatus = async (ad: any) => {
    const expiry = getExpiryInfo(ad.expires_at);
    const nextActive = !ad.is_active;

    if (nextActive && expiry.isExpired) {
      showBanner('error', 'This ad has already expired and cannot be turned back on.');
      return;
    }

    if (nextActive && ad.ad_slot === 'hero_banner' && liveHeroAdsCount >= MAX_HERO_SLIDES) {
      showBanner(
        'error',
        `All ${MAX_HERO_SLIDES} Home Hero Banner slots are currently active. Turn off another banner first.`
      );
      return;
    }

    setBusyId(ad.id);
    try {
      const { error } = await supabase
        .from('active_ads')
        .update({ is_active: nextActive })
        .eq('id', ad.id);
      if (error) throw error;
      clearAdsCache();
      showBanner(
        'success',
        nextActive ? `Ad turned ON for ${ad.seller_name}.` : `Ad turned OFF for ${ad.seller_name}.`
      );
      await loadMonetization();
    } catch (err: any) {
      showBanner('error', `Error: ${err.message}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveSettings = async () => {
    if (!canEditPricing) return;
    setSavingSettings(true);
    try {
      const payload = {
        id: 1,
        pro_monthly_myr: Number(settings.pro_monthly_myr) || 59,
        pro_yearly_myr: Number(settings.pro_yearly_myr) || 590,
        comm_free_pct: Number(settings.comm_free_pct) || 12,
        comm_monthly_pct: Number(settings.comm_monthly_pct) || 8,
        comm_yearly_pct: Number(settings.comm_yearly_pct) || 5,
        buyer_fee_pct: Number(settings.buyer_fee_pct) || 5,
        buyer_fee_min_myr: Number(settings.buyer_fee_min_myr) || 3,
        buyer_fee_max_myr: Number(settings.buyer_fee_max_myr) || 30,
        ad_hero_weekly_myr: Number(settings.ad_hero_weekly_myr) || 199,
        ad_hero_monthly_myr: Number(settings.ad_hero_monthly_myr) || 599,
        ad_category_weekly_myr: Number(settings.ad_category_weekly_myr) || 39,
        ad_category_monthly_myr: Number(settings.ad_category_monthly_myr) || 119,
        ad_featured_weekly_myr: Number(settings.ad_featured_weekly_myr) || 79,
        ad_featured_monthly_myr: Number(settings.ad_featured_monthly_myr) || 229,
        ad_urgent_lead_myr: Number(settings.ad_urgent_lead_myr) || 15,
        early_bird_limit: Number(settings.early_bird_limit) || 100,
        updated_at: new Date().toISOString(),
      };
      const { error } = await supabase.from('monetization_settings').upsert(payload);
      if (error) throw error;
      showBanner('success', 'Global subscription, commission & ad rates updated across platform!');
    } catch (err: any) {
      showBanner('error', `Save failed: ${err.message}`);
    } finally {
      setSavingSettings(false);
    }
  };

  // Order stats & filtered list
  const approvedRevenue = requests
    .filter((r) => r.status === 'approved')
    .reduce((sum, r) => sum + (Number(r.amount_myr) || 0), 0);
  const pendingOrderCount = requests.filter((r) => r.status === 'pending').length;
  const approvedOrderCount = requests.filter((r) => r.status === 'approved').length;
  const rejectedOrderCount = requests.filter((r) => r.status === 'rejected').length;

  const filteredRequests = requests
    .filter((r) => (orderFilter === 'all' ? true : r.status === orderFilter))
    .sort((a, b) => {
      const pendDiff = (b.status === 'pending' ? 1 : 0) - (a.status === 'pending' ? 1 : 0);
      if (pendDiff !== 0) return pendDiff;
      return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
    });

  // Ad stats & filtered list (combinable Status + Slot filters)
  const pendingCreativeCount = activeAds.filter((a) => a.creative_status === 'pending_review').length;
  const liveCount = activeAds.filter(
    (a) => !!a.is_active && !getExpiryInfo(a.expires_at).isExpired
  ).length;
  const pausedCount = activeAds.filter(
    (a) => !a.is_active && !getExpiryInfo(a.expires_at).isExpired
  ).length;
  const expiredCount = activeAds.filter((a) => getExpiryInfo(a.expires_at).isExpired).length;
  const expiringSoonCount = activeAds.filter(
    (a) => !!a.is_active && getExpiryInfo(a.expires_at).isExpiringSoon
  ).length;

  const heroTotalCount = activeAds.filter((a) => a.ad_slot === 'hero_banner').length;
  const featuredTotalCount = activeAds.filter((a) => a.ad_slot === 'featured_strip').length;
  const urgentTotalCount = activeAds.filter((a) => a.ad_slot === 'urgent_lead').length;
  const categoryTotalCount = activeAds.filter((a) => a.ad_slot === 'category_top').length;

  const filteredAds = activeAds
    .filter((ad) => {
      const expired = getExpiryInfo(ad.expires_at).isExpired;
      if (adSlotFilter !== 'all' && ad.ad_slot !== adSlotFilter) return false;
      if (adStatusFilter === 'pending') return ad.creative_status === 'pending_review';
      if (adStatusFilter === 'live') return !!ad.is_active && !expired;
      if (adStatusFilter === 'paused') return !ad.is_active && !expired;
      if (adStatusFilter === 'expired') return expired;
      return true;
    })
    .sort((a, b) => {
      const pendDiff =
        (b.creative_status === 'pending_review' ? 1 : 0) -
        (a.creative_status === 'pending_review' ? 1 : 0);
      if (pendDiff !== 0) return pendDiff;
      const aLive = !!a.is_active && !getExpiryInfo(a.expires_at).isExpired ? 1 : 0;
      const bLive = !!b.is_active && !getExpiryInfo(b.expires_at).isExpired ? 1 : 0;
      if (bLive !== aLive) return bLive - aLive;
      return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
    });

  const orderFilterChips: { id: OrderStatusFilter; label: string }[] = [
    { id: 'all', label: `All (${requests.length})` },
    { id: 'pending', label: `Pending (${pendingOrderCount})` },
    { id: 'approved', label: `Approved (${approvedOrderCount})` },
    { id: 'rejected', label: `Rejected (${rejectedOrderCount})` },
  ];

  const statusChips: { id: AdStatusFilter; label: string }[] = [
    { id: 'all', label: `All (${activeAds.length})` },
    { id: 'pending', label: `Pending (${pendingCreativeCount})` },
    { id: 'live', label: `Live (${liveCount})` },
    { id: 'paused', label: `Paused (${pausedCount})` },
    { id: 'expired', label: `Expired (${expiredCount})` },
  ];

  const slotChips: { id: AdSlotFilter; label: string }[] = [
    { id: 'all', label: 'All Slots' },
    { id: 'hero_banner', label: `Hero Banner (${heroTotalCount})` },
    { id: 'featured_strip', label: `Featured (${featuredTotalCount})` },
    { id: 'urgent_lead', label: `Urgent (${urgentTotalCount})` },
    ...(categoryTotalCount > 0
      ? [{ id: 'category_top' as AdSlotFilter, label: `Category (${categoryTotalCount})` }]
      : []),
  ];

  const isHeroFull = liveHeroAdsCount >= MAX_HERO_SLIDES;

  return (
    <View style={styles.container}>
      {/* Sub-navigation bar constrained & centered */}
      <View style={styles.switchBarWrap}>
        <View style={[styles.switchRow, styles.innerMax]}>
          <TouchableOpacity
            style={[styles.swBtn, subTab === 'requests' && styles.swBtnActive]}
            onPress={() => setSubTab('requests')}
          >
            <View style={styles.swLabelRow}>
              <Text style={[styles.swTxt, subTab === 'requests' && styles.swTxtActive]}>Orders</Text>
              {pendingOrderCount > 0 ? (
                <View style={styles.alertBadge}>
                  <Text style={styles.alertBadgeTxt}>{pendingOrderCount}</Text>
                </View>
              ) : (
                <Text style={[styles.swTxt, subTab === 'requests' && styles.swTxtActive]}>
                  ({requests.length})
                </Text>
              )}
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.swBtn, subTab === 'active_ads' && styles.swBtnActive]}
            onPress={() => setSubTab('active_ads')}
          >
            <View style={styles.swLabelRow}>
              <Text style={[styles.swTxt, subTab === 'active_ads' && styles.swTxtActive]}>
                Ads & Creatives
              </Text>
              {pendingCreativeCount > 0 ? (
                <View style={styles.alertBadge}>
                  <Text style={styles.alertBadgeTxt}>{pendingCreativeCount}</Text>
                </View>
              ) : (
                <Text style={[styles.swTxt, subTab === 'active_ads' && styles.swTxtActive]}>
                  ({activeAds.length})
                </Text>
              )}
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.swBtn, subTab === 'pricing' && styles.swBtnActive]}
            onPress={() => setSubTab('pricing')}
          >
            <Text style={[styles.swTxt, subTab === 'pricing' && styles.swTxtActive]}>Rates</Text>
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#FDCB02" style={{ marginTop: 40 }} />
      ) : subTab === 'requests' ? (
        <ScrollView contentContainerStyle={styles.scrollPad}>
          <View style={styles.innerMax}>
            {/* Slim Revenue Summary Strip */}
            <View style={[styles.darkStrip, isMedium && styles.darkStripRow]}>
              <View style={styles.stripMainBlock}>
                <Text style={styles.stripLabel}>APPROVED REVENUE</Text>
                <Text style={styles.stripBigVal}>MYR {approvedRevenue.toFixed(2)}</Text>
              </View>
              <View style={styles.stripMetricsRow}>
                <View style={styles.stripMetricItem}>
                  <Text style={[styles.stripMetricNum, pendingOrderCount > 0 && { color: '#FDCB02' }]}>
                    {pendingOrderCount}
                  </Text>
                  <Text style={styles.stripMetricLbl}>Pending</Text>
                </View>
                <View style={styles.stripDivider} />
                <View style={styles.stripMetricItem}>
                  <Text style={styles.stripMetricNum}>{approvedOrderCount}</Text>
                  <Text style={styles.stripMetricLbl}>Approved</Text>
                </View>
                <View style={styles.stripDivider} />
                <View style={styles.stripMetricItem}>
                  <Text style={styles.stripMetricNum}>{requests.length}</Text>
                  <Text style={styles.stripMetricLbl}>Total</Text>
                </View>
              </View>
            </View>

            {/* Order Status Filters */}
            <View style={styles.listToolbarRow}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
              >
                {orderFilterChips.map((chip) => {
                  const selected = orderFilter === chip.id;
                  return (
                    <TouchableOpacity
                      key={chip.id}
                      activeOpacity={0.8}
                      style={[styles.filterChip, selected && styles.filterChipActive]}
                      onPress={() => setOrderFilter(chip.id)}
                    >
                      <Text style={[styles.filterChipTxt, selected && styles.filterChipTxtActive]}>
                        {chip.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
              <TouchableOpacity onPress={loadMonetization} style={styles.refreshBtn}>
                <Text style={styles.refreshLink}>↻ Refresh</Text>
              </TouchableOpacity>
            </View>

            {filteredRequests.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTxt}>
                  {orderFilter === 'all'
                    ? 'No subscription or ad requests submitted yet.'
                    : 'No orders match this filter.'}
                </Text>
              </View>
            ) : (
              <View style={styles.listStack}>
                {filteredRequests.map((r) => {
                  const isPending = r.status === 'pending';
                  const isApproved = r.status === 'approved';
                  const isAdBoost = r.request_type === 'ad_boost';
                  const isBusy = busyId === r.id;
                  const durationDays = r.duration_days || (isAdBoost ? 7 : 30);

                  return (
                    <View
                      key={r.id}
                      style={[
                        styles.compactCard,
                        isPending && styles.pendingCardBorder,
                        isMedium && styles.orderRowWide,
                      ]}
                    >
                      {/* Left: Seller + Type + Item */}
                      <View style={styles.orderInfoCol}>
                        <View style={styles.inlineMetaRow}>
                          <Text style={styles.cardSeller} numberOfLines={1}>
                            {r.seller_name || 'Service Provider'}
                          </Text>
                          <View
                            style={[
                              styles.typePill,
                              isAdBoost ? styles.typePillAd : styles.typePillSub,
                            ]}
                          >
                            <Text
                              style={[
                                styles.typePillTxt,
                                isAdBoost ? styles.typePillAdTxt : styles.typePillSubTxt,
                              ]}
                            >
                              {isAdBoost ? 'AD BOOST' : 'PRO PLAN'}
                            </Text>
                          </View>
                          <View style={styles.durationPill}>
                            <Text style={styles.durationPillTxt}>{durationDays}d</Text>
                          </View>
                        </View>
                        <Text style={styles.orderItemTitle} numberOfLines={1}>
                          {r.item_label || r.item_code || 'Monetization Request'}
                        </Text>
                      </View>

                      {/* Middle: Timestamps */}
                      <View style={[styles.orderTimeCol, isMedium && styles.orderTimeColWide]}>
                        <Text style={styles.timeLine}>
                          <Text style={styles.timeKey}>Submitted: </Text>
                          {formatDateCompact(r.created_at)}
                        </Text>
                        {isApproved && r.approved_at ? (
                          <Text style={[styles.timeLine, { color: '#15803D' }]}>
                            <Text style={[styles.timeKey, { color: '#15803D' }]}>Approved: </Text>
                            {formatDateCompact(r.approved_at)}
                          </Text>
                        ) : isPending ? (
                          <Text style={[styles.timeLine, { color: '#B45309' }]}>
                            Starts immediately ({durationDays}d)
                          </Text>
                        ) : (
                          <Text style={[styles.timeLine, { color: '#BE123C' }]}>Declined</Text>
                        )}
                      </View>

                      {/* Right: Amount + Action / Status */}
                      <View style={[styles.orderActionCol, isMedium && styles.orderActionColWide]}>
                        <Text style={styles.orderAmt}>MYR {Number(r.amount_myr || 0).toFixed(2)}</Text>
                        {isPending ? (
                          <View style={styles.actionBtnGroup}>
                            <TouchableOpacity
                              style={styles.approveBtnCompact}
                              onPress={() => handleApproveRequest(r)}
                              disabled={isBusy}
                            >
                              {isBusy ? (
                                <ActivityIndicator size="small" color="#18181B" />
                              ) : (
                                <Text style={styles.approveTxtCompact}>✓ Approve</Text>
                              )}
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.rejectBtnCompact}
                              onPress={() => handleRejectRequest(r)}
                              disabled={isBusy}
                            >
                              <Text style={styles.rejectTxtCompact}>✕ Reject</Text>
                            </TouchableOpacity>
                          </View>
                        ) : (
                          <View
                            style={[
                              styles.statusBadge,
                              isApproved ? styles.statusLive : styles.statusPaused,
                            ]}
                          >
                            <Text
                              style={[
                                styles.statusBadgeTxt,
                                isApproved ? styles.statusLiveTxt : styles.statusPausedTxt,
                              ]}
                            >
                              {isApproved ? '● APPROVED' : 'REJECTED'}
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        </ScrollView>
      ) : subTab === 'active_ads' ? (
        <ScrollView contentContainerStyle={styles.scrollPad}>
          <View style={styles.innerMax}>
            {/* Slim 5-Slot Home Hero Banner Capacity Strip */}
            <View style={[styles.darkStrip, isWide && styles.darkStripRow]}>
              <View style={styles.heroCapLeft}>
                <View style={styles.heroCapTitleRow}>
                  <Text style={styles.stripLabel}>HOME HERO SLOTS</Text>
                  <View style={[styles.capacityPill, isHeroFull && styles.capacityPillFull]}>
                    <Text style={[styles.capacityPillTxt, isHeroFull && styles.capacityPillTxtFull]}>
                      {isHeroFull ? 'FULL' : `${MAX_HERO_SLIDES - liveHeroAdsCount} OPEN`}
                    </Text>
                  </View>
                </View>
                <View style={styles.heroCapCountRow}>
                  <Text style={styles.stripBigVal}>
                    {liveHeroAdsCount}{' '}
                    <Text style={styles.stripSubVal}>/ {MAX_HERO_SLIDES} live</Text>
                  </Text>
                  <View style={styles.slotBarsRow}>
                    {Array.from({ length: MAX_HERO_SLIDES }).map((_, idx) => (
                      <View
                        key={`slot_bar_${idx}`}
                        style={[styles.slotBarSeg, idx < liveHeroAdsCount && styles.slotBarSegFilled]}
                      />
                    ))}
                  </View>
                </View>
              </View>

              <View style={styles.stripMetricsRow}>
                <View style={styles.stripMetricItem}>
                  <Text
                    style={[
                      styles.stripMetricNum,
                      pendingCreativeCount > 0 && { color: '#FDCB02' },
                    ]}
                  >
                    {pendingCreativeCount}
                  </Text>
                  <Text style={styles.stripMetricLbl}>Pending</Text>
                </View>
                <View style={styles.stripDivider} />
                <View style={styles.stripMetricItem}>
                  <Text
                    style={[
                      styles.stripMetricNum,
                      expiringSoonCount > 0 && { color: '#FDCB02' },
                    ]}
                  >
                    {expiringSoonCount}
                  </Text>
                  <Text style={styles.stripMetricLbl}>≤ 2d left</Text>
                </View>
                <View style={styles.stripDivider} />
                <View style={styles.stripMetricItem}>
                  <Text style={styles.stripMetricNum}>{liveCount}</Text>
                  <Text style={styles.stripMetricLbl}>All Live</Text>
                </View>
                <View style={styles.stripDivider} />
                <View style={styles.stripMetricItem}>
                  <Text style={styles.stripMetricNum}>{pausedCount}</Text>
                  <Text style={styles.stripMetricLbl}>Paused</Text>
                </View>
              </View>
            </View>

            {/* Split Status & Slot Filters */}
            <View style={styles.filterGroupBox}>
              <View style={[styles.filterLine, isWide && styles.filterLineSplit]}>
                <View style={styles.filterLineLeft}>
                  <Text style={styles.filterGroupLabel}>STATUS</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.chipRow}
                  >
                    {statusChips.map((chip) => {
                      const selected = adStatusFilter === chip.id;
                      return (
                        <TouchableOpacity
                          key={chip.id}
                          activeOpacity={0.8}
                          style={[styles.filterChip, selected && styles.filterChipActive]}
                          onPress={() => setAdStatusFilter(chip.id)}
                        >
                          <Text
                            style={[styles.filterChipTxt, selected && styles.filterChipTxtActive]}
                          >
                            {chip.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>

                <View style={styles.filterLineLeft}>
                  <Text style={styles.filterGroupLabel}>SLOT</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.chipRow}
                  >
                    {slotChips.map((chip) => {
                      const selected = adSlotFilter === chip.id;
                      return (
                        <TouchableOpacity
                          key={chip.id}
                          activeOpacity={0.8}
                          style={[styles.filterChip, selected && styles.filterChipSlotActive]}
                          onPress={() => setAdSlotFilter(chip.id)}
                        >
                          <Text
                            style={[
                              styles.filterChipTxt,
                              selected && styles.filterChipSlotTxtActive,
                            ]}
                          >
                            {chip.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              </View>
            </View>

            <View style={styles.listHeaderRow}>
              <Text style={styles.secHead}>
                Ad Placements ({filteredAds.length})
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                {(adStatusFilter !== 'all' || adSlotFilter !== 'all') && (
                  <TouchableOpacity
                    onPress={() => {
                      setAdStatusFilter('all');
                      setAdSlotFilter('all');
                    }}
                  >
                    <Text style={styles.resetLink}>Clear filters</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity onPress={loadMonetization}>
                  <Text style={styles.refreshLink}>↻ Refresh</Text>
                </TouchableOpacity>
              </View>
            </View>

            {filteredAds.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTxt}>
                  {activeAds.length === 0
                    ? 'No ad placements yet.'
                    : 'No ads match the selected status and slot.'}
                </Text>
              </View>
            ) : (
              <View style={styles.listStack}>
                {filteredAds.map((ad) => {
                  const isCreativePending = ad.creative_status === 'pending_review';
                  const isCreativeRejected = ad.creative_status === 'rejected';
                  const expiry = getExpiryInfo(ad.expires_at);
                  const isLive = !!ad.is_active && !expiry.isExpired;
                  const isBusy = busyId === ad.id;
                  const slotLabel =
                    SLOT_LABELS[ad.ad_slot] ||
                    String(ad.ad_slot || 'AD').replace(/_/g, ' ').toUpperCase();

                  return (
                    <View
                      key={ad.id}
                      style={[
                        styles.compactCard,
                        isCreativePending && styles.pendingCardBorder,
                        expiry.isExpired && styles.expiredCard,
                      ]}
                    >
                      {/* Main Compact Row */}
                      <View style={[styles.adMainRow, isWide && styles.adMainRowWide]}>
                        {/* Left: Seller, Tags, Headline & Dates */}
                        <View style={styles.adMainInfoCol}>
                          <View style={styles.inlineMetaRow}>
                            <Text style={styles.cardSeller} numberOfLines={1}>
                              {ad.seller_name || 'Service Provider'}
                            </Text>
                            <View style={styles.slotPill}>
                              <Text style={styles.slotPillTxt}>{slotLabel}</Text>
                            </View>
                            <View
                              style={[
                                styles.statusBadge,
                                isLive
                                  ? styles.statusLive
                                  : expiry.isExpired
                                  ? styles.statusExpired
                                  : styles.statusPaused,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.statusBadgeTxt,
                                  isLive
                                    ? styles.statusLiveTxt
                                    : expiry.isExpired
                                    ? styles.statusExpiredTxt
                                    : styles.statusPausedTxt,
                                ]}
                              >
                                {isLive ? '● LIVE' : expiry.isExpired ? 'EXPIRED' : 'PAUSED'}
                              </Text>
                            </View>
                            <Text style={styles.regionInline} numberOfLines={1}>
                              📍 {ad.target_state || 'All Malaysia'}
                            </Text>
                          </View>

                          <Text style={styles.adHeadlineLine} numberOfLines={1}>
                            {ad.headline || 'Default Provider Headline'}
                          </Text>

                          <View style={styles.inlineMetaRow}>
                            <Text style={styles.timeLine}>
                              <Text style={styles.timeKey}>Period: </Text>
                              {formatDateShort(ad.created_at)} → {formatDateCompact(ad.expires_at)}
                            </Text>
                            <View
                              style={[
                                styles.countdownPill,
                                expiry.isExpired
                                  ? styles.countdownExpired
                                  : expiry.isExpiringSoon
                                  ? styles.countdownSoon
                                  : styles.countdownOk,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.countdownTxt,
                                  expiry.isExpired
                                    ? styles.countdownExpiredTxt
                                    : expiry.isExpiringSoon
                                    ? styles.countdownSoonTxt
                                    : styles.countdownOkTxt,
                                ]}
                              >
                                {expiry.countdownText}
                              </Text>
                            </View>
                          </View>
                        </View>

                        {/* Middle/Right: Compact Live Banner Thumbnail (if exists) + Turn On/Off */}
                        <View style={[styles.adRightControls, isWide && styles.adRightControlsWide]}>
                          {ad.has_custom_banner && ad.banner_image_url ? (
                            <TouchableOpacity
                              activeOpacity={0.9}
                              style={styles.liveThumbWrap}
                              onPress={() =>
                                setPreviewImage({
                                  uri: ad.banner_image_url,
                                  title: `${ad.seller_name} · Live Banner`,
                                })
                              }
                            >
                              <Image
                                source={{ uri: ad.banner_image_url }}
                                style={styles.thumbImg}
                                resizeMode="cover"
                              />
                              <View style={styles.thumbZoomTag}>
                                <Text style={styles.thumbZoomTxt}>Live · Zoom</Text>
                              </View>
                            </TouchableOpacity>
                          ) : null}

                          {expiry.isExpired && !ad.is_active ? (
                            <View style={styles.disabledBtnCompact}>
                              <Text style={styles.disabledAdTxt}>Ended</Text>
                            </View>
                          ) : (
                            <TouchableOpacity
                              style={[
                                styles.toggleBtnCompact,
                                ad.is_active ? styles.pauseAdBtn : styles.resumeAdBtn,
                              ]}
                              onPress={() => handleToggleAdStatus(ad)}
                              disabled={isBusy}
                            >
                              {isBusy ? (
                                <ActivityIndicator size="small" color="#18181B" />
                              ) : (
                                <Text
                                  style={[
                                    styles.toggleAdTxt,
                                    ad.is_active ? { color: '#BE123C' } : { color: '#15803D' },
                                  ]}
                                >
                                  {expiry.isExpired
                                    ? 'Mark Off'
                                    : ad.is_active
                                    ? 'Turn Off'
                                    : 'Turn On'}
                                </Text>
                              )}
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>

                      {/* Last Rejected Reason (if no new submission yet) */}
                      {isCreativeRejected && !isCreativePending && ad.creative_reject_reason ? (
                        <View style={styles.lastRejectBox}>
                          <Text style={styles.lastRejectTxt} numberOfLines={2}>
                            Last declined: {ad.creative_reject_reason}
                          </Text>
                        </View>
                      ) : null}

                      {/* Compact Pending Creative Review Strip */}
                      {isCreativePending && (
                        <View style={[styles.creativeReviewBox, isWide && styles.creativeReviewWide]}>
                          {ad.pending_banner_url ? (
                            <TouchableOpacity
                              activeOpacity={0.9}
                              style={[styles.pendingThumbWrap, !isWide && { width: '100%', maxWidth: 320 }]}
                              onPress={() =>
                                setPreviewImage({
                                  uri: ad.pending_banner_url,
                                  title: `${ad.seller_name} · Pending Banner`,
                                })
                              }
                            >
                              <Image
                                source={{ uri: ad.pending_banner_url }}
                                style={styles.thumbImg}
                                resizeMode="cover"
                              />
                              <View style={styles.thumbZoomTag}>
                                <Text style={styles.thumbZoomTxt}>Inspect (8:3)</Text>
                              </View>
                            </TouchableOpacity>
                          ) : null}

                          <View style={styles.reviewTextCol}>
                            <Text style={styles.creativeReviewBadge}>
                              ⏳ PENDING CREATIVE APPROVAL
                            </Text>
                            {!ad.pending_banner_url && ad.ad_slot === 'hero_banner' ? (
                              <Text style={styles.noNewImgNote}>
                                Text / region update only (no new banner).
                              </Text>
                            ) : null}
                            <Text style={styles.reviewMeta} numberOfLines={2}>
                              <Text style={styles.timeKey}>Headline: </Text>
                              {ad.pending_headline || ad.headline}
                            </Text>
                            <Text style={styles.reviewMeta} numberOfLines={1}>
                              <Text style={styles.timeKey}>Region: </Text>
                              {ad.pending_target_state || ad.target_state}
                            </Text>
                          </View>

                          <View style={[styles.actionBtnGroup, isWide && styles.reviewBtnsWide]}>
                            <TouchableOpacity
                              style={styles.approveBtnCompact}
                              onPress={() => handleApproveCreative(ad)}
                              disabled={isBusy}
                            >
                              {isBusy ? (
                                <ActivityIndicator size="small" color="#18181B" />
                              ) : (
                                <Text style={styles.approveTxtCompact}>✓ Approve</Text>
                              )}
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.rejectBtnCompact}
                              onPress={() => openRejectCreativeModal(ad)}
                              disabled={isBusy}
                            >
                              <Text style={styles.rejectTxtCompact}>✕ Reject</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollPad}>
          <View style={styles.ratesMax}>
            <Text style={styles.secHead}>1. Subscription Plans & Early-Bird Quota</Text>
            <View style={styles.box}>
              {[
                { key: 'pro_monthly_myr', label: 'Pro Monthly Price (MYR)' },
                { key: 'pro_yearly_myr', label: 'Pro Yearly Price (MYR)' },
                { key: 'early_bird_limit', label: 'Early-Bird Free 30-Day Trial Quota' },
              ].map((f) => (
                <View key={f.key} style={styles.fieldRow}>
                  <Text style={styles.fLabel}>{f.label}</Text>
                  <TextInput
                    style={styles.fInput}
                    editable={canEditPricing}
                    keyboardType="numeric"
                    value={String(settings?.[f.key] ?? '')}
                    onChangeText={(v) => setSettings({ ...settings, [f.key]: v })}
                  />
                </View>
              ))}
            </View>

            <Text style={styles.secHead}>2. Order Commission & Buyer 5% Protection Fee</Text>
            <View style={styles.box}>
              {[
                { key: 'comm_free_pct', label: 'Free Seller Commission (%)' },
                { key: 'comm_monthly_pct', label: 'Pro Monthly Commission (%)' },
                { key: 'comm_yearly_pct', label: 'Pro Yearly Commission (%)' },
                { key: 'buyer_fee_pct', label: 'Buyer Protection Fee (%)' },
                { key: 'buyer_fee_min_myr', label: 'Buyer Fee Minimum (MYR)' },
                { key: 'buyer_fee_max_myr', label: 'Buyer Fee Maximum Cap (MYR)' },
              ].map((f) => (
                <View key={f.key} style={styles.fieldRow}>
                  <Text style={styles.fLabel}>{f.label}</Text>
                  <TextInput
                    style={styles.fInput}
                    editable={canEditPricing}
                    keyboardType="numeric"
                    value={String(settings?.[f.key] ?? '')}
                    onChangeText={(v) => setSettings({ ...settings, [f.key]: v })}
                  />
                </View>
              ))}
            </View>

            <Text style={styles.secHead}>3. Featured Ad Placements (MYR)</Text>
            <View style={styles.box}>
              {[
                { key: 'ad_hero_weekly_myr', label: '1. Regional Home Hero Banner - Weekly (MYR)' },
                { key: 'ad_hero_monthly_myr', label: '1. Regional Home Hero Banner - Monthly (MYR)' },
                { key: 'ad_category_weekly_myr', label: '2. Category & District Pool - Weekly (MYR)' },
                { key: 'ad_category_monthly_myr', label: '2. Category & District Pool - Monthly (MYR)' },
                { key: 'ad_featured_weekly_myr', label: '3. Local Featured Carousel - Weekly (MYR)' },
                { key: 'ad_featured_monthly_myr', label: '3. Local Featured Carousel - Monthly (MYR)' },
                { key: 'ad_urgent_lead_myr', label: '4. Urgent Job Lead Direct Push (MYR)' },
              ].map((f) => (
                <View key={f.key} style={styles.fieldRow}>
                  <Text style={styles.fLabel}>{f.label}</Text>
                  <TextInput
                    style={styles.fInput}
                    editable={canEditPricing}
                    keyboardType="numeric"
                    value={String(settings?.[f.key] ?? '')}
                    onChangeText={(v) => setSettings({ ...settings, [f.key]: v })}
                  />
                </View>
              ))}
            </View>

            {canEditPricing ? (
              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleSaveSettings}
                disabled={savingSettings}
              >
                {savingSettings ? (
                  <ActivityIndicator color="#18181B" />
                ) : (
                  <Text style={styles.saveBtnTxt}>Save Global Pricing Rules</Text>
                )}
              </TouchableOpacity>
            ) : (
              <Text style={styles.readOnlyNote}>Only Platform Owner can edit global rates.</Text>
            )}
          </View>
        </ScrollView>
      )}

      {/* Reject Creative Reason Modal */}
      <Modal visible={!!rejectTargetAd} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Reject Creative</Text>
            <Text style={styles.modalSub}>
              Tell {rejectTargetAd?.seller_name || 'the provider'} what to fix. Their existing live
              ad will remain active.
            </Text>

            <View style={styles.quickReasonsWrap}>
              {QUICK_REJECT_REASONS.map((reason) => (
                <TouchableOpacity
                  key={reason}
                  activeOpacity={0.8}
                  style={[
                    styles.quickReasonChip,
                    rejectReason === reason && styles.quickReasonChipActive,
                  ]}
                  onPress={() => setRejectReason(reason)}
                >
                  <Text style={styles.quickReasonTxt}>{reason}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              style={styles.reasonInput}
              multiline
              placeholder="Or type a custom reason..."
              placeholderTextColor="#94A3B8"
              value={rejectReason}
              onChangeText={setRejectReason}
            />

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setRejectTargetAd(null)}
              >
                <Text style={styles.modalCancelTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalConfirmRejectBtn} onPress={confirmRejectCreative}>
                <Text style={styles.modalConfirmRejectTxt}>Confirm Reject</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Fullscreen Banner Lightbox Modal */}
      <Modal visible={!!previewImage} transparent animationType="fade">
        <View style={styles.lightboxOverlay}>
          <View style={styles.lightboxTopBar}>
            <Text style={styles.lightboxTitle} numberOfLines={1}>
              {previewImage?.title}
            </Text>
            <TouchableOpacity
              style={styles.lightboxCloseBtn}
              onPress={() => setPreviewImage(null)}
            >
              <Text style={styles.lightboxCloseTxt}>✕ Close</Text>
            </TouchableOpacity>
          </View>
          {previewImage?.uri ? (
            <Image
              source={{ uri: previewImage.uri }}
              style={styles.lightboxImg}
              resizeMode="contain"
            />
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  innerMax: { width: '100%', maxWidth: 1120, alignSelf: 'center' },
  ratesMax: { width: '100%', maxWidth: 820, alignSelf: 'center' },
  scrollPad: { padding: 14, paddingBottom: 110 },

  switchBarWrap: {
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  switchRow: { flexDirection: 'row', gap: 8 },
  swBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swBtnActive: { backgroundColor: '#FDCB02' },
  swLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  swTxt: { fontSize: 12, fontWeight: '700', color: '#64748B' },
  swTxtActive: { color: '#18181B', fontWeight: '900' },
  alertBadge: {
    backgroundColor: '#E11D48',
    minWidth: 17,
    height: 17,
    borderRadius: 8.5,
    paddingHorizontal: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertBadgeTxt: { color: '#FFFFFF', fontSize: 9.5, fontWeight: '900' },

  // Compact Dark Summary Strip (shared by Orders & Ads)
  darkStrip: {
    backgroundColor: '#18181B',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 12,
    gap: 10,
  },
  darkStripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 20,
  },
  stripMainBlock: { flexShrink: 0 },
  stripLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#FDCB02',
    letterSpacing: 0.6,
  },
  stripBigVal: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
    marginTop: 1,
    fontVariant: ['tabular-nums'],
  },
  stripSubVal: {
    fontSize: 12,
    fontWeight: '600',
    color: '#A1A1AA',
  },
  stripMetricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  stripMetricItem: { alignItems: 'center', minWidth: 44 },
  stripMetricNum: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  stripMetricLbl: {
    fontSize: 10,
    fontWeight: '600',
    color: '#A1A1AA',
    marginTop: 1,
  },
  stripDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#27272A',
  },

  // Hero Capacity Sub-block
  heroCapLeft: { flex: 1, minWidth: 220, gap: 5 },
  heroCapTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heroCapCountRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  slotBarsRow: {
    flexDirection: 'row',
    gap: 4,
    flex: 1,
    maxWidth: 180,
  },
  slotBarSeg: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#27272A',
  },
  slotBarSegFilled: { backgroundColor: '#FDCB02' },
  capacityPill: {
    backgroundColor: 'rgba(34, 197, 94, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.45)',
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 999,
  },
  capacityPillFull: {
    backgroundColor: 'rgba(225, 29, 72, 0.18)',
    borderColor: 'rgba(244, 63, 94, 0.55)',
  },
  capacityPillTxt: {
    fontSize: 9,
    fontWeight: '900',
    color: '#86EFAC',
    letterSpacing: 0.3,
  },
  capacityPillTxtFull: { color: '#FDA4AF' },

  // Filters
  filterGroupBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 10,
  },
  filterLine: { gap: 8 },
  filterLineSplit: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  filterLineLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  filterGroupLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.5,
    minWidth: 42,
  },
  listToolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 10,
  },
  chipRow: { gap: 6, alignItems: 'center' },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterChipActive: {
    backgroundColor: '#18181B',
    borderColor: '#18181B',
  },
  filterChipSlotActive: {
    backgroundColor: '#FEF9C3',
    borderColor: '#FDCB02',
  },
  filterChipTxt: { fontSize: 11, fontWeight: '700', color: '#475569' },
  filterChipTxtActive: { color: '#FDCB02', fontWeight: '800' },
  filterChipSlotTxtActive: { color: '#18181B', fontWeight: '800' },

  listHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  secHead: {
    fontSize: 11,
    fontWeight: '900',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 6,
    marginTop: 6,
  },
  refreshBtn: { paddingHorizontal: 4, paddingVertical: 4 },
  refreshLink: { fontSize: 11.5, fontWeight: '700', color: '#475569' },
  resetLink: { fontSize: 11.5, fontWeight: '700', color: '#B45309', textDecorationLine: 'underline' },

  listStack: { gap: 8 },
  emptyBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 32,
    paddingHorizontal: 16,
  },
  emptyTxt: { textAlign: 'center', color: '#94A3B8', fontWeight: '700', fontSize: 12.5 },

  // Compact Shared Card
  compactCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 8,
  },
  pendingCardBorder: {
    borderColor: '#FDCB02',
    borderWidth: 1.5,
  },
  expiredCard: { opacity: 0.72 },
  inlineMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  cardSeller: { fontSize: 13.5, fontWeight: '900', color: '#18181B' },
  regionInline: { fontSize: 11, fontWeight: '600', color: '#64748B' },
  timeLine: { fontSize: 11, color: '#475569', fontVariant: ['tabular-nums'] },
  timeKey: { fontWeight: '800', color: '#1E293B' },

  // Order Row Layout
  orderRowWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  orderInfoCol: { flex: 1.5, minWidth: 0, gap: 3 },
  orderItemTitle: { fontSize: 12, fontWeight: '600', color: '#475569' },
  orderTimeCol: { gap: 2 },
  orderTimeColWide: { flex: 1, minWidth: 185 },
  orderActionCol: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  orderActionColWide: {
    paddingTop: 0,
    borderTopWidth: 0,
    justifyContent: 'flex-end',
    flexShrink: 0,
    minWidth: 260,
  },
  orderAmt: {
    fontSize: 14,
    fontWeight: '900',
    color: '#15803D',
    fontVariant: ['tabular-nums'],
    minWidth: 88,
    textAlign: 'right',
  },
  typePill: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  typePillAd: { backgroundColor: '#18181B' },
  typePillSub: { backgroundColor: '#E0E7FF' },
  typePillTxt: { fontSize: 8.5, fontWeight: '900', letterSpacing: 0.3 },
  typePillAdTxt: { color: '#FDCB02' },
  typePillSubTxt: { color: '#3730A3' },
  durationPill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  durationPillTxt: { fontSize: 9, fontWeight: '800', color: '#475569' },

  // Ad Main Row Layout
  adMainRow: { gap: 8 },
  adMainRowWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  adMainInfoCol: { flex: 1, minWidth: 0, gap: 4 },
  adHeadlineLine: { fontSize: 12, color: '#334155', fontWeight: '500' },
  adRightControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
  },
  adRightControlsWide: {
    justifyContent: 'flex-end',
    flexShrink: 0,
  },
  liveThumbWrap: {
    width: 168,
    aspectRatio: 8 / 3,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: '#E2E8F0',
    position: 'relative',
  },
  pendingThumbWrap: {
    width: 248,
    aspectRatio: 8 / 3,
    borderRadius: 7,
    overflow: 'hidden',
    backgroundColor: '#E2E8F0',
    position: 'relative',
    flexShrink: 0,
  },
  thumbImg: { width: '100%', height: '100%' },
  thumbZoomTag: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: 'rgba(24, 24, 27, 0.78)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  thumbZoomTxt: { color: '#FFFFFF', fontSize: 9, fontWeight: '700' },

  // Pills & Badges
  slotPill: { backgroundColor: '#18181B', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  slotPillTxt: { fontSize: 8.5, fontWeight: '900', color: '#FDCB02', letterSpacing: 0.3 },
  statusBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
  statusLive: { backgroundColor: '#DCFCE7' },
  statusPaused: { backgroundColor: '#FFE4E6' },
  statusExpired: { backgroundColor: '#E2E8F0' },
  statusBadgeTxt: { fontSize: 9, fontWeight: '900', letterSpacing: 0.3 },
  statusLiveTxt: { color: '#15803D' },
  statusPausedTxt: { color: '#BE123C' },
  statusExpiredTxt: { color: '#475569' },

  countdownPill: { paddingHorizontal: 7, paddingVertical: 1.5, borderRadius: 999 },
  countdownOk: { backgroundColor: '#DCFCE7' },
  countdownSoon: { backgroundColor: '#FEF3C7' },
  countdownExpired: { backgroundColor: '#E2E8F0' },
  countdownTxt: { fontSize: 9.5, fontWeight: '800', fontVariant: ['tabular-nums'] },
  countdownOkTxt: { color: '#15803D' },
  countdownSoonTxt: { color: '#B45309' },
  countdownExpiredTxt: { color: '#475569' },

  // Pending Creative Review Strip
  creativeReviewBox: {
    backgroundColor: '#FEFCE8',
    borderWidth: 1,
    borderColor: '#FDCB02',
    borderRadius: 8,
    padding: 10,
    gap: 10,
  },
  creativeReviewWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  reviewTextCol: { flex: 1, minWidth: 0, gap: 2 },
  creativeReviewBadge: { fontSize: 9.5, fontWeight: '900', color: '#854D0E', letterSpacing: 0.3 },
  reviewMeta: { fontSize: 11.5, color: '#334155', lineHeight: 16 },
  noNewImgNote: { fontSize: 11, color: '#854D0E', fontStyle: 'italic' },
  reviewBtnsWide: { flexShrink: 0 },

  lastRejectBox: {
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
    borderRadius: 6,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  lastRejectTxt: { fontSize: 11, color: '#BE123C', fontWeight: '600' },

  // Compact Buttons
  actionBtnGroup: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  approveBtnCompact: {
    backgroundColor: '#FDCB02',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 82,
  },
  approveTxtCompact: { fontSize: 11.5, fontWeight: '900', color: '#18181B' },
  rejectBtnCompact: {
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 70,
  },
  rejectTxtCompact: { fontSize: 11.5, fontWeight: '800', color: '#E11D48' },
  toggleBtnCompact: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 74,
  },
  pauseAdBtn: { backgroundColor: '#FFF1F2', borderWidth: 1, borderColor: '#FECDD3' },
  resumeAdBtn: { backgroundColor: '#DCFCE7', borderWidth: 1, borderColor: '#86EFAC' },
  disabledBtnCompact: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 7,
    alignItems: 'center',
  },
  toggleAdTxt: { fontSize: 11, fontWeight: '800' },
  disabledAdTxt: { fontSize: 11, fontWeight: '700', color: '#64748B' },

  // Rates Tab
  box: {
    backgroundColor: '#FFF',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
  },
  fieldRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderColor: '#F1F5F9',
  },
  fLabel: { flex: 1, fontSize: 12, fontWeight: '700', color: '#334155', paddingRight: 10 },
  fInput: {
    width: 88,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 6,
    textAlign: 'right',
    fontSize: 12.5,
    fontWeight: '800',
    color: '#18181B',
  },
  saveBtn: {
    backgroundColor: '#FDCB02',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 999,
    alignItems: 'center',
    alignSelf: 'center',
    marginTop: 8,
  },
  saveBtnTxt: { fontSize: 13, fontWeight: '900', color: '#18181B' },
  readOnlyNote: { textAlign: 'center', fontSize: 12, color: '#64748B', marginTop: 10 },

  // Reject Reason Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 18,
  },
  modalTitle: { fontSize: 16, fontWeight: '900', color: '#18181B', marginBottom: 4 },
  modalSub: { fontSize: 12, color: '#64748B', lineHeight: 17, marginBottom: 10 },
  quickReasonsWrap: { gap: 6, marginBottom: 10 },
  quickReasonChip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  quickReasonChipActive: {
    backgroundColor: '#FEFCE8',
    borderColor: '#FDCB02',
  },
  quickReasonTxt: { fontSize: 11.5, color: '#334155', fontWeight: '600', lineHeight: 16 },
  reasonInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    padding: 10,
    minHeight: 68,
    fontSize: 12.5,
    color: '#18181B',
    backgroundColor: '#F8FAFC',
    textAlignVertical: 'top',
    ...Platform.select({ web: { outlineStyle: 'none' as any }, default: {} }),
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
  },
  modalCancelTxt: { fontSize: 12.5, fontWeight: '700', color: '#475569' },
  modalConfirmRejectBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#E11D48',
    alignItems: 'center',
  },
  modalConfirmRejectTxt: { fontSize: 12.5, fontWeight: '800', color: '#FFFFFF' },

  // Lightbox Modal
  lightboxOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.92)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  lightboxTopBar: {
    position: 'absolute',
    top: 40,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    zIndex: 20,
  },
  lightboxTitle: { flex: 1, color: '#FFFFFF', fontSize: 13.5, fontWeight: '700' },
  lightboxCloseBtn: {
    backgroundColor: '#FDCB02',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  lightboxCloseTxt: { fontSize: 12, fontWeight: '800', color: '#18181B' },
  lightboxImg: { width: '100%', height: '74%' },
});