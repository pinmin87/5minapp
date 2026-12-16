// app/(tabs)/search.tsx (Fiverr iOS Categories Directory + Direct Browse for Main, Mid & Sub Categories + Light/Dark Sync)
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useResponsiveUI, useTheme } from '../../theme';

const POPULAR_SEARCHES = [
  'house cleaning',
  'aircond servicing',
  'plumbing repair',
  'house moving',
  'car wash',
  'logo design',
  'cctv installation',
  'tuition',
  'accounting',
];

const COMPLETE_CATEGORY_ARCH = [
  {
    mainTitle: 'Home Services & Cleaning',
    icon: '🏠',
    summary: 'House Cleaning, Air Conditioning, Plumbing, Electrical & Handyman',
    midCats: [
      {
        title: 'House Cleaning',
        subs: ['Regular House Cleaning', 'Deep Cleaning', 'Move-In / Move-Out Cleaning', 'Post-Renovation Cleaning', 'Kitchen Cleaning', 'Bathroom Cleaning'],
      },
      {
        title: 'Air Conditioning',
        subs: ['General Aircond Servicing', 'Chemical Cleaning', 'Aircond Repair', 'Aircond Installation', 'Gas Refill'],
      },
      {
        title: 'Plumbing',
        subs: ['Pipe Repair', 'Water Leakage Repair', 'Toilet Repair', 'Water Heater Installation', 'Water Pump Repair'],
      },
      {
        title: 'Electrical',
        subs: ['Electrical Wiring', 'Lighting Installation', 'Ceiling Fan Installation', 'Socket Installation', 'Electrical Repair'],
      },
      {
        title: 'Handyman',
        subs: ['Furniture Assembly', 'Door & Lock Repair', 'Wall Mounting', 'Minor Home Repairs'],
      },
      {
        title: 'Pest Control',
        subs: ['Termite Control', 'Cockroach Control', 'Mosquito Control', 'Rat Control', 'General Pest Control'],
      },
      {
        title: 'Appliance Repair',
        subs: ['Washing Machine Repair', 'Refrigerator Repair', 'Microwave Repair', 'Oven Repair'],
      },
    ],
  },
  {
    mainTitle: 'Construction & Renovation',
    icon: '🏗️',
    summary: 'House Renovation, Painting, Carpentry, Roofing & Flooring',
    midCats: [
      {
        title: 'House Renovation',
        subs: ['Full House Renovation', 'Kitchen Renovation', 'Bathroom Renovation', 'Office Renovation', 'Shop Renovation'],
      },
      {
        title: 'Painting',
        subs: ['Interior Painting', 'Exterior Painting', 'Roof Painting', 'Wall Repainting'],
      },
      {
        title: 'Carpentry & Cabinet',
        subs: ['Kitchen Cabinet', 'Wardrobe', 'Custom Furniture', 'Wooden Door'],
      },
      {
        title: 'Roofing & Waterproofing',
        subs: ['Roof Repair', 'Roof Replacement', 'Roof Leakage Repair', 'Waterproofing'],
      },
      {
        title: 'Flooring & Tiling',
        subs: ['Tile Installation', 'Vinyl Flooring', 'Wooden Flooring', 'Floor Polishing'],
      },
      {
        title: 'Ceiling & Partition',
        subs: ['Plaster Ceiling', 'Gypsum Board', 'Glass Partition', 'Office Partition'],
      },
      {
        title: 'Metal & Glass Works',
        subs: ['Welding', 'Metal Gate', 'Window Grill', 'Aluminium Window', 'Glass Door'],
      },
    ],
  },
  {
    mainTitle: 'Automotive Services',
    icon: '🚗',
    summary: 'Car Repair, Car Aircond, Detailing, Tyre & Towing',
    midCats: [
      {
        title: 'Car Repair & Maintenance',
        subs: ['Engine Repair', 'General Servicing', 'Brake Repair', 'Battery Replacement', 'Car Diagnostics'],
      },
      {
        title: 'Car Aircond',
        subs: ['Aircond Servicing', 'Aircond Repair', 'Gas Refill'],
      },
      {
        title: 'Car Wash & Detailing',
        subs: ['Basic Car Wash', 'Interior Detailing', 'Exterior Detailing', 'Ceramic Coating', 'Car Polishing'],
      },
      {
        title: 'Tyre & Wheel',
        subs: ['Tyre Replacement', 'Puncture Repair', 'Wheel Alignment', 'Wheel Balancing'],
      },
      {
        title: 'Car Accessories',
        subs: ['Dashcam Installation', 'Car Audio Installation', 'Window Tinting', 'Android Player Installation'],
      },
      {
        title: 'Roadside Assistance',
        subs: ['Car Towing', 'Jump Start', 'Emergency Tyre Change', 'Fuel Delivery'],
      },
      {
        title: 'Motorcycle Services',
        subs: ['Motorcycle Repair', 'Motorcycle Servicing', 'Motorcycle Tyre Replacement'],
      },
    ],
  },
  {
    mainTitle: 'Moving & Logistics',
    icon: '🚚',
    summary: 'House Moving, Lorry Rental, Delivery, Packing & Storage',
    midCats: [
      {
        title: 'Moving Services',
        subs: ['House Moving', 'Office Moving', 'Apartment Moving', 'International Moving'],
      },
      {
        title: 'Lorry & Transportation',
        subs: ['1-Ton Lorry', '3-Ton Lorry', '5-Ton Lorry', '10-Ton Lorry', 'Van Rental with Driver'],
      },
      {
        title: 'Delivery Services',
        subs: ['Same-Day Delivery', 'Furniture Delivery', 'Parcel Delivery', 'Document Delivery'],
      },
      {
        title: 'Packing Services',
        subs: ['House Packing', 'Office Packing', 'Unpacking', 'Furniture Wrapping'],
      },
      {
        title: 'Storage',
        subs: ['Self Storage', 'Warehouse Storage', 'Furniture Storage'],
      },
    ],
  },
  {
    mainTitle: 'Business & Professional Services',
    icon: '💼',
    summary: 'Accounting, Secretarial, Consulting, HR, Legal & Insurance',
    midCats: [
      {
        title: 'Accounting & Bookkeeping',
        subs: ['Bookkeeping', 'Tax Filing', 'Payroll', 'Financial Reporting', 'SST Services'],
      },
      {
        title: 'Company Secretarial',
        subs: ['Company Registration', 'SSM Registration Assistance', 'Annual Return Filing', 'Corporate Compliance'],
      },
      {
        title: 'Business Consulting',
        subs: ['Business Strategy', 'Business Planning', 'Market Research', 'Business Development'],
      },
      {
        title: 'Human Resources',
        subs: ['Recruitment', 'HR Consulting', 'Payroll Management', 'Employee Training'],
      },
      {
        title: 'Legal Services',
        subs: ['Legal Consultation', 'Contract Drafting', 'Conveyancing', 'Corporate Legal Services'],
      },
      {
        title: 'Insurance Services',
        subs: ['Motor Insurance', 'Business Insurance', 'General Insurance', 'Insurance Advisory'],
      },
      {
        title: 'Real Estate',
        subs: ['Property Agent', 'Property Rental', 'Property Management', 'Property Photography'],
      },
    ],
  },
  {
    mainTitle: 'IT & Digital Technology',
    icon: '💻',
    summary: 'PC/Laptop Support, Networking, Web & App Dev, AI & CCTV',
    midCats: [
      {
        title: 'Computer & IT Support',
        subs: ['Computer Repair', 'Laptop Repair', 'Data Recovery', 'Software Installation', 'IT Support'],
      },
      {
        title: 'Networking',
        subs: ['WiFi Installation', 'Network Cabling', 'Router Configuration', 'Server Setup'],
      },
      {
        title: 'Website & App Development',
        subs: ['Website Development', 'E-Commerce Website', 'Mobile App Development', 'Web Application', 'Website Maintenance'],
      },
      {
        title: 'Software & Automation',
        subs: ['Business Software', 'CRM Development', 'Workflow Automation', 'API Integration'],
      },
      {
        title: 'AI Services',
        subs: ['AI Chatbot', 'AI Automation', 'AI Application Development', 'AI Consulting'],
      },
      {
        title: 'Smart Home & Security Technology',
        subs: ['CCTV Installation', 'Smart Door Lock', 'Smart Home Automation', 'Alarm System'],
      },
    ],
  },
  {
    mainTitle: 'Design, Marketing & Creative',
    icon: '🎨',
    summary: 'Logo & Brand Identity, Digital Ads, Video, Photo & Printing',
    midCats: [
      {
        title: 'Graphic Design',
        subs: ['Logo Design', 'Business Card Design', 'Poster Design', 'Brochure Design', 'Packaging Design', 'Branding'],
      },
      {
        title: 'Digital Marketing',
        subs: ['SEO', 'Google Ads', 'Facebook Ads', 'TikTok Ads', 'Social Media Marketing', 'Email Marketing'],
      },
      {
        title: 'Website & UI Design',
        subs: ['Website Design', 'UI/UX Design', 'E-Commerce Design'],
      },
      {
        title: 'Writing & Translation',
        subs: ['Content Writing', 'Copywriting', 'Translation', 'Proofreading', 'Resume Writing'],
      },
      {
        title: 'Video Production',
        subs: ['Video Editing', 'Commercial Video', 'Corporate Video', 'Social Media Video', 'Animation'],
      },
      {
        title: 'Photography',
        subs: ['Product Photography', 'Corporate Photography', 'Portrait Photography', 'Event Photography', 'Drone Photography'],
      },
      {
        title: 'Printing & Signage',
        subs: ['Banner Printing', 'Sticker Printing', 'Signboard', 'T-Shirt Printing'],
      },
    ],
  },
  {
    mainTitle: 'Events & Entertainment',
    icon: '🎉',
    summary: 'Event Planning, Catering, Canopy & Sound Rental, Emcee & Decor',
    midCats: [
      {
        title: 'Event Planning',
        subs: ['Corporate Events', 'Birthday Parties', 'Wedding Planning', 'Product Launch'],
      },
      {
        title: 'Event Catering',
        subs: ['Wedding Catering', 'Buffet Catering', 'Corporate Catering', 'Private Chef'],
      },
      {
        title: 'Event Equipment Rental',
        subs: ['Tables & Chairs', 'Canopy', 'Sound System', 'Lighting System', 'Stage Rental'],
      },
      {
        title: 'Entertainment',
        subs: ['DJ', 'Live Band', 'Emcee', 'Magician', 'Party Entertainer'],
      },
      {
        title: 'Event Decoration',
        subs: ['Balloon Decoration', 'Wedding Decoration', 'Flower Arrangement', 'Stage Decoration'],
      },
    ],
  },
  {
    mainTitle: 'Education & Coaching',
    icon: '🎓',
    summary: 'Academic Tuition, Languages, Music, Sports & Skills Training',
    midCats: [
      {
        title: 'Academic Tuition',
        subs: ['Primary Tuition', 'Secondary Tuition', 'Mathematics', 'English', 'Science', 'Chinese'],
      },
      {
        title: 'Language Classes',
        subs: ['English', 'Mandarin', 'Bahasa Melayu', 'Japanese', 'Korean'],
      },
      {
        title: 'Music Lessons',
        subs: ['Piano', 'Guitar', 'Violin', 'Drums', 'Vocal Training'],
      },
      {
        title: 'Sports Coaching',
        subs: ['Basketball', 'Football', 'Badminton', 'Swimming', 'Tennis'],
      },
      {
        title: 'Professional Training',
        subs: ['Computer Training', 'Digital Marketing Training', 'Business Training', 'Leadership Training'],
      },
      {
        title: 'Arts & Hobbies',
        subs: ['Drawing', 'Painting', 'Dance', 'Craft Classes'],
      },
    ],
  },
  {
    mainTitle: 'Beauty & Personal Wellness',
    icon: '💅',
    summary: 'Hair, Facial & Makeup, Nails, Massage & Spa, Personal Styling',
    midCats: [
      {
        title: 'Hair Services',
        subs: ['Haircut', 'Hair Coloring', 'Hair Treatment', 'Hair Styling'],
      },
      {
        title: 'Beauty Services',
        subs: ['Facial', 'Skincare', 'Eyebrow Services', 'Eyelash Extension', 'Makeup'],
      },
      {
        title: 'Nail Services',
        subs: ['Manicure', 'Pedicure', 'Gel Nails', 'Nail Art'],
      },
      {
        title: 'Massage & Spa',
        subs: ['Body Massage', 'Foot Massage', 'Spa Services'],
      },
      {
        title: 'Personal Styling',
        subs: ['Personal Stylist', 'Wardrobe Consulting', 'Image Consulting'],
      },
    ],
  },
  {
    mainTitle: 'Healthcare & Caregiving',
    icon: '🩺',
    summary: 'Home Nursing, Elderly Caregiver, Physiotherapy, Fitness & Childcare',
    midCats: [
      {
        title: 'Home Nursing',
        subs: ['Home Nursing', 'Post-Surgery Care', 'Elderly Nursing'],
      },
      {
        title: 'Caregiver',
        subs: ['Elderly Caregiver', 'Disabled Care Support', 'Respite Care'],
      },
      {
        title: 'Physiotherapy',
        subs: ['Sports Physiotherapy', 'Rehabilitation', 'Mobility Training'],
      },
      {
        title: 'Fitness & Nutrition',
        subs: ['Personal Trainer', 'Fitness Coaching', 'Nutrition Consultation', 'Meal Planning'],
      },
      {
        title: 'Childcare',
        subs: ['Babysitting', 'Childcare Assistance', 'School Pickup'],
      },
    ],
  },
  {
    mainTitle: 'Pet Services',
    icon: '🐾',
    summary: 'Pet Grooming, Boarding & Sitting, Training, Pet Taxi & Care',
    midCats: [
      {
        title: 'Pet Grooming',
        subs: ['Dog Grooming', 'Cat Grooming', 'Pet Bathing'],
      },
      {
        title: 'Pet Sitting',
        subs: ['Pet Boarding', 'Pet Daycare', 'Home Pet Sitting'],
      },
      {
        title: 'Pet Training',
        subs: ['Dog Training', 'Puppy Training', 'Behaviour Training'],
      },
      {
        title: 'Pet Transportation',
        subs: ['Pet Taxi', 'Pet Relocation'],
      },
      {
        title: 'Pet Walking & Care',
        subs: ['Dog Walking', 'Pet Feeding', 'Pet Photography'],
      },
    ],
  },
  {
    mainTitle: 'Gardening & Outdoor Services',
    icon: '🌿',
    summary: 'Lawn & Tree Care, Landscaping, Pressure Wash, Pool & Solar',
    midCats: [
      {
        title: 'Gardening',
        subs: ['Lawn Mowing', 'Tree Trimming', 'Garden Maintenance', 'Weed Removal'],
      },
      {
        title: 'Landscape',
        subs: ['Landscape Design', 'Garden Installation', 'Irrigation System'],
      },
      {
        title: 'Outdoor Cleaning',
        subs: ['Pressure Washing', 'Roof Cleaning', 'Exterior Wall Cleaning'],
      },
      {
        title: 'Swimming Pool',
        subs: ['Pool Cleaning', 'Pool Maintenance', 'Pool Repair'],
      },
      {
        title: 'Solar Services',
        subs: ['Solar Panel Cleaning', 'Solar Panel Installation', 'Solar System Maintenance'],
      },
    ],
  },
  {
    mainTitle: 'Laundry & Garment Care',
    icon: '👕',
    summary: 'Laundry & Dry Cleaning, Tailoring & Alteration, Shoe & Bag Care',
    midCats: [
      {
        title: 'Laundry',
        subs: ['Wash & Fold', 'Dry Cleaning', 'Laundry Pickup & Delivery', 'Ironing'],
      },
      {
        title: 'Tailoring & Alteration',
        subs: ['Clothes Alteration', 'Suit Alteration', 'Dress Alteration', 'Custom Tailoring'],
      },
      {
        title: 'Shoe & Bag Care',
        subs: ['Shoe Cleaning', 'Shoe Repair', 'Bag Cleaning', 'Bag Repair'],
      },
    ],
  },
  {
    mainTitle: 'Rental & Equipment Services',
    icon: '🚜',
    summary: 'Vehicles, Construction Gear, Home/Event Equipment & Space Rental',
    midCats: [
      {
        title: 'Vehicle Rental',
        subs: ['Car Rental', 'Van Rental', 'Lorry Rental', 'Motorcycle Rental'],
      },
      {
        title: 'Construction Equipment',
        subs: ['Excavator Rental', 'Scaffolding Rental', 'Power Tools Rental'],
      },
      {
        title: 'Home Equipment',
        subs: ['Cleaning Equipment', 'Furniture Rental', 'Appliance Rental'],
      },
      {
        title: 'Event Equipment',
        subs: ['Tables & Chairs', 'Canopy', 'Sound & Lighting'],
      },
      {
        title: 'Space Rental',
        subs: ['Meeting Room', 'Event Space', 'Studio Rental', 'Storage Space'],
      },
    ],
  },
];

export default function SearchCategoriesScreen() {
  const { colors, isDark } = useTheme();
  const { bottomSafeSpace } = useResponsiveUI();

  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCat, setExpandedCat] = useState<string | null>(null);

  const hairlineColor = (colors as any).divider || colors.border;
  const pageTextColor = isDark ? colors.text : '#222325';
  const subTextColor = isDark ? colors.textSecondary : '#62646A';

  const handleSearch = (q = searchQuery) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    router.push({
      pathname: '/service-list',
      params: { categoryName: encodeURIComponent(trimmed) },
    });
  };

  const toggleExpand = (title: string) => {
    setExpandedCat((prev) => (prev === title ? null : title));
  };

  const queryLower = searchQuery.trim().toLowerCase();
  const visibleCategories = !queryLower
    ? COMPLETE_CATEGORY_ARCH
    : COMPLETE_CATEGORY_ARCH.filter((cat) => {
        const matchMain =
          cat.mainTitle.toLowerCase().includes(queryLower) ||
          cat.summary.toLowerCase().includes(queryLower);
        const matchSub = cat.midCats.some(
          (m) =>
            m.title.toLowerCase().includes(queryLower) ||
            m.subs.some((s) => s.toLowerCase().includes(queryLower))
        );
        return matchMain || matchSub;
      });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.surface }]}>
      <View
        style={[
          styles.topHeader,
          {
            backgroundColor: colors.surface,
            borderBottomColor: hairlineColor,
          },
        ]}
      >
        <View style={styles.headerInner}>
          <Text style={[styles.screenTitle, { color: pageTextColor }]}>Categories</Text>

          <View
            style={[
              styles.searchBox,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
              !isDark && styles.searchShadowLight,
            ]}
          >
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={[styles.searchInput, { color: pageTextColor }]}
              placeholder="Search providers or services"
              placeholderTextColor={colors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={() => handleSearch()}
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Text style={[styles.clearBtn, { color: colors.textMuted }]}>✕</Text>
              </TouchableOpacity>
            )}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginTop: 12 }}
            contentContainerStyle={{ gap: 8 }}
          >
            {POPULAR_SEARCHES.map((tag) => (
              <TouchableOpacity
                key={tag}
                activeOpacity={0.8}
                style={[
                  styles.quickPill,
                  {
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.border,
                  },
                ]}
                onPress={() => handleSearch(tag)}
              >
                <Text style={[styles.quickPillTxt, { color: subTextColor }]}>{tag}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: bottomSafeSpace,
          paddingTop: 0,
          paddingHorizontal: 0,
        }}
      >
        <View style={[styles.listCardContainer, { backgroundColor: colors.surface }]}>
          {visibleCategories.length === 0 ? (
            <View style={styles.emptySearchBox}>
              <Text style={{ fontSize: 34, marginBottom: 8 }}>🔎</Text>
              <Text style={[styles.emptySearchTitle, { color: pageTextColor }]}>
                No exact category match for "{searchQuery.trim()}"
              </Text>
              <Text style={[styles.emptySearchSub, { color: subTextColor }]}>
                Search directly across all Pro providers and service packages.
              </Text>
              <TouchableOpacity
                style={[styles.directSearchBtn, { backgroundColor: colors.brand }]}
                onPress={() => handleSearch(searchQuery)}
              >
                <Text style={[styles.directSearchBtnTxt, { color: colors.brandText }]}>
                  Search "{searchQuery.trim()}" →
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            visibleCategories.map((cat) => {
              const isOpen = expandedCat === cat.mainTitle || !!queryLower;
              return (
                <View
                  key={cat.mainTitle}
                  style={[
                    styles.categoryItemBlock,
                    {
                      backgroundColor: colors.surface,
                      borderBottomColor: hairlineColor,
                    },
                  ]}
                >
                  <TouchableOpacity
                    style={styles.categoryMainRow}
                    activeOpacity={0.7}
                    onPress={() => toggleExpand(cat.mainTitle)}
                  >
                    <View style={styles.iconMinimalFrame}>
                      <Text style={styles.iconEmoji}>{cat.icon}</Text>
                    </View>

                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text style={[styles.catTitle, { color: pageTextColor }]}>{cat.mainTitle}</Text>
                      <Text style={[styles.catSub, { color: subTextColor }]} numberOfLines={2}>
                        {cat.summary}
                      </Text>
                    </View>

                    <Text
                      style={[
                        styles.chevronTxt,
                        { color: isOpen ? pageTextColor : colors.textMuted },
                      ]}
                    >
                      {isOpen ? '▲' : '›'}
                    </Text>
                  </TouchableOpacity>

                  {isOpen && (
                    <View
                      style={[
                        styles.expandedSubPanel,
                        {
                          backgroundColor: isDark ? colors.bg : '#FAFAFA',
                          borderTopColor: hairlineColor,
                        },
                      ]}
                    >
                      {/* Browse All Providers & Packages in this Main Category */}
                      <TouchableOpacity
                        activeOpacity={0.85}
                        style={[
                          styles.browseAllMainBtn,
                          {
                            backgroundColor: colors.surface,
                            borderColor: colors.borderStrong,
                          },
                        ]}
                        onPress={() => handleSearch(cat.mainTitle)}
                      >
                        <Text style={[styles.browseAllMainTxt, { color: pageTextColor }]}>
                          View all {cat.mainTitle} Providers & Packages ›
                        </Text>
                      </TouchableOpacity>

                      {cat.midCats.map((mid) => (
                        <View key={mid.title} style={styles.midGroup}>
                          <TouchableOpacity onPress={() => handleSearch(mid.title)}>
                            <Text style={[styles.midTitle, { color: subTextColor }]}>
                              {mid.title} ›
                            </Text>
                          </TouchableOpacity>
                          <View style={styles.subChipsWrap}>
                            {mid.subs.map((sub) => {
                              const cleanSub = sub.replace(' NEW', '').trim();
                              return (
                                <TouchableOpacity
                                  key={sub}
                                  activeOpacity={0.8}
                                  style={[
                                    styles.subChip,
                                    {
                                      backgroundColor: colors.surface,
                                      borderColor: colors.border,
                                    },
                                  ]}
                                  onPress={() => handleSearch(cleanSub)}
                                >
                                  <Text style={[styles.subChipTxt, { color: pageTextColor }]}>
                                    {cleanSub}
                                  </Text>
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
            })
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topHeader: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerInner: {
    width: '100%',
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
    marginBottom: 12,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 16,
    height: 46,
  },
  searchShadowLight: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  searchIcon: { fontSize: 15, marginRight: 10 },
  searchInput: {
    flex: 1,
    fontSize: 15,
    ...Platform.select({
      web: { outlineStyle: 'none' as any },
      default: {},
    }),
  },
  clearBtn: { fontSize: 14, fontWeight: '700', paddingLeft: 8 },
  quickPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  quickPillTxt: { fontSize: 12, fontWeight: '500' },

  listCardContainer: {
    width: '100%',
  },
  categoryItemBlock: {
    borderBottomWidth: 1,
  },
  categoryMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 17,
  },
  iconMinimalFrame: {
    width: 38,
    height: 38,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  iconEmoji: { fontSize: 24 },
  catTitle: {
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 21,
    marginBottom: 3,
  },
  catSub: {
    fontSize: 13,
    fontWeight: '400',
    lineHeight: 18,
  },
  chevronTxt: {
    fontSize: 16,
    fontWeight: '600',
  },

  expandedSubPanel: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  browseAllMainBtn: {
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 14,
  },
  browseAllMainTxt: {
    fontSize: 13,
    fontWeight: '700',
  },
  midGroup: { marginBottom: 14 },
  midTitle: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  subChipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  subChip: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  subChipTxt: { fontSize: 13, fontWeight: '500' },

  emptySearchBox: {
    padding: 36,
    alignItems: 'center',
  },
  emptySearchTitle: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 6,
  },
  emptySearchSub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 16,
  },
  directSearchBtn: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 999,
  },
  directSearchBtnTxt: {
    fontSize: 13,
    fontWeight: '800',
  },
});