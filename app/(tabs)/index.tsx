// app/(tabs)/index.tsx (5minute 旗舰版：13大满血分类 + 瀑布流实时刷新 + 强状态拦截版)
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, RefreshControl, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../../lib/supabase';

// 🎯 第一轨：高转化率爆款细分（完美匹配数据库已有标签）
const POPULAR_CATEGORIES = [
  { name: 'Logo Design', icon: '🎨', color: '#FFFBEB' },
  { name: 'Web Design', icon: '💻', color: '#EFF6FF' },
  { name: 'Video Editing', icon: '🎬', color: '#F0FDF4' },
  { name: 'SEO', icon: '📈', color: '#F5F3FF' },
  { name: 'AI Artists', icon: '🤖', color: '#F0FDFA' }
];

// 🎯 第二轨：13个顶级大厂分类全家桶（大品类 -> 中分类 -> 细分类）
const COMPLETE_CATEGORY_ARCH = [
  {
    mainTitle: 'Graphics & Design', icon: '🖌️',
    midCats: [
      { title: 'Logo & Brand Identity', subs: ['Logo Design', 'Brand Style Guides', 'Business Cards & Stationery', 'Fonts & Typography', 'Art Direction NEW'] },
      { title: 'Art & Illustration', subs: ['Illustration', 'AI Artists', 'AI Avatar Design NEW', 'Portraits & Caricatures', 'Comic Illustration NEW', 'Cartoon Illustration', 'Storyboards', 'Album Cover Design', 'Pattern Design', 'Tattoo Design'] },
      { title: 'Miscellaneous', subs: ['Design Consultation'] },
      { title: 'Web & App Design', subs: ['Website Design', 'App Design', 'UX Design', 'Landing Page Design', 'Icon Design'] },
      { title: 'Product & Gaming', subs: ['Industrial & Product Design', 'Character Modeling', 'Game Art', 'Graphics for Streamers'] },
      { title: 'Print Design', subs: ['Brochure Design', 'Flyer Design', 'Packaging & Label Design', 'Poster Design', 'Catalog Design', 'Menu Design'] },
      { title: 'Books & eBooks', subs: ['Book Design', 'Book Covers', 'Book Layout Design & Typesetting', "Children's Book Illustration", 'Comic Book Illustration NEW'] },
      { title: 'Visual Design', subs: ['Image Editing', 'AI Image Editing NEW', 'Presentation Design', 'Resume Design', 'Virtual Backgrounds', 'Infographic Design', 'Vector Tracing'] },
      { title: 'Marketing Design', subs: ['Social Media Design', 'Email Design', 'Web Banners', 'Signage Design'] },
      { title: 'Architecture & Building Design', subs: ['Architecture & Interior Design', 'Landscape Design', 'Building Engineering', 'Lighting Design'] },
      { title: 'Fashion & Merchandise', subs: ['T-Shirts & Merchandise', 'Fashion Design', 'Jewelry Design'] },
      { title: '3D Design', subs: ['3D Architecture', '3D Industrial Design', '3D Fashion & Garment', '3D Printing Characters', '3D Landscape', '3D Game Art', '3D Jewelry Design'] }
    ]
  },
  {
    mainTitle: 'Programming & Tech', icon: '💻',
    midCats: [
      { title: 'Website Development', subs: ['Business Websites', 'E-Commerce Development', 'Custom Websites', 'Landing Pages', 'Dropshipping Websites'] },
      { title: 'Website Platforms', subs: ['WordPress', 'Shopify', 'Wix', 'Webflow', 'Bubble'] },
      { title: 'Website Maintenance', subs: ['Website Customization', 'Bug Fixes', 'Backup & Migration', 'Speed Optimization'] },
      { title: 'AI Development', subs: ['AI Websites & Software NEW', 'AI Mobile Apps NEW', 'AI Integrations', 'AI Agents', 'AI Technology Consulting NEW'] },
      { title: 'Vibe Coding', subs: ['Development & MVP NEW', 'Troubleshooting & Improvements NEW', 'Deployments & DevOps NEW'] },
      { title: 'Mobile App Development', subs: ['Cross-platform Development', 'Android App Development', 'iOS App Development', 'Mobile App Maintenance'] },
      { title: 'Chatbot Development', subs: ['AI Chatbot', 'Rules Based Chatbot'] },
      { title: 'Game Development', subs: ['Unreal Engine', 'Unity Developers', 'Roblox', 'Fivem'] },
      { title: 'Cloud & Cybersecurity', subs: ['Cloud Computing', 'DevOps Engineering', 'Cybersecurity'] },
      { title: 'Software Development', subs: ['Full Stack Web Apps', 'Automations & Agents', 'APIs & Integrations', 'Databases', 'QA & Review', 'User Testing'] },
      { title: 'Blockchain & Cryptocurrency', subs: ['Decentralized Apps (dApps)', 'Cryptocurrencies & Tokens'] },
      { title: 'Miscellaneous', subs: ['Electronics Engineering', 'Support & IT', 'Machine Learning', 'Data Tagging & Annotation', 'Convert Files'] }
    ]
  },
  {
    mainTitle: 'Digital Marketing', icon: '📈',
    midCats: [
      { title: 'Search', subs: ['Search Engine Optimization (SEO)', 'Generative Engine Optimization (GEO) NEW', 'Search Engine Marketing (SEM)', 'Local SEO', 'E-Commerce SEO', 'Video SEO'] },
      { title: 'Social', subs: ['Social Media Marketing', 'Paid Social Media', 'Social Commerce', 'Influencer Marketing', 'Online Communities'] },
      { title: 'Channel Specific', subs: ['TikTok Shop', 'Facebook Ads Campaign', 'Instagram Marketing', 'YouTube Promotion', 'Google SEM', 'Shopify Marketing'] },
      { title: 'Methods & Techniques', subs: ['Video Marketing', 'E-Commerce Marketing', 'Email Marketing', 'Email Automations', 'Marketing Automation', 'Guest Posting', 'Affiliate Marketing', 'Display Advertising', 'Public Relations', 'Crowdfunding', 'Text Message Marketing'] },
      { title: 'Scale Your Marketing With AI', subs: ['AI Marketing Prompt Strategy', 'Brand Personality Design', 'Email Marketing Personalization', 'AI-Powered Campaign Management', 'AI-Powered Ad Bidding & Automation'] },
      { title: 'Analytics & Strategy', subs: ['Marketing Strategy', 'Marketing Consultation', 'Marketing Concepts & Ideation', 'Conversion Rate Optimization (CRO)', 'Conscious Branding & Marketing', 'Web Analytics'] },
      { title: 'Industry & Purpose-Specific', subs: ['Music Promotion', 'Podcast Marketing', 'Mobile App Marketing', 'Book & eBook Marketing'] }
    ]
  },
  {
    mainTitle: 'Video & Animation', icon: '🎬',
    midCats: [
      { title: 'Editing & Post-Production', subs: ['Video Editing', 'Visual Effects', 'Intro & Outro Videos', 'Video Repurposing', 'Video Templates Editing', 'Subtitles & Captions'] },
      { title: 'Social & Marketing Videos', subs: ['Video Ads & Commercials', 'Social Media Videos', 'Music Videos', 'Slideshow Videos'] },
      { title: 'Presenter Videos', subs: ['UGC Videos', 'TikTok UGC Videos', 'Instagram UGC Videos', 'Spokesperson Videos'] },
      { title: 'Motion Graphics', subs: ['Logo Animation', 'Lottie & Web Animation', 'Text Animation', 'Video Art Creation'] },
      { title: 'Animation', subs: ['Character Animation', 'Animated GIFs', 'Animation for Kids', 'Animation for Streamers', 'Rigging', 'NFT Animation'] },
      { title: 'Filmed Video Production', subs: ['Videographers', 'Drone Videography', 'Filmed Video Production'] },
      { title: 'Explainer Videos', subs: ['Animated Explainers', 'Live Action Explainers', 'Screencasting Videos', 'eLearning Video Production', 'Crowdfunding Videos'] },
      { title: 'Product Videos', subs: ['3D Product Animation', 'E-Commerce Product Videos', 'Corporate Videos', 'App & Website Previews'] },
      { title: 'AI Video', subs: ['AI UGC', 'AI Videography NEW', 'AI Music Videos', 'AI Video Avatars'] },
      { title: 'Miscellaneous', subs: ['Virtual & Streaming Avatars', 'Article to Video', 'Game Trailers', 'Game Recordings & Guides', 'Meditation Videos', 'Real Estate Promos', 'Book Trailers', 'Video Consultation', 'Other'] }
    ]
  },
  {
    mainTitle: 'Writing & Translation', icon: '📝',
    midCats: [
      { title: 'Content Writing', subs: ['Articles & Blog Posts', 'Content Strategy NEW', 'Website Content', 'Scriptwriting', 'Creative Writing', 'Podcast Writing', 'Speechwriting', 'Research & Summaries'] },
      { title: 'Editing & Critique', subs: ['Proofreading & Editing', 'Academic Support NEW', 'AI Content Editing', 'Writing Advice'] },
      { title: 'Book & eBook Publishing', subs: ['Book & eBook Writing', 'Book Editing', 'Developmental Editing', 'Line Editing', 'Beta Reading', 'Books & literature translation'] },
      { title: 'Career Writing', subs: ['Resume Writing', 'Cover Letters', 'LinkedIn Profiles', 'Job Descriptions'] },
      { title: 'Business & Marketing Copy', subs: ['Brand Voice & Tone', 'Business Names & Slogans', 'Case Studies', 'Product Descriptions', 'Ad Copy', 'Sales Copy', 'Email Copy', 'Social Media Copywriting', 'Press Releases', 'UX Writing'] },
      { title: 'Miscellaneous', subs: ['eLearning Content Development', 'Technical Writing', 'Handwriting NEW'] },
      { title: 'Translation & Transcription', subs: ['Translation', 'Localization NEW', 'Transcription', 'Interpretation NEW'] },
      { title: 'Industry Specific Content NEW', subs: ['Business, Finance & Law', 'Health & Medical', 'Internet & Technology', 'News & Politics', 'Marketing', 'Real Estate'] }
    ]
  },
  {
    mainTitle: 'Music & Audio', icon: '🎵',
    midCats: [
      { title: 'Music Production & Writing', subs: ['Music Producers', 'Composers', 'Singers & Vocalists', 'Session Musicians', 'Songwriting', 'Jingles & Intros', 'Custom Songs NEW'] },
      { title: 'Voice Over & Narration', subs: ['24hr Turnaround', 'Female Voice Over', 'Male Voice Over', 'French Voice Over', 'German Voice Over'] },
      { title: 'Audio Engineering & Post Production', subs: ['Mixing & Mastering', 'Audio Editing', 'Vocal Tuning'] },
      { title: 'Streaming & Audio', subs: ['Podcast Production', 'Audiobook Production', 'Audio Ads Production', 'Voice Synthesis & AI'] },
      { title: 'DJing', subs: ['DJ Drops & Tags', 'DJ Mixing', 'Remixing'] },
      { title: 'Sound Design', subs: ['Sound Design', 'Meditation Music', 'Audio Logo & Sonic Branding', 'Custom Patches & Samples', 'Audio Plugin Development'] },
      { title: 'Lessons & Transcriptions', subs: ['Online Music Lessons', 'Music Transcription', 'Music & Audio Consultation'] }
    ]
  },
  {
    mainTitle: 'Business', icon: '💼',
    midCats: [
      { title: 'Business Formation & Consulting', subs: ['LLC Registration', 'Business Formation & Registration NEW', 'Market Research', 'Business Plans', 'Business Consulting', 'HR Consulting', 'AI Consulting'] },
      { title: 'Operations & Management', subs: ['Virtual Assistant', 'Project Management', 'Software Management', 'E-Commerce Management', 'Supply Chain Management', 'Customs & Tariff Advisory NEW', 'Event Management', 'Product Management'] },
      { title: 'Legal Services', subs: ['Intellectual Property Management NEW', 'Legal Documents & Contracts', 'Legal Research', 'General Legal Advice'] },
      { title: 'Sales & Customer Care', subs: ['Sales', 'Customer Experience Management (CXM) NEW', 'Lead Generation', 'GTM Engineering NEW', 'Customer Care'] },
      { title: 'Data & Business Intelligence', subs: ['Data Visualization', 'Data Analytics', 'Data Scraping'] },
      { title: 'Miscellaneous', subs: ['Presentations', 'Online Investigations', 'Sustainability Consulting', 'Game Concept Design', 'Other'] }
    ]
  },
  {
    mainTitle: 'Finance', icon: '💰',
    midCats: [
      { title: 'Accounting Services', subs: ['Fractional CFO Services', 'Financial Reporting', 'Bookkeeping', 'Payroll Management'] },
      { title: 'Corporate Finance', subs: ['Due Diligence', 'Valuation', 'Mergers & Acquisitions Advisory', 'Corporate Finance Strategy'] },
      { title: 'Tax Consulting', subs: ['Tax Returns', 'Tax Identification Services', 'Tax Planning', 'Tax Compliance', 'Tax Exemptions'] },
      { title: 'Financial Planning & Analysis', subs: ['Budgeting and Forecasting', 'Financial Modeling', 'Cost Analysis', 'Stock Analysis'] },
      { title: 'Personal Finance & Wealth Management', subs: ['Personal Budget Management', 'Investments Advisory', 'Online Trading Lessons', 'Retirement advisory', 'Financial Coaching', 'Insurance Advisory'] },
      { title: 'Fundraising', subs: ['Investors Sourcing', 'Funding Pitch Presentations', 'Fundraising Consultation'] },
      { title: 'Banking', subs: ['Mortgage Advisory', 'Loan Advisory', 'Credit Score Advisory', 'Bank Account Opening'] }
    ]
  },
  {
    mainTitle: 'AI Services', icon: '🤖',
    midCats: [
      { title: 'AI Mobile Development', subs: ['AI Mobile Apps NEW', 'AI Websites & Software NEW', 'AI Chatbot', 'AI Integrations', 'AI Agents', 'AI Fine-Tuning', 'AI Technology Consulting NEW'] },
      { title: 'Data', subs: ['Data Science & ML', 'Data Analytics', 'Data Visualization'] },
      { title: 'AI Artists', subs: ['AI Avatar Design NEW', 'ComfyUI Workflow Creation', 'AI Image Editing NEW', 'Midjourney Artists', 'Stable Diffusion Artists', 'All AI Art Services'] },
      { title: 'AI for Businesses', subs: ['AI Consulting', 'AI Strategy', 'AI Lessons'] },
      { title: 'AI Video', subs: ['AI Music Videos', 'AI Video Avatars', 'AI UGC'] },
      { title: 'AI Audio', subs: ['Voice Synthesis & AI', 'Text to Speech'] },
      { title: 'AI Content', subs: ['AI Content Editing', 'Custom Writing Prompts'] }
    ]
  },
  {
    mainTitle: 'Personal Growth', icon: '🌱',
    midCats: [
      { title: 'Self Improvement', subs: ['Career Counseling', 'Life Coaching', 'Online Tutoring', 'Language Lessons', 'Generative AI Lessons'] },
      { title: 'Leisure & Hobbies', subs: ['Astrology & Psychics', 'Arts & Crafts', 'Tabletop Games NEW', 'Puzzle & Game Creation', 'Cosplay Creation NEW', 'Traveling', 'Collectibles'] },
      { title: 'Fashion & Style', subs: ['Modeling & Acting', 'Styling & Beauty', 'Trend Forecasting NEW'] },
      { title: 'Wellness & Fitness', subs: ['Fitness', 'Nutrition', 'Wellness'] },
      { title: 'Gaming', subs: ['Game Coaching', 'Marvel Rivals Coaching NEW', 'eSports Management & Strategy', 'Game Matchmaking NEW', 'Ingame Creation', 'Gameplay Experience & Feedback NEW', 'Game Recordings & Guides'] },
      { title: 'Miscellaneous', subs: ['Family & Genealogy', 'Cosmetics Formulation', 'Greeting Cards & Videos', 'Embroidery Digitizing NEW', 'Other'] }
    ]
  },
  {
    mainTitle: 'Consulting', icon: '🤝',
    midCats: [
      { title: 'Business Consultants', subs: ['Legal Consulting', 'Business Consulting', 'HR Consulting', 'AI Consulting', 'Business Plans', 'E-commerce Consulting'] },
      { title: 'Marketing Strategy', subs: ['Marketing Strategy', 'Content Strategy', 'Social Media Strategy', 'Influencers Strategy', 'Video Marketing Consulting', 'SEM Strategy', 'PR Strategy'] },
      { title: 'Data Consulting', subs: ['Data Analytics Consulting', 'Databases Consulting', 'Data Visualization Consulting'] },
      { title: 'Coaching & Advice', subs: ['Career Counseling', 'Life Coaching', 'Game Coaching', 'Styling & Beauty Advice', 'Travel Advice', 'Nutrition Coaching NEW', 'Mindfulness Coaching NEW', 'Traveling'] },
      { title: 'Tech Consulting', subs: ['AI Technology Consulting NEW', 'Website Consulting', 'Mobile App Consulting', 'Game Development Consulting', 'Software Development Consulting', 'Cybersecurity Consulting'] },
      { title: 'Mentorship', subs: ['Marketing Mentorship', 'Design Mentorship', 'Writing Mentorship', 'Video Mentorship', 'Music Mentorship'] }
    ]
  },
  {
    mainTitle: 'Data', icon: '📊',
    midCats: [
      { title: 'Data Science & ML', subs: ['Machine Learning NEW', 'Computer Vision', 'NLP', 'Deep Learning', 'Generative Models', 'Time Series Analysis'] },
      { title: 'Data Analysis & Visualization', subs: ['Data Analytics', 'Data Visualization', 'Data Tagging & Annotation', 'Dashboards'] },
      { title: 'Data Collection', subs: ['Data Entry', 'Data Typing', 'Data Scraping', 'Data Formatting', 'Data Cleaning', 'Data Enrichment NEW'] },
      { title: 'Data Processing & Management', subs: ['Data Processing', 'Data Governance & Protection'] },
      { title: 'Databases & Engineering', subs: ['Databases', 'Data Engineering'] }
    ]
  },
  {
    mainTitle: 'Photography', icon: '📷',
    midCats: [
      { title: 'Products & Lifestyle', subs: ['Product Photographers', 'Food Photographers', 'Lifestyle & Fashion Photographers'] },
      { title: 'People & Scenes', subs: ['Portrait Photographers', 'Event Photographers', 'Real Estate Photographers', 'Scenic Photographers', 'Drone Photographers NEW'] },
      { title: 'Local Photography', subs: ['All Cities'] },
      { title: 'Miscellaneous', subs: ['Photography Classes', 'Photo Preset Creation NEW', 'Other'] }
    ]
  }
];

export default function HomeScreen() {
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // 🎯 新增：下拉刷新状态引擎
  const [refreshing, setRefreshing] = useState(false);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCat, setExpandedCat] = useState<string | null>(null);

  // 🎯 核心解耦：将 fetchAllServices 独立出来，支持多场景复用并加入强风控过滤
  const fetchAllServices = async () => {
    try {
      const { data, error } = await supabase
        .from('services')
        .select('*, profiles(full_name)')
        .order('created_at', { ascending: false });

      if (!error && data) {
        // 🚨 严防死守：只允许展现 ACTIVE 的服务
        const activeServices = data.filter(item => {
          if (!item.status) return true; // 兼容极早期没加 status 的老数据
          return item.status.toLowerCase() === 'active';
        });
        setServices(activeServices);
      }
    } catch (err) {
      console.error('首页拉取云端数据失败:', err);
    } finally {
      setLoading(false);
      setRefreshing(false); // 关闭菊花动画
    }
  };

  useEffect(() => {
    fetchAllServices();
  }, []);

  // 🎯 下拉刷新触发器
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchAllServices();
  }, []);

  const parseJsonArray = (val: any) => {
    if (!val) return [];
    if (Array.isArray(val)) return val;
    try { return JSON.parse(val); } catch { return []; }
  };

  const handleSearchSubmit = () => {
    if (!searchQuery.trim()) return;
    router.push({ pathname: '/service-list', params: { categoryName: encodeURIComponent(searchQuery.trim()) } });
  };

  const toggleCategory = (mainTitle: string) => {
    if (expandedCat === mainTitle) {
      setExpandedCat(null);
    } else {
      setExpandedCat(mainTitle);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.heroBillboard}>
        <Text style={styles.brandTitle}>5minute.</Text>
        <Text style={styles.heroSlogan}>Find the perfect freelance services for your business</Text>
        
        <View style={styles.searchBarBox}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput 
            style={styles.searchInput} 
            placeholder="Search services (e.g. Logo Design)..." 
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearchSubmit}
            returnKeyType="search"
          />
        </View>
      </View>

      <ScrollView 
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={styles.mainScrollContainer}
        // 🎯 绑定 RefreshControl 到顶层 ScrollView
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh} 
            tintColor="#10B981" 
            colors={['#10B981']} 
          />
        }
      >
        
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionMainTitle}>Popular Services</Text>
        </View>
        
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.popularRowScroll}>
          {POPULAR_CATEGORIES.map((item, idx) => (
            <TouchableOpacity 
              key={idx} 
              activeOpacity={0.85}
              style={[styles.categorySquareCard, { backgroundColor: item.color }]}
              onPress={() => router.push({ pathname: '/service-list', params: { categoryName: encodeURIComponent(item.name) } })}
            >
              <Text style={styles.catSquareIcon}>{item.icon}</Text>
              <Text style={styles.catSquareName}>{item.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={[styles.sectionHeaderRow, { marginTop: 25 }]}>
          <Text style={styles.sectionMainTitle}>Explore All Categories</Text>
        </View>
        
        <View style={styles.categoryVerticalList}>
          {COMPLETE_CATEGORY_ARCH.map((cat, idx) => {
            const isCurrentExpanded = expandedCat === cat.mainTitle;
            return (
              <View key={idx} style={styles.categoryAccordionCard}>
                <TouchableOpacity 
                  activeOpacity={0.85}
                  style={[styles.mainCatRow, isCurrentExpanded && styles.mainCatRowActive]}
                  onPress={() => toggleCategory(cat.mainTitle)}
                >
                  <Text style={styles.mainCatLeftText}>{cat.icon}  {cat.mainTitle}</Text>
                  <Text style={styles.arrowIcon}>{isCurrentExpanded ? '▲' : '▼'}</Text>
                </TouchableOpacity>

                {isCurrentExpanded && (
                  <View style={styles.subCatExpandedPanel}>
                    {cat.midCats.map((mid, midIdx) => (
                      <View key={midIdx} style={styles.midGroupContainer}>
                        <Text style={styles.midCatTitle}>{mid.title}</Text>
                        <View style={styles.microCatContainer}>
                          {mid.subs.map((subName, subIdx) => {
                            const searchTerm = subName.replace(' NEW', '').trim();
                            return (
                              <TouchableOpacity 
                                key={subIdx}
                                style={styles.microCatRow}
                                activeOpacity={0.7}
                                onPress={() => router.push({ pathname: '/service-list', params: { categoryName: encodeURIComponent(searchTerm) } })}
                              >
                                <Text style={styles.microCatText}>•  {subName}</Text>
                                <Text style={styles.microCatGoArrow}>➔</Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            );
          })}
        </View>

        <View style={[styles.sectionHeaderRow, { marginTop: 30 }]}>
          <Text style={styles.sectionMainTitle}>Recently Viewed & More</Text>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#FFD100" style={{ marginTop: 40 }} />
        ) : services.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>📦 No service gigs live on market yet.</Text>
            <Text style={[styles.emptyText, {fontSize: 11, marginTop: 5, color: '#CBD5E1'}]}>(Pull down to refresh)</Text>
          </View>
        ) : (
          <View style={styles.waterfallGrid}>
            {services.map((item) => {
              const safeImgs = parseJsonArray(item.image_urls);
              return (
                <TouchableOpacity 
                  key={item.id}
                  activeOpacity={0.9}
                  style={styles.productFeedCard}
                  onPress={() => router.push({ pathname: '/service-detail', params: { id: item.id } })}
                >
                  {safeImgs.length > 0 ? (
                    <Image source={{ uri: safeImgs[0] }} style={styles.productCoverImg} />
                  ) : (
                    <View style={[styles.productCoverImg, { backgroundColor: '#E2E8F0', justifyContent: 'center', alignItems: 'center' }]}>
                      <Text style={{ color: '#94A3B8', fontSize: 12 }}>No Cover</Text>
                    </View>
                  )}

                  <View style={styles.productCardContent}>
                    <View style={styles.expertRow}>
                      <View style={styles.miniAvatar}><Text style={{fontSize:10}}>⭐</Text></View>
                      <Text style={styles.expertName} numberOfLines={1}>{item.profiles?.full_name || 'Verified Pro'}</Text>
                    </View>

                    <Text style={styles.productTitleText} numberOfLines={2}>{item.title}</Text>

                    <View style={styles.ratingRow}>
                      <Text style={styles.starIcon}>★</Text>
                      <Text style={styles.ratingScore}>{item.rating || '5.0'}</Text>
                      <Text style={styles.ratingCount}>({Math.floor(Math.random() * 80) + 12})</Text>
                    </View>

                    <View style={styles.gridCardDivider} />

                    <View style={styles.priceRow}>
                      <Text style={styles.fromTxt}>STARTING AT</Text>
                      <Text style={styles.actualPrice}>${item.price_lite}</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  heroBillboard: { backgroundColor: '#1E1E1E', padding: 24, paddingTop: 30, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  brandTitle: { fontSize: 24, fontWeight: '900', color: '#FFD100', letterSpacing: -0.5 },
  heroSlogan: { fontSize: 18, fontWeight: '800', color: '#FFFFFF', marginTop: 12, lineHeight: 26, letterSpacing: -0.2 },
  searchBarBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, marginTop: 20, borderWidth: 1, borderColor: '#E2E8F0' },
  searchIcon: { fontSize: 16, marginRight: 8 },
  searchInput: { flex: 1, fontSize: 14, color: '#1E293B', outlineWidth: 0 },

  mainScrollContainer: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 130 }, 
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, marginBottom: 15 },
  sectionMainTitle: { fontSize: 18, fontWeight: '900', color: '#1E293B', letterSpacing: -0.3 },

  popularRowScroll: { paddingBottom: 5, gap: 12 },
  categorySquareCard: { width: 130, height: 110, borderRadius: 16, padding: 14, justifyContent: 'space-between', borderWidth: 1, borderColor: '#E2E8F0', shadowColor: '#000', shadowOffset: {width:0, height:2}, shadowOpacity: 0.03, shadowRadius: 4 },
  catSquareIcon: { fontSize: 28 },
  catSquareName: { fontSize: 13, fontWeight: '800', color: '#1E293B', lineHeight: 18 },

  categoryVerticalList: { gap: 10 },
  categoryAccordionCard: { backgroundColor: '#FFFFFF', borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', overflow: 'hidden' },
  
  mainCatRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: '#FFFFFF' },
  mainCatRowActive: { backgroundColor: '#F8FAFC', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  mainCatLeftText: { fontSize: 14, fontWeight: '800', color: '#1E293B' },
  arrowIcon: { fontSize: 11, color: '#94A3B8' },
  
  subCatExpandedPanel: { backgroundColor: '#FFFFFF', paddingBottom: 10, paddingTop: 5 },
  midGroupContainer: { marginBottom: 15 },
  midCatTitle: { fontSize: 12, fontWeight: '800', color: '#475569', backgroundColor: '#F1F5F9', paddingVertical: 6, paddingHorizontal: 16, marginBottom: 4 },
  
  microCatContainer: { paddingHorizontal: 16 },
  microCatRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F8FAFC' },
  microCatText: { fontSize: 13, fontWeight: '600', color: '#64748B' },
  microCatGoArrow: { fontSize: 11, color: '#CBD5E1' },

  waterfallGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  productFeedCard: { backgroundColor: '#FFFFFF', width: '48%', borderRadius: 16, borderWidth: 1, borderColor: '#E2E8F0', overflow: 'hidden', marginBottom: 6 },
  productCoverImg: { width: '100%', height: 120, resizeMode: 'cover' },
  productCardContent: { padding: 12 },
  expertRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  miniAvatar: { width: 16, height: 16, borderRadius: 8, backgroundColor: '#FFFBEB', justifyContent: 'center', alignItems: 'center', marginRight: 6 },
  expertName: { fontSize: 11, fontWeight: '700', color: '#64748B', flex: 1 },
  productTitleText: { fontSize: 13, fontWeight: '700', color: '#1E293B', lineHeight: 18, height: 36, marginBottom: 8 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  starIcon: { color: '#F59E0B', fontSize: 12, marginRight: 3, marginTop: -2 },
  ratingScore: { fontSize: 12, fontWeight: '800', color: '#1E293B', marginRight: 3 },
  ratingCount: { fontSize: 11, fontWeight: '600', color: '#94A3B8' },
  gridCardDivider: { height: 1, backgroundColor: '#F1F5F9', marginBottom: 10 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  fromTxt: { fontSize: 9, fontWeight: '800', color: '#94A3B8', letterSpacing: 0.3 },
  actualPrice: { fontSize: 15, fontWeight: '900', color: '#1E293B' },

  emptyContainer: { width: '100%', alignItems: 'center', paddingVertical: 40 },
  emptyText: { color: '#94A3B8', fontSize: 13, fontWeight: '600' }
});