// app/(tabs)/index.tsx (Upwork Layout Skeleton x Fiverr UI/UX Polish + Dual-Mode Hero + 15-Category Grid + CSS Grid Alignment + Safe CatDoesStore Init)
import { router } from 'expo-router';
import { createElement, useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  LocalFeaturedProvidersCarousel,
  RegionalHeroBannerCarousel,
} from '../../components/ads/AdPlacements';
import InstallPwaBanner from '../../components/InstallPwaBanner';
import SubscribedProviderCard from '../../components/SubscribedProviderCard';
import { supabase } from '../../lib/supabase';
import { FiverrServiceCard, useResponsiveUI, useTheme } from '../../theme';

const POPULAR_CATEGORIES = [
  { name: 'House Cleaning', icon: '🧹', lightBg: '#FEF9C3', darkBg: '#272318' },
  { name: 'Air Conditioning', icon: '❄️', lightBg: '#E0F2FE', darkBg: '#172333' },
  { name: 'Plumbing', icon: '🔧', lightBg: '#DCFCE7', darkBg: '#15291E' },
  { name: 'House Moving', icon: '🚚', lightBg: '#EDE9FE', darkBg: '#221C33' },
  { name: 'Logo Design', icon: '🎨', lightBg: '#CCFBF1', darkBg: '#142927' },
  { name: 'House Renovation', icon: '🏗️', lightBg: '#FFEDD5', darkBg: '#2B1D14' },
];

const HERO_TRENDING_TAGS = [
  'Air Conditioning',
  'House Cleaning',
  'Plumbing',
  'House Renovation',
  'House Moving',
];

const ALL_INDUSTRY_CATEGORIES = [
  { name: 'Home Services & Cleaning', icon: '🏠', hint: 'Cleaning, Aircond, Plumbing' },
  { name: 'Construction & Renovation', icon: '🛠️', hint: 'Renovation, Painting, Tiling' },
  { name: 'Automotive Services', icon: '🚗', hint: 'Repair, Car Wash, Towing' },
  { name: 'Moving & Logistics', icon: '📦', hint: 'House Moving, Lorry, Delivery' },
  { name: 'IT & Digital Technology', icon: '💻', hint: 'Web, App, CCTV, WiFi' },
  { name: 'Design, Marketing & Creative', icon: '✨', hint: 'Logo, Ads, Photo & Video' },
  { name: 'Business & Professional Services', icon: '💼', hint: 'Accounting, SSM, Legal' },
  { name: 'Events & Entertainment', icon: '🎉', hint: 'Catering, Decor, Canopy' },
  { name: 'Education & Coaching', icon: '📚', hint: 'Tuition, Languages, Sports' },
  { name: 'Beauty & Personal Wellness', icon: '💆', hint: 'Hair, Facial, Nails, Spa' },
  { name: 'Healthcare & Caregiving', icon: '🩺', hint: 'Nursing, Physio, Caregiver' },
  { name: 'Pet Services', icon: '🐾', hint: 'Grooming, Boarding, Taxi' },
  { name: 'Gardening & Outdoor Services', icon: '🌿', hint: 'Lawn, Pool, Solar Cleaning' },
  { name: 'Laundry & Garment Care', icon: '👔', hint: 'Laundry, Tailoring, Shoes' },
  { name: 'Rental & Equipment Services', icon: '🔑', hint: 'Vehicles, Tools, Spaces' },
];

const QUICK_FILTERS = [
  { id: 'all', label: 'All Services' },
  { id: 'pro', label: 'Pro Direct' },
  { id: 'verified', label: 'Verified License' },
  { id: 'Johor', label: 'Johor' },
  { id: 'Kuala Lumpur', label: 'KL & Selangor' },
  { id: 'Singapore', label: 'Singapore' },
];

const HERO_HIGHLIGHTS = [
  { value: '15+', label: 'Service industries', note: 'Home, trade & digital' },
  { value: 'MY · SG', label: 'Local coverage', note: 'JB, KL, Penang & SG' },
  { value: 'Direct', label: 'WhatsApp chat', note: 'For Pro providers' },
  { value: 'Verified', label: 'SSM & ACRA badge', note: 'Admin-checked pros' },
];

const BUYER_STEPS = [
  {
    num: '01',
    title: 'Browse or post a job',
    desc: 'Search local providers directly or share what you need for free.',
  },
  {
    num: '02',
    title: 'Compare profiles & packages',
    desc: 'Check verified licenses, past work photos, and upfront pricing.',
  },
  {
    num: '03',
    title: 'Connect & get it done',
    desc: 'Chat in-app or message Pro providers straight on WhatsApp.',
  },
];

const PROVIDER_PERKS = [
  'Unlock direct WhatsApp & phone button on your profile',
  'Showcase approved work photos, videos & social links',
  'Earn a verified SSM / ACRA / CIDB license badge',
  'Boost your visibility anytime inside My Ads Manager',
];

const CACHE_KEY_ADS = '5min_cache_active_ads_v1';
const CACHE_KEY_SVCS = '5min_cache_home_services_v2';
const CACHE_KEY_PRO_PROVIDERS = '5min_cache_pro_providers_v2';

// Safely ensure CatDoesStore always preserves subscribe/setRole so tab layout never crashes
const ensureCatDoesStore = () => {
  const g = global as any;
  if (!g.CatDoesStore || typeof g.CatDoesStore !== 'object') {
    g.CatDoesStore = {};
  }
  if (!g.CatDoesStore.role) g.CatDoesStore.role = 'buyer';
  if (!Array.isArray(g.CatDoesStore.listeners)) g.CatDoesStore.listeners = [];
  if (typeof g.CatDoesStore.setRole !== 'function') {
    g.CatDoesStore.setRole = function setRole(newRole: 'buyer' | 'seller') {
      this.role = newRole;
      if (Array.isArray(this.listeners)) {
        this.listeners.forEach((l: any) => {
          try {
            l(newRole);
          } catch {}
        });
      }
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

const readInitialCache = (key: string) => {
  const store = ensureCatDoesStore();
  if (store[key]) return store[key];
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        store[key] = parsed;
        return parsed;
      }
    } catch {}
  }
  return null;
};

const writeCache = (key: string, data: any) => {
  const store = ensureCatDoesStore();
  store[key] = data;
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(key, JSON.stringify(data));
    } catch {}
  }
};

export default function HomeScreen() {
  const { colors, isDark } = useTheme();
  const { isDesktop, isTablet, containerMaxWidth, bottomSafeSpace } = useResponsiveUI();
  const { width: rawWidth } = useWindowDimensions();

  const viewportWidth = rawWidth > 0 ? rawWidth : 390;
  const maxContentWidth = Math.max(containerMaxWidth || 1240, 1240);
  const pagePadH = isDesktop ? 32 : isTablet ? 24 : 16;

  const cachedAds = readInitialCache(CACHE_KEY_ADS);
  const cachedSvcs = readInitialCache(CACHE_KEY_SVCS);
  const cachedPros = readInitialCache(CACHE_KEY_PRO_PROVIDERS);

  const [services, setServices] = useState<any[]>(cachedSvcs || []);
  const [proProviders, setProProviders] = useState<any[]>(cachedPros || []);
  const [activeAds, setActiveAds] = useState<any[]>(cachedAds || []);
  const [loading, setLoading] = useState(!cachedAds && !cachedSvcs && !cachedPros);
  const [refreshing, setRefreshing] = useState(false);

  const [heroMode, setHeroMode] = useState<'services' | 'job'>('services');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [contentWidth, setContentWidth] = useState(0);

  const fetchAllMarketData = async () => {
    try {
      const [servicesRes, adsRes, proProfilesRes] = await Promise.all([
        supabase
          .from('services')
          .select(
            'id, title, category_name, price_lite, image_urls, rating, review_count, status, seller_id, created_at, profiles(full_name, display_name, avatar_url, service_state, country, account_status, is_featured_ad, is_subscribed, license_verified)'
          )
          .order('created_at', { ascending: false })
          .limit(36),
        supabase
          .from('active_ads')
          .select(
            'id, seller_id, seller_name, ad_slot, headline, banner_image_url, has_custom_banner, target_state, target_service_id, whatsapp_number, is_subscribed, expires_at, is_active, created_at'
          )
          .eq('is_active', true)
          .order('created_at', { ascending: false })
          .limit(20),
        supabase
          .from('profiles')
          .select(
            'id, display_name, full_name, avatar_url, title, about, services_offered, skills_and_expertise, primary_category, sub_category, service_state, service_areas, country, is_subscribed, is_featured_ad, license_verified, rating, review_count, account_status, created_at'
          )
          .eq('is_subscribed', true)
          .order('created_at', { ascending: false })
          .limit(24),
      ]);

      const validAds = (adsRes.data || []).filter(
        (ad: any) => !ad.expires_at || new Date(ad.expires_at).getTime() >= Date.now()
      );
      setActiveAds(validAds);
      writeCache(CACHE_KEY_ADS, validAds);

      if (!proProfilesRes.error && proProfilesRes.data) {
        const activePros = proProfilesRes.data.filter(
          (p: any) => !!p.is_subscribed && p.account_status !== 'deactivated'
        );
        setProProviders(activePros);
        writeCache(CACHE_KEY_PRO_PROVIDERS, activePros);
      }

      const categorySponsoredSellerIds = new Set(
        validAds.filter((a: any) => a.ad_slot === 'category_top').map((a: any) => a.seller_id)
      );

      if (!servicesRes.error && servicesRes.data) {
        const activeServices = servicesRes.data
          .filter((item: any) => {
            const st = (item.status || 'active').toLowerCase();
            const sellerSuspended = item.profiles?.account_status === 'deactivated';
            return st === 'active' && !sellerSuspended;
          })
          .map((item: any) => ({
            ...item,
            profiles: item.profiles
              ? {
                  ...item.profiles,
                  license_verified:
                    !!item.profiles.is_subscribed && !!item.profiles.license_verified,
                }
              : item.profiles,
            isSponsoredService:
              categorySponsoredSellerIds.has(item.seller_id) || !!item.profiles?.is_featured_ad,
          }))
          .sort((a: any, b: any) => (b.isSponsoredService ? 1 : 0) - (a.isSponsoredService ? 1 : 0));

        setServices(activeServices);
        writeCache(CACHE_KEY_SVCS, activeServices);
      }
    } catch (err) {
      console.error('Home data load error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAllMarketData();
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchAllMarketData();
  }, []);

  const handleHeroSearch = () => {
    const trimmed = searchQuery.trim();
    if (trimmed) {
      router.push({ pathname: '/(tabs)/search', params: { q: trimmed } });
    } else {
      router.push('/(tabs)/search');
    }
  };

  const handleOpenCategory = (categoryName: string) => {
    router.push({
      pathname: '/service-list',
      params: { categoryName: encodeURIComponent(categoryName) },
    });
  };

  const filteredProProviders = proProviders.filter((p) => {
    if (!p.is_subscribed || p.account_status === 'deactivated') return false;
    if (activeFilter === 'verified' && !p.license_verified) return false;
    if (activeFilter === 'Johor') {
      const st = (p.service_state || p.country || '').toLowerCase();
      if (!st.includes('johor')) return false;
    }
    if (activeFilter === 'Kuala Lumpur') {
      const st = (p.service_state || p.country || '').toLowerCase();
      if (!st.includes('kuala lumpur') && !st.includes('selangor')) return false;
    }
    if (activeFilter === 'Singapore') {
      const st = (p.service_state || p.country || '').toLowerCase();
      if (!st.includes('singapore')) return false;
    }
    return true;
  });

  const filteredServices = services.filter((item) => {
    if (activeFilter === 'pro' && !item.profiles?.is_subscribed) return false;
    if (
      activeFilter === 'verified' &&
      (!item.profiles?.is_subscribed || !item.profiles?.license_verified)
    ) {
      return false;
    }
    if (activeFilter === 'Johor') {
      const st = (item.profiles?.service_state || item.profiles?.country || '').toLowerCase();
      if (!st.includes('johor')) return false;
    }
    if (activeFilter === 'Kuala Lumpur') {
      const st = (item.profiles?.service_state || item.profiles?.country || '').toLowerCase();
      if (!st.includes('kuala lumpur') && !st.includes('selangor')) return false;
    }
    if (activeFilter === 'Singapore') {
      const st = (item.profiles?.service_state || item.profiles?.country || '').toLowerCase();
      if (!st.includes('singapore')) return false;
    }
    return true;
  });

  const selectedRegionForAds =
    activeFilter === 'Johor' || activeFilter === 'Kuala Lumpur' || activeFilter === 'Singapore'
      ? activeFilter
      : 'All';

  const hasHeroBannerAds = activeAds.some((ad) => ad.ad_slot === 'hero_banner');
  const hasFeaturedAds = activeAds.some((ad) => ad.ad_slot === 'featured_strip');

  const effectiveWidth =
    contentWidth > 0
      ? contentWidth
      : Math.max(300, Math.min(viewportWidth - pagePadH * 2, maxContentWidth));

  // Responsive column counts (matching Fiverr/Upwork & saved.tsx)
  const catCols = isDesktop ? 4 : isTablet ? 3 : 2;
  const catGap = isDesktop ? 16 : 10;
  const visibleCategories = showAllCategories
    ? ALL_INDUSTRY_CATEGORIES
    : ALL_INDUSTRY_CATEGORIES.slice(0, isDesktop ? 8 : 6);

  const proCols = isDesktop ? 4 : viewportWidth >= 680 ? 2 : 1;
  const proGap = isDesktop ? 20 : 14;
  const proCardWidth =
    proCols > 1 ? Math.floor((effectiveWidth - proGap * (proCols - 1)) / proCols) : undefined;

  const svcCols = isDesktop ? 4 : isTablet ? 3 : 2;
  const svcGap = isDesktop ? 20 : 12;
  const svcCardWidthPercent = isDesktop ? '23.6%' : isTablet ? '31.8%' : '48.2%';

  const pageBg = isDark ? colors.bg : '#FFFFFF';
  const hairline = isDark ? colors.border : '#E4E4E7';
  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#62646A';
  const subtleCardBg = isDark ? colors.surface : '#F8F8F9';

  const renderResponsiveGrid = (
    nodes: React.ReactNode[],
    cols: number,
    colGap: number,
    rowGap: number
  ) => {
    if (Platform.OS === 'web' && cols > 1) {
      return createElement(
        'div' as any,
        {
          style: {
            display: 'grid',
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            columnGap: `${colGap}px`,
            rowGap: `${rowGap}px`,
            width: '100%',
            boxSizing: 'border-box',
            alignItems: 'stretch',
          },
        },
        nodes
      );
    }
    return (
      <View
        style={{
          flexDirection: cols > 1 ? 'row' : 'column',
          flexWrap: cols > 1 ? 'wrap' : 'nowrap',
          justifyContent: cols > 1 ? 'space-between' : 'flex-start',
          rowGap,
        }}
      >
        {nodes}
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: pageBg }]}>
      {/* Minimal Top Bar — center intentionally open on desktop so it never overlaps the floating nav pill */}
      <View
        style={[
          styles.topBar,
          {
            backgroundColor: isDark ? colors.headerBg : '#FFFFFF',
            borderBottomColor: hairline,
            paddingHorizontal: pagePadH,
          },
        ]}
      >
        <View style={[styles.topBarInner, { maxWidth: maxContentWidth }]}>
          <View style={styles.brandCluster}>
            <Text style={[styles.brandWordmark, { color: isDark ? '#FFFFFF' : '#18181B' }]}>
              5minute<Text style={{ color: '#FDCB02' }}>.</Text>
            </Text>
            {isDesktop && (
              <View
                style={[
                  styles.regionTag,
                  {
                    backgroundColor: isDark ? '#27272A' : '#F4F4F5',
                    borderColor: hairline,
                  },
                ]}
              >
                <Text style={[styles.regionTagTxt, { color: secondaryText }]}>MY · SG</Text>
              </View>
            )}
          </View>

          <View style={styles.topBarActions}>
            {isDesktop && (
              <TouchableOpacity
                activeOpacity={0.75}
                style={styles.topGhostBtn}
                onPress={() => router.push('/become-seller')}
              >
                <Text style={[styles.topGhostBtnTxt, { color: primaryText }]}>
                  Become a provider
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.topPrimaryBtn}
              onPress={() => router.push('/post-brief')}
            >
              <Text style={styles.topPrimaryBtnTxt}>Post a job</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <InstallPwaBanner />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: bottomSafeSpace + 24 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#FDCB02"
            colors={['#FDCB02']}
          />
        }
      >
        {/* Main Centered Responsive Wrapper */}
        <View
          style={[
            styles.pageWrapper,
            {
              maxWidth: maxContentWidth,
              paddingHorizontal: pagePadH,
            },
          ]}
          onLayout={(e) => {
            const w = Math.round(e.nativeEvent.layout.width - pagePadH * 2);
            if (w > 0 && Math.abs(w - contentWidth) > 2) setContentWidth(w);
          }}
        >
          {/* 1. UPWORK-STYLE HERO CARD WITH FIVERR POLISH */}
          <View style={[styles.heroCard, isDesktop && styles.heroCardDesktop]}>
            {/* Subtle decorative glow */}
            <View pointerEvents="none" style={styles.heroGlowTopRight} />
            <View pointerEvents="none" style={styles.heroGlowBottomLeft} />

            <View style={[styles.heroSplit, isDesktop && styles.heroSplitDesktop]}>
              {/* Left Column: Headline + Dual-Mode Search/Post Box + Trending Tags */}
              <View style={[styles.heroLeft, isDesktop && { flex: 1.35, paddingRight: 32 }]}>
                <View style={styles.heroEyebrow}>
                  <View style={styles.heroEyebrowDot} />
                  <Text style={styles.heroEyebrowTxt}>
                    MALAYSIA & SINGAPORE LOCAL MARKETPLACE
                  </Text>
                </View>

                <Text style={[styles.heroTitle, isDesktop && styles.heroTitleDesktop]}>
                  Find trusted local pros{' '}
                  <Text style={{ color: '#FDCB02' }}>in minutes</Text>
                </Text>

                <Text style={[styles.heroSubtitle, isDesktop && styles.heroSubtitleDesktop]}>
                  Compare verified skilled workers, upfront service packages, and direct WhatsApp
                  quotes — without the back-and-forth.
                </Text>

                {/* Dual-Mode Toggle (Upwork Pattern) */}
                <View style={styles.heroActionBox}>
                  <View style={styles.heroModeTabs}>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      style={[
                        styles.heroModeTab,
                        heroMode === 'services' && styles.heroModeTabActive,
                      ]}
                      onPress={() => setHeroMode('services')}
                    >
                      <Text
                        style={[
                          styles.heroModeTabTxt,
                          heroMode === 'services' && styles.heroModeTabTxtActive,
                        ]}
                      >
                        Find services
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      style={[styles.heroModeTab, heroMode === 'job' && styles.heroModeTabActive]}
                      onPress={() => setHeroMode('job')}
                    >
                      <Text
                        style={[
                          styles.heroModeTabTxt,
                          heroMode === 'job' && styles.heroModeTabTxtActive,
                        ]}
                      >
                        Post a job
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {heroMode === 'services' ? (
                    <View style={styles.heroSearchBar}>
                      <Text style={styles.heroSearchIcon}>🔍</Text>
                      <TextInput
                        style={styles.heroSearchInput}
                        placeholder="Search 'aircond wash', 'plumber', 'renovation'..."
                        placeholderTextColor="#71717A"
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        onSubmitEditing={handleHeroSearch}
                        returnKeyType="search"
                      />
                      <TouchableOpacity
                        activeOpacity={0.9}
                        style={styles.heroSearchBtn}
                        onPress={handleHeroSearch}
                      >
                        <Text style={styles.heroSearchBtnTxt}>Search</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View style={styles.heroPostJobBar}>
                      <Text style={styles.heroPostJobHint}>
                        Tell us what you need and get quotes from nearby skilled pros.
                      </Text>
                      <TouchableOpacity
                        activeOpacity={0.9}
                        style={styles.heroSearchBtn}
                        onPress={() => router.push('/post-brief')}
                      >
                        <Text style={styles.heroSearchBtnTxt}>Post a job →</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>

                {/* Fiverr-Style Popular Quick-Jump Pills */}
                <View style={styles.trendingRow}>
                  <Text style={styles.trendingLabel}>Popular:</Text>
                  <View style={styles.trendingPillsWrap}>
                    {HERO_TRENDING_TAGS.map((tag) => (
                      <TouchableOpacity
                        key={tag}
                        activeOpacity={0.8}
                        style={styles.trendingPill}
                        onPress={() => handleOpenCategory(tag)}
                      >
                        <Text style={styles.trendingPillTxt}>{tag} →</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </View>

              {/* Right Column (Desktop/Tablet): Crisp 2x2 Trust & Value Bento Grid */}
              {(isDesktop || isTablet) && (
                <View style={[styles.heroRight, isDesktop && { flex: 0.9 }]}>
                  <View style={styles.heroBentoGrid}>
                    {HERO_HIGHLIGHTS.map((item) => (
                      <View key={item.label} style={styles.heroBentoTile}>
                        <Text style={styles.heroBentoVal}>{item.value}</Text>
                        <Text style={styles.heroBentoLabel}>{item.label}</Text>
                        <Text style={styles.heroBentoNote}>{item.note}</Text>
                      </View>
                    ))}
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    style={styles.heroProStrip}
                    onPress={() => router.push('/upgrade-pro')}
                  >
                    <Text style={styles.heroProStripTxt}>
                      👑 Are you a skilled worker? Go Pro for direct WhatsApp leads
                    </Text>
                    <Text style={styles.heroProStripArrow}>→</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>

          {/* 2. REGIONAL HERO AD BANNER (Cleanly displayed when active ads exist) */}
          {(hasHeroBannerAds || loading) && (
            <View style={styles.adBannerSection}>
              <RegionalHeroBannerCarousel
                ads={activeAds}
                selectedState={selectedRegionForAds}
                loading={loading}
              />
            </View>
          )}

          {/* 3. POPULAR SERVICES (Fiverr-Style Visual Strip) */}
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionHeaderTextCol}>
                <Text style={[styles.sectionTitle, { color: primaryText }]}>Popular services</Text>
              </View>
              <TouchableOpacity activeOpacity={0.75} onPress={() => router.push('/(tabs)/search')}>
                <Text style={[styles.sectionLink, { color: primaryText }]}>Explore all →</Text>
              </TouchableOpacity>
            </View>

            {isDesktop ? (
              renderResponsiveGrid(
                POPULAR_CATEGORIES.map((item) => (
                  <TouchableOpacity
                    key={item.name}
                    activeOpacity={0.88}
                    style={[
                      styles.popularCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: hairline,
                      },
                      !isDark && styles.softShadow,
                    ]}
                    onPress={() => handleOpenCategory(item.name)}
                  >
                    <View
                      style={[
                        styles.popularIconBox,
                        { backgroundColor: isDark ? item.darkBg : item.lightBg },
                      ]}
                    >
                      <Text style={styles.popularIcon}>{item.icon}</Text>
                    </View>
                    <View style={styles.popularLabelBox}>
                      <Text style={[styles.popularLabel, { color: primaryText }]} numberOfLines={2}>
                        {item.name}
                      </Text>
                    </View>
                  </TouchableOpacity>
                )),
                6,
                16,
                16
              )
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalScrollPad}
              >
                {POPULAR_CATEGORIES.map((item) => (
                  <TouchableOpacity
                    key={item.name}
                    activeOpacity={0.88}
                    style={[
                      styles.popularCard,
                      styles.popularCardMobile,
                      {
                        backgroundColor: colors.surface,
                        borderColor: hairline,
                      },
                      !isDark && styles.softShadow,
                    ]}
                    onPress={() => handleOpenCategory(item.name)}
                  >
                    <View
                      style={[
                        styles.popularIconBox,
                        { backgroundColor: isDark ? item.darkBg : item.lightBg },
                      ]}
                    >
                      <Text style={styles.popularIcon}>{item.icon}</Text>
                    </View>
                    <View style={styles.popularLabelBox}>
                      <Text style={[styles.popularLabel, { color: primaryText }]} numberOfLines={2}>
                        {item.name}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>

          {/* 4. EXPLORE BY CATEGORY (Upwork-Style Clean Directory Grid) */}
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionHeaderTextCol}>
                <Text style={[styles.sectionTitle, { color: primaryText }]}>
                  Explore by category
                </Text>
                <Text style={[styles.sectionSubtitle, { color: secondaryText }]}>
                  15 local industries across Malaysia & Singapore
                </Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => setShowAllCategories((prev) => !prev)}
              >
                <Text style={[styles.sectionLink, { color: primaryText }]}>
                  {showAllCategories ? 'Show less' : `Show all ${ALL_INDUSTRY_CATEGORIES.length}`}
                </Text>
              </TouchableOpacity>
            </View>

            {renderResponsiveGrid(
              visibleCategories.map((cat) => (
                <TouchableOpacity
                  key={cat.name}
                  activeOpacity={0.82}
                  style={[
                    styles.catDirCard,
                    Platform.OS !== 'web' && {
                      width: catCols === 2 ? '48.2%' : catCols === 3 ? '31.8%' : '23.6%',
                    },
                    {
                      backgroundColor: subtleCardBg,
                      borderColor: hairline,
                    },
                  ]}
                  onPress={() => handleOpenCategory(cat.name)}
                >
                  <View
                    style={[
                      styles.catDirIconWrap,
                      { backgroundColor: isDark ? '#27272A' : '#FFFFFF', borderColor: hairline },
                    ]}
                  >
                    <Text style={styles.catDirIcon}>{cat.icon}</Text>
                  </View>
                  <Text style={[styles.catDirName, { color: primaryText }]} numberOfLines={2}>
                    {cat.name}
                  </Text>
                  <Text style={[styles.catDirHint, { color: secondaryText }]} numberOfLines={1}>
                    {cat.hint}
                  </Text>
                </TouchableOpacity>
              )),
              catCols,
              catGap,
              catGap
            )}
          </View>

          {/* 5. LOCAL FEATURED PROVIDERS CAROUSEL (Sponsored Boost Slot) */}
          {hasFeaturedAds && (
            <View style={styles.sectionBlock}>
              <LocalFeaturedProvidersCarousel
                ads={activeAds}
                selectedState={selectedRegionForAds}
              />
            </View>
          )}

          {/* 6. UNIFIED FILTER BAR + PRO SERVICE PROVIDERS */}
          <View style={styles.sectionBlock}>
            <View style={styles.discoveryHeader}>
              <View style={styles.sectionHeaderRow}>
                <View style={styles.sectionHeaderTextCol}>
                  <Text style={[styles.sectionTitle, { color: primaryText }]}>
                    Browse local pros & packages
                  </Text>
                  <Text style={[styles.sectionSubtitle, { color: secondaryText }]}>
                    Filter by verification status or service region
                  </Text>
                </View>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filterPillsRow}
              >
                {QUICK_FILTERS.map((f) => {
                  const isSelected = activeFilter === f.id;
                  return (
                    <TouchableOpacity
                      key={f.id}
                      activeOpacity={0.8}
                      onPress={() => setActiveFilter(f.id)}
                      style={[
                        styles.filterPill,
                        {
                          backgroundColor: isSelected
                            ? isDark
                              ? '#FDCB02'
                              : '#18181B'
                            : isDark
                            ? colors.surfaceMuted
                            : '#F4F4F5',
                          borderColor: isSelected
                            ? isDark
                              ? '#FDCB02'
                              : '#18181B'
                            : hairline,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterPillTxt,
                          {
                            color: isSelected
                              ? isDark
                                ? '#18181B'
                                : '#FFFFFF'
                              : primaryText,
                          },
                          isSelected && { fontWeight: '800' },
                        ]}
                      >
                        {f.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Pro Service Providers Grid */}
            {filteredProProviders.length > 0 && (
              <View style={styles.subSection}>
                <View style={styles.subSectionHeaderRow}>
                  <View style={styles.subTitleCluster}>
                    <Text style={[styles.subSectionTitle, { color: primaryText }]}>
                      Pro Service Providers
                    </Text>
                    <View style={styles.countChip}>
                      <Text style={styles.countChipTxt}>{filteredProProviders.length}</Text>
                    </View>
                  </View>
                  <TouchableOpacity onPress={() => router.push('/(tabs)/search')}>
                    <Text style={[styles.sectionLinkSmall, { color: secondaryText }]}>
                      See all →
                    </Text>
                  </TouchableOpacity>
                </View>

                {renderResponsiveGrid(
                  filteredProProviders.map((prov) => (
                    <View
                      key={prov.id}
                      style={[
                        { minWidth: 0 },
                        Platform.OS !== 'web' && proCols > 1
                          ? { width: proCols === 2 ? '48.5%' : '23.5%' }
                          : null,
                      ]}
                    >
                      <SubscribedProviderCard
                        provider={prov}
                        cardWidth={proCardWidth}
                        noBottomMargin={proCols > 1}
                      />
                    </View>
                  )),
                  proCols,
                  proGap,
                  proCols > 1 ? 24 : 12
                )}
              </View>
            )}

            {/* 7. FIXED-PRICE SERVICE PACKAGES GRID */}
            <View style={styles.subSection}>
              <View style={styles.subSectionHeaderRow}>
                <View style={styles.subTitleCluster}>
                  <Text style={[styles.subSectionTitle, { color: primaryText }]}>
                    Service Packages
                  </Text>
                  {filteredServices.length > 0 && (
                    <View style={styles.countChip}>
                      <Text style={styles.countChipTxt}>{filteredServices.length}</Text>
                    </View>
                  )}
                </View>
                <TouchableOpacity onPress={() => router.push('/service-list')}>
                  <Text style={[styles.sectionLinkSmall, { color: secondaryText }]}>See all →</Text>
                </TouchableOpacity>
              </View>

              {loading && services.length === 0 ? (
                <ActivityIndicator size="large" color="#FDCB02" style={{ marginVertical: 48 }} />
              ) : filteredServices.length === 0 ? (
                <View
                  style={[
                    styles.emptyContainer,
                    { backgroundColor: subtleCardBg, borderColor: hairline },
                  ]}
                >
                  <Text style={{ fontSize: 32, marginBottom: 8 }}>⚡️</Text>
                  <Text style={[styles.emptyTitle, { color: primaryText }]}>
                    No services match this filter yet
                  </Text>
                  <Text style={[styles.emptySub, { color: secondaryText }]}>
                    Try another region or post a job request for free.
                  </Text>
                  <View style={styles.emptyActions}>
                    {activeFilter !== 'all' && (
                      <TouchableOpacity
                        style={[
                          styles.emptySecondaryBtn,
                          { borderColor: colors.borderStrong, backgroundColor: colors.surface },
                        ]}
                        onPress={() => setActiveFilter('all')}
                      >
                        <Text style={[styles.emptySecondaryTxt, { color: primaryText }]}>
                          Show all
                        </Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={styles.emptyPrimaryBtn}
                      onPress={() => router.push('/post-brief')}
                    >
                      <Text style={styles.emptyPrimaryTxt}>Post a job</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                renderResponsiveGrid(
                  filteredServices.map((item, idx) => (
                    <View
                      key={item.id}
                      style={[
                        { minWidth: 0 },
                        Platform.OS !== 'web' ? { width: svcCardWidthPercent } : null,
                      ]}
                    >
                      <FiverrServiceCard
                        item={item}
                        index={idx}
                        widthStyle={{ width: '100%' }}
                        onPress={() =>
                          router.push({ pathname: '/service-detail', params: { id: item.id } })
                        }
                      />
                    </View>
                  )),
                  svcCols,
                  svcGap,
                  isDesktop ? 24 : 14
                )
              )}
            </View>
          </View>

          {/* 8. UPWORK-STYLE DUAL CONVERSION SPLIT (Buyers & Providers) */}
          <View style={[styles.dualCtaRow, isDesktop && styles.dualCtaRowDesktop]}>
            {/* For Buyers */}
            <View
              style={[
                styles.dualCard,
                { backgroundColor: subtleCardBg, borderColor: hairline },
              ]}
            >
              <Text style={[styles.dualEyebrow, { color: secondaryText }]}>FOR BUYERS</Text>
              <Text style={[styles.dualTitle, { color: primaryText }]}>
                How 5minute works
              </Text>
              <View style={styles.stepsList}>
                {BUYER_STEPS.map((step) => (
                  <View key={step.num} style={styles.stepRow}>
                    <View style={styles.stepNumBadge}>
                      <Text style={styles.stepNumTxt}>{step.num}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.stepTitle, { color: primaryText }]}>{step.title}</Text>
                      <Text style={[styles.stepDesc, { color: secondaryText }]}>{step.desc}</Text>
                    </View>
                  </View>
                ))}
              </View>
              <TouchableOpacity
                activeOpacity={0.85}
                style={[styles.dualBtnDark, isDark && { backgroundColor: '#FDCB02' }]}
                onPress={() => router.push('/post-brief')}
              >
                <Text style={[styles.dualBtnDarkTxt, isDark && { color: '#18181B' }]}>
                  Post a job for free →
                </Text>
              </TouchableOpacity>
            </View>

            {/* For Providers */}
            <View style={[styles.dualCard, styles.dualCardDark]}>
              <Text style={[styles.dualEyebrow, { color: '#FDCB02' }]}>FOR PROVIDERS</Text>
              <Text style={[styles.dualTitle, { color: '#FFFFFF' }]}>
                Grow your local business
              </Text>
              <Text style={styles.dualLeadDark}>
                Reach homeowners and businesses actively looking for your trade in Malaysia &
                Singapore.
              </Text>
              <View style={styles.perksList}>
                {PROVIDER_PERKS.map((perk) => (
                  <View key={perk} style={styles.perkRow}>
                    <Text style={styles.perkCheck}>✓</Text>
                    <Text style={styles.perkTxt}>{perk}</Text>
                  </View>
                ))}
              </View>
              <View style={styles.dualDarkActions}>
                <TouchableOpacity
                  activeOpacity={0.9}
                  style={styles.dualBtnGold}
                  onPress={() => router.push('/become-seller')}
                >
                  <Text style={styles.dualBtnGoldTxt}>Become a provider</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.dualBtnOutlineLight}
                  onPress={() => router.push('/upgrade-pro')}
                >
                  <Text style={styles.dualBtnOutlineLightTxt}>View Pro plans</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* 9. MINIMAL WEB-READY FOOTER */}
          <View style={[styles.footer, { borderTopColor: hairline }]}>
            <View style={[styles.footerTop, isDesktop && styles.footerTopDesktop]}>
              <View style={styles.footerBrandCol}>
                <Text style={[styles.footerBrand, { color: primaryText }]}>
                  5minute<Text style={{ color: '#FDCB02' }}>.</Text>
                </Text>
                <Text style={[styles.footerTagline, { color: secondaryText }]}>
                  Trusted local skilled workers and fixed-price services across Malaysia &
                  Singapore.
                </Text>
              </View>

              <View style={styles.footerColsWrap}>
                <View style={styles.footerCol}>
                  <Text style={[styles.footerColTitle, { color: primaryText }]}>For Buyers</Text>
                  <TouchableOpacity onPress={() => router.push('/(tabs)/search')}>
                    <Text style={[styles.footerLink, { color: secondaryText }]}>
                      Find services
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => router.push('/post-brief')}>
                    <Text style={[styles.footerLink, { color: secondaryText }]}>Post a job</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => router.push('/service-list')}>
                    <Text style={[styles.footerLink, { color: secondaryText }]}>
                      Service packages
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => router.push('/saved')}>
                    <Text style={[styles.footerLink, { color: secondaryText }]}>Saved</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.footerCol}>
                  <Text style={[styles.footerColTitle, { color: primaryText }]}>
                    For Providers
                  </Text>
                  <TouchableOpacity onPress={() => router.push('/become-seller')}>
                    <Text style={[styles.footerLink, { color: secondaryText }]}>
                      Provider profile
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => router.push('/upgrade-pro')}>
                    <Text style={[styles.footerLink, { color: secondaryText }]}>
                      Pro subscription
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => router.push('/my-ads')}>
                    <Text style={[styles.footerLink, { color: secondaryText }]}>
                      My Ads Manager
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => router.push('/(tabs)/two')}>
                    <Text style={[styles.footerLink, { color: secondaryText }]}>Account</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <View style={[styles.footerBottom, { borderTopColor: hairline }]}>
              <Text style={[styles.footerCopy, { color: colors.textMuted }]}>
                © {new Date().getFullYear()} 5minute. · Malaysia & Singapore
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  // Minimal Top Bar
  topBar: {
    width: '100%',
    borderBottomWidth: 1,
    paddingVertical: 12,
    zIndex: 10,
  },
  topBarInner: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  brandCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandWordmark: {
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.7,
  },
  regionTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  regionTagTxt: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  topGhostBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  topGhostBtnTxt: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  topPrimaryBtn: {
    backgroundColor: '#FDCB02',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 999,
  },
  topPrimaryBtnTxt: {
    fontSize: 13,
    fontWeight: '800',
    color: '#18181B',
  },

  pageWrapper: {
    width: '100%',
    alignSelf: 'center',
    paddingTop: 20,
  },

  // 1. Hero Card
  heroCard: {
    backgroundColor: '#18181B',
    borderRadius: 20,
    padding: 22,
    overflow: 'hidden',
    position: 'relative',
  },
  heroCardDesktop: {
    borderRadius: 24,
    paddingHorizontal: 44,
    paddingVertical: 42,
  },
  heroGlowTopRight: {
    position: 'absolute',
    top: -90,
    right: -80,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(253, 203, 2, 0.14)',
  },
  heroGlowBottomLeft: {
    position: 'absolute',
    bottom: -110,
    left: -90,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(253, 203, 2, 0.07)',
  },
  heroSplit: {
    flexDirection: 'column',
    gap: 24,
    zIndex: 2,
  },
  heroSplitDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  heroLeft: {
    minWidth: 0,
  },
  heroEyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    gap: 6,
    marginBottom: 14,
  },
  heroEyebrowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FDCB02',
  },
  heroEyebrowTxt: {
    color: '#E4E4E7',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '900',
    lineHeight: 36,
    letterSpacing: -0.7,
    marginBottom: 10,
  },
  heroTitleDesktop: {
    fontSize: 48,
    lineHeight: 54,
    letterSpacing: -1.2,
    marginBottom: 14,
  },
  heroSubtitle: {
    color: '#D4D4D8',
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 20,
    maxWidth: 560,
  },
  heroSubtitleDesktop: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 24,
  },

  heroActionBox: {
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    borderRadius: 16,
    padding: 8,
    maxWidth: 620,
  },
  heroModeTabs: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 8,
  },
  heroModeTab: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  heroModeTabActive: {
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  heroModeTabTxt: {
    color: '#A1A1AA',
    fontSize: 12.5,
    fontWeight: '700',
  },
  heroModeTabTxtActive: {
    color: '#FFFFFF',
  },
  heroSearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingLeft: 12,
    paddingRight: 5,
    paddingVertical: 5,
    gap: 8,
  },
  heroSearchIcon: {
    fontSize: 15,
  },
  heroSearchInput: {
    flex: 1,
    fontSize: 14,
    color: '#18181B',
    paddingVertical: 7,
    minWidth: 0,
    ...Platform.select({ web: { outlineStyle: 'none' as any }, default: {} }),
  },
  heroSearchBtn: {
    backgroundColor: '#FDCB02',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 9,
    flexShrink: 0,
  },
  heroSearchBtnTxt: {
    color: '#18181B',
    fontSize: 13,
    fontWeight: '800',
  },
  heroPostJobBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingLeft: 14,
    paddingRight: 5,
    paddingVertical: 5,
    gap: 12,
    flexWrap: 'wrap',
  },
  heroPostJobHint: {
    flex: 1,
    fontSize: 13.5,
    color: '#27272A',
    fontWeight: '600',
    minWidth: 160,
    paddingVertical: 6,
  },

  trendingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
  },
  trendingLabel: {
    color: '#A1A1AA',
    fontSize: 12.5,
    fontWeight: '700',
  },
  trendingPillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  trendingPill: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  trendingPillTxt: {
    color: '#F4F4F5',
    fontSize: 12,
    fontWeight: '600',
  },

  heroRight: {
    gap: 12,
    minWidth: 0,
  },
  heroBentoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  heroBentoTile: {
    width: '48.2%',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 16,
    padding: 16,
  },
  heroBentoVal: {
    color: '#FDCB02',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.4,
    marginBottom: 4,
  },
  heroBentoLabel: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  heroBentoNote: {
    color: '#A1A1AA',
    fontSize: 11.5,
    marginTop: 2,
  },
  heroProStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(253, 203, 2, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(253, 203, 2, 0.35)',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 10,
  },
  heroProStripTxt: {
    color: '#FEF08A',
    fontSize: 12.5,
    fontWeight: '700',
    flex: 1,
    lineHeight: 17,
  },
  heroProStripArrow: {
    color: '#FDCB02',
    fontSize: 16,
    fontWeight: '900',
  },

  // 2. Ad Banner Section
  adBannerSection: {
    marginTop: 22,
    borderRadius: 16,
    overflow: 'hidden',
  },

  // Shared Section Spacing & Headers
  sectionBlock: {
    marginTop: 34,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 16,
    gap: 12,
  },
  sectionHeaderTextCol: {
    flex: 1,
    minWidth: 0,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  sectionSubtitle: {
    fontSize: 13.5,
    marginTop: 3,
  },
  sectionLink: {
    fontSize: 13.5,
    fontWeight: '700',
    textDecorationLine: 'underline',
    flexShrink: 0,
  },
  sectionLinkSmall: {
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },

  // 3. Popular Services Cards (Fiverr style)
  horizontalScrollPad: {
    gap: 12,
    paddingBottom: 6,
  },
  popularCard: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    height: 156,
  },
  popularCardMobile: {
    width: 140,
  },
  softShadow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  popularIconBox: {
    height: 94,
    justifyContent: 'center',
    alignItems: 'center',
  },
  popularIcon: {
    fontSize: 34,
  },
  popularLabelBox: {
    flex: 1,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  popularLabel: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 18,
  },

  // 4. Explore by Category Directory Cards (Upwork style)
  catDirCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    minHeight: 118,
    justifyContent: 'flex-start',
  },
  catDirIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  catDirIcon: {
    fontSize: 18,
  },
  catDirName: {
    fontSize: 14.5,
    fontWeight: '700',
    lineHeight: 19,
    marginBottom: 4,
  },
  catDirHint: {
    fontSize: 12,
    lineHeight: 16,
  },

  // 6 & 7. Discovery Filters + Sub-sections
  discoveryHeader: {
    marginBottom: 18,
  },
  filterPillsRow: {
    gap: 8,
    paddingBottom: 2,
  },
  filterPill: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterPillTxt: {
    fontSize: 13,
    fontWeight: '600',
  },
  subSection: {
    marginBottom: 28,
  },
  subSectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  subTitleCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  subSectionTitle: {
    fontSize: 17.5,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  countChip: {
    backgroundColor: '#FDCB02',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  countChipTxt: {
    color: '#18181B',
    fontSize: 11,
    fontWeight: '800',
  },

  emptyContainer: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 44,
    paddingHorizontal: 20,
    borderRadius: 16,
    borderWidth: 1,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 16,
  },
  emptyActions: {
    flexDirection: 'row',
    gap: 10,
  },
  emptySecondaryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
  emptySecondaryTxt: {
    fontSize: 13,
    fontWeight: '700',
  },
  emptyPrimaryBtn: {
    backgroundColor: '#FDCB02',
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 999,
  },
  emptyPrimaryTxt: {
    fontSize: 13,
    fontWeight: '800',
    color: '#18181B',
  },

  // 8. Dual Conversion Split
  dualCtaRow: {
    marginTop: 12,
    gap: 16,
  },
  dualCtaRowDesktop: {
    flexDirection: 'row',
    gap: 20,
  },
  dualCard: {
    flex: 1,
    borderRadius: 20,
    borderWidth: 1,
    padding: 26,
    justifyContent: 'space-between',
  },
  dualCardDark: {
    backgroundColor: '#18181B',
    borderColor: '#27272A',
  },
  dualEyebrow: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.7,
    marginBottom: 8,
  },
  dualTitle: {
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginBottom: 12,
  },
  dualLeadDark: {
    color: '#D4D4D8',
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 16,
  },
  stepsList: {
    gap: 14,
    marginBottom: 22,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  stepNumBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FDCB02',
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
    marginTop: 1,
  },
  stepNumTxt: {
    color: '#18181B',
    fontSize: 11,
    fontWeight: '900',
  },
  stepTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    marginBottom: 2,
  },
  stepDesc: {
    fontSize: 13,
    lineHeight: 18,
  },
  perksList: {
    gap: 10,
    marginBottom: 22,
  },
  perkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  perkCheck: {
    color: '#FDCB02',
    fontSize: 14,
    fontWeight: '900',
    lineHeight: 20,
  },
  perkTxt: {
    color: '#F4F4F5',
    fontSize: 13.5,
    lineHeight: 20,
    flex: 1,
  },
  dualBtnDark: {
    backgroundColor: '#18181B',
    alignSelf: 'flex-start',
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 999,
  },
  dualBtnDarkTxt: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  dualDarkActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  dualBtnGold: {
    backgroundColor: '#FDCB02',
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 999,
  },
  dualBtnGoldTxt: {
    color: '#18181B',
    fontSize: 13.5,
    fontWeight: '800',
  },
  dualBtnOutlineLight: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 999,
  },
  dualBtnOutlineLightTxt: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },

  // 9. Minimal Footer
  footer: {
    marginTop: 44,
    paddingTop: 28,
    borderTopWidth: 1,
  },
  footerTop: {
    gap: 24,
    marginBottom: 24,
  },
  footerTopDesktop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  footerBrandCol: {
    maxWidth: 320,
  },
  footerBrand: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.6,
    marginBottom: 6,
  },
  footerTagline: {
    fontSize: 13,
    lineHeight: 19,
  },
  footerColsWrap: {
    flexDirection: 'row',
    gap: 48,
    flexWrap: 'wrap',
  },
  footerCol: {
    gap: 9,
    minWidth: 120,
  },
  footerColTitle: {
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 2,
  },
  footerLink: {
    fontSize: 13,
    fontWeight: '500',
  },
  footerBottom: {
    borderTopWidth: 1,
    paddingTop: 16,
  },
  footerCopy: {
    fontSize: 12,
  },
});