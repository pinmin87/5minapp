// app/(tabs)/search.tsx (Inline Minimal Hamburger Categories Button Left of Search Bar + No "All" Button (Defaults to All) + Shared RegionalHeroBannerCarousel + Sticky Web Search Header + Cloud Saved Providers Sync + 48 Cards/Page Pagination + 4-Col 4:3 CSS Grid + Sponsored > Pro > Free Sorting)
import { router } from 'expo-router';
import { createElement, useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  useWindowDimensions,
  View,
} from 'react-native';
import { RegionalHeroBannerCarousel } from '../../components/ads/AdPlacements';
import SubscribedProviderCard from '../../components/SubscribedProviderCard';
import {
  fetchSavedPackageIds,
  fetchSavedProviderIds,
  showFeedback,
  subscribeSavedChanges,
  toggleSaveProvider,
} from '../../lib/savedAndReviews';
import { supabase } from '../../lib/supabase';
import { FiverrServiceCard, FONT_SANS, useResponsiveUI, useTheme } from '../../theme';

const DESKTOP_ITEMS_PER_PAGE = 48; // 4 columns x 12 rows per page on Web Desktop
const SIDEBAR_WIDTH = 80;
const CACHE_KEY_ADS = '5min_cache_active_ads_v1';

// Safely ensure CatDoesStore preserves subscribe/setRole so tab layout never crashes
const ensureCatDoesStore = () => {
  const g = global as any;
  if (!g.CatDoesStore || typeof g.CatDoesStore !== 'object') {
    g.CatDoesStore = {};
  }
  if (!g.CatDoesStore.role) g.CatDoesStore.role = 'buyer';
  if (!Array.isArray(g.CatDoesStore.listeners)) g.CatDoesStore.listeners = [];
  if (typeof g.CatDoesStore.setRole !== 'function') {
    g.CatDoesStore.setRole = function setRole(newRole: 'buyer' | 'seller') {
      this.role = newRole;
      (this.listeners || []).forEach((l: any) => {
        try {
          l(newRole);
        } catch {}
      });
    };
  }
  if (typeof g.CatDoesStore.subscribe !== 'function') {
    g.CatDoesStore.subscribe = function subscribe(listener: any) {
      if (!Array.isArray(this.listeners)) this.listeners = [];
      this.listeners.push(listener);
      return () => {
        this.listeners = (this.listeners || []).filter((l: any) => l !== listener);
      };
    };
  }
  return g.CatDoesStore;
};

const readInitialCache = (key: string) => {
  const store = ensureCatDoesStore();
  if (store[key]) return store[key];
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        store[key] = parsed;
        return parsed;
      }
    } catch {}
  }
  return null;
};

const writeCache = (key: string, data: any) => {
  const store = ensureCatDoesStore();
  store[key] = data;
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(key, JSON.stringify(data));
    } catch {}
  }
};

// Minimal 3-line hamburger menu icon (inline SVG on Web, crisp native bars on iOS/Android)
function HamburgerMenuIcon({ color, size = 20 }: { color: string; size?: number }) {
  if (Platform.OS === 'web') {
    return createElement(
      'svg' as any,
      {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: color,
        strokeWidth: 1.9,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        style: { display: 'block', flexShrink: 0 },
      },
      [
        createElement('path' as any, { key: '1', d: 'M3.5 6.5h17' }),
        createElement('path' as any, { key: '2', d: 'M3.5 12h17' }),
        createElement('path' as any, { key: '3', d: 'M3.5 17.5h17' }),
      ]
    );
  }

  const barWidth = Math.round(size * 0.85);
  const barHeight = 1.9;
  const gap = Math.max(3.5, Math.round(size * 0.2));

  return (
    <View
      style={{
        width: size,
        height: size,
        justifyContent: 'center',
        alignItems: 'center',
        gap,
      }}
    >
      <View style={{ width: barWidth, height: barHeight, borderRadius: 1, backgroundColor: color }} />
      <View style={{ width: barWidth, height: barHeight, borderRadius: 1, backgroundColor: color }} />
      <View style={{ width: barWidth, height: barHeight, borderRadius: 1, backgroundColor: color }} />
    </View>
  );
}

interface MidCategoryGroup {
  title: string;
  subs: string[];
}

interface MainCategoryItem {
  name: string;
  icon: string;
  summary: string;
  tagline: string;
  midCats: MidCategoryGroup[];
}

const COMPLETE_CATEGORIES: MainCategoryItem[] = [
  {
    name: 'Home Services & Cleaning',
    icon: '🏠',
    summary: 'House Cleaning, Air Conditioning, Plumbing, Electrical',
    tagline: 'Trusted home maintenance, cleaning & repair specialists',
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
    name: 'Construction & Renovation',
    icon: '🏗️',
    summary: 'House Renovation, Painting, Carpentry, Roofing & Tiling',
    tagline: 'Verified contractors for residential & commercial projects',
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
    name: 'Automotive Services',
    icon: '🚗',
    summary: 'Car Repair, Car Aircond, Detailing, Tyre & Roadside',
    tagline: 'Reliable mechanics, detailing & roadside assistance',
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
    name: 'Moving & Logistics',
    icon: '🚚',
    summary: 'Moving Services, Lorry Transport, Delivery & Packing',
    tagline: 'Fast, safe house moving, lorry rental & local delivery',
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
    name: 'Business & Professional Services',
    icon: '💼',
    summary: 'Accounting, Secretarial, Consulting, Legal & Insurance',
    tagline: 'Licensed professionals to grow and protect your business',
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
    name: 'IT & Digital Technology',
    icon: '💻',
    summary: 'PC Support, Networking, Web & App Dev, AI & CCTV',
    tagline: 'Tech specialists for web, apps, AI & smart security',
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
    name: 'Design, Marketing & Creative',
    icon: '🎨',
    summary: 'Graphic Design, Digital Marketing, Video & Photography',
    tagline: 'A single place, millions of creative & marketing talents',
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
    name: 'Events & Entertainment',
    icon: '🎉',
    summary: 'Event Planning, Catering, Canopy Rental & Decoration',
    tagline: 'Everything you need for weddings, parties & corporate events',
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
    name: 'Education & Coaching',
    icon: '🎓',
    summary: 'Academic Tuition, Languages, Music & Sports Coaching',
    tagline: 'Private tutors, language teachers & sports coaches',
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
    name: 'Beauty & Personal Wellness',
    icon: '💅',
    summary: 'Hair Services, Facial & Makeup, Nails & Massage Spa',
    tagline: 'On-demand beauty, grooming & wellness specialists',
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
    name: 'Healthcare & Caregiving',
    icon: '🩺',
    summary: 'Home Nursing, Elderly Caregiver, Physio & Childcare',
    tagline: 'Compassionate home care, nursing & rehabilitation',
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
    name: 'Pet Services',
    icon: '🐾',
    summary: 'Pet Grooming, Boarding & Sitting, Training & Pet Taxi',
    tagline: 'Trusted care, grooming & transport for your pets',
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
    name: 'Gardening & Outdoor Services',
    icon: '🌿',
    summary: 'Gardening, Landscape, Pressure Wash, Pool & Solar',
    tagline: 'Keep your garden, pool & outdoor spaces spotless',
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
    name: 'Laundry & Garment Care',
    icon: '👕',
    summary: 'Laundry & Dry Cleaning, Tailoring & Shoe/Bag Care',
    tagline: 'Doorstep laundry, tailoring & luxury bag restoration',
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
    name: 'Rental & Equipment Services',
    icon: '🚜',
    summary: 'Vehicle Rental, Construction Gear, Event & Space Rental',
    tagline: 'Flexible short-term & project equipment rentals',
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

// Priority order for packages: Sponsored (2) > Pro Subscriber (1) > Free Seller (0)
const getPackagePriority = (item: any): number => {
  if (item?.isSponsored) return 2;
  if (item?.profiles?.is_subscribed) return 1;
  return 0;
};

// Build compact page numbers array (e.g. [1, '...', 4, 5, 6, '...', 12])
const getPaginationRange = (current: number, total: number): (number | '...')[] => {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | '...')[] = [1];
  if (current > 3) pages.push('...');
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p++) {
    pages.push(p);
  }
  if (current < total - 2) pages.push('...');
  pages.push(total);
  return pages;
};

// Hydration-safe viewport width so Expo Web reads the live browser width
function useViewportWidth(): number {
  const nativeDim = useWindowDimensions();
  const [webWidth, setWebWidth] = useState<number>(0);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const readWidth = () => {
      const w = window.innerWidth || document.documentElement?.clientWidth || 0;
      if (w > 0) setWebWidth(w);
    };
    readWidth();
    window.addEventListener('resize', readWidth);
    window.addEventListener('orientationchange', readWidth);
    const vv = window.visualViewport;
    if (vv && typeof vv.addEventListener === 'function') {
      vv.addEventListener('resize', readWidth);
    }
    return () => {
      window.removeEventListener('resize', readWidth);
      window.removeEventListener('orientationchange', readWidth);
      if (vv && typeof vv.removeEventListener === 'function') {
        vv.removeEventListener('resize', readWidth);
      }
    };
  }, []);

  return Platform.OS === 'web' ? webWidth : nativeDim.width;
}

// Detects MacBook Air / laptops / desktops reliably (even when zoomed or split-screen)
// while keeping phones, narrow mobile previews (<600px) & iPad (maxTouchPoints > 1) separated
function useIsDesktopOrLaptop(viewportWidth: number): boolean {
  const [isWebDesktop, setIsWebDesktop] = useState<boolean>(false);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const detect = () => {
      try {
        const ua = (navigator.userAgent || '').toLowerCase();
        const isMobileUA =
          /iphone|ipod|android.*mobile|windows phone|blackberry|iemobile|opera mini/i.test(ua);
        // iPadOS Safari reports Macintosh with maxTouchPoints > 1
        const isTabletUA =
          /ipad|tablet|playbook|silk/i.test(ua) ||
          (ua.includes('macintosh') && (navigator.maxTouchPoints || 0) > 1);
        if (isMobileUA || isTabletUA) {
          setIsWebDesktop(false);
          return;
        }
        const hasFinePointer =
          window.matchMedia?.('(pointer: fine)')?.matches ||
          window.matchMedia?.('(any-pointer: fine)')?.matches ||
          false;
        const hasHover = window.matchMedia?.('(hover: hover)')?.matches ?? false;
        if (hasFinePointer || hasHover) {
          setIsWebDesktop(true);
          return;
        }
        const w = window.innerWidth || document.documentElement?.clientWidth || 0;
        setIsWebDesktop(w >= 1024 && (navigator.maxTouchPoints || 0) === 0);
      } catch {
        const w = window.innerWidth || document.documentElement?.clientWidth || 0;
        setIsWebDesktop(w >= 1024);
      }
    };
    detect();
    window.addEventListener('resize', detect);
    const mq = window.matchMedia?.('(pointer: fine)');
    if (mq && typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', detect);
      return () => {
        window.removeEventListener('resize', detect);
        mq.removeEventListener('change', detect);
      };
    }
    return () => {
      window.removeEventListener('resize', detect);
    };
  }, []);

  if (Platform.OS === 'web') {
    return isWebDesktop && viewportWidth >= 600;
  }
  return viewportWidth >= 1024;
}

export default function SearchDirectBrowseScreen() {
  const { colors, isDark } = useTheme();
  const viewportWidth = useViewportWidth();
  const isDesktopOrLaptop = useIsDesktopOrLaptop(viewportWidth);
  const { isTablet, containerMaxWidth, bottomSafeSpace } = useResponsiveUI();

  const mainScrollRef = useRef<ScrollView>(null);
  const [measuredGridWidth, setMeasuredGridWidth] = useState<number>(0);

  // Pure white #FFFFFF canvas in Light Mode
  const pageBg = isDark ? colors.bg : '#FFFFFF';

  const isDesktopView = isDesktopOrLaptop || viewportWidth >= 1024;
  const isCompactPhone = viewportWidth > 0 && viewportWidth < 420;
  const shouldPaginate = Platform.OS === 'web' && isDesktopView;

  // Matches app/(tabs)/_layout.tsx desktop left sidebar rail cutoff (>= 1024px non-touch)
  const hasDesktopSidebar = Platform.OS === 'web' && isDesktopOrLaptop && viewportWidth >= 1024;
  const availableViewportWidth =
    viewportWidth > 0
      ? Math.max(280, viewportWidth - (hasDesktopSidebar ? SIDEBAR_WIDTH : 0))
      : 0;

  const baseMaxWidth =
    typeof containerMaxWidth === 'number' && containerMaxWidth > 0 ? containerMaxWidth : 1200;

  // Match RegionalHeroBannerCarousel outer padding (16px) and inner card width (1200 - 32 = 1168px) on desktop
  const pagePaddingH = 16;
  const pageMaxWidth = isDesktopView ? Math.max(320, baseMaxWidth - 32) : baseMaxWidth;

  // When navigation sits in the left sidebar on desktop, reclaim extra bottom padding
  const bottomClearance = hasDesktopSidebar
    ? 48
    : Math.max(bottomSafeSpace || 0, 116);

  // Stop the open category view cleanly above the floating 5-button tab bar on mobile/tablet
  const categoryPanelBottomGap = hasDesktopSidebar
    ? 24
    : Platform.OS === 'web'
    ? 94
    : Math.max(bottomSafeSpace || 0, 102);

  // Keep desktop Category view aligned to the exact available width (excluding 80px sidebar)
  const effectiveContentWidth =
    availableViewportWidth > 0
      ? Math.min(availableViewportWidth - pagePaddingH * 2, pageMaxWidth)
      : pageMaxWidth;
  const desktopRailWidth = effectiveContentWidth < 960 ? 236 : 268;
  const rightColGap = 24;
  const rightPanePadLeft = 24;
  const rightPanePadRight = 12;
  const rightInnerWidth = Math.max(
    260,
    effectiveContentWidth - desktopRailWidth - rightPanePadLeft - rightPanePadRight - 18
  );
  const rightColCount = rightInnerWidth >= 660 ? 3 : rightInnerWidth >= 420 ? 2 : 1;
  const serviceTypeColWidth = Math.floor(
    (rightInnerWidth - rightColGap * (rightColCount - 1)) / rightColCount
  );

  // 4 cards per row on ANY Laptop / Desktop (MacBook Air, split-screen >= 600px, zoomed browsers);
  // Real tablets get 2 cards; Mobile phones & narrow mobile preview (< 600px) get 1 horizontal card
  const providerCols = isDesktopOrLaptop ? 4 : viewportWidth >= 680 ? 2 : 1;
  // Generous column & row gaps
  const providerGridColGap =
    providerCols === 4
      ? viewportWidth >= 1200
        ? 24
        : viewportWidth >= 1024
        ? 20
        : viewportWidth >= 820
        ? 14
        : 10
      : providerCols === 2
      ? 18
      : 0;
  const providerGridRowGap =
    providerCols === 4
      ? viewportWidth >= 1200
        ? 32
        : viewportWidth >= 1024
        ? 26
        : 20
      : providerCols === 2
      ? 24
      : 0;

  const activeGridWidth =
    measuredGridWidth > 0 ? measuredGridWidth : Math.max(320, effectiveContentWidth);
  const estimatedProviderCardWidth =
    providerCols > 1
      ? Math.floor((activeGridWidth - providerGridColGap * (providerCols - 1)) / providerCols)
      : undefined;

  const [resultTab, setResultTab] = useState<'providers' | 'packages'>('providers');
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Applied filter category states (default 'All' automatically when nothing is picked)
  const [selectedMainCat, setSelectedMainCat] = useState<string>('All');
  const [selectedMidCat, setSelectedMidCat] = useState<string>('All');
  const [selectedSubCat, setSelectedSubCat] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Desktop category-only toggle & hover state
  const [desktopCatsExpanded, setDesktopCatsExpanded] = useState<boolean>(false);
  const [catBtnHovered, setCatBtnHovered] = useState<boolean>(false);

  // Mobile Fiverr iOS 2-step Category Modal
  const [mobileCatModalVisible, setMobileCatModalVisible] = useState<boolean>(false);
  const [mobileInspectMainCat, setMobileInspectMainCat] = useState<MainCategoryItem | null>(null);
  const [modalCatSearch, setModalCatSearch] = useState<string>('');

  // Quick & Modal Filters
  const [selectedRegion, setSelectedRegion] = useState<string>('All Regions');
  const [onlyVerified, setOnlyVerified] = useState<boolean>(false);
  const [onlyOnline, setOnlyOnline] = useState<boolean>(false);
  const [selectedLang, setSelectedLang] = useState<string>('All');
  const [maxBudget, setMaxBudget] = useState<string>('');
  const [sortBy, setSortBy] = useState<'Recommended' | 'Newest' | 'Lowest Price' | 'Highest Rating'>('Recommended');

  const [activeModal, setActiveModal] = useState<'region' | 'more' | 'budget' | 'sort' | null>(null);
  const [tempBudget, setTempBudget] = useState<string>('');

  // Shared Hero Banner Ads state (hydrated from Home's cache so switching tabs is instant)
  const cachedAds = readInitialCache(CACHE_KEY_ADS);
  const [activeAds, setActiveAds] = useState<any[]>(cachedAds || []);
  const [adsLoading, setAdsLoading] = useState<boolean>(!cachedAds);

  const [providers, setProviders] = useState<any[]>([]);
  const [packages, setPackages] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Cloud Saved Providers & Packages sync
  const [savedProviderIds, setSavedProviderIds] = useState<Set<string>>(new Set());
  const [savedPackageIds, setSavedPackageIds] = useState<Set<string>>(new Set());
  const savingProviderIdsRef = useRef<Set<string>>(new Set());

  const loadSavedIds = useCallback(async () => {
    const [provIds, pkgIds] = await Promise.all([
      fetchSavedProviderIds(),
      fetchSavedPackageIds(),
    ]);
    setSavedProviderIds(provIds);
    setSavedPackageIds(pkgIds);
  }, []);

  useEffect(() => {
    loadSavedIds();
    const unsubSaved = subscribeSavedChanges(() => {
      loadSavedIds();
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      loadSavedIds();
    });
    return () => {
      unsubSaved();
      subscription.unsubscribe();
    };
  }, [loadSavedIds]);

  const handleToggleSaveProvider = useCallback(
    async (providerId: string, nextSaved: boolean) => {
      if (!providerId || savingProviderIdsRef.current.has(providerId)) return;
      savingProviderIdsRef.current.add(providerId);

      setSavedProviderIds((prev) => {
        const next = new Set(prev);
        if (nextSaved) next.add(providerId);
        else next.delete(providerId);
        return next;
      });

      try {
        const res = await toggleSaveProvider(providerId, nextSaved);
        if (!res.ok) {
          setSavedProviderIds((prev) => {
            const revert = new Set(prev);
            if (nextSaved) revert.delete(providerId);
            else revert.add(providerId);
            return revert;
          });
          showFeedback(
            res.requiresAuth ? 'Sign In Required' : 'Could Not Save',
            res.error || 'Please try again.'
          );
        }
      } catch (err: any) {
        setSavedProviderIds((prev) => {
          const revert = new Set(prev);
          if (nextSaved) revert.delete(providerId);
          else revert.add(providerId);
          return revert;
        });
        showFeedback('Could Not Save', err?.message || 'Please try again.');
      } finally {
        savingProviderIdsRef.current.delete(providerId);
      }
    },
    []
  );

  const totalSavedCount = savedProviderIds.size + savedPackageIds.size;

  const showDesktopCategoryOnly = isDesktopView && desktopCatsExpanded;
  const desktopPreviewMainObj =
    COMPLETE_CATEGORIES.find((c) => c.name === selectedMainCat) || COMPLETE_CATEGORIES[0];

  // Reset to page 1 whenever tab, search query, category, filter, or sort changes
  useEffect(() => {
    setCurrentPage(1);
  }, [
    resultTab,
    selectedMainCat,
    selectedMidCat,
    selectedSubCat,
    searchQuery,
    selectedRegion,
    onlyVerified,
    onlyOnline,
    selectedLang,
    maxBudget,
    sortBy,
  ]);

  const currentListCount = resultTab === 'providers' ? providers.length : packages.length;
  const totalPages = shouldPaginate
    ? Math.max(1, Math.ceil(currentListCount / DESKTOP_ITEMS_PER_PAGE))
    : 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const pagedProviders = useMemo(() => {
    if (!shouldPaginate) return providers;
    const startIdx = (safeCurrentPage - 1) * DESKTOP_ITEMS_PER_PAGE;
    return providers.slice(startIdx, startIdx + DESKTOP_ITEMS_PER_PAGE);
  }, [providers, shouldPaginate, safeCurrentPage]);

  const pagedPackages = useMemo(() => {
    if (!shouldPaginate) return packages;
    const startIdx = (safeCurrentPage - 1) * DESKTOP_ITEMS_PER_PAGE;
    return packages.slice(startIdx, startIdx + DESKTOP_ITEMS_PER_PAGE);
  }, [packages, shouldPaginate, safeCurrentPage]);

  const providerRows = useMemo(() => {
    const rows: any[][] = [];
    for (let i = 0; i < pagedProviders.length; i += providerCols) {
      rows.push(pagedProviders.slice(i, i + providerCols));
    }
    return rows;
  }, [pagedProviders, providerCols]);

  const handleChangePage = useCallback(
    (nextPage: number) => {
      const clamped = Math.max(1, Math.min(totalPages, nextPage));
      if (clamped === safeCurrentPage) return;
      setCurrentPage(clamped);
      mainScrollRef.current?.scrollTo({ y: 0, animated: true });
    },
    [totalPages, safeCurrentPage]
  );

  const fetchFilteredResults = useCallback(
    async (overrideKeyword?: string) => {
      setLoading(true);
      const keyword = (overrideKeyword !== undefined ? overrideKeyword : searchQuery).trim();

      try {
        // 1. Query Pro Subscriber Providers ONLY (is_subscribed = true; Free sellers can only appear via Packages)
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
          const safeMid = selectedMidCat !== 'All' ? selectedMidCat.replace(/'/g, "''") : safeSub;
          providerQuery = providerQuery.or(
            `sub_category.ilike.%${safeMid}%,sub_category.ilike.%${safeSub}%,skills_and_expertise.ilike.%${safeSub}%,services_offered.ilike.%${safeSub}%,title.ilike.%${safeSub}%`
          );
        } else if (selectedMidCat !== 'All') {
          const safeMid = selectedMidCat.replace(/'/g, "''");
          providerQuery = providerQuery.or(
            `sub_category.ilike.%${safeMid}%,skills_and_expertise.ilike.%${safeMid}%,services_offered.ilike.%${safeMid}%,title.ilike.%${safeMid}%`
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

        // 2. Query Fixed-Price Service Packages (removed non-existent profiles.visibility / profiles.account_status so Packages load cleanly)
        let packageQuery = supabase
          .from('services')
          .select(
            '*, profiles(full_name, display_name, avatar_url, speak_language, country, service_state, service_areas, license_verified, is_subscribed, is_featured_ad)'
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
        } else if (selectedMidCat !== 'All') {
          const safeMid = selectedMidCat.replace(/'/g, "''");
          packageQuery = packageQuery.or(
            `category_name.ilike.%${safeMid}%,title.ilike.%${safeMid}%,description.ilike.%${safeMid}%`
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
          supabase
            .from('active_ads')
            .select('*')
            .eq('is_active', true)
            .order('created_at', { ascending: false }),
        ]);

        if (provRes.error) console.error('Provider query error:', provRes.error.message);
        if (pkgRes.error) console.error('Package query error:', pkgRes.error.message);

        const validAds = (adsRes.data || []).filter(
          (ad: any) => !ad.expires_at || new Date(ad.expires_at).getTime() >= Date.now()
        );
        setActiveAds(validAds);
        writeCache(CACHE_KEY_ADS, validAds);

        const sponsoredSellerIds = new Set(
          validAds
            .filter((a: any) => a.ad_slot === 'category_top' || a.ad_slot === 'featured_strip')
            .map((a: any) => a.seller_id)
        );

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
          if (sortBy === 'Highest Rating') {
            const diffRating = Number(b.rating || 0) - Number(a.rating || 0);
            if (diffRating !== 0) return diffRating;
            const diffReviews = Number(b.review_count || 0) - Number(a.review_count || 0);
            if (diffReviews !== 0) return diffReviews;
          }
          const aSpon = sponsoredSellerIds.has(a.id) || !!a.is_featured_ad ? 1 : 0;
          const bSpon = sponsoredSellerIds.has(b.id) || !!b.is_featured_ad ? 1 : 0;
          if (bSpon !== aSpon) return bSpon - aSpon;
          const aVer = a.license_verified ? 1 : 0;
          const bVer = b.license_verified ? 1 : 0;
          return bVer - aVer;
        });

        setProviders(filteredPros);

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

        // Preserve Supabase sort order inside each priority tier: Sponsored (2) > Pro (1) > Free (0)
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
          .sort((a: any, b: any) => getPackagePriority(b) - getPackagePriority(a));

        setPackages(enrichedPkgs);
      } catch (err) {
        console.error('Search browse error:', err);
      } finally {
        setLoading(false);
        setAdsLoading(false);
        setRefreshing(false);
      }
    },
    [
      selectedMainCat,
      selectedMidCat,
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
    loadSavedIds();
    fetchFilteredResults();
  }, [fetchFilteredResults, loadSavedIds]);

  const handleSelectAllCategories = () => {
    setSelectedMainCat('All');
    setSelectedMidCat('All');
    setSelectedSubCat('All');
    setDesktopCatsExpanded(false);
    setMobileCatModalVisible(false);
    setMobileInspectMainCat(null);
  };

  // Switch Main Category on left rail and keep split view open so right pane updates immediately
  const handleDesktopSelectMainRail = (mainName: string) => {
    setSelectedMainCat(mainName);
    setSelectedMidCat('All');
    setSelectedSubCat('All');
  };

  const handlePickCategorySelection = (mainName: string, midName = 'All', subName = 'All') => {
    setSelectedMainCat(mainName);
    setSelectedMidCat(midName);
    setSelectedSubCat(subName);
    setDesktopCatsExpanded(false);
    setMobileCatModalVisible(false);
    setMobileInspectMainCat(null);
  };

  const handleResetFilters = () => {
    setSelectedMainCat('All');
    setSelectedMidCat('All');
    setSelectedSubCat('All');
    setSearchQuery('');
    setSelectedRegion('All Regions');
    setOnlyVerified(false);
    setOnlyOnline(false);
    setSelectedLang('All');
    setMaxBudget('');
    setSortBy('Recommended');
    setDesktopCatsExpanded(false);
    setCurrentPage(1);
    fetchFilteredResults('');
  };

  const hasActiveFilter =
    selectedMainCat !== 'All' ||
    selectedMidCat !== 'All' ||
    selectedSubCat !== 'All' ||
    searchQuery.trim() !== '' ||
    selectedRegion !== 'All Regions' ||
    onlyVerified ||
    onlyOnline ||
    selectedLang !== 'All' ||
    !!maxBudget;

  const hairlineColor = (colors as any).divider || colors.border;
  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#62646A';
  const cardWidthPercent = isDesktopView ? '23.6%' : isTablet ? '31.8%' : '48%';
  const bannerSelectedState = selectedRegion === 'All Regions' ? 'All' : selectedRegion;

  const pageStartItem =
    currentListCount === 0 ? 0 : (safeCurrentPage - 1) * DESKTOP_ITEMS_PER_PAGE + 1;
  const pageEndItem = Math.min(safeCurrentPage * DESKTOP_ITEMS_PER_PAGE, currentListCount);

  const activeCategoryDisplay =
    selectedSubCat !== 'All'
      ? `${selectedMainCat} › ${selectedSubCat}`
      : selectedMidCat !== 'All'
      ? `${selectedMainCat} › ${selectedMidCat}`
      : selectedMainCat !== 'All'
      ? selectedMainCat
      : '';

  const modalFilteredMainCats = !modalCatSearch.trim()
    ? COMPLETE_CATEGORIES
    : COMPLETE_CATEGORIES.filter((c) => {
        const q = modalCatSearch.toLowerCase();
        return (
          c.name.toLowerCase().includes(q) ||
          c.summary.toLowerCase().includes(q) ||
          c.midCats.some(
            (m) =>
              m.title.toLowerCase().includes(q) ||
              m.subs.some((s) => s.toLowerCase().includes(q))
          )
        );
      });

  // Single-Row Search Header: Minimal Hamburger "Categories" Button + Search Bar side-by-side
  const renderSearchHeader = (isBelowBanner: boolean) => (
    <View
      style={[
        styles.topHeader,
        {
          backgroundColor: colors.surface,
          borderBottomColor: hairlineColor,
          paddingHorizontal: pagePaddingH,
          paddingTop: isBelowBanner ? (isDesktopView ? 14 : 10) : 14,
        },
        Platform.OS === 'web' && isBelowBanner
          ? ({ position: 'sticky', top: 0, zIndex: 30 } as any)
          : null,
      ]}
    >
      <View
        style={[
          styles.headerInner,
          styles.searchBarRow,
          isCompactPhone && styles.searchBarRowCompact,
          { maxWidth: pageMaxWidth },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Categories"
          accessibilityState={{
            expanded: isDesktopView ? desktopCatsExpanded : mobileCatModalVisible,
          }}
          onPress={() => {
            if (isDesktopView) {
              setDesktopCatsExpanded((prev) => !prev);
            } else {
              setModalCatSearch('');
              setMobileInspectMainCat(null);
              setMobileCatModalVisible(true);
            }
          }}
          style={[
            styles.categoryMenuBtn,
            isCompactPhone && styles.categoryMenuBtnCompact,
            (showDesktopCategoryOnly || catBtnHovered) && {
              backgroundColor: isDark ? '#27272C' : '#F3F4F6',
            },
            Platform.OS === 'web'
              ? ({ cursor: 'pointer', transition: 'background-color 140ms ease' } as any)
              : null,
          ]}
          {...(Platform.OS === 'web'
            ? ({
                onMouseEnter: () => setCatBtnHovered(true),
                onMouseLeave: () => setCatBtnHovered(false),
              } as any)
            : {})}
        >
          <HamburgerMenuIcon color={primaryText} size={isCompactPhone ? 18 : 20} />
          <Text
            style={[
              styles.categoryMenuTxt,
              isCompactPhone && styles.categoryMenuTxtCompact,
              { color: primaryText },
            ]}
            numberOfLines={1}
          >
            Categories
          </Text>
          {selectedMainCat !== 'All' && <View style={styles.categoryActiveDot} />}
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
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={[styles.searchInput, { color: primaryText }]}
            placeholder="Search providers, skills or services..."
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={() => {
              if (desktopCatsExpanded) setDesktopCatsExpanded(false);
              fetchFilteredResults();
            }}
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
    </View>
  );

  // Render Pro Providers grid: native CSS Grid on Web (4 comfortable equal columns with generous gaps);
  // row-chunked Flex on Native iOS/Android
  const renderProvidersGrid = () => {
    if (Platform.OS === 'web' && providerCols > 1) {
      return createElement(
        'div' as any,
        {
          'data-provider-grid': `${providerCols}col-v2`,
          style: {
            display: 'grid',
            gridTemplateColumns: `repeat(${providerCols}, minmax(0, 1fr))`,
            columnGap: `${providerGridColGap}px`,
            rowGap: `${providerGridRowGap}px`,
            width: '100%',
            boxSizing: 'border-box',
            alignItems: 'start',
          },
        },
        pagedProviders.map((prov) =>
          createElement(
            'div' as any,
            {
              key: prov.id,
              style: {
                minWidth: 0,
                display: 'flex',
                flexDirection: 'column',
              },
            },
            <SubscribedProviderCard
              provider={prov}
              isSaved={savedProviderIds.has(String(prov.id))}
              onToggleSave={handleToggleSaveProvider}
              cardWidth={estimatedProviderCardWidth}
              fillHeight={false}
              noBottomMargin={true}
            />
          )
        )
      );
    }

    return providerRows.map((row, rowIdx) => (
      <View
        key={`prov-row-${rowIdx}`}
        style={[
          providerCols > 1 ? styles.providerGridRow : styles.providerSingleRow,
          rowIdx < providerRows.length - 1 && providerCols > 1
            ? { marginBottom: providerGridRowGap }
            : null,
        ]}
      >
        {Array.from({ length: providerCols }).map((_, colIdx) => {
          const prov = row[colIdx];
          const isLastCol = colIdx === providerCols - 1;
          return (
            <View
              key={prov ? prov.id : `empty-${rowIdx}-${colIdx}`}
              style={[
                providerCols > 1 ? styles.providerGridCell : styles.providerSingleCell,
                providerCols > 1 && !isLastCol ? { marginRight: providerGridColGap } : null,
              ]}
            >
              {prov ? (
                <SubscribedProviderCard
                  provider={prov}
                  isSaved={savedProviderIds.has(String(prov.id))}
                  onToggleSave={handleToggleSaveProvider}
                  cardWidth={estimatedProviderCardWidth}
                  fillHeight={false}
                  noBottomMargin={providerCols > 1}
                />
              ) : null}
            </View>
          );
        })}
      </View>
    ));
  };

  // Desktop Pagination Bar (shows only when > 48 results exist on Web Desktop)
  const renderPaginationBar = () => {
    if (!shouldPaginate || totalPages <= 1) return null;
    const pageItems = getPaginationRange(safeCurrentPage, totalPages);

    return (
      <View style={[styles.paginationWrap, { borderTopColor: hairlineColor }]}>
        <Text style={[styles.paginationMetaTxt, { color: secondaryText }]}>
          Showing {pageStartItem}–{pageEndItem} of {currentListCount}
        </Text>

        <View style={styles.paginationControls}>
          <TouchableOpacity
            activeOpacity={0.75}
            disabled={safeCurrentPage === 1}
            onPress={() => handleChangePage(safeCurrentPage - 1)}
            style={[
              styles.pageNavBtn,
              {
                borderColor: colors.borderStrong,
                backgroundColor: colors.surface,
              },
              safeCurrentPage === 1 && styles.pageNavBtnDisabled,
            ]}
          >
            <Text style={[styles.pageNavTxt, { color: primaryText }]}>‹ Prev</Text>
          </TouchableOpacity>

          {pageItems.map((entry, idx) =>
            entry === '...' ? (
              <Text
                key={`ellipsis-${idx}`}
                style={[styles.pageEllipsis, { color: colors.textMuted }]}
              >
                …
              </Text>
            ) : (
              <TouchableOpacity
                key={`page-${entry}`}
                activeOpacity={0.8}
                onPress={() => handleChangePage(entry)}
                style={[
                  styles.pageNumBtn,
                  {
                    borderColor:
                      entry === safeCurrentPage
                        ? isDark
                          ? colors.brand
                          : '#18181B'
                        : 'transparent',
                    backgroundColor:
                      entry === safeCurrentPage
                        ? isDark
                          ? colors.brand
                          : '#18181B'
                        : 'transparent',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.pageNumTxt,
                    {
                      color:
                        entry === safeCurrentPage
                          ? isDark
                            ? '#18181B'
                            : '#FFFFFF'
                          : primaryText,
                    },
                    entry === safeCurrentPage && { fontWeight: '800' },
                  ]}
                >
                  {entry}
                </Text>
              </TouchableOpacity>
            )
          )}

          <TouchableOpacity
            activeOpacity={0.75}
            disabled={safeCurrentPage === totalPages}
            onPress={() => handleChangePage(safeCurrentPage + 1)}
            style={[
              styles.pageNavBtn,
              {
                borderColor: colors.borderStrong,
                backgroundColor: colors.surface,
              },
              safeCurrentPage === totalPages && styles.pageNavBtnDisabled,
            ]}
          >
            <Text style={[styles.pageNavTxt, { color: primaryText }]}>Next ›</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: pageBg }]}>
      {showDesktopCategoryOnly ? (
        <>
          {renderSearchHeader(false)}

          {/* DESKTOP BORDERLESS SPLIT VIEW: Aligned to pageMaxWidth & pagePaddingH */}
          <View
            style={[
              styles.desktopOnlyWrap,
              {
                backgroundColor: colors.surface,
                paddingHorizontal: pagePaddingH,
                paddingBottom: categoryPanelBottomGap,
              },
            ]}
          >
            <View style={[styles.desktopOnlyInner, { maxWidth: pageMaxWidth }]}>
              <View style={styles.desktopOpenSplitRow}>
                {/* Left Column: Main Categories Rail separated by one subtle vertical hairline */}
                <View
                  style={[
                    styles.desktopLeftRail,
                    {
                      width: desktopRailWidth,
                      borderRightColor: hairlineColor,
                    },
                  ]}
                >
                  <View style={styles.desktopRailHeaderRow}>
                    <Text style={[styles.railSectionOverline, { color: colors.textMuted }]}>
                      MAIN CATEGORIES (15)
                    </Text>
                    {selectedMainCat !== 'All' && (
                      <TouchableOpacity
                        activeOpacity={0.75}
                        onPress={handleSelectAllCategories}
                        style={Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null}
                      >
                        <Text
                          style={[
                            styles.railResetTxt,
                            { color: isDark ? '#FDCB02' : '#18181B' },
                          ]}
                        >
                          Reset to All
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>

                  <ScrollView
                    style={styles.panelScrollArea}
                    contentContainerStyle={styles.leftRailScrollContent}
                    showsVerticalScrollIndicator={true}
                    nestedScrollEnabled
                  >
                    {COMPLETE_CATEGORIES.map((cat) => {
                      const isActiveRail = desktopPreviewMainObj.name === cat.name;
                      return (
                        <TouchableOpacity
                          key={cat.name}
                          activeOpacity={0.8}
                          onPress={() => handleDesktopSelectMainRail(cat.name)}
                          style={[
                            styles.desktopRailRow,
                            isActiveRail && {
                              backgroundColor: isDark ? '#27272C' : '#18181B',
                            },
                          ]}
                        >
                          <Text style={styles.desktopRailIcon}>{cat.icon}</Text>
                          <Text
                            style={[
                              styles.desktopRailTxt,
                              {
                                color: isActiveRail
                                  ? isDark
                                    ? '#FDCB02'
                                    : '#FFFFFF'
                                  : primaryText,
                              },
                              isActiveRail && { fontWeight: '700' },
                            ]}
                            numberOfLines={2}
                          >
                            {cat.name}
                          </Text>
                          <Text
                            style={[
                              styles.desktopRailChevron,
                              {
                                color: isActiveRail
                                  ? isDark
                                    ? '#FDCB02'
                                    : '#FFFFFF'
                                  : colors.textMuted,
                              },
                            ]}
                          >
                            ›
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>

                {/* Right Column: Service Type & Specific Services (Clean Open Multi-Column Typography) */}
                <View
                  style={[
                    styles.desktopRightPane,
                    {
                      paddingLeft: rightPanePadLeft,
                      paddingRight: rightPanePadRight,
                    },
                  ]}
                >
                  <View style={[styles.desktopRightHeader, { borderBottomColor: hairlineColor }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 }}>
                      <Text style={{ fontSize: 24 }}>{desktopPreviewMainObj.icon}</Text>
                      <View style={{ flexShrink: 1 }}>
                        <Text style={[styles.desktopRightTitle, { color: primaryText }]}>
                          {desktopPreviewMainObj.name}
                        </Text>
                        <Text style={[styles.desktopRightSub, { color: secondaryText }]}>
                          {desktopPreviewMainObj.tagline}
                        </Text>
                      </View>
                    </View>

                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                      <TouchableOpacity
                        style={[styles.viewAllMainPill, { backgroundColor: colors.brand }]}
                        onPress={() =>
                          handlePickCategorySelection(desktopPreviewMainObj.name, 'All', 'All')
                        }
                      >
                        <Text style={styles.viewAllMainPillTxt}>
                          View All →
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.minimizeTextBtn}
                        onPress={() => setDesktopCatsExpanded(false)}
                      >
                        <Text style={[styles.minimizeTextBtnTxt, { color: secondaryText }]}>
                          Minimize ▲
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <ScrollView
                    key={desktopPreviewMainObj.name}
                    style={styles.panelScrollArea}
                    contentContainerStyle={styles.rightPaneScrollContent}
                    showsVerticalScrollIndicator={true}
                    nestedScrollEnabled
                  >
                    <View style={[styles.desktopSubColumnsGrid, { columnGap: rightColGap, rowGap: 24 }]}>
                      {desktopPreviewMainObj.midCats.map((midGroup) => {
                        const isMidSelected =
                          selectedMainCat === desktopPreviewMainObj.name &&
                          selectedMidCat === midGroup.title &&
                          selectedSubCat === 'All';

                        return (
                          <View
                            key={midGroup.title}
                            style={[
                              styles.desktopOpenGroupCol,
                              { width: serviceTypeColWidth },
                            ]}
                          >
                            {/* Service Type Heading */}
                            <TouchableOpacity
                              activeOpacity={0.75}
                              onPress={() =>
                                handlePickCategorySelection(
                                  desktopPreviewMainObj.name,
                                  midGroup.title,
                                  'All'
                                )
                              }
                              style={[
                                styles.desktopSubGroupHeader,
                                { borderBottomColor: isMidSelected ? colors.brand : hairlineColor },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.desktopSubGroupTitle,
                                  {
                                    color: isMidSelected
                                      ? isDark
                                        ? '#FDCB02'
                                        : '#18181B'
                                      : primaryText,
                                  },
                                ]}
                              >
                                {midGroup.title}
                              </Text>
                              <Text style={[styles.desktopSubGroupArrow, { color: colors.textMuted }]}>
                                ›
                              </Text>
                            </TouchableOpacity>

                            {/* Specific Services Links */}
                            <View style={styles.desktopSubLinksList}>
                              {midGroup.subs.map((subName) => {
                                const isSubActive =
                                  selectedMainCat === desktopPreviewMainObj.name &&
                                  selectedSubCat === subName;
                                return (
                                  <TouchableOpacity
                                    key={subName}
                                    activeOpacity={0.7}
                                    style={[
                                      styles.desktopSubLinkRow,
                                      isSubActive && {
                                        backgroundColor: colors.brandSoft,
                                      },
                                    ]}
                                    onPress={() =>
                                      handlePickCategorySelection(
                                        desktopPreviewMainObj.name,
                                        midGroup.title,
                                        subName
                                      )
                                    }
                                  >
                                    <Text
                                      style={[
                                        styles.desktopSubLinkTxt,
                                        {
                                          color: isSubActive
                                            ? isDark
                                              ? '#FDCB02'
                                              : '#18181B'
                                            : secondaryText,
                                        },
                                        isSubActive && { fontWeight: '700' },
                                      ]}
                                    >
                                      {isSubActive ? '✓ ' : ''}
                                      {subName}
                                    </Text>
                                  </TouchableOpacity>
                                );
                              })}
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  </ScrollView>
                </View>
              </View>
            </View>
          </View>
        </>
      ) : (
        /* NORMAL BROWSE MODE: Shared Hero Banner (scrolls away) -> Sticky Inline Categories + Search Bar -> Filters -> Pro Providers / Packages */
        <ScrollView
          ref={mainScrollRef}
          style={[styles.mainScroll, { backgroundColor: pageBg }]}
          showsVerticalScrollIndicator={true}
          contentContainerStyle={{ paddingBottom: bottomClearance }}
          nestedScrollEnabled
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.brand}
              colors={[colors.brand]}
            />
          }
        >
          {/* Hero Banner Carousel (scrolls away naturally) */}
          <View style={[styles.heroBannerWrap, { backgroundColor: pageBg }]}>
            <RegionalHeroBannerCarousel
              ads={activeAds}
              selectedState={bannerSelectedState}
              loading={adsLoading}
            />
          </View>

          {renderSearchHeader(true)}

          {/* Filter Bar (Aligned with Pro Providers) */}
          <View
            style={[
              styles.filterBar,
              {
                backgroundColor: colors.surface,
                borderBottomColor: hairlineColor,
                paddingHorizontal: pagePaddingH,
              },
            ]}
          >
            <View style={[styles.filterBarInner, { maxWidth: pageMaxWidth }]}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filterBarScroll}
              >
                {selectedMainCat !== 'All' && (
                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: colors.brandSoft,
                        borderColor: colors.brand,
                      },
                      Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null,
                    ]}
                    onPress={handleSelectAllCategories}
                  >
                    <Text
                      style={[
                        styles.filterChipTxt,
                        {
                          color: isDark ? colors.brand : '#18181B',
                          fontWeight: '700',
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {activeCategoryDisplay} ✕
                    </Text>
                  </TouchableOpacity>
                )}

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

                <TouchableOpacity
                  activeOpacity={0.8}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor:
                        totalSavedCount > 0 ? colors.brandSoft : colors.surface,
                      borderColor:
                        totalSavedCount > 0 ? colors.brand : colors.borderStrong,
                    },
                  ]}
                  onPress={() => router.push('/saved')}
                >
                  <Text
                    style={[
                      styles.filterChipTxt,
                      {
                        color:
                          totalSavedCount > 0
                            ? isDark
                              ? colors.brand
                              : '#18181B'
                            : primaryText,
                      },
                      totalSavedCount > 0 && { fontWeight: '800' },
                    ]}
                  >
                    {totalSavedCount > 0 ? `♥ Saved (${totalSavedCount})` : '♡ Saved'}
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>

          {/* Segmented Switcher: Pro Providers vs Packages */}
          <View
            style={[
              styles.segmentedBar,
              {
                backgroundColor: colors.surface,
                borderBottomColor: hairlineColor,
                paddingHorizontal: pagePaddingH,
              },
            ]}
          >
            <View style={[styles.segmentedInner, { maxWidth: pageMaxWidth }]}>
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
          <View
            style={[
              styles.metaRowWrap,
              {
                backgroundColor: pageBg,
                paddingHorizontal: pagePaddingH,
                paddingTop: isDesktopView ? 18 : 12,
                paddingBottom: isDesktopView ? 8 : 4,
              },
            ]}
          >
            <View style={[styles.metaRowInner, { maxWidth: pageMaxWidth }]}>
              <Text style={[styles.countTxt, { color: secondaryText }]}>
                {shouldPaginate && totalPages > 1
                  ? `${pageStartItem}–${pageEndItem} of ${currentListCount} `
                  : `${currentListCount} `}
                {resultTab === 'providers'
                  ? currentListCount === 1
                    ? 'Pro provider'
                    : 'Pro providers'
                  : currentListCount === 1
                  ? 'package'
                  : 'packages'}
                {activeCategoryDisplay ? ` in ${activeCategoryDisplay}` : ''}
              </Text>
              <TouchableOpacity onPress={() => setActiveModal('sort')}>
                <Text style={[styles.sortTxt, { color: secondaryText }]}>
                  Sort: <Text style={{ color: primaryText, fontWeight: '800' }}>{sortBy} ⌄</Text>
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Direct Cards Display: Airy Pure White 4-Col 4:3 Cards (48/page) OR Packages */}
          <View
            style={[
              styles.resultsContentWrap,
              {
                backgroundColor: pageBg,
                paddingHorizontal: pagePaddingH,
                paddingTop: isDesktopView ? 14 : 12,
              },
            ]}
          >
            <View style={{ width: '100%', maxWidth: pageMaxWidth, alignSelf: 'center' }}>
              {loading && !refreshing ? (
                <ActivityIndicator size="large" color={colors.brand} style={{ marginVertical: 48 }} />
              ) : resultTab === 'providers' ? (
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
                  <>
                    <View
                      style={styles.providersRowsContainer}
                      onLayout={(e) => {
                        const w = Math.round(e.nativeEvent.layout.width);
                        if (w > 0 && Math.abs(w - measuredGridWidth) > 2) {
                          setMeasuredGridWidth(w);
                        }
                      }}
                    >
                      {renderProvidersGrid()}
                    </View>
                    {renderPaginationBar()}
                  </>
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
                <>
                  <View style={styles.waterfallGrid}>
                    {pagedPackages.map((item, idx) => (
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
                  {renderPaginationBar()}
                </>
              )}
            </View>
          </View>
        </ScrollView>
      )}

      {/* MOBILE FIVERR IOS 2-STEP CATEGORY MODAL */}
      <Modal
        visible={mobileCatModalVisible}
        animationType="slide"
        onRequestClose={() => {
          if (mobileInspectMainCat) {
            setMobileInspectMainCat(null);
          } else {
            setMobileCatModalVisible(false);
          }
        }}
      >
        <SafeAreaView style={[styles.fiverrCatScreen, { backgroundColor: colors.surface }]}>
          {!mobileInspectMainCat ? (
            <View style={{ flex: 1 }}>
              <View style={[styles.fiverrCatTopBar, { borderBottomColor: hairlineColor }]}>
                <TouchableOpacity
                  style={styles.circleIconBtn}
                  onPress={() => setMobileCatModalVisible(false)}
                >
                  <Text style={[styles.circleIconTxt, { color: primaryText }]}>✕</Text>
                </TouchableOpacity>
                <Text style={[styles.fiverrCatHeaderTitle, { color: primaryText }]}>
                  Categories
                </Text>
                <View style={{ width: 38 }} />
              </View>

              <View style={{ paddingHorizontal: 18, paddingTop: 14, paddingBottom: 10 }}>
                <View
                  style={[
                    styles.modalSearchPill,
                    {
                      backgroundColor: isDark ? colors.surfaceElevated : '#F8FAFC',
                      borderColor: colors.borderStrong,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 15, marginRight: 8 }}>🔍</Text>
                  <TextInput
                    style={[styles.searchInput, { color: primaryText }]}
                    placeholder="Search categories or services"
                    placeholderTextColor={colors.textMuted}
                    value={modalCatSearch}
                    onChangeText={setModalCatSearch}
                  />
                  {modalCatSearch.length > 0 && (
                    <TouchableOpacity onPress={() => setModalCatSearch('')}>
                      <Text style={{ fontSize: 14, color: colors.textMuted, fontWeight: '700' }}>
                        ✕
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 60 }}
              >
                <TouchableOpacity
                  activeOpacity={0.7}
                  style={[styles.fiverrMainRow, { borderBottomColor: hairlineColor }]}
                  onPress={handleSelectAllCategories}
                >
                  <View style={styles.fiverrMainIconBox}>
                    <Text style={styles.fiverrMainEmoji}>✨</Text>
                  </View>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={[styles.fiverrMainTitle, { color: primaryText }]}>
                      All Categories
                    </Text>
                    <Text style={[styles.fiverrMainSub, { color: secondaryText }]}>
                      Browse all Pro providers & service packages
                    </Text>
                  </View>
                  <Text style={[styles.fiverrRowChevron, { color: colors.textMuted }]}>›</Text>
                </TouchableOpacity>

                {modalFilteredMainCats.map((cat) => (
                  <TouchableOpacity
                    key={cat.name}
                    activeOpacity={0.7}
                    style={[styles.fiverrMainRow, { borderBottomColor: hairlineColor }]}
                    onPress={() => setMobileInspectMainCat(cat)}
                  >
                    <View style={styles.fiverrMainIconBox}>
                      <Text style={styles.fiverrMainEmoji}>{cat.icon}</Text>
                    </View>
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={[styles.fiverrMainTitle, { color: primaryText }]}>
                        {cat.name}
                      </Text>
                      <Text
                        style={[styles.fiverrMainSub, { color: secondaryText }]}
                        numberOfLines={1}
                      >
                        {cat.summary}
                      </Text>
                    </View>
                    <Text style={[styles.fiverrRowChevron, { color: colors.textMuted }]}>›</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          ) : (
            <View style={{ flex: 1 }}>
              <View style={styles.fiverrDrillTopBar}>
                <TouchableOpacity
                  style={[
                    styles.circleBackBtn,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.borderStrong,
                    },
                  ]}
                  onPress={() => setMobileInspectMainCat(null)}
                >
                  <Text style={[styles.circleBackArrow, { color: primaryText }]}>‹</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.circleIconBtn}
                  onPress={() => {
                    setMobileCatModalVisible(false);
                    setMobileInspectMainCat(null);
                  }}
                >
                  <Text style={[styles.circleIconTxt, { color: primaryText }]}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.fiverrDrillScroll}
              >
                <View style={styles.fiverrDrillHero}>
                  <Text style={styles.fiverrDrillBigEmoji}>{mobileInspectMainCat.icon}</Text>
                  <Text style={[styles.fiverrDrillTitle, { color: primaryText }]}>
                    {mobileInspectMainCat.name}
                  </Text>
                  <Text style={[styles.fiverrDrillTagline, { color: secondaryText }]}>
                    {mobileInspectMainCat.tagline}
                  </Text>
                </View>

                <TouchableOpacity
                  activeOpacity={0.75}
                  style={[
                    styles.viewAllInMainBtn,
                    {
                      backgroundColor: isDark ? colors.surfaceElevated : '#FAFAFA',
                      borderColor: hairlineColor,
                    },
                  ]}
                  onPress={() =>
                    handlePickCategorySelection(mobileInspectMainCat.name, 'All', 'All')
                  }
                >
                  <Text style={[styles.viewAllInMainTxt, { color: primaryText }]}>
                    All {mobileInspectMainCat.name}
                  </Text>
                  <Text style={[styles.fiverrRowChevron, { color: colors.textMuted }]}>›</Text>
                </TouchableOpacity>

                {mobileInspectMainCat.midCats.map((midGroup) => (
                  <View key={midGroup.title} style={styles.fiverrGroupSection}>
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() =>
                        handlePickCategorySelection(
                          mobileInspectMainCat.name,
                          midGroup.title,
                          'All'
                        )
                      }
                    >
                      <Text style={[styles.fiverrGroupOverline, { color: colors.textMuted }]}>
                        {midGroup.title.toUpperCase()}
                      </Text>
                    </TouchableOpacity>

                    {midGroup.subs.map((subName) => (
                      <TouchableOpacity
                        key={subName}
                        activeOpacity={0.7}
                        style={styles.fiverrSubListRow}
                        onPress={() =>
                          handlePickCategorySelection(
                            mobileInspectMainCat.name,
                            midGroup.title,
                            subName
                          )
                        }
                      >
                        <Text style={[styles.fiverrSubListTxt, { color: primaryText }]}>
                          {subName}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                ))}
              </ScrollView>
            </View>
          )}
        </SafeAreaView>
      </Modal>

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
  container: {
    flex: 1,
    ...Platform.select({
      web: { minHeight: 0 } as any,
      default: {},
    }),
  },
  mainScroll: {
    flex: 1,
    ...Platform.select({
      web: {
        minHeight: 0,
        overflowY: 'auto',
      } as any,
      default: {},
    }),
  },
  heroBannerWrap: {
    width: '100%',
  },
  topHeader: {
    paddingTop: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    zIndex: 20,
  },
  headerInner: {
    width: '100%',
    alignSelf: 'center',
  },
  searchBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  searchBarRowCompact: {
    gap: 8,
  },
  categoryMenuBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 10,
    paddingVertical: 9,
    marginLeft: -10,
    borderRadius: 999,
    flexShrink: 0,
  },
  categoryMenuBtnCompact: {
    gap: 6,
    paddingHorizontal: 6,
    paddingVertical: 8,
    marginLeft: -6,
  },
  categoryMenuTxt: {
    fontFamily: FONT_SANS,
    fontSize: 15,
    fontWeight: '500',
    letterSpacing: -0.1,
    lineHeight: 20,
  },
  categoryMenuTxtCompact: {
    fontSize: 13.5,
  },
  categoryActiveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#FDCB02',
    marginLeft: -2,
  },
  searchBox: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 16,
    height: 44,
  },
  searchIcon: { fontSize: 15, marginRight: 10 },
  searchInput: { fontFamily: FONT_SANS, flex: 1, minWidth: 0, fontSize: 14, ...webNoOutline },
  clearBtn: { fontSize: 14, fontWeight: '700', paddingLeft: 8 },

  // DESKTOP BORDERLESS SPLIT CATEGORY VIEW
  desktopOnlyWrap: {
    flex: 1,
    width: '100%',
    ...Platform.select({
      web: { minHeight: 0 } as any,
      default: {},
    }),
  },
  desktopOnlyInner: {
    flex: 1,
    width: '100%',
    alignSelf: 'center',
    ...Platform.select({
      web: { minHeight: 0 } as any,
      default: {},
    }),
  },
  panelScrollArea: {
    flex: 1,
    ...Platform.select({
      web: {
        minHeight: 0,
        overflowY: 'auto',
      } as any,
      default: {},
    }),
  },

  // Open Split Layout
  desktopOpenSplitRow: {
    flex: 1,
    flexDirection: 'row',
    ...Platform.select({
      web: { minHeight: 0 } as any,
      default: {},
    }),
  },
  desktopLeftRail: {
    height: '100%',
    borderRightWidth: 1,
    paddingTop: 14,
    paddingRight: 10,
    ...Platform.select({
      web: { minHeight: 0 } as any,
      default: {},
    }),
  },
  desktopRailHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    marginBottom: 10,
    gap: 8,
  },
  leftRailScrollContent: {
    paddingBottom: 24,
  },
  railSectionOverline: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  railResetTxt: {
    fontFamily: FONT_SANS,
    fontSize: 12,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  desktopRailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 8,
    marginBottom: 2,
    gap: 9,
  },
  desktopRailIcon: {
    fontSize: 15,
    width: 22,
    textAlign: 'center',
  },
  desktopRailTxt: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 18,
    fontWeight: '500',
  },
  desktopRailChevron: {
    fontSize: 15,
    fontWeight: '700',
  },

  desktopRightPane: {
    flex: 1,
    height: '100%',
    paddingTop: 14,
    ...Platform.select({
      web: { minHeight: 0 } as any,
      default: {},
    }),
  },
  desktopRightHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    paddingBottom: 12,
    marginBottom: 18,
    borderBottomWidth: 1,
    gap: 12,
  },
  rightPaneScrollContent: {
    paddingBottom: 28,
  },
  desktopRightTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  desktopRightSub: {
    fontSize: 12.5,
    marginTop: 2,
  },
  viewAllMainPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  viewAllMainPillTxt: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#18181B',
  },
  minimizeTextBtn: {
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  minimizeTextBtnTxt: {
    fontSize: 12.5,
    fontWeight: '700',
  },

  desktopSubColumnsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
  },
  desktopOpenGroupCol: {},
  desktopSubGroupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 7,
    marginBottom: 6,
    borderBottomWidth: 1,
  },
  desktopSubGroupTitle: {
    fontSize: 14,
    fontWeight: '800',
    flexShrink: 1,
  },
  desktopSubGroupArrow: {
    fontSize: 15,
    fontWeight: '700',
  },
  desktopSubLinksList: {
    gap: 2,
  },
  desktopSubLinkRow: {
    paddingVertical: 5,
    paddingHorizontal: 4,
    borderRadius: 6,
  },
  desktopSubLinkTxt: {
    fontSize: 13.5,
    lineHeight: 19,
  },

  // Mobile Fiverr iOS 2-Step Category Modal
  fiverrCatScreen: {
    flex: 1,
  },
  fiverrCatTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  fiverrCatHeaderTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  circleIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  circleIconTxt: {
    fontSize: 18,
    fontWeight: '600',
  },
  modalSearchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 16,
    height: 44,
  },
  fiverrMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 17,
    borderBottomWidth: 1,
  },
  fiverrMainIconBox: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  fiverrMainEmoji: {
    fontSize: 24,
  },
  fiverrMainTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 3,
  },
  fiverrMainSub: {
    fontSize: 13,
    fontWeight: '400',
  },
  fiverrRowChevron: {
    fontSize: 18,
    fontWeight: '500',
  },

  fiverrDrillTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
  },
  circleBackBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  circleBackArrow: {
    fontSize: 24,
    fontWeight: '500',
    marginTop: -2,
  },
  fiverrDrillScroll: {
    paddingHorizontal: 22,
    paddingBottom: 80,
  },
  fiverrDrillHero: {
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 24,
  },
  fiverrDrillBigEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  fiverrDrillTitle: {
    fontSize: 23,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  fiverrDrillTagline: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  viewAllInMainBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 22,
  },
  viewAllInMainTxt: {
    fontSize: 15,
    fontWeight: '700',
  },
  fiverrGroupSection: {
    marginBottom: 24,
  },
  fiverrGroupOverline: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 12,
  },
  fiverrSubListRow: {
    paddingVertical: 13,
  },
  fiverrSubListTxt: {
    fontSize: 16,
    fontWeight: '600',
  },

  // Filter & Segmented Bars
  filterBar: {
    borderBottomWidth: 1,
    paddingVertical: 10,
  },
  filterBarInner: {
    width: '100%',
    alignSelf: 'center',
  },
  filterBarScroll: {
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

  metaRowWrap: {},
  metaRowInner: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  countTxt: { fontSize: 12.5, fontWeight: '600' },
  sortTxt: { fontSize: 12.5, fontWeight: '500' },

  resultsContentWrap: {},
  providersRowsContainer: {
    width: '100%',
  },
  providerGridRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    width: '100%',
  },
  providerGridCell: {
    flex: 1,
    minWidth: 0,
  },
  providerSingleRow: {
    width: '100%',
  },
  providerSingleCell: {
    width: '100%',
  },
  waterfallGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },

  // Desktop Pagination Bar
  paginationWrap: {
    marginTop: 32,
    paddingTop: 22,
    paddingBottom: 12,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
  },
  paginationMetaTxt: {
    fontSize: 13,
    fontWeight: '500',
  },
  paginationControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pageNavBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  pageNavBtnDisabled: {
    opacity: 0.4,
  },
  pageNavTxt: {
    fontSize: 13,
    fontWeight: '600',
  },
  pageNumBtn: {
    minWidth: 36,
    height: 36,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageNumTxt: {
    fontSize: 13,
    fontWeight: '600',
  },
  pageEllipsis: {
    paddingHorizontal: 4,
    fontSize: 14,
    fontWeight: '600',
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