// app/my-ads.tsx (My Ads Manager: Search Hero Banner Placement + My Campaigns & Ads Boost Tabs + 1440px WebP HD Compression + CDN Upload + Creative Review Flow + Placement Wireframes)
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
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
import { supabase } from '../lib/supabase';
import { useTheme } from '../theme';

const ADS_CACHE_KEY = '5min_cache_active_ads_v1';

const TARGET_STATES = [
  'All Malaysia',
  'Johor',
  'Kuala Lumpur',
  'Selangor',
  'Penang',
  'Melaka',
  'Negeri Sembilan',
  'Perak',
  'Sabah',
  'Sarawak',
  'All Singapore',
];

const SLOT_TITLES: Record<string, string> = {
  hero_banner: '1. Regional Search Hero Banner',
  category_top: '2. Category & District Sponsored Pool',
  featured_strip: '3. Local Featured Providers Carousel',
  urgent_lead: '4. Urgent Job Lead Direct Push',
};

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
    name: 'Top Search Banner',
    tag: 'TOP SPOT',
    price: 99,
    days: 7,
    locationLabel: 'Search Page · Top Full-Width Carousel (Above Search Bar)',
    shortDesc: 'Full-width top slider above the Search bar across Malaysia & Singapore',
  },
];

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

const saveAdsBillingInvoiceRecord = async (
  userId: string,
  serviceLabel: string,
  orderCode: string,
  amount: number
) => {
  const now = new Date();
  const invoiceId = `INV-AD-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-${Math.floor(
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
    type: 'Ads Boost Receipt',
    service: serviceLabel,
    order: orderCode,
    currency: 'MYR',
    total: amount.toFixed(2),
    isSubscriptionInvoice: true,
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

// Compress banner on Web Canvas to 1440px WebP (quality 0.82) for sharp text at ~80-120KB
const compressBannerForFastLoad = async (rawUri: string): Promise<string> => {
  if (Platform.OS !== 'web') return rawUri;
  return new Promise((resolve) => {
    try {
      const img = new (window as any).Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const maxWidth = 1440;
        let targetW = img.width || 1440;
        let targetH = img.height || 540;
        if (targetW > maxWidth) {
          targetH = Math.round((targetH * maxWidth) / targetW);
          targetW = maxWidth;
        }
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(rawUri);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, targetW, targetH);

        const webpData = canvas.toDataURL('image/webp', 0.82);
        if (webpData.startsWith('data:image/webp')) {
          resolve(webpData);
        } else {
          resolve(canvas.toDataURL('image/jpeg', 0.8));
        }
      };
      img.onerror = () => resolve(rawUri);
      img.src = rawUri;
    } catch {
      resolve(rawUri);
    }
  });
};

// Upload compressed banner to Supabase Storage CDN bucket (falls back to lightweight compressed data URL)
const uploadBannerToCdnOrFallback = async (dataUrl: string, adId: string): Promise<string> => {
  if (!dataUrl || !dataUrl.startsWith('data:')) return dataUrl;
  try {
    const isWebp = dataUrl.startsWith('data:image/webp');
    const ext = isWebp ? 'webp' : 'jpg';
    const mime = isWebp ? 'image/webp' : 'image/jpeg';
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const filePath = `banners/${adId}_${Date.now()}.${ext}`;
    const { error } = await supabase.storage
      .from('ad-banners')
      .upload(filePath, blob, { contentType: mime, upsert: true });
    if (!error) {
      const { data: pub } = supabase.storage.from('ad-banners').getPublicUrl(filePath);
      if (pub?.publicUrl) return pub.publicUrl;
    }
  } catch {}
  return dataUrl;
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
        <View style={diagramStyles.phoneHeaderBar}>
          <Text style={[diagramStyles.phoneBrandTxt, { color: isDark ? '#FFFFFF' : '#18181B' }]}>
            Search Services
          </Text>
          <Text style={[diagramStyles.screenTagTxt, { color: mutedText }]}>SEARCH PAGE</Text>
        </View>

        <View style={diagramStyles.highlightBannerBox}>
          <View style={diagramStyles.youAreHerePill}>
            <Text style={diagramStyles.youAreHereTxt}>★ YOUR TOP SEARCH BANNER</Text>
          </View>
          <Text style={diagramStyles.highlightBannerTitle} numberOfLines={1}>
            {sellerName}
          </Text>
          <Text style={diagramStyles.highlightBannerSub}>
            Full-width slider above Search bar · Synced by region
          </Text>
        </View>

        <View style={diagramStyles.mockSearchRow}>
          <Text style={[diagramStyles.mockCatMenu, { color: mutedText }]}>☰ Categories</Text>
          <View style={[diagramStyles.mockSearchPill, { backgroundColor: mutedBlock }]}>
            <Text style={[diagramStyles.mockSearchTxt, { color: mutedText }]} numberOfLines={1}>
              🔍 Search providers or services...
            </Text>
          </View>
        </View>

        <View style={diagramStyles.mockRow}>
          <View style={[diagramStyles.mockCatBox, { backgroundColor: mutedBlock }]} />
          <View style={[diagramStyles.mockCatBox, { backgroundColor: mutedBlock }]} />
          <View style={[diagramStyles.mockCatBox, { backgroundColor: mutedBlock }]} />
          <View style={[diagramStyles.mockCatBox, { backgroundColor: mutedBlock }]} />
        </View>
      </View>
    );
  }

  if (slotId === 'urgent_lead') {
    return (
      <View style={[diagramStyles.phoneShell, { backgroundColor: frameBg, borderColor: frameBorder }]}>
        <View style={diagramStyles.phoneHeaderBar}>
          <Text style={[diagramStyles.phoneBrandTxt, { color: isDark ? '#FFFFFF' : '#18181B' }]}>
            Job Board (Leads)
          </Text>
          <Text style={[diagramStyles.screenTagTxt, { color: mutedText }]}>URGENT LEADS</Text>
        </View>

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

  return (
    <View style={[diagramStyles.phoneShell, { backgroundColor: frameBg, borderColor: frameBorder }]}>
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
          <View style={[diagramStyles.miniThumbGreyRow, { borderRadius: 999, height: 6 }]} />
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

export default function MyAdsManagerScreen() {
  const navigation = useNavigation();
  const { tab } = useLocalSearchParams();
  const { colors, isDark } = useTheme();

  const initialTab: 'campaigns' | 'boost' =
    (Array.isArray(tab) ? tab[0] : tab) === 'boost' ? 'boost' : 'campaigns';

  const [activeTab, setActiveTab] = useState<'campaigns' | 'boost'>(initialTab);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [purchasing, setPurchasing] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [ads, setAds] = useState<any[]>([]);
  const [myServices, setMyServices] = useState<any[]>([]);
  const [selectedAdSlot, setSelectedAdSlot] = useState<string>(ADS_BOOST_PACKAGES[0].id);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const [editingAd, setEditingAd] = useState<any | null>(null);
  const [bannerUri, setBannerUri] = useState<string>('');
  const [headline, setHeadline] = useState<string>('');
  const [targetState, setTargetState] = useState<string>('All Malaysia');
  const [targetServiceId, setTargetServiceId] = useState<string>('');

  useEffect(() => {
    const resolved = Array.isArray(tab) ? tab[0] : tab;
    if (resolved === 'boost') setActiveTab('boost');
    else if (resolved === 'campaigns') setActiveTab('campaigns');
  }, [tab]);

  const loadData = async () => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user?.id) {
        router.replace('/(tabs)/two');
        return;
      }

      setUserId(session.user.id);

      const [adsRes, svcRes, profRes] = await Promise.all([
        supabase
          .from('active_ads')
          .select('*')
          .eq('seller_id', session.user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('services')
          .select('id, title, price_lite, status')
          .eq('seller_id', session.user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('profiles')
          .select('display_name, full_name, title, avatar_url, service_state, whatsapp_number, is_subscribed')
          .eq('id', session.user.id)
          .maybeSingle(),
      ]);

      setAds(adsRes.data || []);
      setMyServices((svcRes.data || []).filter((s: any) => (s.status || 'active').toLowerCase() === 'active'));
      if (profRes.data) setProfile(profRes.data);
    } catch (err: any) {
      setFeedback({ type: 'error', text: `Failed to load ads: ${err.message}` });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openEditor = (ad: any) => {
    setEditingAd(ad);
    setBannerUri(ad.pending_banner_url || (ad.has_custom_banner ? ad.banner_image_url : '') || '');
    setHeadline(ad.pending_headline || ad.headline || '');
    setTargetState(ad.pending_target_state || ad.target_state || 'All Malaysia');
    setTargetServiceId(ad.pending_target_service_id || ad.target_service_id || '');
  };

  const handlePickBanner = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [8, 3],
      quality: 0.85,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      const raw = result.assets[0].base64
        ? `data:image/jpeg;base64,${result.assets[0].base64}`
        : result.assets[0].uri;
      const optimized = await compressBannerForFastLoad(raw);
      setBannerUri(optimized);
    }
  };

  const handleSubmitCreative = async () => {
    if (!editingAd) return;
    setSaving(true);
    setFeedback(null);
    try {
      const cleanHeadline = headline.trim();
      let finalBannerUrl: string | null = null;
      if (editingAd.ad_slot === 'hero_banner' && bannerUri) {
        finalBannerUrl = await uploadBannerToCdnOrFallback(bannerUri, editingAd.id);
      }

      const { error } = await supabase
        .from('active_ads')
        .update({
          pending_banner_url: finalBannerUrl,
          pending_headline: cleanHeadline || editingAd.headline,
          pending_target_state: targetState,
          pending_target_service_id: targetServiceId || null,
          creative_status: 'pending_review',
          creative_reject_reason: null,
        })
        .eq('id', editingAd.id);

      if (error) throw error;

      clearAdsCache();
      setEditingAd(null);
      setFeedback({
        type: 'success',
        text: 'Ad creative submitted! Your existing ad remains active while Admin reviews your updated banner/details.',
      });
      await loadData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: `Submission failed: ${err.message}` });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (ad: any) => {
    try {
      const nextState = !ad.is_active;
      const { error } = await supabase.from('active_ads').update({ is_active: nextState }).eq('id', ad.id);
      if (error) throw error;
      clearAdsCache();
      setFeedback({
        type: 'success',
        text: nextState ? 'Ad campaign resumed.' : 'Ad campaign paused.',
      });
      await loadData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handlePurchaseAdsBoost = async () => {
    if (!userId) {
      setFeedback({ type: 'error', text: 'Please sign in first.' });
      return;
    }
    const pkg = ADS_BOOST_PACKAGES.find((p) => p.id === selectedAdSlot) || ADS_BOOST_PACKAGES[0];
    setPurchasing(true);
    setFeedback(null);
    try {
      const expiresAt = new Date(Date.now() + pkg.days * 24 * 60 * 60 * 1000).toISOString();
      const sellerName = profile?.display_name || profile?.full_name || 'Service Provider';
      const targetRegion = profile?.service_state || 'All Malaysia';

      const { error } = await supabase.from('active_ads').insert([
        {
          seller_id: userId,
          seller_name: sellerName,
          ad_slot: pkg.id,
          headline: profile?.title || `${sellerName} · Local Specialist`,
          banner_image_url: profile?.avatar_url || null,
          has_custom_banner: false,
          target_state: targetRegion,
          whatsapp_number: profile?.whatsapp_number || null,
          is_subscribed: !!profile?.is_subscribed,
          expires_at: expiresAt,
          is_active: true,
        },
      ]);

      if (error) throw error;

      await saveAdsBillingInvoiceRecord(
        userId,
        `Ads Boost: ${pkg.name} (${pkg.days} Days)`,
        `BOOST-${pkg.id.toUpperCase()}`,
        pkg.price
      );
      clearAdsCache();

      setFeedback({
        type: 'success',
        text: `${pkg.name} activated (${pkg.days} days). Receipt saved in Billing. You can customize it below.`,
      });
      setActiveTab('campaigns');
      await loadData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: `Failed to activate boost: ${err.message}` });
    } finally {
      setPurchasing(false);
    }
  };

  const handleSafeBack = () => {
    if (navigation.canGoBack()) router.back();
    else router.replace('/(tabs)/two');
  };

  const getDaysRemaining = (expiresAt: string) => {
    const diff = new Date(expiresAt).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 3600 * 24)));
  };

  const sellerDisplayName = profile?.display_name || profile?.full_name || 'Your Business Name';
  const activeAdObj = ADS_BOOST_PACKAGES.find((p) => p.id === selectedAdSlot) || ADS_BOOST_PACKAGES[0];

  const hairline = isDark ? colors.border : '#E2E8F0';
  const primaryText = isDark ? colors.text : '#1E293B';
  const secondaryText = isDark ? colors.textSecondary : '#64748B';
  const pageBg = isDark ? colors.bg : '#F8FAFC';
  const cardBg = isDark ? colors.surface : '#FFFFFF';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: pageBg }]}>
      <View style={[styles.header, { backgroundColor: cardBg, borderColor: hairline }]}>
        <TouchableOpacity onPress={handleSafeBack} style={styles.headerSideLeft}>
          <Text style={[styles.backTxt, { color: secondaryText }]}>← Back</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: primaryText }]}>My Ads Manager</Text>
        <View style={styles.headerSideRight}>
          {activeTab === 'campaigns' ? (
            <TouchableOpacity onPress={() => setActiveTab('boost')}>
              <Text style={styles.newAdLink}>+ Book Ad</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Top Tabs: My Campaigns | Ads Boost */}
      <View style={[styles.tabBar, { backgroundColor: cardBg, borderBottomColor: hairline }]}>
        <TouchableOpacity
          activeOpacity={0.8}
          style={[
            styles.tabBtn,
            activeTab === 'campaigns' && {
              borderBottomColor: isDark ? '#FDCB02' : '#18181B',
            },
          ]}
          onPress={() => setActiveTab('campaigns')}
        >
          <Text
            style={[
              styles.tabTxt,
              { color: activeTab === 'campaigns' ? primaryText : colors.textMuted },
              activeTab === 'campaigns' && styles.tabTxtActive,
            ]}
          >
            My Campaigns ({ads.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          style={[
            styles.tabBtn,
            activeTab === 'boost' && {
              borderBottomColor: isDark ? '#FDCB02' : '#18181B',
            },
          ]}
          onPress={() => setActiveTab('boost')}
        >
          <Text
            style={[
              styles.tabTxt,
              { color: activeTab === 'boost' ? primaryText : colors.textMuted },
              activeTab === 'boost' && styles.tabTxtActive,
            ]}
          >
            Ads Boost
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.responsiveWrapper}>
          {feedback && (
            <View
              style={[
                styles.banner,
                feedback.type === 'success'
                  ? { backgroundColor: isDark ? colors.successSoft : '#ECFDF5', borderColor: '#10B981' }
                  : { backgroundColor: isDark ? colors.dangerSoft : '#FFF1F2', borderColor: '#F43F5E' },
              ]}
            >
              <Text
                style={[
                  styles.bannerTxt,
                  { color: feedback.type === 'success' ? (isDark ? colors.success : '#065F46') : (isDark ? colors.danger : '#BE123C') },
                ]}
              >
                {feedback.text}
              </Text>
            </View>
          )}

          {activeTab === 'campaigns' ? (
            <>
              <View
                style={[
                  styles.specCard,
                  { backgroundColor: isDark ? '#242117' : '#FEFCE8', borderColor: '#FDCB02' },
                ]}
              >
                <Text style={[styles.specTitle, { color: isDark ? '#FDCB02' : '#1E1E1E' }]}>
                  Creative & Banner Guidelines
                </Text>
                <Text style={[styles.specLine, { color: isDark ? colors.textSecondary : '#475569' }]}>
                  • Search Hero Banner: 1440 × 540 px (8:3 panoramic widescreen) above the Search bar. Auto-optimized to HD WebP (~100 KB) for instant loading.
                </Text>
                <Text style={[styles.specLine, { color: isDark ? colors.textSecondary : '#475569' }]}>
                  • Category Top Pool: Uses your selected service cover photo (16:9) automatically.
                </Text>
                <Text style={[styles.specLine, { color: isDark ? colors.textSecondary : '#475569' }]}>
                  • Featured Carousel & Urgent Push: Syncs your Provider Profile avatar & WhatsApp.
                </Text>
              </View>

              {loading ? (
                <ActivityIndicator size="large" color="#FDCB02" style={{ marginTop: 40 }} />
              ) : ads.length === 0 ? (
                <View style={[styles.emptyBox, { backgroundColor: cardBg, borderColor: hairline }]}>
                  <Text style={{ fontSize: 38, marginBottom: 10 }}>📢</Text>
                  <Text style={[styles.emptyTitle, { color: primaryText }]}>No Active Ad Campaigns Yet</Text>
                  <Text style={[styles.emptyDesc, { color: secondaryText }]}>
                    Boost your visibility on the Search page hero banner, Home featured row, and Urgent Job Leads.
                  </Text>
                  <TouchableOpacity style={styles.primaryBtn} onPress={() => setActiveTab('boost')}>
                    <Text style={styles.primaryBtnTxt}>Explore Ads Boost →</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                ads.map((ad) => {
                  const daysLeft = getDaysRemaining(ad.expires_at);
                  const isExpired = daysLeft === 0;
                  const linkedSvc = myServices.find((s) => s.id === ad.target_service_id);
                  const cStatus = ad.creative_status || 'approved';

                  return (
                    <View key={ad.id} style={[styles.adCard, { backgroundColor: cardBg, borderColor: hairline }]}>
                      <View style={styles.adTopRow}>
                        <Text style={[styles.adSlotTitle, { color: primaryText }]}>
                          {SLOT_TITLES[ad.ad_slot] || ad.ad_slot}
                        </Text>
                        <View
                          style={[
                            styles.statusPill,
                            isExpired ? styles.pillGray : ad.is_active ? styles.pillGreen : styles.pillRed,
                          ]}
                        >
                          <Text style={styles.statusPillTxt}>
                            {isExpired ? 'EXPIRED' : ad.is_active ? `LIVE · ${daysLeft}D LEFT` : 'PAUSED'}
                          </Text>
                        </View>
                      </View>

                      {cStatus === 'pending_review' && (
                        <View style={styles.reviewNotice}>
                          <Text style={styles.reviewNoticeTxt}>
                            ⏳ Updated banner/headline is pending Admin approval.
                          </Text>
                        </View>
                      )}

                      {cStatus === 'rejected' && (
                        <View style={styles.rejectNotice}>
                          <Text style={styles.rejectNoticeTxt}>
                            ⚠️ Creative update was declined{ad.creative_reject_reason ? `: ${ad.creative_reject_reason}` : '. Please revise and resubmit.'}
                          </Text>
                        </View>
                      )}

                      {ad.ad_slot === 'hero_banner' && ad.has_custom_banner && ad.banner_image_url ? (
                        <Image source={{ uri: ad.banner_image_url }} style={styles.bannerPreviewThumb} />
                      ) : null}

                      <Text style={[styles.metaLine, { color: secondaryText }]}>
                        <Text style={[styles.metaBold, { color: primaryText }]}>Headline:</Text> {ad.headline || 'Default Provider Headline'}
                      </Text>
                      <Text style={[styles.metaLine, { color: secondaryText }]}>
                        <Text style={[styles.metaBold, { color: primaryText }]}>Target Region:</Text> {ad.target_state || 'All Malaysia'}
                      </Text>
                      <Text style={[styles.metaLine, { color: secondaryText }]}>
                        <Text style={[styles.metaBold, { color: primaryText }]}>Destination:</Text>{' '}
                        {linkedSvc ? `Service: ${linkedSvc.title}` : 'Provider Public Profile'}
                      </Text>

                      <View style={styles.actionRow}>
                        <TouchableOpacity
                          style={[styles.editCreativeBtn, isExpired && { opacity: 0.5 }]}
                          onPress={() => openEditor(ad)}
                          disabled={isExpired}
                        >
                          <Text style={styles.editCreativeTxt}>
                            {ad.ad_slot === 'hero_banner' ? 'Upload Banner & Edit' : 'Customize Ad'}
                          </Text>
                        </TouchableOpacity>

                        {!isExpired && (
                          <TouchableOpacity
                            style={[styles.toggleBtn, { backgroundColor: isDark ? colors.surfaceElevated : '#F1F5F9' }]}
                            onPress={() => handleToggleActive(ad)}
                          >
                            <Text style={[styles.toggleBtnTxt, { color: primaryText }]}>
                              {ad.is_active ? 'Pause' : 'Resume'}
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  );
                })
              )}
            </>
          ) : (
            <View style={[styles.boostSectionBox, { backgroundColor: cardBg, borderColor: hairline }]}>
              <View style={styles.adsBoostHeaderRow}>
                <Text style={[styles.adsBoostMainHeading, { color: primaryText }]}>
                  Choose Ad Placement
                </Text>
                <View style={[styles.optionalBadge, { backgroundColor: isDark ? '#27272C' : '#F1F2F4' }]}>
                  <Text style={[styles.optionalBadgeTxt, { color: secondaryText }]}>OPTIONAL · 7 DAYS</Text>
                </View>
              </View>

              <Text style={[styles.boostIntroTxt, { color: secondaryText }]}>
                Select a placement below to preview where your business appears. You can upload your custom banner or edit copy immediately after booking.
              </Text>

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
                          borderColor: selected ? '#FDCB02' : hairline,
                        },
                      ]}
                      onPress={() => setSelectedAdSlot(pkg.id)}
                    >
                      <AdMiniThumbnail slotId={pkg.id} />

                      <View style={{ flex: 1, paddingHorizontal: 12 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2, flexWrap: 'wrap' }}>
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
                    backgroundColor: pageBg,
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
                disabled={purchasing}
                style={[
                  styles.darkCtaBtn,
                  { backgroundColor: isDark ? '#FDCB02' : '#18181B' },
                ]}
                onPress={handlePurchaseAdsBoost}
              >
                {purchasing ? (
                  <ActivityIndicator color={isDark ? '#18181B' : '#FFFFFF'} />
                ) : (
                  <Text
                    style={[
                      styles.darkCtaTxt,
                      { color: isDark ? '#18181B' : '#FFFFFF' },
                    ]}
                  >
                    Boost Now · MYR {activeAdObj.price} ({activeAdObj.days} Days)
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>
        <View style={{ height: 140 }} />
      </ScrollView>

      <Modal visible={!!editingAd} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: cardBg }]}>
            <View style={[styles.modalHeader, { borderColor: hairline }]}>
              <Text style={[styles.modalTitle, { color: primaryText }]}>Customize Ad Creative</Text>
              <TouchableOpacity onPress={() => setEditingAd(null)}>
                <Text style={[styles.closeTxt, { color: secondaryText }]}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={{ padding: 20 }}>
              {editingAd?.ad_slot === 'hero_banner' && (
                <View style={styles.fieldBlock}>
                  <Text style={[styles.label, { color: primaryText }]}>
                    Search Hero Banner (Recommended: 1440 × 540 px · 8:3)
                  </Text>
                  <Text style={[styles.hint, { color: secondaryText }]}>
                    Displayed above the Search bar. Keep main text and pricing inside the center 75% safe zone for mobile & desktop screens.
                  </Text>

                  {bannerUri ? (
                    <View style={styles.uploadedWrap}>
                      <Image source={{ uri: bannerUri }} style={styles.uploadedBanner} />
                      <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
                        <TouchableOpacity
                          style={[styles.secondarySmallBtn, { backgroundColor: isDark ? colors.surfaceElevated : '#F1F5F9' }]}
                          onPress={handlePickBanner}
                        >
                          <Text style={[styles.secondarySmallTxt, { color: primaryText }]}>Replace Banner</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.removeSmallBtn} onPress={() => setBannerUri('')}>
                          <Text style={styles.removeSmallTxt}>Remove</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={[
                        styles.uploadBox,
                        { backgroundColor: isDark ? '#242117' : '#FFFDF5' },
                      ]}
                      onPress={handlePickBanner}
                    >
                      <Text style={{ fontSize: 26, marginBottom: 6 }}>🖼️</Text>
                      <Text style={[styles.uploadBoxTitle, { color: primaryText }]}>
                        Tap to Upload Search Hero Banner
                      </Text>
                      <Text style={[styles.uploadBoxSub, { color: secondaryText }]}>
                        JPG / PNG / WebP · 1440 × 540 px (8:3)
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}

              {editingAd?.ad_slot !== 'category_top' && (
                <View style={styles.fieldBlock}>
                  <Text style={[styles.label, { color: primaryText }]}>
                    Promotional Headline / Tagline (Max 60 chars)
                  </Text>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        backgroundColor: isDark ? colors.surfaceElevated : '#FFFFFF',
                        borderColor: hairline,
                        color: primaryText,
                      },
                    ]}
                    maxLength={60}
                    value={headline}
                    onChangeText={setHeadline}
                    placeholder="e.g. Same-Day Aircond Chemical Wash · From MYR 120"
                    placeholderTextColor={colors.textMuted}
                  />
                </View>
              )}

              <View style={styles.fieldBlock}>
                <Text style={[styles.label, { color: primaryText }]}>Target State / Region</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {TARGET_STATES.map((st) => {
                    const active = targetState === st;
                    return (
                      <TouchableOpacity
                        key={st}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: active ? '#FDCB02' : isDark ? colors.surfaceElevated : '#FFFFFF',
                            borderColor: active ? '#18181B' : hairline,
                          },
                        ]}
                        onPress={() => setTargetState(st)}
                      >
                        <Text
                          style={[
                            styles.chipTxt,
                            { color: active ? '#18181B' : secondaryText },
                            active && styles.chipTxtActive,
                          ]}
                        >
                          {st}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              {(editingAd?.ad_slot === 'hero_banner' || editingAd?.ad_slot === 'category_top') && (
                <View style={styles.fieldBlock}>
                  <Text style={[styles.label, { color: primaryText }]}>Linked Service (Optional)</Text>
                  <Text style={[styles.hint, { color: secondaryText }]}>
                    Select a specific service to highlight, or leave unselected to link to your Provider Profile.
                  </Text>
                  <TouchableOpacity
                    style={[
                      styles.svcOption,
                      {
                        backgroundColor: !targetServiceId ? (isDark ? '#262317' : '#FEFCE8') : cardBg,
                        borderColor: !targetServiceId ? '#FDCB02' : hairline,
                        borderWidth: !targetServiceId ? 2 : 1,
                      },
                    ]}
                    onPress={() => setTargetServiceId('')}
                  >
                    <Text style={[styles.svcOptionTxt, { color: primaryText }]}>
                      Provider Public Profile (Default)
                    </Text>
                  </TouchableOpacity>
                  {myServices.map((svc) => {
                    const active = targetServiceId === svc.id;
                    return (
                      <TouchableOpacity
                        key={svc.id}
                        style={[
                          styles.svcOption,
                          {
                            backgroundColor: active ? (isDark ? '#262317' : '#FEFCE8') : cardBg,
                            borderColor: active ? '#FDCB02' : hairline,
                            borderWidth: active ? 2 : 1,
                          },
                        ]}
                        onPress={() => setTargetServiceId(svc.id)}
                      >
                        <Text style={[styles.svcOptionTxt, { color: primaryText }]} numberOfLines={1}>
                          {svc.title} · MYR {svc.price_lite}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}

              <TouchableOpacity
                style={styles.submitBtn}
                onPress={handleSubmitCreative}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#1E1E1E" />
                ) : (
                  <Text style={styles.submitBtnTxt}>Submit Creative for Admin Approval</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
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

  mockSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  mockCatMenu: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  mockSearchPill: {
    flex: 1,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  mockSearchTxt: {
    fontSize: 9.5,
    fontWeight: '500',
  },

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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerSideLeft: { minWidth: 86, alignItems: 'flex-start' },
  headerSideRight: { minWidth: 86, alignItems: 'flex-end' },
  backTxt: { fontSize: 15, fontWeight: '800' },
  headerTitle: { fontSize: 16, fontWeight: '900', textAlign: 'center', flex: 1 },
  newAdLink: {
    fontSize: 12.5,
    fontWeight: '900',
    color: '#18181B',
    backgroundColor: '#FDCB02',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    overflow: 'hidden',
  },

  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 13,
    alignItems: 'center',
    borderBottomWidth: 2.5,
    borderBottomColor: 'transparent',
  },
  tabTxt: {
    fontSize: 14,
    fontWeight: '600',
  },
  tabTxtActive: {
    fontWeight: '800',
  },

  scroll: { padding: 18 },
  responsiveWrapper: { width: '100%', maxWidth: 720, alignSelf: 'center' },

  banner: { padding: 14, borderRadius: 10, borderWidth: 1, marginBottom: 14 },
  bannerTxt: { fontSize: 13, fontWeight: '700', lineHeight: 19 },

  specCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  specTitle: { fontSize: 13, fontWeight: '900', marginBottom: 6 },
  specLine: { fontSize: 12, lineHeight: 18, marginBottom: 2 },

  emptyBox: {
    borderRadius: 14,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
  },
  emptyTitle: { fontSize: 17, fontWeight: '900', marginBottom: 6 },
  emptyDesc: { fontSize: 13, textAlign: 'center', lineHeight: 19, marginBottom: 18 },
  primaryBtn: { backgroundColor: '#FDCB02', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 8 },
  primaryBtnTxt: { fontSize: 13, fontWeight: '900', color: '#18181B' },

  adCard: {
    borderRadius: 14,
    padding: 16,
    borderWidth: 1.5,
    marginBottom: 14,
  },
  adTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 8 },
  adSlotTitle: { flex: 1, fontSize: 15, fontWeight: '900' },
  statusPill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  pillGreen: { backgroundColor: '#DCFCE7' },
  pillRed: { backgroundColor: '#FFE4E6' },
  pillGray: { backgroundColor: '#F1F5F9' },
  statusPillTxt: { fontSize: 10, fontWeight: '900', color: '#1E1E1E' },

  reviewNotice: { backgroundColor: '#FEF9C3', padding: 10, borderRadius: 8, marginBottom: 10 },
  reviewNoticeTxt: { fontSize: 12, fontWeight: '800', color: '#854D0E' },
  rejectNotice: { backgroundColor: '#FFF1F2', padding: 10, borderRadius: 8, marginBottom: 10 },
  rejectNoticeTxt: { fontSize: 12, fontWeight: '800', color: '#BE123C' },

  bannerPreviewThumb: { width: '100%', aspectRatio: 8 / 3, borderRadius: 10, marginBottom: 10, backgroundColor: '#F1F5F9' },
  metaLine: { fontSize: 12, marginBottom: 4 },
  metaBold: { fontWeight: '800' },

  actionRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  editCreativeBtn: { flex: 2, backgroundColor: '#FDCB02', paddingVertical: 11, borderRadius: 8, alignItems: 'center' },
  editCreativeTxt: { fontSize: 13, fontWeight: '900', color: '#18181B' },
  toggleBtn: { flex: 1, paddingVertical: 11, borderRadius: 8, alignItems: 'center' },
  toggleBtnTxt: { fontSize: 13, fontWeight: '800' },

  // Ads Boost Tab Styles
  boostSectionBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 18,
  },
  adsBoostHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
    gap: 8,
  },
  adsBoostMainHeading: {
    fontSize: 16,
    fontWeight: '800',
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
  boostIntroTxt: {
    fontSize: 12.5,
    lineHeight: 18,
    marginBottom: 14,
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
  darkCtaTxt: { fontSize: 14, fontWeight: '800' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  modalSheet: { borderTopLeftRadius: 18, borderTopRightRadius: 18, maxHeight: '88%', width: '100%', maxWidth: 720, alignSelf: 'center' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 18, borderBottomWidth: 1 },
  modalTitle: { fontSize: 17, fontWeight: '900' },
  closeTxt: { fontSize: 20 },

  fieldBlock: { marginBottom: 18 },
  label: { fontSize: 13, fontWeight: '800', marginBottom: 6 },
  hint: { fontSize: 11, marginBottom: 8, lineHeight: 16 },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    ...Platform.select({ web: { outlineStyle: 'none' as any }, default: {} }),
  },
  uploadBox: {
    borderWidth: 1.5,
    borderColor: '#FDCB02',
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
  },
  uploadBoxTitle: { fontSize: 14, fontWeight: '900' },
  uploadBoxSub: { fontSize: 11, marginTop: 4 },
  uploadedWrap: { alignItems: 'flex-start' },
  uploadedBanner: { width: '100%', aspectRatio: 8 / 3, borderRadius: 10, backgroundColor: '#F1F5F9' },
  secondarySmallBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6 },
  secondarySmallTxt: { fontSize: 12, fontWeight: '800' },
  removeSmallBtn: { backgroundColor: '#FFF1F2', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6 },
  removeSmallTxt: { fontSize: 12, fontWeight: '800', color: '#E11D48' },

  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18, borderWidth: 1 },
  chipTxt: { fontSize: 12, fontWeight: '700' },
  chipTxtActive: { fontWeight: '900' },

  svcOption: { padding: 12, borderRadius: 8, marginBottom: 8 },
  svcOptionTxt: { fontSize: 13, fontWeight: '700' },

  submitBtn: { backgroundColor: '#FDCB02', paddingVertical: 15, borderRadius: 10, alignItems: 'center', marginTop: 6, marginBottom: 20 },
  submitBtnTxt: { fontSize: 14, fontWeight: '900', color: '#18181B' },
});