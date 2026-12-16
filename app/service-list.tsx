// app/service-list.tsx (15大类检索 + Pro订阅服务商名片 & Packages双标签切换 + 5大底部筛选抽屉 + Light/Dark双模式)
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import SubscribedProviderCard from '../components/SubscribedProviderCard';
import { supabase } from '../lib/supabase';
import { FiverrServiceCard, useResponsiveUI, useTheme } from '../theme';

const CATEGORY_OPTIONS = [
  'All Categories',
  'Home Services & Cleaning',
  'Construction & Renovation',
  'Automotive Services',
  'Moving & Logistics',
  'Business & Professional Services',
  'IT & Digital Technology',
  'Design, Marketing & Creative',
  'Events & Entertainment',
  'Education & Coaching',
  'Beauty & Personal Wellness',
  'Healthcare & Caregiving',
  'Pet Services',
  'Gardening & Outdoor Services',
  'Laundry & Garment Care',
  'Rental & Equipment Services',
];

const SELLER_LEVELS = ['Official License Verified', 'Pro Subscriber', 'Top Rated (4.8+)'];
const SELLER_LANGUAGES = ['English', 'Mandarin', 'Malay', 'Tamil'];
const SELLER_LOCATIONS = [
  'Johor',
  'Kuala Lumpur',
  'Selangor',
  'Penang',
  'Melaka',
  'Negeri Sembilan',
  'Perak',
  'Sabah',
  'Sarawak',
  'Singapore',
];

const parseJsonArray = (val: any) => {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  try {
    return JSON.parse(val);
  } catch {
    return [];
  }
};

export default function ServiceListScreen() {
  const { categoryName } = useLocalSearchParams();
  const initialSearch = categoryName ? decodeURIComponent(categoryName as string) : '';

  const { colors, isDark } = useTheme();
  const { isDesktop, isTablet, containerMaxWidth } = useResponsiveUI();

  // Dual-Tab: 'providers' (Pro Subscribers Profile Cards) | 'packages' (Fixed-Price Service Packages)
  const [resultTab, setResultTab] = useState<'providers' | 'packages'>('providers');

  const [providers, setProviders] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [sortBy, setSortBy] = useState<'Relevance' | 'Newest' | 'Lowest Price' | 'Highest Rating'>('Relevance');
  const [isPro, setIsPro] = useState(false);
  const [isInstant, setIsInstant] = useState(false);

  const [appliedCategory, setAppliedCategory] = useState<string>('All Categories');
  const [appliedBudget, setAppliedBudget] = useState<string>('');
  const [appliedDelivery, setAppliedDelivery] = useState<number | null>(null);

  const [appliedLevels, setAppliedLevels] = useState<string[]>([]);
  const [appliedOnlineNow, setAppliedOnlineNow] = useState<boolean>(false);
  const [appliedLanguages, setAppliedLanguages] = useState<string[]>([]);
  const [appliedLocations, setAppliedLocations] = useState<string[]>([]);

  const [activeModal, setActiveModal] = useState<'category' | 'seller' | 'budget' | 'delivery' | 'sort' | null>(null);

  const [tempCategory, setTempCategory] = useState<string>('All Categories');
  const [tempBudget, setTempBudget] = useState<string>('');
  const [tempDelivery, setTempDelivery] = useState<number | null>(null);

  const [tempLevels, setTempLevels] = useState<string[]>([]);
  const [tempOnlineNow, setTempOnlineNow] = useState<boolean>(false);
  const [tempLanguages, setTempLanguages] = useState<string[]>([]);
  const [tempLocations, setTempLocations] = useState<string[]>([]);

  useEffect(() => {
    const incoming = categoryName ? decodeURIComponent(categoryName as string) : '';
    if (CATEGORY_OPTIONS.includes(incoming)) {
      setAppliedCategory(incoming);
      setSearchQuery('');
      fetchDirectoryData('', incoming);
    } else {
      setSearchQuery(incoming);
      fetchDirectoryData(incoming, appliedCategory);
    }
  }, [categoryName]);

  useEffect(() => {
    if (activeModal === 'category') setTempCategory(appliedCategory);
    if (activeModal === 'budget') setTempBudget(appliedBudget);
    if (activeModal === 'delivery') setTempDelivery(appliedDelivery);
    if (activeModal === 'seller') {
      setTempLevels([...appliedLevels]);
      setTempOnlineNow(appliedOnlineNow);
      setTempLanguages([...appliedLanguages]);
      setTempLocations([...appliedLocations]);
    }
  }, [activeModal]);

  const fetchDirectoryData = async (overrideQuery?: string, overrideCat?: string) => {
    setLoading(true);
    const activeSearch = overrideQuery !== undefined ? overrideQuery : searchQuery;
    const activeCat = overrideCat !== undefined ? overrideCat : appliedCategory;

    try {
      // 1. Query Pro Subscriber Providers (is_subscribed = true)
      let providerQuery = supabase
        .from('profiles')
        .select('*')
        .eq('is_subscribed', true);

      if (activeCat && activeCat !== 'All Categories') {
        const safeCat = activeCat.replace(/'/g, "''");
        providerQuery = providerQuery.or(
          `primary_category.ilike.%${safeCat}%,sub_category.ilike.%${safeCat}%`
        );
      }

      if (activeSearch && activeSearch !== 'All Services') {
        const safeQ = activeSearch.replace(/'/g, "''");
        providerQuery = providerQuery.or(
          `primary_category.ilike.%${safeQ}%,sub_category.ilike.%${safeQ}%,title.ilike.%${safeQ}%,about.ilike.%${safeQ}%,services_offered.ilike.%${safeQ}%,skills_and_expertise.ilike.%${safeQ}%,display_name.ilike.%${safeQ}%`
        );
      }

      if (appliedLevels.includes('Official License Verified')) {
        providerQuery = providerQuery.eq('license_verified', true);
      }

      if (sortBy === 'Newest') {
        providerQuery = providerQuery.order('created_at', { ascending: false });
      } else {
        providerQuery = providerQuery
          .order('license_verified', { ascending: false })
          .order('created_at', { ascending: false });
      }

      // 2. Query Fixed-Price Service Packages
      let serviceQuery = supabase
        .from('services')
        .select(
          '*, profiles(full_name, display_name, avatar_url, speak_language, country, service_state, service_areas, visibility, account_status, license_verified, is_subscribed, is_featured_ad)'
        );

      if (activeSearch && activeSearch !== 'All Services') {
        const safeQuery = activeSearch.replace(/'/g, "''");
        serviceQuery = serviceQuery.or(
          `title.ilike.%${safeQuery}%,category_name.ilike.%${safeQuery}%,description.ilike.%${safeQuery}%`
        );
      }

      if (activeCat && activeCat !== 'All Categories') {
        const safeCat = activeCat.replace(/'/g, "''");
        serviceQuery = serviceQuery.ilike('category_name', `%${safeCat}%`);
      }

      if (appliedBudget && !isNaN(Number(appliedBudget))) {
        serviceQuery = serviceQuery.lte('price_lite', Number(appliedBudget));
      }

      if (appliedDelivery) {
        serviceQuery = serviceQuery.lte('delivery_days', appliedDelivery);
      }

      switch (sortBy) {
        case 'Newest':
          serviceQuery = serviceQuery.order('created_at', { ascending: false });
          break;
        case 'Lowest Price':
          serviceQuery = serviceQuery.order('price_lite', { ascending: true });
          break;
        case 'Highest Rating':
          serviceQuery = serviceQuery.order('rating', { ascending: false });
          break;
        default:
          serviceQuery = serviceQuery
            .order('rating', { ascending: false })
            .order('created_at', { ascending: false });
          break;
      }

      const [provRes, svcRes, adsRes] = await Promise.all([
        providerQuery,
        serviceQuery,
        supabase.from('active_ads').select('*').eq('is_active', true),
      ]);

      const validAds = (adsRes.data || []).filter(
        (ad: any) => !ad.expires_at || new Date(ad.expires_at).getTime() >= Date.now()
      );
      const sponsoredSellerIds = new Set(
        validAds
          .filter((a: any) => a.ad_slot === 'category_top' || a.ad_slot === 'featured_strip')
          .map((a: any) => a.seller_id)
      );

      // Filter & Sort Pro Subscriber Providers
      let filteredPros = (provRes.data || []).filter(
        (p: any) => !!p.is_subscribed && p.account_status !== 'deactivated'
      );

      if (isInstant || appliedOnlineNow) {
        filteredPros = filteredPros.filter((p: any) => {
          const isOnline = (p.visibility || 'Online') === 'Online';
          const has247 = String(p.service_hours || '').toLowerCase().includes('24/7');
          return appliedOnlineNow ? isOnline : isOnline || has247;
        });
      }

      if (appliedLanguages.length > 0) {
        filteredPros = filteredPros.filter((p: any) => {
          const spoken = (p.speak_language || '').toLowerCase();
          return appliedLanguages.some((lang) => spoken.includes(lang.toLowerCase()));
        });
      }

      if (appliedLocations.length > 0) {
        filteredPros = filteredPros.filter((p: any) => {
          const country = (p.country || '').toLowerCase();
          const state = (p.service_state || '').toLowerCase();
          const areas = parseJsonArray(p.service_areas).join(' ').toLowerCase();
          return appliedLocations.some((loc) => {
            const target = loc.toLowerCase();
            if (target === 'singapore') return country.includes('singapore') || state.includes('region');
            return (
              state === target ||
              state === 'all malaysia' ||
              country.includes(target) ||
              areas.includes(target)
            );
          });
        });
      }

      filteredPros = filteredPros.sort((a: any, b: any) => {
        const aSpon = sponsoredSellerIds.has(a.id) || !!a.is_featured_ad ? 1 : 0;
        const bSpon = sponsoredSellerIds.has(b.id) || !!b.is_featured_ad ? 1 : 0;
        if (bSpon !== aSpon) return bSpon - aSpon;
        const aVer = a.license_verified ? 1 : 0;
        const bVer = b.license_verified ? 1 : 0;
        return bVer - aVer;
      });

      setProviders(filteredPros);

      // Filter & Sort Fixed-Price Packages
      if (svcRes.error) throw svcRes.error;

      let finalServices = (svcRes.data || []).filter((item: any) => {
        const st = (item.status || 'active').toLowerCase();
        const isSuspended = item.profiles?.account_status === 'deactivated';
        return st === 'active' && !isSuspended;
      });

      if (isPro) {
        finalServices = finalServices.filter((item: any) => (item.rating || 5) >= 4.8);
      }

      if (isInstant) {
        finalServices = finalServices.filter(
          (item: any) =>
            (item.profiles?.visibility || 'Online') === 'Online' ||
            (Number(item.delivery_days) || 3) <= 2
        );
      }

      if (appliedLevels.length > 0) {
        finalServices = finalServices.filter((item: any) => {
          return appliedLevels.every((lvl) => {
            if (lvl === 'Official License Verified') {
              return !!item.profiles?.is_subscribed && !!item.profiles?.license_verified;
            }
            if (lvl === 'Pro Subscriber') return !!item.profiles?.is_subscribed;
            if (lvl === 'Top Rated (4.8+)') return (item.rating || 5) >= 4.8;
            return true;
          });
        });
      }

      if (appliedOnlineNow) {
        finalServices = finalServices.filter(
          (item: any) => (item.profiles?.visibility || 'Online') === 'Online'
        );
      }

      if (appliedLanguages.length > 0) {
        finalServices = finalServices.filter((item: any) => {
          const spoken = (item.profiles?.speak_language || '').toLowerCase();
          return appliedLanguages.some((lang) => spoken.includes(lang.toLowerCase()));
        });
      }

      if (appliedLocations.length > 0) {
        finalServices = finalServices.filter((item: any) => {
          const country = (item.profiles?.country || '').toLowerCase();
          const state = (item.profiles?.service_state || '').toLowerCase();
          const areas = parseJsonArray(item.profiles?.service_areas).join(' ').toLowerCase();
          return appliedLocations.some((loc) => {
            const target = loc.toLowerCase();
            if (target === 'singapore') return country.includes('singapore') || state.includes('region');
            return (
              state === target ||
              state === 'all malaysia' ||
              country.includes(target) ||
              areas.includes(target)
            );
          });
        });
      }

      const enrichedServices = finalServices
        .map((item: any) => {
          const sponsored =
            sponsoredSellerIds.has(item.seller_id) || !!item.profiles?.is_featured_ad;
          return {
            ...item,
            profiles: item.profiles
              ? {
                  ...item.profiles,
                  license_verified:
                    !!item.profiles.is_subscribed && !!item.profiles.license_verified,
                }
              : item.profiles,
            isSponsored: sponsored,
            isSponsoredService: sponsored,
          };
        })
        .sort((a: any, b: any) => (b.isSponsored ? 1 : 0) - (a.isSponsored ? 1 : 0));

      setServices(enrichedServices);
    } catch (error) {
      console.error('Service list error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDirectoryData();
  }, [
    appliedCategory,
    appliedBudget,
    appliedDelivery,
    appliedLevels,
    appliedOnlineNow,
    appliedLanguages,
    appliedLocations,
    sortBy,
    isPro,
    isInstant,
  ]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchDirectoryData();
  }, [
    appliedCategory,
    appliedBudget,
    appliedDelivery,
    appliedLevels,
    appliedOnlineNow,
    appliedLanguages,
    appliedLocations,
    sortBy,
    isPro,
    isInstant,
    searchQuery,
  ]);

  const handleSearchSubmit = () => {
    fetchDirectoryData();
  };

  const handleResetAll = () => {
    setSearchQuery('');
    setAppliedCategory('All Categories');
    setAppliedBudget('');
    setAppliedDelivery(null);
    setAppliedLevels([]);
    setAppliedOnlineNow(false);
    setAppliedLanguages([]);
    setAppliedLocations([]);
    setIsPro(false);
    setIsInstant(false);
    fetchDirectoryData('', 'All Categories');
  };

  const applyFilters = () => {
    if (activeModal === 'category') setAppliedCategory(tempCategory);
    if (activeModal === 'budget') {
      setAppliedBudget(tempBudget);
      if (tempBudget.trim()) setResultTab('packages');
    }
    if (activeModal === 'delivery') {
      setAppliedDelivery(tempDelivery);
      if (tempDelivery !== null) setResultTab('packages');
    }
    if (activeModal === 'seller') {
      setAppliedLevels(tempLevels);
      setAppliedOnlineNow(tempOnlineNow);
      setAppliedLanguages(tempLanguages);
      setAppliedLocations(tempLocations);
    }
    setActiveModal(null);
  };

  const clearFilters = () => {
    if (activeModal === 'category') setTempCategory('All Categories');
    if (activeModal === 'budget') setTempBudget('');
    if (activeModal === 'delivery') setTempDelivery(null);
    if (activeModal === 'seller') {
      setTempLevels([]);
      setTempOnlineNow(false);
      setTempLanguages([]);
      setTempLocations([]);
    }
  };

  const FilterButton = ({
    title,
    isActive,
    onPress,
  }: {
    title: string;
    isActive: boolean;
    onPress: () => void;
  }) => (
    <TouchableOpacity
      activeOpacity={0.8}
      style={[
        styles.filterBtn,
        {
          backgroundColor: isActive ? colors.brandSoft : colors.surface,
          borderColor: isActive ? colors.brand : colors.borderStrong,
        },
      ]}
      onPress={onPress}
    >
      <Text
        style={[
          styles.filterBtnTxt,
          { color: isActive ? (isDark ? colors.brand : '#18181B') : colors.text },
          isActive && { fontWeight: '900' },
        ]}
      >
        {title}
      </Text>
      <Text style={[styles.filterBtnChevron, { color: colors.textSecondary }]}> ⌄</Text>
    </TouchableOpacity>
  );

  const isSellerDetailsActive =
    appliedLevels.length > 0 ||
    appliedOnlineNow ||
    appliedLanguages.length > 0 ||
    appliedLocations.length > 0;

  const hasAnyActiveFilter =
    searchQuery.trim() !== '' ||
    appliedCategory !== 'All Categories' ||
    !!appliedBudget ||
    appliedDelivery !== null ||
    isSellerDetailsActive ||
    isPro ||
    isInstant;

  const cardWidthPercent = isDesktop ? '23.6%' : isTablet ? '31.8%' : '48%';
  const headingLabel =
    searchQuery.trim() ||
    (appliedCategory !== 'All Categories' ? appliedCategory : 'All Local Services');

  const activeCount = resultTab === 'providers' ? providers.length : services.length;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Top Search Header */}
      <View
        style={[
          styles.header,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <View style={[styles.headerInner, { maxWidth: containerMaxWidth }]}>
          <TouchableOpacity
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
            style={styles.backBtn}
          >
            <Text style={[styles.backText, { color: colors.text }]}>←</Text>
          </TouchableOpacity>

          <View
            style={[
              styles.searchBox,
              {
                backgroundColor: isDark ? colors.surfaceElevated : colors.surfaceMuted,
                borderColor: colors.borderStrong,
              },
            ]}
          >
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={handleSearchSubmit}
              placeholder="Search providers or services (e.g. aircond, cleaning)..."
              placeholderTextColor={colors.textMuted}
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => {
                  setSearchQuery('');
                  fetchDirectoryData('', appliedCategory);
                }}
                style={{ marginRight: 8 }}
              >
                <Text style={{ fontSize: 14, color: colors.textMuted, fontWeight: '800' }}>✕</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={handleSearchSubmit}>
              <Text style={{ fontSize: 16 }}>🔍</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Filter Bar */}
      <View
        style={[
          styles.filterSection,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.filterScroll, { maxWidth: containerMaxWidth }]}
        >
          <FilterButton
            title={appliedCategory === 'All Categories' ? 'Category' : appliedCategory}
            isActive={appliedCategory !== 'All Categories'}
            onPress={() => setActiveModal('category')}
          />
          <FilterButton
            title="Region & Provider"
            isActive={isSellerDetailsActive}
            onPress={() => setActiveModal('seller')}
          />
          <FilterButton
            title={appliedBudget ? `Up to MYR ${appliedBudget}` : 'Budget'}
            isActive={!!appliedBudget}
            onPress={() => setActiveModal('budget')}
          />
          <FilterButton
            title={appliedDelivery ? `≤ ${appliedDelivery}d` : 'Schedule / Delivery'}
            isActive={appliedDelivery !== null}
            onPress={() => setActiveModal('delivery')}
          />

          <View style={[styles.verticalDivider, { backgroundColor: colors.border }]} />

          <View style={styles.toggleItem}>
            <Switch
              value={isPro}
              onValueChange={setIsPro}
              trackColor={{ false: colors.surfaceMuted, true: colors.brand }}
              thumbColor="#18181B"
              style={styles.switchScale}
            />
            <Text style={[styles.toggleTxt, { color: colors.textSecondary }]}>Top rated</Text>
          </View>

          <View style={styles.toggleItem}>
            <Switch
              value={isInstant}
              onValueChange={setIsInstant}
              trackColor={{ false: colors.surfaceMuted, true: colors.brand }}
              thumbColor="#18181B"
              style={styles.switchScale}
            />
            <Text style={[styles.toggleTxt, { color: colors.textSecondary }]}>Fast response</Text>
          </View>
        </ScrollView>
      </View>

      {/* Segmented Switcher: Pro Providers vs Service Packages */}
      <View
        style={[
          styles.segmentedTabsBar,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <View style={[styles.segmentedInner, { maxWidth: containerMaxWidth }]}>
          <TouchableOpacity
            activeOpacity={0.85}
            style={[
              styles.segTabBtn,
              resultTab === 'providers' && {
                borderBottomColor: isDark ? colors.brand : '#18181B',
                borderBottomWidth: 2.5,
              },
            ]}
            onPress={() => setResultTab('providers')}
          >
            <Text
              style={[
                styles.segTabTxt,
                { color: resultTab === 'providers' ? colors.text : colors.textSecondary },
                resultTab === 'providers' && { fontWeight: '800' },
              ]}
            >
              Pro Providers ({providers.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            style={[
              styles.segTabBtn,
              resultTab === 'packages' && {
                borderBottomColor: isDark ? colors.brand : '#18181B',
                borderBottomWidth: 2.5,
              },
            ]}
            onPress={() => setResultTab('packages')}
          >
            <Text
              style={[
                styles.segTabTxt,
                { color: resultTab === 'packages' ? colors.text : colors.textSecondary },
                resultTab === 'packages' && { fontWeight: '800' },
              ]}
            >
              Packages ({services.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Breadcrumb, Result Count & Sort Row */}
      <View style={[styles.subHeaderWrap, { backgroundColor: colors.bg }]}>
        <View style={{ width: '100%', maxWidth: containerMaxWidth, alignSelf: 'center' }}>
          <Text style={[styles.breadcrumbTxt, { color: colors.textSecondary }]}>
            Home › {headingLabel}
          </Text>
          <View style={styles.metaRowTop}>
            <Text style={[styles.resultCountText, { color: colors.textSecondary }]}>
              {activeCount}{' '}
              {resultTab === 'providers'
                ? activeCount === 1
                  ? 'Pro provider'
                  : 'Pro providers'
                : activeCount === 1
                ? 'package'
                : 'packages'}{' '}
              found
            </Text>
            <TouchableOpacity style={styles.sortWrap} onPress={() => setActiveModal('sort')}>
              <Text style={[styles.sortLabel, { color: colors.textSecondary }]}>
                Sort by: <Text style={[styles.sortValue, { color: colors.text }]}>{sortBy} ⌄</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Main Content Area: Pro Provider Cards OR Fixed-Price Packages */}
      {loading && !refreshing ? (
        <ActivityIndicator style={styles.loader} size="large" color={colors.brand} />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.brand}
              colors={[colors.brand]}
            />
          }
        >
          <View style={{ width: '100%', maxWidth: containerMaxWidth, alignSelf: 'center' }}>
            {resultTab === 'providers' ? (
              providers.length === 0 ? (
                <View
                  style={[
                    styles.emptyState,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <Text style={{ fontSize: 38, marginBottom: 10 }}>👷</Text>
                  <Text style={[styles.emptyText, { color: colors.text }]}>
                    No Pro providers match this filter yet.
                  </Text>
                  <Text
                    style={{
                      color: colors.textSecondary,
                      fontSize: 13,
                      marginTop: 6,
                      textAlign: 'center',
                      marginBottom: 18,
                    }}
                  >
                    {services.length > 0
                      ? `There are ${services.length} fixed-price package(s) available in this category.`
                      : 'Try clearing your filters or posting a job request.'}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                    {services.length > 0 && (
                      <TouchableOpacity
                        style={[styles.resetEmptyBtn, { backgroundColor: colors.brand }]}
                        onPress={() => setResultTab('packages')}
                      >
                        <Text style={[styles.resetEmptyBtnTxt, { color: colors.brandText }]}>
                          View {services.length} Packages →
                        </Text>
                      </TouchableOpacity>
                    )}
                    {hasAnyActiveFilter && (
                      <TouchableOpacity
                        style={[
                          styles.postBriefEmptyBtn,
                          { backgroundColor: colors.surfaceMuted, borderColor: colors.borderStrong },
                        ]}
                        onPress={handleResetAll}
                      >
                        <Text style={[styles.postBriefEmptyTxt, { color: colors.text }]}>
                          Reset Filters
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ) : (
                <View style={isDesktop ? styles.providersDesktopGrid : undefined}>
                  {providers.map((prov) => (
                    <View key={prov.id} style={isDesktop ? { width: '49.2%' } : undefined}>
                      <SubscribedProviderCard provider={prov} />
                    </View>
                  ))}
                </View>
              )
            ) : services.length === 0 ? (
              <View
                style={[
                  styles.emptyState,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Text style={{ fontSize: 40, marginBottom: 10 }}>🔍</Text>
                <Text style={[styles.emptyText, { color: colors.text }]}>No packages found.</Text>
                <Text
                  style={{
                    color: colors.textSecondary,
                    fontSize: 13,
                    marginTop: 6,
                    textAlign: 'center',
                    marginBottom: 18,
                  }}
                >
                  Try clearing your filters or searching another keyword.
                </Text>
                <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                  {hasAnyActiveFilter && (
                    <TouchableOpacity
                      style={[styles.resetEmptyBtn, { backgroundColor: colors.brand }]}
                      onPress={handleResetAll}
                    >
                      <Text style={[styles.resetEmptyBtnTxt, { color: colors.brandText }]}>
                        Reset Filters
                      </Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={[
                      styles.postBriefEmptyBtn,
                      { backgroundColor: colors.surfaceMuted, borderColor: colors.borderStrong },
                    ]}
                    onPress={() => router.push('/post-brief')}
                  >
                    <Text style={[styles.postBriefEmptyTxt, { color: colors.text }]}>
                      + Post a Job Request
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.waterfallGrid}>
                {services.map((item, idx) => (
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
      )}

      {/* Category Modal */}
      <Modal visible={activeModal === 'category'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.sheetHeader, { borderColor: colors.border }]}>
              <Text style={[styles.sheetTitle, { color: colors.text }]}>Category</Text>
              <TouchableOpacity onPress={() => setActiveModal(null)}>
                <Text style={[styles.sheetClose, { color: colors.textSecondary }]}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.sheetBody}>
              {CATEGORY_OPTIONS.map((catName) => {
                const selected = tempCategory === catName;
                return (
                  <TouchableOpacity
                    key={catName}
                    style={[styles.sheetRow, { borderBottomColor: colors.border }]}
                    onPress={() => setTempCategory(catName)}
                  >
                    <View style={styles.sheetRowLeft}>
                      <Text
                        style={[
                          styles.checkIcon,
                          { color: selected ? (isDark ? colors.brand : '#18181B') : 'transparent' },
                        ]}
                      >
                        ✓{' '}
                      </Text>
                      <Text
                        style={[
                          styles.sheetRowText,
                          { color: colors.text },
                          selected && {
                            color: isDark ? colors.brand : '#18181B',
                            fontWeight: '900',
                          },
                        ]}
                      >
                        {catName}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
              <View style={{ height: 24 }} />
            </ScrollView>
            <View
              style={[
                styles.stickyFooter,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <TouchableOpacity onPress={clearFilters}>
                <Text style={[styles.clearTxt, { color: colors.textSecondary }]}>Clear all</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.applyBtn, { backgroundColor: colors.brand }]}
                onPress={applyFilters}
              >
                <Text style={[styles.applyBtnTxt, { color: colors.brandText }]}>Apply</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Region & Provider Details Modal */}
      <Modal visible={activeModal === 'seller'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.sheetHeader, { borderColor: colors.border }]}>
              <Text style={[styles.sheetTitle, { color: colors.text }]}>
                Region & Provider Details
              </Text>
              <TouchableOpacity onPress={() => setActiveModal(null)}>
                <Text style={[styles.sheetClose, { color: colors.textSecondary }]}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.sheetBody}>
              <Text style={[styles.sheetSectionTitle, { color: colors.text }]}>
                Service State / Region
              </Text>
              <View style={styles.gridWrap}>
                {SELLER_LOCATIONS.map((loc) => {
                  const isChecked = tempLocations.includes(loc);
                  return (
                    <TouchableOpacity
                      key={loc}
                      style={styles.gridCheckboxItem}
                      onPress={() => {
                        if (isChecked) setTempLocations(tempLocations.filter((l) => l !== loc));
                        else setTempLocations([...tempLocations, loc]);
                      }}
                    >
                      <View
                        style={[
                          styles.squareBox,
                          { borderColor: colors.borderStrong },
                          isChecked && {
                            backgroundColor: colors.brand,
                            borderColor: colors.brand,
                          },
                        ]}
                      >
                        {isChecked && <Text style={styles.squareCheckTxt}>✓</Text>}
                      </View>
                      <Text style={[styles.sheetRowText, { color: colors.text }]}>{loc}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={[styles.dividerLight, { backgroundColor: colors.border }]} />

              <Text style={[styles.sheetSectionTitle, { color: colors.text }]}>
                Credentials & Tier
              </Text>
              <View style={styles.gridWrap}>
                {SELLER_LEVELS.map((level) => {
                  const isChecked = tempLevels.includes(level);
                  return (
                    <TouchableOpacity
                      key={level}
                      style={styles.gridCheckboxItem}
                      onPress={() => {
                        if (isChecked) setTempLevels(tempLevels.filter((l) => l !== level));
                        else setTempLevels([...tempLevels, level]);
                      }}
                    >
                      <View
                        style={[
                          styles.squareBox,
                          { borderColor: colors.borderStrong },
                          isChecked && {
                            backgroundColor: colors.brand,
                            borderColor: colors.brand,
                          },
                        ]}
                      >
                        {isChecked && <Text style={styles.squareCheckTxt}>✓</Text>}
                      </View>
                      <Text style={[styles.sheetRowText, { color: colors.text }]}>{level}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={[styles.dividerLight, { backgroundColor: colors.border }]} />

              <Text style={[styles.sheetSectionTitle, { color: colors.text }]}>Availability</Text>
              <View style={styles.gridWrap}>
                <TouchableOpacity
                  style={styles.gridCheckboxItem}
                  onPress={() => setTempOnlineNow(!tempOnlineNow)}
                >
                  <View
                    style={[
                      styles.squareBox,
                      { borderColor: colors.borderStrong },
                      tempOnlineNow && {
                        backgroundColor: colors.brand,
                        borderColor: colors.brand,
                      },
                    ]}
                  >
                    {tempOnlineNow && <Text style={styles.squareCheckTxt}>✓</Text>}
                  </View>
                  <Text style={[styles.sheetRowText, { color: colors.text }]}>Online Now</Text>
                </TouchableOpacity>
              </View>

              <View style={[styles.dividerLight, { backgroundColor: colors.border }]} />

              <Text style={[styles.sheetSectionTitle, { color: colors.text }]}>
                Spoken languages
              </Text>
              <View style={styles.gridWrap}>
                {SELLER_LANGUAGES.map((lang) => {
                  const isChecked = tempLanguages.includes(lang);
                  return (
                    <TouchableOpacity
                      key={lang}
                      style={styles.gridCheckboxItem}
                      onPress={() => {
                        if (isChecked) setTempLanguages(tempLanguages.filter((l) => l !== lang));
                        else setTempLanguages([...tempLanguages, lang]);
                      }}
                    >
                      <View
                        style={[
                          styles.squareBox,
                          { borderColor: colors.borderStrong },
                          isChecked && {
                            backgroundColor: colors.brand,
                            borderColor: colors.brand,
                          },
                        ]}
                      >
                        {isChecked && <Text style={styles.squareCheckTxt}>✓</Text>}
                      </View>
                      <Text style={[styles.sheetRowText, { color: colors.text }]}>{lang}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={{ height: 30 }} />
            </ScrollView>
            <View
              style={[
                styles.stickyFooter,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <TouchableOpacity onPress={clearFilters}>
                <Text style={[styles.clearTxt, { color: colors.textSecondary }]}>Clear all</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.applyBtn, { backgroundColor: colors.brand }]}
                onPress={applyFilters}
              >
                <Text style={[styles.applyBtnTxt, { color: colors.brandText }]}>Apply</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Budget Modal */}
      <Modal visible={activeModal === 'budget'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalSheet,
              { maxHeight: 300, backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.sheetHeader, { borderColor: colors.border }]}>
              <Text style={[styles.sheetTitle, { color: colors.text }]}>Budget</Text>
              <TouchableOpacity onPress={() => setActiveModal(null)}>
                <Text style={[styles.sheetClose, { color: colors.textSecondary }]}>✕</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.sheetBody}>
              <Text style={[styles.upToLabel, { color: colors.textSecondary }]}>
                Maximum starting price
              </Text>
              <View
                style={[
                  styles.budgetInputWrap,
                  { backgroundColor: colors.bg, borderColor: colors.borderStrong },
                ]}
              >
                <Text style={[styles.budgetPrefix, { color: colors.textMuted }]}>MYR</Text>
                <TextInput
                  style={[styles.budgetInput, { color: colors.text }]}
                  keyboardType="numeric"
                  placeholder="e.g. 150"
                  placeholderTextColor={colors.textMuted}
                  value={tempBudget}
                  onChangeText={setTempBudget}
                />
              </View>
            </View>
            <View
              style={[
                styles.stickyFooter,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <TouchableOpacity onPress={clearFilters}>
                <Text style={[styles.clearTxt, { color: colors.textSecondary }]}>Clear all</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.applyBtn, { backgroundColor: colors.brand }]}
                onPress={applyFilters}
              >
                <Text style={[styles.applyBtnTxt, { color: colors.brandText }]}>Apply</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Delivery Modal */}
      <Modal visible={activeModal === 'delivery'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.sheetHeader, { borderColor: colors.border }]}>
              <Text style={[styles.sheetTitle, { color: colors.text }]}>
                Completion / Delivery time
              </Text>
              <TouchableOpacity onPress={() => setActiveModal(null)}>
                <Text style={[styles.sheetClose, { color: colors.textSecondary }]}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.sheetBody}>
              {[
                { label: 'Same day / 24H', val: 1 },
                { label: 'Up to 3 days', val: 3 },
                { label: 'Up to 7 days', val: 7 },
                { label: 'Anytime', val: null },
              ].map((opt) => (
                <TouchableOpacity
                  key={opt.label}
                  style={[styles.radioRow, { borderColor: colors.border }]}
                  onPress={() => setTempDelivery(opt.val)}
                >
                  <View
                    style={[
                      styles.radioCircle,
                      { borderColor: colors.borderStrong },
                      tempDelivery === opt.val && { borderColor: colors.brand },
                    ]}
                  >
                    {tempDelivery === opt.val && (
                      <View style={[styles.radioInner, { backgroundColor: colors.brand }]} />
                    )}
                  </View>
                  <Text style={[styles.sheetRowText, { color: colors.text }]}>{opt.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <View
              style={[
                styles.stickyFooter,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <TouchableOpacity onPress={clearFilters}>
                <Text style={[styles.clearTxt, { color: colors.textSecondary }]}>Clear all</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.applyBtn, { backgroundColor: colors.brand }]}
                onPress={applyFilters}
              >
                <Text style={[styles.applyBtnTxt, { color: colors.brandText }]}>Apply</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Sort Modal */}
      <Modal visible={activeModal === 'sort'} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalSheet,
              { maxHeight: 360, backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.sheetHeader, { borderColor: colors.border }]}>
              <Text style={[styles.sheetTitle, { color: colors.text }]}>Sort by</Text>
              <TouchableOpacity onPress={() => setActiveModal(null)}>
                <Text style={[styles.sheetClose, { color: colors.textSecondary }]}>✕</Text>
              </TouchableOpacity>
            </View>
            {(['Relevance', 'Newest', 'Lowest Price', 'Highest Rating'] as const).map((opt) => (
              <TouchableOpacity
                key={opt}
                style={[styles.radioRow, { borderColor: colors.border }]}
                onPress={() => {
                  setSortBy(opt);
                  setActiveModal(null);
                }}
              >
                <View
                  style={[
                    styles.radioCircle,
                    { borderColor: colors.borderStrong },
                    sortBy === opt && { borderColor: colors.brand },
                  ]}
                >
                  {sortBy === opt && (
                    <View style={[styles.radioInner, { backgroundColor: colors.brand }]} />
                  )}
                </View>
                <Text style={[styles.sheetRowText, { color: colors.text }]}>{opt}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const webNoOutline = Platform.select({
  web: { outlineStyle: 'none' as any },
  default: {},
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  header: {
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerInner: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: { paddingRight: 15 },
  backText: { fontSize: 24, fontWeight: '500', marginTop: -4 },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 42,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 14, ...webNoOutline },

  filterSection: {
    borderBottomWidth: 1,
    paddingVertical: 12,
  },
  filterScroll: {
    paddingHorizontal: 15,
    alignItems: 'center',
    gap: 10,
  },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  filterBtnTxt: { fontSize: 13, fontWeight: '700' },
  filterBtnChevron: { fontSize: 12, fontWeight: '700', marginLeft: 4, marginTop: 2 },

  verticalDivider: { width: 1, height: 24, marginHorizontal: 5 },

  toggleItem: { flexDirection: 'row', alignItems: 'center', marginLeft: 5 },
  switchScale: { transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }], marginRight: 4 },
  toggleTxt: { fontSize: 13, fontWeight: '600' },

  segmentedTabsBar: {
    borderBottomWidth: 1,
    paddingHorizontal: 16,
  },
  segmentedInner: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 24,
  },
  segTabBtn: {
    paddingVertical: 12,
    borderBottomWidth: 2.5,
    borderBottomColor: 'transparent',
  },
  segTabTxt: {
    fontSize: 14,
    fontWeight: '600',
  },

  subHeaderWrap: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 6,
  },
  breadcrumbTxt: { fontSize: 12, fontWeight: '600', marginBottom: 4 },
  metaRowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resultCountText: { fontSize: 13, fontWeight: '600' },
  sortWrap: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
  sortLabel: { fontSize: 13, fontWeight: '500' },
  sortValue: { fontSize: 13, fontWeight: '800' },

  listContent: { padding: 16, paddingBottom: 110 },
  providersDesktopGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  waterfallGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },

  emptyState: {
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 20,
    marginTop: 10,
  },
  emptyText: { fontSize: 16, fontWeight: '800' },
  resetEmptyBtn: { paddingHorizontal: 20, paddingVertical: 11, borderRadius: 9 },
  resetEmptyBtnTxt: { fontSize: 13, fontWeight: '900' },
  postBriefEmptyBtn: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 9,
    borderWidth: 1,
  },
  postBriefEmptyTxt: { fontSize: 13, fontWeight: '800' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  modalSheet: {
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderTopWidth: 1,
    maxHeight: '85%',
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
  },
  sheetTitle: { fontSize: 18, fontWeight: '800' },
  sheetClose: { fontSize: 20 },
  sheetBody: { padding: 20 },

  sheetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  sheetRowLeft: { flexDirection: 'row', alignItems: 'center' },
  checkIcon: { fontSize: 16, fontWeight: '900', width: 24 },
  sheetRowText: { fontSize: 14, fontWeight: '700' },

  sheetSectionTitle: { fontSize: 15, fontWeight: '800', marginBottom: 15 },
  dividerLight: { height: 1, marginVertical: 22 },

  gridWrap: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 18, columnGap: 10 },
  gridCheckboxItem: { flexDirection: 'row', alignItems: 'center', width: '48%' },
  squareBox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 1,
    marginRight: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  squareCheckTxt: { color: '#18181B', fontSize: 14, fontWeight: '900', marginTop: -2 },

  upToLabel: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
  budgetInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 15,
  },
  budgetPrefix: { fontSize: 16, fontWeight: '700', marginRight: 10 },
  budgetInput: { flex: 1, paddingVertical: 15, fontSize: 16, fontWeight: '700', ...webNoOutline },

  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  radioInner: { width: 10, height: 10, borderRadius: 5 },

  stickyFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderTopWidth: 1,
  },
  clearTxt: { fontSize: 15, fontWeight: '700' },
  applyBtn: { paddingVertical: 14, paddingHorizontal: 30, borderRadius: 8 },
  applyBtnTxt: { fontSize: 15, fontWeight: '900' },
});