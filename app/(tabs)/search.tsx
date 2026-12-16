// app/(tabs)/search.tsx (Desktop Multi-Row Wrap + Mobile Horizontal Scroll with Arrow Controls + Pro Provider Cards & Packages)
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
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
import SubscribedProviderCard from '../../components/SubscribedProviderCard';
import { supabase } from '../../lib/supabase';
import { FiverrServiceCard, useResponsiveUI, useTheme } from '../../theme';

const MAIN_CATEGORIES = [
  { name: 'All', icon: '✨', subs: [] },
  {
    name: 'Home Services & Cleaning',
    icon: '🏠',
    subs: ['House Cleaning', 'Air Conditioning', 'Plumbing', 'Electrical', 'Handyman', 'Pest Control', 'Appliance Repair'],
  },
  {
    name: 'Construction & Renovation',
    icon: '🏗️',
    subs: ['House Renovation', 'Painting', 'Carpentry & Cabinet', 'Roofing & Waterproofing', 'Flooring & Tiling', 'Ceiling & Partition', 'Metal & Glass Works'],
  },
  {
    name: 'Automotive Services',
    icon: '🚗',
    subs: ['Car Repair & Maintenance', 'Car Aircond', 'Car Wash & Detailing', 'Tyre & Wheel', 'Car Accessories', 'Roadside Assistance', 'Motorcycle Services'],
  },
  {
    name: 'Moving & Logistics',
    icon: '🚚',
    subs: ['Moving Services', 'Lorry & Transportation', 'Delivery Services', 'Packing Services', 'Storage'],
  },
  {
    name: 'Business & Professional Services',
    icon: '💼',
    subs: ['Accounting & Bookkeeping', 'Company Secretarial', 'Business Consulting', 'Human Resources', 'Legal Services', 'Insurance Services', 'Real Estate'],
  },
  {
    name: 'IT & Digital Technology',
    icon: '💻',
    subs: ['Computer & IT Support', 'Networking', 'Website & App Development', 'Software & Automation', 'AI Services', 'Smart Home & Security Technology'],
  },
  {
    name: 'Design, Marketing & Creative',
    icon: '🎨',
    subs: ['Graphic Design', 'Digital Marketing', 'Website & UI Design', 'Writing & Translation', 'Video Production', 'Photography', 'Printing & Signage'],
  },
  {
    name: 'Events & Entertainment',
    icon: '🎉',
    subs: ['Event Planning', 'Event Catering', 'Event Equipment Rental', 'Entertainment', 'Event Decoration'],
  },
  {
    name: 'Education & Coaching',
    icon: '🎓',
    subs: ['Academic Tuition', 'Language Classes', 'Music Lessons', 'Sports Coaching', 'Professional Training', 'Arts & Hobbies'],
  },
  {
    name: 'Beauty & Personal Wellness',
    icon: '💅',
    subs: ['Hair Services', 'Beauty Services', 'Nail Services', 'Massage & Spa', 'Personal Styling'],
  },
  {
    name: 'Healthcare & Caregiving',
    icon: '🩺',
    subs: ['Home Nursing', 'Caregiver', 'Physiotherapy', 'Fitness & Nutrition', 'Childcare'],
  },
  {
    name: 'Pet Services',
    icon: '🐾',
    subs: ['Pet Grooming', 'Pet Sitting', 'Pet Training', 'Pet Transportation', 'Pet Walking & Care'],
  },
  {
    name: 'Gardening & Outdoor Services',
    icon: '🌿',
    subs: ['Gardening', 'Landscape', 'Outdoor Cleaning', 'Swimming Pool', 'Solar Services'],
  },
  {
    name: 'Laundry & Garment Care',
    icon: '👕',
    subs: ['Laundry', 'Tailoring & Alteration', 'Shoe & Bag Care'],
  },
  {
    name: 'Rental & Equipment Services',
    icon: '🚜',
    subs: ['Vehicle Rental', 'Construction Equipment', 'Home Equipment', 'Event Equipment', 'Space Rental'],
  },
];

const REGION_OPTIONS = [
  'All Regions',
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

const LANGUAGE_OPTIONS = ['English', 'Mandarin', 'Malay', 'Tamil'];

const parseJsonArray = (val: any): string[] => {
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

export default function SearchDirectBrowseScreen() {
  const { colors, isDark } = useTheme();
  const { isDesktop, isTablet, containerMaxWidth, bottomSafeSpace } = useResponsiveUI();

  const mainCatsScrollRef = useRef<ScrollView>(null);
  const subCatsScrollRef = useRef<ScrollView>(null);
  const [mainScrollX, setMainScrollX] = useState(0);
  const [subScrollX, setSubScrollX] = useState(0);

  const [resultTab, setResultTab] = useState<'providers' | 'packages'>('providers');
  const [selectedMainCat, setSelectedMainCat] = useState<string>('All');
  const [selectedSubCat, setSelectedSubCat] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Quick & Modal Filters
  const [selectedRegion, setSelectedRegion] = useState<string>('All Regions');
  const [onlyVerified, setOnlyVerified] = useState<boolean>(false);
  const [onlyOnline, setOnlyOnline] = useState<boolean>(false);
  const [selectedLang, setSelectedLang] = useState<string>('All');
  const [maxBudget, setMaxBudget] = useState<string>('');
  const [sortBy, setSortBy] = useState<'Recommended' | 'Newest' | 'Lowest Price' | 'Highest Rating'>('Recommended');

  const [activeModal, setActiveModal] = useState<'region' | 'more' | 'budget' | 'sort' | null>(null);
  const [tempBudget, setTempBudget] = useState<string>('');

  const [providers, setProviders] = useState<any[]>([]);
  const [packages, setPackages] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const currentCategoryObj =
    MAIN_CATEGORIES.find((c) => c.name === selectedMainCat) || MAIN_CATEGORIES[0];
  const subCategoriesList = currentCategoryObj.subs || [];

  const scrollHorizontalBy = (
    ref: React.RefObject<ScrollView | null>,
    currentX: number,
    delta: number
  ) => {
    const nextX = Math.max(0, currentX + delta);
    ref.current?.scrollTo({ x: nextX, animated: true });
  };

  const fetchFilteredResults = useCallback(
    async (overrideKeyword?: string) => {
      setLoading(true);
      const keyword = (overrideKeyword !== undefined ? overrideKeyword : searchQuery).trim();

      try {
        // 1. Query Pro Subscriber Providers (is_subscribed = true)
        let providerQuery = supabase
          .from('profiles')
          .select('*')
          .eq('is_subscribed', true);

        if (selectedMainCat !== 'All') {
          const safeMain = selectedMainCat.replace(/'/g, "''");
          providerQuery = providerQuery.or(
            `primary_category.ilike.%${safeMain}%,sub_category.ilike.%${safeMain}%`
          );
        }

        if (selectedSubCat !== 'All') {
          const safeSub = selectedSubCat.replace(/'/g, "''");
          providerQuery = providerQuery.or(
            `sub_category.ilike.%${safeSub}%,skills_and_expertise.ilike.%${safeSub}%,services_offered.ilike.%${safeSub}%,title.ilike.%${safeSub}%`
          );
        }

        if (keyword) {
          const safeQ = keyword.replace(/'/g, "''");
          providerQuery = providerQuery.or(
            `display_name.ilike.%${safeQ}%,full_name.ilike.%${safeQ}%,title.ilike.%${safeQ}%,primary_category.ilike.%${safeQ}%,sub_category.ilike.%${safeQ}%,about.ilike.%${safeQ}%,services_offered.ilike.%${safeQ}%,skills_and_expertise.ilike.%${safeQ}%`
          );
        }

        if (onlyVerified) {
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
        let packageQuery = supabase
          .from('services')
          .select(
            '*, profiles(full_name, display_name, avatar_url, speak_language, country, service_state, service_areas, visibility, account_status, license_verified, is_subscribed, is_featured_ad)'
          );

        if (selectedMainCat !== 'All') {
          const safeMain = selectedMainCat.replace(/'/g, "''");
          packageQuery = packageQuery.ilike('category_name', `%${safeMain}%`);
        }

        if (selectedSubCat !== 'All') {
          const safeSub = selectedSubCat.replace(/'/g, "''");
          packageQuery = packageQuery.or(
            `category_name.ilike.%${safeSub}%,title.ilike.%${safeSub}%,description.ilike.%${safeSub}%`
          );
        }

        if (keyword) {
          const safeQ = keyword.replace(/'/g, "''");
          packageQuery = packageQuery.or(
            `title.ilike.%${safeQ}%,category_name.ilike.%${safeQ}%,description.ilike.%${safeQ}%`
          );
        }

        if (maxBudget && !isNaN(Number(maxBudget))) {
          packageQuery = packageQuery.lte('price_lite', Number(maxBudget));
        }

        switch (sortBy) {
          case 'Newest':
            packageQuery = packageQuery.order('created_at', { ascending: false });
            break;
          case 'Lowest Price':
            packageQuery = packageQuery.order('price_lite', { ascending: true });
            break;
          case 'Highest Rating':
            packageQuery = packageQuery.order('rating', { ascending: false });
            break;
          default:
            packageQuery = packageQuery
              .order('rating', { ascending: false })
              .order('created_at', { ascending: false });
            break;
        }

        const [provRes, pkgRes, adsRes] = await Promise.all([
          providerQuery,
          packageQuery,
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

        // Filter & Sort Pro Providers
        let filteredPros = (provRes.data || []).filter(
          (p: any) => !!p.is_subscribed && p.account_status !== 'deactivated'
        );

        if (onlyOnline) {
          filteredPros = filteredPros.filter((p: any) => (p.visibility || 'Online') === 'Online');
        }

        if (selectedLang !== 'All') {
          filteredPros = filteredPros.filter((p: any) =>
            (p.speak_language || '').toLowerCase().includes(selectedLang.toLowerCase())
          );
        }

        if (selectedRegion !== 'All Regions') {
          const target = selectedRegion.toLowerCase();
          filteredPros = filteredPros.filter((p: any) => {
            const country = (p.country || '').toLowerCase();
            const state = (p.service_state || '').toLowerCase();
            const areas = parseJsonArray(p.service_areas).join(' ').toLowerCase();
            if (target === 'singapore') return country.includes('singapore') || state.includes('region');
            return (
              state === target ||
              state === 'all malaysia' ||
              country.includes(target) ||
              areas.includes(target)
            );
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

        // Filter & Sort Packages
        let filteredPkgs = (pkgRes.data || []).filter((item: any) => {
          const st = (item.status || 'active').toLowerCase();
          const suspended = item.profiles?.account_status === 'deactivated';
          return st === 'active' && !suspended;
        });

        if (onlyVerified) {
          filteredPkgs = filteredPkgs.filter(
            (item: any) => !!item.profiles?.is_subscribed && !!item.profiles?.license_verified
          );
        }

        if (onlyOnline) {
          filteredPkgs = filteredPkgs.filter(
            (item: any) => (item.profiles?.visibility || 'Online') === 'Online'
          );
        }

        if (selectedLang !== 'All') {
          filteredPkgs = filteredPkgs.filter((item: any) =>
            (item.profiles?.speak_language || '').toLowerCase().includes(selectedLang.toLowerCase())
          );
        }

        if (selectedRegion !== 'All Regions') {
          const target = selectedRegion.toLowerCase();
          filteredPkgs = filteredPkgs.filter((item: any) => {
            const country = (item.profiles?.country || '').toLowerCase();
            const state = (item.profiles?.service_state || '').toLowerCase();
            const areas = parseJsonArray(item.profiles?.service_areas).join(' ').toLowerCase();
            if (target === 'singapore') return country.includes('singapore') || state.includes('region');
            return (
              state === target ||
              state === 'all malaysia' ||
              country.includes(target) ||
              areas.includes(target)
            );
          });
        }

        const enrichedPkgs = filteredPkgs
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

        setPackages(enrichedPkgs);
      } catch (err) {
        console.error('Search browse error:', err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [
      selectedMainCat,
      selectedSubCat,
      searchQuery,
      selectedRegion,
      onlyVerified,
      onlyOnline,
      selectedLang,
      maxBudget,
      sortBy,
    ]
  );

  useEffect(() => {
    fetchFilteredResults();
  }, [fetchFilteredResults]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchFilteredResults();
  }, [fetchFilteredResults]);

  const handleSelectMainCategory = (catName: string) => {
    setSelectedMainCat(catName);
    setSelectedSubCat('All');
    setSubScrollX(0);
    subCatsScrollRef.current?.scrollTo({ x: 0, animated: false });
  };

  const handleResetFilters = () => {
    setSelectedMainCat('All');
    setSelectedSubCat('All');
    setSearchQuery('');
    setSelectedRegion('All Regions');
    setOnlyVerified(false);
    setOnlyOnline(false);
    setSelectedLang('All');
    setMaxBudget('');
    setSortBy('Recommended');
    fetchFilteredResults('');
  };

  const hasActiveFilter =
    selectedMainCat !== 'All' ||
    selectedSubCat !== 'All' ||
    searchQuery.trim() !== '' ||
    selectedRegion !== 'All Regions' ||
    onlyVerified ||
    onlyOnline ||
    selectedLang !== 'All' ||
    !!maxBudget;

  const hairlineColor = (colors as any).divider || colors.border;
  const primaryText = isDark ? colors.text : '#222325';
  const secondaryText = isDark ? colors.textSecondary : '#62646A';
  const cardWidthPercent = isDesktop ? '23.6%' : isTablet ? '31.8%' : '48%';
  const currentListCount = resultTab === 'providers' ? providers.length : packages.length;

  const renderMainCategoryPill = (cat: (typeof MAIN_CATEGORIES)[number]) => {
    const isSelected = selectedMainCat === cat.name;
    return (
      <TouchableOpacity
        key={cat.name}
        activeOpacity={0.82}
        onPress={() => handleSelectMainCategory(cat.name)}
        style={[
          styles.mainCatPill,
          {
            backgroundColor: isSelected ? colors.brand : colors.surfaceMuted,
            borderColor: isSelected ? colors.brand : colors.border,
          },
        ]}
      >
        <Text style={styles.mainCatIcon}>{cat.icon}</Text>
        <Text
          style={[
            styles.mainCatTxt,
            { color: isSelected ? colors.brandText : primaryText },
            isSelected && { fontWeight: '800' },
          ]}
        >
          {cat.name}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderSubCategoryPill = (sub: string) => {
    const isSubSelected = selectedSubCat === sub;
    return (
      <TouchableOpacity
        key={sub}
        activeOpacity={0.8}
        onPress={() => setSelectedSubCat(sub)}
        style={[
          styles.subCatPill,
          {
            backgroundColor: isSubSelected
              ? isDark
                ? '#27272C'
                : '#18181B'
              : colors.surface,
            borderColor: isSubSelected
              ? isDark
                ? '#FDCB02'
                : '#18181B'
              : colors.borderStrong,
          },
        ]}
      >
        <Text
          style={[
            styles.subCatTxt,
            {
              color: isSubSelected
                ? isDark
                  ? '#FDCB02'
                  : '#FFFFFF'
                : secondaryText,
            },
            isSubSelected && { fontWeight: '700' },
          ]}
        >
          {sub === 'All' ? `All ${selectedMainCat}` : sub}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Top Search Header */}
      <View
        style={[
          styles.topHeader,
          {
            backgroundColor: colors.surface,
            borderBottomColor: hairlineColor,
          },
        ]}
      >
        <View style={[styles.headerInner, { maxWidth: containerMaxWidth }]}>
          <View
            style={[
              styles.searchBox,
              {
                backgroundColor: isDark ? colors.surfaceElevated : colors.surfaceMuted,
                borderColor: colors.borderStrong,
              },
            ]}
          >
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={[styles.searchInput, { color: primaryText }]}
              placeholder="Search providers, skills or services..."
              placeholderTextColor={colors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={() => fetchFilteredResults()}
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => {
                  setSearchQuery('');
                  fetchFilteredResults('');
                }}
              >
                <Text style={[styles.clearBtn, { color: colors.textMuted }]}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* 15 Main Categories: Multi-Row Wrap on Desktop so nothing is cut off; Scroll + Arrows on Mobile/Narrow */}
        {isDesktop ? (
          <View style={[styles.desktopWrapContainer, { maxWidth: containerMaxWidth }]}>
            {MAIN_CATEGORIES.map(renderMainCategoryPill)}
          </View>
        ) : (
          <View style={styles.scrollWithArrowsRow}>
            {mainScrollX > 12 && (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => scrollHorizontalBy(mainCatsScrollRef, mainScrollX, -220)}
                style={[
                  styles.scrollArrowBtn,
                  { backgroundColor: colors.surface, borderColor: colors.borderStrong },
                ]}
              >
                <Text style={[styles.scrollArrowTxt, { color: primaryText }]}>‹</Text>
              </TouchableOpacity>
            )}

            <ScrollView
              ref={mainCatsScrollRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              onScroll={(e) => setMainScrollX(e.nativeEvent.contentOffset.x)}
              scrollEventThrottle={16}
              contentContainerStyle={styles.mainCatsScroll}
            >
              {MAIN_CATEGORIES.map(renderMainCategoryPill)}
            </ScrollView>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => scrollHorizontalBy(mainCatsScrollRef, mainScrollX, 220)}
              style={[
                styles.scrollArrowBtn,
                { backgroundColor: colors.surface, borderColor: colors.borderStrong },
              ]}
            >
              <Text style={[styles.scrollArrowTxt, { color: primaryText }]}>›</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Secondary Sub-Categories: Multi-Row Wrap on Desktop; Scroll + Arrows on Mobile/Narrow */}
        {subCategoriesList.length > 0 &&
          (isDesktop ? (
            <View style={[styles.desktopSubWrapContainer, { maxWidth: containerMaxWidth }]}>
              {['All', ...subCategoriesList].map(renderSubCategoryPill)}
            </View>
          ) : (
            <View style={styles.scrollWithArrowsRow}>
              {subScrollX > 12 && (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => scrollHorizontalBy(subCatsScrollRef, subScrollX, -200)}
                  style={[
                    styles.scrollArrowBtnSmall,
                    { backgroundColor: colors.surface, borderColor: colors.borderStrong },
                  ]}
                >
                  <Text style={[styles.scrollArrowTxt, { color: primaryText }]}>‹</Text>
                </TouchableOpacity>
              )}

              <ScrollView
                ref={subCatsScrollRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                onScroll={(e) => setSubScrollX(e.nativeEvent.contentOffset.x)}
                scrollEventThrottle={16}
                contentContainerStyle={styles.subCatsScroll}
              >
                {['All', ...subCategoriesList].map(renderSubCategoryPill)}
              </ScrollView>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => scrollHorizontalBy(subCatsScrollRef, subScrollX, 200)}
                style={[
                  styles.scrollArrowBtnSmall,
                  { backgroundColor: colors.surface, borderColor: colors.borderStrong },
                ]}
              >
                <Text style={[styles.scrollArrowTxt, { color: primaryText }]}>›</Text>
              </TouchableOpacity>
            </View>
          ))}
      </View>

      {/* Filter Bar */}
      <View
        style={[
          styles.filterBar,
          { backgroundColor: colors.surface, borderBottomColor: hairlineColor },
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.filterBarScroll, { maxWidth: containerMaxWidth }]}
        >
          {/* Region / State Filter */}
          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.filterChip,
              {
                backgroundColor:
                  selectedRegion !== 'All Regions' ? colors.brandSoft : colors.surface,
                borderColor:
                  selectedRegion !== 'All Regions' ? colors.brand : colors.borderStrong,
              },
            ]}
            onPress={() => setActiveModal('region')}
          >
            <Text
              style={[
                styles.filterChipTxt,
                {
                  color:
                    selectedRegion !== 'All Regions'
                      ? isDark
                        ? colors.brand
                        : '#18181B'
                      : primaryText,
                },
                selectedRegion !== 'All Regions' && { fontWeight: '800' },
              ]}
            >
              📍 {selectedRegion === 'All Regions' ? 'Region / State' : selectedRegion} ⌄
            </Text>
          </TouchableOpacity>

          {/* Verified License Toggle */}
          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.filterChip,
              {
                backgroundColor: onlyVerified ? colors.brandSoft : colors.surface,
                borderColor: onlyVerified ? colors.brand : colors.borderStrong,
              },
            ]}
            onPress={() => setOnlyVerified(!onlyVerified)}
          >
            <Text
              style={[
                styles.filterChipTxt,
                {
                  color: onlyVerified
                    ? isDark
                      ? colors.brand
                      : '#18181B'
                    : primaryText,
                },
                onlyVerified && { fontWeight: '800' },
              ]}
            >
              {onlyVerified ? '✓ ' : ''}Verified License
            </Text>
          </TouchableOpacity>

          {/* Budget Filter */}
          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.filterChip,
              {
                backgroundColor: maxBudget ? colors.brandSoft : colors.surface,
                borderColor: maxBudget ? colors.brand : colors.borderStrong,
              },
            ]}
            onPress={() => {
              setTempBudget(maxBudget);
              setActiveModal('budget');
            }}
          >
            <Text
              style={[
                styles.filterChipTxt,
                {
                  color: maxBudget
                    ? isDark
                      ? colors.brand
                      : '#18181B'
                    : primaryText,
                },
                maxBudget && { fontWeight: '800' },
              ]}
            >
              {maxBudget ? `Up to MYR ${maxBudget}` : 'Budget'} ⌄
            </Text>
          </TouchableOpacity>

          {/* Language & Online Filter */}
          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.filterChip,
              {
                backgroundColor:
                  selectedLang !== 'All' || onlyOnline ? colors.brandSoft : colors.surface,
                borderColor:
                  selectedLang !== 'All' || onlyOnline ? colors.brand : colors.borderStrong,
              },
            ]}
            onPress={() => setActiveModal('more')}
          >
            <Text
              style={[
                styles.filterChipTxt,
                {
                  color:
                    selectedLang !== 'All' || onlyOnline
                      ? isDark
                        ? colors.brand
                        : '#18181B'
                      : primaryText,
                },
                (selectedLang !== 'All' || onlyOnline) && { fontWeight: '800' },
              ]}
            >
              {selectedLang !== 'All' ? selectedLang : 'Language & Status'} ⌄
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Segmented Switcher: Pro Providers vs Packages */}
      <View
        style={[
          styles.segmentedBar,
          { backgroundColor: colors.surface, borderBottomColor: hairlineColor },
        ]}
      >
        <View style={[styles.segmentedInner, { maxWidth: containerMaxWidth }]}>
          <TouchableOpacity
            activeOpacity={0.85}
            style={[
              styles.segTab,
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
                { color: resultTab === 'providers' ? primaryText : secondaryText },
                resultTab === 'providers' && { fontWeight: '800' },
              ]}
            >
              Pro Providers ({providers.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            style={[
              styles.segTab,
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
                { color: resultTab === 'packages' ? primaryText : secondaryText },
                resultTab === 'packages' && { fontWeight: '800' },
              ]}
            >
              Packages ({packages.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Results Count & Sort Header */}
      <View style={[styles.metaRowWrap, { backgroundColor: colors.bg }]}>
        <View style={[styles.metaRowInner, { maxWidth: containerMaxWidth }]}>
          <Text style={[styles.countTxt, { color: secondaryText }]}>
            {currentListCount}{' '}
            {resultTab === 'providers'
              ? currentListCount === 1
                ? 'Pro provider'
                : 'Pro providers'
              : currentListCount === 1
              ? 'package'
              : 'packages'}
            {selectedMainCat !== 'All' ? ` in ${selectedMainCat}` : ''}
          </Text>
          <TouchableOpacity onPress={() => setActiveModal('sort')}>
            <Text style={[styles.sortTxt, { color: secondaryText }]}>
              Sort: <Text style={{ color: primaryText, fontWeight: '800' }}>{sortBy} ⌄</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Direct Cards Display: Pro Subscriber Cards OR Packages */}
      {loading && !refreshing ? (
        <ActivityIndicator size="large" color={colors.brand} style={{ marginTop: 48 }} />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ padding: 16, paddingBottom: bottomSafeSpace || 110 }}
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
                    styles.emptyBox,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <Text style={{ fontSize: 36, marginBottom: 8 }}>👷</Text>
                  <Text style={[styles.emptyTitle, { color: primaryText }]}>
                    No Pro providers found here yet.
                  </Text>
                  <Text style={[styles.emptySub, { color: secondaryText }]}>
                    {packages.length > 0
                      ? `There are ${packages.length} fixed-price package(s) available in this category.`
                      : 'Try selecting another category or clearing your filters.'}
                  </Text>
                  <View style={styles.emptyActionsRow}>
                    {packages.length > 0 && (
                      <TouchableOpacity
                        style={[styles.primaryActionBtn, { backgroundColor: colors.brand }]}
                        onPress={() => setResultTab('packages')}
                      >
                        <Text style={[styles.primaryActionTxt, { color: colors.brandText }]}>
                          View {packages.length} Packages →
                        </Text>
                      </TouchableOpacity>
                    )}
                    {hasActiveFilter && (
                      <TouchableOpacity
                        style={[
                          styles.secondaryActionBtn,
                          { backgroundColor: colors.surfaceMuted, borderColor: colors.borderStrong },
                        ]}
                        onPress={handleResetFilters}
                      >
                        <Text style={[styles.secondaryActionTxt, { color: primaryText }]}>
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
            ) : packages.length === 0 ? (
              <View
                style={[
                  styles.emptyBox,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Text style={{ fontSize: 36, marginBottom: 8 }}>📦</Text>
                <Text style={[styles.emptyTitle, { color: primaryText }]}>
                  No packages match this filter.
                </Text>
                <Text style={[styles.emptySub, { color: secondaryText }]}>
                  Try clearing your filters or posting a job request to get quotes.
                </Text>
                <View style={styles.emptyActionsRow}>
                  {hasActiveFilter && (
                    <TouchableOpacity
                      style={[styles.primaryActionBtn, { backgroundColor: colors.brand }]}
                      onPress={handleResetFilters}
                    >
                      <Text style={[styles.primaryActionTxt, { color: colors.brandText }]}>
                        Reset Filters
                      </Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={[
                      styles.secondaryActionBtn,
                      { backgroundColor: colors.surfaceMuted, borderColor: colors.borderStrong },
                    ]}
                    onPress={() => router.push('/post-brief')}
                  >
                    <Text style={[styles.secondaryActionTxt, { color: primaryText }]}>
                      + Post a Job Request
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.waterfallGrid}>
                {packages.map((item, idx) => (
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

      {/* Region / State Modal */}
      <Modal visible={activeModal === 'region'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.sheetHeader, { borderColor: colors.border }]}>
              <Text style={[styles.sheetTitle, { color: primaryText }]}>Select Region / State</Text>
              <TouchableOpacity onPress={() => setActiveModal(null)}>
                <Text style={[styles.sheetClose, { color: secondaryText }]}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={{ paddingHorizontal: 20 }}>
              {REGION_OPTIONS.map((reg) => {
                const active = selectedRegion === reg;
                return (
                  <TouchableOpacity
                    key={reg}
                    style={[styles.modalOptionRow, { borderBottomColor: hairlineColor }]}
                    onPress={() => {
                      setSelectedRegion(reg);
                      setActiveModal(null);
                    }}
                  >
                    <Text
                      style={[
                        styles.modalOptionTxt,
                        { color: primaryText },
                        active && {
                          color: isDark ? colors.brand : '#18181B',
                          fontWeight: '800',
                        },
                      ]}
                    >
                      {active ? '✓ ' : ''}
                      {reg}
                    </Text>
                  </TouchableOpacity>
                );
              })}
              <View style={{ height: 24 }} />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Budget Modal */}
      <Modal visible={activeModal === 'budget'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.sheetHeader, { borderColor: colors.border }]}>
              <Text style={[styles.sheetTitle, { color: primaryText }]}>Maximum Budget (MYR)</Text>
              <TouchableOpacity onPress={() => setActiveModal(null)}>
                <Text style={[styles.sheetClose, { color: secondaryText }]}>✕</Text>
              </TouchableOpacity>
            </View>
            <View style={{ padding: 20 }}>
              <View
                style={[
                  styles.budgetInputBox,
                  { backgroundColor: colors.bg, borderColor: colors.borderStrong },
                ]}
              >
                <Text style={[styles.budgetPrefix, { color: colors.textMuted }]}>MYR</Text>
                <TextInput
                  style={[styles.budgetInput, { color: primaryText }]}
                  keyboardType="numeric"
                  placeholder="e.g. 200"
                  placeholderTextColor={colors.textMuted}
                  value={tempBudget}
                  onChangeText={setTempBudget}
                />
              </View>
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
                <TouchableOpacity
                  style={[styles.secondaryActionBtn, { flex: 1, borderColor: colors.borderStrong }]}
                  onPress={() => {
                    setTempBudget('');
                    setMaxBudget('');
                    setActiveModal(null);
                  }}
                >
                  <Text style={[styles.secondaryActionTxt, { color: secondaryText, textAlign: 'center' }]}>
                    Clear
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.primaryActionBtn, { flex: 1, backgroundColor: colors.brand }]}
                  onPress={() => {
                    setMaxBudget(tempBudget.trim());
                    if (tempBudget.trim()) setResultTab('packages');
                    setActiveModal(null);
                  }}
                >
                  <Text style={[styles.primaryActionTxt, { color: colors.brandText, textAlign: 'center' }]}>
                    Apply
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* Language & Online Status Modal */}
      <Modal visible={activeModal === 'more'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.sheetHeader, { borderColor: colors.border }]}>
              <Text style={[styles.sheetTitle, { color: primaryText }]}>Language & Status</Text>
              <TouchableOpacity onPress={() => setActiveModal(null)}>
                <Text style={[styles.sheetClose, { color: secondaryText }]}>✕</Text>
              </TouchableOpacity>
            </View>
            <View style={{ padding: 20 }}>
              <TouchableOpacity
                style={[
                  styles.toggleRowBtn,
                  {
                    backgroundColor: onlyOnline ? colors.brandSoft : colors.surfaceMuted,
                    borderColor: onlyOnline ? colors.brand : colors.border,
                  },
                ]}
                onPress={() => setOnlyOnline(!onlyOnline)}
              >
                <Text style={[styles.modalOptionTxt, { color: primaryText }]}>
                  {onlyOnline ? '✓ ' : ''}🟢 Online Now Only
                </Text>
              </TouchableOpacity>

              <Text style={[styles.modalSubLabel, { color: secondaryText }]}>Spoken Language</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                {['All', ...LANGUAGE_OPTIONS].map((lang) => {
                  const active = selectedLang === lang;
                  return (
                    <TouchableOpacity
                      key={lang}
                      style={[
                        styles.langPill,
                        {
                          backgroundColor: active ? colors.brand : colors.surfaceMuted,
                          borderColor: active ? colors.brand : colors.border,
                        },
                      ]}
                      onPress={() => setSelectedLang(lang)}
                    >
                      <Text
                        style={[
                          styles.langPillTxt,
                          { color: active ? colors.brandText : primaryText },
                          active && { fontWeight: '800' },
                        ]}
                      >
                        {lang}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TouchableOpacity
                style={[styles.primaryActionBtn, { backgroundColor: colors.brand, marginTop: 22 }]}
                onPress={() => setActiveModal(null)}
              >
                <Text style={[styles.primaryActionTxt, { color: colors.brandText, textAlign: 'center' }]}>
                  Done
                </Text>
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
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.sheetHeader, { borderColor: colors.border }]}>
              <Text style={[styles.sheetTitle, { color: primaryText }]}>Sort by</Text>
              <TouchableOpacity onPress={() => setActiveModal(null)}>
                <Text style={[styles.sheetClose, { color: secondaryText }]}>✕</Text>
              </TouchableOpacity>
            </View>
            <View style={{ paddingHorizontal: 20, paddingBottom: 20 }}>
              {(['Recommended', 'Newest', 'Lowest Price', 'Highest Rating'] as const).map((opt) => {
                const active = sortBy === opt;
                return (
                  <TouchableOpacity
                    key={opt}
                    style={[styles.modalOptionRow, { borderBottomColor: hairlineColor }]}
                    onPress={() => {
                      setSortBy(opt);
                      setActiveModal(null);
                    }}
                  >
                    <Text
                      style={[
                        styles.modalOptionTxt,
                        { color: primaryText },
                        active && {
                          color: isDark ? colors.brand : '#18181B',
                          fontWeight: '800',
                        },
                      ]}
                    >
                      {active ? '✓ ' : ''}
                      {opt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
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
  topHeader: {
    paddingTop: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  headerInner: {
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 16,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 16,
    height: 44,
  },
  searchIcon: { fontSize: 15, marginRight: 10 },
  searchInput: { flex: 1, fontSize: 14, ...webNoOutline },
  clearBtn: { fontSize: 14, fontWeight: '700', paddingLeft: 8 },

  desktopWrapContainer: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
    gap: 8,
  },
  desktopSubWrapContainer: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 4,
    gap: 8,
  },
  scrollWithArrowsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingTop: 10,
    gap: 6,
  },
  scrollArrowBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollArrowBtnSmall: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollArrowTxt: {
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 20,
    marginTop: -2,
  },

  mainCatsScroll: {
    paddingHorizontal: 4,
    paddingBottom: 2,
    gap: 8,
  },
  mainCatPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    gap: 6,
  },
  mainCatIcon: { fontSize: 14 },
  mainCatTxt: { fontSize: 13, fontWeight: '600' },

  subCatsScroll: {
    paddingHorizontal: 4,
    paddingBottom: 2,
    gap: 8,
  },
  subCatPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  subCatTxt: { fontSize: 12, fontWeight: '600' },

  filterBar: {
    borderBottomWidth: 1,
    paddingVertical: 10,
  },
  filterBarScroll: {
    paddingHorizontal: 16,
    gap: 8,
    alignItems: 'center',
  },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  filterChipTxt: { fontSize: 12.5, fontWeight: '600' },

  segmentedBar: {
    borderBottomWidth: 1,
    paddingHorizontal: 16,
  },
  segmentedInner: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 24,
  },
  segTab: {
    paddingVertical: 12,
    borderBottomWidth: 2.5,
    borderBottomColor: 'transparent',
  },
  segTabTxt: { fontSize: 14, fontWeight: '600' },

  metaRowWrap: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
  },
  metaRowInner: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  countTxt: { fontSize: 12.5, fontWeight: '600' },
  sortTxt: { fontSize: 12.5, fontWeight: '500' },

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

  emptyBox: {
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 44,
    paddingHorizontal: 20,
    alignItems: 'center',
    marginTop: 8,
  },
  emptyTitle: { fontSize: 16, fontWeight: '800', textAlign: 'center' },
  emptySub: { fontSize: 13, textAlign: 'center', lineHeight: 19, marginTop: 6, marginBottom: 16 },
  emptyActionsRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap', justifyContent: 'center' },
  primaryActionBtn: { paddingHorizontal: 18, paddingVertical: 11, borderRadius: 9 },
  primaryActionTxt: { fontSize: 13, fontWeight: '800' },
  secondaryActionBtn: { paddingHorizontal: 16, paddingVertical: 11, borderRadius: 9, borderWidth: 1 },
  secondaryActionTxt: { fontSize: 13, fontWeight: '700' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  modalSheet: {
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderTopWidth: 1,
    maxHeight: '80%',
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 18,
    borderBottomWidth: 1,
  },
  sheetTitle: { fontSize: 17, fontWeight: '800' },
  sheetClose: { fontSize: 18 },
  modalOptionRow: { paddingVertical: 15, borderBottomWidth: 1 },
  modalOptionTxt: { fontSize: 14, fontWeight: '600' },

  budgetInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
  },
  budgetPrefix: { fontSize: 15, fontWeight: '700', marginRight: 10 },
  budgetInput: { flex: 1, paddingVertical: 13, fontSize: 15, fontWeight: '700', ...webNoOutline },

  toggleRowBtn: { padding: 14, borderRadius: 10, borderWidth: 1, marginBottom: 16 },
  modalSubLabel: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4 },
  langPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  langPillTxt: { fontSize: 13, fontWeight: '600' },
});