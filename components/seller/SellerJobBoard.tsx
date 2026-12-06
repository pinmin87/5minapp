import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from '../../lib/supabase';
import { UrgentLeadDirectPushList } from '../ads/AdPlacements';

const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const formatJobTableDate = (ds: string) => {
  if (!ds) return '';
  const d = new Date(ds);
  return `${monthNames[d.getMonth()].substring(0, 3)} ${d.getDate()}, ${d.getFullYear()}`;
};

const MOCK_ALL_JOBS_TESTING = [
  {
    id: 'job-001',
    title: 'Home Aircond Chemical Cleaning (3 Units) - Skudai',
    category: 'Home Services & Cleaning',
    jobType: 'One-time',
    budgetPrefs: { type: 'Fixed price', fixed: '360', date: '18 Dec 2026' },
    created_at: '2026-12-01T12:00:00Z',
  },
  {
    id: 'job-002',
    title: '3-Ton Lorry House Moving Service - JB to KL',
    category: 'Moving & Logistics',
    jobType: 'One-time',
    budgetPrefs: { type: 'Fixed price', fixed: '850', date: '25 Dec 2026' },
    created_at: '2026-12-02T12:00:00Z',
  },
  {
    id: 'job-003',
    title: 'Ongoing Social Media Management (TikTok & IG)',
    category: 'Design, Marketing & Creative',
    jobType: 'Ongoing',
    budgetPrefs: { type: 'Hourly rate', hourlyFrom: '25', hourlyTo: '50', date: 'Flexible' },
    created_at: '2026-12-03T12:00:00Z',
  },
];

const STANDARD_FULL_CATEGORIES = [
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

export default function SellerJobBoard({ setActiveView, showCustomAlert }: any) {
  const [isPremium, setIsPremium] = useState(false);
  const [checkingSub, setCheckingSub] = useState(true);
  const [jobs] = useState<any[]>(MOCK_ALL_JOBS_TESTING);
  const [urgentAds, setUrgentAds] = useState<any[]>([]);

  const [categories, setCategories] = useState<string[]>(['All Categories']);
  const [selectedCategory, setSelectedCategory] = useState<string>('All Categories');
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);

  const scrollViewRef = useRef<ScrollView>(null);
  const [scrollX, setScrollX] = useState(0);

  const handleScroll = (event: any) => {
    setScrollX(event.nativeEvent.contentOffset.x);
  };

  const scrollBy = (offset: number) => {
    scrollViewRef.current?.scrollTo({ x: scrollX + offset, animated: true });
  };

  useEffect(() => {
    const fetchBoardSyncData = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user?.id) {
          const { data: prof } = await supabase
            .from('profiles')
            .select('is_subscribed')
            .eq('id', session.user.id)
            .maybeSingle();
          setIsPremium(!!prof?.is_subscribed);
        }

        const { data: adsData } = await supabase
          .from('active_ads')
          .select('*')
          .eq('ad_slot', 'urgent_lead')
          .eq('is_active', true)
          .order('created_at', { ascending: false });
        setUrgentAds(adsData || []);
      } catch (err) {
        console.error('Job board sync error:', err);
      } finally {
        setCheckingSub(false);
      }

      try {
        const { data: allCats, error } = await supabase
          .from('categories')
          .select('title')
          .order('title', { ascending: true });

        if (!error && allCats && allCats.length > 0) {
          const fetchedCats = allCats.map((c: any) => c.title).filter(Boolean);
          const uniqueCats = Array.from(new Set(fetchedCats));
          setCategories(['All Categories', ...(uniqueCats as string[])]);
        } else {
          setCategories(STANDARD_FULL_CATEGORIES);
        }
      } catch {
        setCategories(STANDARD_FULL_CATEGORIES);
      } finally {
        setIsLoadingCategories(false);
      }
    };

    fetchBoardSyncData();
  }, []);

  const filteredJobs = selectedCategory === 'All Categories'
    ? jobs
    : jobs.filter((job) => job.category === selectedCategory);

  if (checkingSub) {
    return (
      <View style={{ paddingVertical: 50, alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#FDCB02" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.flexScroll} contentContainerStyle={styles.scrollSettings} showsVerticalScrollIndicator={false}>
      <TouchableOpacity style={styles.innerBackBtn} onPress={() => setActiveView('menu')}>
        <Text style={styles.innerBackTxt}>← Back to Menu</Text>
      </TouchableOpacity>

      <View style={styles.headerRow}>
        <Text style={styles.acctMainTitle}>Job Listing (Leads)</Text>
        {isPremium && (
          <View style={styles.proBadge}><Text style={styles.proBadgeTxt}>PRO ACTIVE</Text></View>
        )}
      </View>

      {!isPremium ? (
        <View style={styles.paywallContainer}>
          <Text style={styles.paywallIcon}>🔒</Text>
          <Text style={styles.paywallTitle}>Unlock the Job Board</Text>
          <Text style={styles.paywallDesc}>
            Free providers can only receive direct invitations from buyers. Upgrade to a Pro Subscription to unlock the full Job Board, browse requests across all categories, and send proactive offers.
          </Text>
          <TouchableOpacity
            style={styles.paywallBtn}
            onPress={() => router.push('/upgrade-pro')}
          >
            <Text style={styles.paywallBtnTxt}>Upgrade to Pro Plan</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.boardContainer}>
          {/* 第 4 号广告位：Urgent Job Lead Direct Push 置顶列表 */}
          <UrgentLeadDirectPushList ads={urgentAds} />

          <View style={styles.categoryWrapper}>
            <TouchableOpacity
              style={[styles.scrollArrow, scrollX <= 0 && { opacity: 0.3 }]}
              onPress={() => scrollBy(-300)}
              disabled={scrollX <= 0}
            >
              <Text style={styles.scrollArrowTxt}>{'〈'}</Text>
            </TouchableOpacity>

            <ScrollView
              ref={scrollViewRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              onScroll={handleScroll}
              scrollEventThrottle={16}
              style={styles.categoryScrollView}
              contentContainerStyle={{ paddingRight: 20, alignItems: 'center' }}
            >
              {isLoadingCategories ? (
                <ActivityIndicator size="small" color="#FDCB02" style={{ marginLeft: 10 }} />
              ) : (
                categories.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.categoryChip, selectedCategory === cat && styles.categoryChipActive]}
                    onPress={() => setSelectedCategory(cat)}
                  >
                    <Text style={[styles.categoryChipTxt, selectedCategory === cat && styles.categoryChipTxtActive]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>

            <TouchableOpacity
              style={styles.scrollArrow}
              onPress={() => scrollBy(300)}
            >
              <Text style={styles.scrollArrowTxt}>{'〉'}</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.jobsListHeaderTxt}>Showing {filteredJobs.length} buyer requests matching your criteria</Text>

          {filteredJobs.length === 0 ? (
            <View style={styles.emptyCategoryState}>
              <Text style={{ fontSize: 40, marginBottom: 10 }}>⚡️</Text>
              <Text style={styles.emptyCategoryTitle}>No jobs in this category yet</Text>
              <Text style={styles.emptyCategoryDesc}>Try selecting a different category or check back later.</Text>
            </View>
          ) : (
            filteredJobs.map((job) => (
              <View key={job.id} style={styles.sellerJobCard}>
                <View style={styles.jobInfoCol}>
                  <View style={styles.jobCatBadgeRow}>
                    <View style={styles.jobCatBadge}><Text style={styles.jobCatBadgeTxt}>{job.category}</Text></View>
                    <Text style={styles.sellerJobTitle} numberOfLines={1}>{job.title}</Text>
                  </View>
                  <Text style={styles.sellerJobMeta}>
                    {job.jobType} Task  •  {job.budgetPrefs.type === 'Fixed price' ? `Up to MYR ${job.budgetPrefs.fixed}` : `MYR ${job.budgetPrefs.hourlyFrom}-${job.budgetPrefs.hourlyTo}/hr`}  •  Posted {formatJobTableDate(job.created_at)}
                  </Text>
                  <Text style={styles.sellerJobDesc} numberOfLines={2}>
                    Looking for a qualified provider to assist with this requirement. Please review the details and submit your tailored offer.
                  </Text>
                </View>
                <View style={styles.sellerJobActionCol}>
                  <TouchableOpacity
                    style={styles.sellerSubmitOfferBtn}
                    onPress={() => showCustomAlert('Submit Offer', `Offer prepared for: ${job.title}`, true)}
                  >
                    <Text style={styles.sellerSubmitOfferBtnTxt}>Send Offer</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flexScroll: { flex: 1, width: '100%' },
  scrollSettings: { flexGrow: 1, paddingBottom: 150, paddingHorizontal: 0 },
  innerBackBtn: { paddingVertical: 15, marginBottom: 15, borderBottomWidth: 1, borderColor: '#F1F5F9', alignSelf: 'flex-start', width: '100%' },
  innerBackTxt: { fontSize: 15, fontWeight: '800', color: '#111' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  acctMainTitle: { fontSize: 28, fontWeight: '900', color: '#1E293B', marginBottom: 4 },

  paywallContainer: { flex: 1, backgroundColor: '#FFF', borderRadius: 16, padding: 40, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#E2E8F0', borderStyle: 'dashed', marginTop: 10, minHeight: 400 },
  paywallIcon: { fontSize: 60, marginBottom: 20 },
  paywallTitle: { fontSize: 24, fontWeight: '900', color: '#1E293B', marginBottom: 12, textAlign: 'center' },
  paywallDesc: { fontSize: 15, color: '#64748B', textAlign: 'center', lineHeight: 24, maxWidth: 500, marginBottom: 30 },
  paywallBtn: { backgroundColor: '#FDCB02', paddingVertical: 14, paddingHorizontal: 32, borderRadius: 8 },
  paywallBtnTxt: { color: '#1E1E1E', fontSize: 15, fontWeight: '900' },
  proBadge: { backgroundColor: '#1E1E1E', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 6, borderWidth: 1, borderColor: '#FDCB02' },
  proBadgeTxt: { color: '#FDCB02', fontSize: 10, fontWeight: '900', letterSpacing: 1 },

  boardContainer: { gap: 15, paddingBottom: 50 },

  categoryWrapper: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, borderBottomWidth: 1, borderColor: '#F1F5F9', paddingBottom: 15 },
  categoryScrollView: { flex: 1 },
  scrollArrow: { paddingHorizontal: 12, paddingVertical: 6, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF', zIndex: 10 },
  scrollArrowTxt: { fontSize: 18, fontWeight: 'bold', color: '#94A3B8' },

  categoryChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#FFF', marginRight: 10 },
  categoryChipActive: { backgroundColor: '#FDCB02', borderColor: '#1E1E1E' },
  categoryChipTxt: { fontSize: 13, fontWeight: '700', color: '#64748B' },
  categoryChipTxtActive: { color: '#1E1E1E', fontWeight: '900' },
  emptyCategoryState: { padding: 50, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F8FAFC', borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', borderStyle: 'dashed', marginTop: 20 },
  emptyCategoryTitle: { fontSize: 16, fontWeight: '800', color: '#1E293B', marginBottom: 6 },
  emptyCategoryDesc: { fontSize: 13, color: '#64748B' },

  jobsListHeaderTxt: { fontSize: 14, color: '#64748B', marginBottom: 5 },
  sellerJobCard: { backgroundColor: '#FFF', borderRadius: 12, padding: 24, borderWidth: 1, borderColor: '#E2E8F0', flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  jobInfoCol: { flex: 1, paddingRight: 20 },
  jobCatBadgeRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  jobCatBadge: { backgroundColor: '#FEF9C3', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4, marginRight: 10 },
  jobCatBadgeTxt: { fontSize: 10, fontWeight: '800', color: '#854D0E', letterSpacing: 0.5 },
  sellerJobTitle: { fontSize: 18, fontWeight: '900', color: '#1E293B', flexShrink: 1 },
  sellerJobMeta: { fontSize: 13, color: '#D97706', fontWeight: '800', marginBottom: 12 },
  sellerJobDesc: { fontSize: 14, color: '#475569', lineHeight: 22, maxWidth: 600 },
  sellerJobActionCol: { justifyContent: 'center', alignItems: 'flex-end', height: '100%' },
  sellerSubmitOfferBtn: { backgroundColor: '#FDCB02', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 8 },
  sellerSubmitOfferBtnTxt: { color: '#1E1E1E', fontSize: 13, fontWeight: '900' },
});