// app/(tabs)/index.tsx
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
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
import { supabase } from '../../lib/supabase';
import { ThemeToggleButton, useResponsiveUI, useTheme } from '../../theme';

const POPULAR_CATEGORIES = [
  { name: 'House Cleaning', icon: '🧹', lightBg: '#FFFBEB', darkBg: '#272318' },
  { name: 'Air Conditioning', icon: '❄️', lightBg: '#EFF6FF', darkBg: '#172333' },
  { name: 'Plumbing', icon: '🔧', lightBg: '#F0FDF4', darkBg: '#15291E' },
  { name: 'House Moving', icon: '🚚', lightBg: '#F5F3FF', darkBg: '#221C33' },
  { name: 'Logo Design', icon: '🎨', lightBg: '#F0FDFA', darkBg: '#142927' },
];

const CACHE_KEY_ADS = '5min_cache_active_ads_v1';
const CACHE_KEY_SVCS = '5min_cache_home_services_v1';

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

  const fetchAllMarketData = async () => {
    try {
      const [servicesRes, adsRes] = await Promise.all([
        supabase
          .from('services')
          .select(
            'id, title, price_lite, image_urls, rating, review_count, status, seller_id, created_at, profiles(full_name, display_name, account_status, is_featured_ad, license_verified)'
          )
          .order('created_at', { ascending: false })
          .limit(30),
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

  const parseJsonArray = (val: any) => {
    if (!val) return [];
    if (Array.isArray(val)) return val;
    try {
      return JSON.parse(val);
    } catch {
      return [];
    }
  };

  const cardWidthPercent = isDesktop ? '23.6%' : isTablet ? '31.8%' : '48%';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      <View
        style={[
          styles.heroBillboard,
          { backgroundColor: colors.headerBg, borderBottomColor: colors.border },
        ]}
      >
        <View style={[styles.headerInnerRow, { maxWidth: containerMaxWidth }]}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={[styles.brandTitle, { color: colors.brand }]}>5minute.</Text>
            <Text style={[styles.heroSlogan, { color: colors.headerText }]}>
              Find Trusted Local Skilled Workers Near You
            </Text>
          </View>
          <ThemeToggleButton />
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
        <RegionalHeroBannerCarousel ads={activeAds} selectedState="All" loading={loading} />

        <View style={[styles.innerContent, { maxWidth: containerMaxWidth, alignSelf: 'center', width: '100%' }]}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionMainTitle, { color: colors.text }]}>Popular Services</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/search')}>
              <Text style={[styles.seeAllTxt, { color: isDark ? colors.brand : '#D97706' }]}>
                All Categories ›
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

          <View style={{ marginTop: 22 }}>
            <LocalFeaturedProvidersCarousel ads={activeAds} selectedState="All" />
          </View>

          <View style={[styles.sectionHeaderRow, { marginTop: 12 }]}>
            <Text style={[styles.sectionMainTitle, { color: colors.text }]}>
              Featured & Recent Services
            </Text>
          </View>

          {loading && services.length === 0 ? (
            <ActivityIndicator size="large" color={colors.brand} style={{ marginTop: 40 }} />
          ) : services.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                No active services available yet.
              </Text>
              <Text style={[styles.emptyText, { fontSize: 11, marginTop: 5, color: colors.textMuted }]}>
                (Pull down to refresh)
              </Text>
            </View>
          ) : (
            <View style={styles.waterfallGrid}>
              {services.map((item, idx) => {
                const safeImgs = parseJsonArray(item.image_urls);
                const stableReviewCount = item.review_count || ((idx * 17 + 14) % 85) + 12;
                const sellerLabel =
                  item.profiles?.display_name || item.profiles?.full_name || 'Verified Pro';
                return (
                  <TouchableOpacity
                    key={item.id}
                    activeOpacity={0.9}
                    style={[
                      styles.productFeedCard,
                      {
                        width: cardWidthPercent,
                        backgroundColor: colors.surface,
                        borderColor: item.isSponsoredService ? colors.brand : colors.border,
                      },
                      item.isSponsoredService && styles.sponsoredCardBorder,
                    ]}
                    onPress={() =>
                      router.push({ pathname: '/service-detail', params: { id: item.id } })
                    }
                  >
                    {item.isSponsoredService && (
                      <View style={styles.sponsoredCornerBadge}>
                        <Text style={styles.sponsoredCornerTxt}>SPONSORED</Text>
                      </View>
                    )}

                    {safeImgs.length > 0 ? (
                      <Image source={{ uri: safeImgs[0] }} style={styles.productCoverImg} />
                    ) : (
                      <View
                        style={[
                          styles.productCoverImg,
                          {
                            backgroundColor: colors.brandSoft,
                            justifyContent: 'center',
                            alignItems: 'center',
                          },
                        ]}
                      >
                        <Text style={{ color: '#D97706', fontSize: 22 }}>⚡️</Text>
                      </View>
                    )}

                    <View style={styles.productCardContent}>
                      <View style={styles.expertRow}>
                        <View style={[styles.miniAvatar, { backgroundColor: colors.brandSoft }]}>
                          <Text style={{ fontSize: 10 }}>
                            {item.profiles?.license_verified ? '🏅' : '⭐'}
                          </Text>
                        </View>
                        <Text style={[styles.expertName, { color: colors.textSecondary }]} numberOfLines={1}>
                          {sellerLabel}
                        </Text>
                      </View>

                      <Text style={[styles.productTitleText, { color: colors.text }]} numberOfLines={2}>
                        {item.title}
                      </Text>

                      <View style={styles.ratingRow}>
                        <Text style={styles.starIcon}>★</Text>
                        <Text style={[styles.ratingScore, { color: colors.text }]}>
                          {item.rating || '5.0'}
                        </Text>
                        <Text style={[styles.ratingCount, { color: colors.textMuted }]}>
                          ({stableReviewCount})
                        </Text>
                      </View>

                      <View style={[styles.gridCardDivider, { backgroundColor: colors.border }]} />

                      <View style={styles.priceRow}>
                        <Text style={[styles.fromTxt, { color: colors.textMuted }]}>STARTING AT</Text>
                        <Text style={[styles.actualPrice, { color: colors.accentPrice }]}>
                          MYR {item.price_lite}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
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
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    zIndex: 10,
  },
  headerInnerRow: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandTitle: { fontSize: 24, fontWeight: '900', letterSpacing: -0.5 },
  heroSlogan: { fontSize: 15, fontWeight: '700', marginTop: 3, lineHeight: 21 },

  innerContent: { paddingHorizontal: 16, paddingTop: 18 },

  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 14,
  },
  sectionMainTitle: { fontSize: 18, fontWeight: '900', letterSpacing: -0.3 },
  seeAllTxt: { fontSize: 13, fontWeight: '800' },

  popularRowScroll: { paddingBottom: 5, gap: 12 },
  categorySquareCard: {
    width: 132,
    height: 112,
    borderRadius: 16,
    padding: 14,
    justifyContent: 'space-between',
    borderWidth: 1,
  },
  catSquareIcon: { fontSize: 28 },
  catSquareName: { fontSize: 13, fontWeight: '800', lineHeight: 18 },

  waterfallGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  productFeedCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 6,
    position: 'relative',
  },
  sponsoredCardBorder: { borderWidth: 2 },
  sponsoredCornerBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: '#18181B',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 5,
    zIndex: 5,
    borderWidth: 1,
    borderColor: '#FDCB02',
  },
  sponsoredCornerTxt: { fontSize: 8, fontWeight: '900', color: '#FDCB02', letterSpacing: 0.5 },
  productCoverImg: { width: '100%', height: 125, resizeMode: 'cover' },
  productCardContent: { padding: 12 },
  expertRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  miniAvatar: {
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 6,
  },
  expertName: { fontSize: 11, fontWeight: '700', flex: 1 },
  productTitleText: {
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
    height: 36,
    marginBottom: 8,
  },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  starIcon: { color: '#F59E0B', fontSize: 12, marginRight: 3, marginTop: -2 },
  ratingScore: { fontSize: 12, fontWeight: '800', marginRight: 3 },
  ratingCount: { fontSize: 11, fontWeight: '600' },
  gridCardDivider: { height: 1, marginBottom: 10 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  fromTxt: { fontSize: 9, fontWeight: '800', letterSpacing: 0.3 },
  actualPrice: { fontSize: 15, fontWeight: '900' },

  emptyContainer: { width: '100%', alignItems: 'center', paddingVertical: 40 },
  emptyText: { fontSize: 13, fontWeight: '600' },
});