// app/post-brief.tsx (Unified Dropdown Selectors for Overview & Scope of Work Matching Service Category + Single/Multi-Select Searchable Picker Modal + Quick Title Suggestions + Upwork-Style UI/UX & Typography + Full Dark/Light Theme + Responsive Editor & Invite Hall)
import * as DocumentPicker from 'expo-document-picker';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { supabase } from '../lib/supabase';
import { FONT_SANS, useTheme } from '../theme';

const STANDARD_LANGUAGES = [
  'English', 'Mandarin', 'Malay', 'Tamil', 'Hindi', 'Spanish',
  'French', 'German', 'Japanese', 'Korean', 'Arabic',
];
const PROFICIENCIES = [
  'Any level', 'Conversational or better', 'Fluent or better', 'Native/bilingual only',
];
const TIMEZONES = [
  '(GMT+08:00) Kuala Lumpur', '(GMT+08:00) Singapore', '(GMT-08:00) Pacific Time',
  '(GMT-05:00) Eastern Time', '(GMT+00:00) London', 'Any Timezone',
];
const VARIANCES = ['Exact match', '-/+ 1 hour', '-/+ 2 hours', '-/+ 3 hours'];
const LOCATIONS = ['Malaysia', 'Singapore', 'Worldwide', 'United States', 'Europe', 'Asia'];
const TIMELINE_NUMBERS = ['1', '2', '3', '4', '5', '6', '7'];
const TIMELINE_UNITS = ['Days', 'Weeks', 'Months'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const STANDARD_FULL_CATEGORIES = [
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

const REMOTE_FIRST_CATEGORIES = new Set([
  'IT & Digital Technology',
  'Design, Marketing & Creative',
  'Business & Professional Services',
]);

// --- Overview Dropdown Options ---
const OVERVIEW_GOALS = [
  'New installation / setup',
  'Repair / fix an issue',
  'Regular maintenance / servicing',
  'Replacement / upgrade',
  'Deep cleaning / refresh',
  'Moving / relocation',
  'Custom design / build',
  'Event / special occasion',
  'Consultation / advice',
  'Inspection / troubleshooting',
  'Emergency help',
  'Extra manpower / backup',
];

const OVERVIEW_URGENCY = [
  'Today / ASAP (Urgent)',
  'Within 2–3 days',
  'This week',
  'Next week',
  'This month',
  'Flexible / no rush',
  'Just comparing quotes',
];

const OVERVIEW_TIME_SLOTS = [
  'Weekday morning (9am–12pm)',
  'Weekday afternoon (12pm–6pm)',
  'Weekday evening (after 6pm)',
  'Weekend morning',
  'Weekend afternoon',
  'Public holiday OK',
  'Anytime / flexible',
];

const SERVICE_MODES = [
  'On-site (at my location)',
  'Online / remote',
  "At provider's shop / studio",
  'Pick-up & delivery',
];

const PROPERTY_TYPES = [
  'Condo / Apartment',
  'Terrace / Landed House',
  'Semi-D / Bungalow',
  'Shop lot / Retail',
  'Office / Commercial',
  'Factory / Warehouse',
  'School / Hall / Venue',
  'Vehicle',
  'Not applicable',
];

const ACCESS_NOTES = [
  'Free parking available',
  'Visitor pass / guardhouse',
  'Lift available',
  'Stairs only',
  'Loading bay available',
  'Management approval needed',
  'High ceiling / ladder needed',
  'Pets on site',
  'Power & water available',
  'Elderly / baby at home',
];

const REGION_AREAS: Record<'Malaysia' | 'Singapore', Record<string, string[]>> = {
  Malaysia: {
    Johor: [
      'JB City Centre', 'Mount Austin', 'Skudai', 'Bukit Indah', 'Taman Molek',
      'Sutera Utama', 'Desa Tebrau', 'Eco Botanic', 'Iskandar Puteri', 'Setia Tropika',
      'Permas Jaya', 'Pasir Gudang', 'Masai', 'Ulu Tiram', 'Senai', 'Kulai',
      'Taman Universiti', 'Mutiara Rini', 'Johor Jaya', 'Batu Pahat', 'Kluang', 'Muar',
    ],
    'Kuala Lumpur': [
      'KLCC / Bukit Bintang', 'Bangsar / Mid Valley', 'Cheras', 'Mont Kiara',
      'Kepong', 'Setapak / Wangsa Maju', 'TTDI', 'Bukit Jalil / Sri Petaling', 'Sentul', 'Old Klang Road',
    ],
    Selangor: [
      'Petaling Jaya (PJ)', 'Subang Jaya / USJ', 'Shah Alam', 'Puchong', 'Klang',
      'Kajang', 'Damansara', 'Seri Kembangan', 'Cyberjaya', 'Ampang', 'Bangi', 'Rawang',
    ],
    Penang: [
      'George Town', 'Bayan Lepas', 'Gelugor', 'Tanjung Tokong', 'Butterworth', 'Bukit Mertajam', 'Batu Kawan',
    ],
    Melaka: ['Melaka City', 'Ayer Keroh', 'Batu Berendam', 'Cheng', 'Klebang'],
    'Negeri Sembilan': ['Seremban', 'Nilai', 'Port Dickson', 'Senawang'],
    Perak: ['Ipoh', 'Taiping', 'Sitiawan / Manjung', 'Kampar'],
    Pahang: ['Kuantan', 'Bentong / Genting', 'Temerloh'],
    Kedah: ['Alor Setar', 'Sungai Petani', 'Kulim', 'Langkawi'],
    Sabah: ['Kota Kinabalu', 'Penampang', 'Sandakan', 'Tawau'],
    Sarawak: ['Kuching', 'Miri', 'Sibu', 'Bintulu'],
    'All Malaysia': ['Nationwide'],
  },
  Singapore: {
    'Central Region': ['Orchard', 'Bugis / City Hall', 'Tanjong Pagar', 'Novena / Toa Payoh', 'Bishan / AMK', 'Queenstown', 'Kallang'],
    'East Region': ['Tampines', 'Bedok', 'Pasir Ris', 'Paya Lebar', 'Changi / Simei', 'Marine Parade'],
    'North-East Region': ['Sengkang', 'Punggol', 'Hougang', 'Serangoon'],
    'North Region': ['Woodlands', 'Yishun', 'Sembawang'],
    'West Region': ['Jurong East / West', 'Clementi', 'Bukit Batok', 'Choa Chu Kang', 'Bukit Panjang'],
    'All Singapore': ['Islandwide'],
  },
};

// --- Scope of Work Category-Specific Tasks (15 Categories) ---
const CATEGORY_TASK_OPTIONS: Record<string, string[]> = {
  'Home Services & Cleaning': [
    'Regular House Cleaning', 'Deep Cleaning', 'Move-In / Move-Out Cleaning', 'Post-Renovation Cleaning',
    'Kitchen & Bathroom Cleaning', 'General Aircond Servicing', 'Aircond Chemical Wash', 'Aircond Repair / Leak',
    'Aircond Installation', 'Aircond Gas Refill', 'Pipe / Water Leak Repair', 'Toilet / Sink Repair',
    'Water Heater / Pump', 'Electrical Wiring / Repair', 'Lighting / Ceiling Fan', 'Socket / Switch Install',
    'Furniture Assembly', 'Wall Mounting / Drilling', 'Door & Lock Repair', 'Pest Control', 'Appliance Repair',
  ],
  'Construction & Renovation': [
    'Full House Renovation', 'Kitchen Renovation', 'Bathroom Renovation', 'Office / Shop Renovation',
    'Interior Painting', 'Exterior / Roof Painting', 'Kitchen Cabinet', 'Custom Wardrobe',
    'Wooden Door / Carpentry', 'Roof Leak / Waterproofing', 'Roof Repair / Replacement',
    'Tiling / Flooring', 'Vinyl / Wooden Flooring', 'Plaster Ceiling', 'Glass / Gypsum Partition',
    'Welding / Metal Gate', 'Window Grill', 'Aluminium Window / Glass', 'Hacking & Disposal',
  ],
  'Automotive Services': [
    'General Car Servicing', 'Engine Repair / Diagnostics', 'Brake Pad / Disc Repair', 'Battery Replacement',
    'Car Aircond Servicing', 'Car Aircond Repair / Gas', 'Basic Car Wash', 'Interior Detailing',
    'Exterior Polishing / Wax', 'Ceramic Coating', 'Tyre Replacement / Puncture', 'Wheel Alignment / Balance',
    'Dashcam Installation', 'Android Player / Audio', 'Window Tinting', 'Car Towing / Jump Start', 'Motorcycle Servicing',
  ],
  'Moving & Logistics': [
    'House Moving', 'Condo / Apartment Moving', 'Office Moving', 'Single Item / Furniture Moving',
    '1-Ton Lorry', '3-Ton Lorry', '5-Ton Lorry', 'Van with Driver', 'Manpower / Movers Only',
    'Packing & Unpacking', 'Furniture Wrapping', 'Furniture Disassembly / Assembly',
    'Same-Day Delivery', 'Parcel / Document Delivery', 'Disposal of Old Furniture', 'Short-Term Storage',
  ],
  'Business & Professional Services': [
    'Monthly Bookkeeping', 'Personal / Corporate Tax Filing', 'Payroll Processing', 'Financial Reporting',
    'SST Registration / Filing', 'SSM / Company Registration', 'Company Secretarial / Annual Return',
    'Business Plan / Strategy', 'Market Research', 'Recruitment / HR Support',
    'Legal Consultation', 'Contract Drafting / Review', 'Insurance Advisory / Policy', 'Property Rental / Sales',
  ],
  'IT & Digital Technology': [
    'Laptop / PC Repair', 'Data Recovery / Backup', 'Software / OS Setup', 'IT Support / Troubleshooting',
    'WiFi / Router Setup', 'Network Cabling', 'Server Setup', 'Company Website',
    'E-Commerce Store', 'Mobile App Development', 'Web App / Dashboard', 'Website Maintenance',
    'CRM / Business Software', 'Workflow Automation', 'AI Chatbot / Integration', 'CCTV / Smart Lock Install',
  ],
  'Design, Marketing & Creative': [
    'Logo Design', 'Brand Identity', 'Social Media Posts / Reels', 'Poster / Flyer / Brochure',
    'Packaging Design', 'Business Card', 'Website / UI Design', 'SEO Optimization',
    'Google Ads', 'Facebook / IG Ads', 'TikTok Ads / Management', 'Copywriting / Content',
    'Translation / Proofreading', 'Video Editing', 'Product / Event Photography', 'Drone / Corporate Video', 'Banner / Sticker Printing',
  ],
  'Events & Entertainment': [
    'Corporate Event Planning', 'Birthday Party', 'Wedding Planning', 'Product Launch',
    'Buffet Catering', 'Wedding / Corporate Catering', 'Private Chef', 'Tables & Chairs Rental',
    'Canopy / Tent Setup', 'Sound & Lighting System', 'Stage Setup', 'Emcee / Host',
    'DJ / Live Band', 'Magician / Entertainer', 'Balloon Decoration', 'Flower / Stage Decoration',
  ],
  'Education & Coaching': [
    'Primary School Tuition', 'Secondary School Tuition', 'Mathematics', 'Science',
    'English Class', 'Mandarin Class', 'Bahasa Melayu Class', 'Japanese / Korean',
    'Piano / Guitar / Music', 'Vocal Training', 'Basketball / Badminton', 'Football / Tennis',
    'Swimming Lesson', 'Computer / Coding Training', 'Business / Marketing Coaching', 'Drawing / Art / Dance',
  ],
  'Beauty & Personal Wellness': [
    'Haircut / Styling', 'Hair Coloring / Treatment', 'Facial / Skincare', 'Eyebrow Embroidery / Shaping',
    'Eyelash Extension', 'Bridal / Event Makeup', 'Manicure', 'Pedicure',
    'Gel Nails / Nail Art', 'Body Massage', 'Foot Reflexology', 'Postnatal Massage', 'Personal Styling',
  ],
  'Healthcare & Caregiving': [
    'Home Nursing', 'Post-Surgery Care', 'Elderly Nursing / Care', 'Wound Dressing / Injection',
    'Elderly Companion', 'Disabled Care Support', 'Respite Care', 'Physiotherapy',
    'Sports Rehab', 'Mobility Training', 'Personal Trainer', 'Fitness / Meal Coaching',
    'Babysitting', 'Confinement / Nanny Care', 'School Pickup',
  ],
  'Pet Services': [
    'Dog Basic Grooming', 'Dog Full Grooming', 'Cat Grooming', 'Pet Bathing & Nail Trim',
    'Pet Boarding', 'Pet Daycare', 'Home Pet Sitting', 'Dog Walking',
    'Pet Feeding Visit', 'Dog / Puppy Training', 'Behaviour Training', 'Pet Taxi / Vet Trip', 'Pet Relocation',
  ],
  'Gardening & Outdoor Services': [
    'Lawn Mowing', 'Grass Cutting', 'Tree Trimming / Pruning', 'Tree Removal',
    'Garden Maintenance', 'Weed Removal', 'Landscape Design', 'Garden Installation',
    'Irrigation System', 'Pressure Washing', 'Exterior Wall / Roof Wash', 'Swimming Pool Cleaning',
    'Pool Maintenance / Repair', 'Solar Panel Cleaning', 'Solar Panel Install / Service',
  ],
  'Laundry & Garment Care': [
    'Wash & Fold', 'Dry Cleaning', 'Ironing / Pressing', 'Laundry Pickup & Delivery',
    'Curtain / Carpet Cleaning', 'Bedding / Comforter Wash', 'Clothes Alteration', 'Suit / Dress Alteration',
    'Zipper / Button Repair', 'Custom Tailoring', 'Shoe Cleaning', 'Shoe Repair', 'Bag Cleaning / Repair',
  ],
  'Rental & Equipment Services': [
    'Car Rental', 'Van Rental', 'Lorry Rental', 'Motorcycle Rental',
    'Excavator / Machinery', 'Scaffolding Rental', 'Power Tools / Ladder', 'Cleaning Equipment',
    'Furniture / Appliance Rental', 'Tables & Chairs', 'Canopy / Tent', 'Sound & Lighting',
    'Meeting Room', 'Event Space / Hall', 'Photo / Video Studio', 'Storage Space',
  ],
};

const SCOPE_QUANTITIES = [
  '1 unit / small job',
  '2–3 units / medium',
  '4–5 units / large',
  '6+ units / full project',
  'Studio / 1–2 rooms',
  '3–4 rooms / Condo',
  'Full landed house / Office',
  'Not sure — need assessment',
];

const SCOPE_MATERIALS = [
  'Provider brings all tools & materials',
  'Provider brings tools, I supply materials',
  'I already have some materials',
  'Need provider to advise & quote',
];

const SCOPE_EXTRAS = [
  'Site visit / inspection first',
  'Include cleanup & disposal',
  'Workmanship warranty preferred',
  'Official receipt / invoice needed',
  'Send before & after photos',
  'Itemized quotation requested',
  'Eco-friendly / pet-safe products',
  'Keep noise & dust minimal',
  'Same-day completion preferred',
  'Follow building / MCST rules',
];

const MOCK_SELLERS = [
  {
    id: '1',
    logo: 'https://images.unsplash.com/photo-1560179707-f14e90ef3623?auto=format&fit=crop&w=100&q=80',
    name: 'MASTER COOL AIRCOND & ELECTRICAL',
    level: 'Level 2',
    rating: '4.9',
    reviews: '325',
    type: 'Pro Team',
    est: '2019',
    location: 'Johor Bahru, Malaysia',
    team: [
      {
        name: 'Tan K.W.',
        role: 'Lead Technician',
        avatar: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?auto=format&fit=crop&w=50&q=80',
      },
      {
        name: 'Aiman',
        role: 'Wiring Specialist',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=50&q=80',
      },
    ],
    tags: ['Chemical Cleaning', 'Aircond Servicing', 'Gas Refill', 'Wiring', '+5'],
    portfolio: [
      'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=300&q=80',
      'https://images.unsplash.com/photo-1522542843604-fe50449d7653?auto=format&fit=crop&w=300&q=80',
    ],
    price: 'From MYR 120/unit',
    responsive: true,
  },
  {
    id: '2',
    logo: 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&w=100&q=80',
    name: 'JDI DIGITAL & CREATIVE STUDIO',
    vetted: true,
    rating: '4.8',
    reviews: '187',
    type: 'Agency',
    est: '2017',
    location: 'Kuala Lumpur, Malaysia',
    team: [
      {
        name: 'Jigar',
        role: 'Founder',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=50&q=80',
      },
      {
        name: 'Piya',
        role: 'Project Mgr',
        avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=50&q=80',
      },
    ],
    tags: ['Offers hourly rates', 'Website Development', 'Logo Design', 'Digital Marketing', '+12'],
    portfolio: [
      'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=300&q=80',
      'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=300&q=80',
    ],
    price: 'From MYR 680/project',
    responsive: true,
  },
];

const webPointer = Platform.select({ web: { cursor: 'pointer' as any }, default: {} });
const webNoOutline = Platform.select({ web: { outlineStyle: 'none' as any }, default: {} });

const showNotice = (title: string, message: string) => {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.alert === 'function') {
    window.alert(`${title}\n${message}`);
  } else {
    Alert.alert(title, message);
  }
};

const generateCalendarGrid = (calDate: Date) => {
  const y = calDate.getFullYear();
  const m = calDate.getMonth();
  const daysInM = new Date(y, m + 1, 0).getDate();
  const firstDay = new Date(y, m, 1).getDay();
  const startOff = firstDay === 0 ? 6 : firstDay - 1;
  const days = [];
  for (let i = 0; i < startOff; i++) days.push({ day: '', current: false });
  for (let i = 1; i <= daysInM; i++) {
    days.push({
      day: i,
      current: true,
      dateStr: `${i.toString().padStart(2, '0')}/${(m + 1).toString().padStart(2, '0')}/${y}`,
    });
  }
  return days;
};

const formatBudgetDisplay = (budgetPrefs: any) => {
  if (!budgetPrefs) return 'Not set';
  if (budgetPrefs.type === 'Fixed price') {
    return budgetPrefs.fixed ? `Up to MYR ${budgetPrefs.fixed}` : 'Up to MYR 0';
  }
  return `MYR ${budgetPrefs.hourlyFrom || 0} – ${budgetPrefs.hourlyTo || 0}/hr`;
};

const formatTimelineDisplay = (budgetPrefs: any) => {
  if (!budgetPrefs) return 'Flexible';
  if (budgetPrefs.timeline === 'specific') {
    return budgetPrefs.date ? `By ${budgetPrefs.date}` : 'Specific date';
  }
  if (budgetPrefs.timeline === 'general') {
    return `Within ${budgetPrefs.generalCount} ${budgetPrefs.generalUnit}`;
  }
  return 'Flexible schedule';
};

const toggleArrayItem = (list: string[], item: string) =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

// Unified Dropdown Field matching `Service category` (supports single & multi-select with removable summary tags)
function DropdownField({
  label,
  hint,
  required,
  valueText,
  placeholder,
  countBadge,
  selectedTags,
  onRemoveTag,
  hasError,
  onPress,
  isDark,
  colors,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  valueText: string;
  placeholder: string;
  countBadge?: number;
  selectedTags?: string[];
  onRemoveTag?: (tag: string) => void;
  hasError?: boolean;
  onPress: () => void;
  isDark: boolean;
  colors: any;
}) {
  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#5E5E5E';
  const mutedText = colors.textMuted || '#95979D';
  const inputBg = isDark ? colors.surfaceElevated || colors.surface : '#FFFFFF';
  const borderStrong = isDark ? colors.borderStrong : '#D4D4D8';
  const subtleBg = isDark ? colors.surfaceMuted : '#F4F4F5';
  const hairline = isDark ? colors.border : '#EFEFEF';
  const errorColor = isDark ? '#FB7185' : '#E11D48';

  const hasValue = Boolean(valueText && valueText.trim().length > 0);

  return (
    <View style={styles.dropdownFieldWrap}>
      <View style={styles.subGroupHeader}>
        <Text style={[styles.subGroupLabel, { color: primaryText }]}>
          {label}
          {required ? <Text style={{ color: errorColor }}> *</Text> : null}
        </Text>
        {hint ? <Text style={[styles.subGroupMeta, { color: mutedText }]}>{hint}</Text> : null}
      </View>

      <TouchableOpacity
        activeOpacity={0.75}
        onPress={onPress}
        style={[
          styles.selectPillBtn,
          {
            backgroundColor: hasError
              ? isDark
                ? 'rgba(225, 29, 72, 0.08)'
                : '#FFF5F6'
              : inputBg,
            borderColor: hasError ? errorColor : borderStrong,
          },
          webPointer,
        ]}
      >
        <Text
          style={[styles.selectPillTxt, { color: hasValue ? primaryText : mutedText }]}
          numberOfLines={1}
        >
          {hasValue ? valueText : placeholder}
        </Text>
        <View style={styles.selectRightGroup}>
          {typeof countBadge === 'number' && countBadge > 0 && (
            <View
              style={[
                styles.selectCountBadge,
                { backgroundColor: isDark ? 'rgba(253, 203, 2, 0.18)' : '#FEF9C3' },
              ]}
            >
              <Text
                style={[
                  styles.selectCountBadgeTxt,
                  { color: isDark ? '#FDCB02' : '#854D0E' },
                ]}
              >
                {countBadge}
              </Text>
            </View>
          )}
          <Text style={[styles.chevronTxt, { color: secondaryText }]}>⌄</Text>
        </View>
      </TouchableOpacity>

      {selectedTags && selectedTags.length > 0 && onRemoveTag ? (
        <View style={styles.selectedTagsWrap}>
          {selectedTags.map((tag) => (
            <TouchableOpacity
              key={tag}
              activeOpacity={0.75}
              onPress={() => onRemoveTag(tag)}
              style={[
                styles.selectedMiniTag,
                {
                  backgroundColor: isDark ? subtleBg : '#FFFDF2',
                  borderColor: isDark ? borderStrong : '#FDE68A',
                },
                webPointer,
              ]}
            >
              <Text style={[styles.selectedMiniTagTxt, { color: primaryText }]} numberOfLines={1}>
                {tag}
              </Text>
              <Text style={[styles.selectedMiniTagX, { color: secondaryText }]}>✕</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function RadioRow({
  label,
  selected,
  onPress,
  primaryText,
  borderColor,
  isDark,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  primaryText: string;
  borderColor: string;
  isDark: boolean;
}) {
  return (
    <TouchableOpacity style={[styles.radioRow, webPointer]} onPress={onPress} activeOpacity={0.7}>
      <View
        style={[
          styles.radioOuter,
          { borderColor: selected ? (isDark ? '#FDCB02' : '#18181B') : borderColor },
          selected && styles.radioOuterSelected,
        ]}
      />
      <Text style={[styles.radioLabel, { color: primaryText }]}>{label}</Text>
    </TouchableOpacity>
  );
}

function CheckboxRow({
  label,
  selected,
  onPress,
  primaryText,
  borderColor,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  primaryText: string;
  borderColor: string;
}) {
  return (
    <TouchableOpacity style={[styles.radioRow, webPointer]} onPress={onPress} activeOpacity={0.7}>
      <View
        style={[
          styles.checkboxOuter,
          { borderColor: selected ? '#FDCB02' : borderColor },
          selected && styles.checkboxOuterSelected,
        ]}
      >
        {selected && <Text style={styles.checkMark}>✓</Text>}
      </View>
      <Text style={[styles.radioLabel, { color: primaryText }]}>{label}</Text>
    </TouchableOpacity>
  );
}

function SummarySectionCard({
  title,
  required,
  hasError,
  onPress,
  actionLabel,
  children,
  colors,
  isDark,
}: any) {
  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#5E5E5E';
  const cardBg = isDark ? colors.surface : '#FFFFFF';
  const borderCol = hasError ? '#E11D48' : isDark ? colors.border : '#E5E7EB';
  const subtleBg = isDark ? colors.surfaceMuted : '#F4F4F5';
  const hairline = isDark ? colors.border : '#EFEFEF';

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={[
        styles.sectionCard,
        {
          backgroundColor: hasError ? (isDark ? 'rgba(225, 29, 72, 0.08)' : '#FFF5F6') : cardBg,
          borderColor: borderCol,
          borderWidth: hasError ? 1.5 : 1,
        },
        !isDark && !hasError && styles.softCardShadow,
        webPointer,
      ]}
    >
      <View style={styles.sectionCardHeader}>
        <View style={styles.sectionTitleRow}>
          <Text style={[styles.sectionTitle, { color: primaryText }]}>{title}</Text>
          <View
            style={[
              styles.reqPill,
              {
                backgroundColor: required
                  ? hasError
                    ? isDark
                      ? 'rgba(225, 29, 72, 0.2)'
                      : '#FFE4E6'
                    : isDark
                    ? 'rgba(253, 203, 2, 0.14)'
                    : '#FEF9C3'
                  : subtleBg,
              },
            ]}
          >
            <Text
              style={[
                styles.reqPillTxt,
                {
                  color: required
                    ? hasError
                      ? isDark
                        ? '#FB7185'
                        : '#BE123C'
                      : isDark
                      ? '#FDCB02'
                      : '#854D0E'
                    : secondaryText,
                },
              ]}
            >
              {required ? 'Required' : 'Optional'}
            </Text>
          </View>
        </View>

        <View style={[styles.editPillBtn, { backgroundColor: subtleBg, borderColor: hairline }]}>
          <Text style={[styles.editPillTxt, { color: primaryText }]}>{actionLabel}</Text>
        </View>
      </View>

      <View style={[styles.sectionCardBody, { borderTopColor: hairline }]}>{children}</View>
    </TouchableOpacity>
  );
}

// =====================================================================
// Step 1: Job Editor Screen (Unified Dropdown Selectors)
// =====================================================================
function JobEditorScreen({ initialData, onComplete, onCancel }: any) {
  const { colors, isDark } = useTheme();
  const { width } = useWindowDimensions();
  const isWide = width >= 768;
  const isDesktopModal = width >= 640;
  const scrollRef = useRef<ScrollView>(null);

  const initOv = initialData?.overviewSelections || {};
  const initSc = initialData?.scopeSelections || {};

  const [title, setTitle] = useState(initialData?.title || '');
  const [category, setCategory] = useState<string>(initialData?.category || '');
  const [categories, setCategories] = useState<string[]>(STANDARD_FULL_CATEGORIES);

  const [jobType, setJobType] = useState<'One-time' | 'Ongoing'>(initialData?.jobType || 'One-time');
  const [isJobTypeModalVisible, setJobTypeModalVisible] = useState(false);
  const [tempJobType, setTempJobType] = useState<'One-time' | 'Ongoing'>(jobType);

  // Overview dropdown state
  const [overviewGoals, setOverviewGoals] = useState<string[]>(initOv.goals || []);
  const [overviewUrgency, setOverviewUrgency] = useState<string>(initOv.urgency || '');
  const [overviewTimeSlots, setOverviewTimeSlots] = useState<string[]>(initOv.timeSlots || []);
  const [serviceMode, setServiceMode] = useState<string>(initOv.serviceMode || SERVICE_MODES[0]);
  const [jobCountry, setJobCountry] = useState<'Malaysia' | 'Singapore'>(initOv.country || 'Malaysia');
  const [jobState, setJobState] = useState<string>(initOv.state || 'Johor');
  const [jobArea, setJobArea] = useState<string>(initOv.area || '');
  const [customArea, setCustomArea] = useState<string>(initOv.customArea || '');
  const [propertyType, setPropertyType] = useState<string>(initOv.propertyType || '');
  const [accessNotes, setAccessNotes] = useState<string[]>(initOv.accessNotes || []);
  const [overviewNote, setOverviewNote] = useState<string>(initOv.note || '');
  const [showOverviewNote, setShowOverviewNote] = useState<boolean>(Boolean(initOv.note));

  // Scope of work dropdown state
  const [selectedTasks, setSelectedTasks] = useState<string[]>(initSc.tasks || []);
  const [scopeQuantity, setScopeQuantity] = useState<string>(initSc.quantity || '');
  const [scopeMaterial, setScopeMaterial] = useState<string>(initSc.material || SCOPE_MATERIALS[0]);
  const [scopeExtras, setScopeExtras] = useState<string[]>(initSc.extras || []);
  const [scopeNote, setScopeNote] = useState<string>(initSc.note || '');
  const [showScopeNote, setShowScopeNote] = useState<boolean>(Boolean(initSc.note));

  // Ideal provider modal state
  const [isCandidateModalVisible, setCandidateModalVisible] = useState(false);
  const [candidatePrefs, setCandidatePrefs] = useState(
    initialData?.candidatePrefs || {
      skills: '',
      lang: 'English',
      proficiency: 'Fluent or better',
      locType: 'Location',
      location: 'Malaysia',
      baseTz: '(GMT+08:00) Kuala Lumpur',
      tzVariance: '-/+ 1 hour',
      level: 'Any level',
      vetted: false,
      agencies: 'No preference',
    }
  );
  const [tempSkills, setTempSkills] = useState(candidatePrefs.skills);
  const [tempLang, setTempLang] = useState(candidatePrefs.lang);
  const [tempProficiency, setTempProficiency] = useState(candidatePrefs.proficiency);
  const [tempLocType, setTempLocType] = useState<'Location' | 'Time zone'>(candidatePrefs.locType as any);
  const [tempLocation, setTempLocation] = useState(candidatePrefs.location);
  const [tempBaseTz, setTempBaseTz] = useState(candidatePrefs.baseTz);
  const [tempTzVariance, setTempTzVariance] = useState(candidatePrefs.tzVariance);
  const [tempLevel, setTempLevel] = useState(candidatePrefs.level);
  const [tempVetted, setTempVetted] = useState(candidatePrefs.vetted);
  const [tempAgencies, setTempAgencies] = useState(candidatePrefs.agencies);

  // Budget & timeline modal state
  const [isBudgetModalVisible, setBudgetModalVisible] = useState(false);
  const [budgetPrefs, setBudgetPrefs] = useState(
    initialData?.budgetPrefs || {
      type: 'Fixed price',
      fixed: '',
      hourlyFrom: '',
      hourlyTo: '',
      timeline: 'flexible',
      date: '',
      generalCount: '4',
      generalUnit: 'Weeks',
      collab: false,
    }
  );
  const [tempBudgetType, setTempBudgetType] = useState(budgetPrefs.type);
  const [tempFixed, setTempFixed] = useState(budgetPrefs.fixed);
  const [tempHourlyFrom, setTempHourlyFrom] = useState(budgetPrefs.hourlyFrom);
  const [tempHourlyTo, setTempHourlyTo] = useState(budgetPrefs.hourlyTo);
  const [tempTimeline, setTempTimeline] = useState(budgetPrefs.timeline);
  const [tempDate, setTempDate] = useState(budgetPrefs.date);
  const [tempGeneralCount, setTempGeneralCount] = useState(budgetPrefs.generalCount);
  const [tempGeneralUnit, setTempGeneralUnit] = useState(budgetPrefs.generalUnit);
  const [tempCollab, setTempCollab] = useState(budgetPrefs.collab);

  const isBudgetSet =
    budgetPrefs.type === 'Fixed price'
      ? budgetPrefs.fixed.trim() !== ''
      : budgetPrefs.hourlyFrom.trim() !== '' && budgetPrefs.hourlyTo.trim() !== '';

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [calDate, setCalDate] = useState(() => new Date());

  // Attachments modal state
  const [isAttachmentModalVisible, setAttachmentModalVisible] = useState(false);
  const [attachments, setAttachments] = useState<string[]>(initialData?.attachments || []);
  const [tempAttachments, setTempAttachments] = useState<string[]>(attachments);

  // Unified Picker Modal state (supports both single-select and multi-select with search)
  const [pickerConfig, setPickerConfig] = useState<{
    visible: boolean;
    title: string;
    options: string[];
    multi: boolean;
    selectedValue: string;
    selectedValues: string[];
    allowClear: boolean;
    onSelect: (val: string) => void;
    onConfirmMulti: (vals: string[]) => void;
  }>({
    visible: false,
    title: '',
    options: [],
    multi: false,
    selectedValue: '',
    selectedValues: [],
    allowClear: false,
    onSelect: () => {},
    onConfirmMulti: () => {},
  });
  const [pickerSearch, setPickerSearch] = useState('');

  const closePicker = () => {
    setPickerSearch('');
    setPickerConfig((prev) => ({ ...prev, visible: false }));
  };

  const openPicker = (
    pickerTitle: string,
    options: string[],
    selectedValue: string,
    onSelect: (val: string) => void,
    allowClear = false
  ) => {
    Keyboard.dismiss();
    setPickerSearch('');
    setPickerConfig({
      visible: true,
      title: pickerTitle,
      options,
      multi: false,
      selectedValue,
      selectedValues: [],
      allowClear,
      onSelect,
      onConfirmMulti: () => {},
    });
  };

  const openMultiPicker = (
    pickerTitle: string,
    options: string[],
    selectedValues: string[],
    onConfirmMulti: (vals: string[]) => void
  ) => {
    Keyboard.dismiss();
    setPickerSearch('');
    setPickerConfig({
      visible: true,
      title: pickerTitle,
      options,
      multi: true,
      selectedValue: '',
      selectedValues: [...selectedValues],
      allowClear: true,
      onSelect: () => {},
      onConfirmMulti,
    });
  };

  const filteredPickerOptions = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return pickerConfig.options;
    return pickerConfig.options.filter((opt) => opt.toLowerCase().includes(q));
  }, [pickerConfig.options, pickerSearch]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showValidationErrors, setShowValidationErrors] = useState(false);

  useEffect(() => {
    setCategories(STANDARD_FULL_CATEGORIES);
  }, []);

  const isRemoteMode = serviceMode === 'Online / remote';
  const availableStates = Object.keys(REGION_AREAS[jobCountry]);
  const availableAreas = REGION_AREAS[jobCountry][jobState] || [];
  const categoryTasks = category ? CATEGORY_TASK_OPTIONS[category] || [] : [];

  const resolvedLocationText = useMemo(() => {
    if (isRemoteMode) return 'Online / remote';
    const pickedArea = customArea.trim() || jobArea;
    return [pickedArea, jobState, jobCountry].filter(Boolean).join(', ');
  }, [isRemoteMode, customArea, jobArea, jobState, jobCountry]);

  // Compose readable Overview text from selected dropdown values
  const composedOverview = useMemo(() => {
    const lines: string[] = [];
    if (overviewGoals.length > 0) lines.push(`Goal: ${overviewGoals.join(', ')}`);
    if (overviewUrgency) lines.push(`Urgency: ${overviewUrgency}`);
    if (overviewTimeSlots.length > 0) lines.push(`Preferred time: ${overviewTimeSlots.join(', ')}`);
    lines.push(`Service mode: ${serviceMode}`);
    if (!isRemoteMode && resolvedLocationText) lines.push(`Location: ${resolvedLocationText}`);
    if (!isRemoteMode && propertyType) lines.push(`Property type: ${propertyType}`);
    if (!isRemoteMode && accessNotes.length > 0) lines.push(`Access & parking: ${accessNotes.join(', ')}`);
    if (overviewNote.trim()) lines.push(`Note: ${overviewNote.trim()}`);
    return lines.join('\n');
  }, [
    overviewGoals, overviewUrgency, overviewTimeSlots, serviceMode,
    isRemoteMode, resolvedLocationText, propertyType, accessNotes, overviewNote,
  ]);

  // Compose readable Scope of Work text from selected dropdown values
  const composedScope = useMemo(() => {
    const lines: string[] = [];
    selectedTasks.forEach((task) => lines.push(`- ${task}`));
    if (scopeQuantity) lines.push(`- Size / quantity: ${scopeQuantity}`);
    if (scopeMaterial) lines.push(`- Materials & tools: ${scopeMaterial}`);
    if (scopeExtras.length > 0) lines.push(`- Requirements: ${scopeExtras.join(', ')}`);
    if (scopeNote.trim()) lines.push(`- Extra note: ${scopeNote.trim()}`);
    return lines.join('\n');
  }, [selectedTasks, scopeQuantity, scopeMaterial, scopeExtras, scopeNote]);

  // One-tap suggested titles when the title input is still blank
  const titleSuggestions = useMemo(() => {
    const list: string[] = [];
    const areaSuffix = !isRemoteMode && (jobArea || jobState) ? ` (${jobArea || jobState})` : '';
    if (selectedTasks.length >= 2) {
      list.push(`${selectedTasks[0]} & ${selectedTasks[1]}${areaSuffix}`);
    }
    if (selectedTasks.length >= 1) {
      list.push(`${selectedTasks[0]} needed${areaSuffix}`);
      if (scopeQuantity && !scopeQuantity.startsWith('Not sure')) {
        list.push(`${selectedTasks[0]} — ${scopeQuantity.split('/')[0].trim()}`);
      }
    } else if (category) {
      list.push(`${category} needed${areaSuffix}`);
    }
    return Array.from(new Set(list)).slice(0, 3);
  }, [selectedTasks, category, scopeQuantity, isRemoteMode, jobArea, jobState]);

  const handleSelectCategory = (val: string) => {
    if (val !== category) {
      setCategory(val);
      setSelectedTasks([]);
      if (REMOTE_FIRST_CATEGORIES.has(val) && serviceMode === SERVICE_MODES[0]) {
        setServiceMode('Online / remote');
      } else if (!REMOTE_FIRST_CATEGORIES.has(val) && serviceMode === 'Online / remote') {
        setServiceMode(SERVICE_MODES[0]);
      }
    }
    closePicker();
  };

  // Validation
  const isTitleMissing = !title.trim();
  const isCategoryMissing = !category.trim();
  const isOverviewMissing = overviewGoals.length === 0 && !overviewUrgency && !overviewNote.trim();
  const isScopeMissing = selectedTasks.length === 0 && !scopeNote.trim();
  const isAmountMissing =
    (budgetPrefs.type === 'Fixed price' && !budgetPrefs.fixed.trim()) ||
    (budgetPrefs.type === 'Hourly rate' && (!budgetPrefs.hourlyFrom.trim() || !budgetPrefs.hourlyTo.trim()));
  const isDateMissing = budgetPrefs.timeline === 'specific' && !budgetPrefs.date.trim();
  const isBudgetCardMissing = isAmountMissing || isDateMissing;

  const missingLabels: string[] = [];
  if (isTitleMissing) missingLabels.push('Job title');
  if (isCategoryMissing) missingLabels.push('Service category');
  if (isOverviewMissing) missingLabels.push('Overview (select at least 1 option)');
  if (isScopeMissing) missingLabels.push('Scope of work (select at least 1 task)');
  if (isAmountMissing) missingLabels.push('Budget amount');
  if (isDateMissing) missingLabels.push('Target date');

  const missingFieldsCount = missingLabels.length;
  const isFormValid = missingFieldsCount === 0;

  const revealMissingFields = () => {
    setShowValidationErrors(true);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const handlePostJob = async () => {
    if (!isFormValid) {
      revealMissingFields();
      return;
    }
    Keyboard.dismiss();
    setIsSubmitting(true);
    const payload = {
      title: title.trim(),
      category,
      jobType,
      location: resolvedLocationText,
      overview: composedOverview,
      scopeOfWork: composedScope,
      overviewSelections: {
        goals: overviewGoals,
        urgency: overviewUrgency,
        timeSlots: overviewTimeSlots,
        serviceMode,
        country: jobCountry,
        state: jobState,
        area: jobArea,
        customArea,
        propertyType,
        accessNotes,
        note: overviewNote,
      },
      scopeSelections: {
        tasks: selectedTasks,
        quantity: scopeQuantity,
        material: scopeMaterial,
        extras: scopeExtras,
        note: scopeNote,
      },
      candidatePrefs,
      budgetPrefs,
      attachments,
    };
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session) {
        await supabase.from('job_posts').insert({
          buyer_id: session.user.id,
          title: payload.title,
          category_name: payload.category,
          job_type: payload.jobType,
          overview: payload.overview,
          scope_of_work: payload.scopeOfWork,
          budget_type: budgetPrefs.type,
          budget_amount:
            budgetPrefs.type === 'Fixed price'
              ? parseFloat(budgetPrefs.fixed) || 0
              : parseFloat(budgetPrefs.hourlyFrom) || 0,
          status: 'open',
        });
      }
      onComplete(payload);
    } catch {
      onComplete(payload);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChooseFiles = async () => {
    if (tempAttachments.length >= 20) {
      showNotice('Limit Reached', 'You can attach up to 20 files per job post.');
      return;
    }
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: '*/*', multiple: true });
      if (!result.canceled && result.assets) {
        const newFileNames = result.assets.map((asset) => asset.name);
        setTempAttachments((prev) => [...prev, ...newFileNames].slice(0, 20));
      }
    } catch {
      showNotice('Upload Error', 'Failed to open the file selector. Please try again.');
    }
  };

  const changeMonthClick = (offset: number) => {
    setCalDate(new Date(calDate.getFullYear(), calDate.getMonth() + offset, 1));
  };

  // Theme tokens aligned with Buyer Orders / All Jobs
  const pageBg = isDark ? colors.bg : '#FFFFFF';
  const cardBg = isDark ? colors.surface : '#FFFFFF';
  const subtleBg = isDark ? colors.surfaceMuted : '#F7F7F8';
  const inputBg = isDark ? colors.surfaceElevated || colors.surface : '#FFFFFF';
  const hairline = isDark ? colors.border : '#EFEFEF';
  const borderStrong = isDark ? colors.borderStrong : '#D4D4D8';
  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#5E5E5E';
  const mutedText = colors.textMuted || '#95979D';
  const errorColor = isDark ? '#FB7185' : '#E11D48';
  const successColor = isDark ? '#4ADE80' : '#15803D';

  const sheetContainerStyle = isDesktopModal
    ? [styles.desktopModalCard, { backgroundColor: cardBg, borderColor: hairline }]
    : [styles.bottomSheetCard, { backgroundColor: cardBg }];

  const overviewHasError = showValidationErrors && isOverviewMissing;
  const scopeHasError = showValidationErrors && isScopeMissing;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: pageBg }]}>
      <KeyboardAvoidingView style={styles.flex1} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Top Bar */}
        <View style={[styles.topBar, { backgroundColor: pageBg, borderBottomColor: hairline }]}>
          <View style={styles.topBarInner}>
            <TouchableOpacity onPress={onCancel} style={[styles.backBtn, webPointer]} activeOpacity={0.7}>
              <Text style={[styles.backBtnTxt, { color: primaryText }]}>← Cancel</Text>
            </TouchableOpacity>

            <View style={[styles.stepPill, { backgroundColor: subtleBg, borderColor: hairline }]}>
              <Text style={[styles.stepPillTxt, { color: secondaryText }]}>Step 1 of 2 · Job brief</Text>
            </View>

            <View style={styles.topBarSpacer} />
          </View>
        </View>

        <ScrollView
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scrollContent, isWide && styles.scrollContentWide]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.editorContainer}>
            {/* Page Heading */}
            <View style={styles.pageHeaderBlock}>
              <Text style={[styles.pageTitle, isWide && styles.pageTitleWide, { color: primaryText }]}>
                {initialData ? 'Edit Job Post' : 'Post a Job'}
              </Text>
              <Text style={[styles.pageSubtitle, { color: secondaryText }]}>
                Pick your requirements from the dropdowns below — fast, clear, and no long typing needed.
              </Text>
            </View>

            {/* Validation Summary Banner */}
            {showValidationErrors && !isFormValid && (
              <View
                style={[
                  styles.errorBanner,
                  {
                    backgroundColor: isDark ? 'rgba(225, 29, 72, 0.12)' : '#FFF1F2',
                    borderColor: isDark ? 'rgba(251, 113, 133, 0.35)' : '#FECDD3',
                  },
                ]}
              >
                <Text style={[styles.errorBannerTitle, { color: errorColor }]}>
                  Please complete {missingFieldsCount} required {missingFieldsCount === 1 ? 'field' : 'fields'}
                </Text>
                <Text style={[styles.errorBannerSub, { color: secondaryText }]}>
                  Missing: {missingLabels.join(' · ')}
                </Text>
              </View>
            )}

            {/* Category & Work Type */}
            <View style={[styles.selectorsRow, isWide && styles.selectorsRowWide]}>
              <View style={styles.selectorCol}>
                <DropdownField
                  label="Service category"
                  required={true}
                  valueText={category}
                  placeholder="Choose a category"
                  hasError={showValidationErrors && isCategoryMissing}
                  onPress={() =>
                    openPicker('Select Service Category', categories, category, handleSelectCategory)
                  }
                  isDark={isDark}
                  colors={colors}
                />
              </View>

              <View style={[styles.selectorCol, isWide && { maxWidth: 240 }]}>
                <DropdownField
                  label="Work type"
                  valueText={`${jobType} task`}
                  placeholder="Select work type"
                  onPress={() => {
                    setTempJobType(jobType);
                    setJobTypeModalVisible(true);
                  }}
                  isDark={isDark}
                  colors={colors}
                />
              </View>
            </View>

            {/* Job Title + 1-Tap Suggestions */}
            <View style={styles.fieldBlock}>
              <View style={styles.fieldLabelRow}>
                <Text style={[styles.fieldLabel, { color: primaryText }]}>
                  Job title <Text style={{ color: errorColor }}>*</Text>
                </Text>
                <Text style={[styles.charCount, { color: mutedText }]}>{title.length}/80</Text>
              </View>
              <TextInput
                style={[
                  styles.titleInput,
                  {
                    backgroundColor:
                      showValidationErrors && isTitleMissing
                        ? isDark
                          ? 'rgba(225, 29, 72, 0.08)'
                          : '#FFF5F6'
                        : inputBg,
                    borderColor: showValidationErrors && isTitleMissing ? errorColor : borderStrong,
                    color: primaryText,
                  },
                ]}
                placeholder="Type a short title, or tap a suggestion below"
                placeholderTextColor={mutedText}
                value={title}
                onChangeText={setTitle}
                maxLength={80}
              />
              {!title.trim() && titleSuggestions.length > 0 && (
                <View style={styles.suggestRow}>
                  <Text style={[styles.suggestLabel, { color: mutedText }]}>Quick fill:</Text>
                  {titleSuggestions.map((sug) => (
                    <TouchableOpacity
                      key={sug}
                      activeOpacity={0.75}
                      onPress={() => setTitle(sug.slice(0, 80))}
                      style={[
                        styles.suggestPill,
                        { backgroundColor: subtleBg, borderColor: hairline },
                        webPointer,
                      ]}
                    >
                      <Text style={[styles.suggestPillTxt, { color: primaryText }]} numberOfLines={1}>
                        + {sug}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            {/* ==================== OVERVIEW (DROPDOWNS) ==================== */}
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: overviewHasError
                    ? isDark
                      ? 'rgba(225, 29, 72, 0.06)'
                      : '#FFF8F8'
                    : cardBg,
                  borderColor: overviewHasError ? errorColor : isDark ? colors.border : '#E5E7EB',
                  borderWidth: overviewHasError ? 1.5 : 1,
                },
                !isDark && !overviewHasError && styles.softCardShadow,
              ]}
            >
              <View style={styles.sectionCardHeader}>
                <View style={styles.sectionTitleRow}>
                  <Text style={[styles.sectionTitle, { color: primaryText }]}>Overview</Text>
                  <View
                    style={[
                      styles.reqPill,
                      {
                        backgroundColor: overviewHasError
                          ? isDark
                            ? 'rgba(225, 29, 72, 0.2)'
                            : '#FFE4E6'
                          : isDark
                          ? 'rgba(253, 203, 2, 0.14)'
                          : '#FEF9C3',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.reqPillTxt,
                        {
                          color: overviewHasError
                            ? errorColor
                            : isDark
                            ? '#FDCB02'
                            : '#854D0E',
                        },
                      ]}
                    >
                      Required
                    </Text>
                  </View>
                </View>
                <Text style={[styles.countHint, { color: secondaryText }]}>Choose from dropdowns</Text>
              </View>

              <View style={[styles.sectionCardBody, { borderTopColor: hairline, gap: 16 }]}>
                {/* Row 1: Goal & Urgency */}
                <View style={[styles.gridRow, isWide && styles.gridRowWide]}>
                  <View style={styles.gridCol}>
                    <DropdownField
                      label="What do you need help with?"
                      hint="Multi-select"
                      valueText={overviewGoals.join(', ')}
                      placeholder="Choose one or more goals"
                      countBadge={overviewGoals.length}
                      selectedTags={overviewGoals}
                      onRemoveTag={(tag) => setOverviewGoals((prev) => prev.filter((x) => x !== tag))}
                      hasError={overviewHasError && overviewGoals.length === 0}
                      onPress={() =>
                        openMultiPicker('What do you need help with?', OVERVIEW_GOALS, overviewGoals, setOverviewGoals)
                      }
                      isDark={isDark}
                      colors={colors}
                    />
                  </View>

                  <View style={styles.gridCol}>
                    <DropdownField
                      label="How soon do you need it?"
                      hint="Single-select"
                      valueText={overviewUrgency}
                      placeholder="Select urgency"
                      hasError={overviewHasError && !overviewUrgency}
                      onPress={() =>
                        openPicker(
                          'How soon do you need it?',
                          OVERVIEW_URGENCY,
                          overviewUrgency,
                          (val) => {
                            setOverviewUrgency(val);
                            closePicker();
                          },
                          true
                        )
                      }
                      isDark={isDark}
                      colors={colors}
                    />
                  </View>
                </View>

                {/* Row 2: Preferred Time & Service Mode */}
                <View style={[styles.gridRow, isWide && styles.gridRowWide]}>
                  <View style={styles.gridCol}>
                    <DropdownField
                      label="Preferred time slot"
                      hint="Multi-select"
                      valueText={overviewTimeSlots.join(', ')}
                      placeholder="Choose preferred times"
                      countBadge={overviewTimeSlots.length}
                      selectedTags={overviewTimeSlots}
                      onRemoveTag={(tag) => setOverviewTimeSlots((prev) => prev.filter((x) => x !== tag))}
                      onPress={() =>
                        openMultiPicker('Preferred time slot', OVERVIEW_TIME_SLOTS, overviewTimeSlots, setOverviewTimeSlots)
                      }
                      isDark={isDark}
                      colors={colors}
                    />
                  </View>

                  <View style={styles.gridCol}>
                    <DropdownField
                      label="Service mode"
                      hint="Single-select"
                      valueText={serviceMode}
                      placeholder="Choose service mode"
                      onPress={() =>
                        openPicker('Select Service Mode', SERVICE_MODES, serviceMode, (val) => {
                          setServiceMode(val);
                          closePicker();
                        })
                      }
                      isDark={isDark}
                      colors={colors}
                    />
                  </View>
                </View>

                {/* Row 3 & 4: Location (on-site / non-remote only) */}
                {!isRemoteMode && (
                  <>
                    <View style={[styles.gridRow, isWide && styles.gridRowWide]}>
                      <View style={styles.gridCol}>
                        <DropdownField
                          label="Country"
                          valueText={jobCountry}
                          placeholder="Select country"
                          onPress={() =>
                            openPicker('Select Country', ['Malaysia', 'Singapore'], jobCountry, (val) => {
                              const nextC = val as 'Malaysia' | 'Singapore';
                              setJobCountry(nextC);
                              const nextStates = Object.keys(REGION_AREAS[nextC]);
                              setJobState(nextStates[0]);
                              setJobArea('');
                              setCustomArea('');
                              closePicker();
                            })
                          }
                          isDark={isDark}
                          colors={colors}
                        />
                      </View>

                      <View style={styles.gridCol}>
                        <DropdownField
                          label={jobCountry === 'Malaysia' ? 'State' : 'Region'}
                          valueText={jobState}
                          placeholder={jobCountry === 'Malaysia' ? 'Select state' : 'Select region'}
                          onPress={() =>
                            openPicker(
                              jobCountry === 'Malaysia' ? 'Select State' : 'Select Region',
                              availableStates,
                              jobState,
                              (val) => {
                                setJobState(val);
                                setJobArea('');
                                closePicker();
                              }
                            )
                          }
                          isDark={isDark}
                          colors={colors}
                        />
                      </View>
                    </View>

                    <View style={[styles.gridRow, isWide && styles.gridRowWide]}>
                      <View style={styles.gridCol}>
                        <DropdownField
                          label={`Area in ${jobState}`}
                          hint="Optional"
                          valueText={jobArea}
                          placeholder="Choose area"
                          onPress={() =>
                            openPicker(
                              `Select Area in ${jobState}`,
                              availableAreas,
                              jobArea,
                              (val) => {
                                setJobArea(val);
                                if (val) setCustomArea('');
                                closePicker();
                              },
                              true
                            )
                          }
                          isDark={isDark}
                          colors={colors}
                        />
                      </View>

                      <View style={styles.gridCol}>
                        <View style={styles.subGroupHeader}>
                          <Text style={[styles.subGroupLabel, { color: primaryText }]}>
                            Other town / taman
                          </Text>
                          <Text style={[styles.subGroupMeta, { color: mutedText }]}>Optional</Text>
                        </View>
                        <TextInput
                          style={[
                            styles.inlineTextInput,
                            { backgroundColor: inputBg, borderColor: borderStrong, color: primaryText },
                          ]}
                          placeholder="Type if not listed"
                          placeholderTextColor={mutedText}
                          value={customArea}
                          onChangeText={(txt) => {
                            setCustomArea(txt);
                            if (txt.trim()) setJobArea('');
                          }}
                        />
                      </View>
                    </View>

                    {/* Row 5: Property Type & Access Notes */}
                    <View style={[styles.gridRow, isWide && styles.gridRowWide]}>
                      <View style={styles.gridCol}>
                        <DropdownField
                          label="Property / venue type"
                          hint="Optional"
                          valueText={propertyType}
                          placeholder="Choose property type"
                          onPress={() =>
                            openPicker(
                              'Property / venue type',
                              PROPERTY_TYPES,
                              propertyType,
                              (val) => {
                                setPropertyType(val);
                                closePicker();
                              },
                              true
                            )
                          }
                          isDark={isDark}
                          colors={colors}
                        />
                      </View>

                      <View style={styles.gridCol}>
                        <DropdownField
                          label="Access & parking notes"
                          hint="Optional · multi"
                          valueText={accessNotes.join(', ')}
                          placeholder="Choose access details"
                          countBadge={accessNotes.length}
                          selectedTags={accessNotes}
                          onRemoveTag={(tag) => setAccessNotes((prev) => prev.filter((x) => x !== tag))}
                          onPress={() =>
                            openMultiPicker('Access & parking notes', ACCESS_NOTES, accessNotes, setAccessNotes)
                          }
                          isDark={isDark}
                          colors={colors}
                        />
                      </View>
                    </View>
                  </>
                )}

                {/* Collapsible Optional Extra Note */}
                <View>
                  {!showOverviewNote ? (
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() => setShowOverviewNote(true)}
                      style={[styles.addNoteLink, webPointer]}
                    >
                      <Text style={[styles.addNoteLinkTxt, { color: secondaryText }]}>
                        + Add extra note (optional)
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <View>
                      <View style={styles.subGroupHeader}>
                        <Text style={[styles.subGroupLabel, { color: primaryText }]}>
                          Extra note (optional)
                        </Text>
                        <TouchableOpacity
                          onPress={() => {
                            setOverviewNote('');
                            setShowOverviewNote(false);
                          }}
                          style={webPointer}
                        >
                          <Text style={[styles.subGroupMeta, { color: secondaryText, textDecorationLine: 'underline' }]}>
                            Hide
                          </Text>
                        </TouchableOpacity>
                      </View>
                      <TextInput
                        style={[
                          styles.multilineInput,
                          { backgroundColor: inputBg, borderColor: borderStrong, color: primaryText },
                        ]}
                        placeholder="Anything else providers should know..."
                        placeholderTextColor={mutedText}
                        multiline
                        textAlignVertical="top"
                        value={overviewNote}
                        onChangeText={setOverviewNote}
                      />
                    </View>
                  )}
                </View>

                {/* Auto-generated Preview */}
                {!isOverviewMissing && (
                  <View style={[styles.previewBox, { backgroundColor: subtleBg, borderColor: hairline }]}>
                    <Text style={[styles.previewLabel, { color: mutedText }]}>
                      Auto-summary shown to providers
                    </Text>
                    <Text style={[styles.previewTxt, { color: primaryText }]}>{composedOverview}</Text>
                  </View>
                )}
              </View>
            </View>

            {/* ==================== SCOPE OF WORK (DROPDOWNS) ==================== */}
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: scopeHasError
                    ? isDark
                      ? 'rgba(225, 29, 72, 0.06)'
                      : '#FFF8F8'
                    : cardBg,
                  borderColor: scopeHasError ? errorColor : isDark ? colors.border : '#E5E7EB',
                  borderWidth: scopeHasError ? 1.5 : 1,
                },
                !isDark && !scopeHasError && styles.softCardShadow,
              ]}
            >
              <View style={styles.sectionCardHeader}>
                <View style={styles.sectionTitleRow}>
                  <Text style={[styles.sectionTitle, { color: primaryText }]}>Scope of work</Text>
                  <View
                    style={[
                      styles.reqPill,
                      {
                        backgroundColor: scopeHasError
                          ? isDark
                            ? 'rgba(225, 29, 72, 0.2)'
                            : '#FFE4E6'
                          : isDark
                          ? 'rgba(253, 203, 2, 0.14)'
                          : '#FEF9C3',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.reqPillTxt,
                        {
                          color: scopeHasError
                            ? errorColor
                            : isDark
                            ? '#FDCB02'
                            : '#854D0E',
                        },
                      ]}
                    >
                      Required
                    </Text>
                  </View>
                </View>
                <Text style={[styles.countHint, { color: secondaryText }]}>
                  {selectedTasks.length > 0 ? `${selectedTasks.length} selected` : 'Choose from dropdowns'}
                </Text>
              </View>

              <View style={[styles.sectionCardBody, { borderTopColor: hairline, gap: 16 }]}>
                {/* Row 1: Category-Matched Specific Tasks (Full Width) */}
                <DropdownField
                  label="Specific tasks needed"
                  hint={category ? 'Multi-select' : 'Select category first'}
                  required={true}
                  valueText={selectedTasks.join(', ')}
                  placeholder={
                    category
                      ? `Choose tasks under ${category}`
                      : 'Select a service category above first'
                  }
                  countBadge={selectedTasks.length}
                  selectedTags={selectedTasks}
                  onRemoveTag={(tag) => setSelectedTasks((prev) => prev.filter((x) => x !== tag))}
                  hasError={scopeHasError}
                  onPress={() => {
                    if (!category) {
                      openPicker('Select Service Category First', categories, category, handleSelectCategory);
                      return;
                    }
                    openMultiPicker(`Tasks · ${category}`, categoryTasks, selectedTasks, setSelectedTasks);
                  }}
                  isDark={isDark}
                  colors={colors}
                />

                {/* Row 2: Job Size / Quantity & Tools & Materials */}
                <View style={[styles.gridRow, isWide && styles.gridRowWide]}>
                  <View style={styles.gridCol}>
                    <DropdownField
                      label="Job size / quantity"
                      hint="Optional"
                      valueText={scopeQuantity}
                      placeholder="Choose size or quantity"
                      onPress={() =>
                        openPicker(
                          'Job size / quantity',
                          SCOPE_QUANTITIES,
                          scopeQuantity,
                          (val) => {
                            setScopeQuantity(val);
                            closePicker();
                          },
                          true
                        )
                      }
                      isDark={isDark}
                      colors={colors}
                    />
                  </View>

                  <View style={styles.gridCol}>
                    <DropdownField
                      label="Tools & materials"
                      hint="Single-select"
                      valueText={scopeMaterial}
                      placeholder="Who provides tools & materials?"
                      onPress={() =>
                        openPicker('Tools & materials', SCOPE_MATERIALS, scopeMaterial, (val) => {
                          setScopeMaterial(val);
                          closePicker();
                        })
                      }
                      isDark={isDark}
                      colors={colors}
                    />
                  </View>
                </View>

                {/* Row 3: Additional Requirements (Full Width) */}
                <DropdownField
                  label="Additional requirements"
                  hint="Optional · multi-select"
                  valueText={scopeExtras.join(', ')}
                  placeholder="e.g. Site visit first, warranty, official receipt..."
                  countBadge={scopeExtras.length}
                  selectedTags={scopeExtras}
                  onRemoveTag={(tag) => setScopeExtras((prev) => prev.filter((x) => x !== tag))}
                  onPress={() =>
                    openMultiPicker('Additional requirements', SCOPE_EXTRAS, scopeExtras, setScopeExtras)
                  }
                  isDark={isDark}
                  colors={colors}
                />

                {/* Collapsible Optional Scope Note */}
                <View>
                  {!showScopeNote ? (
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() => setShowScopeNote(true)}
                      style={[styles.addNoteLink, webPointer]}
                    >
                      <Text style={[styles.addNoteLinkTxt, { color: secondaryText }]}>
                        + Add custom task or details (optional)
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <View>
                      <View style={styles.subGroupHeader}>
                        <Text style={[styles.subGroupLabel, { color: primaryText }]}>
                          Custom task or details (optional)
                        </Text>
                        <TouchableOpacity
                          onPress={() => {
                            setScopeNote('');
                            setShowScopeNote(false);
                          }}
                          style={webPointer}
                        >
                          <Text style={[styles.subGroupMeta, { color: secondaryText, textDecorationLine: 'underline' }]}>
                            Hide
                          </Text>
                        </TouchableOpacity>
                      </View>
                      <TextInput
                        style={[
                          styles.multilineInput,
                          { backgroundColor: inputBg, borderColor: borderStrong, color: primaryText },
                        ]}
                        placeholder="Any other specific task, brand, model, or dimensions..."
                        placeholderTextColor={mutedText}
                        multiline
                        textAlignVertical="top"
                        value={scopeNote}
                        onChangeText={setScopeNote}
                      />
                    </View>
                  )}
                </View>

                {/* Auto-generated Preview */}
                {!isScopeMissing && (
                  <View style={[styles.previewBox, { backgroundColor: subtleBg, borderColor: hairline }]}>
                    <Text style={[styles.previewLabel, { color: mutedText }]}>
                      Auto-summary shown to providers
                    </Text>
                    <Text style={[styles.previewTxt, { color: primaryText }]}>{composedScope}</Text>
                  </View>
                )}
              </View>
            </View>

            {/* Required: Budget and timeline */}
            <SummarySectionCard
              title="Budget & timeline"
              required={true}
              hasError={showValidationErrors && isBudgetCardMissing}
              actionLabel={isBudgetSet ? 'Edit' : 'Set budget'}
              colors={colors}
              isDark={isDark}
              onPress={() => {
                setTempBudgetType(budgetPrefs.type);
                setTempFixed(budgetPrefs.fixed);
                setTempHourlyFrom(budgetPrefs.hourlyFrom);
                setTempHourlyTo(budgetPrefs.hourlyTo);
                setTempTimeline(budgetPrefs.timeline);
                setTempDate(budgetPrefs.date);
                setTempGeneralCount(budgetPrefs.generalCount);
                setTempGeneralUnit(budgetPrefs.generalUnit);
                setTempCollab(budgetPrefs.collab);
                setShowDatePicker(false);
                setBudgetModalVisible(true);
              }}
            >
              <View style={styles.specGrid}>
                <View style={styles.specItem}>
                  <Text style={[styles.specLabel, { color: secondaryText }]}>Budget model</Text>
                  <Text style={[styles.specValue, { color: primaryText }]}>{budgetPrefs.type}</Text>
                </View>

                <View style={styles.specItem}>
                  <Text style={[styles.specLabel, { color: secondaryText }]}>Estimated rate</Text>
                  {isBudgetSet ? (
                    <Text style={[styles.specValue, { color: successColor, fontVariant: ['tabular-nums'] }]}>
                      {formatBudgetDisplay(budgetPrefs)}
                    </Text>
                  ) : (
                    <Text style={[styles.specValue, { color: showValidationErrors ? errorColor : mutedText }]}>
                      Not set yet
                    </Text>
                  )}
                </View>

                <View style={styles.specItem}>
                  <Text style={[styles.specLabel, { color: secondaryText }]}>Schedule</Text>
                  {isDateMissing ? (
                    <Text style={[styles.specValue, { color: showValidationErrors ? errorColor : mutedText }]}>
                      Date required
                    </Text>
                  ) : (
                    <Text style={[styles.specValue, { color: primaryText }]}>
                      {formatTimelineDisplay(budgetPrefs)}
                    </Text>
                  )}
                </View>

                <View style={styles.specItem}>
                  <Text style={[styles.specLabel, { color: secondaryText }]}>Repeat work</Text>
                  <Text style={[styles.specValue, { color: primaryText }]}>
                    {budgetPrefs.collab ? 'Potential ongoing work' : 'One-off service'}
                  </Text>
                </View>
              </View>
            </SummarySectionCard>

            {/* Optional: Ideal provider */}
            <SummarySectionCard
              title="Ideal provider"
              required={false}
              hasError={false}
              actionLabel="Edit"
              colors={colors}
              isDark={isDark}
              onPress={() => {
                setTempSkills(candidatePrefs.skills);
                setTempLang(candidatePrefs.lang);
                setTempProficiency(candidatePrefs.proficiency);
                setTempLocType(candidatePrefs.locType as any);
                setTempLocation(candidatePrefs.location);
                setTempBaseTz(candidatePrefs.baseTz);
                setTempTzVariance(candidatePrefs.tzVariance);
                setTempLevel(candidatePrefs.level);
                setTempVetted(candidatePrefs.vetted);
                setTempAgencies(candidatePrefs.agencies);
                setCandidateModalVisible(true);
              }}
            >
              <View style={styles.specGrid}>
                <View style={styles.specItem}>
                  <Text style={[styles.specLabel, { color: secondaryText }]}>Skills &amp; experience</Text>
                  <Text
                    style={[styles.specValue, { color: candidatePrefs.skills.trim() ? primaryText : mutedText }]}
                    numberOfLines={2}
                  >
                    {candidatePrefs.skills.trim() || 'Any skilled provider'}
                  </Text>
                </View>

                <View style={styles.specItem}>
                  <Text style={[styles.specLabel, { color: secondaryText }]}>Language</Text>
                  <Text style={[styles.specValue, { color: primaryText }]}>
                    {candidatePrefs.lang} ({candidatePrefs.proficiency})
                  </Text>
                </View>

                <View style={styles.specItem}>
                  <Text style={[styles.specLabel, { color: secondaryText }]}>Location</Text>
                  <Text style={[styles.specValue, { color: primaryText }]} numberOfLines={1}>
                    {candidatePrefs.locType === 'Location'
                      ? candidatePrefs.location
                      : `${candidatePrefs.baseTz} (${candidatePrefs.tzVariance})`}
                  </Text>
                </View>

                <View style={styles.specItem}>
                  <Text style={[styles.specLabel, { color: secondaryText }]}>Provider level</Text>
                  <Text style={[styles.specValue, { color: primaryText }]}>
                    {candidatePrefs.level}
                    {candidatePrefs.vetted ? ' · Vetted Pro prioritized' : ''}
                  </Text>
                </View>
              </View>
            </SummarySectionCard>

            {/* Optional: Attachments */}
            <SummarySectionCard
              title="Attachments"
              required={false}
              hasError={false}
              actionLabel={attachments.length > 0 ? `Manage (${attachments.length})` : 'Add files'}
              colors={colors}
              isDark={isDark}
              onPress={() => {
                setTempAttachments(attachments);
                setAttachmentModalVisible(true);
              }}
            >
              {attachments.length > 0 ? (
                <View style={styles.attachedChipsWrap}>
                  {attachments.map((file, idx) => (
                    <View
                      key={`${file}_${idx}`}
                      style={[styles.attachedChip, { backgroundColor: subtleBg, borderColor: hairline }]}
                    >
                      <Text style={{ fontSize: 12 }}>📎</Text>
                      <Text style={[styles.attachedChipTxt, { color: primaryText }]} numberOfLines={1}>
                        {file}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={[styles.emptyInlineTxt, { color: mutedText }]}>
                  No site photos, floor plans, or reference files attached yet.
                </Text>
              )}
            </SummarySectionCard>
          </View>
        </ScrollView>

        {/* Sticky Bottom Footer */}
        <View style={[styles.footer, { backgroundColor: pageBg, borderTopColor: hairline }]}>
          <View style={styles.footerInner}>
            <View style={{ flex: 1, minWidth: 0, paddingRight: 12 }}>
              {!isFormValid ? (
                <TouchableOpacity onPress={revealMissingFields} activeOpacity={0.7} style={webPointer}>
                  <Text style={[styles.missingTxt, { color: errorColor }]}>
                    {missingFieldsCount} missing {missingFieldsCount === 1 ? 'field' : 'fields'}
                  </Text>
                </TouchableOpacity>
              ) : (
                <Text style={[styles.readyTxt, { color: secondaryText }]} numberOfLines={1}>
                  Ready · Next, invite matching providers
                </Text>
              )}
            </View>

            <TouchableOpacity
              style={[
                styles.postBtn,
                !isFormValid && { backgroundColor: isDark ? colors.surfaceMuted : '#E4E4E7' },
                webPointer,
              ]}
              disabled={isSubmitting}
              onPress={handlePostJob}
              activeOpacity={0.85}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#18181B" />
              ) : (
                <Text style={[styles.postBtnTxt, !isFormValid && { color: secondaryText }]}>
                  {isWide ? 'Next: Invite Providers →' : 'Invite Providers →'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* --- Modal 1: Job Type --- */}
        <Modal
          visible={isJobTypeModalVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setJobTypeModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: hairline }]}>
              <Text style={[styles.modalMainTitle, { color: primaryText }]}>
                What best describes your needs?
              </Text>
              <View style={styles.modalOptionsRow}>
                {(
                  [
                    { key: 'One-time', icon: '📅', title: 'One-time', sub: 'Single job or appointment' },
                    { key: 'Ongoing', icon: '🔄', title: 'Ongoing', sub: 'Regular or recurring service' },
                  ] as const
                ).map((opt) => {
                  const selected = tempJobType === opt.key;
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      style={[
                        styles.typeOptionCard,
                        {
                          backgroundColor: selected
                            ? isDark
                              ? 'rgba(253, 203, 2, 0.10)'
                              : '#FFFDF2'
                            : subtleBg,
                          borderColor: selected ? '#FDCB02' : hairline,
                          borderWidth: selected ? 1.5 : 1,
                        },
                        webPointer,
                      ]}
                      activeOpacity={0.75}
                      onPress={() => setTempJobType(opt.key)}
                    >
                      <Text style={styles.typeIcon}>{opt.icon}</Text>
                      <Text style={[styles.typeTitle, { color: primaryText }]}>{opt.title}</Text>
                      <Text style={[styles.typeSub, { color: secondaryText }]}>{opt.sub}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <View style={styles.modalFooterActions}>
                <TouchableOpacity
                  style={[styles.modalCancelBtn, webPointer]}
                  onPress={() => setJobTypeModalVisible(false)}
                >
                  <Text style={[styles.modalCancelBtnTxt, { color: secondaryText }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalSaveBtn, webPointer]}
                  onPress={() => {
                    setJobType(tempJobType);
                    setJobTypeModalVisible(false);
                  }}
                >
                  <Text style={styles.modalSaveBtnTxt}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* --- Modal 2: Ideal Provider Preferences --- */}
        <Modal
          visible={isCandidateModalVisible}
          transparent
          animationType={isDesktopModal ? 'fade' : 'slide'}
          onRequestClose={() => setCandidateModalVisible(false)}
        >
          <View style={[styles.modalOverlay, !isDesktopModal && styles.modalOverlayBottom]}>
            <View style={sheetContainerStyle}>
              <View style={[styles.sheetHeader, { borderBottomColor: hairline }]}>
                <Text style={[styles.sheetTitle, { color: primaryText }]}>Ideal provider preferences</Text>
                <TouchableOpacity
                  onPress={() => setCandidateModalVisible(false)}
                  style={[styles.modalCloseBtn, webPointer]}
                >
                  <Text style={[styles.modalCloseTxt, { color: secondaryText }]}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.sheetScrollBody}
                keyboardShouldPersistTaps="handled"
              >
                <View style={styles.sheetSection}>
                  <Text style={[styles.sheetSectionTitle, { color: primaryText }]}>
                    Skills, license &amp; experience
                  </Text>
                  <TextInput
                    style={[
                      styles.sheetMultilineInput,
                      { backgroundColor: inputBg, borderColor: borderStrong, color: primaryText },
                    ]}
                    placeholder="e.g. Experienced aircond technician with own tools and ladder..."
                    placeholderTextColor={mutedText}
                    multiline
                    textAlignVertical="top"
                    value={tempSkills}
                    onChangeText={setTempSkills}
                  />
                </View>

                <View style={styles.sheetSection}>
                  <Text style={[styles.sheetSectionTitle, { color: primaryText }]}>Provider speaks</Text>
                  <View style={styles.langRow}>
                    <TouchableOpacity
                      style={[
                        styles.dropdownBtn,
                        { flex: 1, backgroundColor: inputBg, borderColor: borderStrong },
                        webPointer,
                      ]}
                      onPress={() =>
                        openPicker('Select Language', STANDARD_LANGUAGES, tempLang, (val) => {
                          setTempLang(val);
                          closePicker();
                        })
                      }
                    >
                      <Text style={[styles.dropdownTxt, { color: primaryText }]}>{tempLang}</Text>
                      <Text style={[styles.dropdownArrow, { color: secondaryText }]}>⌄</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.dropdownBtn,
                        { flex: 1, backgroundColor: inputBg, borderColor: borderStrong },
                        webPointer,
                      ]}
                      onPress={() =>
                        openPicker('Select Proficiency', PROFICIENCIES, tempProficiency, (val) => {
                          setTempProficiency(val);
                          closePicker();
                        })
                      }
                    >
                      <Text style={[styles.dropdownTxt, { color: primaryText }]} numberOfLines={1}>
                        {tempProficiency}
                      </Text>
                      <Text style={[styles.dropdownArrow, { color: secondaryText }]}>⌄</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.sheetSection}>
                  <Text style={[styles.sheetSectionTitle, { color: primaryText }]}>
                    Location or time zone
                  </Text>
                  <View style={[styles.segmentControl, { backgroundColor: subtleBg }]}>
                    {(['Location', 'Time zone'] as const).map((seg) => {
                      const active = tempLocType === seg;
                      return (
                        <TouchableOpacity
                          key={seg}
                          style={[
                            styles.segmentBtn,
                            active && { backgroundColor: isDark ? '#27272E' : '#FFFFFF' },
                            active && !isDark && styles.softCardShadow,
                            webPointer,
                          ]}
                          onPress={() => setTempLocType(seg)}
                        >
                          <Text
                            style={[
                              styles.segmentBtnTxt,
                              { color: active ? primaryText : secondaryText },
                              active && { fontWeight: '600' },
                            ]}
                          >
                            {seg}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {tempLocType === 'Location' ? (
                    <TouchableOpacity
                      style={[
                        styles.dropdownBtn,
                        { backgroundColor: inputBg, borderColor: borderStrong },
                        webPointer,
                      ]}
                      onPress={() =>
                        openPicker('Select Location', LOCATIONS, tempLocation, (val) => {
                          setTempLocation(val);
                          closePicker();
                        })
                      }
                    >
                      <Text style={[styles.dropdownTxt, { color: primaryText }]}>{tempLocation}</Text>
                      <Text style={[styles.dropdownArrow, { color: secondaryText }]}>⌄</Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.langRow}>
                      <TouchableOpacity
                        style={[
                          styles.dropdownBtn,
                          { flex: 3, backgroundColor: inputBg, borderColor: borderStrong },
                          webPointer,
                        ]}
                        onPress={() =>
                          openPicker('Select Time Zone', TIMEZONES, tempBaseTz, (val) => {
                            setTempBaseTz(val);
                            closePicker();
                          })
                        }
                      >
                        <Text style={[styles.dropdownTxt, { color: primaryText }]} numberOfLines={1}>
                          {tempBaseTz}
                        </Text>
                        <Text style={[styles.dropdownArrow, { color: secondaryText }]}>⌄</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.dropdownBtn,
                          { flex: 2, backgroundColor: inputBg, borderColor: borderStrong },
                          webPointer,
                        ]}
                        onPress={() =>
                          openPicker('Select Variance', VARIANCES, tempTzVariance, (val) => {
                            setTempTzVariance(val);
                            closePicker();
                          })
                        }
                      >
                        <Text style={[styles.dropdownTxt, { color: primaryText }]} numberOfLines={1}>
                          {tempTzVariance}
                        </Text>
                        <Text style={[styles.dropdownArrow, { color: secondaryText }]}>⌄</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>

                <View style={styles.sheetSection}>
                  <Text style={[styles.sheetSectionTitle, { color: primaryText }]}>5minute level</Text>
                  {['Any level', 'At least Level 1', 'At least Level 2', 'Top Rated'].map((lvl) => (
                    <RadioRow
                      key={lvl}
                      label={lvl}
                      selected={tempLevel === lvl}
                      onPress={() => setTempLevel(lvl)}
                      primaryText={primaryText}
                      borderColor={borderStrong}
                      isDark={isDark}
                    />
                  ))}
                </View>

                <View style={styles.sheetSection}>
                  <Text style={[styles.sheetSectionTitle, { color: primaryText }]}>Vetted Pro</Text>
                  <CheckboxRow
                    label="Prioritize Vetted Pro providers"
                    selected={tempVetted}
                    onPress={() => setTempVetted(!tempVetted)}
                    primaryText={primaryText}
                    borderColor={borderStrong}
                  />
                </View>
              </ScrollView>

              <View style={[styles.sheetFooter, { borderTopColor: hairline, backgroundColor: cardBg }]}>
                <TouchableOpacity
                  style={[styles.modalCancelBtn, webPointer]}
                  onPress={() => setCandidateModalVisible(false)}
                >
                  <Text style={[styles.modalCancelBtnTxt, { color: secondaryText }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalSaveBtn, webPointer]}
                  onPress={() => {
                    setCandidatePrefs({
                      skills: tempSkills,
                      lang: tempLang,
                      proficiency: tempProficiency,
                      locType: tempLocType,
                      location: tempLocation,
                      baseTz: tempBaseTz,
                      tzVariance: tempTzVariance,
                      level: tempLevel,
                      vetted: tempVetted,
                      agencies: tempAgencies,
                    });
                    setCandidateModalVisible(false);
                  }}
                >
                  <Text style={styles.modalSaveBtnTxt}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* --- Modal 3: Budget & Timeline --- */}
        <Modal
          visible={isBudgetModalVisible}
          transparent
          animationType={isDesktopModal ? 'fade' : 'slide'}
          onRequestClose={() => setBudgetModalVisible(false)}
        >
          <View style={[styles.modalOverlay, !isDesktopModal && styles.modalOverlayBottom]}>
            <View style={sheetContainerStyle}>
              <View style={[styles.sheetHeader, { borderBottomColor: hairline }]}>
                <Text style={[styles.sheetTitle, { color: primaryText }]}>Budget &amp; timeline</Text>
                <TouchableOpacity
                  onPress={() => setBudgetModalVisible(false)}
                  style={[styles.modalCloseBtn, webPointer]}
                >
                  <Text style={[styles.modalCloseTxt, { color: secondaryText }]}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.sheetScrollBody}
                keyboardShouldPersistTaps="handled"
              >
                <View style={styles.modalOptionsRow}>
                  {(
                    [
                      { key: 'Fixed price', icon: '🧾', title: 'Fixed price', sub: 'Total for the job' },
                      { key: 'Hourly rate', icon: '⏱️', title: 'Hourly rate', sub: 'Pay per hour' },
                    ] as const
                  ).map((opt) => {
                    const selected = tempBudgetType === opt.key;
                    return (
                      <TouchableOpacity
                        key={opt.key}
                        style={[
                          styles.typeOptionCard,
                          {
                            padding: 16,
                            backgroundColor: selected
                              ? isDark
                                ? 'rgba(253, 203, 2, 0.10)'
                                : '#FFFDF2'
                              : subtleBg,
                            borderColor: selected ? '#FDCB02' : hairline,
                            borderWidth: selected ? 1.5 : 1,
                          },
                          webPointer,
                        ]}
                        activeOpacity={0.75}
                        onPress={() => setTempBudgetType(opt.key)}
                      >
                        <Text style={styles.typeIcon}>{opt.icon}</Text>
                        <Text style={[styles.typeTitle, { color: primaryText }]}>{opt.title}</Text>
                        <Text style={[styles.typeSub, { color: secondaryText }]}>{opt.sub}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={styles.sheetSection}>
                  <Text style={[styles.sheetDesc, { color: secondaryText }]}>
                    {tempBudgetType === 'Fixed price'
                      ? 'Set your estimated budget for the entire job.'
                      : 'Set your hourly budget range to align expectations.'}
                  </Text>

                  {tempBudgetType === 'Fixed price' ? (
                    <View>
                      <Text style={[styles.inputLabel, { color: primaryText }]}>Up to</Text>
                      <View
                        style={[
                          styles.budgetInputWrapper,
                          { backgroundColor: inputBg, borderColor: borderStrong },
                        ]}
                      >
                        <Text style={[styles.budgetCurrencyPrefix, { color: secondaryText }]}>MYR</Text>
                        <TextInput
                          style={[styles.budgetInputField, { color: primaryText }]}
                          placeholder="350"
                          placeholderTextColor={mutedText}
                          keyboardType="numeric"
                          value={tempFixed}
                          onChangeText={setTempFixed}
                        />
                      </View>
                    </View>
                  ) : (
                    <View style={styles.hourlyRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.inputLabel, { color: primaryText }]}>From</Text>
                        <View
                          style={[
                            styles.budgetInputWrapper,
                            { backgroundColor: inputBg, borderColor: borderStrong },
                          ]}
                        >
                          <Text style={[styles.budgetCurrencyPrefix, { color: secondaryText }]}>MYR</Text>
                          <TextInput
                            style={[styles.budgetInputField, { color: primaryText }]}
                            placeholder="50"
                            placeholderTextColor={mutedText}
                            keyboardType="numeric"
                            value={tempHourlyFrom}
                            onChangeText={setTempHourlyFrom}
                          />
                        </View>
                      </View>
                      <Text style={[styles.hourlyDash, { color: mutedText }]}>–</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.inputLabel, { color: primaryText }]}>To</Text>
                        <View
                          style={[
                            styles.budgetInputWrapper,
                            { backgroundColor: inputBg, borderColor: borderStrong },
                          ]}
                        >
                          <Text style={[styles.budgetCurrencyPrefix, { color: secondaryText }]}>MYR</Text>
                          <TextInput
                            style={[styles.budgetInputField, { color: primaryText }]}
                            placeholder="100"
                            placeholderTextColor={mutedText}
                            keyboardType="numeric"
                            value={tempHourlyTo}
                            onChangeText={setTempHourlyTo}
                          />
                        </View>
                      </View>
                      <Text style={[styles.hourlyUnit, { color: secondaryText }]}>/hr</Text>
                    </View>
                  )}
                </View>

                <View style={styles.sheetSection}>
                  <Text style={[styles.sheetSectionTitle, { color: primaryText }]}>
                    Preferred schedule
                  </Text>
                  <RadioRow
                    label="I need it done by a specific date"
                    selected={tempTimeline === 'specific'}
                    onPress={() => setTempTimeline('specific')}
                    primaryText={primaryText}
                    borderColor={borderStrong}
                    isDark={isDark}
                  />
                  {tempTimeline === 'specific' && (
                    <View>
                      <TouchableOpacity
                        style={[
                          styles.datePickerSimBox,
                          { backgroundColor: inputBg, borderColor: borderStrong },
                          webPointer,
                        ]}
                        activeOpacity={0.8}
                        onPress={() => {
                          Keyboard.dismiss();
                          setShowDatePicker((prev) => !prev);
                        }}
                      >
                        <Text style={[styles.dateInputTxt, { color: tempDate ? primaryText : mutedText }]}>
                          {tempDate || 'Select date (DD/MM/YYYY)'}
                        </Text>
                        <Text style={{ fontSize: 15 }}>📅</Text>
                      </TouchableOpacity>
                      {showDatePicker && (
                        <View
                          style={[
                            styles.inlineCalendarBox,
                            { backgroundColor: cardBg, borderColor: borderStrong },
                          ]}
                        >
                          <View style={styles.calHeaderRow}>
                            <TouchableOpacity onPress={() => changeMonthClick(-1)} style={webPointer}>
                              <Text style={[styles.calArrow, { color: primaryText }]}>〈</Text>
                            </TouchableOpacity>
                            <Text style={[styles.calMonthTxt, { color: primaryText }]}>
                              {MONTH_NAMES[calDate.getMonth()]} {calDate.getFullYear()}
                            </Text>
                            <TouchableOpacity onPress={() => changeMonthClick(1)} style={webPointer}>
                              <Text style={[styles.calArrow, { color: primaryText }]}>〉</Text>
                            </TouchableOpacity>
                          </View>
                          <View style={styles.calDaysHeader}>
                            {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
                              <Text key={d} style={[styles.calDayLabel, { color: secondaryText }]}>
                                {d}
                              </Text>
                            ))}
                          </View>
                          <View style={styles.calGrid}>
                            {generateCalendarGrid(calDate).map((d: any, i: number) => {
                              const isSelected = d.current && tempDate === d.dateStr;
                              return (
                                <TouchableOpacity
                                  key={i}
                                  style={[styles.calCell, d.current && webPointer]}
                                  disabled={!d.current}
                                  onPress={() => {
                                    if (d.current) {
                                      setTempDate(d.dateStr);
                                      setShowDatePicker(false);
                                    }
                                  }}
                                >
                                  <View
                                    style={[
                                      styles.calDayCircle,
                                      isSelected && styles.calDayCircleActive,
                                    ]}
                                  >
                                    <Text
                                      style={[
                                        styles.calDayTxt,
                                        { color: d.current ? primaryText : mutedText },
                                        isSelected && { color: '#18181B', fontWeight: '700' },
                                      ]}
                                    >
                                      {d.day}
                                    </Text>
                                  </View>
                                </TouchableOpacity>
                              );
                            })}
                          </View>
                        </View>
                      )}
                    </View>
                  )}

                  <RadioRow
                    label="I have a general timeline (e.g. within 2 weeks)"
                    selected={tempTimeline === 'general'}
                    onPress={() => {
                      setTempTimeline('general');
                      setShowDatePicker(false);
                    }}
                    primaryText={primaryText}
                    borderColor={borderStrong}
                    isDark={isDark}
                  />
                  {tempTimeline === 'general' && (
                    <View style={styles.generalTimelineRow}>
                      <Text style={[styles.inputLabelRow, { color: secondaryText }]}>Within</Text>
                      <TouchableOpacity
                        style={[
                          styles.dropdownBtn,
                          { flex: 1, backgroundColor: inputBg, borderColor: borderStrong },
                          webPointer,
                        ]}
                        onPress={() =>
                          openPicker('Select Number', TIMELINE_NUMBERS, tempGeneralCount, (val) => {
                            setTempGeneralCount(val);
                            closePicker();
                          })
                        }
                      >
                        <Text style={[styles.dropdownTxt, { color: primaryText }]}>
                          {tempGeneralCount}
                        </Text>
                        <Text style={[styles.dropdownArrow, { color: secondaryText }]}>⌄</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.dropdownBtn,
                          { flex: 1.5, backgroundColor: inputBg, borderColor: borderStrong },
                          webPointer,
                        ]}
                        onPress={() =>
                          openPicker('Select Unit', TIMELINE_UNITS, tempGeneralUnit, (val) => {
                            setTempGeneralUnit(val);
                            closePicker();
                          })
                        }
                      >
                        <Text style={[styles.dropdownTxt, { color: primaryText }]}>
                          {tempGeneralUnit}
                        </Text>
                        <Text style={[styles.dropdownArrow, { color: secondaryText }]}>⌄</Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  <RadioRow
                    label="I'm flexible"
                    selected={tempTimeline === 'flexible'}
                    onPress={() => {
                      setTempTimeline('flexible');
                      setShowDatePicker(false);
                    }}
                    primaryText={primaryText}
                    borderColor={borderStrong}
                    isDark={isDark}
                  />
                </View>

                <View style={styles.sheetSection}>
                  <Text style={[styles.sheetSectionTitle, { color: primaryText }]}>
                    Repeat service potential
                  </Text>
                  <CheckboxRow
                    label="Indicate to providers this could lead to ongoing maintenance or extra work."
                    selected={tempCollab}
                    onPress={() => setTempCollab(!tempCollab)}
                    primaryText={primaryText}
                    borderColor={borderStrong}
                  />
                </View>
              </ScrollView>

              <View style={[styles.sheetFooter, { borderTopColor: hairline, backgroundColor: cardBg }]}>
                <TouchableOpacity
                  style={[styles.modalCancelBtn, webPointer]}
                  onPress={() => setBudgetModalVisible(false)}
                >
                  <Text style={[styles.modalCancelBtnTxt, { color: secondaryText }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalSaveBtn, webPointer]}
                  onPress={() => {
                    setBudgetPrefs({
                      type: tempBudgetType,
                      fixed: tempFixed,
                      hourlyFrom: tempHourlyFrom,
                      hourlyTo: tempHourlyTo,
                      timeline: tempTimeline,
                      date: tempDate,
                      generalCount: tempGeneralCount,
                      generalUnit: tempGeneralUnit,
                      collab: tempCollab,
                    });
                    setBudgetModalVisible(false);
                  }}
                >
                  <Text style={styles.modalSaveBtnTxt}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* --- Modal 4: Attachments --- */}
        <Modal
          visible={isAttachmentModalVisible}
          transparent
          animationType={isDesktopModal ? 'fade' : 'slide'}
          onRequestClose={() => setAttachmentModalVisible(false)}
        >
          <View style={[styles.modalOverlay, !isDesktopModal && styles.modalOverlayBottom]}>
            <View style={sheetContainerStyle}>
              <View style={[styles.sheetHeader, { borderBottomColor: hairline }]}>
                <Text style={[styles.sheetTitle, { color: primaryText }]}>Attachments</Text>
                <TouchableOpacity
                  onPress={() => setAttachmentModalVisible(false)}
                  style={[styles.modalCloseBtn, webPointer]}
                >
                  <Text style={[styles.modalCloseTxt, { color: secondaryText }]}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.sheetScrollBody}
                keyboardShouldPersistTaps="always"
              >
                <View
                  style={[
                    styles.uploadDropzone,
                    { backgroundColor: subtleBg, borderColor: borderStrong },
                  ]}
                >
                  <Text style={[styles.uploadDropzoneTitle, { color: primaryText }]}>
                    Upload photos or reference files
                  </Text>
                  <Text style={[styles.uploadDropzoneSub, { color: secondaryText }]}>
                    Attach site photos, floor plans, or briefs (up to 20 files).
                  </Text>
                  <TouchableOpacity
                    style={[
                      styles.uploadActionBtn,
                      { backgroundColor: cardBg, borderColor: borderStrong },
                      webPointer,
                    ]}
                    activeOpacity={0.75}
                    onPress={handleChooseFiles}
                  >
                    <Text style={{ fontSize: 15 }}>📤</Text>
                    <Text style={[styles.uploadActionTxt, { color: primaryText }]}>Choose files</Text>
                  </TouchableOpacity>
                </View>

                {tempAttachments.length > 0 && (
                  <View style={styles.fileListWrapper}>
                    <Text style={[styles.fileListHeading, { color: secondaryText }]}>
                      Selected files ({tempAttachments.length}/20)
                    </Text>
                    {tempAttachments.map((file, idx) => (
                      <View
                        key={`${file}_${idx}`}
                        style={[
                          styles.fileItemRow,
                          { backgroundColor: subtleBg, borderColor: hairline },
                        ]}
                      >
                        <Text style={{ color: successColor, fontWeight: '700' }}>✓</Text>
                        <Text style={[styles.fileItemTxt, { color: primaryText }]} numberOfLines={1}>
                          {file}
                        </Text>
                        <TouchableOpacity
                          onPress={() =>
                            setTempAttachments((prev) => prev.filter((_, i) => i !== idx))
                          }
                          style={[styles.fileRemoveBtn, webPointer]}
                          accessibilityLabel={`Remove ${file}`}
                        >
                          <Text style={{ fontSize: 12, color: secondaryText }}>✕</Text>
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                )}
              </ScrollView>

              <View style={[styles.sheetFooter, { borderTopColor: hairline, backgroundColor: cardBg }]}>
                {tempAttachments.length > 0 ? (
                  <TouchableOpacity
                    style={[styles.modalCancelBtn, { marginRight: 'auto' }, webPointer]}
                    onPress={() => setTempAttachments([])}
                  >
                    <Text style={[styles.modalCancelBtnTxt, { color: errorColor }]}>Remove all</Text>
                  </TouchableOpacity>
                ) : null}
                <TouchableOpacity
                  style={[styles.modalCancelBtn, webPointer]}
                  onPress={() => setAttachmentModalVisible(false)}
                >
                  <Text style={[styles.modalCancelBtnTxt, { color: secondaryText }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalSaveBtn, webPointer]}
                  onPress={() => {
                    setAttachments(tempAttachments);
                    setAttachmentModalVisible(false);
                  }}
                >
                  <Text style={styles.modalSaveBtnTxt}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* --- Modal 5: Unified Single & Multi-Select Dropdown Picker --- */}
        <Modal
          visible={pickerConfig.visible}
          transparent
          animationType="fade"
          onRequestClose={closePicker}
        >
          <View style={styles.modalOverlay}>
            <View
              style={[
                styles.pickerModalCard,
                { backgroundColor: cardBg, borderColor: hairline },
              ]}
            >
              <View style={[styles.pickerHeader, { borderBottomColor: hairline }]}>
                <Text style={[styles.pickerHeaderTxt, { color: primaryText }]} numberOfLines={1}>
                  {pickerConfig.title}
                </Text>
                {pickerConfig.multi && (
                  <Text style={[styles.pickerHeaderSub, { color: secondaryText }]}>
                    {pickerConfig.selectedValues.length} selected · tap to toggle
                  </Text>
                )}
              </View>

              {pickerConfig.options.length > 8 && (
                <View style={[styles.pickerSearchWrap, { borderBottomColor: hairline }]}>
                  <View
                    style={[
                      styles.pickerSearchBox,
                      { backgroundColor: subtleBg, borderColor: hairline },
                    ]}
                  >
                    <Text style={{ fontSize: 13, opacity: 0.65, marginRight: 8 }}>🔍</Text>
                    <TextInput
                      style={[styles.pickerSearchInput, { color: primaryText }]}
                      placeholder="Search options..."
                      placeholderTextColor={mutedText}
                      value={pickerSearch}
                      onChangeText={setPickerSearch}
                    />
                    {pickerSearch.length > 0 && (
                      <TouchableOpacity onPress={() => setPickerSearch('')} style={webPointer}>
                        <Text style={{ fontSize: 12, color: secondaryText, paddingHorizontal: 4 }}>✕</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              )}

              <ScrollView
                style={styles.pickerScroll}
                showsVerticalScrollIndicator={true}
                keyboardShouldPersistTaps="handled"
              >
                {filteredPickerOptions.length === 0 ? (
                  <View style={styles.pickerEmptyWrap}>
                    <Text style={[styles.pickerEmptyTxt, { color: mutedText }]}>
                      No matching options found.
                    </Text>
                  </View>
                ) : (
                  filteredPickerOptions.map((opt) => {
                    const selected = pickerConfig.multi
                      ? pickerConfig.selectedValues.includes(opt)
                      : pickerConfig.selectedValue === opt;
                    return (
                      <TouchableOpacity
                        key={opt}
                        activeOpacity={0.7}
                        style={[
                          styles.pickerOptionBtn,
                          { borderBottomColor: hairline },
                          selected && {
                            backgroundColor: isDark ? 'rgba(253, 203, 2, 0.08)' : '#FFFDF2',
                          },
                          webPointer,
                        ]}
                        onPress={() => {
                          if (pickerConfig.multi) {
                            setPickerConfig((prev) => ({
                              ...prev,
                              selectedValues: toggleArrayItem(prev.selectedValues, opt),
                            }));
                          } else {
                            pickerConfig.onSelect(opt);
                          }
                        }}
                      >
                        {pickerConfig.multi && (
                          <View
                            style={[
                              styles.checkboxOuter,
                              { borderColor: selected ? '#FDCB02' : borderStrong },
                              selected && styles.checkboxOuterSelected,
                            ]}
                          >
                            {selected && <Text style={styles.checkMark}>✓</Text>}
                          </View>
                        )}
                        <Text
                          style={[
                            styles.pickerOptionTxt,
                            { color: primaryText },
                            selected && { fontWeight: '600' },
                          ]}
                        >
                          {opt}
                        </Text>
                        {!pickerConfig.multi && selected && (
                          <Text
                            style={[
                              styles.pickerOptionCheck,
                              { color: isDark ? '#FDCB02' : '#18181B' },
                            ]}
                          >
                            ✓
                          </Text>
                        )}
                      </TouchableOpacity>
                    );
                  })
                )}
              </ScrollView>

              {pickerConfig.multi ? (
                <View style={[styles.pickerFooterRow, { backgroundColor: subtleBg, borderTopColor: hairline }]}>
                  {pickerConfig.selectedValues.length > 0 ? (
                    <TouchableOpacity
                      style={[styles.modalCancelBtn, { marginRight: 'auto' }, webPointer]}
                      onPress={() => setPickerConfig((prev) => ({ ...prev, selectedValues: [] }))}
                    >
                      <Text style={[styles.modalCancelBtnTxt, { color: errorColor }]}>Clear</Text>
                    </TouchableOpacity>
                  ) : null}
                  <TouchableOpacity style={[styles.modalCancelBtn, webPointer]} onPress={closePicker}>
                    <Text style={[styles.modalCancelBtnTxt, { color: secondaryText }]}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalSaveBtn, webPointer]}
                    onPress={() => {
                      pickerConfig.onConfirmMulti(pickerConfig.selectedValues);
                      closePicker();
                    }}
                  >
                    <Text style={styles.modalSaveBtnTxt}>
                      {pickerConfig.selectedValues.length > 0
                        ? `Done (${pickerConfig.selectedValues.length})`
                        : 'Done'}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : pickerConfig.allowClear && pickerConfig.selectedValue ? (
                <View style={[styles.pickerFooterRow, { backgroundColor: subtleBg, borderTopColor: hairline }]}>
                  <TouchableOpacity
                    style={[styles.modalCancelBtn, { marginRight: 'auto' }, webPointer]}
                    onPress={() => pickerConfig.onSelect('')}
                  >
                    <Text style={[styles.modalCancelBtnTxt, { color: errorColor }]}>Clear</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.modalCancelBtn, webPointer]} onPress={closePicker}>
                    <Text style={[styles.modalCancelBtnTxt, { color: secondaryText }]}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  style={[styles.pickerCancelBtn, { backgroundColor: subtleBg, borderTopColor: hairline }, webPointer]}
                  onPress={closePicker}
                >
                  <Text style={[styles.pickerCancelBtnTxt, { color: secondaryText }]}>Cancel</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </Modal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// =====================================================================
// Step 2: Responsive Invite Providers Hall
// =====================================================================
function InviteSellersScreen({ jobData, onBack, onEdit }: any) {
  const { colors, isDark } = useTheme();
  const { width } = useWindowDimensions();
  const isSplit = width >= 860;
  const isWide = width >= 768;

  const [activeTab, setActiveTab] = useState<'invite' | 'offers'>('invite');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [invitedIds, setInvitedIds] = useState<string[]>([]);

  const pageBg = isDark ? colors.bg : '#FFFFFF';
  const cardBg = isDark ? colors.surface : '#FFFFFF';
  const subtleBg = isDark ? colors.surfaceMuted : '#F7F7F8';
  const hairline = isDark ? colors.border : '#EFEFEF';
  const cardBorder = isDark ? colors.border : '#E5E7EB';
  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#5E5E5E';
  const mutedText = colors.textMuted || '#95979D';
  const activeUnderline = isDark ? '#FDCB02' : '#18181B';
  const successColor = isDark ? '#4ADE80' : '#15803D';

  const budgetDisplay = formatBudgetDisplay(jobData?.budgetPrefs);
  const timelineDisplay = formatTimelineDisplay(jobData?.budgetPrefs);

  const progressSteps = [
    { label: 'Job posted', note: '(Just now)', state: 'done' as const },
    { label: 'Send invitations', state: invitedIds.length > 0 ? ('done' as const) : ('current' as const) },
    { label: 'Offers received', state: invitedIds.length > 0 ? ('current' as const) : ('future' as const) },
    { label: 'Provider hired', state: 'future' as const },
  ];

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: pageBg }]}>
      <View style={[styles.topBar, { backgroundColor: pageBg, borderBottomColor: hairline }]}>
        <View style={[styles.topBarInner, { maxWidth: 1160 }]}>
          <TouchableOpacity onPress={onBack} style={[styles.backBtn, webPointer]} activeOpacity={0.7}>
            <Text style={[styles.backBtnTxt, { color: primaryText }]}>← All Job Posts</Text>
          </TouchableOpacity>

          <View style={[styles.stepPill, { backgroundColor: subtleBg, borderColor: hairline }]}>
            <Text style={[styles.stepPillTxt, { color: secondaryText }]}>Step 2 of 2 · Invite providers</Text>
          </View>

          <View style={styles.topBarSpacer} />
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.inviteScrollContent, isWide && styles.inviteScrollContentWide]}
      >
        <View style={[styles.inviteContainer, isSplit && styles.inviteContainerSplit]}>
          <View
            style={[
              styles.sidebar,
              isSplit && styles.sidebarSplit,
              { backgroundColor: subtleBg, borderColor: cardBorder },
            ]}
          >
            <View style={styles.sidebarHeaderRow}>
              <View
                style={[
                  styles.statusTag,
                  {
                    backgroundColor:
                      invitedIds.length > 0
                        ? isDark
                          ? 'rgba(34, 197, 94, 0.14)'
                          : '#ECFDF5'
                        : isDark
                        ? 'rgba(253, 203, 2, 0.14)'
                        : '#FEF9C3',
                    borderColor:
                      invitedIds.length > 0
                        ? isDark
                          ? 'rgba(34, 197, 94, 0.32)'
                          : '#BBF7D0'
                        : isDark
                        ? 'rgba(253, 203, 2, 0.32)'
                        : '#FDE68A',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusTagTxt,
                    {
                      color:
                        invitedIds.length > 0
                          ? successColor
                          : isDark
                          ? '#FDCB02'
                          : '#854D0E',
                    },
                  ]}
                >
                  {invitedIds.length > 0 ? `${invitedIds.length} INVITED` : 'OPEN FOR QUOTES'}
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => setIsMenuOpen(true)}
                style={[styles.moreBtn, { borderColor: hairline, backgroundColor: cardBg }, webPointer]}
                accessibilityLabel="Job post actions"
              >
                <Text style={[styles.moreBtnTxt, { color: primaryText }]}>•••</Text>
              </TouchableOpacity>
            </View>

            <Text style={[styles.sidebarTitle, { color: primaryText }]}>
              {jobData?.title || 'Untitled Job'}
            </Text>
            {jobData?.category ? (
              <Text style={[styles.sidebarCategory, { color: secondaryText }]}>{jobData.category}</Text>
            ) : null}

            <View style={[styles.sidebarDivider, { backgroundColor: hairline }]} />

            <View style={styles.sidebarMetaList}>
              <View style={styles.sidebarMetaBlock}>
                <Text style={[styles.sidebarMetaLabel, { color: secondaryText }]}>Work type</Text>
                <Text style={[styles.sidebarMetaVal, { color: primaryText }]}>
                  {jobData?.jobType || 'One-time'} task
                </Text>
              </View>
              <View style={styles.sidebarMetaBlock}>
                <Text style={[styles.sidebarMetaLabel, { color: secondaryText }]}>Budget</Text>
                <Text style={[styles.sidebarMetaVal, { color: primaryText, fontVariant: ['tabular-nums'] }]}>
                  {budgetDisplay}
                </Text>
              </View>
              <View style={styles.sidebarMetaBlock}>
                <Text style={[styles.sidebarMetaLabel, { color: secondaryText }]}>Schedule</Text>
                <Text style={[styles.sidebarMetaVal, { color: primaryText }]}>{timelineDisplay}</Text>
              </View>
              {jobData?.location ? (
                <View style={styles.sidebarMetaBlock}>
                  <Text style={[styles.sidebarMetaLabel, { color: secondaryText }]}>Location</Text>
                  <Text style={[styles.sidebarMetaVal, { color: primaryText }]}>{jobData.location}</Text>
                </View>
              ) : null}
            </View>

            <View style={[styles.sidebarDivider, { backgroundColor: hairline }]} />

            <Text style={[styles.progressHeading, { color: primaryText }]}>Your progress</Text>
            <View>
              {progressSteps.map((st, idx) => (
                <View key={st.label}>
                  <View style={styles.progressItem}>
                    <View
                      style={[
                        styles.progressDot,
                        st.state === 'done' && { backgroundColor: '#FDCB02' },
                        st.state === 'current' && { backgroundColor: isDark ? '#FDCB02' : '#18181B' },
                        st.state === 'future' && { backgroundColor: isDark ? '#3F3F46' : '#E4E4E7' },
                      ]}
                    >
                      {st.state === 'done' ? (
                        <Text style={{ color: '#18181B', fontSize: 10, fontWeight: '800' }}>✓</Text>
                      ) : st.state === 'current' ? (
                        <View style={[styles.progressDotInner, { backgroundColor: isDark ? '#18181B' : '#FDCB02' }]} />
                      ) : null}
                    </View>
                    <Text
                      style={[
                        styles.progressTxt,
                        {
                          color: st.state === 'future' ? mutedText : primaryText,
                          fontWeight: st.state === 'current' ? '600' : '400',
                        },
                      ]}
                    >
                      {st.label}{' '}
                      {st.note ? <Text style={{ color: mutedText, fontWeight: '400' }}>{st.note}</Text> : null}
                    </Text>
                  </View>
                  {idx < progressSteps.length - 1 && (
                    <View
                      style={[
                        styles.progressLine,
                        {
                          backgroundColor:
                            st.state === 'done' ? '#FDCB02' : isDark ? '#3F3F46' : '#E4E4E7',
                        },
                      ]}
                    />
                  )}
                </View>
              ))}
            </View>
          </View>

          <View style={styles.mainArea}>
            <View style={[styles.tabsHeader, { borderBottomColor: hairline }]}>
              <TouchableOpacity
                style={[
                  styles.tabItem,
                  activeTab === 'invite' && { borderBottomColor: activeUnderline },
                  webPointer,
                ]}
                onPress={() => setActiveTab('invite')}
              >
                <Text
                  style={[
                    styles.tabTxt,
                    { color: activeTab === 'invite' ? primaryText : secondaryText },
                    activeTab === 'invite' && { fontWeight: '600' },
                  ]}
                >
                  Invite providers ({MOCK_SELLERS.length})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.tabItem,
                  activeTab === 'offers' && { borderBottomColor: activeUnderline },
                  webPointer,
                ]}
                onPress={() => setActiveTab('offers')}
              >
                <Text
                  style={[
                    styles.tabTxt,
                    { color: activeTab === 'offers' ? primaryText : secondaryText },
                    activeTab === 'offers' && { fontWeight: '600' },
                  ]}
                >
                  Offers (0)
                </Text>
              </TouchableOpacity>
            </View>

            {activeTab === 'invite' ? (
              <View style={{ marginTop: 20 }}>
                <View
                  style={[
                    styles.infoBanner,
                    {
                      backgroundColor: isDark ? 'rgba(253, 203, 2, 0.10)' : '#FFFDF2',
                      borderColor: isDark ? 'rgba(253, 203, 2, 0.30)' : '#FDE68A',
                    },
                  ]}
                >
                  <Text style={{ fontSize: 16 }}>⚡️</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.infoBannerTitle, { color: primaryText }]}>
                      Invite verified local providers matching your brief
                    </Text>
                    <Text style={[styles.infoBannerSub, { color: secondaryText }]}>
                      Incoming quotes will appear in the &apos;Offers&apos; tab.
                    </Text>
                  </View>
                </View>

                <Text style={[styles.matchCountTxt, { color: secondaryText }]}>
                  Found {MOCK_SELLERS.length} matching providers
                </Text>

                <View style={{ gap: 16 }}>
                  {MOCK_SELLERS.map((sl) => {
                    const isInvited = invitedIds.includes(sl.id);
                    return (
                      <View
                        key={sl.id}
                        style={[
                          styles.flCard,
                          { backgroundColor: cardBg, borderColor: cardBorder },
                          !isDark && styles.softCardShadow,
                        ]}
                      >
                        <View style={styles.flHeader}>
                          <View style={styles.flIdentity}>
                            <Image source={{ uri: sl.logo }} style={[styles.flLogo, { backgroundColor: subtleBg }]} />
                            <View style={{ flex: 1, minWidth: 0 }}>
                              <View style={styles.flNameRow}>
                                <Text style={[styles.flName, { color: primaryText }]} numberOfLines={1}>
                                  {sl.name}
                                </Text>
                                {sl.vetted ? (
                                  <View style={[styles.flMiniBadge, { backgroundColor: isDark ? 'rgba(253, 203, 2, 0.15)' : '#FEF9C3' }]}>
                                    <Text style={[styles.flMiniBadgeTxt, { color: isDark ? '#FDCB02' : '#854D0E' }]}>
                                      Vetted Pro
                                    </Text>
                                  </View>
                                ) : sl.level ? (
                                  <View style={[styles.flMiniBadge, { backgroundColor: subtleBg }]}>
                                    <Text style={[styles.flMiniBadgeTxt, { color: secondaryText }]}>
                                      {sl.level}
                                    </Text>
                                  </View>
                                ) : null}
                              </View>
                              <Text style={[styles.flMeta, { color: secondaryText }]} numberOfLines={2}>
                                ★ {sl.rating} ({sl.reviews}) · {sl.type} · Est. {sl.est} · {sl.location}
                              </Text>
                            </View>
                          </View>

                          <TouchableOpacity
                            style={[
                              styles.flSendBtn,
                              isInvited && {
                                backgroundColor: subtleBg,
                                borderWidth: 1,
                                borderColor: cardBorder,
                              },
                              webPointer,
                            ]}
                            disabled={isInvited}
                            onPress={() => setInvitedIds((prev) => [...prev, sl.id])}
                          >
                            <Text style={[styles.flSendBtnTxt, isInvited && { color: secondaryText }]}>
                              {isInvited ? '✓ Invitation sent' : 'Send invitation'}
                            </Text>
                          </TouchableOpacity>
                        </View>

                        <View style={styles.flTeamRow}>
                          {sl.team.map((member, i) => (
                            <View key={i} style={[styles.flMember, { backgroundColor: subtleBg, borderColor: hairline }]}>
                              <Image source={{ uri: member.avatar }} style={styles.flAvatar} />
                              <View>
                                <Text style={[styles.flMemberName, { color: primaryText }]}>{member.name}</Text>
                                <Text style={[styles.flMemberRole, { color: secondaryText }]}>{member.role}</Text>
                              </View>
                            </View>
                          ))}
                        </View>

                        <View style={styles.flTagsRow}>
                          {sl.tags.map((tag, i) => (
                            <View key={i} style={[styles.flTag, { backgroundColor: subtleBg, borderColor: hairline }]}>
                              <Text style={[styles.flTagTxt, { color: secondaryText }]}>{tag}</Text>
                            </View>
                          ))}
                        </View>

                        <View style={styles.flPortfolioRow}>
                          {sl.portfolio.map((img, i) => (
                            <Image key={i} source={{ uri: img }} style={[styles.flPortfolioImg, { backgroundColor: subtleBg }]} />
                          ))}
                        </View>

                        <View style={[styles.flFooter, { borderTopColor: hairline }]}>
                          {sl.responsive ? (
                            <Text style={[styles.flResponsiveTxt, { color: successColor }]}>
                              ● Usually responds quickly
                            </Text>
                          ) : (
                            <View />
                          )}
                          <Text style={[styles.flPrice, { color: primaryText, fontVariant: ['tabular-nums'] }]}>
                            {sl.price}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            ) : (
              <View style={styles.emptyOffersBox}>
                <Text style={{ fontSize: 38, marginBottom: 12 }}>📬</Text>
                <Text style={[styles.emptyOffersTitle, { color: primaryText }]}>No offers yet</Text>
                <Text style={[styles.emptyOffersSub, { color: secondaryText }]}>
                  Providers you invite will send their quotations here for you to compare.
                </Text>
                <TouchableOpacity
                  style={[styles.flSendBtn, { marginTop: 18 }, webPointer]}
                  onPress={() => setActiveTab('invite')}
                >
                  <Text style={styles.flSendBtnTxt}>Browse matching providers</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      <Modal
        visible={isMenuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsMenuOpen(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setIsMenuOpen(false)}
        >
          <View style={[styles.actionMenuCard, { backgroundColor: cardBg, borderColor: hairline }]}>
            <TouchableOpacity
              style={[styles.actionMenuItem, { borderBottomColor: hairline }, webPointer]}
              onPress={() => {
                setIsMenuOpen(false);
                onEdit();
              }}
            >
              <Text style={[styles.actionMenuTxt, { color: primaryText }]}>Edit job post</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionMenuItem, { borderBottomColor: hairline }, webPointer]}
              onPress={() => {
                setIsMenuOpen(false);
                showNotice('Duplicated', 'Job post duplicated successfully.');
              }}
            >
              <Text style={[styles.actionMenuTxt, { color: primaryText }]}>Duplicate</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionMenuItem, { borderBottomColor: hairline }, webPointer]}
              onPress={() => {
                setIsMenuOpen(false);
                onBack();
              }}
            >
              <Text style={[styles.actionMenuTxt, { color: '#E11D48' }]}>Delete job post</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionMenuCancel, { backgroundColor: subtleBg }, webPointer]}
              onPress={() => setIsMenuOpen(false)}
            >
              <Text style={[styles.actionMenuTxt, { color: secondaryText, textAlign: 'center' }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

// =====================================================================
// Main Entry
// =====================================================================
export default function PostBriefScreen() {
  const [currentStep, setCurrentStep] = useState<'editor' | 'invite'>('editor');
  const [jobData, setJobData] = useState<any>(null);

  const handleSafeExit = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/search' as any);
    }
  };

  if (currentStep === 'invite') {
    return (
      <InviteSellersScreen
        jobData={jobData}
        onBack={handleSafeExit}
        onEdit={() => setCurrentStep('editor')}
      />
    );
  }

  return (
    <JobEditorScreen
      initialData={jobData}
      onComplete={(data: any) => {
        setJobData(data);
        setCurrentStep('invite');
      }}
      onCancel={handleSafeExit}
    />
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  flex1: { flex: 1 },
  softCardShadow: {
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },

  // Top Bar
  topBar: { width: '100%', borderBottomWidth: 1, paddingHorizontal: 20, paddingVertical: 14 },
  topBarInner: {
    width: '100%', maxWidth: 820, alignSelf: 'center',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12,
  },
  backBtn: { minWidth: 96, paddingVertical: 4 },
  backBtnTxt: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '500' },
  stepPill: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, borderWidth: 1 },
  stepPillTxt: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '500' },
  topBarSpacer: { minWidth: 96 },

  // Editor Scroll & Heading
  scrollContent: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 64 },
  scrollContentWide: { paddingHorizontal: 32, paddingTop: 34, paddingBottom: 80 },
  editorContainer: { width: '100%', maxWidth: 820, alignSelf: 'center' },
  pageHeaderBlock: { marginBottom: 24 },
  pageTitle: { fontFamily: FONT_SANS, fontSize: 24, fontWeight: '500', letterSpacing: -0.6, lineHeight: 30 },
  pageTitleWide: { fontSize: 30, letterSpacing: -0.8, lineHeight: 36 },
  pageSubtitle: { fontFamily: FONT_SANS, fontSize: 14.5, fontWeight: '400', lineHeight: 21, marginTop: 6 },

  errorBanner: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 20 },
  errorBannerTitle: { fontFamily: FONT_SANS, fontSize: 13.5, fontWeight: '600', marginBottom: 2 },
  errorBannerSub: { fontFamily: FONT_SANS, fontSize: 12.5, lineHeight: 18 },

  // Form Fields & Unified Dropdowns
  fieldBlock: { marginBottom: 20 },
  fieldLabelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  fieldLabel: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600' },
  charCount: { fontFamily: FONT_SANS, fontSize: 12, fontVariant: ['tabular-nums'] },
  titleInput: {
    fontFamily: FONT_SANS, borderWidth: 1, borderRadius: 10,
    paddingHorizontal: 14, height: 46, fontSize: 14.5, ...webNoOutline,
  },
  inlineTextInput: {
    fontFamily: FONT_SANS, borderWidth: 1, borderRadius: 10,
    paddingHorizontal: 14, height: 46, fontSize: 14, ...webNoOutline,
  },
  suggestRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 10 },
  suggestLabel: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '500' },
  suggestPill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, maxWidth: '100%' },
  suggestPillTxt: { fontFamily: FONT_SANS, fontSize: 12.5, fontWeight: '500' },

  selectorsRow: { flexDirection: 'column', gap: 14, marginBottom: 20 },
  selectorsRowWide: { flexDirection: 'row', gap: 16 },
  selectorCol: { flex: 1, minWidth: 0 },

  gridRow: { flexDirection: 'column', gap: 14 },
  gridRowWide: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  gridCol: { flex: 1, minWidth: 0 },

  dropdownFieldWrap: { width: '100%' },
  selectPillBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, height: 46, gap: 8,
  },
  selectPillTxt: { fontFamily: FONT_SANS, flex: 1, fontSize: 14, fontWeight: '400' },
  selectRightGroup: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 0 },
  selectCountBadge: { minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' },
  selectCountBadgeTxt: { fontFamily: FONT_SANS, fontSize: 11.5, fontWeight: '700', fontVariant: ['tabular-nums'] },
  chevronTxt: { fontSize: 14, marginTop: -2 },

  selectedTagsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  selectedMiniTag: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, maxWidth: '100%',
  },
  selectedMiniTagTxt: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '500', maxWidth: 240 },
  selectedMiniTagX: { fontSize: 10.5, fontWeight: '700' },

  multilineInput: {
    fontFamily: FONT_SANS, fontSize: 14, lineHeight: 21, minHeight: 76,
    paddingHorizontal: 14, paddingVertical: 11, borderRadius: 10, borderWidth: 1, ...webNoOutline,
  },

  countHint: { fontFamily: FONT_SANS, fontSize: 12.5, fontWeight: '500' },
  subGroupHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, gap: 8 },
  subGroupLabel: { fontFamily: FONT_SANS, fontSize: 13.5, fontWeight: '600', flexShrink: 1 },
  subGroupMeta: { fontFamily: FONT_SANS, fontSize: 12, flexShrink: 0 },
  addNoteLink: { alignSelf: 'flex-start', paddingVertical: 4 },
  addNoteLinkTxt: { fontFamily: FONT_SANS, fontSize: 13, fontWeight: '500', textDecorationLine: 'underline' },
  previewBox: { borderRadius: 10, borderWidth: 1, padding: 14 },
  previewLabel: { fontFamily: FONT_SANS, fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 6 },
  previewTxt: { fontFamily: FONT_SANS, fontSize: 13, lineHeight: 20 },

  // Summary Section Cards
  sectionCard: { borderRadius: 14, padding: 20, marginBottom: 16 },
  sectionCardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1, flexWrap: 'wrap' },
  sectionTitle: { fontFamily: FONT_SANS, fontSize: 16, fontWeight: '600', letterSpacing: -0.2 },
  reqPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  reqPillTxt: { fontFamily: FONT_SANS, fontSize: 11, fontWeight: '600' },
  editPillBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, borderWidth: 1, flexShrink: 0 },
  editPillTxt: { fontFamily: FONT_SANS, fontSize: 12.5, fontWeight: '600' },
  sectionCardBody: { marginTop: 14, paddingTop: 16, borderTopWidth: 1 },
  specGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  specItem: { minWidth: 150, flexGrow: 1, flexBasis: '44%' },
  specLabel: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '400', marginBottom: 3 },
  specValue: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '500', lineHeight: 20 },
  attachedChipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  attachedChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1, maxWidth: '100%',
  },
  attachedChipTxt: { fontFamily: FONT_SANS, fontSize: 13, fontWeight: '500', maxWidth: 220 },
  emptyInlineTxt: { fontFamily: FONT_SANS, fontSize: 13.5 },

  // Sticky Footer
  footer: { width: '100%', borderTopWidth: 1, paddingHorizontal: 20, paddingVertical: 14 },
  footerInner: {
    width: '100%', maxWidth: 820, alignSelf: 'center',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  missingTxt: { fontFamily: FONT_SANS, fontSize: 13.5, fontWeight: '600', textDecorationLine: 'underline' },
  readyTxt: { fontFamily: FONT_SANS, fontSize: 13.5, fontWeight: '400' },
  postBtn: {
    backgroundColor: '#FDCB02', height: 44, paddingHorizontal: 24,
    borderRadius: 999, alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  postBtnTxt: { fontFamily: FONT_SANS, color: '#18181B', fontSize: 14, fontWeight: '600' },

  // Modals & Responsive Sheets
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.48)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalOverlayBottom: { justifyContent: 'flex-end', padding: 0 },
  modalCard: { width: '100%', maxWidth: 480, borderRadius: 20, borderWidth: 1, padding: 24 },
  desktopModalCard: { width: '100%', maxWidth: 560, maxHeight: '86%', borderRadius: 20, borderWidth: 1, overflow: 'hidden' },
  bottomSheetCard: { width: '100%', height: '88%', borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: 'hidden' },
  modalMainTitle: { fontFamily: FONT_SANS, fontSize: 19, fontWeight: '600', letterSpacing: -0.3, marginBottom: 20 },
  modalOptionsRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  typeOptionCard: { flex: 1, borderRadius: 14, padding: 18 },
  typeIcon: { fontSize: 22, marginBottom: 10 },
  typeTitle: { fontFamily: FONT_SANS, fontSize: 15, fontWeight: '600', marginBottom: 4 },
  typeSub: { fontFamily: FONT_SANS, fontSize: 12.5, lineHeight: 17 },
  modalFooterActions: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 10 },
  modalCancelBtn: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 999 },
  modalCancelBtnTxt: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '500' },
  modalSaveBtn: { backgroundColor: '#FDCB02', paddingVertical: 10, paddingHorizontal: 22, borderRadius: 999 },
  modalSaveBtnTxt: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600', color: '#18181B' },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 18, borderBottomWidth: 1 },
  sheetTitle: { fontFamily: FONT_SANS, fontSize: 18, fontWeight: '600', letterSpacing: -0.3, flex: 1, marginRight: 16 },
  modalCloseBtn: { padding: 6 },
  modalCloseTxt: { fontSize: 17, fontWeight: '500' },
  sheetScrollBody: { padding: 24, paddingBottom: 32 },
  sheetSection: { marginBottom: 24 },
  sheetSectionTitle: { fontFamily: FONT_SANS, fontSize: 14.5, fontWeight: '600', marginBottom: 10 },
  sheetDesc: { fontFamily: FONT_SANS, fontSize: 13.5, lineHeight: 19, marginBottom: 14 },
  sheetMultilineInput: { fontFamily: FONT_SANS, fontSize: 14, lineHeight: 21, minHeight: 96, padding: 14, borderRadius: 10, borderWidth: 1, ...webNoOutline },
  sheetFooter: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 10, paddingHorizontal: 24, paddingVertical: 16, borderTopWidth: 1 },

  // Budget & Calendar Inputs
  inputLabel: { fontFamily: FONT_SANS, fontSize: 13, fontWeight: '500', marginBottom: 7 },
  budgetInputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, height: 44 },
  budgetCurrencyPrefix: { fontFamily: FONT_SANS, fontSize: 13.5, fontWeight: '600', marginRight: 8 },
  budgetInputField: { fontFamily: FONT_SANS, flex: 1, fontSize: 15, fontWeight: '500', height: '100%', fontVariant: ['tabular-nums'], ...webNoOutline },
  hourlyRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  hourlyDash: { fontSize: 16, paddingBottom: 11 },
  hourlyUnit: { fontFamily: FONT_SANS, fontSize: 13.5, fontWeight: '500', paddingBottom: 12 },
  datePickerSimBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, height: 42, marginTop: 6, marginLeft: 30, maxWidth: 240 },
  dateInputTxt: { fontFamily: FONT_SANS, fontSize: 13.5, fontVariant: ['tabular-nums'] },
  generalTimelineRow: { flexDirection: 'row', alignItems: 'center', marginLeft: 30, marginTop: 8, gap: 10 },
  inputLabelRow: { fontFamily: FONT_SANS, fontSize: 13.5 },
  inlineCalendarBox: { borderRadius: 12, borderWidth: 1, marginTop: 10, marginLeft: 30, width: 268, padding: 14 },
  calHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  calArrow: { fontSize: 15, paddingHorizontal: 8 },
  calMonthTxt: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600' },
  calDaysHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  calDayLabel: { fontFamily: FONT_SANS, flex: 1, textAlign: 'center', fontSize: 11.5, fontWeight: '500' },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calCell: { width: '14.28%', aspectRatio: 1, justifyContent: 'center', alignItems: 'center' },
  calDayCircle: { width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  calDayCircleActive: { backgroundColor: '#FDCB02' },
  calDayTxt: { fontFamily: FONT_SANS, fontSize: 13, fontVariant: ['tabular-nums'] },

  langRow: { flexDirection: 'row', gap: 10 },
  dropdownBtn: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, paddingHorizontal: 12, height: 42, borderRadius: 10, gap: 6 },
  dropdownTxt: { fontFamily: FONT_SANS, fontSize: 13.5, flex: 1 },
  dropdownArrow: { fontSize: 13, marginTop: -2 },
  segmentControl: { flexDirection: 'row', borderRadius: 999, padding: 3, marginBottom: 14 },
  segmentBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 999 },
  segmentBtnTxt: { fontFamily: FONT_SANS, fontSize: 13.5, fontWeight: '500' },
  radioRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 9 },
  radioOuter: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, marginRight: 12 },
  radioOuterSelected: { borderWidth: 5 },
  radioLabel: { fontFamily: FONT_SANS, fontSize: 14, lineHeight: 20, flex: 1 },
  checkboxOuter: { width: 18, height: 18, borderRadius: 4, borderWidth: 1.5, justifyContent: 'center', alignItems: 'center', marginRight: 12, flexShrink: 0 },
  checkboxOuterSelected: { backgroundColor: '#FDCB02' },
  checkMark: { color: '#18181B', fontSize: 11, fontWeight: '800' },

  // Unified Picker Modal
  pickerModalCard: { width: '100%', maxWidth: 440, maxHeight: '80%', borderRadius: 18, borderWidth: 1, overflow: 'hidden' },
  pickerHeader: { paddingVertical: 16, paddingHorizontal: 20, borderBottomWidth: 1, alignItems: 'center' },
  pickerHeaderTxt: { fontFamily: FONT_SANS, fontSize: 16, fontWeight: '600', textAlign: 'center' },
  pickerHeaderSub: { fontFamily: FONT_SANS, fontSize: 12, marginTop: 3 },
  pickerSearchWrap: { paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1 },
  pickerSearchBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, height: 38 },
  pickerSearchInput: { fontFamily: FONT_SANS, flex: 1, fontSize: 13.5, height: '100%', ...webNoOutline },
  pickerScroll: { maxHeight: 380 },
  pickerEmptyWrap: { paddingVertical: 32, alignItems: 'center' },
  pickerEmptyTxt: { fontFamily: FONT_SANS, fontSize: 13.5 },
  pickerOptionBtn: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, paddingHorizontal: 20, borderBottomWidth: 1 },
  pickerOptionTxt: { fontFamily: FONT_SANS, fontSize: 14.5, flex: 1 },
  pickerOptionCheck: { fontSize: 15, fontWeight: '700', marginLeft: 8 },
  pickerFooterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8, paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1 },
  pickerCancelBtn: { paddingVertical: 14, alignItems: 'center', borderTopWidth: 1 },
  pickerCancelBtnTxt: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600' },

  // Attachments Dropzone
  uploadDropzone: { width: '100%', borderWidth: 1, borderStyle: 'dashed', borderRadius: 14, paddingVertical: 32, paddingHorizontal: 20, alignItems: 'center' },
  uploadDropzoneTitle: { fontFamily: FONT_SANS, fontSize: 16, fontWeight: '600', marginBottom: 6, textAlign: 'center' },
  uploadDropzoneSub: { fontFamily: FONT_SANS, fontSize: 13, textAlign: 'center', marginBottom: 18 },
  uploadActionBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, paddingVertical: 10, paddingHorizontal: 20, borderRadius: 999 },
  uploadActionTxt: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600' },
  fileListWrapper: { marginTop: 22, gap: 8 },
  fileListHeading: { fontFamily: FONT_SANS, fontSize: 12.5, fontWeight: '500', marginBottom: 4 },
  fileItemRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10, borderWidth: 1 },
  fileItemTxt: { fontFamily: FONT_SANS, flex: 1, fontSize: 13.5 },
  fileRemoveBtn: { padding: 4 },

  // Step 2: Responsive Invite Hall
  inviteScrollContent: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 64 },
  inviteScrollContentWide: { paddingHorizontal: 32, paddingTop: 30 },
  inviteContainer: { width: '100%', maxWidth: 1160, alignSelf: 'center', flexDirection: 'column', gap: 24 },
  inviteContainerSplit: { flexDirection: 'row', alignItems: 'flex-start', gap: 28 },
  sidebar: { width: '100%', borderRadius: 16, borderWidth: 1, padding: 22 },
  sidebarSplit: { width: 320, flexShrink: 0 },
  sidebarHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  statusTag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1 },
  statusTagTxt: { fontFamily: FONT_SANS, fontSize: 10.5, fontWeight: '700', letterSpacing: 0.4 },
  moreBtn: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  moreBtnTxt: { fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  sidebarTitle: { fontFamily: FONT_SANS, fontSize: 20, fontWeight: '600', letterSpacing: -0.35, lineHeight: 26 },
  sidebarCategory: { fontFamily: FONT_SANS, fontSize: 13, marginTop: 6 },
  sidebarDivider: { height: 1, width: '100%', marginVertical: 18 },
  sidebarMetaList: { gap: 14 },
  sidebarMetaBlock: { gap: 2 },
  sidebarMetaLabel: { fontFamily: FONT_SANS, fontSize: 12 },
  sidebarMetaVal: { fontFamily: FONT_SANS, fontSize: 14.5, fontWeight: '600' },
  progressHeading: { fontFamily: FONT_SANS, fontSize: 15, fontWeight: '600', marginBottom: 14 },
  progressItem: { flexDirection: 'row', alignItems: 'center' },
  progressDot: { width: 18, height: 18, borderRadius: 9, justifyContent: 'center', alignItems: 'center' },
  progressDotInner: { width: 6, height: 6, borderRadius: 3 },
  progressTxt: { fontFamily: FONT_SANS, marginLeft: 12, fontSize: 13.5 },
  progressLine: { width: 2, height: 20, marginLeft: 8, marginVertical: 2 },

  mainArea: { flex: 1, minWidth: 0 },
  tabsHeader: { flexDirection: 'row', borderBottomWidth: 1 },
  tabItem: { paddingVertical: 12, marginRight: 26, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabTxt: { fontFamily: FONT_SANS, fontSize: 14.5, fontWeight: '400' },
  infoBanner: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 16, borderRadius: 12, borderWidth: 1, marginBottom: 18 },
  infoBannerTitle: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600', marginBottom: 2 },
  infoBannerSub: { fontFamily: FONT_SANS, fontSize: 13 },
  matchCountTxt: { fontFamily: FONT_SANS, fontSize: 13.5, marginBottom: 14 },

  flCard: { borderRadius: 14, padding: 20, borderWidth: 1 },
  flHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 16 },
  flIdentity: { flexDirection: 'row', alignItems: 'center', flex: 1, minWidth: 220, gap: 14 },
  flLogo: { width: 48, height: 48, borderRadius: 10 },
  flNameRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 3 },
  flName: { fontFamily: FONT_SANS, fontSize: 15.5, fontWeight: '600', letterSpacing: -0.2 },
  flMiniBadge: { paddingHorizontal: 8, paddingVertical: 2.5, borderRadius: 999 },
  flMiniBadgeTxt: { fontFamily: FONT_SANS, fontSize: 10.5, fontWeight: '600' },
  flMeta: { fontFamily: FONT_SANS, fontSize: 12.5, lineHeight: 18 },
  flSendBtn: { backgroundColor: '#FDCB02', paddingVertical: 9, paddingHorizontal: 18, borderRadius: 999, flexShrink: 0 },
  flSendBtnTxt: { fontFamily: FONT_SANS, color: '#18181B', fontSize: 13, fontWeight: '600' },
  flTeamRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  flMember: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, paddingLeft: 6, paddingRight: 12, borderRadius: 999, borderWidth: 1 },
  flAvatar: { width: 28, height: 28, borderRadius: 14 },
  flMemberName: { fontFamily: FONT_SANS, fontSize: 12.5, fontWeight: '600' },
  flMemberRole: { fontFamily: FONT_SANS, fontSize: 11 },
  flTagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 14 },
  flTag: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  flTagTxt: { fontFamily: FONT_SANS, fontSize: 12 },
  flPortfolioRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  flPortfolioImg: { flex: 1, height: 118, borderRadius: 10 },
  flFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, paddingTop: 12, borderTopWidth: 1 },
  flResponsiveTxt: { fontFamily: FONT_SANS, fontSize: 12.5, fontWeight: '500' },
  flPrice: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600' },

  emptyOffersBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: 68, paddingHorizontal: 20 },
  emptyOffersTitle: { fontFamily: FONT_SANS, fontSize: 18, fontWeight: '600', marginBottom: 6 },
  emptyOffersSub: { fontFamily: FONT_SANS, fontSize: 14, textAlign: 'center', lineHeight: 20, maxWidth: 360 },

  actionMenuCard: { width: '100%', maxWidth: 320, borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  actionMenuItem: { paddingVertical: 15, paddingHorizontal: 20, borderBottomWidth: 1 },
  actionMenuCancel: { paddingVertical: 14, paddingHorizontal: 20 },
  actionMenuTxt: { fontFamily: FONT_SANS, fontSize: 14.5, fontWeight: '500' },
});