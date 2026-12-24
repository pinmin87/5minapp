// components/admin/AdminMonetizationTab.tsx (Clickable Seller Names -> Public Profile + Unified Per-Product Tabs: Pro Subscription + 4 Ad Types + Rates | Inline Review & Approve)
import { router } from 'expo-router';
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
const PROFILE_CACHE_KEY = '5min_provider_profile_cache_v5';

type MainTabKey =
  | 'subscription'
  | 'hero_banner'
  | 'featured_strip'
  | 'urgent_lead'
  | 'category_top'
  | 'rates';

type AdSlotKey = 'hero_banner' | 'featured_strip' | 'urgent_lead' | 'category_top';
type SubFilterKey = 'all' | 'pending' | 'active' | 'history';
type AdFilterKey = 'all' | 'review' | 'live' | 'paused' | 'expired' | 'rejected';

const AD_SLOT_TABS: { key: AdSlotKey; label: string; shortDesc: string }[] = [
  { key: 'hero_banner', label: 'Hero Banner', shortDesc: 'Home top 5-slot carousel (1440 × 540)' },
  { key: 'featured_strip', label: 'Featured Row', shortDesc: 'Home featured local providers row' },
  { key: 'urgent_lead', label: 'Urgent Lead', shortDesc: 'Job board top priority strip' },
  { key: 'category_top', label: 'Category Top', shortDesc: 'Category & district sponsored pool' },
];

const QUICK_REJECT_REASONS = [
  'Blurry or low-resolution image. Please upload 1440 × 540 px.',
  'Text or logo is cropped on the edges. Keep it inside the center safe zone.',
  'Contains unverified claims, misleading pricing, or restricted content.',
  'Headline or banner does not match your registered service category.',
];

const clearLocalCaches = (includeProfile = false) => {
  const g = global as any;
  if (g.CatDoesStore) {
    delete g.CatDoesStore[ADS_CACHE_KEY];
    if (includeProfile) delete g.CatDoesStore[PROFILE_CACHE_KEY];
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(ADS_CACHE_KEY);
      if (includeProfile) window.localStorage.removeItem(PROFILE_CACHE_KEY);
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
  const isWide = width >= 840;
  const isMedium = width >= 620;

  const [mainTab, setMainTab] = useState<MainTabKey>('subscription');
  const [subFilter, setSubFilter] = useState<SubFilterKey>('all');
  const [adFilter, setAdFilter] = useState<AdFilterKey>('all');

  const [requests, setRequests] = useState<any[]>([]);
  const [activeAds, setActiveAds] = useState<any[]>([]);
  const [proProfiles, setProProfiles] = useState<any[]>([]);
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
      const [reqRes, adsRes, proRes, setRes] = await Promise.all([
        supabase.from('monetization_requests').select('*').order('created_at', { ascending: false }),
        supabase.from('active_ads').select('*').order('created_at', { ascending: false }),
        supabase
          .from('profiles')
          .select(
            'id, display_name, full_name, avatar_url, is_subscribed, subscription_plan, subscription_expires_at, service_state, created_at'
          )
          .eq('is_subscribed', true)
          .order('created_at', { ascending: false }),
        supabase.from('monetization_settings').select('*').eq('id', 1).maybeSingle(),
      ]);

      const nextReqs = reqRes.data || [];
      const nextAds = adsRes.data || [];
      setRequests(nextReqs);
      setActiveAds(nextAds);
      setProProfiles(proRes.data || []);
      setSettings(setRes.data || {});

      // On first load, jump directly to the first tab with pending approvals
      if (!didAutoPickTabRef.current) {
        didAutoPickTabRef.current = true;
        const hasPendingSub = nextReqs.some(
          (r: any) => r.request_type === 'subscription' && r.status === 'pending'
        );
        if (hasPendingSub) {
          setMainTab('subscription');
        } else {
          const firstPendingSlot = AD_SLOT_TABS.find(({ key }) => {
            const hasOrd = nextReqs.some(
              (r: any) =>
                r.request_type === 'ad_boost' && r.item_code === key && r.status === 'pending'
            );
            const hasCreative = nextAds.some(
              (a: any) => a.ad_slot === key && a.creative_status === 'pending_review'
            );
            return hasOrd || hasCreative;
          });
          if (firstPendingSlot) setMainTab(firstPendingSlot.key);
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

  const handleSelectMainTab = (next: MainTabKey) => {
    setMainTab(next);
    setSubFilter('all');
    setAdFilter('all');
  };

  const handleOpenProviderProfile = (sellerId?: string | null) => {
    if (!sellerId) {
      showBanner?.('error', 'Provider profile ID not found.');
      return;
    }
    router.push({ pathname: '/public-profile', params: { id: sellerId } });
  };

  const renderSellerName = (sellerId?: string | null, rawName?: string | null) => {
    const displayName = rawName || 'Service Provider';
    if (!sellerId) {
      return (
        <Text style={styles.cardSeller} numberOfLines={1}>
          {displayName}
        </Text>
      );
    }
    return (
      <TouchableOpacity
        activeOpacity={0.65}
        hitSlop={{ top: 6, bottom: 6, left: 4, right: 6 }}
        style={styles.sellerLinkBtn}
        accessibilityRole="link"
        accessibilityLabel={`View ${displayName} profile`}
        onPress={() => handleOpenProviderProfile(sellerId)}
      >
        <Text style={styles.cardSellerLink} numberOfLines={1}>
          {displayName}
        </Text>
        <Text style={styles.sellerLinkArrow}>↗</Text>
      </TouchableOpacity>
    );
  };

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
        clearLocalCaches(true);
      } else if (req.request_type === 'ad_boost') {
        await supabase.from('profiles').update({ is_featured_ad: true }).eq('id', req.seller_id);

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
        clearLocalCaches(false);
      }

      showBanner('success', `Approved & activated "${req.item_label}" for ${req.seller_name}!`);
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
      showBanner('success', `Order rejected for ${req.seller_name}.`);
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
      clearLocalCaches(false);
      showBanner(
        'success',
        ad.is_active
          ? `Creative approved & published live for ${ad.seller_name}!`
          : `Creative approved for ${ad.seller_name}. Tap "Turn On" to publish.`
      );
      await loadMonetization();
    } catch (err: any) {
      showBanner('error', `Approve creative failed: ${err.message}`);
    } finally {
      setBusyId(null);
    }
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
      clearLocalCaches(false);
      showBanner('success', `Creative declined for ${ad.seller_name}.`);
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
      clearLocalCaches(false);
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

  // Compute badge counts per tab (pending orders + pending creative reviews)
  const subRequests = requests.filter((r) => r.request_type === 'subscription');
  const pendingSubOrders = subRequests.filter((r) => r.status === 'pending');
  const historySubOrders = subRequests.filter((r) => r.status !== 'pending');
  const subApprovedRevenue = subRequests
    .filter((r) => r.status === 'approved')
    .reduce((sum, r) => sum + (Number(r.amount_myr) || 0), 0);

  const getSlotStats = (slotKey: AdSlotKey) => {
    const slotOrders = requests.filter(
      (r) => r.request_type === 'ad_boost' && r.item_code === slotKey
    );
    const slotAds = activeAds.filter((a) => a.ad_slot === slotKey);
    const pendingOrders = slotOrders.filter((r) => r.status === 'pending');
    const rejectedOrders = slotOrders.filter((r) => r.status === 'rejected');
    const pendingCreatives = slotAds.filter((a) => a.creative_status === 'pending_review');
    const liveAds = slotAds.filter((a) => !!a.is_active && !getExpiryInfo(a.expires_at).isExpired);
    const pausedAds = slotAds.filter((a) => !a.is_active && !getExpiryInfo(a.expires_at).isExpired);
    const expiredAds = slotAds.filter((a) => getExpiryInfo(a.expires_at).isExpired);
    const expiringSoon = liveAds.filter((a) => getExpiryInfo(a.expires_at).isExpiringSoon).length;
    const revenue = slotOrders
      .filter((r) => r.status === 'approved')
      .reduce((sum, r) => sum + (Number(r.amount_myr) || 0), 0);

    return {
      slotOrders,
      slotAds,
      pendingOrders,
      rejectedOrders,
      pendingCreatives,
      liveAds,
      pausedAds,
      expiredAds,
      expiringSoon,
      revenue,
      needsReviewCount: pendingOrders.length + pendingCreatives.length,
    };
  };

  const totalApprovedRevenue = requests
    .filter((r) => r.status === 'approved')
    .reduce((sum, r) => sum + (Number(r.amount_myr) || 0), 0);

  const topTabs: { key: MainTabKey; label: string; alertCount: number; subtleCount?: number }[] = [
    {
      key: 'subscription',
      label: 'Pro Subscription',
      alertCount: pendingSubOrders.length,
      subtleCount: proProfiles.length,
    },
    ...AD_SLOT_TABS.map((t) => {
      const st = getSlotStats(t.key);
      return {
        key: t.key,
        label: t.label,
        alertCount: st.needsReviewCount,
        subtleCount: st.liveAds.length,
      };
    }),
    { key: 'rates', label: 'Rates', alertCount: 0 },
  ];

  // Reusable compact card for a pending / rejected / historical monetization_request
  const renderOrderCard = (r: any, labelTag: string) => {
    const isPending = r.status === 'pending';
    const isApproved = r.status === 'approved';
    const isBusy = busyId === r.id;
    const durationDays = r.duration_days || (r.request_type === 'ad_boost' ? 7 : 30);

    return (
      <View
        key={`req_${r.id}`}
        style={[
          styles.compactCard,
          isPending && styles.pendingCardBorder,
          isMedium && styles.rowWide,
        ]}
      >
        <View style={styles.colInfo}>
          <View style={styles.inlineMetaRow}>
            {renderSellerName(r.seller_id, r.seller_name)}
            <View style={[styles.typePill, isPending ? styles.typePillPending : styles.typePillNeutral]}>
              <Text
                style={[
                  styles.typePillTxt,
                  isPending ? styles.typePillPendingTxt : styles.typePillNeutralTxt,
                ]}
              >
                {labelTag}
              </Text>
            </View>
            <View style={styles.durationPill}>
              <Text style={styles.durationPillTxt}>{durationDays}d</Text>
            </View>
          </View>
          <Text style={styles.cardSubTitle} numberOfLines={1}>
            {r.item_label || r.item_code}
          </Text>
        </View>

        <View style={[styles.colTime, isMedium && styles.colTimeWide]}>
          <Text style={styles.timeLine}>
            <Text style={styles.timeKey}>Ordered: </Text>
            {formatDateCompact(r.created_at)}
          </Text>
          {isApproved && r.approved_at ? (
            <Text style={[styles.timeLine, { color: '#15803D' }]}>
              <Text style={[styles.timeKey, { color: '#15803D' }]}>Approved: </Text>
              {formatDateCompact(r.approved_at)}
            </Text>
          ) : isPending ? (
            <Text style={[styles.timeLine, { color: '#B45309' }]}>
              Runs {durationDays}d upon approval
            </Text>
          ) : (
            <Text style={[styles.timeLine, { color: '#BE123C' }]}>Declined</Text>
          )}
        </View>

        <View style={[styles.colActions, isMedium && styles.colActionsWide]}>
          <Text style={styles.orderAmt}>MYR {Number(r.amount_myr || 0).toFixed(2)}</Text>
          {isPending ? (
            <View style={styles.btnGroup}>
              <TouchableOpacity
                style={styles.approveBtn}
                onPress={() => handleApproveRequest(r)}
                disabled={isBusy}
              >
                {isBusy ? (
                  <ActivityIndicator size="small" color="#18181B" />
                ) : (
                  <Text style={styles.approveTxt}>✓ Approve</Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.rejectBtn}
                onPress={() => handleRejectRequest(r)}
                disabled={isBusy}
              >
                <Text style={styles.rejectTxt}>✕ Reject</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={[styles.statusBadge, isApproved ? styles.statusLive : styles.statusPaused]}>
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
  };

  // Render Pro Subscription tab
  const renderSubscriptionTab = () => {
    const sortedPros = [...proProfiles].sort((a, b) => {
      const aExp = a.subscription_expires_at ? new Date(a.subscription_expires_at).getTime() : Infinity;
      const bExp = b.subscription_expires_at ? new Date(b.subscription_expires_at).getTime() : Infinity;
      return aExp - bExp;
    });

    const showPending = subFilter === 'all' || subFilter === 'pending';
    const showActive = subFilter === 'all' || subFilter === 'active';
    const showHistory = subFilter === 'history';

    const chips: { id: SubFilterKey; label: string }[] = [
      { id: 'all', label: `All (${pendingSubOrders.length + sortedPros.length})` },
      { id: 'pending', label: `Pending (${pendingSubOrders.length})` },
      { id: 'active', label: `Active Pro (${sortedPros.length})` },
      { id: 'history', label: `History (${historySubOrders.length})` },
    ];

    return (
      <View style={styles.innerMax}>
        <View style={[styles.darkStrip, isMedium && styles.darkStripRow]}>
          <View style={styles.stripMainBlock}>
            <Text style={styles.stripLabel}>PRO SUBSCRIPTION</Text>
            <Text style={styles.stripBigVal}>
              {sortedPros.length} <Text style={styles.stripSubVal}>active members</Text>
            </Text>
          </View>
          <View style={styles.stripMetricsRow}>
            <View style={styles.stripMetricItem}>
              <Text style={[styles.stripMetricNum, pendingSubOrders.length > 0 && { color: '#FDCB02' }]}>
                {pendingSubOrders.length}
              </Text>
              <Text style={styles.stripMetricLbl}>Pending</Text>
            </View>
            <View style={styles.stripDivider} />
            <View style={styles.stripMetricItem}>
              <Text style={styles.stripMetricNum}>MYR {subApprovedRevenue.toFixed(0)}</Text>
              <Text style={styles.stripMetricLbl}>Sub Rev</Text>
            </View>
            <View style={styles.stripDivider} />
            <View style={styles.stripMetricItem}>
              <Text style={styles.stripMetricNum}>MYR {totalApprovedRevenue.toFixed(0)}</Text>
              <Text style={styles.stripMetricLbl}>All Rev</Text>
            </View>
          </View>
        </View>

        <View style={styles.toolbarRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {chips.map((c) => (
              <TouchableOpacity
                key={c.id}
                activeOpacity={0.8}
                style={[styles.filterChip, subFilter === c.id && styles.filterChipActive]}
                onPress={() => setSubFilter(c.id)}
              >
                <Text style={[styles.filterChipTxt, subFilter === c.id && styles.filterChipTxtActive]}>
                  {c.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <TouchableOpacity onPress={loadMonetization} style={styles.refreshBtn}>
            <Text style={styles.refreshLink}>↻ Refresh</Text>
          </TouchableOpacity>
        </View>

        {showPending && pendingSubOrders.length > 0 && (
          <View style={styles.groupBlock}>
            <Text style={styles.secHead}>Pending Approval ({pendingSubOrders.length})</Text>
            <View style={styles.listStack}>
              {pendingSubOrders.map((r) => renderOrderCard(r, 'NEW ORDER'))}
            </View>
          </View>
        )}

        {showActive && (
          <View style={styles.groupBlock}>
            <Text style={styles.secHead}>Active Pro Members ({sortedPros.length})</Text>
            {sortedPros.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTxt}>No active Pro subscribers yet.</Text>
              </View>
            ) : (
              <View style={styles.listStack}>
                {sortedPros.map((p) => {
                  const name = p.display_name || p.full_name || 'Service Provider';
                  const planLabel = p.subscription_plan === 'yearly' ? 'Yearly Pro' : 'Monthly Pro';
                  const expiry = getExpiryInfo(p.subscription_expires_at);
                  return (
                    <View
                      key={`pro_${p.id}`}
                      style={[styles.compactCard, isMedium && styles.rowWide]}
                    >
                      <View style={styles.colInfo}>
                        <View style={styles.inlineMetaRow}>
                          {renderSellerName(p.id, name)}
                          <View style={styles.typePillSub}>
                            <Text style={styles.typePillSubTxt}>{planLabel.toUpperCase()}</Text>
                          </View>
                          {p.service_state ? (
                            <Text style={styles.regionInline} numberOfLines={1}>
                              📍 {p.service_state}
                            </Text>
                          ) : null}
                        </View>
                      </View>

                      <View style={[styles.colTime, isMedium && styles.colTimeWide]}>
                        <Text style={styles.timeLine}>
                          <Text style={styles.timeKey}>Expires: </Text>
                          {p.subscription_expires_at
                            ? formatDateCompact(p.subscription_expires_at)
                            : 'Not set'}
                        </Text>
                      </View>

                      <View style={[styles.colActions, isMedium && styles.colActionsRight]}>
                        {p.subscription_expires_at ? (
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
                        ) : null}
                        <View style={[styles.statusBadge, styles.statusLive]}>
                          <Text style={[styles.statusBadgeTxt, styles.statusLiveTxt]}>● PRO</Text>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {subFilter === 'pending' && pendingSubOrders.length === 0 && (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTxt}>No pending subscription orders.</Text>
          </View>
        )}

        {showHistory && (
          <View style={styles.groupBlock}>
            <Text style={styles.secHead}>Order History ({historySubOrders.length})</Text>
            {historySubOrders.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTxt}>No past subscription orders yet.</Text>
              </View>
            ) : (
              <View style={styles.listStack}>
                {historySubOrders.map((r) => renderOrderCard(r, 'PRO PLAN'))}
              </View>
            )}
          </View>
        )}
      </View>
    );
  };

  // Render a single Ad Slot tab (Hero Banner / Featured Row / Urgent Lead / Category Top)
  const renderAdSlotTab = (slotKey: AdSlotKey) => {
    const meta = AD_SLOT_TABS.find((t) => t.key === slotKey)!;
    const stats = getSlotStats(slotKey);
    const isHero = slotKey === 'hero_banner';
    const isHeroFull = isHero && liveHeroAdsCount >= MAX_HERO_SLIDES;

    const showPendingOrders = adFilter === 'all' || adFilter === 'review';
    const showRejectedOrders = adFilter === 'rejected';

    const visibleAds = stats.slotAds
      .filter((ad) => {
        const expired = getExpiryInfo(ad.expires_at).isExpired;
        if (adFilter === 'review') return ad.creative_status === 'pending_review';
        if (adFilter === 'live') return !!ad.is_active && !expired;
        if (adFilter === 'paused') return !ad.is_active && !expired;
        if (adFilter === 'expired') return expired;
        if (adFilter === 'rejected') return ad.creative_status === 'rejected';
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

    const rejectedCreativeCount = stats.slotAds.filter(
      (a) => a.creative_status === 'rejected'
    ).length;
    const rejectedTotal = stats.rejectedOrders.length + rejectedCreativeCount;

    const chips: { id: AdFilterKey; label: string }[] = [
      { id: 'all', label: `All (${stats.pendingOrders.length + stats.slotAds.length})` },
      { id: 'review', label: `Needs Review (${stats.needsReviewCount})` },
      { id: 'live', label: `Live (${stats.liveAds.length})` },
      { id: 'paused', label: `Paused (${stats.pausedAds.length})` },
      { id: 'expired', label: `Expired (${stats.expiredAds.length})` },
      ...(rejectedTotal > 0 ? [{ id: 'rejected' as AdFilterKey, label: `Rejected (${rejectedTotal})` }] : []),
    ];

    const hasAnyVisible =
      (showPendingOrders && stats.pendingOrders.length > 0) ||
      visibleAds.length > 0 ||
      (showRejectedOrders && stats.rejectedOrders.length > 0);

    return (
      <View style={styles.innerMax}>
        {/* Slim Dark Summary Strip tailored to this slot */}
        <View style={[styles.darkStrip, isWide && styles.darkStripRow]}>
          <View style={styles.stripMainBlock}>
            <View style={styles.inlineMetaRow}>
              <Text style={styles.stripLabel}>{meta.label.toUpperCase()}</Text>
              {isHero && (
                <View style={[styles.capacityPill, isHeroFull && styles.capacityPillFull]}>
                  <Text style={[styles.capacityPillTxt, isHeroFull && styles.capacityPillTxtFull]}>
                    {isHeroFull ? 'FULL' : `${MAX_HERO_SLIDES - liveHeroAdsCount} OPEN`}
                  </Text>
                </View>
              )}
            </View>
            {isHero ? (
              <View style={styles.heroCapCountRow}>
                <Text style={styles.stripBigVal}>
                  {liveHeroAdsCount}{' '}
                  <Text style={styles.stripSubVal}>/ {MAX_HERO_SLIDES} live</Text>
                </Text>
                <View style={styles.slotBarsRow}>
                  {Array.from({ length: MAX_HERO_SLIDES }).map((_, idx) => (
                    <View
                      key={`bar_${idx}`}
                      style={[styles.slotBarSeg, idx < liveHeroAdsCount && styles.slotBarSegFilled]}
                    />
                  ))}
                </View>
              </View>
            ) : (
              <Text style={styles.stripBigVal}>
                {stats.liveAds.length} <Text style={styles.stripSubVal}>live · {meta.shortDesc}</Text>
              </Text>
            )}
          </View>

          <View style={styles.stripMetricsRow}>
            <View style={styles.stripMetricItem}>
              <Text style={[styles.stripMetricNum, stats.needsReviewCount > 0 && { color: '#FDCB02' }]}>
                {stats.needsReviewCount}
              </Text>
              <Text style={styles.stripMetricLbl}>Review</Text>
            </View>
            <View style={styles.stripDivider} />
            <View style={styles.stripMetricItem}>
              <Text style={[styles.stripMetricNum, stats.expiringSoon > 0 && { color: '#FDCB02' }]}>
                {stats.expiringSoon}
              </Text>
              <Text style={styles.stripMetricLbl}>≤ 2d left</Text>
            </View>
            <View style={styles.stripDivider} />
            <View style={styles.stripMetricItem}>
              <Text style={styles.stripMetricNum}>{stats.pausedAds.length}</Text>
              <Text style={styles.stripMetricLbl}>Paused</Text>
            </View>
            {stats.revenue > 0 && (
              <>
                <View style={styles.stripDivider} />
                <View style={styles.stripMetricItem}>
                  <Text style={styles.stripMetricNum}>MYR {stats.revenue.toFixed(0)}</Text>
                  <Text style={styles.stripMetricLbl}>Rev</Text>
                </View>
              </>
            )}
          </View>
        </View>

        {/* Status Filter Pills + Refresh */}
        <View style={styles.toolbarRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {chips.map((c) => (
              <TouchableOpacity
                key={c.id}
                activeOpacity={0.8}
                style={[styles.filterChip, adFilter === c.id && styles.filterChipActive]}
                onPress={() => setAdFilter(c.id)}
              >
                <Text style={[styles.filterChipTxt, adFilter === c.id && styles.filterChipTxtActive]}>
                  {c.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <TouchableOpacity onPress={loadMonetization} style={styles.refreshBtn}>
            <Text style={styles.refreshLink}>↻ Refresh</Text>
          </TouchableOpacity>
        </View>

        {!hasAnyVisible ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTxt}>
              No {meta.label.toLowerCase()} records match this filter.
            </Text>
          </View>
        ) : (
          <View style={styles.listStack}>
            {/* 1. Pending New Orders (waiting to be activated into active_ads) */}
            {showPendingOrders &&
              stats.pendingOrders.map((r) => renderOrderCard(r, 'NEW ORDER'))}

            {/* 2. Active / Pending-Creative / Paused / Expired Ads */}
            {visibleAds.map((ad) => {
              const isCreativePending = ad.creative_status === 'pending_review';
              const isCreativeRejected = ad.creative_status === 'rejected';
              const expiry = getExpiryInfo(ad.expires_at);
              const isLive = !!ad.is_active && !expiry.isExpired;
              const isBusy = busyId === ad.id;

              return (
                <View
                  key={`ad_${ad.id}`}
                  style={[
                    styles.compactCard,
                    isCreativePending && styles.pendingCardBorder,
                    expiry.isExpired && styles.expiredCard,
                  ]}
                >
                  <View style={[styles.adMainRow, isWide && styles.rowWide]}>
                    <View style={styles.colInfo}>
                      <View style={styles.inlineMetaRow}>
                        {renderSellerName(ad.seller_id, ad.seller_name)}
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

                      <Text style={styles.cardSubTitle} numberOfLines={1}>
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

                    <View style={[styles.colActions, isWide && styles.colActionsRight]}>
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
                        <View style={styles.disabledBtn}>
                          <Text style={styles.disabledBtnTxt}>Ended</Text>
                        </View>
                      ) : (
                        <TouchableOpacity
                          style={[styles.toggleBtn, ad.is_active ? styles.pauseBtn : styles.resumeBtn]}
                          onPress={() => handleToggleAdStatus(ad)}
                          disabled={isBusy}
                        >
                          {isBusy ? (
                            <ActivityIndicator size="small" color="#18181B" />
                          ) : (
                            <Text
                              style={[
                                styles.toggleBtnTxt,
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

                  {isCreativeRejected && !isCreativePending && ad.creative_reject_reason ? (
                    <View style={styles.lastRejectBox}>
                      <Text style={styles.lastRejectTxt} numberOfLines={2}>
                        Last creative declined: {ad.creative_reject_reason}
                      </Text>
                    </View>
                  ) : null}

                  {/* Inline Pending Creative Review Strip */}
                  {isCreativePending && (
                    <View style={[styles.creativeReviewBox, isWide && styles.creativeReviewWide]}>
                      {ad.pending_banner_url ? (
                        <TouchableOpacity
                          activeOpacity={0.9}
                          style={[
                            styles.pendingThumbWrap,
                            !isWide && { width: '100%', maxWidth: 320 },
                          ]}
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
                        <Text style={styles.creativeReviewBadge}>⏳ PENDING CREATIVE</Text>
                        {!ad.pending_banner_url && isHero ? (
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

                      <View style={styles.btnGroup}>
                        <TouchableOpacity
                          style={styles.approveBtn}
                          onPress={() => handleApproveCreative(ad)}
                          disabled={isBusy}
                        >
                          {isBusy ? (
                            <ActivityIndicator size="small" color="#18181B" />
                          ) : (
                            <Text style={styles.approveTxt}>✓ Approve</Text>
                          )}
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.rejectBtn}
                          onPress={() => {
                            setRejectTargetAd(ad);
                            setRejectReason('');
                          }}
                          disabled={isBusy}
                        >
                          <Text style={styles.rejectTxt}>✕ Reject</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}
                </View>
              );
            })}

            {/* 3. Rejected New Orders (only when Rejected filter is active) */}
            {showRejectedOrders &&
              stats.rejectedOrders.map((r) => renderOrderCard(r, 'ORDER'))}
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Top Category Tabs: Pro Subscription | Hero Banner | Featured Row | Urgent Lead | Category Top | Rates */}
      <View style={styles.tabBarWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.tabBarScroll, isWide && styles.tabBarCentered]}
        >
          {topTabs.map((t) => {
            const active = mainTab === t.key;
            return (
              <TouchableOpacity
                key={t.key}
                activeOpacity={0.8}
                style={[styles.tabBtn, active && styles.tabBtnActive]}
                onPress={() => handleSelectMainTab(t.key)}
              >
                <Text style={[styles.tabTxt, active && styles.tabTxtActive]}>{t.label}</Text>
                {t.alertCount > 0 ? (
                  <View style={styles.alertBadge}>
                    <Text style={styles.alertBadgeTxt}>{t.alertCount}</Text>
                  </View>
                ) : typeof t.subtleCount === 'number' ? (
                  <Text style={[styles.tabCountSub, active && styles.tabCountSubActive]}>
                    {t.subtleCount}
                  </Text>
                ) : null}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#FDCB02" style={{ marginTop: 40 }} />
      ) : (
        <ScrollView contentContainerStyle={styles.scrollPad}>
          {mainTab === 'subscription' ? (
            renderSubscriptionTab()
          ) : mainTab === 'rates' ? (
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
          ) : (
            renderAdSlotTab(mainTab)
          )}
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

  // Product Category Tab Bar
  tabBarWrap: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderColor: '#E2E8F0',
  },
  tabBarScroll: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
    alignItems: 'center',
  },
  tabBarCentered: {
    width: '100%',
    maxWidth: 1148,
    alignSelf: 'center',
  },
  tabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  tabBtnActive: {
    backgroundColor: '#18181B',
    borderColor: '#18181B',
  },
  tabTxt: { fontSize: 12, fontWeight: '700', color: '#475569' },
  tabTxtActive: { color: '#FDCB02', fontWeight: '800' },
  tabCountSub: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#94A3B8',
    fontVariant: ['tabular-nums'],
  },
  tabCountSubActive: { color: '#A1A1AA' },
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

  // Slim Dark Summary Strip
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
    gap: 18,
  },
  stripMainBlock: { flex: 1, minWidth: 200, gap: 3 },
  stripLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#FDCB02',
    letterSpacing: 0.6,
  },
  stripBigVal: {
    fontSize: 19,
    fontWeight: '900',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  stripSubVal: {
    fontSize: 12,
    fontWeight: '500',
    color: '#A1A1AA',
  },
  stripMetricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  stripMetricItem: { alignItems: 'center', minWidth: 44 },
  stripMetricNum: {
    fontSize: 14.5,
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
  stripDivider: { width: 1, height: 22, backgroundColor: '#27272A' },

  heroCapCountRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  slotBarsRow: { flexDirection: 'row', gap: 4, flex: 1, maxWidth: 160 },
  slotBarSeg: { flex: 1, height: 6, borderRadius: 3, backgroundColor: '#27272A' },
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
  capacityPillTxt: { fontSize: 9, fontWeight: '900', color: '#86EFAC', letterSpacing: 0.3 },
  capacityPillTxtFull: { color: '#FDA4AF' },

  // Toolbar & Filters
  toolbarRow: {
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
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterChipActive: {
    backgroundColor: '#FDCB02',
    borderColor: '#18181B',
  },
  filterChipTxt: { fontSize: 11, fontWeight: '700', color: '#475569' },
  filterChipTxtActive: { color: '#18181B', fontWeight: '800' },
  refreshBtn: { paddingHorizontal: 4, paddingVertical: 4 },
  refreshLink: { fontSize: 11.5, fontWeight: '700', color: '#475569' },

  groupBlock: { marginBottom: 14 },
  secHead: {
    fontSize: 11,
    fontWeight: '900',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 6,
    marginTop: 4,
  },
  listStack: { gap: 8 },
  emptyBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 30,
    paddingHorizontal: 16,
  },
  emptyTxt: { textAlign: 'center', color: '#94A3B8', fontWeight: '700', fontSize: 12.5 },

  // Compact Unified Row Card
  compactCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  pendingCardBorder: { borderColor: '#FDCB02', borderWidth: 1.5 },
  expiredCard: { opacity: 0.72 },
  adMainRow: { gap: 8 },
  rowWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  colInfo: { flex: 1.4, minWidth: 0, gap: 3 },
  colTime: { gap: 2 },
  colTimeWide: { flex: 0.95, minWidth: 175 },
  colActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  colActionsWide: {
    paddingTop: 0,
    borderTopWidth: 0,
    justifyContent: 'flex-end',
    flexShrink: 0,
    minWidth: 255,
  },
  colActionsRight: {
    paddingTop: 0,
    borderTopWidth: 0,
    justifyContent: 'flex-end',
    flexShrink: 0,
  },

  inlineMetaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  cardSeller: { fontSize: 13.5, fontWeight: '900', color: '#18181B' },
  sellerLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    maxWidth: '100%',
    flexShrink: 1,
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  cardSellerLink: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#18181B',
    textDecorationLine: 'underline',
    textDecorationColor: '#A1A1AA',
    flexShrink: 1,
  },
  sellerLinkArrow: { fontSize: 11, fontWeight: '800', color: '#64748B' },
  cardSubTitle: { fontSize: 12, fontWeight: '500', color: '#475569' },
  regionInline: { fontSize: 11, fontWeight: '600', color: '#64748B' },
  timeLine: { fontSize: 11, color: '#475569', fontVariant: ['tabular-nums'] },
  timeKey: { fontWeight: '800', color: '#1E293B' },
  orderAmt: {
    fontSize: 14,
    fontWeight: '900',
    color: '#15803D',
    fontVariant: ['tabular-nums'],
    minWidth: 86,
    textAlign: 'right',
  },

  // Badges
  typePill: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  typePillPending: { backgroundColor: '#FEF3C7' },
  typePillNeutral: { backgroundColor: '#F1F5F9' },
  typePillTxt: { fontSize: 8.5, fontWeight: '900', letterSpacing: 0.3 },
  typePillPendingTxt: { color: '#B45309' },
  typePillNeutralTxt: { color: '#475569' },
  typePillSub: { backgroundColor: '#18181B', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  typePillSubTxt: { fontSize: 8.5, fontWeight: '900', color: '#FDCB02', letterSpacing: 0.3 },
  durationPill: { backgroundColor: '#F1F5F9', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  durationPillTxt: { fontSize: 9, fontWeight: '800', color: '#475569' },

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

  // Compact Banner Thumbnails (8:3)
  liveThumbWrap: {
    width: 160,
    aspectRatio: 8 / 3,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: '#E2E8F0',
    position: 'relative',
  },
  pendingThumbWrap: {
    width: 240,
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

  // Pending Creative Review Box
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

  lastRejectBox: {
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
    borderRadius: 6,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  lastRejectTxt: { fontSize: 11, color: '#BE123C', fontWeight: '600' },

  // Buttons
  btnGroup: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 0 },
  approveBtn: {
    backgroundColor: '#FDCB02',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 80,
  },
  approveTxt: { fontSize: 11.5, fontWeight: '900', color: '#18181B' },
  rejectBtn: {
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 68,
  },
  rejectTxt: { fontSize: 11.5, fontWeight: '800', color: '#E11D48' },
  toggleBtn: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 72,
  },
  pauseBtn: { backgroundColor: '#FFF1F2', borderWidth: 1, borderColor: '#FECDD3' },
  resumeBtn: { backgroundColor: '#DCFCE7', borderWidth: 1, borderColor: '#86EFAC' },
  toggleBtnTxt: { fontSize: 11, fontWeight: '800' },
  disabledBtn: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 7,
    alignItems: 'center',
  },
  disabledBtnTxt: { fontSize: 11, fontWeight: '700', color: '#64748B' },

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
  quickReasonChipActive: { backgroundColor: '#FEFCE8', borderColor: '#FDCB02' },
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