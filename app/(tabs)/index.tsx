// app/(tabs)/index.tsx (5minute 本地全服务 + PWA 完整规范版)
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, Platform, RefreshControl, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import InstallPwaBanner from '../../components/InstallPwaBanner';
import { supabase } from '../../lib/supabase';

// 🎯 热门搜索标签字典（贴合本地生活与专业服务）
const POPULAR_SEARCHES = ['house cleaning', 'aircond servicing', 'plumbing repair', 'house moving', 'car wash', 'logo design', 'cctv installation', 'tuition', 'accounting'];

// 🎯 第一轨：高转化率爆款细分
const POPULAR_CATEGORIES = [
  { name: 'House Cleaning', icon: '🧹', color: '#FFFBEB' },
  { name: 'Air Conditioning', icon: '❄️', color: '#EFF6FF' },
  { name: 'Plumbing', icon: '🔧', color: '#F0FDF4' },
  { name: 'House Moving', icon: '🚚', color: '#F5F3FF' },
  { name: 'Logo Design', icon: '🎨', color: '#F0FDFA' }
];

// 🎯 第二轨：15个本地与专业全服务分类架构
const COMPLETE_CATEGORY_ARCH = [
  {
    mainTitle: 'Home Services & Cleaning',
    icon: '🏠',
    midCats: [
      {
        title: 'House Cleaning',
        subs: ['Regular House Cleaning', 'Deep Cleaning', 'Move-In / Move-Out Cleaning', 'Post-Renovation Cleaning', 'Kitchen Cleaning', 'Bathroom Cleaning']
      },
      {
        title: 'Air Conditioning',
        subs: ['General Aircond Servicing', 'Chemical Cleaning', 'Aircond Repair', 'Aircond Installation', 'Gas Refill']
      },
      {
        title: 'Plumbing',
        subs: ['Pipe Repair', 'Water Leakage Repair', 'Toilet Repair', 'Water Heater Installation', 'Water Pump Repair']
      },
      {
        title: 'Electrical',
        subs: ['Electrical Wiring', 'Lighting Installation', 'Ceiling Fan Installation', 'Socket Installation', 'Electrical Repair']
      },
      {
        title: 'Handyman',
        subs: ['Furniture Assembly', 'Door & Lock Repair', 'Wall Mounting', 'Minor Home Repairs']
      },
      {
        title: 'Pest Control',
        subs: ['Termite Control', 'Cockroach Control', 'Mosquito Control', 'Rat Control', 'General Pest Control']
      },
      {
        title: 'Appliance Repair',
        subs: ['Washing Machine Repair', 'Refrigerator Repair', 'Microwave Repair', 'Oven Repair']
      }
    ]
  },
  {
    mainTitle: 'Construction & Renovation',
    icon: '🏗️',
    midCats: [
      {
        title: 'House Renovation',
        subs: ['Full House Renovation', 'Kitchen Renovation', 'Bathroom Renovation', 'Office Renovation', 'Shop Renovation']
      },
      {
        title: 'Painting',
        subs: ['Interior Painting', 'Exterior Painting', 'Roof Painting', 'Wall Repainting']
      },
      {
        title: 'Carpentry & Cabinet',
        subs: ['Kitchen Cabinet', 'Wardrobe', 'Custom Furniture', 'Wooden Door']
      },
      {
        title: 'Roofing & Waterproofing',
        subs: ['Roof Repair', 'Roof Replacement', 'Roof Leakage Repair', 'Waterproofing']
      },
      {
        title: 'Flooring & Tiling',
        subs: ['Tile Installation', 'Vinyl Flooring', 'Wooden Flooring', 'Floor Polishing']
      },
      {
        title: 'Ceiling & Partition',
        subs: ['Plaster Ceiling', 'Gypsum Board', 'Glass Partition', 'Office Partition']
      },
      {
        title: 'Metal & Glass Works',
        subs: ['Welding', 'Metal Gate', 'Window Grill', 'Aluminium Window', 'Glass Door']
      }
    ]
  },
  {
    mainTitle: 'Automotive Services',
    icon: '🚗',
    midCats: [
      {
        title: 'Car Repair & Maintenance',
        subs: ['Engine Repair', 'General Servicing', 'Brake Repair', 'Battery Replacement', 'Car Diagnostics']
      },
      {
        title: 'Car Aircond',
        subs: ['Aircond Servicing', 'Aircond Repair', 'Gas Refill']
      },
      {
        title: 'Car Wash & Detailing',
        subs: ['Basic Car Wash', 'Interior Detailing', 'Exterior Detailing', 'Ceramic Coating', 'Car Polishing']
      },
      {
        title: 'Tyre & Wheel',
        subs: ['Tyre Replacement', 'Puncture Repair', 'Wheel Alignment', 'Wheel Balancing']
      },
      {
        title: 'Car Accessories',
        subs: ['Dashcam Installation', 'Car Audio Installation', 'Window Tinting', 'Android Player Installation']
      },
      {
        title: 'Roadside Assistance',
        subs: ['Car Towing', 'Jump Start', 'Emergency Tyre Change', 'Fuel Delivery']
      },
      {
        title: 'Motorcycle Services',
        subs: ['Motorcycle Repair', 'Motorcycle Servicing', 'Motorcycle Tyre Replacement']
      }
    ]
  },
  {
    mainTitle: 'Moving & Logistics',
    icon: '🚚',
    midCats: [
      {
        title: 'Moving Services',
        subs: ['House Moving', 'Office Moving', 'Apartment Moving', 'International Moving']
      },
      {
        title: 'Lorry & Transportation',
        subs: ['1-Ton Lorry', '3-Ton Lorry', '5-Ton Lorry', '10-Ton Lorry', 'Van Rental with Driver']
      },
      {
        title: 'Delivery Services',
        subs: ['Same-Day Delivery', 'Furniture Delivery', 'Parcel Delivery', 'Document Delivery']
      },
      {
        title: 'Packing Services',
        subs: ['House Packing', 'Office Packing', 'Unpacking', 'Furniture Wrapping']
      },
      {
        title: 'Storage',
        subs: ['Self Storage', 'Warehouse Storage', 'Furniture Storage']
      }
    ]
  },
  {
    mainTitle: 'Business & Professional Services',
    icon: '💼',
    midCats: [
      {
        title: 'Accounting & Bookkeeping',
        subs: ['Bookkeeping', 'Tax Filing', 'Payroll', 'Financial Reporting', 'SST Services']
      },
      {
        title: 'Company Secretarial',
        subs: ['Company Registration', 'SSM Registration Assistance', 'Annual Return Filing', 'Corporate Compliance']
      },
      {
        title: 'Business Consulting',
        subs: ['Business Strategy', 'Business Planning', 'Market Research', 'Business Development']
      },
      {
        title: 'Human Resources',
        subs: ['Recruitment', 'HR Consulting', 'Payroll Management', 'Employee Training']
      },
      {
        title: 'Legal Services',
        subs: ['Legal Consultation', 'Contract Drafting', 'Conveyancing', 'Corporate Legal Services']
      },
      {
        title: 'Insurance Services',
        subs: ['Motor Insurance', 'Business Insurance', 'General Insurance', 'Insurance Advisory']
      },
      {
        title: 'Real Estate',
        subs: ['Property Agent', 'Property Rental', 'Property Management', 'Property Photography']
      }
    ]
  },
  {
    mainTitle: 'IT & Digital Technology',
    icon: '💻',
    midCats: [
      {
        title: 'Computer & IT Support',
        subs: ['Computer Repair', 'Laptop Repair', 'Data Recovery', 'Software Installation', 'IT Support']
      },
      {
        title: 'Networking',
        subs: ['WiFi Installation', 'Network Cabling', 'Router Configuration', 'Server Setup']
      },
      {
        title: 'Website & App Development',
        subs: ['Website Development', 'E-Commerce Website', 'Mobile App Development', 'Web Application', 'Website Maintenance']
      },
      {
        title: 'Software & Automation',
        subs: ['Business Software', 'CRM Development', 'Workflow Automation', 'API Integration']
      },
      {
        title: 'AI Services',
        subs: ['AI Chatbot', 'AI Automation', 'AI Application Development', 'AI Consulting']
      },
      {
        title: 'Smart Home & Security Technology',
        subs: ['CCTV Installation', 'Smart Door Lock', 'Smart Home Automation', 'Alarm System']
      }
    ]
  },
  {
    mainTitle: 'Design, Marketing & Creative',
    icon: '🎨',
    midCats: [
      {
        title: 'Graphic Design',
        subs: ['Logo Design', 'Business Card Design', 'Poster Design', 'Brochure Design', 'Packaging Design', 'Branding']
      },
      {
        title: 'Digital Marketing',
        subs: ['SEO', 'Google Ads', 'Facebook Ads', 'TikTok Ads', 'Social Media Marketing', 'Email Marketing']
      },
      {
        title: 'Website & UI Design',
        subs: ['Website Design', 'UI/UX Design', 'E-Commerce Design']
      },
      {
        title: 'Writing & Translation',
        subs: ['Content Writing', 'Copywriting', 'Translation', 'Proofreading', 'Resume Writing']
      },
      {
        title: 'Video Production',
        subs: ['Video Editing', 'Commercial Video', 'Corporate Video', 'Social Media Video', 'Animation']
      },
      {
        title: 'Photography',
        subs: ['Product Photography', 'Corporate Photography', 'Portrait Photography', 'Event Photography', 'Drone Photography']
      },
      {
        title: 'Printing & Signage',
        subs: ['Banner Printing', 'Sticker Printing', 'Signboard', 'T-Shirt Printing']
      }
    ]
  },
  {
    mainTitle: 'Events & Entertainment',
    icon: '🎉',
    midCats: [
      {
        title: 'Event Planning',
        subs: ['Corporate Events', 'Birthday Parties', 'Wedding Planning', 'Product Launch']
      },
      {
        title: 'Event Catering',
        subs: ['Wedding Catering', 'Buffet Catering', 'Corporate Catering', 'Private Chef']
      },
      {
        title: 'Event Equipment Rental',
        subs: ['Tables & Chairs', 'Canopy', 'Sound System', 'Lighting System', 'Stage Rental']
      },
      {
        title: 'Entertainment',
        subs: ['DJ', 'Live Band', 'Emcee', 'Magician', 'Party Entertainer']
      },
      {
        title: 'Event Decoration',
        subs: ['Balloon Decoration', 'Wedding Decoration', 'Flower Arrangement', 'Stage Decoration']
      }
    ]
  },
  {
    mainTitle: 'Education & Coaching',
    icon: '🎓',
    midCats: [
      {
        title: 'Academic Tuition',
        subs: ['Primary Tuition', 'Secondary Tuition', 'Mathematics', 'English', 'Science', 'Chinese']
      },
      {
        title: 'Language Classes',
        subs: ['English', 'Mandarin', 'Bahasa Melayu', 'Japanese', 'Korean']
      },
      {
        title: 'Music Lessons',
        subs: ['Piano', 'Guitar', 'Violin', 'Drums', 'Vocal Training']
      },
      {
        title: 'Sports Coaching',
        subs: ['Basketball', 'Football', 'Badminton', 'Swimming', 'Tennis']
      },
      {
        title: 'Professional Training',
        subs: ['Computer Training', 'Digital Marketing Training', 'Business Training', 'Leadership Training']
      },
      {
        title: 'Arts & Hobbies',
        subs: ['Drawing', 'Painting', 'Dance', 'Craft Classes']
      }
    ]
  },
  {
    mainTitle: 'Beauty & Personal Wellness',
    icon: '💅',
    midCats: [
      {
        title: 'Hair Services',
        subs: ['Haircut', 'Hair Coloring', 'Hair Treatment', 'Hair Styling']
      },
      {
        title: 'Beauty Services',
        subs: ['Facial', 'Skincare', 'Eyebrow Services', 'Eyelash Extension', 'Makeup']
      },
      {
        title: 'Nail Services',
        subs: ['Manicure', 'Pedicure', 'Gel Nails', 'Nail Art']
      },
      {
        title: 'Massage & Spa',
        subs: ['Body Massage', 'Foot Massage', 'Spa Services']
      },
      {
        title: 'Personal Styling',
        subs: ['Personal Stylist', 'Wardrobe Consulting', 'Image Consulting']
      }
    ]
  },
  {
    mainTitle: 'Healthcare & Caregiving',
    icon: '🩺',
    midCats: [
      {
        title: 'Home Nursing',
        subs: ['Home Nursing', 'Post-Surgery Care', 'Elderly Nursing']
      },
      {
        title: 'Caregiver',
        subs: ['Elderly Caregiver', 'Disabled Care Support', 'Respite Care']
      },
      {
        title: 'Physiotherapy',
        subs: ['Sports Physiotherapy', 'Rehabilitation', 'Mobility Training']
      },
      {
        title: 'Fitness & Nutrition',
        subs: ['Personal Trainer', 'Fitness Coaching', 'Nutrition Consultation', 'Meal Planning']
      },
      {
        title: 'Childcare',
        subs: ['Babysitting', 'Childcare Assistance', 'School Pickup']
      }
    ]
  },
  {
    mainTitle: 'Pet Services',
    icon: '🐾',
    midCats: [
      {
        title: 'Pet Grooming',
        subs: ['Dog Grooming', 'Cat Grooming', 'Pet Bathing']
      },
      {
        title: 'Pet Sitting',
        subs: ['Pet Boarding', 'Pet Daycare', 'Home Pet Sitting']
      },
      {
        title: 'Pet Training',
        subs: ['Dog Training', 'Puppy Training', 'Behaviour Training']
      },
      {
        title: 'Pet Transportation',
        subs: ['Pet Taxi', 'Pet Relocation']
      },
      {
        title: 'Pet Walking & Care',
        subs: ['Dog Walking', 'Pet Feeding', 'Pet Photography']
      }
    ]
  },
  {
    mainTitle: 'Gardening & Outdoor Services',
    icon: '🌿',
    midCats: [
      {
        title: 'Gardening',
        subs: ['Lawn Mowing', 'Tree Trimming', 'Garden Maintenance', 'Weed Removal']
      },
      {
        title: 'Landscape',
        subs: ['Landscape Design', 'Garden Installation', 'Irrigation System']
      },
      {
        title: 'Outdoor Cleaning',
        subs: ['Pressure Washing', 'Roof Cleaning', 'Exterior Wall Cleaning']
      },
      {
        title: 'Swimming Pool',
        subs: ['Pool Cleaning', 'Pool Maintenance', 'Pool Repair']
      },
      {
        title: 'Solar Services',
        subs: ['Solar Panel Cleaning', 'Solar Panel Installation', 'Solar System Maintenance']
      }
    ]
  },
  {
    mainTitle: 'Laundry & Garment Care',
    icon: '👕',
    midCats: [
      {
        title: 'Laundry',
        subs: ['Wash & Fold', 'Dry Cleaning', 'Laundry Pickup & Delivery', 'Ironing']
      },
      {
        title: 'Tailoring & Alteration',
        subs: ['Clothes Alteration', 'Suit Alteration', 'Dress Alteration', 'Custom Tailoring']
      },
      {
        title: 'Shoe & Bag Care',
        subs: ['Shoe Cleaning', 'Shoe Repair', 'Bag Cleaning', 'Bag Repair']
      }
    ]
  },
  {
    mainTitle: 'Rental & Equipment Services',
    icon: '🚜',
    midCats: [
      {
        title: 'Vehicle Rental',
        subs: ['Car Rental', 'Van Rental', 'Lorry Rental', 'Motorcycle Rental']
      },
      {
        title: 'Construction Equipment',
        subs: ['Excavator Rental', 'Scaffolding Rental', 'Power Tools Rental']
      },
      {
        title: 'Home Equipment',
        subs: ['Cleaning Equipment', 'Furniture Rental', 'Appliance Rental']
      },
      {
        title: 'Event Equipment',
        subs: ['Tables & Chairs', 'Canopy', 'Sound & Lighting']
      },
      {
        title: 'Space Rental',
        subs: ['Meeting Room', 'Event Space', 'Studio Rental', 'Storage Space']
      }
    ]
  }
];

export default function HomeScreen() {
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCat, setExpandedCat] = useState<string | null>(null);
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  const fetchAllServices = async () => {
    try {
      const { data, error } = await supabase
        .from('services')
        .select('*, profiles(full_name)')
        .order('created_at', { ascending: false });

      if (!error && data) {
        const activeServices = data.filter(item => {
          if (!item.status) return true;
          return item.status.toLowerCase() === 'active';
        });
        setServices(activeServices);
      }
    } catch (err) {
      console.error('首页拉取云端数据失败:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAllServices();
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchAllServices();
  }, []);

  const parseJsonArray = (val: any) => {
    if (!val) return [];
    if (Array.isArray(val)) return val;
    try { return JSON.parse(val); } catch { return []; }
  };

  const handleSearchSubmit = (queryToSearch = searchQuery) => {
    if (!queryToSearch.trim()) return;
    setIsSearchFocused(false);
    router.push({ pathname: '/service-list', params: { categoryName: encodeURIComponent(queryToSearch.trim()) } });
  };

  const toggleCategory = (mainTitle: string) => {
    setExpandedCat(prev => (prev === mainTitle ? null : mainTitle));
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.heroBillboard}>
        <Text style={styles.brandTitle}>5minute.</Text>
        <Text style={styles.heroSlogan}>Find Trusted Local Skilled Workers Near You</Text>
        
        <View style={{ zIndex: 999 }}>
          <View style={styles.searchBarBox}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput 
              style={styles.searchInput} 
              placeholder="What service are you looking for today?" 
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={() => handleSearchSubmit()}
              returnKeyType="search"
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => {
                setTimeout(() => setIsSearchFocused(false), 200);
              }}
            />
          </View>

          {isSearchFocused && (
            <View style={styles.searchDropdown}>
              <View style={styles.dropdownHeader}>
                <Text style={styles.dropdownIcon}>📈</Text>
                <Text style={styles.popularTitle}>POPULAR RIGHT NOW</Text>
              </View>
              <View style={styles.tagsWrapper}>
                {POPULAR_SEARCHES.map(tag => (
                  <TouchableOpacity 
                    key={tag} 
                    style={styles.searchTag} 
                    onPress={() => {
                      setSearchQuery(tag);
                      handleSearchSubmit(tag);
                    }}
                  >
                    <Text style={styles.searchTagTxt}>{tag}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </View>
      </View>

      {/* 📱 仅在手机/桌面网页端显示 PWA 添加到主屏幕提示横幅 */}
      <InstallPwaBanner />

      <ScrollView 
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={styles.mainScrollContainer}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FDCB02" colors={['#FDCB02']} />}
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
          <ActivityIndicator size="large" color="#FDCB02" style={{ marginTop: 40 }} />
        ) : services.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>📦 No service gigs live on market yet.</Text>
            <Text style={[styles.emptyText, { fontSize: 11, marginTop: 5, color: '#CBD5E1' }]}>(Pull down to refresh)</Text>
          </View>
        ) : (
          <View style={styles.waterfallGrid}>
            {services.map((item, idx) => {
              const safeImgs = parseJsonArray(item.image_urls);
              const stableReviewCount = item.review_count || ((idx * 17 + 14) % 85) + 12;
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
                      <View style={styles.miniAvatar}><Text style={{ fontSize: 10 }}>⭐</Text></View>
                      <Text style={styles.expertName} numberOfLines={1}>{item.profiles?.full_name || 'Verified Pro'}</Text>
                    </View>

                    <Text style={styles.productTitleText} numberOfLines={2}>{item.title}</Text>

                    <View style={styles.ratingRow}>
                      <Text style={styles.starIcon}>★</Text>
                      <Text style={styles.ratingScore}>{item.rating || '5.0'}</Text>
                      <Text style={styles.ratingCount}>({stableReviewCount})</Text>
                    </View>

                    <View style={styles.gridCardDivider} />

                    <View style={styles.priceRow}>
                      <Text style={styles.fromTxt}>STARTING AT</Text>
                      <Text style={styles.actualPrice}>US${item.price_lite}</Text>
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
  
  heroBillboard: { backgroundColor: '#1E1E1E', padding: 24, paddingTop: 30, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, zIndex: 10 },
  brandTitle: { fontSize: 24, fontWeight: '900', color: '#FDCB02', letterSpacing: -0.5 },
  heroSlogan: { fontSize: 18, fontWeight: '800', color: '#FFFFFF', marginTop: 12, lineHeight: 26, letterSpacing: -0.2 },
  searchBarBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 8, paddingHorizontal: 15, paddingVertical: 14, marginTop: 20 },
  searchIcon: { fontSize: 18, marginRight: 10, opacity: 0.8 },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#1E293B',
    ...Platform.select({
      web: { outlineStyle: 'none' as any },
      default: {},
    }),
  },

  searchDropdown: { position: 'absolute', top: 75, left: 0, right: 0, backgroundColor: '#FFF', borderRadius: 8, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.15, shadowRadius: 20, elevation: 10, zIndex: 1000 },
  dropdownHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  dropdownIcon: { fontSize: 16, marginRight: 8 },
  popularTitle: { fontSize: 12, fontWeight: '800', color: '#1E293B', letterSpacing: 1 },
  tagsWrapper: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  searchTag: { backgroundColor: '#F1F5F9', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  searchTagTxt: { fontSize: 13, color: '#475569', fontWeight: '600' },

  mainScrollContainer: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 130 }, 
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, marginBottom: 15 },
  sectionMainTitle: { fontSize: 18, fontWeight: '900', color: '#1E293B', letterSpacing: -0.3 },

  popularRowScroll: { paddingBottom: 5, gap: 12 },
  categorySquareCard: { width: 130, height: 110, borderRadius: 16, padding: 14, justifyContent: 'space-between', borderWidth: 1, borderColor: '#E2E8F0', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.03, shadowRadius: 4 },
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