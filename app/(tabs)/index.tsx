// app/(tabs)/index.tsx (Fiverr-Inspired Marketplace Home + Search & Quick Filter Pills + CARSOME Hero Banner)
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
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LocalFeaturedProvidersCarousel, RegionalHeroBannerCarousel } from '../../components/ads/AdPlacements';
import InstallPwaBanner from '../../components/InstallPwaBanner';
import { supabase } from '../../lib/supabase';
import { FiverrServiceCard, useResponsiveUI, useTheme } from '../../theme';

const POPULAR_CATEGORIES = [
  { name: 'House Cleaning', icon: '🧹', lightBg: '#FFFBEB', darkBg: '#272318' },
  { name: 'Air Conditioning', icon: '❄️', lightBg: '#EFF6FF', darkBg: '#172333' },
  { name: 'Plumbing', icon: '🔧', lightBg: '#F0FDF4', darkBg: '#15291E' },
  { name: 'House Moving', icon: '🚚', lightBg: '#F5F3FF', darkBg: '#221C33' },
  { name: 'Logo Design', icon: '🎨', lightBg: '#F0FDFA', darkBg: '#142927' },
  { name: 'House Renovation', icon: '🏗️', lightBg: '#FFF7ED', darkBg: '#2B1D14' },
];

const QUICK_FILTERS = [
  { id: 'all', label: 'All Services' },
  { id: 'pro', label: '👑 Pro Direct' },
  { id: 'verified', label: '🏅 Verified License' },
  { id: 'Johor', label: '📍 Johor' },
  { id: 'Kuala Lumpur', label: '📍 KL & Selangor' },
  { id: 'Singapore', label: '🇸🇬 Singapore' },
];

const CACHE_KEY_ADS = '5min_cache_active_ads_v1';
const CACHE_KEY_SVCS = '5min_cache_home_services_v2';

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

  const [services, setServices] = useState<any[]>(cachedSvcs || []);
  const [activeAds, setActiveAds] = useState<any[]>(cachedAds || []);
  const [loading, setLoading] = useState(!cachedAds && !cachedSvcs);
  const [refreshing, setRefreshing] = useState(false);

  const [searchText, setSearchText] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');

  const fetchAllMarketData = async () => {
    try {
      const [servicesRes, adsRes] = await Promise.all([
        supabase
          .from('services')
          .select(
            'id, title, category, price_lite, image_urls, rating, review_count, status, seller_id, created_at, profiles(full_name, display_name, avatar_url, service_state, country, account_status, is_featured_ad, is_subscribed, license_verified)'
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
      ]);

      const validAds = (adsRes.data || []).filter(
        (ad: any) => !ad.expires_at || new Date(ad.expires_at).getTime() >= Date.now()
      );
      setActiveAds(validAds);
      writeCache(CACHE_KEY_ADS, validAds);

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

  const handleSubmitSearch = () => {
    const q = searchText.trim();
    if (!q) return;
    router.push({
      pathname: '/service-list',
      params: { categoryName: encodeURIComponent(q) },
    });
  };

  const filteredServices = services.filter((item) => {
    if (activeFilter === 'pro' && !item.profiles?.is_subscribed) return false;
    if (activeFilter === 'verified' && !item.profiles?.license_verified) return false;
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
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Fiverr-Inspired Top Header + Integrated Search Bar */}
      <View
        style={[
          styles.heroBillboard,
          { backgroundColor: colors.headerBg, borderBottomColor: colors.border },
        ]}
      >
        <View style={[styles.headerInnerRow, { maxWidth: containerMaxWidth }]}>
          <View style={styles.brandTopLine}>
            <Text style={[styles.brandTitle, { color: colors.brand }]}>5minute.</Text>
            <Text style={[styles.heroSlogan, { color: colors.headerText }]} numberOfLines={1}>
              Find trusted local pros in minutes
            </Text>
          </View>

          <View
            style={[
              styles.searchBarWrap,
              {
                backgroundColor: isDark ? colors.surfaceElevated : '#FFFFFF',
                borderColor: isDark ? colors.borderStrong : 'transparent',
                borderWidth: isDark ? 1 : 0,
              },
            ]}
          >
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder="What service are you looking for today?"
              placeholderTextColor={colors.textMuted}
              value={searchText}
              onChangeText={setSearchText}
              onSubmitEditing={handleSubmitSearch}
              returnKeyType="search"
            />
            {searchText.trim().length > 0 && (
              <TouchableOpacity
                style={[styles.searchGoBtn, { backgroundColor: colors.brand }]}
                onPress={handleSubmitSearch}
              >
                <Text style={[styles.searchGoTxt, { color: colors.brandText }]}>Search</Text>
              </TouchableOpacity>
            )}
          </View>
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
        {/* Full-Width Panoramic Hero Banner */}
        <RegionalHeroBannerCarousel
          ads={activeAds}
          selectedState={selectedRegionForAds}
          loading={loading}
        />

        <View style={[styles.innerContent, { maxWidth: containerMaxWidth, alignSelf: 'center', width: '100%' }]}>
          {/* Fiverr-Style Popular Categories */}
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionMainTitle, { color: colors.text }]}>Popular Services</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/search')}>
              <Text style={[styles.seeAllTxt, { color: isDark ? colors.brand : '#D97706' }]}>
                See All ›
              </Text>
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
                activeOpacity={0.85}
                style={[
                  styles.categorySquareCard,
                  {
                    backgroundColor: isDark ? item.darkBg : item.lightBg,
                    borderColor: colors.border,
                  },
                ]}
                onPress={() =>
                  router.push({
                    pathname: '/service-list',
                    params: { categoryName: encodeURIComponent(item.name) },
                  })
                }
              >
                <Text style={styles.catSquareIcon}>{item.icon}</Text>
                <Text style={[styles.catSquareName, { color: colors.text }]}>{item.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Featured Local Providers Spotlight */}
          <View style={{ marginTop: 22 }}>
            <LocalFeaturedProvidersCarousel ads={activeAds} selectedState={selectedRegionForAds} />
          </View>

          {/* Fiverr-Style Quick Filter Pills + Service Gigs Grid */}
          <View style={[styles.sectionHeaderRow, { marginTop: 10, marginBottom: 10 }]}>
            <Text style={[styles.sectionMainTitle, { color: colors.text }]}>
              Explore Services
            </Text>
            <Text style={[styles.countBadgeTxt, { color: colors.textSecondary }]}>
              {filteredServices.length} available
            </Text>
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
                      backgroundColor: isSelected ? colors.brand : colors.surface,
                      borderColor: isSelected ? colors.brand : colors.borderStrong,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterPillTxt,
                      { color: isSelected ? colors.brandText : colors.text },
                    ]}
                  >
                    {f.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {loading && services.length === 0 ? (
            <ActivityIndicator size="large" color={colors.brand} style={{ marginTop: 40 }} />
          ) : filteredServices.length === 0 ? (
            <View
              style={[
                styles.emptyContainer,
                { backgroundColor: colors.surface, borderColor: colors.border },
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
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    zIndex: 10,
  },
  headerInnerRow: {
    width: '100%',
    alignSelf: 'center',
  },
  brandTopLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 10,
  },
  brandTitle: { fontSize: 23, fontWeight: '900', letterSpacing: -0.5 },
  heroSlogan: { fontSize: 13, fontWeight: '600', flex: 1, textAlign: 'right' },

  searchBarWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    paddingLeft: 12,
    paddingRight: 6,
    height: 44,
  },
  searchIcon: { fontSize: 15, marginRight: 8 },
  searchInput: {
    flex: 1,
    fontSize: 14,
    ...Platform.select({
      web: { outlineStyle: 'none' as any },
      default: {},
    }),
  },
  searchGoBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 7,
  },
  searchGoTxt: {
    fontSize: 12,
    fontWeight: '900',
  },

  innerContent: { paddingHorizontal: 16, paddingTop: 18 },

  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 12,
  },
  sectionMainTitle: { fontSize: 18, fontWeight: '900', letterSpacing: -0.3 },
  seeAllTxt: { fontSize: 13, fontWeight: '800' },
  countBadgeTxt: { fontSize: 12, fontWeight: '700' },

  popularRowScroll: { paddingBottom: 4, gap: 10 },
  categorySquareCard: {
    width: 126,
    height: 106,
    borderRadius: 14,
    padding: 13,
    justifyContent: 'space-between',
    borderWidth: 1,
  },
  catSquareIcon: { fontSize: 26 },
  catSquareName: { fontSize: 13, fontWeight: '800', lineHeight: 17 },

  filterPillsRow: {
    gap: 8,
    paddingBottom: 14,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterPillTxt: {
    fontSize: 12,
    fontWeight: '800',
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
    borderRadius: 14,
    borderWidth: 1,
  },
  emptyText: { fontSize: 14, fontWeight: '700' },
  resetFilterBtn: {
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 8,
  },
  resetFilterTxt: {
    fontSize: 12,
    fontWeight: '900',
  },
});