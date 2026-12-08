// app/(tabs)/index.tsx (5minute 精简首页版：全幅通栏 CARSOME 风格 Hero Banner + 精选服务)
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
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

const POPULAR_CATEGORIES = [
  { name: 'House Cleaning', icon: '🧹', color: '#FFFBEB' },
  { name: 'Air Conditioning', icon: '❄️', color: '#EFF6FF' },
  { name: 'Plumbing', icon: '🔧', color: '#F0FDF4' },
  { name: 'House Moving', icon: '🚚', color: '#F5F3FF' },
  { name: 'Logo Design', icon: '🎨', color: '#F0FDFA' },
];

export default function HomeScreen() {
  const [services, setServices] = useState<any[]>([]);
  const [activeAds, setActiveAds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchAllMarketData = async () => {
    try {
      const [servicesRes, adsRes] = await Promise.all([
        supabase
          .from('services')
          .select('*, profiles(full_name, display_name, service_state, country, account_status, is_featured_ad, license_verified)')
          .order('created_at', { ascending: false }),
        supabase
          .from('active_ads')
          .select('*')
          .eq('is_active', true)
          .order('created_at', { ascending: false }),
      ]);

      const validAds = (adsRes.data || []).filter(
        (ad: any) => !ad.expires_at || new Date(ad.expires_at).getTime() >= Date.now()
      );
      setActiveAds(validAds);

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

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.heroBillboard}>
        <Text style={styles.brandTitle}>5minute.</Text>
        <Text style={styles.heroSlogan}>Find Trusted Local Skilled Workers Near You</Text>
      </View>

      <InstallPwaBanner />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.mainScrollContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#FDCB02"
            colors={['#FDCB02']}
          />
        }
      >
        {/* Full-bleed edge-to-edge CARSOME-style Hero Banner */}
        <RegionalHeroBannerCarousel ads={activeAds} selectedState="All" />

        <View style={styles.innerContent}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionMainTitle}>Popular Services</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/search')}>
              <Text style={styles.seeAllTxt}>All Categories ›</Text>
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
                style={[styles.categorySquareCard, { backgroundColor: item.color }]}
                onPress={() =>
                  router.push({
                    pathname: '/service-list',
                    params: { categoryName: encodeURIComponent(item.name) },
                  })
                }
              >
                <Text style={styles.catSquareIcon}>{item.icon}</Text>
                <Text style={styles.catSquareName}>{item.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={{ marginTop: 22 }}>
            <LocalFeaturedProvidersCarousel ads={activeAds} selectedState="All" />
          </View>

          <View style={[styles.sectionHeaderRow, { marginTop: 12 }]}>
            <Text style={styles.sectionMainTitle}>Featured & Recent Services</Text>
          </View>

          {loading ? (
            <ActivityIndicator size="large" color="#FDCB02" style={{ marginTop: 40 }} />
          ) : services.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No active services available yet.</Text>
              <Text style={[styles.emptyText, { fontSize: 11, marginTop: 5, color: '#CBD5E1' }]}>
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
                    style={[styles.productFeedCard, item.isSponsoredService && styles.sponsoredCardBorder]}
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
                          { backgroundColor: '#FEF9C3', justifyContent: 'center', alignItems: 'center' },
                        ]}
                      >
                        <Text style={{ color: '#D97706', fontSize: 22 }}>⚡️</Text>
                      </View>
                    )}

                    <View style={styles.productCardContent}>
                      <View style={styles.expertRow}>
                        <View style={styles.miniAvatar}>
                          <Text style={{ fontSize: 10 }}>
                            {item.profiles?.license_verified ? '🏅' : '⭐'}
                          </Text>
                        </View>
                        <Text style={styles.expertName} numberOfLines={1}>
                          {sellerLabel}
                        </Text>
                      </View>

                      <Text style={styles.productTitleText} numberOfLines={2}>
                        {item.title}
                      </Text>

                      <View style={styles.ratingRow}>
                        <Text style={styles.starIcon}>★</Text>
                        <Text style={styles.ratingScore}>{item.rating || '5.0'}</Text>
                        <Text style={styles.ratingCount}>({stableReviewCount})</Text>
                      </View>

                      <View style={styles.gridCardDivider} />

                      <View style={styles.priceRow}>
                        <Text style={styles.fromTxt}>STARTING AT</Text>
                        <Text style={styles.actualPrice}>MYR {item.price_lite}</Text>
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
  container: { flex: 1, backgroundColor: '#F8FAFC' },

  heroBillboard: {
    backgroundColor: '#1E1E1E',
    paddingHorizontal: 24,
    paddingTop: 22,
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#2E2E32',
    zIndex: 10,
  },
  brandTitle: { fontSize: 24, fontWeight: '900', color: '#FDCB02', letterSpacing: -0.5 },
  heroSlogan: { fontSize: 16, fontWeight: '700', color: '#FFFFFF', marginTop: 4, lineHeight: 22 },

  mainScrollContainer: { paddingBottom: 140 },
  innerContent: { paddingHorizontal: 16, paddingTop: 18 },

  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 14,
  },
  sectionMainTitle: { fontSize: 18, fontWeight: '900', color: '#1E293B', letterSpacing: -0.3 },
  seeAllTxt: { fontSize: 13, fontWeight: '800', color: '#D97706' },

  popularRowScroll: { paddingBottom: 5, gap: 12 },
  categorySquareCard: {
    width: 130,
    height: 110,
    borderRadius: 16,
    padding: 14,
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  catSquareIcon: { fontSize: 28 },
  catSquareName: { fontSize: 13, fontWeight: '800', color: '#1E293B', lineHeight: 18 },

  waterfallGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  productFeedCard: {
    backgroundColor: '#FFFFFF',
    width: '48%',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    marginBottom: 6,
    position: 'relative',
  },
  sponsoredCardBorder: { borderColor: '#FDCB02', borderWidth: 2 },
  sponsoredCornerBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: '#1E1E1E',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 5,
    zIndex: 5,
    borderWidth: 1,
    borderColor: '#FDCB02',
  },
  sponsoredCornerTxt: { fontSize: 8, fontWeight: '900', color: '#FDCB02', letterSpacing: 0.5 },
  productCoverImg: { width: '100%', height: 120, resizeMode: 'cover' },
  productCardContent: { padding: 12 },
  expertRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  miniAvatar: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#FFFBEB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 6,
  },
  expertName: { fontSize: 11, fontWeight: '700', color: '#64748B', flex: 1 },
  productTitleText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
    lineHeight: 18,
    height: 36,
    marginBottom: 8,
  },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  starIcon: { color: '#F59E0B', fontSize: 12, marginRight: 3, marginTop: -2 },
  ratingScore: { fontSize: 12, fontWeight: '800', color: '#1E293B', marginRight: 3 },
  ratingCount: { fontSize: 11, fontWeight: '600', color: '#94A3B8' },
  gridCardDivider: { height: 1, backgroundColor: '#F1F5F9', marginBottom: 10 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  fromTxt: { fontSize: 9, fontWeight: '800', color: '#94A3B8', letterSpacing: 0.3 },
  actualPrice: { fontSize: 15, fontWeight: '900', color: '#1E293B' },

  emptyContainer: { width: '100%', alignItems: 'center', paddingVertical: 40 },
  emptyText: { color: '#94A3B8', fontSize: 13, fontWeight: '600' },
});