// app/become-seller.tsx (Removed Quote Info + Service Hours Options + Granular Johor Areas + Category-Linked Skill Chips)
import * as ImagePicker from 'expo-image-picker';
import { router, useNavigation } from 'expo-router';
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

const SERVICE_HOURS_OPTIONS = [
  'Mon – Fri (9:00 AM – 6:00 PM)',
  'Mon – Sat (9:00 AM – 6:00 PM)',
  'Daily / 7 Days a Week',
  'Weekends & Public Holidays',
  'Evening / After Office Hours',
  '24/7 Emergency Service',
  'By Appointment Only',
];

const SUB_CATEGORIES_BY_MAIN: Record<string, string[]> = {
  'Home Services & Cleaning': [
    'House Cleaning',
    'Air Conditioning',
    'Plumbing',
    'Electrical',
    'Handyman',
    'Pest Control',
    'Appliance Repair',
  ],
  'Construction & Renovation': [
    'House Renovation',
    'Painting',
    'Carpentry & Cabinet',
    'Roofing & Waterproofing',
    'Flooring & Tiling',
    'Ceiling & Partition',
    'Metal & Glass Works',
  ],
  'Automotive Services': [
    'Car Repair & Maintenance',
    'Car Aircond',
    'Car Wash & Detailing',
    'Tyre & Wheel',
    'Car Accessories',
    'Roadside Assistance',
    'Motorcycle Services',
  ],
  'Moving & Logistics': [
    'Moving Services',
    'Lorry & Transportation',
    'Delivery Services',
    'Packing Services',
    'Storage',
  ],
  'Business & Professional Services': [
    'Accounting & Bookkeeping',
    'Company Secretarial',
    'Business Consulting',
    'Human Resources',
    'Legal Services',
    'Insurance Services',
    'Real Estate',
  ],
  'IT & Digital Technology': [
    'Computer & IT Support',
    'Networking',
    'Website & App Development',
    'Software & Automation',
    'AI Services',
    'Smart Home & Security Technology',
  ],
  'Design, Marketing & Creative': [
    'Graphic Design',
    'Digital Marketing',
    'Website & UI Design',
    'Writing & Translation',
    'Video Production',
    'Photography',
    'Printing & Signage',
  ],
  'Events & Entertainment': [
    'Event Planning',
    'Event Catering',
    'Event Equipment Rental',
    'Entertainment',
    'Event Decoration',
  ],
  'Education & Coaching': [
    'Academic Tuition',
    'Language Classes',
    'Music Lessons',
    'Sports Coaching',
    'Professional Training',
    'Arts & Hobbies',
  ],
  'Beauty & Personal Wellness': [
    'Hair Services',
    'Beauty Services',
    'Nail Services',
    'Massage & Spa',
    'Personal Styling',
  ],
  'Healthcare & Caregiving': [
    'Home Nursing',
    'Caregiver',
    'Physiotherapy',
    'Fitness & Nutrition',
    'Childcare',
  ],
  'Pet Services': [
    'Pet Grooming',
    'Pet Sitting',
    'Pet Training',
    'Pet Transportation',
    'Pet Walking & Care',
  ],
  'Gardening & Outdoor Services': [
    'Gardening',
    'Landscape',
    'Outdoor Cleaning',
    'Swimming Pool',
    'Solar Services',
  ],
  'Laundry & Garment Care': [
    'Laundry',
    'Tailoring & Alteration',
    'Shoe & Bag Care',
  ],
  'Rental & Equipment Services': [
    'Vehicle Rental',
    'Construction Equipment',
    'Home Equipment',
    'Event Equipment',
    'Space Rental',
  ],
};

const SKILLS_BY_CATEGORY: Record<string, string[]> = {
  'Home Services & Cleaning': [
    'General House Cleaning',
    'Deep Cleaning',
    'Move-In / Out Cleaning',
    'Aircond Chemical Wash',
    'Aircond Gas Refill',
    'Aircond Repair & Install',
    'Pipe Leak Repair',
    'Toilet & Sink Repair',
    'Water Heater Install',
    'Electrical Wiring & DB',
    'Ceiling Fan & Lighting',
    'Furniture Assembly',
    'Termite & Pest Control',
    'Washing Machine & Fridge Repair',
  ],
  'Construction & Renovation': [
    'Full House Renovation',
    'Kitchen Cabinet & Tabletop',
    'Built-in Wardrobe',
    'Interior & Exterior Painting',
    'Roof Leak & Waterproofing',
    'Floor & Wall Tiling',
    'Plaster Ceiling & Partition',
    'Autogate & Metal Grille',
    'Aluminium & Glass Works',
    'Hacking & Masonry',
  ],
  'Automotive Services': [
    'Engine Overhaul & Repair',
    'Regular Car Servicing',
    'Brake & Suspension',
    'Car Aircond Flushing & Gas',
    'Car Wash & Detailing',
    'Ceramic Coating & Polish',
    'Tyre & Alignment',
    'Battery & Jump Start',
    'Dashcam & Android Player',
    '24/7 Car Towing',
  ],
  'Moving & Logistics': [
    'House Moving',
    'Office Relocation',
    '1-Ton Lorry',
    '3-Ton Lorry',
    '5-Ton Lorry',
    'Manpower Loading & Unloading',
    'Furniture Wrapping & Packing',
    'Piano & Safe Moving',
    'Bulky Waste Disposal',
    'Same-Day Express Delivery',
  ],
  'Business & Professional Services': [
    'Bookkeeping & Accounting',
    'Income Tax & SST Filing',
    'Payroll & EPF/SOCSO',
    'Sdn Bhd / SSM Registration',
    'Company Secretarial',
    'Contract & Legal Drafting',
    'Motor & Business Insurance',
    'Property Sales & Rental',
  ],
  'IT & Digital Technology': [
    'PC & Laptop Repair',
    'Data Recovery',
    'WiFi & Mesh Networking',
    'CCTV & Alarm Installation',
    'Smart Door Lock Setup',
    'Website & E-Commerce Dev',
    'Mobile App Development',
    'AI Chatbot & Automation',
    'POS & Office IT Support',
  ],
  'Design, Marketing & Creative': [
    'Logo & Brand Identity',
    'Social Media Poster & Banner',
    'Packaging & Menu Design',
    'Facebook & Instagram Ads',
    'Google Ads & SEO',
    'TikTok Content & Ads',
    'Video Shooting & Editing',
    'Product & Event Photography',
    'Signboard & Sticker Printing',
  ],
  'Events & Entertainment': [
    'Event Planning & Coordination',
    'Halal / Buffet Catering',
    'Canopy, Tables & Chairs Rental',
    'PA Sound & Lighting System',
    'Emcee & Live Band',
    'Balloon & Floral Backdrop',
    'Wedding Decoration',
  ],
  'Education & Coaching': [
    'Primary & Secondary Tuition',
    'SPM / IGCSE Exam Prep',
    'Mathematics & Science',
    'English & Mandarin Classes',
    'Bahasa Melayu Classes',
    'Piano & Guitar Lessons',
    'Basketball & Badminton Coaching',
    'Swimming Lessons',
  ],
  'Beauty & Personal Wellness': [
    'Haircut & Styling',
    'Hair Coloring & Treatment',
    'Facial & Skincare',
    'Bridal & Event Makeup',
    'Eyebrow Embroidery & Lashes',
    'Manicure & Pedicure',
    'Postnatal & Body Massage',
  ],
  'Healthcare & Caregiving': [
    'Home Nursing Care',
    'Elderly Caregiver',
    'Post-Surgery Recovery Care',
    'Sports & Rehab Physiotherapy',
    'Personal Fitness Trainer',
    'Babysitting & Confinement Care',
  ],
  'Pet Services': [
    'Dog Grooming & Bath',
    'Cat Grooming & Bath',
    'Home Pet Boarding',
    'Pet Daycare & Sitting',
    'Dog Obedience Training',
    'Pet Taxi & Relocation',
  ],
  'Gardening & Outdoor Services': [
    'Grass Cutting & Lawn Care',
    'Tree Trimming & Removal',
    'Landscape Design',
    'High-Pressure Water Jet Wash',
    'Swimming Pool Cleaning',
    'Solar Panel Cleaning',
  ],
  'Laundry & Garment Care': [
    'Wash, Dry & Fold',
    'Dry Cleaning & Curtains',
    'Pickup & Delivery Laundry',
    'Clothes & Suit Alteration',
    'Custom Tailoring',
    'Shoe & Bag Cleaning & Repair',
  ],
  'Rental & Equipment Services': [
    'Car & MPV Rental',
    'Van & Lorry Rental',
    'Scaffolding & Power Tools',
    'Cleaning Machine Rental',
    'Event Canopy & Sound Rental',
    'Studio & Event Space Rental',
  ],
};

const SERVICE_CATEGORIES = Object.keys(SUB_CATEGORIES_BY_MAIN);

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

const parseJsonArray = (val: any): string[] => {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  try { return JSON.parse(val); } catch { return []; }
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

const optimizeImageBlob = async (uri: string, maxWidth = 1080): Promise<Blob> => {
  if (Platform.OS === 'web') {
    try {
      const compressedDataUrl: string = await new Promise((resolve) => {
        const img = new (window as any).Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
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
          if (!ctx) return resolve(uri);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, targetW, targetH);
          resolve(canvas.toDataURL('image/jpeg', 0.8));
        };
        img.onerror = () => resolve(uri);
        img.src = uri;
      });
      const res = await fetch(compressedDataUrl);
      return await res.blob();
    } catch {}
  }
  const fallbackRes = await fetch(uri);
  return await fallbackRes.blob();
};

export default function BecomeSellerScreen() {
  const navigation = useNavigation();
  const scrollRef = useRef<ScrollView>(null);
  const { colors, isDark } = useTheme();

  const [loading, setLoading] = useState(false);
  const [uploadingLicense, setUploadingLicense] = useState(false);
  const [uploadingPortfolio, setUploadingPortfolio] = useState(false);
  const [initLoading, setInitLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const [avatarUrl, setAvatarUrl] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);

  const [primaryCategory, setPrimaryCategory] = useState(SERVICE_CATEGORIES[0]);
  const [subCategory, setSubCategory] = useState('');

  const [selectedLangs, setSelectedLangs] = useState<string[]>(['English']);
  const [customLang, setCustomLang] = useState('');

  const [country, setCountry] = useState<'Malaysia' | 'Singapore'>('Malaysia');
  const [serviceState, setServiceState] = useState('Johor');
  const [selectedAreas, setSelectedAreas] = useState<string[]>([]);
  const [customArea, setCustomArea] = useState('');

  const [title, setTitle] = useState('');
  const [about, setAbout] = useState('');

  // Service Hours (Preset options + optional custom hours)
  const [selectedHours, setSelectedHours] = useState<string[]>(['Mon – Sat (9:00 AM – 6:00 PM)']);
  const [customHours, setCustomHours] = useState('');

  // Main Skills (Preset chips + optional custom skills)
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [customSkills, setCustomSkills] = useState('');

  const [workExp, setWorkExp] = useState('');
  const [education, setEducation] = useState('');

  const [licenseType, setLicenseType] = useState(OFFICIAL_LICENSE_TYPES.Malaysia[0]);
  const [certifications, setCertifications] = useState('');
  const [licenseDocUrl, setLicenseDocUrl] = useState('');
  const [licenseVerified, setLicenseVerified] = useState(false);

  const [portfolioImages, setPortfolioImages] = useState<string[]>([]);
  const [portfolioLinks, setPortfolioLinks] = useState<string[]>(['']);
  const [videoLinks, setVideoLinks] = useState<string[]>(['']);

  const [isCatOpen, setIsCatOpen] = useState(false);
  const [isSubCatOpen, setIsSubCatOpen] = useState(false);
  const [isLangOpen, setIsLangOpen] = useState(false);
  const [isCountryOpen, setIsCountryOpen] = useState(false);
  const [isStateOpen, setIsStateOpen] = useState(false);
  const [isLicTypeOpen, setIsLicTypeOpen] = useState(false);

  const showBanner = (type: 'error' | 'success', text: string) => {
    setFeedback({ type, text });
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  useEffect(() => {
    async function fetchProfile() {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
        if (data) {
          setAvatarUrl(data.avatar_url || '');
          setDisplayName(data.display_name || data.full_name || '');
          setWhatsappNumber(data.whatsapp_number || '');
          setIsSubscribed(!!data.is_subscribed);

          let resolvedMainCat = SERVICE_CATEGORIES[0];
          if (data.primary_category && SERVICE_CATEGORIES.includes(data.primary_category)) {
            resolvedMainCat = data.primary_category;
            setPrimaryCategory(data.primary_category);
          }
          const validSubs = SUB_CATEGORIES_BY_MAIN[resolvedMainCat] || [];
          if (data.sub_category && validSubs.includes(data.sub_category)) {
            setSubCategory(data.sub_category);
          }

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
            if (extra.length > 0) setCustomArea(extra.join(', '));
          }

          setTitle(data.title || '');
          setAbout(data.about || '');

          if (data.service_hours) {
            const splitHrs = String(data.service_hours)
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean);
            const matchedHrs = splitHrs.filter((h) => SERVICE_HOURS_OPTIONS.includes(h));
            const extraHrs = splitHrs.filter((h) => !SERVICE_HOURS_OPTIONS.includes(h));
            setSelectedHours(matchedHrs);
            if (extraHrs.length > 0) setCustomHours(extraHrs.join(', '));
          }

          if (data.skills_and_expertise) {
            const categorySkillPresets = SKILLS_BY_CATEGORY[resolvedMainCat] || [];
            const splitSkills = String(data.skills_and_expertise)
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean);
            const matchedSkills = splitSkills.filter((sk) => categorySkillPresets.includes(sk));
            const extraSkills = splitSkills.filter((sk) => !categorySkillPresets.includes(sk));
            setSelectedSkills(matchedSkills);
            if (extraSkills.length > 0) setCustomSkills(extraSkills.join(', '));
          }

          setWorkExp(data.work_experience || '');
          setEducation(data.education || '');
          setLicenseType(data.license_type || OFFICIAL_LICENSE_TYPES[resolvedCountry][0]);
          setCertifications(data.certifications || '');
          setLicenseDocUrl(data.license_doc_url || '');
          setLicenseVerified(!!data.license_verified);
          setPortfolioImages(parseJsonArray(data.portfolio_images));
          setPortfolioLinks(parseLinksList(data.portfolio_website));
          setVideoLinks(parseLinksList(data.intro_video));

          if (data.speak_language) {
            const splitLangs = data.speak_language.split(',').map((s: string) => s.trim()).filter(Boolean);
            const nativeMatch = splitLangs.filter((l: string) => POPULAR_LANGS.includes(l) || OTHER_LANGS.includes(l));
            const customMatch = splitLangs.filter((l: string) => !POPULAR_LANGS.includes(l) && !OTHER_LANGS.includes(l));
            setSelectedLangs(nativeMatch);
            if (customMatch.length > 0) setCustomLang(customMatch.join(', '));
          }
        } else {
          setDisplayName(session.user.email?.split('@')[0] || '');
        }
      }
      setInitLoading(false);
    }
    fetchProfile();
  }, []);

  const availableSubCategories = SUB_CATEGORIES_BY_MAIN[primaryCategory] || [];
  const availableSkillOptions = SKILLS_BY_CATEGORY[primaryCategory] || [];
  const locationDict = country === 'Singapore' ? SINGAPORE_LOCATIONS : MALAYSIA_LOCATIONS;
  const availableStates = Object.keys(locationDict);
  const currentStateDistricts = locationDict[serviceState] || [];

  const finalLangPreview = [...selectedLangs, ...(customLang.trim() ? [customLang.trim()] : [])].join(', ');
  const finalAreasPreview = [
    ...selectedAreas,
    ...customArea.split(',').map((s) => s.trim()).filter(Boolean),
  ];
  const finalHoursPreview = [
    ...selectedHours,
    ...customHours.split(',').map((s) => s.trim()).filter(Boolean),
  ].join(', ');
  const finalSkillsPreview = [
    ...selectedSkills,
    ...customSkills.split(',').map((s) => s.trim()).filter(Boolean),
  ].join(', ');

  const validLinks = portfolioLinks.map((l) => l.trim()).filter(Boolean);
  const validVideoLinks = videoLinks.map((v) => v.trim()).filter(Boolean);
  const hasPortfolioEvidence = portfolioImages.length > 0 || validLinks.length > 0;

  const strengthFields = [
    displayName,
    finalLangPreview,
    title,
    finalAreasPreview.length > 0 ? 'ok' : '',
    about,
    finalHoursPreview,
    finalSkillsPreview,
    workExp,
    certifications,
    validVideoLinks.length > 0 ? 'ok' : '',
    hasPortfolioEvidence ? 'ok' : '',
  ];
  const filledCount = strengthFields.filter((v) => v && v.trim() !== '').length;
  const strengthPct = Math.round((filledCount / 11) * 100);

  const pickAvatar = async () => {
    setFeedback(null);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.4,
    });

    if (!result.canceled) {
      setLoading(true);
      try {
        const img = result.assets[0];
        if (img.fileSize && img.fileSize > 5 * 1024 * 1024) {
          showBanner('error', 'Logo photo must be under 5 MB.');
          setLoading(false);
          return;
        }
        const fileName = `avatar_${Date.now()}.jpg`;
        const blob = await optimizeImageBlob(img.uri, 600);

        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(fileName, blob, { contentType: 'image/jpeg', upsert: true });
        if (uploadError) throw uploadError;

        const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);
        setAvatarUrl(data.publicUrl);
        showBanner('success', 'Logo / photo uploaded!');
      } catch (err: any) {
        showBanner('error', `Upload failed: ${err.message || 'Please try again'}`);
      } finally {
        setLoading(false);
      }
    }
  };

  const pickPortfolioPhotos = async () => {
    if (portfolioImages.length >= 6) {
      showBanner('error', 'Max 6 photos allowed. Remove one photo first.');
      return;
    }
    setFeedback(null);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      selectionLimit: 6 - portfolioImages.length,
      quality: 0.5,
    });

    if (!result.canceled && result.assets.length > 0) {
      setUploadingPortfolio(true);
      try {
        const uploadedUrls: string[] = [];
        let skippedLargeCount = 0;

        for (let i = 0; i < result.assets.length; i++) {
          if (portfolioImages.length + uploadedUrls.length >= 6) break;
          const asset = result.assets[i];
          if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
            skippedLargeCount++;
            continue;
          }
          const fileName = `work_${Date.now()}_${i}.jpg`;
          const blob = await optimizeImageBlob(asset.uri, 1080);

          const { error: upErr } = await supabase.storage
            .from('avatars')
            .upload(fileName, blob, { contentType: 'image/jpeg', upsert: true });
          if (upErr) throw upErr;

          const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);
          if (data?.publicUrl) uploadedUrls.push(data.publicUrl);
        }

        if (uploadedUrls.length > 0) {
          setPortfolioImages([...portfolioImages, ...uploadedUrls]);
        }

        if (skippedLargeCount > 0) {
          showBanner('error', `${skippedLargeCount} photo(s) exceeded the 5 MB limit and were skipped.`);
        } else if (uploadedUrls.length > 0) {
          showBanner('success', `${uploadedUrls.length} photo(s) added! Tap Save & View My Page below.`);
        }
      } catch (err: any) {
        showBanner('error', `Photo upload failed: ${err.message}`);
      } finally {
        setUploadingPortfolio(false);
      }
    }
  };

  const removePortfolioPhoto = (idx: number) => {
    setPortfolioImages(portfolioImages.filter((_, i) => i !== idx));
  };

  const updateLinkAt = (index: number, value: string) => {
    const next = [...portfolioLinks];
    next[index] = value;
    setPortfolioLinks(next);
  };

  const addLinkField = () => {
    if (portfolioLinks.length >= 5) return;
    setPortfolioLinks([...portfolioLinks, '']);
  };

  const removeLinkField = (index: number) => {
    if (portfolioLinks.length <= 1) {
      setPortfolioLinks(['']);
      return;
    }
    setPortfolioLinks(portfolioLinks.filter((_, i) => i !== index));
  };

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
        const fileName = `license_${Date.now()}.jpg`;
        const blob = await optimizeImageBlob(img.uri, 1200);

        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(fileName, blob, { contentType: 'image/jpeg', upsert: true });
        if (uploadError) throw uploadError;

        const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);
        setLicenseDocUrl(data.publicUrl);
        setLicenseVerified(false);
        showBanner('success', 'License photo uploaded! Tap Save below for Admin review.');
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

  const toggleServiceHour = (hourOpt: string) => {
    if (selectedHours.includes(hourOpt)) {
      setSelectedHours(selectedHours.filter((h) => h !== hourOpt));
    } else {
      setSelectedHours([...selectedHours, hourOpt]);
    }
  };

  const toggleSkillOption = (skillOpt: string) => {
    if (selectedSkills.includes(skillOpt)) {
      setSelectedSkills(selectedSkills.filter((s) => s !== skillOpt));
    } else {
      setSelectedSkills([...selectedSkills, skillOpt]);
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

  const handleSubmit = async () => {
    setFeedback(null);
    if (!displayName.trim()) {
      showBanner('error', 'Please enter your Name or Company Name.');
      return;
    }

    if (!subCategory.trim()) {
      showBanner('error', 'Please choose a Sub Service Category.');
      return;
    }

    const finalLangs = [...selectedLangs];
    if (customLang.trim()) finalLangs.push(customLang.trim());
    if (finalLangs.length === 0) {
      showBanner('error', 'Please choose at least one language.');
      return;
    }

    if (!about.trim()) {
      showBanner('error', 'Please describe the services you offer.');
      return;
    }

    if (!finalHoursPreview) {
      showBanner('error', 'Please select or enter your service hours.');
      return;
    }

    if (!finalSkillsPreview) {
      showBanner('error', 'Please select or enter at least one skill.');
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
      const serializedLinks = validLinks.length > 1 ? JSON.stringify(validLinks) : (validLinks[0] || '');
      const serializedVideos = validVideoLinks.length > 1 ? JSON.stringify(validVideoLinks) : (validVideoLinks[0] || '');

      const baseUpdates: Record<string, any> = {
        id: session.user.id,
        avatar_url: avatarUrl,
        display_name: displayName.trim(),
        full_name: displayName.trim(),
        whatsapp_number: cleanWa,
        primary_category: primaryCategory,
        sub_category: subCategory.trim(),
        speak_language: finalLangs.join(', '),
        title: title.trim(),
        country: formattedCountrySummary,
        service_state: serviceState,
        service_areas: finalAreasPreview,
        about: about.trim(),
        service_hours: finalHoursPreview,
        skills_and_expertise: finalSkillsPreview,
        work_experience: workExp.trim(),
        education: education.trim(),
        license_type: licenseType,
        certifications: certifications.trim(),
        license_doc_url: licenseDocUrl.trim(),
        license_verified: licenseVerified,
        portfolio_images: portfolioImages,
        intro_video: serializedVideos,
        portfolio_website: serializedLinks,
        is_seller: true,
      };

      const { error } = await supabase.from('profiles').upsert(baseUpdates);
      if (error) {
        if (error.message && error.message.includes('service_hours')) {
          const { service_hours, ...fallbackUpdates } = baseUpdates;
          const { error: retryErr } = await supabase.from('profiles').upsert(fallbackUpdates);
          if (retryErr) throw retryErr;
        } else {
          throw error;
        }
      }

      showBanner('success', 'Saved! Opening your page...');
      setTimeout(() => {
        router.replace({ pathname: '/public-profile', params: { id: session.user.id } });
      }, 700);
    } catch (err: any) {
      showBanner('error', `Save failed: ${err.message}`);
    } finally {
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

  const inputThemedStyle = [
    styles.input,
    {
      backgroundColor: isDark ? colors.surfaceElevated : '#F8FAFC',
      borderColor: colors.borderStrong,
      color: colors.text,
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
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      <View
        style={[
          styles.header,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <TouchableOpacity onPress={handleSafeBack} style={styles.backBtn}>
          <Text style={[styles.backTxt, { color: colors.textSecondary }]}>← Back</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Service Provider Profile</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView ref={scrollRef} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.responsiveWrapper}>
          {feedback && (
            <View
              style={{
                backgroundColor: feedback.type === 'success' ? colors.successSoft : colors.dangerSoft,
                borderColor: feedback.type === 'success' ? colors.success : colors.danger,
                borderWidth: 1,
                borderRadius: 10,
                padding: 14,
                marginBottom: 16,
              }}
            >
              <Text
                style={{
                  color: feedback.type === 'success' ? colors.success : colors.danger,
                  fontSize: 13,
                  fontWeight: '700',
                  lineHeight: 19,
                }}
              >
                {feedback.text}
              </Text>
            </View>
          )}

          {/* Profile Completeness Bar */}
          <View
            style={[
              styles.strengthCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
              <Text style={[styles.strengthLabel, { color: colors.text }]}>Profile Completeness</Text>
              <Text style={[styles.strengthVal, { color: isDark ? colors.brand : '#D97706' }]}>
                {strengthPct}%
              </Text>
            </View>
            <View style={[styles.progressBg, { backgroundColor: colors.surfaceMuted }]}>
              <View style={[styles.progressFill, { width: `${strengthPct}%`, backgroundColor: colors.brand }]} />
            </View>
            <Text style={[styles.strengthHint, { color: colors.textSecondary }]}>
              {finalAreasPreview.length > 0 && about.trim() && finalSkillsPreview
                ? 'Your profile is ready! Customers can view your work and contact you.'
                : 'Fill in your services, working hours, areas & work photos to attract more customers.'}
            </Text>
          </View>

          {/* Logo / Avatar Upload */}
          <View style={styles.avatarSection}>
            <TouchableOpacity
              style={[
                styles.avatarBox,
                { backgroundColor: colors.surfaceMuted, borderColor: colors.brand },
              ]}
              onPress={pickAvatar}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={colors.brand} />
              ) : avatarUrl ? (
                <Image source={{ uri: avatarUrl }} style={styles.avatarImg} />
              ) : (
                <View style={styles.avatarPlaceholderBox}>
                  <Text style={styles.avatarEmoji}>📷</Text>
                  <Text style={[styles.avatarPlaceholderTxt, { color: colors.textSecondary }]}>
                    Upload Logo
                  </Text>
                </View>
              )}
            </TouchableOpacity>
            <Text style={[styles.avatarHint, { color: colors.textSecondary }]}>
              Upload your company logo or a clear photo of yourself (Max 5 MB).
            </Text>
          </View>

          {/* Section 1: Basic Info & WhatsApp */}
          <View
            style={[
              styles.formBox,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={styles.sectionHeader}>1. Basic Info & WhatsApp</Text>

            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Your Name or Company Name <Text style={{ color: '#EF4444' }}>*</Text>
            </Text>
            <TextInput
              style={inputThemedStyle}
              placeholder="e.g. Master Cool Aircond / Alex Renovation"
              placeholderTextColor={colors.textMuted}
              value={displayName}
              onChangeText={setDisplayName}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Main Service Category <Text style={{ color: '#EF4444' }}>*</Text>
            </Text>
            <TouchableOpacity
              style={triggerThemedStyle}
              onPress={() => {
                setIsCatOpen(!isCatOpen);
                setIsSubCatOpen(false);
              }}
            >
              <Text style={[styles.dropdownTriggerTxt, { color: colors.text }]} numberOfLines={1}>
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
                    style={[styles.menuItemRow, { borderBottomColor: colors.border }]}
                    onPress={() => {
                      if (cat !== primaryCategory) {
                        setPrimaryCategory(cat);
                        setSubCategory('');
                        setSelectedSkills([]);
                      }
                      setIsCatOpen(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.menuItemText,
                        { color: colors.textSecondary },
                        primaryCategory === cat && {
                          fontWeight: '900',
                          color: isDark ? colors.brand : '#1E1E1E',
                        },
                      ]}
                    >
                      {primaryCategory === cat ? '✓ ' : ''}{cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}

            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Sub Service Category <Text style={{ color: '#EF4444' }}>*</Text>
            </Text>
            <TouchableOpacity
              style={triggerThemedStyle}
              onPress={() => {
                setIsSubCatOpen(!isSubCatOpen);
                setIsCatOpen(false);
              }}
            >
              <Text
                style={[
                  styles.dropdownTriggerTxt,
                  { color: subCategory ? colors.text : colors.textMuted },
                  !subCategory && { fontWeight: '500' },
                ]}
                numberOfLines={1}
              >
                {subCategory || `Choose sub category under ${primaryCategory}...`}
              </Text>
              <Text style={[styles.arrowIcon, { color: colors.textMuted }]}>
                {isSubCatOpen ? '▲' : '▼'}
              </Text>
            </TouchableOpacity>
            <Text style={[styles.subHelper, { color: colors.textSecondary, marginTop: 5 }]}>
              Customers browsing this category will see your provider profile.
            </Text>
            {isSubCatOpen && (
              <ScrollView style={menuBoxThemedStyle} nestedScrollEnabled>
                {availableSubCategories.map((sub) => (
                  <TouchableOpacity
                    key={sub}
                    style={[styles.menuItemRow, { borderBottomColor: colors.border }]}
                    onPress={() => {
                      setSubCategory(sub);
                      setIsSubCatOpen(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.menuItemText,
                        { color: colors.textSecondary },
                        subCategory === sub && {
                          fontWeight: '900',
                          color: isDark ? colors.brand : '#1E1E1E',
                        },
                      ]}
                    >
                      {subCategory === sub ? '✓ ' : ''}{sub}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}

            <Text style={[styles.label, { color: colors.textSecondary }]}>
              WhatsApp Number (with 60 or 65, no extra 0)
            </Text>
            <TextInput
              style={inputThemedStyle}
              placeholder={country === 'Malaysia' ? 'e.g. 60123456789' : 'e.g. 6591234567'}
              placeholderTextColor={colors.textMuted}
              value={whatsappNumber}
              onChangeText={setWhatsappNumber}
              keyboardType="phone-pad"
            />
            <Text style={[styles.subHelper, { color: colors.textSecondary, marginTop: 4 }]}>
              {isSubscribed
                ? 'Active: Customers can tap WhatsApp on your page to chat with you directly.'
                : 'Note: Upgrade to a Pro Plan to show your WhatsApp button to customers.'}
            </Text>

            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Languages You Speak <Text style={{ color: '#EF4444' }}>*</Text>
            </Text>
            <TouchableOpacity style={triggerThemedStyle} onPress={() => setIsLangOpen(!isLangOpen)}>
              <Text style={[styles.dropdownTriggerTxt, { color: colors.text }]} numberOfLines={1}>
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
                    style={[styles.menuItemRow, { borderBottomColor: colors.border }]}
                    onPress={() => toggleLanguage(lang)}
                  >
                    <Text
                      style={[
                        styles.menuItemText,
                        { color: colors.textSecondary },
                        selectedLangs.includes(lang) && {
                          fontWeight: '900',
                          color: isDark ? colors.brand : '#1E1E1E',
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
                    style={[styles.menuItemRow, { borderBottomColor: colors.border }]}
                    onPress={() => toggleLanguage(lang)}
                  >
                    <Text
                      style={[
                        styles.menuItemText,
                        { color: colors.textSecondary },
                        selectedLangs.includes(lang) && {
                          fontWeight: '900',
                          color: isDark ? colors.brand : '#1E1E1E',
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

          {/* Section 2: What You Do, Service Hours, Skills & Work Photos */}
          <View
            style={[
              styles.formBox,
              { marginTop: 16, backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={styles.sectionHeader}>2. What You Do, Hours & Work Photos</Text>
            <Text style={[styles.subHelper, { color: colors.textSecondary }]}>
              Tell customers what you specialize in, your working hours, and show photos of your past jobs.
            </Text>

            <Text style={[styles.label, { color: colors.textSecondary }]}>Short Headline</Text>
            <TextInput
              style={inputThemedStyle}
              placeholder="e.g. Experienced Aircond & Wiring Specialist"
              placeholderTextColor={colors.textMuted}
              value={title}
              onChangeText={setTitle}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Services You Offer <Text style={{ color: '#EF4444' }}>*</Text>
            </Text>
            <TextInput
              style={[...inputThemedStyle, { height: 110 }]}
              placeholder="Write what work you do, warranty provided, and how customers can book you..."
              placeholderTextColor={colors.textMuted}
              value={about}
              onChangeText={setAbout}
              multiline
              textAlignVertical="top"
            />

            {/* Service Hours Selector */}
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Service Hours <Text style={{ color: '#EF4444' }}>*</Text>
            </Text>
            <Text style={[styles.subHelper, { color: colors.textSecondary }]}>
              Tap to choose your operating schedule (you can select more than one).
            </Text>
            <View style={styles.chipsContainer}>
              {SERVICE_HOURS_OPTIONS.map((hourOpt) => {
                const active = selectedHours.includes(hourOpt);
                return (
                  <TouchableOpacity
                    key={hourOpt}
                    style={[
                      styles.areaChip,
                      {
                        backgroundColor: active ? colors.brandSoft : colors.surfaceMuted,
                        borderColor: active ? colors.brand : colors.border,
                      },
                    ]}
                    onPress={() => toggleServiceHour(hourOpt)}
                  >
                    <Text
                      style={[
                        styles.areaChipTxt,
                        { color: active ? (isDark ? colors.brand : '#1E1E1E') : colors.textSecondary },
                        active && { fontWeight: '800' },
                      ]}
                    >
                      {active ? '✓ ' : '+ '}
                      {hourOpt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <TextInput
              style={inputThemedStyle}
              placeholder="Or type custom hours (e.g. 8:00 AM – 10:00 PM)"
              placeholderTextColor={colors.textMuted}
              value={customHours}
              onChangeText={setCustomHours}
            />

            {/* Main Skills Selector + Custom Input */}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, marginBottom: 4 }}>
              <Text style={[styles.label, { color: colors.textSecondary, marginTop: 0, marginBottom: 0 }]}>
                Main Skills ({selectedSkills.length} selected) <Text style={{ color: '#EF4444' }}>*</Text>
              </Text>
              {selectedSkills.length > 0 && (
                <TouchableOpacity onPress={() => setSelectedSkills([])}>
                  <Text style={[styles.selectAllTxt, { color: isDark ? colors.brand : '#D97706' }]}>
                    Clear
                  </Text>
                </TouchableOpacity>
              )}
            </View>
            <Text style={[styles.subHelper, { color: colors.textSecondary }]}>
              Tap your skills below, or type any extra skills in the box underneath.
            </Text>
            <View style={styles.chipsContainer}>
              {availableSkillOptions.map((skillOpt) => {
                const active = selectedSkills.includes(skillOpt);
                return (
                  <TouchableOpacity
                    key={skillOpt}
                    style={[
                      styles.areaChip,
                      {
                        backgroundColor: active ? colors.brandSoft : colors.surfaceMuted,
                        borderColor: active ? colors.brand : colors.border,
                      },
                    ]}
                    onPress={() => toggleSkillOption(skillOpt)}
                  >
                    <Text
                      style={[
                        styles.areaChipTxt,
                        { color: active ? (isDark ? colors.brand : '#1E1E1E') : colors.textSecondary },
                        active && { fontWeight: '800' },
                      ]}
                    >
                      {active ? '✓ ' : '+ '}
                      {skillOpt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <TextInput
              style={inputThemedStyle}
              placeholder="Add other skills not listed above (separate with commas)"
              placeholderTextColor={colors.textMuted}
              value={customSkills}
              onChangeText={setCustomSkills}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>Years of Experience</Text>
            <TextInput
              style={inputThemedStyle}
              placeholder="e.g. 8 years experience · Over 1,000 homes served"
              placeholderTextColor={colors.textMuted}
              value={workExp}
              onChangeText={setWorkExp}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>Training or Certificate (Optional)</Text>
            <TextInput
              style={inputThemedStyle}
              placeholder="e.g. Wireman PW4 / Technical Diploma"
              placeholderTextColor={colors.textMuted}
              value={education}
              onChangeText={setEducation}
            />

            {/* Photos of Past Work with Size Limit */}
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Photos of Your Past Work ({portfolioImages.length} / 6)
            </Text>
            <Text style={[styles.subHelper, { color: colors.textSecondary }]}>
              Limit: Max 6 photos · Up to 5 MB per photo (JPG, PNG, WebP · Auto-resized to 1080px for fast loading).
            </Text>

            <View style={styles.portfolioGrid}>
              {portfolioImages.map((imgUrl, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.portfolioThumbBox,
                    { borderColor: colors.borderStrong, backgroundColor: colors.surfaceMuted },
                  ]}
                >
                  <Image source={{ uri: imgUrl }} style={styles.portfolioThumbImg} />
                  <TouchableOpacity style={styles.removePhotoBadge} onPress={() => removePortfolioPhoto(idx)}>
                    <Text style={styles.removePhotoTxt}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))}

              {portfolioImages.length < 6 && (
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
                      <Text style={[styles.addPhotoTxt, { color: colors.text }]}>+ Add Photo</Text>
                      <Text style={[styles.addPhotoLimit, { color: colors.textSecondary }]}>Max 5 MB</Text>
                    </>
                  )}
                </TouchableOpacity>
              )}
            </View>

            {/* Multiple Website / Social Links */}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, marginBottom: 6 }}>
              <Text style={[styles.label, { color: colors.textSecondary, marginTop: 0, marginBottom: 0 }]}>
                Website, Facebook, Instagram or TikTok Links ({portfolioLinks.length} / 5)
              </Text>
              {portfolioLinks.length < 5 && (
                <TouchableOpacity onPress={addLinkField}>
                  <Text style={[styles.selectAllTxt, { color: isDark ? colors.brand : '#D97706' }]}>
                    + Add Another Link
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={{ gap: 8 }}>
              {portfolioLinks.map((linkVal, idx) => (
                <View key={idx} style={styles.linkInputRow}>
                  <TextInput
                    style={[...inputThemedStyle, { flex: 1, marginBottom: 0 }]}
                    placeholder={
                      idx === 0
                        ? 'https://facebook.com/yourpage or website'
                        : idx === 1
                        ? 'https://instagram.com/yourpage'
                        : 'https://tiktok.com/@yourpage'
                    }
                    placeholderTextColor={colors.textMuted}
                    value={linkVal}
                    onChangeText={(txt) => updateLinkAt(idx, txt)}
                    autoCapitalize="none"
                  />
                  {(portfolioLinks.length > 1 || linkVal.trim() !== '') && (
                    <TouchableOpacity
                      style={[
                        styles.removeLinkBtn,
                        { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                      ]}
                      onPress={() => removeLinkField(idx)}
                    >
                      <Text style={[styles.removeLinkTxt, { color: colors.danger }]}>✕</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </View>

            {/* Multiple Work Video Links */}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, marginBottom: 6 }}>
              <Text style={[styles.label, { color: colors.textSecondary, marginTop: 0, marginBottom: 0 }]}>
                Work Video Links — YouTube, TikTok or Drive ({videoLinks.length} / 5)
              </Text>
              {videoLinks.length < 5 && (
                <TouchableOpacity onPress={addVideoLinkField}>
                  <Text style={[styles.selectAllTxt, { color: isDark ? colors.brand : '#D97706' }]}>
                    + Add Another Video
                  </Text>
                </TouchableOpacity>
              )}
            </View>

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
          </View>

          {/* Section 3: Where You Work */}
          <View
            style={[
              styles.formBox,
              { marginTop: 16, backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={styles.sectionHeader}>3. Where You Work (Service Areas)</Text>
            <Text style={[styles.subHelper, { color: colors.textSecondary }]}>
              Choose the state and areas you cover so nearby customers can find you.
            </Text>

            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Country <Text style={{ color: '#EF4444' }}>*</Text>
            </Text>
            <TouchableOpacity
              style={triggerThemedStyle}
              onPress={() => {
                setIsCountryOpen(!isCountryOpen);
                setIsStateOpen(false);
              }}
            >
              <Text style={[styles.dropdownTriggerTxt, { color: colors.text }]}>{country}</Text>
              <Text style={[styles.arrowIcon, { color: colors.textMuted }]}>
                {isCountryOpen ? '▲' : '▼'}
              </Text>
            </TouchableOpacity>

            {isCountryOpen && (
              <View style={menuBoxThemedStyle}>
                {ALLOWED_COUNTRIES.map((c) => (
                  <TouchableOpacity
                    key={c}
                    style={[styles.menuItemRow, { borderBottomColor: colors.border }]}
                    onPress={() => {
                      const nextC = c as 'Malaysia' | 'Singapore';
                      setCountry(nextC);
                      const nextStates = Object.keys(nextC === 'Singapore' ? SINGAPORE_LOCATIONS : MALAYSIA_LOCATIONS);
                      setServiceState(nextStates[0]);
                      setLicenseType(OFFICIAL_LICENSE_TYPES[nextC][0]);
                      setSelectedAreas([]);
                      setIsCountryOpen(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.menuItemText,
                        { color: colors.textSecondary },
                        country === c && {
                          fontWeight: '900',
                          color: isDark ? colors.brand : '#1E1E1E',
                        },
                      ]}
                    >
                      {country === c ? '✓ ' : ''}{c}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <Text style={[styles.label, { color: colors.textSecondary }]}>
              {country === 'Malaysia' ? 'State' : 'Region'} <Text style={{ color: '#EF4444' }}>*</Text>
            </Text>
            <TouchableOpacity
              style={triggerThemedStyle}
              onPress={() => {
                setIsStateOpen(!isStateOpen);
                setIsCountryOpen(false);
              }}
            >
              <Text style={[styles.dropdownTriggerTxt, { color: colors.text }]}>{serviceState}</Text>
              <Text style={[styles.arrowIcon, { color: colors.textMuted }]}>
                {isStateOpen ? '▲' : '▼'}
              </Text>
            </TouchableOpacity>

            {isStateOpen && (
              <ScrollView style={menuBoxThemedStyle} nestedScrollEnabled>
                {availableStates.map((st) => (
                  <TouchableOpacity
                    key={st}
                    style={[styles.menuItemRow, { borderBottomColor: colors.border }]}
                    onPress={() => {
                      setServiceState(st);
                      setSelectedAreas([]);
                      setIsStateOpen(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.menuItemText,
                        { color: colors.textSecondary },
                        serviceState === st && {
                          fontWeight: '900',
                          color: isDark ? colors.brand : '#1E1E1E',
                        },
                      ]}
                    >
                      {serviceState === st ? '✓ ' : ''}{st}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, marginBottom: 8 }}>
              <Text style={[styles.label, { color: colors.textSecondary, marginTop: 0, marginBottom: 0 }]}>
                Areas You Cover in {serviceState} ({selectedAreas.length}) <Text style={{ color: '#EF4444' }}>*</Text>
              </Text>
              <TouchableOpacity onPress={selectAllDistrictsInState}>
                <Text style={[styles.selectAllTxt, { color: isDark ? colors.brand : '#D97706' }]}>
                  {selectedAreas.length === currentStateDistricts.length ? 'Clear All' : 'Select All'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.chipsContainer}>
              {currentStateDistricts.map((area) => {
                const active = selectedAreas.includes(area);
                return (
                  <TouchableOpacity
                    key={area}
                    style={[
                      styles.areaChip,
                      {
                        backgroundColor: active ? colors.brandSoft : colors.surfaceMuted,
                        borderColor: active ? colors.brand : colors.border,
                      },
                    ]}
                    onPress={() => toggleDistrict(area)}
                  >
                    <Text
                      style={[
                        styles.areaChipTxt,
                        { color: active ? (isDark ? colors.brand : '#1E1E1E') : colors.textSecondary },
                        active && { fontWeight: '800' },
                      ]}
                    >
                      {active ? '✓ ' : '+ '}{area}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.label, { color: colors.textSecondary }]}>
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

          {/* Section 4: Business License (Optional) */}
          <View
            style={[
              styles.formBox,
              {
                marginTop: 16,
                backgroundColor: colors.surface,
                borderColor: licenseVerified ? colors.success : colors.border,
              },
            ]}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Text style={[styles.sectionHeader, { marginBottom: 0 }]}>4. Business License (Optional)</Text>
              <View
                style={[
                  styles.verifyBadge,
                  { backgroundColor: licenseVerified ? colors.successSoft : colors.brandSoft },
                ]}
              >
                <Text
                  style={[
                    styles.verifyBadgeTxt,
                    { color: licenseVerified ? colors.success : (isDark ? colors.brand : '#854D0E') },
                  ]}
                >
                  {licenseVerified ? 'VERIFIED' : 'NOT VERIFIED YET'}
                </Text>
              </View>
            </View>
            <Text style={[styles.subHelper, { color: colors.textSecondary }]}>
              Add your {country === 'Malaysia' ? 'SSM / CIDB / Trade' : 'ACRA / BCA / Trade'} license to get a Verified badge on your page.
            </Text>

            <Text style={[styles.label, { color: colors.textSecondary }]}>License Type</Text>
            <TouchableOpacity style={triggerThemedStyle} onPress={() => setIsLicTypeOpen(!isLicTypeOpen)}>
              <Text style={[styles.dropdownTriggerTxt, { color: colors.text }]} numberOfLines={1}>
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
                    style={[styles.menuItemRow, { borderBottomColor: colors.border }]}
                    onPress={() => {
                      setLicenseType(lt);
                      setIsLicTypeOpen(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.menuItemText,
                        { color: colors.textSecondary },
                        licenseType === lt && {
                          fontWeight: '900',
                          color: isDark ? colors.brand : '#1E1E1E',
                        },
                      ]}
                    >
                      {licenseType === lt ? '✓ ' : ''}{lt}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <Text style={[styles.label, { color: colors.textSecondary }]}>License / SSM / UEN Number</Text>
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

            <Text style={[styles.label, { color: colors.textSecondary }]}>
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
                  <Text style={[styles.uploadDocBtnTxt, { color: colors.text }]}>
                    Upload License Photo
                  </Text>
                )}
              </TouchableOpacity>
              {licenseDocUrl ? (
                <Text style={{ fontSize: 12, fontWeight: '800', color: colors.success }}>
                  Photo Attached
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

          <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={loading}>
            {loading ? <ActivityIndicator color="#1E1E1E" /> : <Text style={styles.submitBtnTxt}>Save & View My Page</Text>}
          </TouchableOpacity>

          <View style={{ height: 150, width: '100%' }} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 15, borderBottomWidth: 1 },
  backBtn: { paddingVertical: 4 },
  backTxt: { fontSize: 15, fontWeight: '700' },
  headerTitle: { fontSize: 16, fontWeight: '800' },
  scroll: { padding: 20 },
  responsiveWrapper: { width: '100%', maxWidth: 760, alignSelf: 'center' },
  strengthCard: { padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 16 },
  strengthLabel: { fontSize: 12, fontWeight: '800' },
  strengthVal: { fontSize: 12, fontWeight: '900' },
  progressBg: { height: 7, borderRadius: 4, overflow: 'hidden', marginBottom: 6 },
  progressFill: { height: 7, borderRadius: 4 },
  strengthHint: { fontSize: 11, fontWeight: '600' },
  avatarSection: { alignItems: 'center', marginBottom: 20, marginTop: 6 },
  avatarBox: { width: 100, height: 100, borderRadius: 50, borderWidth: 2, borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
  avatarImg: { width: '100%', height: '100%' },
  avatarPlaceholderBox: { alignItems: 'center', justifyContent: 'center' },
  avatarEmoji: { fontSize: 28, marginBottom: 4 },
  avatarPlaceholderTxt: { fontSize: 12, fontWeight: '700' },
  avatarHint: { fontSize: 12, marginTop: 10, fontWeight: '500', textAlign: 'center' },
  formBox: { padding: 20, borderRadius: 12, borderWidth: 1 },
  sectionHeader: { fontSize: 12, fontWeight: '900', color: '#1E1E1E', backgroundColor: '#FDCB02', alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, textTransform: 'uppercase', marginBottom: 10, marginTop: 4 },
  subHelper: { fontSize: 11, lineHeight: 16, marginBottom: 8 },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 6, marginTop: 12 },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    ...Platform.select({ web: { outlineStyle: 'none' as any }, default: {} }),
  },
  dropdownTrigger: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderRadius: 8, padding: 12 },
  dropdownTriggerTxt: { fontSize: 14, flex: 1, fontWeight: '600' },
  arrowIcon: { fontSize: 12 },
  dropdownMenuBox: { borderWidth: 1, borderRadius: 8, marginTop: 4, padding: 4, maxHeight: 210 },
  menuGroupTitle: { fontSize: 10, fontWeight: '900', padding: 6, textTransform: 'uppercase' },
  menuItemRow: { padding: 10, borderBottomWidth: 1 },
  menuItemText: { fontSize: 13 },
  portfolioGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 6, marginBottom: 6 },
  portfolioThumbBox: { width: 96, height: 96, borderRadius: 10, overflow: 'hidden', position: 'relative', borderWidth: 1 },
  portfolioThumbImg: { width: '100%', height: '100%', resizeMode: 'cover' },
  removePhotoBadge: { position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(15,23,42,0.8)', justifyContent: 'center', alignItems: 'center' },
  removePhotoTxt: { color: '#FFF', fontSize: 11, fontWeight: '900' },
  addPhotoBox: { width: 96, height: 96, borderRadius: 10, borderWidth: 1.5, borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center', padding: 6 },
  addPhotoTxt: { fontSize: 11, fontWeight: '800', textAlign: 'center' },
  addPhotoLimit: { fontSize: 9, fontWeight: '700', marginTop: 2 },
  linkInputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  removeLinkBtn: { width: 38, height: 42, borderRadius: 8, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
  removeLinkTxt: { fontSize: 13, fontWeight: '900' },
  selectAllTxt: { fontSize: 12, fontWeight: '800', textDecorationLine: 'underline' },
  chipsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  areaChip: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8, borderWidth: 1 },
  areaChipTxt: { fontSize: 12, fontWeight: '600' },
  verifyBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  verifyBadgeTxt: { fontSize: 10, fontWeight: '900' },
  uploadDocBtn: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1 },
  uploadDocBtnTxt: { fontSize: 12, fontWeight: '800' },
  submitBtn: { backgroundColor: '#FDCB02', padding: 18, borderRadius: 12, alignItems: 'center', marginTop: 25 },
  submitBtnTxt: { fontSize: 16, fontWeight: '900', color: '#1E1E1E' },
});