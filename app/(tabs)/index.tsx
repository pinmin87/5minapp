// app/(tabs)/index.tsx (Centered Responsive Brand & Slogan Header + Direct Pro Subscribers Showcase + Service Packages)
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LocalFeaturedProvidersCarousel, RegionalHeroBannerCarousel } from '../../components/ads/AdPlacements';
import InstallPwaBanner from '../../components/InstallPwaBanner';
import SubscribedProviderCard from '../../components/SubscribedProviderCard';
import { supabase } from '../../lib/supabase';
import { FiverrServiceCard, TYPO, useResponsiveUI, useTheme } from '../../theme';

const POPULAR_CATEGORIES = [
  { name: 'House Cleaning', icon: '🧹', lightBg: '#FEF9C3', darkBg: '#272318' },
  { name: 'Air Conditioning', icon: '❄️', lightBg: '#E0F2FE', darkBg: '#172333' },
  { name: 'Plumbing', icon: '🔧', lightBg: '#DCFCE7', darkBg: '#15291E' },
  { name: 'House Moving', icon: '🚚', lightBg: '#EDE9FE', darkBg: '#221C33' },
  { name: 'Logo Design', icon: '🎨', lightBg: '#CCFBF1', darkBg: '#142927' },
  { name: 'House Renovation', icon: '🏗️', lightBg: '#FFEDD5', darkBg: '#2B1D14' },
];

const QUICK_FILTERS = [
  { id: 'all', label: 'All Services' },
  { id: 'pro', label: 'Pro Direct' },
  { id: 'verified', label: 'Verified License' },
  { id: 'Johor', label: 'Johor' },
  { id: 'Kuala Lumpur', label: 'KL & Selangor' },
  { id: 'Singapore', label: 'Singapore' },
];

const CACHE_KEY_ADS = '5min_cache_active_ads_v1';
const CACHE_KEY_SVCS = '5min_cache_home_services_v2';
const CACHE_KEY_PRO_PROVIDERS = '5min_cache_pro_providers_v1';

const g = global as any;
if (!g.CatDoesStore) g.CatDoesStore = {};

const readInitialCache = (key: string) => {
  if (g.CatDoesStore[key]) return g.CatDoesStore[key];
  if (Platform.OS === 'web') {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        g.CatDoesStore[key] = parsed;
        return parsed;
      }
    } catch {}
  }
  return null;
};

const writeCache = (key: string, data: any) => {
  g.CatDoesStore[key] = data;
  if (Platform.OS === 'web') {
    try {
      window.localStorage.setItem(key, JSON.stringify(data));
    } catch {}
  }
};

export default function HomeScreen() {
  const { colors, isDark } = useTheme();
  const { isDesktop, isTablet, containerMaxWidth, bottomSafeSpace } = useResponsiveUI();

  const cachedAds = readInitialCache(CACHE_KEY_ADS);
  const cachedSvcs = readInitialCache(CACHE_KEY_SVCS);
  const cachedPros = readInitialCache(CACHE_KEY_PRO_PROVIDERS);

  const [services, setServices] = useState<any[]>(cachedSvcs || []);
  const [proProviders, setProProviders] = useState<any[]>(cachedPros || []);
  const [activeAds, setActiveAds] = useState<any[]>(cachedAds || []);
  const [loading, setLoading] = useState(!cachedAds && !cachedSvcs && !cachedPros);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');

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
            'id, display_name, full_name, avatar_url, title, about, services_offered, skills_and_expertise, primary_category, sub_category, service_state, service_areas, country, is_subscribed, license_verified, account_status, created_at'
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

  // Filter Pro Providers by active region/verification filter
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

  // Filter Service Packages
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

  const cardWidthPercent = isDesktop ? '23.6%' : isTablet ? '31.8%' : '48%';
  const selectedRegionForAds =
    activeFilter === 'Johor' || activeFilter === 'Kuala Lumpur' || activeFilter === 'Singapore'
      ? activeFilter
      : 'All';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? colors.bg : '#FFFFFF' }]}>
      <View
        style={[
          styles.heroBillboard,
          {
            backgroundColor: isDark ? colors.headerBg : '#FFFFFF',
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.headerInnerRow}>
          <Text
            style={[
              styles.brandTitle,
              isDesktop && styles.brandTitleDesktop,
              { color: isDark ? colors.brand : '#18181B' },
            ]}
          >
            5minute<Text style={{ color: colors.brand }}>.</Text>
          </Text>
          <Text
            style={[
              styles.heroSlogan,
              isDesktop && styles.heroSloganDesktop,
              { color: isDark ? colors.headerSubtext : '#62646A' },
            ]}
          >
            Find Trusted Local Skilled Workers Near You
          </Text>
        </View>
      </View>

      <InstallPwaBanner />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: bottomSafeSpace }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.brand}
            colors={[colors.brand]}
          />
        }
      >
        <RegionalHeroBannerCarousel
          ads={activeAds}
          selectedState={selectedRegionForAds}
          loading={loading}
        />

        <View style={[styles.innerContent, { maxWidth: containerMaxWidth, alignSelf: 'center', width: '100%' }]}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionMainTitle, { color: colors.text }]}>Popular services</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/search')}>
              <Text style={[styles.seeAllTxt, { color: colors.text }]}>See All</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.popularRowScroll}
          >
            {POPULAR_CATEGORIES.map((item, idx) => (
              <TouchableOpacity
                key={idx}
                activeOpacity={0.88}
                style={[
                  styles.categorySplitCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                  !isDark && styles.softCardShadow,
                ]}
                onPress={() =>
                  router.push({
                    pathname: '/service-list',
                    params: { categoryName: encodeURIComponent(item.name) },
                  })
                }
              >
                <View
                  style={[
                    styles.catTopArtArea,
                    { backgroundColor: isDark ? item.darkBg : item.lightBg },
                  ]}
                >
                  <Text style={styles.catSquareIcon}>{item.icon}</Text>
                </View>
                <View style={styles.catBottomLabelArea}>
                  <Text style={[styles.catSquareName, { color: colors.text }]} numberOfLines={2}>
                    {item.name}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={{ marginTop: 26 }}>
            <LocalFeaturedProvidersCarousel ads={activeAds} selectedState={selectedRegionForAds} />
          </View>

          {/* Filter Pills (Applies to both Pro Service Providers & Service Packages) */}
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
                      backgroundColor: isSelected ? colors.brand : colors.surfaceMuted,
                      borderColor: isSelected ? colors.brand : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterPillTxt,
                      { color: isSelected ? colors.brandText : colors.textSecondary },
                      isSelected && { fontWeight: '800' },
                    ]}
                  >
                    {f.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* PRO SUBSCRIBER PROVIDERS DIRECT SHOWCASE */}
          {filteredProProviders.length > 0 && (
            <View style={{ marginTop: 6, marginBottom: 18 }}>
              <View style={styles.sectionHeaderRow}>
                <Text style={[styles.sectionMainTitle, { color: colors.text }]}>
                  Pro Service Providers
                </Text>
                <Text style={[styles.proCountHint, { color: colors.textSecondary }]}>
                  Tap card for full profile & WhatsApp
                </Text>
              </View>

              <View>
                {filteredProProviders.map((prov) => (
                  <SubscribedProviderCard key={prov.id} provider={prov} />
                ))}
              </View>
            </View>
          )}

          {/* FIXED-PRICE SERVICE PACKAGES */}
          <View style={[styles.sectionHeaderRow, { marginTop: 8, marginBottom: 12 }]}>
            <Text style={[styles.sectionMainTitle, { color: colors.text }]}>
              Service Packages
            </Text>
            <TouchableOpacity onPress={() => router.push('/service-list')}>
              <Text style={[styles.seeAllTxt, { color: colors.text }]}>See All</Text>
            </TouchableOpacity>
          </View>

          {loading && services.length === 0 ? (
            <ActivityIndicator size="large" color={colors.brand} style={{ marginTop: 40 }} />
          ) : filteredServices.length === 0 ? (
            <View
              style={[
                styles.emptyContainer,
                { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
              ]}
            >
              <Text style={{ fontSize: 30, marginBottom: 8 }}>⚡️</Text>
              <Text style={[styles.emptyText, { color: colors.text }]}>
                No services match this filter yet.
              </Text>
              {activeFilter !== 'all' && (
                <TouchableOpacity
                  style={[styles.resetFilterBtn, { backgroundColor: colors.brand }]}
                  onPress={() => setActiveFilter('all')}
                >
                  <Text style={[styles.resetFilterTxt, { color: colors.brandText }]}>
                    Show All Services
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <View style={styles.waterfallGrid}>
              {filteredServices.map((item, idx) => (
                <FiverrServiceCard
                  key={item.id}
                  item={item}
                  index={idx}
                  widthStyle={{ width: cardWidthPercent }}
                  onPress={() =>
                    router.push({ pathname: '/service-detail', params: { id: item.id } })
                  }
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  heroBillboard: {
    width: '100%',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 16,
    borderBottomWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  headerInnerRow: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 25,
    fontWeight: '900',
    letterSpacing: -0.6,
    textAlign: 'center',
  },
  brandTitleDesktop: {
    fontSize: 28,
  },
  heroSlogan: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
    lineHeight: 19,
    textAlign: 'center',
  },
  heroSloganDesktop: {
    fontSize: 15,
    lineHeight: 21,
  },

  innerContent: { paddingHorizontal: 16, paddingTop: 20 },

  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 14,
  },
  sectionMainTitle: {
    ...TYPO.sectionTitle,
  },
  seeAllTxt: {
    fontSize: 14,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  proCountHint: {
    fontSize: 12,
    fontWeight: '500',
  },

  popularRowScroll: { paddingBottom: 6, gap: 12 },
  categorySplitCard: {
    width: 138,
    height: 154,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  softCardShadow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  catTopArtArea: {
    height: 94,
    justifyContent: 'center',
    alignItems: 'center',
  },
  catSquareIcon: { fontSize: 34 },
  catBottomLabelArea: {
    flex: 1,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  catSquareName: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 18,
  },

  filterPillsRow: {
    gap: 8,
    paddingTop: 6,
    paddingBottom: 14,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterPillTxt: {
    fontSize: 13,
    fontWeight: '600',
  },

  waterfallGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },

  emptyContainer: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 36,
    borderRadius: 12,
    borderWidth: 1,
  },
  emptyText: { fontSize: 14, fontWeight: '600' },
  resetFilterBtn: {
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 8,
  },
  resetFilterTxt: {
    fontSize: 13,
    fontWeight: '800',
  },
});