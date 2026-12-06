// app/service-list.tsx (15大本地全服务检索 + Category & District Sponsored Pool 置顶广告 + MYR统一版)
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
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
import { supabase } from '../lib/supabase';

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

  const fetchServicesFromCloud = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('services')
        .select('*, profiles(full_name, display_name, speak_language, country, service_state, service_areas, visibility, account_status, license_verified, is_subscribed, is_featured_ad)');

      if (searchQuery && searchQuery !== 'All Services') {
        const safeQuery = searchQuery.replace(/'/g, "''");
        query = query.or(`title.ilike.%${safeQuery}%,category_name.ilike.%${safeQuery}%,description.ilike.%${safeQuery}%`);
      }

      if (appliedCategory && appliedCategory !== 'All Categories') {
        const safeCat = appliedCategory.replace(/'/g, "''");
        query = query.ilike('category_name', `%${safeCat}%`);
      }

      if (appliedBudget && !isNaN(Number(appliedBudget))) {
        query = query.lte('price_lite', Number(appliedBudget));
      }

      if (appliedDelivery) {
        query = query.lte('delivery_days', appliedDelivery);
      }

      switch (sortBy) {
        case 'Newest':
          query = query.order('created_at', { ascending: false });
          break;
        case 'Lowest Price':
          query = query.order('price_lite', { ascending: true });
          break;
        case 'Highest Rating':
          query = query.order('rating', { ascending: false });
          break;
        default:
          query = query.order('rating', { ascending: false }).order('created_at', { ascending: false });
          break;
      }

      const [svcRes, adsRes] = await Promise.all([
        query,
        supabase.from('active_ads').select('*').eq('is_active', true),
      ]);

      if (svcRes.error) throw svcRes.error;

      // 同步后台已生效的 Category & District Sponsored Pool 广告
      const validAds = (adsRes.data || []).filter(
        (ad: any) => !ad.expires_at || new Date(ad.expires_at).getTime() >= Date.now()
      );
      const sponsoredSellerIds = new Set(
        validAds.filter((a: any) => a.ad_slot === 'category_top').map((a: any) => a.seller_id)
      );

      let finalData = (svcRes.data || []).filter((item: any) => {
        const st = (item.status || 'active').toLowerCase();
        const isSuspended = item.profiles?.account_status === 'deactivated';
        return st === 'active' && !isSuspended;
      });

      if (isPro) {
        finalData = finalData.filter((item: any) => (item.rating || 5) >= 4.8);
      }

      if (appliedLevels.length > 0) {
        finalData = finalData.filter((item: any) => {
          return appliedLevels.every((lvl) => {
            if (lvl === 'Official License Verified') return !!item.profiles?.license_verified;
            if (lvl === 'Pro Subscriber') return !!item.profiles?.is_subscribed;
            if (lvl === 'Top Rated (4.8+)') return (item.rating || 5) >= 4.8;
            return true;
          });
        });
      }

      if (appliedOnlineNow) {
        finalData = finalData.filter((item: any) => (item.profiles?.visibility || 'Online') === 'Online');
      }

      if (appliedLanguages.length > 0) {
        finalData = finalData.filter((item: any) => {
          const spoken = (item.profiles?.speak_language || '').toLowerCase();
          return appliedLanguages.some(lang => spoken.includes(lang.toLowerCase()));
        });
      }

      if (appliedLocations.length > 0) {
        finalData = finalData.filter((item: any) => {
          const country = (item.profiles?.country || '').toLowerCase();
          const state = (item.profiles?.service_state || '').toLowerCase();
          const areas = parseJsonArray(item.profiles?.service_areas).join(' ').toLowerCase();
          return appliedLocations.some(loc => {
            const target = loc.toLowerCase();
            if (target === 'singapore') return country.includes('singapore') || state.includes('region');
            return state === target || state === 'all malaysia' || country.includes(target) || areas.includes(target);
          });
        });
      }

      const enriched = finalData
        .map((item: any) => ({
          ...item,
          isSponsored: sponsoredSellerIds.has(item.seller_id) || !!item.profiles?.is_featured_ad,
        }))
        .sort((a: any, b: any) => (b.isSponsored ? 1 : 0) - (a.isSponsored ? 1 : 0));

      setServices(enriched);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchServicesFromCloud();
  }, [appliedCategory, appliedBudget, appliedDelivery, appliedLevels, appliedOnlineNow, appliedLanguages, appliedLocations, sortBy, isPro, isInstant]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchServicesFromCloud();
  }, [appliedCategory, appliedBudget, appliedDelivery, appliedLevels, appliedOnlineNow, appliedLanguages, appliedLocations, sortBy, isPro, isInstant, searchQuery]);

  const handleSearchSubmit = () => {
    fetchServicesFromCloud();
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
  };

  const applyFilters = () => {
    if (activeModal === 'category') setAppliedCategory(tempCategory);
    if (activeModal === 'budget') setAppliedBudget(tempBudget);
    if (activeModal === 'delivery') setAppliedDelivery(tempDelivery);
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

  const FilterButton = ({ title, isActive, onPress }: { title: string; isActive: boolean; onPress: () => void }) => (
    <TouchableOpacity style={[styles.filterBtn, isActive ? styles.filterBtnActive : null]} onPress={onPress}>
      <Text style={[styles.filterBtnTxt, isActive && { color: '#1E1E1E', fontWeight: '900' }]}>{title}</Text>
      <Text style={styles.filterBtnChevron}> ⌄</Text>
    </TouchableOpacity>
  );

  const isSellerDetailsActive =
    appliedLevels.length > 0 || appliedOnlineNow || appliedLanguages.length > 0 || appliedLocations.length > 0;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} style={styles.backBtn}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <View style={styles.searchBox}>
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearchSubmit}
            placeholder="Search local services (e.g. aircond, cleaning, logo)..."
            placeholderTextColor="#94A3B8"
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => {
                setSearchQuery('');
                setTimeout(fetchServicesFromCloud, 50);
              }}
              style={{ marginRight: 8 }}
            >
              <Text style={{ fontSize: 14, color: '#94A3B8', fontWeight: '800' }}>✕</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={handleSearchSubmit}>
            <Text style={{ fontSize: 16 }}>🔍</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.filterSection}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          <FilterButton
            title={appliedCategory === 'All Categories' ? 'Category' : appliedCategory}
            isActive={appliedCategory !== 'All Categories'}
            onPress={() => setActiveModal('category')}
          />
          <FilterButton title="Region & Provider" isActive={isSellerDetailsActive} onPress={() => setActiveModal('seller')} />
          <FilterButton title={appliedBudget ? `Up to MYR ${appliedBudget}` : 'Budget'} isActive={!!appliedBudget} onPress={() => setActiveModal('budget')} />
          <FilterButton title={appliedDelivery ? `≤ ${appliedDelivery}d` : 'Schedule / Delivery'} isActive={appliedDelivery !== null} onPress={() => setActiveModal('delivery')} />

          <View style={styles.verticalDivider} />

          <View style={styles.toggleItem}>
            <Switch value={isPro} onValueChange={setIsPro} trackColor={{ false: '#CBD5E1', true: '#FDCB02' }} thumbColor="#1E1E1E" style={styles.switchScale} />
            <Text style={styles.toggleTxt}>Top rated</Text>
          </View>
          <View style={styles.toggleItem}>
            <Switch value={isInstant} onValueChange={setIsInstant} trackColor={{ false: '#CBD5E1', true: '#FDCB02' }} thumbColor="#1E1E1E" style={styles.switchScale} />
            <Text style={styles.toggleTxt}>Fast response</Text>
          </View>
        </ScrollView>
      </View>

      <View style={styles.metaRowTop}>
        <Text style={styles.resultCountText}>
          {services.length} {services.length === 1 ? 'service' : 'services'} found
        </Text>
        <TouchableOpacity style={styles.sortWrap} onPress={() => setActiveModal('sort')}>
          <Text style={styles.sortLabel}>
            Sort by: <Text style={styles.sortValue}>{sortBy} ⌄</Text>
          </Text>
        </TouchableOpacity>
      </View>

      {loading && !refreshing ? (
        <ActivityIndicator style={styles.loader} size="large" color="#FDCB02" />
      ) : (
        <FlatList
          data={services}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FDCB02" colors={['#FDCB02']} />}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={{ fontSize: 40, marginBottom: 10 }}>🔍</Text>
              <Text style={styles.emptyText}>No services found.</Text>
              <Text style={{ color: '#94A3B8', fontSize: 13, marginTop: 6, textAlign: 'center', marginBottom: 18 }}>
                Try clearing your filters or searching another keyword.
              </Text>
              <TouchableOpacity style={styles.resetEmptyBtn} onPress={handleResetAll}>
                <Text style={styles.resetEmptyBtnTxt}>Reset Filters</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item }) => {
            const safeImages = parseJsonArray(item.image_urls);
            const providerName = item.profiles?.display_name || item.profiles?.full_name || 'Verified Pro';
            const regionLabel = item.profiles?.service_state || item.profiles?.country || '';
            return (
              <TouchableOpacity
                style={[styles.serviceCard, item.isSponsored && styles.sponsoredCard]}
                activeOpacity={0.9}
                onPress={() => router.push({ pathname: '/service-detail', params: { id: item.id } })}
              >
                {item.isSponsored && (
                  <View style={styles.sponsoredBadge}>
                    <Text style={styles.sponsoredBadgeTxt}>SPONSORED</Text>
                  </View>
                )}

                {safeImages.length > 0 ? (
                  <Image source={{ uri: safeImages[0] }} style={styles.cardImage} />
                ) : (
                  <View style={styles.imagePlaceholder}>
                    <Text style={{ color: '#94A3B8', fontWeight: '600' }}>No Cover Photo</Text>
                  </View>
                )}

                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
                  {item.category_name && (
                    <Text style={styles.categoryChip} numberOfLines={1}>
                      {item.category_name}
                    </Text>
                  )}
                  {regionLabel ? (
                    <Text style={styles.regionChip} numberOfLines={1}>
                      📍 {regionLabel}
                    </Text>
                  ) : null}
                </View>

                <Text style={styles.serviceTitle} numberOfLines={2}>
                  {item.title}
                </Text>
                <View style={styles.metaRow}>
                  <Text style={styles.author}>
                    {item.profiles?.license_verified ? '🏅 ' : '⭐ '}
                    {item.rating || '5.0'} • {providerName}
                  </Text>
                  <Text style={styles.price}>
                    From <Text style={styles.priceNumber}>MYR {item.price_lite}</Text>
                  </Text>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      {/* Category Modal */}
      <Modal visible={activeModal === 'category'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Category</Text>
              <TouchableOpacity onPress={() => setActiveModal(null)}>
                <Text style={styles.sheetClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.sheetBody}>
              {CATEGORY_OPTIONS.map(catName => (
                <TouchableOpacity key={catName} style={styles.sheetRow} onPress={() => setTempCategory(catName)}>
                  <View style={styles.sheetRowLeft}>
                    {tempCategory === catName ? <Text style={styles.checkIcon}>✓ </Text> : <Text style={styles.checkIconInvisible}>✓ </Text>}
                    <Text style={[styles.sheetRowText, tempCategory === catName && { color: '#1E1E1E', fontWeight: '900' }]}>{catName}</Text>
                  </View>
                </TouchableOpacity>
              ))}
              <View style={{ height: 24 }} />
            </ScrollView>
            <View style={styles.stickyFooter}>
              <TouchableOpacity onPress={clearFilters}>
                <Text style={styles.clearTxt}>Clear all</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.applyBtn} onPress={applyFilters}>
                <Text style={styles.applyBtnTxt}>Apply</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Region & Provider Details Modal */}
      <Modal visible={activeModal === 'seller'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Region & Provider Details</Text>
              <TouchableOpacity onPress={() => setActiveModal(null)}>
                <Text style={styles.sheetClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.sheetBody}>
              <Text style={styles.sheetSectionTitle}>Service State / Region</Text>
              <View style={styles.gridWrap}>
                {SELLER_LOCATIONS.map(loc => {
                  const isChecked = tempLocations.includes(loc);
                  return (
                    <TouchableOpacity
                      key={loc}
                      style={styles.gridCheckboxItem}
                      onPress={() => {
                        if (isChecked) setTempLocations(tempLocations.filter(l => l !== loc));
                        else setTempLocations([...tempLocations, loc]);
                      }}
                    >
                      <View style={[styles.squareBox, isChecked && styles.squareBoxChecked]}>
                        {isChecked && <Text style={styles.squareCheckTxt}>✓</Text>}
                      </View>
                      <Text style={styles.sheetRowText}>{loc}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.dividerLight} />

              <Text style={styles.sheetSectionTitle}>Credentials & Tier</Text>
              <View style={styles.gridWrap}>
                {SELLER_LEVELS.map(level => {
                  const isChecked = tempLevels.includes(level);
                  return (
                    <TouchableOpacity
                      key={level}
                      style={styles.gridCheckboxItem}
                      onPress={() => {
                        if (isChecked) setTempLevels(tempLevels.filter(l => l !== level));
                        else setTempLevels([...tempLevels, level]);
                      }}
                    >
                      <View style={[styles.squareBox, isChecked && styles.squareBoxChecked]}>
                        {isChecked && <Text style={styles.squareCheckTxt}>✓</Text>}
                      </View>
                      <Text style={styles.sheetRowText}>{level}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.dividerLight} />

              <Text style={styles.sheetSectionTitle}>Availability</Text>
              <View style={styles.gridWrap}>
                <TouchableOpacity style={styles.gridCheckboxItem} onPress={() => setTempOnlineNow(!tempOnlineNow)}>
                  <View style={[styles.squareBox, tempOnlineNow && styles.squareBoxChecked]}>
                    {tempOnlineNow && <Text style={styles.squareCheckTxt}>✓</Text>}
                  </View>
                  <Text style={styles.sheetRowText}>Online Now</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.dividerLight} />

              <Text style={styles.sheetSectionTitle}>Spoken languages</Text>
              <View style={styles.gridWrap}>
                {SELLER_LANGUAGES.map(lang => {
                  const isChecked = tempLanguages.includes(lang);
                  return (
                    <TouchableOpacity
                      key={lang}
                      style={styles.gridCheckboxItem}
                      onPress={() => {
                        if (isChecked) setTempLanguages(tempLanguages.filter(l => l !== lang));
                        else setTempLanguages([...tempLanguages, lang]);
                      }}
                    >
                      <View style={[styles.squareBox, isChecked && styles.squareBoxChecked]}>
                        {isChecked && <Text style={styles.squareCheckTxt}>✓</Text>}
                      </View>
                      <Text style={styles.sheetRowText}>{lang}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={{ height: 30 }} />
            </ScrollView>
            <View style={styles.stickyFooter}>
              <TouchableOpacity onPress={clearFilters}>
                <Text style={styles.clearTxt}>Clear all</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.applyBtn} onPress={applyFilters}>
                <Text style={styles.applyBtnTxt}>Apply</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Budget Modal */}
      <Modal visible={activeModal === 'budget'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { maxHeight: 300 }]}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Budget</Text>
              <TouchableOpacity onPress={() => setActiveModal(null)}>
                <Text style={styles.sheetClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.sheetBody}>
              <Text style={styles.upToLabel}>Maximum starting price</Text>
              <View style={styles.budgetInputWrap}>
                <Text style={styles.budgetPrefix}>MYR</Text>
                <TextInput style={styles.budgetInput} keyboardType="numeric" placeholder="e.g. 150" placeholderTextColor="#94A3B8" value={tempBudget} onChangeText={setTempBudget} />
              </View>
            </View>
            <View style={styles.stickyFooter}>
              <TouchableOpacity onPress={clearFilters}>
                <Text style={styles.clearTxt}>Clear all</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.applyBtn} onPress={applyFilters}>
                <Text style={styles.applyBtnTxt}>Apply</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Delivery Modal */}
      <Modal visible={activeModal === 'delivery'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Completion / Delivery time</Text>
              <TouchableOpacity onPress={() => setActiveModal(null)}>
                <Text style={styles.sheetClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.sheetBody}>
              {[
                { label: 'Same day / 24H', val: 1 },
                { label: 'Up to 3 days', val: 3 },
                { label: 'Up to 7 days', val: 7 },
                { label: 'Anytime', val: null },
              ].map(opt => (
                <TouchableOpacity key={opt.label} style={styles.radioRow} onPress={() => setTempDelivery(opt.val)}>
                  <View style={[styles.radioCircle, tempDelivery === opt.val && styles.radioCircleActive]}>
                    {tempDelivery === opt.val && <View style={styles.radioInner} />}
                  </View>
                  <Text style={styles.sheetRowText}>{opt.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <View style={styles.stickyFooter}>
              <TouchableOpacity onPress={clearFilters}>
                <Text style={styles.clearTxt}>Clear all</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.applyBtn} onPress={applyFilters}>
                <Text style={styles.applyBtnTxt}>Apply</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Sort Modal */}
      <Modal visible={activeModal === 'sort'} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { maxHeight: 350 }]}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Sort by</Text>
              <TouchableOpacity onPress={() => setActiveModal(null)}>
                <Text style={styles.sheetClose}>✕</Text>
              </TouchableOpacity>
            </View>
            {['Relevance', 'Newest', 'Lowest Price', 'Highest Rating'].map(opt => (
              <TouchableOpacity
                key={opt}
                style={styles.radioRow}
                onPress={() => {
                  setSortBy(opt as any);
                  setActiveModal(null);
                }}
              >
                <View style={[styles.radioCircle, sortBy === opt && styles.radioCircleActive]}>
                  {sortBy === opt && <View style={styles.radioInner} />}
                </View>
                <Text style={styles.sheetRowText}>{opt}</Text>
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
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 15, paddingVertical: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  backBtn: { paddingRight: 15 },
  backText: { fontSize: 24, color: '#111111', fontWeight: '500', marginTop: -4 },
  searchBox: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: '#F1F5F9', borderRadius: 8, paddingHorizontal: 12, height: 42, borderWidth: 1, borderColor: '#E2E8F0' },
  searchInput: { flex: 1, fontSize: 14, color: '#1E293B', ...webNoOutline },

  filterSection: { backgroundColor: '#FFF', borderBottomWidth: 1, borderColor: '#E2E8F0', paddingVertical: 12 },
  filterScroll: { paddingHorizontal: 15, alignItems: 'center', gap: 10 },
  filterBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 6, borderWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#FFF' },
  filterBtnActive: { borderColor: '#FDCB02', backgroundColor: '#FEFCE8' },
  filterBtnTxt: { fontSize: 14, fontWeight: '700', color: '#1E293B' },
  filterBtnChevron: { fontSize: 12, fontWeight: '700', color: '#64748B', marginLeft: 4, marginTop: 2 },

  verticalDivider: { width: 1, height: 24, backgroundColor: '#E2E8F0', marginHorizontal: 5 },

  toggleItem: { flexDirection: 'row', alignItems: 'center', marginLeft: 5 },
  switchScale: { transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }], marginRight: 4 },
  toggleTxt: { fontSize: 14, fontWeight: '600', color: '#475569' },

  metaRowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8, backgroundColor: '#FFF' },
  resultCountText: { fontSize: 13, fontWeight: '600', color: '#64748B' },
  sortWrap: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
  sortLabel: { fontSize: 14, color: '#64748B', fontWeight: '500' },
  sortValue: { fontSize: 14, color: '#111', fontWeight: '800' },

  listContent: { padding: 20, paddingBottom: 120 },
  serviceCard: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: '#E2E8F0', position: 'relative' },
  sponsoredCard: { borderColor: '#FDCB02', borderWidth: 2, backgroundColor: '#FFFDF5' },
  sponsoredBadge: { position: 'absolute', top: 24, left: 24, backgroundColor: '#1E1E1E', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 6, zIndex: 5, borderWidth: 1, borderColor: '#FDCB02' },
  sponsoredBadgeTxt: { fontSize: 9, fontWeight: '900', color: '#FDCB02', letterSpacing: 0.5 },
  cardImage: { width: '100%', height: 160, borderRadius: 8, marginBottom: 12, backgroundColor: '#F1F5F9' },
  imagePlaceholder: { height: 160, backgroundColor: '#F1F5F9', borderRadius: 8, marginBottom: 12, justifyContent: 'center', alignItems: 'center' },
  categoryChip: { alignSelf: 'flex-start', backgroundColor: '#FEF9C3', color: '#854D0E', fontSize: 11, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, overflow: 'hidden' },
  regionChip: { alignSelf: 'flex-start', backgroundColor: '#F1F5F9', color: '#334155', fontSize: 11, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, overflow: 'hidden' },
  serviceTitle: { fontSize: 16, fontWeight: '700', color: '#111111', marginBottom: 8, lineHeight: 22 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  author: { fontSize: 13, color: '#666666', fontWeight: '500' },
  price: { fontSize: 12, color: '#94A3B8', textTransform: 'uppercase', fontWeight: '800' },
  priceNumber: { fontSize: 18, fontWeight: '900', color: '#111111' },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 60 },
  emptyText: { fontSize: 16, fontWeight: '700', color: '#1E293B' },
  resetEmptyBtn: { backgroundColor: '#FDCB02', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8 },
  resetEmptyBtnTxt: { fontSize: 13, fontWeight: '900', color: '#1E1E1E' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: '#FFF', borderTopLeftRadius: 16, borderTopRightRadius: 16, maxHeight: '85%' },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderColor: '#F1F5F9' },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: '#111' },
  sheetClose: { fontSize: 20, color: '#64748B' },
  sheetBody: { padding: 20 },

  sheetRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F8FAFC' },
  sheetRowLeft: { flexDirection: 'row', alignItems: 'center' },
  checkIcon: { fontSize: 16, fontWeight: '900', color: '#1E1E1E', width: 24 },
  checkIconInvisible: { fontSize: 16, color: 'transparent', width: 24 },
  sheetRowText: { fontSize: 14, fontWeight: '700', color: '#1E293B' },

  sheetSectionTitle: { fontSize: 15, fontWeight: '800', color: '#111', marginBottom: 15 },
  dividerLight: { height: 1, backgroundColor: '#F1F5F9', marginVertical: 24 },

  gridWrap: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 18, columnGap: 10 },
  gridCheckboxItem: { flexDirection: 'row', alignItems: 'center', width: '48%' },
  squareBox: { width: 22, height: 22, borderRadius: 4, borderWidth: 1, borderColor: '#CBD5E1', marginRight: 10, justifyContent: 'center', alignItems: 'center' },
  squareBoxChecked: { backgroundColor: '#FDCB02', borderColor: '#FDCB02' },
  squareCheckTxt: { color: '#1E1E1E', fontSize: 14, fontWeight: '900', marginTop: -2 },

  upToLabel: { fontSize: 14, fontWeight: '600', color: '#64748B', marginBottom: 8 },
  budgetInputWrap: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, paddingHorizontal: 15 },
  budgetPrefix: { fontSize: 16, fontWeight: '700', color: '#94A3B8', marginRight: 10 },
  budgetInput: { flex: 1, paddingVertical: 15, fontSize: 16, color: '#111', fontWeight: '700', ...webNoOutline },

  radioRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, paddingHorizontal: 20, borderBottomWidth: 1, borderColor: '#F8FAFC' },
  radioCircle: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: '#CBD5E1', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  radioCircleActive: { borderColor: '#1E1E1E' },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#FDCB02' },

  stickyFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderTopWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#FFF' },
  clearTxt: { fontSize: 15, fontWeight: '700', color: '#64748B' },
  applyBtn: { backgroundColor: '#FDCB02', paddingVertical: 14, paddingHorizontal: 30, borderRadius: 8 },
  applyBtnTxt: { color: '#1E1E1E', fontSize: 15, fontWeight: '900' },
});