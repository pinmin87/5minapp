// app/saved.tsx (Buyer Saved Providers & Saved Packages Finder Screen)
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { createElement, useCallback, useEffect, useState } from 'react';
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
    useWindowDimensions,
    View,
} from 'react-native';
import SubscribedProviderCard from '../components/SubscribedProviderCard';
import {
    fetchSavedPackagesList,
    fetchSavedProvidersList,
    showFeedback,
    subscribeSavedChanges,
    toggleSavePackage,
    toggleSaveProvider,
} from '../lib/savedAndReviews';
import { useTheme } from '../theme';

const parseImages = (val: any): string[] => {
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

function useViewportWidth(): number {
  const nativeDim = useWindowDimensions();
  const [webWidth, setWebWidth] = useState(0);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const read = () => {
      const w = window.innerWidth || document.documentElement?.clientWidth || 0;
      if (w > 0) setWebWidth(w);
    };
    read();
    window.addEventListener('resize', read);
    return () => window.removeEventListener('resize', read);
  }, []);

  return Platform.OS === 'web' ? webWidth : nativeDim.width;
}

function useIsDesktopWeb(viewportWidth: number): boolean {
  const [desktop, setDesktop] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const detect = () => {
      const ua = (navigator.userAgent || '').toLowerCase();
      const isMobile = /iphone|ipod|android.*mobile|windows phone/i.test(ua);
      const isTablet =
        /ipad|tablet/i.test(ua) ||
        (ua.includes('macintosh') && (navigator.maxTouchPoints || 0) > 1);
      if (isMobile || isTablet) return setDesktop(false);
      const fine = window.matchMedia?.('(pointer: fine)')?.matches ?? false;
      setDesktop(fine || (window.innerWidth >= 1024 && (navigator.maxTouchPoints || 0) === 0));
    };
    detect();
    window.addEventListener('resize', detect);
    return () => window.removeEventListener('resize', detect);
  }, []);

  return Platform.OS === 'web' ? desktop && viewportWidth >= 600 : viewportWidth >= 1024;
}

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
        strokeWidth: 1.9,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        style: { display: 'block', flexShrink: 0 },
      },
      createElement('path' as any, {
        d: 'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z',
      })
    );
  }
  return <Text style={{ fontSize: size + 1, color }}>{saved ? '♥\uFE0E' : '♡'}</Text>;
}

export default function SavedScreen() {
  const { colors, isDark } = useTheme();
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const viewportWidth = useViewportWidth();
  const isDesktop = useIsDesktopWeb(viewportWidth);

  const [activeTab, setActiveTab] = useState<'providers' | 'packages'>(
    tab === 'packages' ? 'packages' : 'providers'
  );
  const [savedProviders, setSavedProviders] = useState<any[]>([]);
  const [savedPackages, setSavedPackages] = useState<any[]>([]);
  const [requiresAuth, setRequiresAuth] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [gridWidth, setGridWidth] = useState(0);

  useEffect(() => {
    if (tab === 'packages' || tab === 'providers') setActiveTab(tab);
  }, [tab]);

  const loadAll = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [provRes, pkgRes] = await Promise.all([
        fetchSavedProvidersList(),
        fetchSavedPackagesList(),
      ]);
      if (provRes.requiresAuth || pkgRes.requiresAuth) {
        setRequiresAuth(true);
        setSavedProviders([]);
        setSavedPackages([]);
      } else {
        setRequiresAuth(false);
        setSavedProviders(provRes.items);
        setSavedPackages(pkgRes.items);
        if (provRes.error || pkgRes.error) {
          console.warn('Saved load warning:', provRes.error || pkgRes.error);
        }
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAll();
    }, [loadAll])
  );

  useEffect(() => {
    return subscribeSavedChanges(() => {
      loadAll(true);
    });
  }, [loadAll]);

  const handleUnsaveProvider = async (providerId: string) => {
    const prev = savedProviders;
    setSavedProviders((list) => list.filter((p) => p.id !== providerId));
    const res = await toggleSaveProvider(providerId, false);
    if (!res.ok) {
      setSavedProviders(prev);
      showFeedback('Could not remove', res.error || 'Please try again.');
    }
  };

  const handleUnsavePackage = async (serviceId: string) => {
    const prev = savedPackages;
    setSavedPackages((list) => list.filter((s) => s.id !== serviceId));
    const res = await toggleSavePackage(serviceId, false);
    if (!res.ok) {
      setSavedPackages(prev);
      showFeedback('Could not remove', res.error || 'Please try again.');
    }
  };

  const pageBg = isDark ? colors.bg : '#FFFFFF';
  const hairline = (colors as any).divider || colors.border;
  const primaryText = isDark ? colors.text : '#222325';
  const secondaryText = isDark ? colors.textSecondary : '#62646A';
  const pagePaddingH = isDesktop && viewportWidth >= 1200 ? 32 : 16;
  const pageMaxWidth = isDesktop ? 1220 : 900;

  const cols = isDesktop ? 4 : viewportWidth >= 680 ? 2 : 1;
  const colGap = cols === 4 ? (viewportWidth >= 1200 ? 24 : 16) : cols === 2 ? 16 : 0;
  const rowGap = cols === 4 ? 28 : cols === 2 ? 20 : 12;
  const effectiveGridW =
    gridWidth > 0
      ? gridWidth
      : Math.max(300, Math.min(viewportWidth - pagePaddingH * 2, pageMaxWidth));
  const estimatedCardWidth =
    cols > 1 ? Math.floor((effectiveGridW - colGap * (cols - 1)) / cols) : undefined;

  const renderFallbackProviderCard = (prov: any) => {
    const name = prov.display_name || prov.full_name || 'Service Provider';
    const sub = prov.title || prov.sub_category || prov.primary_category || 'Local Specialist';
    return (
      <View
        key={prov.id}
        style={[
          styles.fallbackCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.fallbackTouch}
          onPress={() => router.push({ pathname: '/public-profile', params: { id: prov.id } })}
        >
          <View
            style={[
              styles.fallbackAvatarBox,
              { backgroundColor: isDark ? '#202026' : '#F4F5F7' },
            ]}
          >
            {prov.avatar_url ? (
              <Image source={{ uri: prov.avatar_url }} style={styles.fillImg} />
            ) : (
              <Text style={[styles.fallbackLetter, { color: isDark ? '#E4E4E7' : '#27272A' }]}>
                {name.charAt(0).toUpperCase()}
              </Text>
            )}
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[styles.fallbackName, { color: primaryText }]} numberOfLines={1}>
              {name}
            </Text>
            <Text style={[styles.fallbackSub, { color: secondaryText }]} numberOfLines={2}>
              {sub}
            </Text>
            <Text style={[styles.fallbackMeta, { color: colors.textMuted }]} numberOfLines={1}>
              📍 {prov.service_state || 'Malaysia'} · Free Plan
            </Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => handleUnsaveProvider(prov.id)}
          style={styles.fallbackHeartBtn}
          accessibilityLabel="Remove from saved providers"
        >
          <HeartIcon saved size={18} color="#EF4444" />
        </TouchableOpacity>
      </View>
    );
  };

  const renderPackageCard = (pkg: any) => {
    const imgs = parseImages(pkg.image_urls);
    const seller = pkg.profiles;
    const sellerName = seller?.display_name || seller?.full_name || 'Provider';
    const isPro = !!seller?.is_subscribed;
    const isVerified = isPro && !!seller?.license_verified;
    const rawRating = Number(pkg.rating || 0);
    const hasRating = Number.isFinite(rawRating) && rawRating > 0;
    const priceVal = Number(pkg.price_lite || 0);

    if (cols > 1) {
      return (
        <View key={pkg.id} style={styles.pkgVerticalCard}>
          <View style={styles.pkgVerticalMediaWrap}>
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => router.push({ pathname: '/service-detail', params: { id: pkg.id } })}
              style={[
                styles.pkgVerticalMediaTouch,
                {
                  backgroundColor: isDark ? '#202026' : '#F4F5F7',
                  borderColor: isDark ? 'rgba(255,255,255,0.09)' : 'rgba(24,24,27,0.07)',
                },
              ]}
            >
              {imgs.length > 0 ? (
                <Image source={{ uri: imgs[0] }} resizeMode="cover" style={styles.fillImg} />
              ) : (
                <View style={styles.pkgPlaceholderCenter}>
                  <Text style={{ fontSize: 28 }}>📦</Text>
                </View>
              )}
              {isPro && (
                <View style={styles.pkgProBadge}>
                  <Text style={styles.pkgProBadgeTxt}>PRO</Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => handleUnsavePackage(pkg.id)}
              style={styles.pkgOverlayHeart}
              accessibilityLabel="Remove saved package"
            >
              <HeartIcon saved size={19} color="#EF4444" />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.push({ pathname: '/service-detail', params: { id: pkg.id } })}
            style={styles.pkgVerticalInfo}
          >
            <View style={styles.pkgSellerRow}>
              <Text style={[styles.pkgSellerName, { color: primaryText }]} numberOfLines={1}>
                {sellerName}
              </Text>
              {isVerified && <Text style={styles.pkgVerifiedMini}>✓ Verified</Text>}
            </View>
            <Text style={[styles.pkgTitle, { color: isDark ? colors.text : '#404145' }]} numberOfLines={2}>
              {pkg.title || 'Service Package'}
            </Text>
            <View style={styles.pkgBottomRow}>
              <Text style={[styles.pkgRating, { color: hasRating ? primaryText : colors.textMuted }]}>
                {hasRating ? `★ ${rawRating.toFixed(1)}` : '☆ New'}
              </Text>
              <Text style={[styles.pkgPrice, { color: primaryText }]}>
                From MYR {priceVal.toFixed(0)}
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View
        key={pkg.id}
        style={[
          styles.pkgHorizCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.88}
          style={styles.pkgHorizTouch}
          onPress={() => router.push({ pathname: '/service-detail', params: { id: pkg.id } })}
        >
          <View
            style={[
              styles.pkgHorizMedia,
              { backgroundColor: isDark ? '#202026' : '#F4F5F7' },
            ]}
          >
            {imgs.length > 0 ? (
              <Image source={{ uri: imgs[0] }} resizeMode="cover" style={styles.fillImg} />
            ) : (
              <View style={styles.pkgPlaceholderCenter}>
                <Text style={{ fontSize: 22 }}>📦</Text>
              </View>
            )}
          </View>
          <View style={styles.pkgHorizInfo}>
            <Text style={[styles.pkgSellerName, { color: secondaryText }]} numberOfLines={1}>
              {sellerName} {isVerified ? '· ✓ Verified' : isPro ? '· PRO' : ''}
            </Text>
            <Text style={[styles.pkgTitle, { color: primaryText }]} numberOfLines={2}>
              {pkg.title || 'Service Package'}
            </Text>
            <View style={styles.pkgBottomRow}>
              <Text style={[styles.pkgRating, { color: hasRating ? primaryText : colors.textMuted }]}>
                {hasRating ? `★ ${rawRating.toFixed(1)}` : '☆ New'}
              </Text>
              <Text style={[styles.pkgPrice, { color: primaryText }]}>
                MYR {priceVal.toFixed(0)}
              </Text>
            </View>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => handleUnsavePackage(pkg.id)}
          style={styles.pkgHorizHeartBtn}
          accessibilityLabel="Remove saved package"
        >
          <HeartIcon saved size={18} color="#EF4444" />
        </TouchableOpacity>
      </View>
    );
  };

  const renderGridItems = (nodes: React.ReactNode[]) => {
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
            alignItems: 'start',
          },
        },
        nodes
      );
    }
    return <View style={{ gap: rowGap }}>{nodes}</View>;
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: pageBg }]}>
      {/* Top Bar */}
      <View
        style={[
          styles.headerBar,
          {
            backgroundColor: colors.surface,
            borderBottomColor: hairline,
            paddingHorizontal: pagePaddingH,
          },
        ]}
      >
        <View style={[styles.headerInner, { maxWidth: pageMaxWidth }]}>
          <TouchableOpacity
            activeOpacity={0.75}
            style={[
              styles.backBtn,
              { borderColor: colors.borderStrong, backgroundColor: colors.surface },
            ]}
            onPress={() => {
              if (router.canGoBack()) router.back();
              else router.replace('/(tabs)/two');
            }}
          >
            <Text style={[styles.backBtnTxt, { color: primaryText }]}>‹ Back</Text>
          </TouchableOpacity>
          <Text style={[styles.pageTitle, { color: primaryText }]}>Saved</Text>
          <View style={{ width: 64 }} />
        </View>
      </View>

      {/* Tabs */}
      <View
        style={[
          styles.tabsBar,
          {
            backgroundColor: colors.surface,
            borderBottomColor: hairline,
            paddingHorizontal: pagePaddingH,
          },
        ]}
      >
        <View style={[styles.tabsInner, { maxWidth: pageMaxWidth }]}>
          <TouchableOpacity
            activeOpacity={0.85}
            style={[
              styles.tabBtn,
              activeTab === 'providers' && {
                borderBottomColor: isDark ? colors.brand : '#18181B',
                borderBottomWidth: 2.5,
              },
            ]}
            onPress={() => setActiveTab('providers')}
          >
            <Text
              style={[
                styles.tabTxt,
                { color: activeTab === 'providers' ? primaryText : secondaryText },
                activeTab === 'providers' && { fontWeight: '800' },
              ]}
            >
              Providers ({savedProviders.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            style={[
              styles.tabBtn,
              activeTab === 'packages' && {
                borderBottomColor: isDark ? colors.brand : '#18181B',
                borderBottomWidth: 2.5,
              },
            ]}
            onPress={() => setActiveTab('packages')}
          >
            <Text
              style={[
                styles.tabTxt,
                { color: activeTab === 'packages' ? primaryText : secondaryText },
                activeTab === 'packages' && { fontWeight: '800' },
              ]}
            >
              Packages ({savedPackages.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{
          paddingHorizontal: pagePaddingH,
          paddingTop: 20,
          paddingBottom: 60,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadAll(true);
            }}
            tintColor={colors.brand}
          />
        }
      >
        <View
          style={{ width: '100%', maxWidth: pageMaxWidth, alignSelf: 'center' }}
          onLayout={(e) => {
            const w = Math.round(e.nativeEvent.layout.width);
            if (w > 0 && Math.abs(w - gridWidth) > 2) setGridWidth(w);
          }}
        >
          {loading && !refreshing ? (
            <ActivityIndicator size="large" color={colors.brand} style={{ marginVertical: 48 }} />
          ) : requiresAuth ? (
            <View
              style={[
                styles.emptyBox,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={{ fontSize: 36, marginBottom: 10 }}>❤️</Text>
              <Text style={[styles.emptyTitle, { color: primaryText }]}>
                Sign in to view your saved list
              </Text>
              <Text style={[styles.emptySub, { color: secondaryText }]}>
                Save your favorite providers and packages so you can find them anytime.
              </Text>
              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: colors.brand }]}
                onPress={() => router.push('/(tabs)/two')}
              >
                <Text style={[styles.primaryBtnTxt, { color: colors.brandText }]}>
                  Sign In / Account →
                </Text>
              </TouchableOpacity>
            </View>
          ) : activeTab === 'providers' ? (
            savedProviders.length === 0 ? (
              <View
                style={[
                  styles.emptyBox,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Text style={{ fontSize: 36, marginBottom: 10 }}>🤍</Text>
                <Text style={[styles.emptyTitle, { color: primaryText }]}>
                  No saved providers yet
                </Text>
                <Text style={[styles.emptySub, { color: secondaryText }]}>
                  Tap the heart icon on any provider card to bookmark them here.
                </Text>
                <TouchableOpacity
                  style={[styles.primaryBtn, { backgroundColor: colors.brand }]}
                  onPress={() => router.push('/(tabs)/search')}
                >
                  <Text style={[styles.primaryBtnTxt, { color: colors.brandText }]}>
                    Browse Providers →
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              renderGridItems(
                savedProviders.map((prov) =>
                  prov.is_subscribed ? (
                    <View key={prov.id} style={{ minWidth: 0 }}>
                      <SubscribedProviderCard
                        provider={prov}
                        isSaved={true}
                        cardWidth={estimatedCardWidth}
                        noBottomMargin={cols > 1}
                        onToggleSave={(id) => handleUnsaveProvider(id)}
                      />
                    </View>
                  ) : (
                    renderFallbackProviderCard(prov)
                  )
                )
              )
            )
          ) : savedPackages.length === 0 ? (
            <View
              style={[
                styles.emptyBox,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={{ fontSize: 36, marginBottom: 10 }}>📦</Text>
              <Text style={[styles.emptyTitle, { color: primaryText }]}>
                No saved packages yet
              </Text>
              <Text style={[styles.emptySub, { color: secondaryText }]}>
                Save service packages from package details to compare and revisit later.
              </Text>
              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: colors.brand }]}
                onPress={() => router.push('/(tabs)/search')}
              >
                <Text style={[styles.primaryBtnTxt, { color: colors.brandText }]}>
                  Explore Packages →
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            renderGridItems(savedPackages.map(renderPackageCard))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flex: 1 },
  headerBar: { borderBottomWidth: 1, paddingVertical: 12 },
  headerInner: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    minWidth: 64,
    alignItems: 'center',
  },
  backBtnTxt: { fontSize: 13.5, fontWeight: '700' },
  pageTitle: { fontSize: 18, fontWeight: '800', letterSpacing: -0.2 },

  tabsBar: { borderBottomWidth: 1 },
  tabsInner: { width: '100%', alignSelf: 'center', flexDirection: 'row', gap: 24 },
  tabBtn: {
    paddingVertical: 12,
    borderBottomWidth: 2.5,
    borderBottomColor: 'transparent',
  },
  tabTxt: { fontSize: 14, fontWeight: '600' },

  emptyBox: {
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 48,
    paddingHorizontal: 20,
    alignItems: 'center',
    marginTop: 12,
  },
  emptyTitle: { fontSize: 17, fontWeight: '800', textAlign: 'center' },
  emptySub: {
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 6,
    marginBottom: 18,
  },
  primaryBtn: { paddingHorizontal: 18, paddingVertical: 11, borderRadius: 9 },
  primaryBtnTxt: { fontSize: 13.5, fontWeight: '800' },

  fallbackCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  fallbackTouch: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingRight: 32 },
  fallbackAvatarBox: {
    width: 68,
    height: 51,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  fallbackLetter: { fontSize: 22, fontWeight: '700' },
  fallbackName: { fontSize: 14, fontWeight: '700' },
  fallbackSub: { fontSize: 12, marginTop: 2 },
  fallbackMeta: { fontSize: 11, marginTop: 3 },
  fallbackHeartBtn: { position: 'absolute', top: 10, right: 10, padding: 4 },

  pkgVerticalCard: { width: '100%', minWidth: 0 },
  pkgVerticalMediaWrap: { width: '100%', aspectRatio: 4 / 3, position: 'relative' },
  pkgVerticalMediaTouch: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 8,
    borderWidth: 1,
    overflow: 'hidden',
  },
  pkgProBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: '#18181B',
    borderWidth: 1,
    borderColor: '#FDCB02',
    borderRadius: 4,
    paddingHorizontal: 5.5,
    paddingVertical: 1.5,
  },
  pkgProBadgeTxt: { fontSize: 8.5, fontWeight: '900', color: '#FDCB02', letterSpacing: 0.4 },
  pkgOverlayHeart: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 5,
  },
  pkgVerticalInfo: { paddingTop: 9, gap: 4 },
  pkgSellerRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pkgSellerName: { fontSize: 12, fontWeight: '600', flexShrink: 1 },
  pkgVerifiedMini: { fontSize: 10, fontWeight: '700', color: '#15803D' },
  pkgTitle: { fontSize: 13.5, fontWeight: '500', lineHeight: 19 },
  pkgBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  pkgRating: { fontSize: 11.5, fontWeight: '600' },
  pkgPrice: { fontSize: 13, fontWeight: '800' },

  pkgHorizCard: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  pkgHorizTouch: { flexDirection: 'row', alignItems: 'center' },
  pkgHorizMedia: { width: 136, height: 102, overflow: 'hidden' },
  pkgHorizInfo: { flex: 1, paddingHorizontal: 10, paddingVertical: 8, paddingRight: 34, gap: 3 },
  pkgHorizHeartBtn: { position: 'absolute', top: 6, right: 6, padding: 6 },

  pkgPlaceholderCenter: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  fillImg: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
});