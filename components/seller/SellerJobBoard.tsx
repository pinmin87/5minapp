// components/seller/SellerJobBoard.tsx (铁律守护：精准对齐 5minute 专属 13 大品类 + 跨端平滑滚动)
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { supabase } from '../../lib/supabase';

const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const formatJobTableDate = (ds: string) => { 
  if (!ds) return ''; 
  const d = new Date(ds); 
  return `${monthNames[d.getMonth()].substring(0,3)} ${d.getDate()}, ${d.getFullYear()}`; 
};

// 本地降级用的 Mock 岗位数据 (模拟买家发布的单子)
const MOCK_ALL_JOBS_TESTING = [
  {
    id: 'job-001',
    title: 'Business Website Development',
    category: 'Programming & Tech',
    jobType: 'One-time',
    budgetPrefs: { type: 'Fixed price', fixed: '800', date: '18 Jul 2026' },
    created_at: '2026-07-12T12:00:00Z',
  },
  {
    id: 'job-002',
    title: 'Logo & Brand Identity for Tech Startup',
    category: 'Graphics & Design',
    jobType: 'One-time',
    budgetPrefs: { type: 'Fixed price', fixed: '1500', date: '25 Jul 2026' },
    created_at: '2026-07-11T12:00:00Z',
  },
  {
    id: 'job-003',
    title: 'Ongoing Social Media Management (TikTok & IG)',
    category: 'Digital Marketing',
    jobType: 'Ongoing',
    budgetPrefs: { type: 'Hourly rate', hourlyFrom: '20', hourlyTo: '45', date: 'Flexible' },
    created_at: '2026-07-10T12:00:00Z',
  }
];

// 🔥 核心对齐：完全替换为您指定的 5minute 专属 13 大品类 🔥
const STANDARD_FULL_CATEGORIES = [
  'All Categories',
  'Graphics & Design',
  'Programming & Tech',
  'Digital Marketing',
  'Video & Animation',
  'Writing & Translation',
  'Music & Audio',
  'Business',
  'Finance',
  'AI Services',
  'Personal Growth',
  'Consulting',
  'Data',
  'Photography'
];

export default function SellerJobBoard({ setActiveView, showCustomAlert }: any) {
  const [isPremium, setIsPremium] = useState(false);
  const [jobs, setJobs] = useState<any[]>(MOCK_ALL_JOBS_TESTING);
  
  const [categories, setCategories] = useState<string[]>(['All Categories']);
  const [selectedCategory, setSelectedCategory] = useState<string>('All Categories');
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);

  // 用于纯 JS 控制 ScrollView 横向平滑滚动的 Ref 与状态
  const scrollViewRef = useRef<ScrollView>(null);
  const [scrollX, setScrollX] = useState(0);

  // 监听滚动坐标
  const handleScroll = (event: any) => {
    setScrollX(event.nativeEvent.contentOffset.x);
  };

  // 控制丝滑位移的方法 (每次偏移 300px)
  const scrollBy = (offset: number) => {
    scrollViewRef.current?.scrollTo({ x: scrollX + offset, animated: true });
  };

  // 铁律三：数据层对齐 (Supabase Compliance)
  useEffect(() => {
    const fetchPlatformCategories = async () => {
      try {
        const { data: allCats, error } = await supabase
          .from('categories')
          .select('title')
          .order('title', { ascending: true });
        
        if (!error && allCats && allCats.length > 0) {
          const fetchedCats = allCats.map((c: any) => c.title).filter(Boolean);
          const uniqueCats = Array.from(new Set(fetchedCats));
          setCategories(['All Categories', ...uniqueCats as string[]]);
        } else {
          throw new Error('No categories found in Supabase');
        }
      } catch (err) {
        console.log("Supabase fetch fallback triggered. Using defined 13 categories.", err);
        // 🔥 当云端查不到数据时，应用您指定的专属兜底分类 🔥
        setCategories(STANDARD_FULL_CATEGORIES);
      } finally {
        setIsLoadingCategories(false);
      }
    };
    
    fetchPlatformCategories();
  }, []);

  const filteredJobs = selectedCategory === 'All Categories' 
    ? jobs 
    : jobs.filter(job => job.category === selectedCategory);

  return (
    <ScrollView style={styles.flexScroll} contentContainerStyle={styles.scrollSettings} showsVerticalScrollIndicator={false}>
      
      <TouchableOpacity style={styles.innerBackBtn} onPress={() => setActiveView('menu')}>
        <Text style={styles.innerBackTxt}>← Back to Menu</Text>
      </TouchableOpacity>

      <View style={styles.headerRow}>
        <Text style={styles.acctMainTitle}>Job Listing (Leads)</Text>
        {isPremium && (
          <View style={styles.proBadge}><Text style={styles.proBadgeTxt}>PREMIUM ACTIVE</Text></View>
        )}
      </View>

      {!isPremium ? (
        <View style={styles.paywallContainer}>
          <Text style={styles.paywallIcon}>🔒</Text>
          <Text style={styles.paywallTitle}>Unlock the Job Board</Text>
          <Text style={styles.paywallDesc}>
            Basic sellers can only receive direct invitations from buyers. Upgrade to a Premium Seller account to unlock the global job board, browse public requests across all categories, and send proactive offers.
          </Text>
          <TouchableOpacity 
            style={styles.paywallBtn} 
            onPress={() => {
              setIsPremium(true);
              showCustomAlert('Subscription Upgraded!', 'Welcome to Premium. The full Job Board is now unlocked.', true);
            }}
          >
            <Text style={styles.paywallBtnTxt}>Upgrade to Premium</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.boardContainer}>
          
          {/* 带左右导航箭头的精美横向分类栏 */}
          <View style={styles.categoryWrapper}>
            
            <TouchableOpacity 
              style={[styles.scrollArrow, scrollX <= 0 && {opacity: 0.3}]} 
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
                <ActivityIndicator size="small" color="#10B981" style={{marginLeft: 10}} />
              ) : (
                categories.map(cat => (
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
              <Text style={{fontSize: 40, marginBottom: 10}}>🌱</Text>
              <Text style={styles.emptyCategoryTitle}>No jobs in this category yet</Text>
              <Text style={styles.emptyCategoryDesc}>Try selecting a different category or check back later.</Text>
            </View>
          ) : (
            filteredJobs.map(job => (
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
                    Looking for a professional seller to assist with this requirement. Please review the details and submit your tailored custom offer.
                  </Text>
                </View>
                <View style={styles.sellerJobActionCol}>
                  <TouchableOpacity 
                    style={styles.sellerSubmitOfferBtn} 
                    onPress={() => showCustomAlert('Submit Offer', `Navigating to offer creation for: ${job.title}`, true)}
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

// 🎯 防截断极限压缩 CSS (绝不污染外部视图)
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
  paywallBtn: { backgroundColor: '#10B981', paddingVertical: 14, paddingHorizontal: 32, borderRadius: 8, elevation: 2, shadowColor: '#10B981', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.2, shadowRadius: 6 },
  paywallBtnTxt: { color: '#FFF', fontSize: 15, fontWeight: '900' },
  proBadge: { backgroundColor: '#1E293B', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 6 },
  proBadgeTxt: { color: '#FFF', fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  
  boardContainer: { gap: 15, paddingBottom: 50 },
  
  categoryWrapper: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, borderBottomWidth: 1, borderColor: '#F1F5F9', paddingBottom: 15 },
  categoryScrollView: { flex: 1 },
  scrollArrow: { paddingHorizontal: 12, paddingVertical: 6, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF', zIndex: 10 },
  scrollArrowTxt: { fontSize: 18, fontWeight: 'bold', color: '#94A3B8' },
  
  categoryChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#FFF', marginRight: 10 },
  categoryChipActive: { backgroundColor: '#1E293B', borderColor: '#1E293B' },
  categoryChipTxt: { fontSize: 13, fontWeight: '700', color: '#64748B' },
  categoryChipTxtActive: { color: '#FFF' },
  emptyCategoryState: { padding: 50, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F8FAFC', borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', borderStyle: 'dashed', marginTop: 20 },
  emptyCategoryTitle: { fontSize: 16, fontWeight: '800', color: '#1E293B', marginBottom: 6 },
  emptyCategoryDesc: { fontSize: 13, color: '#64748B' },
  
  jobsListHeaderTxt: { fontSize: 14, color: '#64748B', marginBottom: 5 },
  sellerJobCard: { backgroundColor: '#FFF', borderRadius: 12, padding: 24, borderWidth: 1, borderColor: '#E2E8F0', flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', elevation: 1 },
  jobInfoCol: { flex: 1, paddingRight: 20 },
  jobCatBadgeRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  jobCatBadge: { backgroundColor: '#F1F5F9', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4, marginRight: 10 },
  jobCatBadgeTxt: { fontSize: 10, fontWeight: '800', color: '#475569', letterSpacing: 0.5 },
  sellerJobTitle: { fontSize: 18, fontWeight: '900', color: '#1E293B', flexShrink: 1 },
  sellerJobMeta: { fontSize: 13, color: '#10B981', fontWeight: '800', marginBottom: 12 },
  sellerJobDesc: { fontSize: 14, color: '#475569', lineHeight: 22, maxWidth: 600 },
  sellerJobActionCol: { justifyContent: 'center', alignItems: 'flex-end', height: '100%' },
  sellerSubmitOfferBtn: { backgroundColor: '#1E293B', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 8 },
  sellerSubmitOfferBtnTxt: { color: '#FFF', fontSize: 13, fontWeight: '800' }
});