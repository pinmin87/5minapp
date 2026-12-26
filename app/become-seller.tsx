// app/become-seller.tsx (Provider Onboarding Mode via ?onboarding=1 with Skip & Save-to-Home + Removed Duplicate Preview Button + Simplified 5-Field Service Info + Required Short Headline + Fixed service_hours Upsert Bug + Compact Save Pill + Collapsible Area Selector)
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { supabase } from '../lib/supabase';
import { useTheme } from '../theme';

const POPULAR_LANGS = ['English', 'Mandarin', 'Malay'];
const OTHER_LANGS = ['Tamil', 'Hindi', 'Indonesian', 'Japanese', 'Korean', 'Thai', 'Vietnamese', 'Arabic', 'French', 'German', 'Spanish'];
const ALLOWED_COUNTRIES = ['Malaysia', 'Singapore'];

const WORKING_DAYS_OPTIONS = [
  'Mon – Fri',
  'Mon – Sat',
  'Daily (Mon – Sun)',
  'Weekends Only',
  '24/7 Emergency',
];

const START_TIME_OPTIONS = [
  '7:00 AM',
  '7:30 AM',
  '8:00 AM',
  '8:30 AM',
  '9:00 AM',
  '9:30 AM',
  '10:00 AM',
  '10:30 AM',
  '11:00 AM',
  '12:00 PM',
  '1:00 PM',
  '2:00 PM',
  '6:00 PM',
];

const END_TIME_OPTIONS = [
  '1:00 PM',
  '2:00 PM',
  '3:00 PM',
  '4:00 PM',
  '5:00 PM',
  '5:30 PM',
  '6:00 PM',
  '6:30 PM',
  '7:00 PM',
  '8:00 PM',
  '9:00 PM',
  '10:00 PM',
  '11:00 PM',
  '12:00 AM',
];

const EXPERIENCE_OPTIONS = [
  'Less than 1 year',
  '1 – 3 years',
  '3 – 5 years',
  '5 – 10 years',
  '10+ years',
];

const SOCIAL_PLATFORM_OPTIONS = ['Website', 'Facebook', 'Instagram', 'TikTok'] as const;
type SocialPlatformType = (typeof SOCIAL_PLATFORM_OPTIONS)[number];

interface SocialLinkEntry {
  platform: SocialPlatformType;
  url: string;
}

const inferPlatformFromUrl = (url: string): SocialPlatformType => {
  const lower = url.toLowerCase();
  if (lower.includes('facebook.com') || lower.includes('fb.com')) return 'Facebook';
  if (lower.includes('instagram.com') || lower.includes('instagr.am')) return 'Instagram';
  if (lower.includes('tiktok.com')) return 'TikTok';
  return 'Website';
};

const getPlaceholderForPlatform = (platform: SocialPlatformType): string => {
  switch (platform) {
    case 'Facebook':
      return 'https://facebook.com/yourpage';
    case 'Instagram':
      return 'https://instagram.com/yourpage';
    case 'TikTok':
      return 'https://tiktok.com/@yourpage';
    default:
      return 'https://yourwebsite.com';
  }
};

const MAX_SUB_SUB_CATEGORIES = 10;

// Complete 3-Level Category Hierarchy (Service Category -> Service Type -> Specific Services)
const CATEGORY_HIERARCHY: Record<string, Record<string, string[]>> = {
  'Home Services & Cleaning': {
    'House Cleaning': [
      'Regular House Cleaning',
      'Deep Cleaning',
      'Move-In / Move-Out Cleaning',
      'Post-Renovation Cleaning',
      'Kitchen Cleaning',
      'Bathroom Cleaning',
    ],
    'Air Conditioning': [
      'General Aircond Servicing',
      'Chemical Cleaning',
      'Aircond Repair',
      'Aircond Installation',
      'Gas Refill',
    ],
    'Plumbing': [
      'Pipe Repair',
      'Water Leakage Repair',
      'Toilet Repair',
      'Water Heater Installation',
      'Water Pump Repair',
    ],
    'Electrical': [
      'Electrical Wiring',
      'Lighting Installation',
      'Ceiling Fan Installation',
      'Socket Installation',
      'Electrical Repair',
    ],
    'Handyman': [
      'Furniture Assembly',
      'Door & Lock Repair',
      'Wall Mounting',
      'Minor Home Repairs',
    ],
    'Pest Control': [
      'Termite Control',
      'Cockroach Control',
      'Mosquito Control',
      'Rat Control',
      'General Pest Control',
    ],
    'Appliance Repair': [
      'Washing Machine Repair',
      'Refrigerator Repair',
      'Microwave Repair',
      'Oven Repair',
    ],
  },
  'Construction & Renovation': {
    'House Renovation': [
      'Full House Renovation',
      'Kitchen Renovation',
      'Bathroom Renovation',
      'Office Renovation',
      'Shop Renovation',
    ],
    'Painting': [
      'Interior Painting',
      'Exterior Painting',
      'Roof Painting',
      'Wall Repainting',
    ],
    'Carpentry & Cabinet': [
      'Kitchen Cabinet',
      'Wardrobe',
      'Custom Furniture',
      'Wooden Door',
    ],
    'Roofing & Waterproofing': [
      'Roof Repair',
      'Roof Replacement',
      'Roof Leakage Repair',
      'Waterproofing',
    ],
    'Flooring & Tiling': [
      'Tile Installation',
      'Vinyl Flooring',
      'Wooden Flooring',
      'Floor Polishing',
    ],
    'Ceiling & Partition': [
      'Plaster Ceiling',
      'Gypsum Board',
      'Glass Partition',
      'Office Partition',
    ],
    'Metal & Glass Works': [
      'Welding',
      'Metal Gate',
      'Window Grill',
      'Aluminium Window',
      'Glass Door',
    ],
  },
  'Automotive Services': {
    'Car Repair & Maintenance': [
      'Engine Repair',
      'General Servicing',
      'Brake Repair',
      'Battery Replacement',
      'Car Diagnostics',
    ],
    'Car Aircond': [
      'Aircond Servicing',
      'Aircond Repair',
      'Gas Refill',
    ],
    'Car Wash & Detailing': [
      'Basic Car Wash',
      'Interior Detailing',
      'Exterior Detailing',
      'Ceramic Coating',
      'Car Polishing',
    ],
    'Tyre & Wheel': [
      'Tyre Replacement',
      'Puncture Repair',
      'Wheel Alignment',
      'Wheel Balancing',
    ],
    'Car Accessories': [
      'Dashcam Installation',
      'Car Audio Installation',
      'Window Tinting',
      'Android Player Installation',
    ],
    'Roadside Assistance': [
      'Car Towing',
      'Jump Start',
      'Emergency Tyre Change',
      'Fuel Delivery',
    ],
    'Motorcycle Services': [
      'Motorcycle Repair',
      'Motorcycle Servicing',
      'Motorcycle Tyre Replacement',
    ],
  },
  'Moving & Logistics': {
    'Moving Services': [
      'House Moving',
      'Office Moving',
      'Apartment Moving',
      'International Moving',
    ],
    'Lorry & Transportation': [
      '1-Ton Lorry',
      '3-Ton Lorry',
      '5-Ton Lorry',
      '10-Ton Lorry',
      'Van Rental with Driver',
    ],
    'Delivery Services': [
      'Same-Day Delivery',
      'Furniture Delivery',
      'Parcel Delivery',
      'Document Delivery',
    ],
    'Packing Services': [
      'House Packing',
      'Office Packing',
      'Unpacking',
      'Furniture Wrapping',
    ],
    'Storage': [
      'Self Storage',
      'Warehouse Storage',
      'Furniture Storage',
    ],
  },
  'Business & Professional Services': {
    'Accounting & Bookkeeping': [
      'Bookkeeping',
      'Tax Filing',
      'Payroll',
      'Financial Reporting',
      'SST Services',
    ],
    'Company Secretarial': [
      'Company Registration',
      'SSM Registration Assistance',
      'Annual Return Filing',
      'Corporate Compliance',
    ],
    'Business Consulting': [
      'Business Strategy',
      'Business Planning',
      'Market Research',
      'Business Development',
    ],
    'Human Resources': [
      'Recruitment',
      'HR Consulting',
      'Payroll Management',
      'Employee Training',
    ],
    'Legal Services': [
      'Legal Consultation',
      'Contract Drafting',
      'Conveyancing',
      'Corporate Legal Services',
    ],
    'Insurance Services': [
      'Motor Insurance',
      'Business Insurance',
      'General Insurance',
      'Insurance Advisory',
    ],
    'Real Estate': [
      'Property Agent',
      'Property Rental',
      'Property Management',
      'Property Photography',
    ],
  },
  'IT & Digital Technology': {
    'Computer & IT Support': [
      'Computer Repair',
      'Laptop Repair',
      'Data Recovery',
      'Software Installation',
      'IT Support',
    ],
    'Networking': [
      'WiFi Installation',
      'Network Cabling',
      'Router Configuration',
      'Server Setup',
    ],
    'Website & App Development': [
      'Website Development',
      'E-Commerce Website',
      'Mobile App Development',
      'Web Application',
      'Website Maintenance',
    ],
    'Software & Automation': [
      'Business Software',
      'CRM Development',
      'Workflow Automation',
      'API Integration',
    ],
    'AI Services': [
      'AI Chatbot',
      'AI Automation',
      'AI Application Development',
      'AI Consulting',
    ],
    'Smart Home & Security Technology': [
      'CCTV Installation',
      'Smart Door Lock',
      'Smart Home Automation',
      'Alarm System',
    ],
  },
  'Design, Marketing & Creative': {
    'Graphic Design': [
      'Logo Design',
      'Business Card Design',
      'Poster Design',
      'Brochure Design',
      'Packaging Design',
      'Branding',
    ],
    'Digital Marketing': [
      'SEO',
      'Google Ads',
      'Facebook Ads',
      'TikTok Ads',
      'Social Media Marketing',
      'Email Marketing',
    ],
    'Website & UI Design': [
      'Website Design',
      'UI/UX Design',
      'E-Commerce Design',
    ],
    'Writing & Translation': [
      'Content Writing',
      'Copywriting',
      'Translation',
      'Proofreading',
      'Resume Writing',
    ],
    'Video Production': [
      'Video Editing',
      'Commercial Video',
      'Corporate Video',
      'Social Media Video',
      'Animation',
    ],
    'Photography': [
      'Product Photography',
      'Corporate Photography',
      'Portrait Photography',
      'Event Photography',
      'Drone Photography',
    ],
    'Printing & Signage': [
      'Banner Printing',
      'Sticker Printing',
      'Signboard',
      'T-Shirt Printing',
    ],
  },
  'Events & Entertainment': {
    'Event Planning': [
      'Corporate Events',
      'Birthday Parties',
      'Wedding Planning',
      'Product Launch',
    ],
    'Event Catering': [
      'Wedding Catering',
      'Buffet Catering',
      'Corporate Catering',
      'Private Chef',
    ],
    'Event Equipment Rental': [
      'Tables & Chairs',
      'Canopy',
      'Sound System',
      'Lighting System',
      'Stage Rental',
    ],
    'Entertainment': [
      'DJ',
      'Live Band',
      'Emcee',
      'Magician',
      'Party Entertainer',
    ],
    'Event Decoration': [
      'Balloon Decoration',
      'Wedding Decoration',
      'Flower Arrangement',
      'Stage Decoration',
    ],
  },
  'Education & Coaching': {
    'Academic Tuition': [
      'Primary Tuition',
      'Secondary Tuition',
      'Mathematics',
      'English',
      'Science',
      'Chinese',
    ],
    'Language Classes': [
      'English',
      'Mandarin',
      'Bahasa Melayu',
      'Japanese',
      'Korean',
    ],
    'Music Lessons': [
      'Piano',
      'Guitar',
      'Violin',
      'Drums',
      'Vocal Training',
    ],
    'Sports Coaching': [
      'Basketball',
      'Football',
      'Badminton',
      'Swimming',
      'Tennis',
    ],
    'Professional Training': [
      'Computer Training',
      'Digital Marketing Training',
      'Business Training',
      'Leadership Training',
    ],
    'Arts & Hobbies': [
      'Drawing',
      'Painting',
      'Dance',
      'Craft Classes',
    ],
  },
  'Beauty & Personal Wellness': {
    'Hair Services': [
      'Haircut',
      'Hair Coloring',
      'Hair Treatment',
      'Hair Styling',
    ],
    'Beauty Services': [
      'Facial',
      'Skincare',
      'Eyebrow Services',
      'Eyelash Extension',
      'Makeup',
    ],
    'Nail Services': [
      'Manicure',
      'Pedicure',
      'Gel Nails',
      'Nail Art',
    ],
    'Massage & Spa': [
      'Body Massage',
      'Foot Massage',
      'Spa Services',
    ],
    'Personal Styling': [
      'Personal Stylist',
      'Wardrobe Consulting',
      'Image Consulting',
    ],
  },
  'Healthcare & Caregiving': {
    'Home Nursing': [
      'Home Nursing',
      'Post-Surgery Care',
      'Elderly Nursing',
    ],
    'Caregiver': [
      'Elderly Caregiver',
      'Disabled Care Support',
      'Respite Care',
    ],
    'Physiotherapy': [
      'Sports Physiotherapy',
      'Rehabilitation',
      'Mobility Training',
    ],
    'Fitness & Nutrition': [
      'Personal Trainer',
      'Fitness Coaching',
      'Nutrition Consultation',
      'Meal Planning',
    ],
    'Childcare': [
      'Babysitting',
      'Childcare Assistance',
      'School Pickup',
    ],
  },
  'Pet Services': {
    'Pet Grooming': [
      'Dog Grooming',
      'Cat Grooming',
      'Pet Bathing',
    ],
    'Pet Sitting': [
      'Pet Boarding',
      'Pet Daycare',
      'Home Pet Sitting',
    ],
    'Pet Training': [
      'Dog Training',
      'Puppy Training',
      'Behaviour Training',
    ],
    'Pet Transportation': [
      'Pet Taxi',
      'Pet Relocation',
    ],
    'Pet Walking & Care': [
      'Dog Walking',
      'Pet Feeding',
      'Pet Photography',
    ],
  },
  'Gardening & Outdoor Services': {
    'Gardening': [
      'Lawn Mowing',
      'Tree Trimming',
      'Garden Maintenance',
      'Weed Removal',
    ],
    'Landscape': [
      'Landscape Design',
      'Garden Installation',
      'Irrigation System',
    ],
    'Outdoor Cleaning': [
      'Pressure Washing',
      'Roof Cleaning',
      'Exterior Wall Cleaning',
    ],
    'Swimming Pool': [
      'Pool Cleaning',
      'Pool Maintenance',
      'Pool Repair',
    ],
    'Solar Services': [
      'Solar Panel Cleaning',
      'Solar Panel Installation',
      'Solar System Maintenance',
    ],
  },
  'Laundry & Garment Care': {
    'Laundry': [
      'Wash & Fold',
      'Dry Cleaning',
      'Laundry Pickup & Delivery',
      'Ironing',
    ],
    'Tailoring & Alteration': [
      'Clothes Alteration',
      'Suit Alteration',
      'Dress Alteration',
      'Custom Tailoring',
    ],
    'Shoe & Bag Care': [
      'Shoe Cleaning',
      'Shoe Repair',
      'Bag Cleaning',
      'Bag Repair',
    ],
  },
  'Rental & Equipment Services': {
    'Vehicle Rental': [
      'Car Rental',
      'Van Rental',
      'Lorry Rental',
      'Motorcycle Rental',
    ],
    'Construction Equipment': [
      'Excavator Rental',
      'Scaffolding Rental',
      'Power Tools Rental',
    ],
    'Home Equipment': [
      'Cleaning Equipment',
      'Furniture Rental',
      'Appliance Rental',
    ],
    'Event Equipment': [
      'Tables & Chairs',
      'Canopy',
      'Sound & Lighting',
    ],
    'Space Rental': [
      'Meeting Room',
      'Event Space',
      'Studio Rental',
      'Storage Space',
    ],
  },
};

const SERVICE_CATEGORIES = Object.keys(CATEGORY_HIERARCHY);

const OFFICIAL_LICENSE_TYPES: Record<'Malaysia' | 'Singapore', string[]> = {
  Malaysia: [
    'SSM Business Registration',
    'CIDB Contractor License',
    'Suruhanjaya Tenaga (Electrician / Gas License)',
    'SPAN (Plumbing / Water Permit)',
    'Local Council License (DBKL / MBJB / MBPJ)',
    'Other Trade Certificate',
  ],
  Singapore: [
    'ACRA Business Registration (UEN)',
    'BCA Registered Contractor',
    'EMA Licensed Electrician / Gas Worker',
    'PUB Licensed Plumber',
    'NEA Cleaning / Pest Control License',
    'Other Trade Certificate',
  ],
};

export const MALAYSIA_LOCATIONS: Record<string, string[]> = {
  'Johor': [
    'Johor Bahru City Centre (JB)',
    'Taman Pelangi / Sentosa',
    'Taman Century / KSL',
    'Taman Abad / Kebun Teh',
    'Larkin',
    'Tampoi',
    'Danga Bay',
    'Permas Jaya / Stulang',
    'Mount Austin',
    'Taman Molek',
    'Taman Johor Jaya',
    'Taman Gaya / Pelangi Indah',
    'Setia Tropika',
    "Bandar Dato' Onn",
    'Adda Heights',
    'Desa Tebrau',
    'Ulu Tiram',
    'Skudai',
    'Taman Universiti',
    'Mutiara Rini',
    'Taman Ungku Tun Aminah (TUTA)',
    'Sutera Utama',
    'Taman Impian Emas',
    'Bukit Indah',
    'Nusa Bestari',
    'Horizon Hills',
    'Iskandar Puteri / Nusajaya',
    'Eco Botanic',
    'Gelang Patah',
    'Pulai / Kangkar Pulai',
    'Pasir Gudang',
    'Masai',
    'Bandar Seri Alam',
    'Kota Masai',
    'Plentong',
    'Senai',
    'Kulai',
    'Saleng',
    'Pekan Nanas',
    'Pontian',
    'Simpang Renggam',
    'Kluang',
    'Ayer Hitam / Yong Peng',
    'Batu Pahat',
    'Parit Raja',
    'Muar',
    'Tangkak',
    'Segamat',
    'Kota Tinggi',
    'Desaru / Pengerang',
    'Mersing',
  ],
  'Kuala Lumpur': ['KLCC / Bukit Bintang', 'Cheras', 'Kepong', 'Mont Kiara / Sri Hartamas', 'Bangsar / Mid Valley', 'Setapak / Wangsa Maju', 'Sentul', 'Seputeh / Old Klang Road', 'Taman Tun Dr Ismail (TTDI)', 'Bukit Jalil / Sri Petaling'],
  'Selangor': ['Petaling Jaya (PJ)', 'Subang Jaya / USJ', 'Shah Alam', 'Puchong', 'Klang', 'Kajang', 'Cheras Selangor', 'Seri Kembangan', 'Cyberjaya', 'Sepang', 'Ampang', 'Damansara / Kota Damansara', 'Rawang', 'Sungai Buloh', 'Bangi'],
  'Penang': ['George Town', 'Bayan Lepas', 'Gelugor', 'Tanjung Tokong / Tanjung Bungah', 'Air Itam', 'Butterworth', 'Bukit Mertajam', 'Batu Kawan', 'Nibong Tebal', 'Kepala Batas'],
  'Melaka': ['Melaka City', 'Ayer Keroh', 'Batu Berendam', 'Cheng', 'Alor Gajah', 'Jasin', 'Klebang'],
  'Negeri Sembilan': ['Seremban', 'Nilai', 'Port Dickson', 'Senawang', 'Bahau', 'Tampin'],
  'Perak': ['Ipoh', 'Taiping', 'Sitiawan / Manjung', 'Teluk Intan', 'Kampar', 'Batu Gajah', 'Sungai Siput'],
  'Pahang': ['Kuantan', 'Bentong / Genting', 'Temerloh', 'Cameron Highlands', 'Raub', 'Pekan'],
  'Kedah': ['Alor Setar', 'Sungai Petani', 'Kulim', 'Langkawi', 'Jitra'],
  'Kelantan': ['Kota Bharu', 'Pasir Mas', 'Tanah Merah', 'Tumpat'],
  'Terengganu': ['Kuala Terengganu', 'Kemaman', 'Dungun', 'Besut'],
  'Perlis': ['Kangar', 'Arau', 'Padang Besar'],
  'Putrajaya': ['All Putrajaya Precincts'],
  'Sabah': ['Kota Kinabalu', 'Sandakan', 'Tawau', 'Lahad Datu', 'Penampang', 'Keningau'],
  'Sarawak': ['Kuching', 'Miri', 'Sibu', 'Bintulu', 'Kota Samarahan'],
  'All Malaysia': ['Nationwide / Remote Service'],
};

export const SINGAPORE_LOCATIONS: Record<string, string[]> = {
  'Central Region': ['Orchard / Somerset', 'Bugis / City Hall', 'Tanjong Pagar / Raffles', 'Novena / Toa Payoh', 'Bishan / Ang Mo Kio', 'Bukit Merah / Tiong Bahru', 'Queenstown / Holland Village', 'Geylang / Kallang'],
  'East Region': ['Tampines', 'Bedok', 'Pasir Ris', 'Paya Lebar / Eunos', 'Changi / Simei', 'Marine Parade / Katong'],
  'North-East Region': ['Sengkang', 'Punggol', 'Hougang', 'Serangoon', 'Seletar'],
  'North Region': ['Woodlands', 'Yishun', 'Sembawang', 'Admiralty / Marsiling'],
  'West Region': ['Jurong East / Jurong West', 'Clementi', 'Bukit Batok', 'Choa Chu Kang', 'Bukit Panjang', 'Boon Lay / Pioneer'],
  'All Singapore': ['Islandwide / Remote Service'],
};

const PROFILE_CACHE_KEY = '5min_provider_profile_cache_v5';
const g = global as any;
if (!g.CatDoesStore) g.CatDoesStore = {};

const readCachedProfile = () => {
  if (g.CatDoesStore[PROFILE_CACHE_KEY]) return g.CatDoesStore[PROFILE_CACHE_KEY];
  if (Platform.OS === 'web') {
    try {
      const raw = window.localStorage.getItem(PROFILE_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        g.CatDoesStore[PROFILE_CACHE_KEY] = parsed;
        return parsed;
      }
    } catch {}
  }
  return null;
};

const writeCachedProfile = (data: any) => {
  g.CatDoesStore[PROFILE_CACHE_KEY] = data;
  if (Platform.OS === 'web') {
    try {
      window.localStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(data));
    } catch {}
  }
};

const parseJsonArray = (val: any): string[] => {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((v) => String(v || '').trim()).filter(Boolean);
  const str = String(val).trim();
  if (!str) return [];
  if (str.startsWith('[')) {
    try {
      const parsed = JSON.parse(str);
      if (Array.isArray(parsed)) return parsed.map((v) => String(v || '').trim()).filter(Boolean);
    } catch {}
  }
  return str.split(',').map((s) => s.trim()).filter(Boolean);
};

export interface RejectedPhotoItem {
  url: string;
  reason: string;
  dismissed?: boolean;
}

export const parsePortfolioBuckets = (profile: any): {
  approved: string[];
  pending: string[];
  rejected: RejectedPhotoItem[];
  archivedRejected: RejectedPhotoItem[];
} => {
  const rawList = parseJsonArray(profile?.portfolio_images);
  const approved: string[] = [];
  const pending: string[] = [];
  const rejected: RejectedPhotoItem[] = [];
  const archivedRejected: RejectedPhotoItem[] = [];
  let hasExplicitTags = false;

  rawList.forEach((entry) => {
    if (entry.startsWith('pending::')) {
      hasExplicitTags = true;
      const url = entry.slice('pending::'.length).trim();
      if (url) pending.push(url);
    } else if (entry.startsWith('archived_rejected::')) {
      hasExplicitTags = true;
      const rest = entry.slice('archived_rejected::'.length);
      const sepIdx = rest.indexOf('::');
      if (sepIdx !== -1) {
        const reason = decodeURIComponent(rest.slice(0, sepIdx));
        const url = rest.slice(sepIdx + 2).trim();
        if (url) archivedRejected.push({ url, reason: reason || 'Rejected by Admin', dismissed: true });
      }
    } else if (entry.startsWith('rejected::')) {
      hasExplicitTags = true;
      const rest = entry.slice('rejected::'.length);
      const sepIdx = rest.indexOf('::');
      if (sepIdx !== -1) {
        const reason = decodeURIComponent(rest.slice(0, sepIdx));
        const url = rest.slice(sepIdx + 2).trim();
        if (url) rejected.push({ url, reason: reason || 'Rejected by Admin', dismissed: false });
      }
    } else if (entry.startsWith('approved::')) {
      hasExplicitTags = true;
      const url = entry.slice('approved::'.length).trim();
      if (url) approved.push(url);
    } else {
      if (profile?.portfolio_verified || hasExplicitTags) {
        approved.push(entry);
      } else {
        pending.push(entry);
      }
    }
  });

  if (!profile?.portfolio_verified && !hasExplicitTags && rawList.length > 0) {
    if (profile?.portfolio_reject_reason) {
      return {
        approved: [],
        pending: [],
        rejected: rawList.map((u) => ({ url: u, reason: profile.portfolio_reject_reason, dismissed: false })),
        archivedRejected: [],
      };
    }
    return { approved: [], pending: rawList, rejected: [], archivedRejected: [] };
  }

  return { approved, pending, rejected, archivedRejected };
};

export const serializePortfolioBuckets = (
  approved: string[],
  pending: string[],
  rejected: RejectedPhotoItem[],
  archivedRejected: RejectedPhotoItem[] = []
): string[] => {
  const cleanApproved = Array.from(new Set(approved.map((u) => u.trim()).filter(Boolean)));
  const approvedSet = new Set(cleanApproved);

  const cleanPending = Array.from(
    new Set(pending.map((u) => u.trim()).filter((u) => u && !approvedSet.has(u)))
  );
  const pendingSet = new Set(cleanPending);

  const cleanRejected = rejected.filter(
    (r) => r.url && !approvedSet.has(r.url) && !pendingSet.has(r.url)
  );
  const activeRejectedSet = new Set(cleanRejected.map((r) => r.url));

  const cleanArchived = archivedRejected.filter(
    (r) =>
      r.url &&
      !approvedSet.has(r.url) &&
      !pendingSet.has(r.url) &&
      !activeRejectedSet.has(r.url)
  );

  return [
    ...cleanApproved,
    ...cleanPending.map((u) => `pending::${u}`),
    ...cleanRejected.map(
      (r) => `rejected::${encodeURIComponent(r.reason || 'Rejected by Admin')}::${r.url}`
    ),
    ...cleanArchived.map(
      (r) => `archived_rejected::${encodeURIComponent(r.reason || 'Rejected by Admin')}::${r.url}`
    ),
  ];
};

const parseLinksList = (val: any): string[] => {
  if (!val) return [''];
  if (Array.isArray(val)) {
    const cleaned = val.map((s) => String(s || '').trim()).filter(Boolean);
    return cleaned.length > 0 ? cleaned : [''];
  }
  const str = String(val).trim();
  if (!str) return [''];
  if (str.startsWith('[')) {
    try {
      const arr = JSON.parse(str);
      if (Array.isArray(arr)) {
        const cleaned = arr.map((s) => String(s || '').trim()).filter(Boolean);
        return cleaned.length > 0 ? cleaned : [''];
      }
    } catch {}
  }
  const split = str.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
  return split.length > 0 ? split : [''];
};

const parseSocialLinkEntries = (val: any): SocialLinkEntry[] => {
  const urls = parseLinksList(val);
  return urls.map((u) => ({
    platform: u ? inferPlatformFromUrl(u) : 'Website',
    url: u,
  }));
};

const optimizeImageAsset = async (asset: ImagePicker.ImagePickerAsset, maxWidth = 800): Promise<Blob> => {
  if (Platform.OS === 'web') {
    const webFile = (asset as any).file as File | undefined;
    let objectUrl: string | null = null;
    try {
      const srcUri = webFile ? (objectUrl = URL.createObjectURL(webFile)) : asset.uri;
      const compressedBlob: Blob | null = await new Promise((resolve) => {
        const img = new (window as any).Image();
        img.onload = () => {
          try {
            let targetW = img.width || maxWidth;
            let targetH = img.height || Math.round(maxWidth * 0.75);
            if (targetW > maxWidth) {
              targetH = Math.round((targetH * maxWidth) / targetW);
              targetW = maxWidth;
            }
            const canvas = document.createElement('canvas');
            canvas.width = targetW;
            canvas.height = targetH;
            const ctx = canvas.getContext('2d');
            if (!ctx) return resolve(null);
            ctx.drawImage(img, 0, 0, targetW, targetH);
            canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.75);
          } catch {
            resolve(null);
          }
        };
        img.onerror = () => resolve(null);
        img.src = srcUri;
      });
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      if (compressedBlob && compressedBlob.size > 0) return compressedBlob;
      if (webFile && webFile.size > 0) return webFile;
    } catch {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      if (webFile && webFile.size > 0) return webFile;
    }
  }
  const fallbackRes = await fetch(asset.uri);
  return await fallbackRes.blob();
};

export default function BecomeSellerScreen() {
  const navigation = useNavigation();
  const { onboarding } = useLocalSearchParams<{ onboarding?: string }>();
  const isOnboarding = onboarding === '1';
  const postAuthHomeRoute = Platform.OS === 'web' ? '/(tabs)/search' : '/(tabs)';

  const scrollRef = useRef<ScrollView>(null);
  const { colors, isDark } = useTheme();

  const initialCached = readCachedProfile();
  // Skip stale local cache during first-time onboarding so a previous account's data never bleeds in
  const canUseInitialCache = !isOnboarding && !!initialCached;

  const [userId, setUserId] = useState<string | null>(canUseInitialCache ? initialCached?.id || null : null);
  const [loading, setLoading] = useState(false);
  const [skipping, setSkipping] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingLicense, setUploadingLicense] = useState(false);
  const [uploadingPortfolio, setUploadingPortfolio] = useState(false);
  const [initLoading, setInitLoading] = useState(!canUseInitialCache);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success' | 'pending'; text: string } | null>(null);

  const [avatarUrl, setAvatarUrl] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);

  // Section 2: Service Category (Single) -> Service Type (Multi) -> Specific Services (Multi up to 10) + Optional Other Services/Keywords
  const [primaryCategory, setPrimaryCategory] = useState(SERVICE_CATEGORIES[0]);
  const [selectedSubCats, setSelectedSubCats] = useState<string[]>([]);
  const [selectedSubSubCats, setSelectedSubSubCats] = useState<string[]>([]);
  const [skills, setSkills] = useState('');

  const [selectedLangs, setSelectedLangs] = useState<string[]>(['English']);
  const [customLang, setCustomLang] = useState('');

  const [country, setCountry] = useState<'Malaysia' | 'Singapore'>('Malaysia');
  const [serviceState, setServiceState] = useState('Johor');
  const [selectedAreas, setSelectedAreas] = useState<string[]>([]);
  const [customArea, setCustomArea] = useState('');
  const [isAreaPickerOpen, setIsAreaPickerOpen] = useState(false);
  const [areaSearch, setAreaSearch] = useState('');

  // Section 3: Short Headline (Required) & About (Required, includes service scope)
  const [title, setTitle] = useState('');
  const [about, setAbout] = useState('');

  const [workingDays, setWorkingDays] = useState('Mon – Sat');
  const [startTime, setStartTime] = useState('9:00 AM');
  const [endTime, setEndTime] = useState('6:00 PM');

  const [workExp, setWorkExp] = useState('3 – 5 years');
  const [education, setEducation] = useState('');

  const [licenseType, setLicenseType] = useState(OFFICIAL_LICENSE_TYPES.Malaysia[0]);
  const [certifications, setCertifications] = useState('');
  const [licenseDocUrl, setLicenseDocUrl] = useState('');
  const [licenseVerified, setLicenseVerified] = useState(false);
  const [licenseRejectReason, setLicenseRejectReason] = useState('');

  const [approvedImages, setApprovedImages] = useState<string[]>([]);
  const [pendingImages, setPendingImages] = useState<string[]>([]);
  const [rejectedItems, setRejectedItems] = useState<RejectedPhotoItem[]>([]);
  const [archivedRejectedItems, setArchivedRejectedItems] = useState<RejectedPhotoItem[]>([]);

  const [videoLinks, setVideoLinks] = useState<string[]>(['']);
  const [socialLinks, setSocialLinks] = useState<SocialLinkEntry[]>([
    { platform: 'Website', url: '' },
  ]);

  const [isCatOpen, setIsCatOpen] = useState(false);
  const [isLangOpen, setIsLangOpen] = useState(false);
  const [isStartTimeOpen, setIsStartTimeOpen] = useState(false);
  const [isEndTimeOpen, setIsEndTimeOpen] = useState(false);
  const [isCountryOpen, setIsCountryOpen] = useState(false);
  const [isStateOpen, setIsStateOpen] = useState(false);
  const [isLicTypeOpen, setIsLicTypeOpen] = useState(false);

  const showBanner = (type: 'error' | 'success' | 'pending', text: string) => {
    setFeedback({ type, text });
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const hydrateFromProfile = (data: any) => {
    if (!data) return;
    if (data.id) setUserId(data.id);
    setAvatarUrl(data.avatar_url || '');
    setDisplayName(data.display_name || data.full_name || '');
    setWhatsappNumber(data.whatsapp_number || '');
    setIsSubscribed(!!data.is_subscribed);

    let resolvedMainCat = SERVICE_CATEGORIES[0];
    if (data.primary_category && SERVICE_CATEGORIES.includes(data.primary_category)) {
      resolvedMainCat = data.primary_category;
      setPrimaryCategory(data.primary_category);
    }

    const subMap = CATEGORY_HIERARCHY[resolvedMainCat] || {};
    const validSubKeys = Object.keys(subMap);
    const savedSubs = parseJsonArray(data.sub_category).filter((s) => validSubKeys.includes(s));
    setSelectedSubCats(savedSubs);

    const allValidSubSubsUnderMain = new Set<string>();
    validSubKeys.forEach((sk) => {
      (subMap[sk] || []).forEach((ssk) => allValidSubSubsUnderMain.add(ssk));
    });

    const skillTokens = parseJsonArray(data.skills_and_expertise);
    const matchedFromSkills = Array.from(
      new Set(skillTokens.filter((t) => allValidSubSubsUnderMain.has(t)))
    ).slice(0, MAX_SUB_SUB_CATEGORIES);
    setSelectedSubSubCats(matchedFromSkills);

    const subSubSet = new Set(matchedFromSkills);
    const remainingExtraSkills = skillTokens.filter((t) => !subSubSet.has(t));
    setSkills(remainingExtraSkills.join(', '));

    const rawCountry = (data.country || 'Malaysia').split('·')[0].trim();
    const resolvedCountry: 'Malaysia' | 'Singapore' = rawCountry === 'Singapore' ? 'Singapore' : 'Malaysia';
    setCountry(resolvedCountry);

    const locationMap = resolvedCountry === 'Singapore' ? SINGAPORE_LOCATIONS : MALAYSIA_LOCATIONS;
    const validStates = Object.keys(locationMap);
    const resolvedState =
      data.service_state && validStates.includes(data.service_state)
        ? data.service_state
        : validStates[0];
    setServiceState(resolvedState);

    const savedAreas = parseJsonArray(data.service_areas);
    if (savedAreas.length > 0) {
      const stateList = locationMap[resolvedState] || [];
      const matched = savedAreas.filter((a) => stateList.includes(a));
      const extra = savedAreas.filter((a) => !stateList.includes(a));
      setSelectedAreas(matched);
      setCustomArea(extra.join(', '));
    } else {
      setSelectedAreas([]);
      setCustomArea('');
    }

    setTitle(data.title || '');
    // Fallback to legacy services_offered only when about is empty so older providers don't lose text
    setAbout(data.about || data.services_offered || '');

    if (data.service_hours) {
      const rawHrs = String(data.service_hours).trim();
      if (rawHrs.toLowerCase().includes('24/7')) {
        setWorkingDays('24/7 Emergency');
      } else {
        const parts = rawHrs.split('·').map((p) => p.trim());
        if (parts[0] && WORKING_DAYS_OPTIONS.includes(parts[0])) {
          setWorkingDays(parts[0]);
        }
        if (parts[1] && parts[1].includes('–')) {
          const times = parts[1].split('–').map((t) => t.trim());
          if (times[0] && START_TIME_OPTIONS.includes(times[0])) setStartTime(times[0]);
          if (times[1] && END_TIME_OPTIONS.includes(times[1])) setEndTime(times[1]);
        }
      }
    }

    if (data.work_experience) setWorkExp(data.work_experience);
    setEducation(data.education || '');
    setLicenseType(data.license_type || OFFICIAL_LICENSE_TYPES[resolvedCountry][0]);
    setCertifications(data.certifications || '');
    setLicenseDocUrl(data.license_doc_url || '');
    setLicenseVerified(!!data.is_subscribed && !!data.license_verified);
    setLicenseRejectReason(data.license_reject_reason || '');

    const buckets = parsePortfolioBuckets(data);
    setApprovedImages(buckets.approved);
    setPendingImages(buckets.pending);
    setRejectedItems(buckets.rejected);
    setArchivedRejectedItems(buckets.archivedRejected);

    setVideoLinks(parseLinksList(data.intro_video));
    setSocialLinks(parseSocialLinkEntries(data.portfolio_website));

    if (data.speak_language) {
      const splitLangs = data.speak_language.split(',').map((s: string) => s.trim()).filter(Boolean);
      const nativeMatch = splitLangs.filter((l: string) => POPULAR_LANGS.includes(l) || OTHER_LANGS.includes(l));
      const customMatch = splitLangs.filter((l: string) => !POPULAR_LANGS.includes(l) && !OTHER_LANGS.includes(l));
      setSelectedLangs(nativeMatch);
      setCustomLang(customMatch.join(', '));
    }
  };

  useEffect(() => {
    if (canUseInitialCache) {
      hydrateFromProfile(initialCached);
    }
    async function fetchProfile() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          setUserId(session.user.id);
          const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
          if (data) {
            hydrateFromProfile(data);
            writeCachedProfile(data);
          } else {
            const metaName =
              session.user.user_metadata?.full_name ||
              [session.user.user_metadata?.first_name, session.user.user_metadata?.last_name]
                .filter(Boolean)
                .join(' ')
                .trim();
            setDisplayName(metaName || session.user.email?.split('@')[0] || '');
            const metaCountry = session.user.user_metadata?.country;
            if (metaCountry === 'Singapore') {
              setCountry('Singapore');
              setServiceState(Object.keys(SINGAPORE_LOCATIONS)[0]);
              setLicenseType(OFFICIAL_LICENSE_TYPES.Singapore[0]);
            }
          }
        }
      } finally {
        setInitLoading(false);
      }
    }
    fetchProfile();
  }, []);

  const currentSubCategoryDict = CATEGORY_HIERARCHY[primaryCategory] || {};
  const availableSubCategoryKeys = Object.keys(currentSubCategoryDict);

  const locationDict = country === 'Singapore' ? SINGAPORE_LOCATIONS : MALAYSIA_LOCATIONS;
  const availableStates = Object.keys(locationDict);
  const currentStateDistricts = locationDict[serviceState] || [];
  const filteredDistricts = areaSearch.trim()
    ? currentStateDistricts.filter((area) =>
        area.toLowerCase().includes(areaSearch.trim().toLowerCase())
      )
    : currentStateDistricts;

  const finalLangPreview = [...selectedLangs, ...(customLang.trim() ? [customLang.trim()] : [])].join(', ');
  const finalAreasPreview = [
    ...selectedAreas,
    ...customArea.split(',').map((s) => s.trim()).filter(Boolean),
  ];

  const formattedServiceHours =
    workingDays === '24/7 Emergency'
      ? '24/7 Emergency Service'
      : `${workingDays} · ${startTime} – ${endTime}`;

  const totalPortfolioCount = approvedImages.length + pendingImages.length + rejectedItems.length;
  const validSocialUrls = socialLinks.map((item) => item.url.trim()).filter(Boolean);
  const validVideoLinks = videoLinks.map((v) => v.trim()).filter(Boolean);
  const hasPortfolioEvidence =
    approvedImages.length + pendingImages.length > 0 ||
    validSocialUrls.length > 0 ||
    validVideoLinks.length > 0;

  const strengthFields = [
    displayName,
    selectedSubCats.length > 0 ? 'ok' : '',
    finalLangPreview,
    title,
    finalAreasPreview.length > 0 ? 'ok' : '',
    about,
    formattedServiceHours,
    selectedSubSubCats.length > 0 || skills.trim() ? 'ok' : '',
    workExp,
    hasPortfolioEvidence ? 'ok' : '',
  ];
  const filledCount = strengthFields.filter((v) => v && v.trim() !== '').length;
  const strengthPct = Math.round((filledCount / strengthFields.length) * 100);

  // Toggle Service Type (Level 2)
  const toggleSubCategory = (subName: string) => {
    setFeedback(null);
    if (selectedSubCats.includes(subName)) {
      const nextSubs = selectedSubCats.filter((s) => s !== subName);
      setSelectedSubCats(nextSubs);

      const stillValidSet = new Set<string>();
      nextSubs.forEach((s) => {
        (currentSubCategoryDict[s] || []).forEach((item) => stillValidSet.add(item));
      });
      setSelectedSubSubCats((prev) => prev.filter((item) => stillValidSet.has(item)));
    } else {
      setSelectedSubCats([...selectedSubCats, subName]);
    }
  };

  // Toggle Specific Service (Level 3) with max cap
  const toggleSubSubCategory = (itemName: string) => {
    setFeedback(null);
    if (selectedSubSubCats.includes(itemName)) {
      setSelectedSubSubCats(selectedSubSubCats.filter((i) => i !== itemName));
      return;
    }
    if (selectedSubSubCats.length >= MAX_SUB_SUB_CATEGORIES) {
      showBanner(
        'error',
        `You can select up to ${MAX_SUB_SUB_CATEGORIES} specific services. Remove one first to add another.`
      );
      return;
    }
    setSelectedSubSubCats([...selectedSubSubCats, itemName]);
  };

  // Select All / Clear Specific Services within a Service Type group
  const toggleAllInSubGroup = (subName: string) => {
    setFeedback(null);
    const groupItems = currentSubCategoryDict[subName] || [];
    const allSelected = groupItems.every((item) => selectedSubSubCats.includes(item));

    if (allSelected) {
      const groupSet = new Set(groupItems);
      setSelectedSubSubCats(selectedSubSubCats.filter((item) => !groupSet.has(item)));
    } else {
      const merged = Array.from(new Set([...selectedSubSubCats, ...groupItems]));
      if (merged.length > MAX_SUB_SUB_CATEGORIES) {
        setSelectedSubSubCats(merged.slice(0, MAX_SUB_SUB_CATEGORIES));
        showBanner(
          'error',
          `Selected up to the maximum limit of ${MAX_SUB_SUB_CATEGORIES} specific services.`
        );
      } else {
        setSelectedSubSubCats(merged);
      }
    }
  };

  const pickAvatar = async () => {
    setFeedback(null);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.4,
    });

    if (!result.canceled) {
      setUploadingAvatar(true);
      try {
        const img = result.assets[0];
        if (img.fileSize && img.fileSize > 5 * 1024 * 1024) {
          showBanner('error', 'Logo photo must be under 5 MB.');
          setUploadingAvatar(false);
          return;
        }
        const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const fileName = `avatar_${uniqueSuffix}.jpg`;
        const blob = await optimizeImageAsset(img, 480);

        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(fileName, blob, { contentType: 'image/jpeg', upsert: true });
        if (uploadError) throw uploadError;

        const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);
        setAvatarUrl(data.publicUrl);
        showBanner('success', 'Logo photo updated!');
      } catch (err: any) {
        showBanner('error', `Upload failed: ${err.message || 'Please try again'}`);
      } finally {
        setUploadingAvatar(false);
      }
    }
  };

  const pickPortfolioPhotos = async () => {
    if (totalPortfolioCount >= 6) {
      showBanner('error', 'Max 6 photos allowed. Remove one photo first.');
      return;
    }
    setFeedback(null);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      selectionLimit: 6 - totalPortfolioCount,
      quality: 0.5,
    });

    if (!result.canceled && result.assets.length > 0) {
      setUploadingPortfolio(true);
      try {
        const allowedSlots = 6 - totalPortfolioCount;
        const selectedSlice = result.assets.slice(0, allowedSlots);
        let skippedLargeCount = 0;

        const validAssets = selectedSlice.filter((asset) => {
          if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
            skippedLargeCount++;
            return false;
          }
          return true;
        });

        const uploadedUrls: string[] = [];
        const batchSeed = Date.now();

        await Promise.all(
          validAssets.map(async (asset, idx) => {
            const randKey = Math.random().toString(36).slice(2, 9);
            const fileName = `work_${batchSeed}_${idx}_${randKey}.jpg`;
            const blob = await optimizeImageAsset(asset, 800);
            const { error: upErr } = await supabase.storage
              .from('avatars')
              .upload(fileName, blob, { contentType: 'image/jpeg', upsert: true });
            if (upErr) throw upErr;
            const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);
            if (data?.publicUrl) {
              uploadedUrls.push(data.publicUrl);
            }
          })
        );

        if (uploadedUrls.length > 0) {
          setPendingImages((prev) => [...prev, ...uploadedUrls]);
        }

        if (skippedLargeCount > 0) {
          showBanner('error', `${skippedLargeCount} photo(s) exceeded 5 MB and were skipped.`);
        } else if (uploadedUrls.length > 0) {
          showBanner(
            'pending',
            approvedImages.length > 0
              ? `⏳ ${uploadedUrls.length} new photo(s) queued for Admin review. Your ${approvedImages.length} approved photo(s) stay live!`
              : `⏳ ${uploadedUrls.length} photo(s) attached and queued for Admin approval. Tap Save below to submit.`
          );
        }
      } catch (err: any) {
        showBanner('error', `Photo upload failed: ${err.message}`);
      } finally {
        setUploadingPortfolio(false);
      }
    }
  };

  const removeApprovedPhoto = (idx: number) => {
    setApprovedImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const removePendingPhoto = (idx: number) => {
    setPendingImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const removeRejectedPhoto = async (idx: number) => {
    const target = rejectedItems[idx];
    if (!target) return;

    const nextRejected = rejectedItems.filter((_, i) => i !== idx);
    const nextArchived = [
      ...archivedRejectedItems.filter((item) => item.url !== target.url),
      { ...target, dismissed: true },
    ];

    setRejectedItems(nextRejected);
    setArchivedRejectedItems(nextArchived);

    const nextSerialized = serializePortfolioBuckets(
      approvedImages,
      pendingImages,
      nextRejected,
      nextArchived
    );

    if (initialCached && initialCached.id === userId) {
      writeCachedProfile({ ...initialCached, portfolio_images: nextSerialized });
    }

    if (userId) {
      try {
        await supabase
          .from('profiles')
          .update({ portfolio_images: nextSerialized })
          .eq('id', userId);
      } catch {}
    }
  };

  // Social & Website Link Handlers
  const updateSocialPlatformAt = (index: number, platform: SocialPlatformType) => {
    const next = [...socialLinks];
    next[index] = { ...next[index], platform };
    setSocialLinks(next);
  };

  const updateSocialUrlAt = (index: number, url: string) => {
    const next = [...socialLinks];
    const autoPlatform = url.trim().length > 6 ? inferPlatformFromUrl(url) : next[index].platform;
    next[index] = { platform: autoPlatform, url };
    setSocialLinks(next);
  };

  const addSocialLinkField = () => {
    if (socialLinks.length >= 5) return;
    const usedPlatforms = new Set(socialLinks.map((s) => s.platform));
    const nextDefault =
      SOCIAL_PLATFORM_OPTIONS.find((p) => !usedPlatforms.has(p)) || 'Website';
    setSocialLinks([...socialLinks, { platform: nextDefault, url: '' }]);
  };

  const removeSocialLinkField = (index: number) => {
    if (socialLinks.length <= 1) {
      setSocialLinks([{ platform: 'Website', url: '' }]);
      return;
    }
    setSocialLinks(socialLinks.filter((_, i) => i !== index));
  };

  // Portfolio (Video) Handlers
  const updateVideoLinkAt = (index: number, value: string) => {
    const next = [...videoLinks];
    next[index] = value;
    setVideoLinks(next);
  };

  const addVideoLinkField = () => {
    if (videoLinks.length >= 5) return;
    setVideoLinks([...videoLinks, '']);
  };

  const removeVideoLinkField = (index: number) => {
    if (videoLinks.length <= 1) {
      setVideoLinks(['']);
      return;
    }
    setVideoLinks(videoLinks.filter((_, i) => i !== index));
  };

  const pickLicenseDoc = async () => {
    setFeedback(null);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 0.5,
    });

    if (!result.canceled) {
      setUploadingLicense(true);
      try {
        const img = result.assets[0];
        if (img.fileSize && img.fileSize > 5 * 1024 * 1024) {
          showBanner('error', 'License photo must be under 5 MB.');
          setUploadingLicense(false);
          return;
        }
        const randKey = Math.random().toString(36).slice(2, 9);
        const fileName = `license_${Date.now()}_${randKey}.jpg`;
        const blob = await optimizeImageAsset(img, 960);

        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(fileName, blob, { contentType: 'image/jpeg', upsert: true });
        if (uploadError) throw uploadError;

        const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);
        setLicenseDocUrl(data.publicUrl);
        setLicenseVerified(false);
        setLicenseRejectReason('');
        showBanner(
          'pending',
          isSubscribed
            ? '⏳ License photo attached and queued for Admin verification. Tap Save below to submit.'
            : '⏳ License photo saved. Subscribe in Pro Subscription to submit for official verification.'
        );
      } catch (err: any) {
        showBanner('error', `Upload failed: ${err.message}`);
      } finally {
        setUploadingLicense(false);
      }
    }
  };

  const toggleLanguage = (lang: string) => {
    if (selectedLangs.includes(lang)) {
      setSelectedLangs(selectedLangs.filter((l) => l !== lang));
    } else {
      setSelectedLangs([...selectedLangs, lang]);
    }
  };

  const toggleDistrict = (area: string) => {
    if (selectedAreas.includes(area)) {
      setSelectedAreas(selectedAreas.filter((a) => a !== area));
    } else {
      setSelectedAreas([...selectedAreas, area]);
    }
  };

  const selectAllDistrictsInState = () => {
    if (selectedAreas.length === currentStateDistricts.length) {
      setSelectedAreas([]);
    } else {
      setSelectedAreas([...currentStateDistricts]);
    }
  };

  const handleSkipOnboarding = async () => {
    if (skipping || loading) return;
    setSkipping(true);
    try {
      await supabase.auth.updateUser({
        data: { provider_onboarding_done: true },
      });
    } catch {}
    try {
      g.CatDoesStore?.setRole?.('seller');
    } catch {}
    router.replace(postAuthHomeRoute as any);
  };

  const handleSubmit = async () => {
    setFeedback(null);
    if (!displayName.trim()) {
      showBanner('error', 'Please enter your Name or Company Name.');
      return;
    }

    const finalLangs = [...selectedLangs];
    if (customLang.trim()) finalLangs.push(customLang.trim());
    if (finalLangs.length === 0) {
      showBanner('error', 'Please choose at least one language.');
      return;
    }

    if (selectedSubCats.length === 0) {
      showBanner('error', `Please select at least one Service Type under ${primaryCategory}.`);
      return;
    }

    if (selectedSubSubCats.length === 0) {
      showBanner('error', 'Please select at least one Specific Service.');
      return;
    }

    if (!title.trim()) {
      showBanner('error', 'Please enter a Short Headline (shown directly on your search card).');
      return;
    }

    if (!about.trim()) {
      showBanner('error', `Please fill in About ${displayName.trim() || 'your business'}.`);
      return;
    }

    if (finalAreasPreview.length === 0) {
      showBanner('error', `Please select at least one area in ${serviceState}.`);
      return;
    }

    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Please sign in first.');

      let cleanWa = whatsappNumber.replace(/[^0-9]/g, '');
      if (cleanWa.startsWith('600')) cleanWa = '60' + cleanWa.slice(3);
      else if (cleanWa.startsWith('01')) cleanWa = '60' + cleanWa.slice(1);
      else if (cleanWa.startsWith('650')) cleanWa = '65' + cleanWa.slice(3);

      const formattedCountrySummary = `${country} · ${serviceState} (${finalAreasPreview.slice(0, 3).join(', ')}${finalAreasPreview.length > 3 ? ` +${finalAreasPreview.length - 3}` : ''})`;
      const serializedLinks =
        validSocialUrls.length > 1 ? JSON.stringify(validSocialUrls) : (validSocialUrls[0] || '');
      const serializedVideos =
        validVideoLinks.length > 1 ? JSON.stringify(validVideoLinks) : (validVideoLinks[0] || '');

      const serializedPortfolio = serializePortfolioBuckets(
        approvedImages,
        pendingImages,
        rejectedItems,
        archivedRejectedItems
      );
      const hasAnyApproved = approvedImages.length > 0;

      const manualSkillTokens = skills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const combinedSkillsString = Array.from(
        new Set([...selectedSubSubCats, ...manualSkillTokens])
      ).join(', ');

      // Strictly matches real public.profiles columns (removed non-existent sub_sub_categories so service_hours saves reliably)
      const baseUpdates: Record<string, any> = {
        id: session.user.id,
        avatar_url: avatarUrl,
        display_name: displayName.trim(),
        full_name: displayName.trim(),
        whatsapp_number: cleanWa,
        primary_category: primaryCategory,
        sub_category: selectedSubCats.join(', '),
        speak_language: finalLangs.join(', '),
        title: title.trim(),
        country: formattedCountrySummary,
        service_state: serviceState,
        service_areas: finalAreasPreview,
        about: about.trim(),
        service_hours: formattedServiceHours,
        skills_and_expertise: combinedSkillsString,
        work_experience: workExp,
        education: education.trim(),
        license_type: licenseType,
        certifications: certifications.trim(),
        license_doc_url: licenseDocUrl.trim(),
        license_verified: isSubscribed ? licenseVerified : false,
        portfolio_images: serializedPortfolio,
        portfolio_verified: hasAnyApproved,
        intro_video: serializedVideos,
        portfolio_website: serializedLinks,
        is_seller: true,
      };

      const { error } = await supabase.from('profiles').upsert(baseUpdates);
      if (error) throw error;

      const sameUserCache = initialCached && initialCached.id === session.user.id ? initialCached : {};
      writeCachedProfile({ ...sameUserCache, ...baseUpdates });

      if (isOnboarding) {
        try {
          await supabase.auth.updateUser({
            data: { provider_onboarding_done: true },
          });
        } catch {}
        try {
          g.CatDoesStore?.setRole?.('seller');
        } catch {}
        setLoading(false);
        router.replace(postAuthHomeRoute as any);
      } else {
        setLoading(false);
        router.push({ pathname: '/public-profile', params: { id: session.user.id } });
      }
    } catch (err: any) {
      showBanner('error', `Save failed: ${err.message}`);
      setLoading(false);
    }
  };

  const handleSafeBack = () => {
    if (navigation.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/two');
    }
  };

  const hairline = isDark ? colors.border : '#EFEFEF';
  const primaryText = isDark ? colors.text : '#222325';
  const secondaryText = isDark ? colors.textSecondary : '#62646A';
  const providerLabelName = displayName.trim() || 'Provider';

  const inputThemedStyle = [
    styles.input,
    {
      backgroundColor: isDark ? colors.surfaceElevated : '#F8FAFC',
      borderColor: colors.borderStrong,
      color: primaryText,
    },
  ];

  const triggerThemedStyle = [
    styles.dropdownTrigger,
    {
      backgroundColor: isDark ? colors.surfaceElevated : '#F8FAFC',
      borderColor: colors.borderStrong,
    },
  ];

  const menuBoxThemedStyle = [
    styles.dropdownMenuBox,
    {
      backgroundColor: colors.surfaceElevated,
      borderColor: colors.borderStrong,
    },
  ];

  if (initLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bg }]}>
        <ActivityIndicator size="large" color={colors.brand} />
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? colors.bg : '#F7F7F7' }]}>
      <View
        style={[
          styles.header,
          {
            backgroundColor: isDark ? colors.surface : '#FFFFFF',
            borderBottomColor: hairline,
          },
        ]}
      >
        {isOnboarding ? (
          <View style={{ minWidth: 86 }} />
        ) : (
          <TouchableOpacity onPress={handleSafeBack} style={styles.backBtn}>
            <Text style={[styles.backTxt, { color: secondaryText }]}>← Back</Text>
          </TouchableOpacity>
        )}

        <Text style={[styles.headerTitle, { color: primaryText }]} numberOfLines={1}>
          {isOnboarding ? 'Set Up Provider Profile' : 'Service Provider Profile'}
        </Text>

        {isOnboarding ? (
          <TouchableOpacity
            onPress={handleSkipOnboarding}
            disabled={skipping || loading}
            style={styles.skipHeaderBtn}
          >
            {skipping ? (
              <ActivityIndicator size="small" color={secondaryText} />
            ) : (
              <Text style={[styles.skipHeaderTxt, { color: secondaryText }]}>Skip for now</Text>
            )}
          </TouchableOpacity>
        ) : (
          <View style={{ width: 60 }} />
        )}
      </View>

      <ScrollView ref={scrollRef} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.fullWidthWrapper}>
          {isOnboarding && (
            <View
              style={[
                styles.onboardingBanner,
                {
                  backgroundColor: isDark ? '#242117' : '#FFFDF2',
                  borderColor: '#FDCB02',
                },
              ]}
            >
              <Text style={[styles.onboardingTitle, { color: primaryText }]}>
                Welcome to 5minute! Complete your key details
              </Text>
              <Text style={[styles.onboardingSub, { color: secondaryText }]}>
                Fill in the required fields marked with * (Name, Category, Headline, About &amp; Service Areas) so buyers can find you — or tap &quot;Skip for now&quot; to browse first and finish anytime in your Profile.
              </Text>
            </View>
          )}

          {feedback && (
            <View
              style={{
                backgroundColor:
                  feedback.type === 'success'
                    ? colors.successSoft
                    : feedback.type === 'pending'
                    ? colors.brandSoft
                    : colors.dangerSoft,
                borderColor:
                  feedback.type === 'success'
                    ? colors.success
                    : feedback.type === 'pending'
                    ? colors.brand
                    : colors.danger,
                borderWidth: 1,
                borderRadius: 10,
                padding: 14,
                marginBottom: 16,
              }}
            >
              <Text
                style={{
                  color:
                    feedback.type === 'success'
                      ? colors.success
                      : feedback.type === 'pending'
                      ? isDark
                        ? colors.brand
                        : '#854D0E'
                      : colors.danger,
                  fontSize: 13,
                  fontWeight: '700',
                  lineHeight: 19,
                }}
              >
                {feedback.text}
              </Text>
            </View>
          )}

          {/* Logo / Avatar Upload */}
          <View style={styles.avatarSection}>
            <TouchableOpacity
              style={[
                styles.avatarBox,
                { backgroundColor: colors.surface, borderColor: colors.brand },
              ]}
              onPress={pickAvatar}
              disabled={uploadingAvatar}
            >
              {uploadingAvatar ? (
                <ActivityIndicator color={colors.brand} />
              ) : avatarUrl ? (
                <Image source={{ uri: avatarUrl }} style={styles.avatarImg} />
              ) : (
                <View style={styles.avatarPlaceholderBox}>
                  <Text style={styles.avatarEmoji}>📷</Text>
                  <Text style={[styles.avatarPlaceholderTxt, { color: secondaryText }]}>
                    Upload Logo
                  </Text>
                </View>
              )}
            </TouchableOpacity>
            <Text style={[styles.avatarHint, { color: secondaryText }]}>
              Upload your company logo or profile photo (Max 5 MB).
            </Text>

            {/* Compact Profile Completeness Bar right below Avatar Hint */}
            <View
              style={[
                styles.compactStrengthPill,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.compactStrengthLabel, { color: secondaryText }]}>
                Completeness
              </Text>
              <View style={[styles.compactProgressBg, { backgroundColor: colors.surfaceMuted }]}>
                <View
                  style={[
                    styles.compactProgressFill,
                    { width: `${strengthPct}%`, backgroundColor: colors.brand },
                  ]}
                />
              </View>
              <Text style={[styles.compactStrengthVal, { color: primaryText }]}>
                {strengthPct}%
              </Text>
            </View>
          </View>

          {/* Section 1: Basic Info & WhatsApp */}
          <View
            style={[
              styles.formBox,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={styles.sectionHeader}>1. Basic Info & WhatsApp</Text>

            <Text style={[styles.label, { color: secondaryText }]}>
              Your Name or Company Name <Text style={{ color: '#EF4444' }}>*</Text>
            </Text>
            <TextInput
              style={inputThemedStyle}
              placeholder="e.g. Master Cool Aircond / Alex Renovation"
              placeholderTextColor={colors.textMuted}
              value={displayName}
              onChangeText={setDisplayName}
            />

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, marginBottom: 6 }}>
              <Text style={[styles.label, { color: secondaryText, marginTop: 0, marginBottom: 0 }]}>
                WhatsApp Number (with 60 or 65, no extra 0)
              </Text>
              {!isSubscribed && (
                <View style={styles.proMiniTag}>
                  <Text style={styles.proMiniTagTxt}>PRO</Text>
                </View>
              )}
            </View>
            <TextInput
              style={inputThemedStyle}
              placeholder={country === 'Malaysia' ? 'e.g. 60123456789' : 'e.g. 6591234567'}
              placeholderTextColor={colors.textMuted}
              value={whatsappNumber}
              onChangeText={setWhatsappNumber}
              keyboardType="phone-pad"
            />
            <Text style={[styles.subHelper, { color: secondaryText, marginTop: 4 }]}>
              {isSubscribed
                ? 'Active: Customers can tap WhatsApp on your page to chat with you directly.'
                : 'Hidden on Free Plan. Subscribe in Pro Subscription to show your WhatsApp button.'}
            </Text>

            <Text style={[styles.label, { color: secondaryText }]}>
              Languages You Speak <Text style={{ color: '#EF4444' }}>*</Text>
            </Text>
            <TouchableOpacity style={triggerThemedStyle} onPress={() => setIsLangOpen(!isLangOpen)}>
              <Text style={[styles.dropdownTriggerTxt, { color: primaryText }]} numberOfLines={1}>
                {selectedLangs.length > 0 ? selectedLangs.join(', ') : 'Choose languages...'}
              </Text>
              <Text style={[styles.arrowIcon, { color: colors.textMuted }]}>
                {isLangOpen ? '▲' : '▼'}
              </Text>
            </TouchableOpacity>

            {isLangOpen && (
              <ScrollView style={menuBoxThemedStyle} nestedScrollEnabled>
                <Text
                  style={[
                    styles.menuGroupTitle,
                    { backgroundColor: colors.surfaceMuted, color: colors.textMuted },
                  ]}
                >
                  Common Languages
                </Text>
                {POPULAR_LANGS.map((lang) => (
                  <TouchableOpacity
                    key={lang}
                    style={[styles.menuItemRow, { borderBottomColor: hairline }]}
                    onPress={() => toggleLanguage(lang)}
                  >
                    <Text
                      style={[
                        styles.menuItemText,
                        { color: secondaryText },
                        selectedLangs.includes(lang) && {
                          fontWeight: '800',
                          color: isDark ? colors.brand : '#222325',
                        },
                      ]}
                    >
                      {selectedLangs.includes(lang) ? '✓ ' : '+ '} {lang}
                    </Text>
                  </TouchableOpacity>
                ))}
                <Text
                  style={[
                    styles.menuGroupTitle,
                    { backgroundColor: colors.surfaceMuted, color: colors.textMuted },
                  ]}
                >
                  Other Languages
                </Text>
                {OTHER_LANGS.map((lang) => (
                  <TouchableOpacity
                    key={lang}
                    style={[styles.menuItemRow, { borderBottomColor: hairline }]}
                    onPress={() => toggleLanguage(lang)}
                  >
                    <Text
                      style={[
                        styles.menuItemText,
                        { color: secondaryText },
                        selectedLangs.includes(lang) && {
                          fontWeight: '800',
                          color: isDark ? colors.brand : '#222325',
                        },
                      ]}
                    >
                      {selectedLangs.includes(lang) ? '✓ ' : '+ '} {lang}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
            <TextInput
              style={[...inputThemedStyle, { marginTop: 8 }]}
              placeholder="Other language (optional)"
              placeholderTextColor={colors.textMuted}
              value={customLang}
              onChangeText={setCustomLang}
            />
          </View>

          {/* Section 2: Service Category, Service Type & Specific Services */}
          <View
            style={[
              styles.formBox,
              { marginTop: 16, backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={styles.sectionHeader}>2. Service Category & Specialties</Text>

            {/* LEVEL 1: Service Category (Single Select) */}
            <Text style={[styles.label, { color: secondaryText }]}>
              Service Category <Text style={{ color: '#EF4444' }}>*</Text>
            </Text>
            <Text style={[styles.subHelper, { color: secondaryText }]}>
              Choose your main industry
            </Text>
            <TouchableOpacity
              style={triggerThemedStyle}
              onPress={() => setIsCatOpen(!isCatOpen)}
            >
              <Text style={[styles.dropdownTriggerTxt, { color: primaryText }]} numberOfLines={1}>
                {primaryCategory}
              </Text>
              <Text style={[styles.arrowIcon, { color: colors.textMuted }]}>
                {isCatOpen ? '▲' : '▼'}
              </Text>
            </TouchableOpacity>
            {isCatOpen && (
              <ScrollView style={menuBoxThemedStyle} nestedScrollEnabled>
                {SERVICE_CATEGORIES.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.menuItemRow, { borderBottomColor: hairline }]}
                    onPress={() => {
                      if (cat !== primaryCategory) {
                        setPrimaryCategory(cat);
                        setSelectedSubCats([]);
                        setSelectedSubSubCats([]);
                      }
                      setIsCatOpen(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.menuItemText,
                        { color: secondaryText },
                        primaryCategory === cat && {
                          fontWeight: '800',
                          color: isDark ? colors.brand : '#222325',
                        },
                      ]}
                    >
                      {primaryCategory === cat ? '✓ ' : ''}
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}

            {/* LEVEL 2: Service Type (Multi-Select Toggle Pills) */}
            <View style={styles.catStepHeaderRow}>
              <Text style={[styles.label, { color: secondaryText, marginTop: 0, marginBottom: 0 }]}>
                Service Type <Text style={{ color: '#EF4444' }}>*</Text>
              </Text>
              <Text style={[styles.countMiniBadge, { color: secondaryText }]}>
                {selectedSubCats.length} selected
              </Text>
            </View>
            <Text style={[styles.subHelper, { color: secondaryText }]}>
              Select 1 or more trades you cover under {primaryCategory}
            </Text>

            <View style={styles.chipsContainer}>
              {availableSubCategoryKeys.map((subName) => {
                const isSelected = selectedSubCats.includes(subName);
                return (
                  <TouchableOpacity
                    key={subName}
                    activeOpacity={0.8}
                    style={[
                      styles.subCatPill,
                      {
                        backgroundColor: isSelected
                          ? isDark
                            ? '#27272C'
                            : '#18181B'
                          : colors.surfaceMuted,
                        borderColor: isSelected
                          ? isDark
                            ? '#FDCB02'
                            : '#18181B'
                          : colors.borderStrong,
                      },
                    ]}
                    onPress={() => toggleSubCategory(subName)}
                  >
                    <Text
                      style={[
                        styles.subCatPillTxt,
                        {
                          color: isSelected
                            ? isDark
                              ? '#FDCB02'
                              : '#FFFFFF'
                            : primaryText,
                        },
                      ]}
                    >
                      {isSelected ? '✓ ' : '+ '}
                      {subName}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* LEVEL 3: Specific Services (Grouped Multi-Select Chips up to 10) */}
            <View style={styles.catStepHeaderRow}>
              <Text style={[styles.label, { color: secondaryText, marginTop: 0, marginBottom: 0 }]}>
                Specific Services <Text style={{ color: '#EF4444' }}>*</Text>
              </Text>
              <Text
                style={[
                  styles.countMiniBadge,
                  {
                    color:
                      selectedSubSubCats.length >= MAX_SUB_SUB_CATEGORIES
                        ? '#D97706'
                        : secondaryText,
                  },
                ]}
              >
                {selectedSubSubCats.length} / {MAX_SUB_SUB_CATEGORIES} max
              </Text>
            </View>
            <Text style={[styles.subHelper, { color: secondaryText }]}>
              Pick the exact jobs you do (up to {MAX_SUB_SUB_CATEGORIES})
            </Text>

            {selectedSubCats.length === 0 ? (
              <View
                style={[
                  styles.emptyCatGuideBox,
                  { backgroundColor: colors.surfaceMuted, borderColor: hairline },
                ]}
              >
                <Text style={[styles.emptyCatGuideTxt, { color: secondaryText }]}>
                  👆 Tap one or more Service Types above to pick the exact jobs you do.
                </Text>
              </View>
            ) : (
              <View style={styles.subSubGroupsStack}>
                {selectedSubSubCats.length > 0 && (
                  <View
                    style={[
                      styles.selectedSummaryBox,
                      {
                        backgroundColor: isDark ? '#242117' : '#FFFDF5',
                        borderColor: '#FDCB02',
                      },
                    ]}
                  >
                    <Text style={[styles.selectedSummaryLabel, { color: primaryText }]}>
                      Selected Specific Services ({selectedSubSubCats.length}/{MAX_SUB_SUB_CATEGORIES}):
                    </Text>
                    <View style={styles.selectedSummaryChips}>
                      {selectedSubSubCats.map((item) => (
                        <TouchableOpacity
                          key={`sel_${item}`}
                          activeOpacity={0.8}
                          style={styles.selectedTagChip}
                          onPress={() => toggleSubSubCategory(item)}
                        >
                          <Text style={styles.selectedTagChipTxt}>{item} ✕</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                )}

                {selectedSubCats.map((subName) => {
                  const subSubOptions = currentSubCategoryDict[subName] || [];
                  const allInGroupSelected =
                    subSubOptions.length > 0 &&
                    subSubOptions.every((item) => selectedSubSubCats.includes(item));

                  return (
                    <View
                      key={`grp_${subName}`}
                      style={[
                        styles.subSubGroupCard,
                        {
                          backgroundColor: isDark ? colors.surfaceElevated : '#FAFAFA',
                          borderColor: hairline,
                        },
                      ]}
                    >
                      <View style={styles.subSubGroupHeader}>
                        <Text style={[styles.subSubGroupTitle, { color: primaryText }]}>
                          {subName}
                        </Text>
                        <TouchableOpacity onPress={() => toggleAllInSubGroup(subName)}>
                          <Text
                            style={[
                              styles.selectAllTxt,
                              { color: isDark ? colors.brand : '#222325' },
                            ]}
                          >
                            {allInGroupSelected ? 'Clear' : 'Select All'}
                          </Text>
                        </TouchableOpacity>
                      </View>

                      <View style={styles.chipsContainer}>
                        {subSubOptions.map((item) => {
                          const active = selectedSubSubCats.includes(item);
                          return (
                            <TouchableOpacity
                              key={item}
                              activeOpacity={0.8}
                              style={[
                                styles.areaChip,
                                {
                                  backgroundColor: active
                                    ? colors.brandSoft
                                    : colors.surface,
                                  borderColor: active ? colors.brand : colors.borderStrong,
                                },
                              ]}
                              onPress={() => toggleSubSubCategory(item)}
                            >
                              <Text
                                style={[
                                  styles.areaChipTxt,
                                  {
                                    color: active
                                      ? isDark
                                        ? colors.brand
                                        : '#18181B'
                                      : secondaryText,
                                  },
                                  active && { fontWeight: '800' },
                                ]}
                              >
                                {active ? '✓ ' : '+ '}
                                {item}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}

            {/* Optional extra services / keywords right beneath Specific Services */}
            <Text style={[styles.label, { color: secondaryText }]}>
              Other Services / Keywords (Optional, separate with commas)
            </Text>
            <TextInput
              style={inputThemedStyle}
              placeholder="e.g. Inverter Specialist, Same-Day Service, Heavy Duty Equipment"
              placeholderTextColor={colors.textMuted}
              value={skills}
              onChangeText={setSkills}
            />
          </View>

          {/* Section 3: About, Hours & Portfolio */}
          <View
            style={[
              styles.formBox,
              { marginTop: 16, backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={styles.sectionHeader}>3. About, Hours & Portfolio</Text>

            <Text style={[styles.label, { color: secondaryText }]}>
              Short Headline <Text style={{ color: '#EF4444' }}>*</Text>
            </Text>
            <Text style={[styles.subHelper, { color: secondaryText }]}>
              Shown directly on your search card so buyers know what you do at a glance.
            </Text>
            <TextInput
              style={inputThemedStyle}
              placeholder="e.g. Experienced Aircond & Wiring Specialist"
              placeholderTextColor={colors.textMuted}
              value={title}
              onChangeText={setTitle}
            />

            <Text style={[styles.label, { color: secondaryText }]}>
              About {providerLabelName} <Text style={{ color: '#EF4444' }}>*</Text>
            </Text>
            <TextInput
              style={[...inputThemedStyle, { height: 120 }]}
              placeholder={`Introduce ${providerLabelName} — your background, services covered, and workmanship warranty...`}
              placeholderTextColor={colors.textMuted}
              value={about}
              onChangeText={setAbout}
              multiline
              textAlignVertical="top"
            />

            <Text style={[styles.label, { color: secondaryText }]}>
              Service Hours <Text style={{ color: '#EF4444' }}>*</Text>
            </Text>
            <Text style={[styles.subHelper, { color: secondaryText }]}>
              1) Pick your working days:
            </Text>
            <View style={styles.chipsContainer}>
              {WORKING_DAYS_OPTIONS.map((dayOpt) => {
                const active = workingDays === dayOpt;
                return (
                  <TouchableOpacity
                    key={dayOpt}
                    style={[
                      styles.areaChip,
                      {
                        backgroundColor: active ? colors.brand : colors.surfaceMuted,
                        borderColor: active ? colors.brand : colors.border,
                      },
                    ]}
                    onPress={() => {
                      setWorkingDays(dayOpt);
                      setIsStartTimeOpen(false);
                      setIsEndTimeOpen(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.areaChipTxt,
                        { color: active ? colors.brandText : secondaryText },
                        active && { fontWeight: '800' },
                      ]}
                    >
                      {active ? '✓ ' : ''}
                      {dayOpt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {workingDays !== '24/7 Emergency' && (
              <>
                <Text style={[styles.subHelper, { color: secondaryText, marginTop: 4 }]}>
                  2) Pick opening & closing time:
                </Text>
                <View style={styles.timeRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.miniTimeLabel, { color: secondaryText }]}>From</Text>
                    <TouchableOpacity
                      style={triggerThemedStyle}
                      onPress={() => {
                        setIsStartTimeOpen(!isStartTimeOpen);
                        setIsEndTimeOpen(false);
                      }}
                    >
                      <Text style={[styles.dropdownTriggerTxt, { color: primaryText }]}>{startTime}</Text>
                      <Text style={[styles.arrowIcon, { color: colors.textMuted }]}>
                        {isStartTimeOpen ? '▲' : '▼'}
                      </Text>
                    </TouchableOpacity>
                    {isStartTimeOpen && (
                      <ScrollView style={menuBoxThemedStyle} nestedScrollEnabled>
                        {START_TIME_OPTIONS.map((tOpt) => (
                          <TouchableOpacity
                            key={tOpt}
                            style={[styles.menuItemRow, { borderBottomColor: hairline }]}
                            onPress={() => {
                              setStartTime(tOpt);
                              setIsStartTimeOpen(false);
                            }}
                          >
                            <Text
                              style={[
                                styles.menuItemText,
                                { color: secondaryText },
                                startTime === tOpt && {
                                  fontWeight: '800',
                                  color: isDark ? colors.brand : '#222325',
                                },
                              ]}
                            >
                              {startTime === tOpt ? '✓ ' : ''}
                              {tOpt}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    )}
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={[styles.miniTimeLabel, { color: secondaryText }]}>To</Text>
                    <TouchableOpacity
                      style={triggerThemedStyle}
                      onPress={() => {
                        setIsEndTimeOpen(!isEndTimeOpen);
                        setIsStartTimeOpen(false);
                      }}
                    >
                      <Text style={[styles.dropdownTriggerTxt, { color: primaryText }]}>{endTime}</Text>
                      <Text style={[styles.arrowIcon, { color: colors.textMuted }]}>
                        {isEndTimeOpen ? '▲' : '▼'}
                      </Text>
                    </TouchableOpacity>
                    {isEndTimeOpen && (
                      <ScrollView style={menuBoxThemedStyle} nestedScrollEnabled>
                        {END_TIME_OPTIONS.map((tOpt) => (
                          <TouchableOpacity
                            key={tOpt}
                            style={[styles.menuItemRow, { borderBottomColor: hairline }]}
                            onPress={() => {
                              setEndTime(tOpt);
                              setIsEndTimeOpen(false);
                            }}
                          >
                            <Text
                              style={[
                                styles.menuItemText,
                                { color: secondaryText },
                                endTime === tOpt && {
                                  fontWeight: '800',
                                  color: isDark ? colors.brand : '#222325',
                                },
                              ]}
                            >
                              {endTime === tOpt ? '✓ ' : ''}
                              {tOpt}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    )}
                  </View>
                </View>
              </>
            )}

            <View
              style={[
                styles.hoursPreviewBox,
                { backgroundColor: colors.brandSoft, borderColor: colors.brandBorder },
              ]}
            >
              <Text style={[styles.hoursPreviewTxt, { color: isDark ? colors.brand : '#222325' }]}>
                🕒 Selected Schedule: {formattedServiceHours}
              </Text>
            </View>

            <Text style={[styles.label, { color: secondaryText }]}>Years of Experience</Text>
            <View style={styles.chipsContainer}>
              {EXPERIENCE_OPTIONS.map((expOpt) => {
                const active = workExp === expOpt;
                return (
                  <TouchableOpacity
                    key={expOpt}
                    style={[
                      styles.areaChip,
                      {
                        backgroundColor: active ? colors.brandSoft : colors.surfaceMuted,
                        borderColor: active ? colors.brand : colors.border,
                      },
                    ]}
                    onPress={() => setWorkExp(expOpt)}
                  >
                    <Text
                      style={[
                        styles.areaChipTxt,
                        { color: active ? (isDark ? colors.brand : '#222325') : secondaryText },
                        active && { fontWeight: '800' },
                      ]}
                    >
                      {active ? '✓ ' : ''}
                      {expOpt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.label, { color: secondaryText }]}>Training or Certificate (Optional)</Text>
            <TextInput
              style={inputThemedStyle}
              placeholder="e.g. Wireman PW4 / Technical Diploma"
              placeholderTextColor={colors.textMuted}
              value={education}
              onChangeText={setEducation}
            />

            {/* Portfolio (Photo) (Pro Feature) */}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, marginBottom: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={[styles.label, { color: secondaryText, marginTop: 0, marginBottom: 0 }]}>
                  Portfolio (Photo) ({totalPortfolioCount} / 6)
                </Text>
                {!isSubscribed && (
                  <View style={styles.proMiniTag}>
                    <Text style={styles.proMiniTagTxt}>PRO</Text>
                  </View>
                )}
              </View>
              {approvedImages.length > 0 && (
                <View style={[styles.verifyBadge, { backgroundColor: colors.successSoft }]}>
                  <Text style={[styles.verifyBadgeTxt, { color: colors.success }]}>
                    {approvedImages.length} APPROVED
                  </Text>
                </View>
              )}
            </View>
            <Text style={[styles.subHelper, { color: secondaryText }]}>
              {isSubscribed
                ? 'Up to 6 photos · Max 5 MB each. Approved photos stay live when you add new ones.'
                : 'Pro Plan required to display Portfolio (Photo) on your public profile.'}
            </Text>

            {rejectedItems.length > 0 && (
              <View
                style={[
                  styles.rejectNoticeBox,
                  { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                ]}
              >
                {rejectedItems.map((item, idx) => (
                  <Text key={`rej_msg_${idx}`} style={[styles.rejectNoticeTxt, { color: colors.danger }]}>
                    ⚠️ Rejected Photo: {item.reason} (Tap ✕ on the red-bordered photo below to dismiss)
                  </Text>
                ))}
              </View>
            )}

            <View style={styles.portfolioGrid}>
              {approvedImages.map((imgUrl, idx) => (
                <View
                  key={`app_${imgUrl}_${idx}`}
                  style={[
                    styles.portfolioThumbBox,
                    { borderColor: colors.success, backgroundColor: colors.surfaceMuted },
                  ]}
                >
                  <Image source={{ uri: imgUrl }} style={styles.portfolioThumbImg} />
                  <View style={styles.approvedPhotoTag}>
                    <Text style={styles.approvedPhotoTagTxt}>✓ LIVE</Text>
                  </View>
                  <TouchableOpacity style={styles.removePhotoBadge} onPress={() => removeApprovedPhoto(idx)}>
                    <Text style={styles.removePhotoTxt}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))}

              {pendingImages.map((imgUrl, idx) => (
                <View
                  key={`pend_${imgUrl}_${idx}`}
                  style={[
                    styles.portfolioThumbBox,
                    { borderColor: colors.borderStrong, backgroundColor: colors.surfaceMuted },
                  ]}
                >
                  <Image source={{ uri: imgUrl }} style={styles.portfolioThumbImg} />
                  <View style={styles.pendingPhotoTag}>
                    <Text style={styles.pendingPhotoTagTxt}>IN REVIEW</Text>
                  </View>
                  <TouchableOpacity style={styles.removePhotoBadge} onPress={() => removePendingPhoto(idx)}>
                    <Text style={styles.removePhotoTxt}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))}

              {rejectedItems.map((rejItem, idx) => (
                <View
                  key={`rej_${rejItem.url}_${idx}`}
                  style={[
                    styles.portfolioThumbBox,
                    { borderColor: colors.danger, backgroundColor: colors.surfaceMuted },
                  ]}
                >
                  <Image source={{ uri: rejItem.url }} style={styles.portfolioThumbImg} />
                  <View style={styles.rejectedPhotoTag}>
                    <Text style={styles.rejectedPhotoTagTxt}>REJECTED</Text>
                  </View>
                  <TouchableOpacity style={styles.removePhotoBadge} onPress={() => removeRejectedPhoto(idx)}>
                    <Text style={styles.removePhotoTxt}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))}

              {totalPortfolioCount < 6 && (
                <TouchableOpacity
                  style={[
                    styles.addPhotoBox,
                    {
                      backgroundColor: isDark ? colors.surfaceElevated : '#FFFDF5',
                      borderColor: colors.brand,
                    },
                  ]}
                  onPress={pickPortfolioPhotos}
                  disabled={uploadingPortfolio}
                >
                  {uploadingPortfolio ? (
                    <ActivityIndicator color={colors.brand} />
                  ) : (
                    <>
                      <Text style={{ fontSize: 22, marginBottom: 4 }}>🖼️</Text>
                      <Text style={[styles.addPhotoTxt, { color: primaryText }]}>+ Add Photo</Text>
                      <Text style={[styles.addPhotoLimit, { color: secondaryText }]}>Max 5 MB</Text>
                    </>
                  )}
                </TouchableOpacity>
              )}
            </View>

            {/* Portfolio (Video) (Pro Feature) */}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, marginBottom: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                <Text style={[styles.label, { color: secondaryText, marginTop: 0, marginBottom: 0 }]}>
                  Portfolio (Video) ({videoLinks.length} / 5)
                </Text>
                {!isSubscribed && (
                  <View style={styles.proMiniTag}>
                    <Text style={styles.proMiniTagTxt}>PRO</Text>
                  </View>
                )}
              </View>
              {videoLinks.length < 5 && (
                <TouchableOpacity onPress={addVideoLinkField}>
                  <Text style={[styles.selectAllTxt, { color: isDark ? colors.brand : '#222325' }]}>
                    + Add Another Video
                  </Text>
                </TouchableOpacity>
              )}
            </View>
            <Text style={[styles.subHelper, { color: secondaryText }]}>
              Paste YouTube, TikTok or Google Drive video links showcasing your work.
            </Text>

            <View style={{ gap: 8 }}>
              {videoLinks.map((vidVal, idx) => (
                <View key={idx} style={styles.linkInputRow}>
                  <TextInput
                    style={[...inputThemedStyle, { flex: 1, marginBottom: 0 }]}
                    placeholder={
                      idx === 0
                        ? 'https://youtube.com/watch?v=... or TikTok video link'
                        : idx === 1
                        ? 'https://tiktok.com/@yourname/video/...'
                        : 'https://drive.google.com/...'
                    }
                    placeholderTextColor={colors.textMuted}
                    value={vidVal}
                    onChangeText={(txt) => updateVideoLinkAt(idx, txt)}
                    autoCapitalize="none"
                  />
                  {(videoLinks.length > 1 || vidVal.trim() !== '') && (
                    <TouchableOpacity
                      style={[
                        styles.removeLinkBtn,
                        { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                      ]}
                      onPress={() => removeVideoLinkField(idx)}
                    >
                      <Text style={[styles.removeLinkTxt, { color: colors.danger }]}>✕</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </View>

            {/* Social & Website Links with Selectable Platform Title (Pro Feature) */}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 18, marginBottom: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                <Text style={[styles.label, { color: secondaryText, marginTop: 0, marginBottom: 0 }]}>
                  Social & Website Links ({socialLinks.length} / 5)
                </Text>
                {!isSubscribed && (
                  <View style={styles.proMiniTag}>
                    <Text style={styles.proMiniTagTxt}>PRO</Text>
                  </View>
                )}
              </View>
              {socialLinks.length < 5 && (
                <TouchableOpacity onPress={addSocialLinkField}>
                  <Text style={[styles.selectAllTxt, { color: isDark ? colors.brand : '#222325' }]}>
                    + Add Another Link
                  </Text>
                </TouchableOpacity>
              )}
            </View>
            <Text style={[styles.subHelper, { color: secondaryText }]}>
              Choose a platform title (Website, Facebook, Instagram or TikTok), then paste your link.
            </Text>

            <View style={{ gap: 10 }}>
              {socialLinks.map((entry, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.socialEntryCard,
                    {
                      backgroundColor: isDark ? colors.surfaceElevated : '#FAFAFA',
                      borderColor: hairline,
                    },
                  ]}
                >
                  <View style={styles.socialPlatformHeader}>
                    <View style={styles.socialPlatformPills}>
                      {SOCIAL_PLATFORM_OPTIONS.map((plat) => {
                        const isPlatSelected = entry.platform === plat;
                        return (
                          <TouchableOpacity
                            key={plat}
                            activeOpacity={0.8}
                            onPress={() => updateSocialPlatformAt(idx, plat)}
                            style={[
                              styles.platformSelectPill,
                              {
                                backgroundColor: isPlatSelected
                                  ? isDark
                                    ? '#27272C'
                                    : '#18181B'
                                  : colors.surface,
                                borderColor: isPlatSelected
                                  ? isDark
                                    ? '#FDCB02'
                                    : '#18181B'
                                  : colors.borderStrong,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.platformSelectPillTxt,
                                {
                                  color: isPlatSelected
                                    ? isDark
                                      ? '#FDCB02'
                                      : '#FFFFFF'
                                    : secondaryText,
                                },
                                isPlatSelected && { fontWeight: '800' },
                              ]}
                            >
                              {plat}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    {(socialLinks.length > 1 || entry.url.trim() !== '') && (
                      <TouchableOpacity
                        style={[
                          styles.removeSocialMiniBtn,
                          { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                        ]}
                        onPress={() => removeSocialLinkField(idx)}
                      >
                        <Text style={[styles.removeLinkTxt, { color: colors.danger }]}>✕</Text>
                      </TouchableOpacity>
                    )}
                  </View>

                  <TextInput
                    style={[...inputThemedStyle, { marginBottom: 0 }]}
                    placeholder={getPlaceholderForPlatform(entry.platform)}
                    placeholderTextColor={colors.textMuted}
                    value={entry.url}
                    onChangeText={(txt) => updateSocialUrlAt(idx, txt)}
                    autoCapitalize="none"
                  />
                </View>
              ))}
            </View>
          </View>

          {/* Section 4: Where You Work */}
          <View
            style={[
              styles.formBox,
              { marginTop: 16, backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={styles.sectionHeader}>4. Where You Work (Service Areas)</Text>
            <Text style={[styles.subHelper, { color: secondaryText }]}>
              Choose the state and areas you cover so nearby customers can find you.
            </Text>

            <Text style={[styles.label, { color: secondaryText }]}>
              Country <Text style={{ color: '#EF4444' }}>*</Text>
            </Text>
            <TouchableOpacity
              style={triggerThemedStyle}
              onPress={() => {
                setIsCountryOpen(!isCountryOpen);
                setIsStateOpen(false);
              }}
            >
              <Text style={[styles.dropdownTriggerTxt, { color: primaryText }]}>{country}</Text>
              <Text style={[styles.arrowIcon, { color: colors.textMuted }]}>
                {isCountryOpen ? '▲' : '▼'}
              </Text>
            </TouchableOpacity>

            {isCountryOpen && (
              <View style={menuBoxThemedStyle}>
                {ALLOWED_COUNTRIES.map((c) => (
                  <TouchableOpacity
                    key={c}
                    style={[styles.menuItemRow, { borderBottomColor: hairline }]}
                    onPress={() => {
                      const nextC = c as 'Malaysia' | 'Singapore';
                      setCountry(nextC);
                      const nextStates = Object.keys(nextC === 'Singapore' ? SINGAPORE_LOCATIONS : MALAYSIA_LOCATIONS);
                      setServiceState(nextStates[0]);
                      setLicenseType(OFFICIAL_LICENSE_TYPES[nextC][0]);
                      setSelectedAreas([]);
                      setAreaSearch('');
                      setIsCountryOpen(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.menuItemText,
                        { color: secondaryText },
                        country === c && {
                          fontWeight: '800',
                          color: isDark ? colors.brand : '#222325',
                        },
                      ]}
                    >
                      {country === c ? '✓ ' : ''}
                      {c}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <Text style={[styles.label, { color: secondaryText }]}>
              {country === 'Malaysia' ? 'State' : 'Region'} <Text style={{ color: '#EF4444' }}>*</Text>
            </Text>
            <TouchableOpacity
              style={triggerThemedStyle}
              onPress={() => {
                setIsStateOpen(!isStateOpen);
                setIsCountryOpen(false);
              }}
            >
              <Text style={[styles.dropdownTriggerTxt, { color: primaryText }]}>{serviceState}</Text>
              <Text style={[styles.arrowIcon, { color: colors.textMuted }]}>
                {isStateOpen ? '▲' : '▼'}
              </Text>
            </TouchableOpacity>

            {isStateOpen && (
              <ScrollView style={menuBoxThemedStyle} nestedScrollEnabled>
                {availableStates.map((st) => (
                  <TouchableOpacity
                    key={st}
                    style={[styles.menuItemRow, { borderBottomColor: hairline }]}
                    onPress={() => {
                      setServiceState(st);
                      setSelectedAreas([]);
                      setAreaSearch('');
                      setIsStateOpen(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.menuItemText,
                        { color: secondaryText },
                        serviceState === st && {
                          fontWeight: '800',
                          color: isDark ? colors.brand : '#222325',
                        },
                      ]}
                    >
                      {serviceState === st ? '✓ ' : ''}
                      {st}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}

            {/* Collapsible Service Areas Selector */}
            <View style={styles.areaHeaderRow}>
              <Text style={[styles.label, { color: secondaryText, marginTop: 0, marginBottom: 0 }]}>
                Areas You Cover in {serviceState} <Text style={{ color: '#EF4444' }}>*</Text>
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setIsAreaPickerOpen((prev) => !prev);
                  if (isAreaPickerOpen) setAreaSearch('');
                }}
              >
                <Text style={[styles.selectAllTxt, { color: isDark ? colors.brand : '#222325' }]}>
                  {isAreaPickerOpen ? 'Done' : 'Select / Edit'}
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              style={[
                triggerThemedStyle,
                isAreaPickerOpen && { borderColor: isDark ? colors.brand : '#18181B' },
              ]}
              onPress={() => {
                setIsAreaPickerOpen((prev) => !prev);
                if (isAreaPickerOpen) setAreaSearch('');
              }}
            >
              <Text
                style={[
                  styles.dropdownTriggerTxt,
                  { color: selectedAreas.length > 0 ? primaryText : colors.textMuted },
                ]}
                numberOfLines={1}
              >
                {selectedAreas.length > 0
                  ? `${selectedAreas.length} area${selectedAreas.length > 1 ? 's' : ''} selected (${selectedAreas.slice(0, 2).join(', ')}${selectedAreas.length > 2 ? ` +${selectedAreas.length - 2}` : ''})`
                  : `Tap to select areas in ${serviceState}...`}
              </Text>
              <Text style={[styles.arrowIcon, { color: colors.textMuted }]}>
                {isAreaPickerOpen ? '▲' : '▼'}
              </Text>
            </TouchableOpacity>

            {selectedAreas.length > 0 && (
              <View style={styles.selectedAreaChipsWrap}>
                {selectedAreas.map((area) => (
                  <TouchableOpacity
                    key={`sel_area_${area}`}
                    activeOpacity={0.8}
                    style={[
                      styles.selectedAreaChip,
                      {
                        backgroundColor: isDark ? '#27272C' : '#F4F4F5',
                        borderColor: colors.borderStrong,
                      },
                    ]}
                    onPress={() => toggleDistrict(area)}
                  >
                    <Text style={[styles.selectedAreaChipTxt, { color: primaryText }]}>
                      {area}  ✕
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {isAreaPickerOpen && (
              <View
                style={[
                  styles.areaPickerPanel,
                  {
                    backgroundColor: isDark ? colors.surfaceElevated : '#FAFAFA',
                    borderColor: colors.borderStrong,
                  },
                ]}
              >
                <View style={styles.areaPickerToolbar}>
                  <TextInput
                    style={[
                      styles.areaSearchInput,
                      {
                        backgroundColor: colors.surface,
                        borderColor: hairline,
                        color: primaryText,
                      },
                    ]}
                    placeholder={`Search ${serviceState} areas...`}
                    placeholderTextColor={colors.textMuted}
                    value={areaSearch}
                    onChangeText={setAreaSearch}
                  />
                  <TouchableOpacity onPress={selectAllDistrictsInState} style={styles.areaToolbarBtn}>
                    <Text style={[styles.areaToolbarBtnTxt, { color: primaryText }]}>
                      {selectedAreas.length === currentStateDistricts.length ? 'Clear All' : 'Select All'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <ScrollView style={styles.areaListScroll} nestedScrollEnabled>
                  {filteredDistricts.length === 0 ? (
                    <Text style={[styles.areaEmptyTxt, { color: colors.textMuted }]}>
                      No matching area found.
                    </Text>
                  ) : (
                    filteredDistricts.map((area) => {
                      const active = selectedAreas.includes(area);
                      return (
                        <TouchableOpacity
                          key={area}
                          activeOpacity={0.75}
                          style={[
                            styles.areaListRow,
                            { borderBottomColor: hairline },
                            active && { backgroundColor: colors.brandSoft },
                          ]}
                          onPress={() => toggleDistrict(area)}
                        >
                          <Text
                            style={[
                              styles.areaListTxt,
                              { color: active ? primaryText : secondaryText },
                              active && { fontWeight: '700' },
                            ]}
                          >
                            {area}
                          </Text>
                          <Text
                            style={[
                              styles.areaCheckMark,
                              { color: active ? (isDark ? colors.brand : '#18181B') : colors.textMuted },
                            ]}
                          >
                            {active ? '✓' : '+'}
                          </Text>
                        </TouchableOpacity>
                      );
                    })
                  )}
                </ScrollView>

                <View style={[styles.areaPickerFooter, { borderTopColor: hairline }]}>
                  <Text style={[styles.areaFooterCount, { color: secondaryText }]}>
                    {selectedAreas.length} of {currentStateDistricts.length} selected
                  </Text>
                  <TouchableOpacity
                    style={[styles.areaDoneBtn, { backgroundColor: colors.brand }]}
                    onPress={() => {
                      setIsAreaPickerOpen(false);
                      setAreaSearch('');
                    }}
                  >
                    <Text style={styles.areaDoneBtnTxt}>Done</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            <Text style={[styles.label, { color: secondaryText }]}>
              Other Towns / Taman (Optional, separate with commas)
            </Text>
            <TextInput
              style={inputThemedStyle}
              placeholder={country === 'Malaysia' ? 'e.g. Taman Perling, Taman Daya, Taman Bukit Tiram' : 'e.g. Tampines Hub, Jurong Point'}
              placeholderTextColor={colors.textMuted}
              value={customArea}
              onChangeText={setCustomArea}
            />
          </View>

          {/* Section 5: Business License (Verification Requires Pro Plan) */}
          <View
            style={[
              styles.formBox,
              {
                marginTop: 16,
                backgroundColor: colors.surface,
                borderColor: isSubscribed && licenseVerified ? colors.success : colors.border,
              },
            ]}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Text style={[styles.sectionHeader, { marginBottom: 0 }]}>5. Business License (Pro Verify)</Text>
              <View
                style={[
                  styles.verifyBadge,
                  {
                    backgroundColor:
                      isSubscribed && licenseVerified
                        ? colors.successSoft
                        : licenseRejectReason
                        ? colors.dangerSoft
                        : colors.brandSoft,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.verifyBadgeTxt,
                    {
                      color:
                        isSubscribed && licenseVerified
                          ? colors.success
                          : licenseRejectReason
                          ? colors.danger
                          : isDark
                          ? colors.brand
                          : '#854D0E',
                    },
                  ]}
                >
                  {!isSubscribed
                    ? 'PRO REQUIRED TO VERIFY'
                    : licenseVerified
                    ? 'VERIFIED'
                    : licenseRejectReason
                    ? 'NEEDS UPDATE'
                    : 'PENDING ADMIN APPROVAL'}
                </Text>
              </View>
            </View>
            <Text style={[styles.subHelper, { color: secondaryText }]}>
              {isSubscribed
                ? `Upload your ${country === 'Malaysia' ? 'SSM / CIDB / Trade' : 'ACRA / BCA / Trade'} license. Our Admin team will review and approve your Verified badge.`
                : `Verification is exclusively available to Pro Plan subscribers. Subscribe in Pro Subscription to verify your ${country === 'Malaysia' ? 'SSM / CIDB' : 'ACRA / BCA'} license.`}
            </Text>

            {licenseRejectReason ? (
              <View
                style={[
                  styles.rejectNoticeBox,
                  { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                ]}
              >
                <Text style={[styles.rejectNoticeTxt, { color: colors.danger }]}>
                  ⚠️ Rejected Reason: {licenseRejectReason}
                </Text>
              </View>
            ) : null}

            <Text style={[styles.label, { color: secondaryText }]}>License Type</Text>
            <TouchableOpacity style={triggerThemedStyle} onPress={() => setIsLicTypeOpen(!isLicTypeOpen)}>
              <Text style={[styles.dropdownTriggerTxt, { color: primaryText }]} numberOfLines={1}>
                {licenseType}
              </Text>
              <Text style={[styles.arrowIcon, { color: colors.textMuted }]}>
                {isLicTypeOpen ? '▲' : '▼'}
              </Text>
            </TouchableOpacity>

            {isLicTypeOpen && (
              <View style={menuBoxThemedStyle}>
                {OFFICIAL_LICENSE_TYPES[country].map((lt) => (
                  <TouchableOpacity
                    key={lt}
                    style={[styles.menuItemRow, { borderBottomColor: hairline }]}
                    onPress={() => {
                      setLicenseType(lt);
                      setIsLicTypeOpen(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.menuItemText,
                        { color: secondaryText },
                        licenseType === lt && {
                          fontWeight: '800',
                          color: isDark ? colors.brand : '#222325',
                        },
                      ]}
                    >
                      {licenseType === lt ? '✓ ' : ''}
                      {lt}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <Text style={[styles.label, { color: secondaryText }]}>License / SSM / UEN Number</Text>
            <TextInput
              style={inputThemedStyle}
              placeholder={country === 'Malaysia' ? 'e.g. 202403123456' : 'e.g. 202412345A'}
              placeholderTextColor={colors.textMuted}
              value={certifications}
              onChangeText={(txt) => {
                setCertifications(txt);
                if (licenseVerified) setLicenseVerified(false);
              }}
            />

            <Text style={[styles.label, { color: secondaryText }]}>
              Upload License Photo or Paste Link (Max 5 MB)
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', marginBottom: 8 }}>
              <TouchableOpacity
                style={[
                  styles.uploadDocBtn,
                  { backgroundColor: colors.surfaceMuted, borderColor: colors.borderStrong },
                ]}
                onPress={pickLicenseDoc}
                disabled={uploadingLicense}
              >
                {uploadingLicense ? (
                  <ActivityIndicator size="small" color={colors.brand} />
                ) : (
                  <Text style={[styles.uploadDocBtnTxt, { color: primaryText }]}>
                    Upload License Photo
                  </Text>
                )}
              </TouchableOpacity>
              {licenseDocUrl ? (
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '800',
                    color:
                      isSubscribed && licenseVerified
                        ? colors.success
                        : isDark
                        ? colors.brand
                        : '#854D0E',
                  }}
                >
                  {isSubscribed && licenseVerified
                    ? '✓ Verified by Admin'
                    : isSubscribed
                    ? '⏳ Pending Admin Approval'
                    : '🔒 Requires Pro Plan to Verify'}
                </Text>
              ) : null}
            </View>
            <TextInput
              style={inputThemedStyle}
              placeholder="Or paste link here..."
              placeholderTextColor={colors.textMuted}
              value={licenseDocUrl}
              onChangeText={(txt) => {
                setLicenseDocUrl(txt);
                if (licenseVerified) setLicenseVerified(false);
              }}
              autoCapitalize="none"
            />
          </View>

          <View style={styles.bottomActionsWrap}>
            <TouchableOpacity
              style={styles.submitBtn}
              onPress={handleSubmit}
              disabled={loading || skipping}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#18181B" />
              ) : (
                <Text style={styles.submitBtnTxt}>
                  {isOnboarding ? 'Save & Continue' : 'Save & View My Page'}
                </Text>
              )}
            </TouchableOpacity>

            {isOnboarding && (
              <TouchableOpacity
                style={styles.skipBottomBtn}
                onPress={handleSkipOnboarding}
                disabled={loading || skipping}
              >
                <Text style={[styles.skipBottomTxt, { color: secondaryText }]}>
                  Skip for now, go to Home
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={{ height: 130, width: '100%' }} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  backBtn: { paddingVertical: 4, minWidth: 60, alignItems: 'flex-start', flexShrink: 0 },
  backTxt: { fontSize: 15, fontWeight: '700' },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 6,
  },
  skipHeaderBtn: {
    paddingVertical: 4,
    minWidth: 86,
    alignItems: 'flex-end',
    justifyContent: 'center',
    flexShrink: 0,
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  skipHeaderTxt: {
    fontSize: 13.5,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  onboardingBanner: {
    borderWidth: 1.5,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  onboardingTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 4,
  },
  onboardingSub: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  scroll: { padding: 18 },
  fullWidthWrapper: { width: '100%' },

  proMiniTag: {
    backgroundColor: '#18181B',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#FDCB02',
  },
  proMiniTagTxt: {
    color: '#FDCB02',
    fontSize: 9,
    fontWeight: '800',
  },

  avatarSection: { alignItems: 'center', marginBottom: 18, marginTop: 4 },
  avatarBox: {
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 2,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: 92, height: 92 },
  avatarPlaceholderBox: { alignItems: 'center', justifyContent: 'center' },
  avatarEmoji: { fontSize: 26, marginBottom: 4 },
  avatarPlaceholderTxt: { fontSize: 12, fontWeight: '700' },
  avatarHint: { fontSize: 12, marginTop: 8, fontWeight: '400', textAlign: 'center' },

  // Compact Profile Completeness Bar right below Avatar Hint
  compactStrengthPill: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    width: '100%',
    maxWidth: 280,
  },
  compactStrengthLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  compactProgressBg: {
    flex: 1,
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  compactProgressFill: {
    height: 5,
    borderRadius: 3,
  },
  compactStrengthVal: {
    fontSize: 11.5,
    fontWeight: '800',
  },

  formBox: { padding: 20, borderRadius: 12, borderWidth: 1 },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '800',
    color: '#18181B',
    backgroundColor: '#FDCB02',
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
    textTransform: 'uppercase',
    marginBottom: 10,
    marginTop: 2,
  },
  subHelper: { fontSize: 12, lineHeight: 17, marginBottom: 8 },
  label: { fontSize: 13, fontWeight: '700', marginBottom: 6, marginTop: 14 },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    ...Platform.select({ web: { outlineStyle: 'none' as any }, default: {} }),
  },
  dropdownTrigger: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
  },
  dropdownTriggerTxt: { fontSize: 14, flex: 1, fontWeight: '600' },
  arrowIcon: { fontSize: 12 },
  dropdownMenuBox: { borderWidth: 1, borderRadius: 8, marginTop: 4, padding: 4, maxHeight: 210 },
  menuGroupTitle: { fontSize: 10, fontWeight: '800', padding: 6, textTransform: 'uppercase' },
  menuItemRow: { padding: 11, borderBottomWidth: 1 },
  menuItemText: { fontSize: 13 },

  // 3-Level Category Multi-Select Styles
  catStepHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 4,
  },
  countMiniBadge: {
    fontSize: 11,
    fontWeight: '700',
  },
  subCatPill: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
  subCatPillTxt: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  emptyCatGuideBox: {
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: 'dashed',
    marginTop: 2,
  },
  emptyCatGuideTxt: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  subSubGroupsStack: {
    gap: 12,
    marginTop: 4,
  },
  selectedSummaryBox: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  selectedSummaryLabel: {
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 8,
  },
  selectedSummaryChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  selectedTagChip: {
    backgroundColor: '#18181B',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  selectedTagChipTxt: {
    color: '#FDCB02',
    fontSize: 11.5,
    fontWeight: '700',
  },
  subSubGroupCard: {
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
  },
  subSubGroupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  subSubGroupTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },

  timeRow: { flexDirection: 'row', gap: 12, marginTop: 4 },
  miniTimeLabel: { fontSize: 11, fontWeight: '700', marginBottom: 4 },
  hoursPreviewBox: {
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
  },
  hoursPreviewTxt: { fontSize: 13, fontWeight: '700' },
  rejectNoticeBox: {
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 10,
    gap: 4,
  },
  rejectNoticeTxt: {
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 17,
  },
  portfolioGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 6, marginBottom: 6 },
  portfolioThumbBox: {
    width: 96,
    height: 96,
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1.5,
  },
  portfolioThumbImg: { width: 96, height: 96, resizeMode: 'cover' },
  approvedPhotoTag: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    backgroundColor: '#15803D',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  approvedPhotoTagTxt: { fontSize: 8, fontWeight: '800', color: '#FFFFFF' },
  pendingPhotoTag: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    backgroundColor: 'rgba(24,24,27,0.85)',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  pendingPhotoTagTxt: { fontSize: 8, fontWeight: '800', color: '#FDCB02' },
  rejectedPhotoTag: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    backgroundColor: '#E11D48',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  rejectedPhotoTagTxt: { fontSize: 8, fontWeight: '800', color: '#FFFFFF' },
  removePhotoBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(15,23,42,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  removePhotoTxt: { color: '#FFF', fontSize: 11, fontWeight: '900' },
  addPhotoBox: {
    width: 96,
    height: 96,
    borderRadius: 10,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 6,
  },
  addPhotoTxt: { fontSize: 11, fontWeight: '700', textAlign: 'center' },
  addPhotoLimit: { fontSize: 10, fontWeight: '500', marginTop: 2 },
  linkInputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  removeLinkBtn: {
    width: 38,
    height: 42,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeLinkTxt: { fontSize: 13, fontWeight: '800' },

  // Social & Website Platform Selector Card
  socialEntryCard: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    gap: 10,
  },
  socialPlatformHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  socialPlatformPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
  },
  platformSelectPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  platformSelectPillTxt: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  removeSocialMiniBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  selectAllTxt: { fontSize: 12, fontWeight: '700', textDecorationLine: 'underline' },
  chipsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  areaChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  areaChipTxt: { fontSize: 12, fontWeight: '600' },

  // Collapsible Service Areas Selector
  areaHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 8,
  },
  selectedAreaChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  selectedAreaChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  selectedAreaChipTxt: {
    fontSize: 12,
    fontWeight: '600',
  },
  areaPickerPanel: {
    marginTop: 8,
    borderRadius: 10,
    borderWidth: 1,
    overflow: 'hidden',
  },
  areaPickerToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
  },
  areaSearchInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 13,
    ...Platform.select({ web: { outlineStyle: 'none' as any }, default: {} }),
  },
  areaToolbarBtn: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  areaToolbarBtnTxt: {
    fontSize: 12,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  areaListScroll: {
    maxHeight: 220,
  },
  areaEmptyTxt: {
    padding: 16,
    fontSize: 13,
    textAlign: 'center',
  },
  areaListRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
  },
  areaListTxt: {
    fontSize: 13.5,
    flex: 1,
    paddingRight: 8,
  },
  areaCheckMark: {
    fontSize: 14,
    fontWeight: '800',
  },
  areaPickerFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderTopWidth: 1,
  },
  areaFooterCount: {
    fontSize: 12,
    fontWeight: '600',
  },
  areaDoneBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  areaDoneBtnTxt: {
    fontSize: 12,
    fontWeight: '800',
    color: '#18181B',
  },

  verifyBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  verifyBadgeTxt: { fontSize: 10, fontWeight: '800' },
  uploadDocBtn: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1 },
  uploadDocBtnTxt: { fontSize: 12, fontWeight: '700' },
  bottomActionsWrap: {
    marginTop: 22,
    alignItems: 'center',
    gap: 12,
  },
  submitBtn: {
    backgroundColor: '#FDCB02',
    paddingVertical: 10,
    paddingHorizontal: 28,
    minHeight: 42,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  submitBtnTxt: { fontSize: 13.5, fontWeight: '800', color: '#18181B' },
  skipBottomBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  skipBottomTxt: {
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
});