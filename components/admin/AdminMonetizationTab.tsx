// components/admin/AdminMonetizationTab.tsx (5-Slot Hero Banner Tracker + 8:3 Lightbox Preview + Expiry Countdown + Custom Reject Reason + Turn Off/On Controls)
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
  View,
} from 'react-native';
import { supabase } from '../../lib/supabase';

const MAX_HERO_SLIDES = 5;
const ADS_CACHE_KEY = '5min_cache_active_ads_v1';

const SLOT_LABELS: Record<string, string> = {
  hero_banner: 'TOP HOME BANNER',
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

type AdFilterType = 'all' | 'pending' | 'hero' | 'live' | 'paused' | 'expired';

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

const formatDateTime = (iso?: string | null): string => {
  if (!iso) return 'No expiry set';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const datePart = d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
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
      ? '1 day left'
      : `${daysLeft} days left`;

  return { isExpired: false, isExpiringSoon, daysLeft, countdownText };
};

export default function AdminMonetizationTab({ canEditPricing, showBanner, onRefreshParent }: any) {
  const [subTab, setSubTab] = useState<'requests' | 'active_ads' | 'pricing'>('requests');
  const [adFilter, setAdFilter] = useState<AdFilterType>('all');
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
    if (req.request_type === 'ad_boost' && req.item_code === 'hero_banner' && liveHeroAdsCount >= MAX_HERO_SLIDES) {
      showBanner(
        'error',
        `All ${MAX_HERO_SLIDES} Home Hero Banner slots are currently live. Turn off one banner before approving a new slot.`
      );
      return;
    }

    setBusyId(req.id);
    try {
      const expiresAt = new Date(Date.now() + (req.duration_days || 30) * 24 * 3600 * 1000).toISOString();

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
            sellerProf?.display_name || sellerProf?.full_name || req.seller_name || 'Verified Provider',
          ad_slot: req.item_code,
          headline:
            sellerProf?.title || sellerProf?.about?.slice(0, 60) || 'Trusted Local Specialist · Fast Response',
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

  // Approve merchant's newly uploaded banner / headline in My Ads Manager
  const handleApproveCreative = async (ad: any) => {
    setBusyId(ad.id);
    try {
      const hasPendingBanner = ad.pending_banner_url !== null && ad.pending_banner_url !== undefined && ad.pending_banner_url !== '';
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
          : `Creative approved for ${ad.seller_name}. (Ad is currently paused — tap "Turn On Ad" to publish.)`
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

  const approvedRevenue = requests
    .filter((r) => r.status === 'approved')
    .reduce((sum, r) => sum + (Number(r.amount_myr) || 0), 0);

  const pendingOrderCount = requests.filter((r) => r.status === 'pending').length;
  const pendingCreativeCount = activeAds.filter((a) => a.creative_status === 'pending_review').length;
  const heroTotalCount = activeAds.filter((a) => a.ad_slot === 'hero_banner').length;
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

  const filteredAds = activeAds
    .filter((ad) => {
      const expired = getExpiryInfo(ad.expires_at).isExpired;
      if (adFilter === 'pending') return ad.creative_status === 'pending_review';
      if (adFilter === 'hero') return ad.ad_slot === 'hero_banner';
      if (adFilter === 'live') return !!ad.is_active && !expired;
      if (adFilter === 'paused') return !ad.is_active && !expired;
      if (adFilter === 'expired') return expired;
      return true;
    })
    .sort((a, b) => {
      // 1. Pending creative review first
      const pendDiff =
        (b.creative_status === 'pending_review' ? 1 : 0) -
        (a.creative_status === 'pending_review' ? 1 : 0);
      if (pendDiff !== 0) return pendDiff;
      // 2. Live non-expired ads next
      const aLive = !!a.is_active && !getExpiryInfo(a.expires_at).isExpired ? 1 : 0;
      const bLive = !!b.is_active && !getExpiryInfo(b.expires_at).isExpired ? 1 : 0;
      if (bLive !== aLive) return bLive - aLive;
      // 3. Newest created first
      return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
    });

  const filterChips: { id: AdFilterType; label: string }[] = [
    { id: 'all', label: `All (${activeAds.length})` },
    { id: 'pending', label: `Pending Review (${pendingCreativeCount})` },
    { id: 'hero', label: `Hero Banner (${heroTotalCount})` },
    { id: 'live', label: `Live (${liveCount})` },
    { id: 'paused', label: `Paused (${pausedCount})` },
    { id: 'expired', label: `Expired (${expiredCount})` },
  ];

  const isHeroFull = liveHeroAdsCount >= MAX_HERO_SLIDES;

  return (
    <View style={styles.container}>
      <View style={styles.switchRow}>
        <TouchableOpacity
          style={[styles.swBtn, subTab === 'requests' && styles.swBtnActive]}
          onPress={() => setSubTab('requests')}
        >
          <Text style={[styles.swTxt, subTab === 'requests' && styles.swTxtActive]}>
            Orders ({pendingOrderCount})
          </Text>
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

      {loading ? (
        <ActivityIndicator size="large" color="#FDCB02" style={{ marginTop: 40 }} />
      ) : subTab === 'requests' ? (
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 120 }}>
          <View style={styles.revCard}>
            <Text style={styles.revLabel}>SUBSCRIPTION & AD REVENUE (APPROVED)</Text>
            <Text style={styles.revAmount}>MYR {approvedRevenue.toFixed(2)}</Text>
            <Text style={styles.revHint}>Total {requests.length} monetization records</Text>
          </View>

          {requests.length === 0 ? (
            <Text style={styles.emptyTxt}>No subscription or ad requests submitted yet.</Text>
          ) : (
            requests.map((r) => (
              <View key={r.id} style={styles.reqCard}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                  <Text style={styles.reqSeller}>{r.seller_name}</Text>
                  <Text style={styles.reqAmt}>MYR {Number(r.amount_myr).toFixed(2)}</Text>
                </View>
                <Text style={styles.reqTitle}>{r.item_label}</Text>

                {r.status === 'pending' ? (
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                    <TouchableOpacity
                      style={styles.approveBtn}
                      onPress={() => handleApproveRequest(r)}
                      disabled={busyId === r.id}
                    >
                      <Text style={styles.approveTxt}>Approve & Activate</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.rejectBtn}
                      onPress={() => handleRejectRequest(r)}
                      disabled={busyId === r.id}
                    >
                      <Text style={styles.rejectTxt}>Reject</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <Text
                    style={[
                      styles.doneTag,
                      { color: r.status === 'approved' ? '#15803D' : '#E11D48' },
                    ]}
                  >
                    ● {String(r.status || '').toUpperCase()}
                  </Text>
                )}
              </View>
            ))
          )}
        </ScrollView>
      ) : subTab === 'active_ads' ? (
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 120 }}>
          {/* 5-Slot Home Hero Banner Capacity Card */}
          <View style={styles.slotOverviewCard}>
            <View style={styles.slotOverviewHeader}>
              <View>
                <Text style={styles.slotOverviewLabel}>HOME HERO BANNER CAPACITY</Text>
                <Text style={styles.slotOverviewCount}>
                  {liveHeroAdsCount}{' '}
                  <Text style={styles.slotOverviewMax}>/ {MAX_HERO_SLIDES} slots live</Text>
                </Text>
              </View>
              <View style={[styles.capacityPill, isHeroFull && styles.capacityPillFull]}>
                <Text style={[styles.capacityPillTxt, isHeroFull && styles.capacityPillTxtFull]}>
                  {isHeroFull
                    ? 'FULL'
                    : `${MAX_HERO_SLIDES - liveHeroAdsCount} OPEN`}
                </Text>
              </View>
            </View>

            {/* 5 Visual Slot Bars */}
            <View style={styles.slotBarsRow}>
              {Array.from({ length: MAX_HERO_SLIDES }).map((_, idx) => {
                const filled = idx < liveHeroAdsCount;
                return (
                  <View
                    key={`slot_bar_${idx}`}
                    style={[styles.slotBarSeg, filled && styles.slotBarSegFilled]}
                  />
                );
              })}
            </View>

            <View style={styles.slotStatsRow}>
              <Text style={styles.slotStatTxt}>
                Pending Review: <Text style={styles.slotStatVal}>{pendingCreativeCount}</Text>
              </Text>
              <Text style={styles.slotStatTxt}>
                Expiring ≤ 2d: <Text style={[styles.slotStatVal, expiringSoonCount > 0 && { color: '#FDCB02' }]}>{expiringSoonCount}</Text>
              </Text>
              <Text style={styles.slotStatTxt}>
                Paused: <Text style={styles.slotStatVal}>{pausedCount}</Text>
              </Text>
            </View>
          </View>

          {/* Filter Pills */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {filterChips.map((chip) => {
              const selected = adFilter === chip.id;
              return (
                <TouchableOpacity
                  key={chip.id}
                  activeOpacity={0.8}
                  style={[styles.filterChip, selected && styles.filterChipActive]}
                  onPress={() => setAdFilter(chip.id)}
                >
                  <Text style={[styles.filterChipTxt, selected && styles.filterChipTxtActive]}>
                    {chip.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <View style={styles.listHeaderRow}>
            <Text style={[styles.secHead, { marginTop: 4, marginBottom: 0 }]}>
              Ad Placements ({filteredAds.length})
            </Text>
            <TouchableOpacity onPress={loadMonetization}>
              <Text style={styles.refreshLink}>↻ Refresh</Text>
            </TouchableOpacity>
          </View>

          {filteredAds.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTxt}>
                {adFilter === 'all'
                  ? 'No ad placements yet.'
                  : 'No ads match this filter.'}
              </Text>
            </View>
          ) : (
            filteredAds.map((ad) => {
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
                    styles.reqCard,
                    isCreativePending && styles.pendingCreativeCard,
                    expiry.isExpired && styles.expiredCard,
                  ]}
                >
                  {/* Top Row: Seller + Slot + Status */}
                  <View style={styles.cardTopRow}>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={styles.reqSeller} numberOfLines={1}>
                        {ad.seller_name || 'Service Provider'}
                      </Text>
                      <Text style={styles.reqRegion} numberOfLines={1}>
                        📍 {ad.target_state || 'All Malaysia'}
                      </Text>
                    </View>
                    <View style={styles.badgesCol}>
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
                    </View>
                  </View>

                  {/* Start / End / Countdown Box */}
                  <View style={styles.scheduleBox}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.scheduleLine}>
                        <Text style={styles.scheduleKey}>Started:</Text> {formatDateShort(ad.created_at)}
                      </Text>
                      <Text style={styles.scheduleLine}>
                        <Text style={styles.scheduleKey}>Ends:</Text> {formatDateTime(ad.expires_at)}
                      </Text>
                    </View>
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

                  <Text style={styles.reqSub}>
                    <Text style={styles.scheduleKey}>Live Headline:</Text>{' '}
                    {ad.headline || 'Default Provider Headline'}
                  </Text>

                  {/* Current Live Custom Banner (8:3 aspect ratio, tap to enlarge) */}
                  {ad.has_custom_banner && ad.banner_image_url ? (
                    <View style={styles.bannerWrap}>
                      {isCreativePending ? (
                        <Text style={styles.bannerCaptionLabel}>CURRENT LIVE BANNER</Text>
                      ) : null}
                      <TouchableOpacity
                        activeOpacity={0.9}
                        onPress={() =>
                          setPreviewImage({
                            uri: ad.banner_image_url,
                            title: `${ad.seller_name} · Live Banner`,
                          })
                        }
                      >
                        <Image
                          source={{ uri: ad.banner_image_url }}
                          style={styles.adminBannerPreview}
                          resizeMode="cover"
                        />
                        <View style={styles.zoomHintPill}>
                          <Text style={styles.zoomHintTxt}>Tap to enlarge</Text>
                        </View>
                      </TouchableOpacity>
                    </View>
                  ) : null}

                  {/* Last Rejected Reason (if no new submission yet) */}
                  {isCreativeRejected && !isCreativePending && ad.creative_reject_reason ? (
                    <View style={styles.lastRejectBox}>
                      <Text style={styles.lastRejectTxt}>
                        Last declined reason: {ad.creative_reject_reason}
                      </Text>
                    </View>
                  ) : null}

                  {/* Pending New Creative Approval Box */}
                  {isCreativePending && (
                    <View style={styles.creativeReviewBox}>
                      <Text style={styles.creativeReviewBadge}>
                        ⏳ NEW CREATIVE SUBMITTED FOR APPROVAL
                      </Text>

                      {ad.pending_banner_url ? (
                        <TouchableOpacity
                          activeOpacity={0.9}
                          style={styles.bannerWrap}
                          onPress={() =>
                            setPreviewImage({
                              uri: ad.pending_banner_url,
                              title: `${ad.seller_name} · Pending Banner`,
                            })
                          }
                        >
                          <Image
                            source={{ uri: ad.pending_banner_url }}
                            style={styles.adminBannerPreview}
                            resizeMode="cover"
                          />
                          <View style={styles.zoomHintPill}>
                            <Text style={styles.zoomHintTxt}>Tap to inspect (8:3)</Text>
                          </View>
                        </TouchableOpacity>
                      ) : ad.ad_slot === 'hero_banner' ? (
                        <Text style={styles.noNewImgNote}>
                          No new banner uploaded (headline / region update only).
                        </Text>
                      ) : null}

                      <Text style={styles.reviewMeta}>
                        Proposed Headline:{' '}
                        <Text style={{ fontWeight: '900' }}>
                          {ad.pending_headline || ad.headline}
                        </Text>
                      </Text>
                      <Text style={styles.reviewMeta}>
                        Proposed Region:{' '}
                        <Text style={{ fontWeight: '900' }}>
                          {ad.pending_target_state || ad.target_state}
                        </Text>
                      </Text>

                      <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                        <TouchableOpacity
                          style={styles.approveBtn}
                          onPress={() => handleApproveCreative(ad)}
                          disabled={isBusy}
                        >
                          {isBusy ? (
                            <ActivityIndicator size="small" color="#18181B" />
                          ) : (
                            <Text style={styles.approveTxt}>✓ Approve & Publish</Text>
                          )}
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.rejectBtn}
                          onPress={() => openRejectCreativeModal(ad)}
                          disabled={isBusy}
                        >
                          <Text style={styles.rejectTxt}>✕ Reject</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}

                  {/* Bottom Control: Turn Off / Turn On / Mark Off */}
                  {expiry.isExpired && !ad.is_active ? (
                    <View style={[styles.toggleAdBtn, styles.disabledAdBtn]}>
                      <Text style={styles.disabledAdTxt}>Ended & Turned Off</Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={[
                        styles.toggleAdBtn,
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
                            ? 'Mark Off (Expired)'
                            : ad.is_active
                            ? 'Turn Off Ad'
                            : 'Turn On Ad'}
                        </Text>
                      )}
                    </TouchableOpacity>
                  )}
                </View>
              );
            })
          )}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 120 }}>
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
            <TouchableOpacity style={styles.saveBtn} onPress={handleSaveSettings} disabled={savingSettings}>
              {savingSettings ? (
                <ActivityIndicator color="#1E1E1E" />
              ) : (
                <Text style={styles.saveBtnTxt}>Save Global Pricing Rules</Text>
              )}
            </TouchableOpacity>
          ) : (
            <Text style={styles.readOnlyNote}>Only Platform Owner can edit global rates.</Text>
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
  switchRow: {
    flexDirection: 'row',
    padding: 12,
    gap: 8,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderColor: '#E2E8F0',
  },
  swBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swBtnActive: { backgroundColor: '#FDCB02' },
  swLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  swTxt: { fontSize: 11, fontWeight: '700', color: '#64748B' },
  swTxtActive: { color: '#1E1E1E', fontWeight: '900' },
  alertBadge: {
    backgroundColor: '#E11D48',
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertBadgeTxt: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' },

  revCard: { backgroundColor: '#18181B', borderRadius: 14, padding: 20, marginBottom: 18 },
  revLabel: { fontSize: 11, fontWeight: '800', color: '#FDCB02', letterSpacing: 0.6, marginBottom: 4 },
  revAmount: { fontSize: 30, fontWeight: '900', color: '#FFF' },
  revHint: { fontSize: 11, color: '#94A3B8', marginTop: 4 },

  // 5-Slot Capacity Overview
  slotOverviewCard: {
    backgroundColor: '#18181B',
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
  },
  slotOverviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  slotOverviewLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FDCB02',
    letterSpacing: 0.6,
    marginBottom: 3,
  },
  slotOverviewCount: {
    fontSize: 24,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  slotOverviewMax: {
    fontSize: 13,
    fontWeight: '600',
    color: '#A1A1AA',
  },
  capacityPill: {
    backgroundColor: 'rgba(34, 197, 94, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.45)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  capacityPillFull: {
    backgroundColor: 'rgba(225, 29, 72, 0.18)',
    borderColor: 'rgba(244, 63, 94, 0.55)',
  },
  capacityPillTxt: {
    fontSize: 10,
    fontWeight: '900',
    color: '#86EFAC',
    letterSpacing: 0.4,
  },
  capacityPillTxtFull: {
    color: '#FDA4AF',
  },
  slotBarsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 12,
  },
  slotBarSeg: {
    flex: 1,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#27272A',
  },
  slotBarSegFilled: {
    backgroundColor: '#FDCB02',
  },
  slotStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  slotStatTxt: {
    fontSize: 11.5,
    color: '#A1A1AA',
    fontWeight: '600',
  },
  slotStatVal: {
    color: '#FFFFFF',
    fontWeight: '800',
  },

  filterRow: {
    gap: 8,
    paddingBottom: 12,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterChipActive: {
    backgroundColor: '#18181B',
    borderColor: '#18181B',
  },
  filterChipTxt: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#475569',
  },
  filterChipTxtActive: {
    color: '#FDCB02',
    fontWeight: '800',
  },

  listHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  refreshLink: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },

  emptyBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 36,
    paddingHorizontal: 16,
  },
  emptyTxt: { textAlign: 'center', color: '#94A3B8', fontWeight: '700', fontSize: 13 },

  reqCard: {
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
  },
  pendingCreativeCard: { borderColor: '#FDCB02', borderWidth: 2 },
  expiredCard: { opacity: 0.78 },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 10,
  },
  reqSeller: { fontSize: 15, fontWeight: '900', color: '#18181B' },
  reqRegion: { fontSize: 11.5, color: '#64748B', marginTop: 2, fontWeight: '600' },
  badgesCol: { alignItems: 'flex-end', gap: 5, flexShrink: 0 },
  reqAmt: { fontSize: 15, fontWeight: '900', color: '#15803D' },
  reqTitle: { fontSize: 12, fontWeight: '700', color: '#475569', marginBottom: 3 },
  reqSub: { fontSize: 12.5, color: '#475569', marginBottom: 6, lineHeight: 18 },
  slotPill: { backgroundColor: '#18181B', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  slotPillTxt: { fontSize: 9, fontWeight: '900', color: '#FDCB02', letterSpacing: 0.3 },

  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  statusLive: { backgroundColor: '#DCFCE7' },
  statusPaused: { backgroundColor: '#FFE4E6' },
  statusExpired: { backgroundColor: '#E2E8F0' },
  statusBadgeTxt: { fontSize: 9.5, fontWeight: '900', letterSpacing: 0.3 },
  statusLiveTxt: { color: '#15803D' },
  statusPausedTxt: { color: '#BE123C' },
  statusExpiredTxt: { color: '#475569' },

  scheduleBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 9,
    paddingHorizontal: 11,
    paddingVertical: 8,
    marginBottom: 8,
  },
  scheduleLine: { fontSize: 11.5, color: '#475569', lineHeight: 17 },
  scheduleKey: { fontWeight: '800', color: '#1E293B' },
  countdownPill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, flexShrink: 0 },
  countdownOk: { backgroundColor: '#DCFCE7' },
  countdownSoon: { backgroundColor: '#FEF3C7' },
  countdownExpired: { backgroundColor: '#E2E8F0' },
  countdownTxt: { fontSize: 10.5, fontWeight: '800' },
  countdownOkTxt: { color: '#15803D' },
  countdownSoonTxt: { color: '#B45309' },
  countdownExpiredTxt: { color: '#475569' },

  bannerWrap: { position: 'relative', marginVertical: 6 },
  bannerCaptionLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  adminBannerPreview: {
    width: '100%',
    aspectRatio: 8 / 3,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
  },
  zoomHintPill: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    backgroundColor: 'rgba(24, 24, 27, 0.72)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  zoomHintTxt: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
  noNewImgNote: {
    fontSize: 11.5,
    color: '#854D0E',
    fontStyle: 'italic',
    marginBottom: 6,
  },

  lastRejectBox: {
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
    borderRadius: 8,
    padding: 8,
    marginTop: 4,
    marginBottom: 4,
  },
  lastRejectTxt: { fontSize: 11.5, color: '#BE123C', fontWeight: '600' },

  creativeReviewBox: {
    backgroundColor: '#FEFCE8',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FDCB02',
    marginTop: 8,
    marginBottom: 4,
  },
  creativeReviewBadge: { fontSize: 10, fontWeight: '900', color: '#854D0E', marginBottom: 6 },
  reviewMeta: { fontSize: 12, color: '#334155', marginBottom: 3 },

  toggleAdBtn: { marginTop: 10, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  pauseAdBtn: { backgroundColor: '#FFF1F2', borderWidth: 1, borderColor: '#FECDD3' },
  resumeAdBtn: { backgroundColor: '#DCFCE7', borderWidth: 1, borderColor: '#86EFAC' },
  disabledAdBtn: { backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: '#E2E8F0' },
  toggleAdTxt: { fontSize: 12, fontWeight: '800' },
  disabledAdTxt: { fontSize: 12, fontWeight: '700', color: '#64748B' },

  approveBtn: {
    flex: 1,
    backgroundColor: '#FDCB02',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  approveTxt: { fontSize: 12, fontWeight: '900', color: '#18181B' },
  rejectBtn: {
    flex: 1,
    backgroundColor: '#FFF1F2',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FECDD3',
  },
  rejectTxt: { fontSize: 12, fontWeight: '800', color: '#E11D48' },
  doneTag: { fontSize: 11, fontWeight: '900', marginTop: 8 },

  secHead: {
    fontSize: 12,
    fontWeight: '900',
    color: '#64748B',
    textTransform: 'uppercase',
    marginBottom: 8,
    marginTop: 10,
  },
  box: {
    backgroundColor: '#FFF',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
  },
  fieldRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderColor: '#F1F5F9',
  },
  fLabel: { flex: 1, fontSize: 12, fontWeight: '700', color: '#334155', paddingRight: 10 },
  fInput: {
    width: 90,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    padding: 8,
    textAlign: 'right',
    fontSize: 13,
    fontWeight: '800',
    color: '#1E293B',
  },
  saveBtn: {
    backgroundColor: '#FDCB02',
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 10,
  },
  saveBtnTxt: { fontSize: 14, fontWeight: '900', color: '#18181B' },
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
    borderRadius: 16,
    padding: 20,
  },
  modalTitle: { fontSize: 17, fontWeight: '900', color: '#18181B', marginBottom: 4 },
  modalSub: { fontSize: 12.5, color: '#64748B', lineHeight: 18, marginBottom: 12 },
  quickReasonsWrap: { gap: 6, marginBottom: 12 },
  quickReasonChip: {
    paddingHorizontal: 10,
    paddingVertical: 8,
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
    borderRadius: 10,
    padding: 10,
    minHeight: 74,
    fontSize: 13,
    color: '#18181B',
    backgroundColor: '#F8FAFC',
    textAlignVertical: 'top',
    ...Platform.select({ web: { outlineStyle: 'none' as any }, default: {} }),
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
  },
  modalCancelTxt: { fontSize: 13, fontWeight: '700', color: '#475569' },
  modalConfirmRejectBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 8,
    backgroundColor: '#E11D48',
    alignItems: 'center',
  },
  modalConfirmRejectTxt: { fontSize: 13, fontWeight: '800', color: '#FFFFFF' },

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
    top: 44,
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
    paddingVertical: 8,
    borderRadius: 999,
  },
  lightboxCloseTxt: { fontSize: 12.5, fontWeight: '800', color: '#18181B' },
  lightboxImg: { width: '100%', height: '72%' },
});