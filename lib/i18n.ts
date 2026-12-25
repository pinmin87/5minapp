// lib/i18n.ts (Shared Lightweight Language Store & Home Translations: EN / BM Only)
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

// Flip to `true` later when ready to resume full-site EN/BM translation
export const LANGUAGE_SWITCHER_ENABLED = false;

export type AppLanguage = 'en' | 'ms';

export const LANGUAGE_OPTIONS: { key: AppLanguage; code: string; label: string }[] = [
  { key: 'en', code: 'EN', label: 'English' },
  { key: 'ms', code: 'BM', label: 'Bahasa Melayu' },
];

const STORAGE_KEY_LANG = '5min_app_lang_v1';
const VALID_LANGS: AppLanguage[] = ['en', 'ms'];

const langListeners = new Set<(lang: AppLanguage) => void>();

const getInitialLanguage = (): AppLanguage => {
  if (!LANGUAGE_SWITCHER_ENABLED) return 'en';
  const g = global as any;
  if (g?.CatDoesStore?.lang && VALID_LANGS.includes(g.CatDoesStore.lang)) {
    return g.CatDoesStore.lang as AppLanguage;
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY_LANG) as AppLanguage | null;
      if (saved && VALID_LANGS.includes(saved)) {
        return saved;
      }
    } catch {}
  }
  return 'en';
};

let currentLang: AppLanguage = getInitialLanguage();

export const getAppLanguage = (): AppLanguage => (LANGUAGE_SWITCHER_ENABLED ? currentLang : 'en');

export const setAppLanguage = (next: AppLanguage) => {
  if (!LANGUAGE_SWITCHER_ENABLED || !VALID_LANGS.includes(next)) return;
  currentLang = next;
  const g = global as any;
  if (g?.CatDoesStore && typeof g.CatDoesStore === 'object') {
    g.CatDoesStore.lang = next;
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY_LANG, next);
      if (typeof document !== 'undefined' && document.documentElement) {
        document.documentElement.lang = next;
      }
    } catch {}
  }
  langListeners.forEach((listener) => {
    try {
      listener(next);
    } catch {}
  });
};

export const useAppLanguage = () => {
  const [lang, setLang] = useState<AppLanguage>(
    LANGUAGE_SWITCHER_ENABLED ? currentLang : 'en'
  );

  useEffect(() => {
    if (!LANGUAGE_SWITCHER_ENABLED) {
      if (lang !== 'en') setLang('en');
      if (Platform.OS === 'web' && typeof document !== 'undefined' && document.documentElement) {
        document.documentElement.lang = 'en';
      }
      return;
    }
    const sync = (next: AppLanguage) => setLang(next);
    langListeners.add(sync);
    const latest = getInitialLanguage();
    if (latest !== currentLang) {
      currentLang = latest;
      setLang(latest);
    }
    return () => {
      langListeners.delete(sync);
    };
  }, [lang]);

  return { lang: LANGUAGE_SWITCHER_ENABLED ? lang : 'en', setLang: setAppLanguage };
};

export type HomeTranslation = {
  slogan: string;
  login: string;
  signup: string;
  myAccount: string;
  categoriesHeading: string;
  categories: Record<string, string>;
  howItWorksHeading: string;
  forBuyers: string;
  forProviders: string;
  steps: {
    buyers: {
      buyer_1: { title: string; description: string; ctaLabel: string };
      buyer_2: { title: string; description: string; ctaLabel: string };
      buyer_3: { title: string; description: string; ctaLabel: string };
    };
    providers: {
      provider_1: { title: string; description: string; ctaLabel: string };
      provider_2: { title: string; description: string; ctaLabel: string };
      provider_3: { title: string; description: string; ctaLabel: string };
    };
  };
  visuals: {
    getStarted: string;
    forProvidersBadge: string;
    freeToList: string;
    verifiedPro: string;
    bookingConfirmed: string;
    paymentProtection: string;
    whatsappDirect: string;
    inAppChat: string;
    newJobLead: string;
    justNow: string;
    sampleJobMeta: string;
    replyWhatsApp: string;
    topBanner: string;
    verified: string;
    fiveBannerSlots: string;
  };
  plans: {
    heading: string;
    subtitle: string;
    freeName: string;
    freeTagline: string;
    forever: string;
    freeDesc: string;
    freeIncludes: string;
    freeCta: string;
    proName: string;
    proTagline: string;
    perMonth: string;
    yearlyNote: string;
    proIncludes: string;
    proCta: string;
    popular: string;
    freeFeatures: { lead: string; detail: string }[];
    proFeatures: { lead: string; detail: string }[];
  };
  proSectionTitle: string;
  proSectionHint: string;
  footer: {
    forClients: string;
    forProviders: string;
    resources: string;
    company: string;
    links: {
      howToHire: string;
      talentMarketplace: string;
      projectCatalog: string;
      howToFindWork: string;
      promoteServices: string;
      proBenefits: string;
      helpAndSupport: string;
      aboutUs: string;
      contactUs: string;
      trustSafety: string;
      termsOfService: string;
      privacyPolicy: string;
    };
  };
};

export const HOME_TRANSLATIONS: Record<AppLanguage, HomeTranslation> = {
  en: {
    slogan: 'Find Trusted Local Skilled Workers Near You',
    login: 'Log in',
    signup: 'Sign up',
    myAccount: 'My Account',
    categoriesHeading: 'Local services, all in one place',
    categories: {
      'Home Services & Cleaning': 'Home Services & Cleaning',
      'Construction & Renovation': 'Construction & Renovation',
      'Automotive Services': 'Automotive Services',
      'Moving & Logistics': 'Moving & Logistics',
      'Business & Professional Services': 'Business & Professional Services',
      'IT & Digital Technology': 'IT & Digital Technology',
      'Design, Marketing & Creative': 'Design, Marketing & Creative',
      'Events & Entertainment': 'Events & Entertainment',
      'Education & Coaching': 'Education & Coaching',
      'Beauty & Personal Wellness': 'Beauty & Personal Wellness',
      'Healthcare & Caregiving': 'Healthcare & Caregiving',
      'Pet Services': 'Pet Services',
      'Gardening & Outdoor Services': 'Gardening & Outdoor Services',
      'Laundry & Garment Care': 'Laundry & Garment Care',
      'Rental & Equipment Services': 'Rental & Equipment Services',
    },
    howItWorksHeading: 'How it works',
    forBuyers: 'For buyers',
    forProviders: 'For providers',
    steps: {
      buyers: {
        buyer_1: {
          title: 'Posting jobs is always free',
          description:
            'Describe what you need in a few steps, or browse trusted local services near you at no cost.',
          ctaLabel: 'Post a job',
        },
        buyer_2: {
          title: 'Compare profiles and quotes',
          description:
            'Check verified licenses, past work photos, and upfront package prices side by side.',
          ctaLabel: 'Browse services',
        },
        buyer_3: {
          title: 'Book and pay safely',
          description:
            'Chat in-app or message Pro providers straight on WhatsApp, with 7-day payment hold on packages.',
          ctaLabel: 'Explore packages',
        },
      },
      providers: {
        provider_1: {
          title: 'Create your free profile',
          description:
            'List your skills, service areas, and working hours so nearby customers can find you easily.',
          ctaLabel: 'Create profile',
        },
        provider_2: {
          title: 'Get direct job inquiries',
          description:
            'Reply to posted jobs and buyer messages, or upgrade to Pro to unlock your direct WhatsApp button.',
          ctaLabel: 'View Pro plans',
        },
        provider_3: {
          title: 'Stand out and grow faster',
          description:
            'Showcase approved work photos, earn a verified badge, or boost your banner on the Home screen.',
          ctaLabel: 'Open Ads Manager',
        },
      },
    },
    visuals: {
      getStarted: 'Get started',
      forProvidersBadge: 'FOR PROVIDERS',
      freeToList: 'Free to list',
      verifiedPro: '★ 4.9 · ✓ Verified Pro',
      bookingConfirmed: 'Booking confirmed',
      paymentProtection: '7-day payment protection',
      whatsappDirect: 'WhatsApp Direct',
      inAppChat: 'In-app chat',
      newJobLead: 'NEW JOB LEAD',
      justNow: 'Just now',
      sampleJobMeta: '📍 Johor Bahru · Fixed budget',
      replyWhatsApp: 'Reply on WhatsApp',
      topBanner: 'TOP BANNER',
      verified: '✓ Verified',
      fiveBannerSlots: '5 prime Home banner slots',
    },
    plans: {
      heading: 'Choose your provider plan',
      subtitle: 'Free for buyers. Flexible plans built for local providers.',
      freeName: 'Free',
      freeTagline: 'For getting started and listing your services',
      forever: 'forever',
      freeDesc:
        'Create a clean profile and connect with local customers — no commitment needed.',
      freeIncludes: 'Free includes:',
      freeCta: 'Get started for free',
      proName: 'Pro Plan',
      proTagline: 'For active pros who want direct leads and trust',
      perMonth: '/ month',
      yearlyNote: 'Or MYR 468 / year — save 20%',
      proIncludes: 'Everything in Free, plus:',
      proCta: 'Upgrade to Pro',
      popular: 'POPULAR',
      freeFeatures: [
        { lead: 'Provider profile', detail: 'list your skills, service areas, and working hours' },
        { lead: 'Service packages', detail: 'publish fixed-price offers for local buyers to book' },
        { lead: 'In-app messaging', detail: 'chat with customers and reply to job requests' },
        { lead: 'Job board access', detail: 'browse incoming jobs across Malaysia & Singapore' },
        { lead: 'Optional ad boosts', detail: 'promote your listing anytime in My Ads Manager' },
      ],
      proFeatures: [
        { lead: 'WhatsApp Direct', detail: 'show your WhatsApp button and phone number on your page' },
        { lead: 'Portfolio gallery', detail: 'display up to 6 approved work photos and 5 video links' },
        { lead: 'Social & website links', detail: 'connect your Website, Facebook, Instagram, and TikTok' },
        { lead: 'Verified license badge', detail: 'submit SSM, ACRA, or CIDB documents for review' },
        { lead: 'Pro badge & visibility', detail: 'stand out in search results and featured sections' },
      ],
    },
    proSectionTitle: 'Pro Service Providers',
    proSectionHint: 'Tap card for full profile & WhatsApp',
    footer: {
      forClients: 'For Clients',
      forProviders: 'For Providers',
      resources: 'Resources',
      company: 'Company',
      links: {
        howToHire: 'How to hire',
        talentMarketplace: 'Talent Marketplace',
        projectCatalog: 'Project Catalog',
        howToFindWork: 'How to find work',
        promoteServices: 'Promote your services',
        proBenefits: 'Pro Plan benefits',
        helpAndSupport: 'Help & support',
        aboutUs: 'About us',
        contactUs: 'Contact us',
        trustSafety: 'Trust, safety & security',
        termsOfService: 'Terms of Service',
        privacyPolicy: 'Privacy Policy',
      },
    },
  },

  ms: {
    slogan: 'Cari pekerja mahir yang dipercayai berdekatan anda',
    login: 'Log masuk',
    signup: 'Daftar',
    myAccount: 'Akaun Saya',
    categoriesHeading: 'Semua servis tempatan di satu tempat',
    categories: {
      'Home Services & Cleaning': 'Servis Rumah & Pembersihan',
      'Construction & Renovation': 'Pembinaan & Ubah Suai',
      'Automotive Services': 'Servis Automotif',
      'Moving & Logistics': 'Pindah Barang & Logistik',
      'Business & Professional Services': 'Servis Perniagaan & Profesional',
      'IT & Digital Technology': 'IT & Teknologi Digital',
      'Design, Marketing & Creative': 'Reka Bentuk, Pemasaran & Kreatif',
      'Events & Entertainment': 'Acara & Hiburan',
      'Education & Coaching': 'Pendidikan & Bimbingan',
      'Beauty & Personal Wellness': 'Kecantikan & Penjagaan Diri',
      'Healthcare & Caregiving': 'Kesihatan & Penjagaan',
      'Pet Services': 'Servis Haiwan Peliharaan',
      'Gardening & Outdoor Services': 'Berkebun & Kerja Luar',
      'Laundry & Garment Care': 'Dobi & Penjagaan Pakaian',
      'Rental & Equipment Services': 'Sewaan & Peralatan',
    },
    howItWorksHeading: 'Cara guna',
    forBuyers: 'Untuk pelanggan',
    forProviders: 'Untuk penyedia',
    steps: {
      buyers: {
        buyer_1: {
          title: 'Hantar permintaan kerja percuma',
          description:
            'Terangkan kerja yang anda perlukan dalam beberapa langkah, atau cari penyedia servis berdekatan secara percuma.',
          ctaLabel: 'Hantar permintaan',
        },
        buyer_2: {
          title: 'Banding profil dan harga',
          description:
            'Semak lesen yang disahkan, gambar kerja lama, dan harga pakej tetap dengan mudah.',
          ctaLabel: 'Cari servis',
        },
        buyer_3: {
          title: 'Tempah dan bayar dengan selamat',
          description:
            'Mesej dalam aplikasi atau WhatsApp terus penyedia Pro. Bayaran pakej dilindungi selama 7 hari.',
          ctaLabel: 'Lihat pakej',
        },
      },
      providers: {
        provider_1: {
          title: 'Daftar profil secara percuma',
          description:
            'Masukkan kemahiran, kawasan servis, dan waktu kerja supaya pelanggan berdekatan mudah jumpa anda.',
          ctaLabel: 'Buat profil',
        },
        provider_2: {
          title: 'Terima pertanyaan terus',
          description:
            'Balas permintaan kerja dan mesej pelanggan, atau naik taraf ke Pro untuk paparkan butang WhatsApp terus.',
          ctaLabel: 'Lihat pelan Pro',
        },
        provider_3: {
          title: 'Lebih menonjol, lebih banyak kerja',
          description:
            'Tunjukkan gambar kerja yang diluluskan, dapatkan lencana disahkan, atau letak banner di halaman utama.',
          ctaLabel: 'Buka Urus Iklan',
        },
      },
    },
    visuals: {
      getStarted: 'Mula sekarang',
      forProvidersBadge: 'UNTUK PENYEDIA',
      freeToList: 'Percuma untuk daftar',
      verifiedPro: '★ 4.9 · ✓ Pro Disahkan',
      bookingConfirmed: 'Tempahan disahkan',
      paymentProtection: 'Perlindungan bayaran 7 hari',
      whatsappDirect: 'WhatsApp Terus',
      inAppChat: 'Mesej aplikasi',
      newJobLead: 'KERJA BAHARU',
      justNow: 'Baru sahaja',
      sampleJobMeta: '📍 Johor Bahru · Bajet tetap',
      replyWhatsApp: 'Balas di WhatsApp',
      topBanner: 'BANNER UTAMA',
      verified: '✓ Disahkan',
      fiveBannerSlots: '5 slot banner utama',
    },
    plans: {
      heading: 'Pilih pelan penyedia anda',
      subtitle: 'Percuma untuk pelanggan. Pelan fleksibel untuk penyedia servis.',
      freeName: 'Percuma',
      freeTagline: 'Sesuai untuk mula dan tunjukkan servis anda',
      forever: 'selamanya',
      freeDesc:
        'Buat profil kemas dan berhubung dengan pelanggan tempatan — tiada kontrak.',
      freeIncludes: 'Pelan Percuma termasuk:',
      freeCta: 'Mula percuma',
      proName: 'Pelan Pro',
      proTagline: 'Untuk penyedia aktif yang mahu lebih banyak pelanggan',
      perMonth: '/ bulan',
      yearlyNote: 'Atau MYR 468 / tahun — jimat 20%',
      proIncludes: 'Semua dalam Percuma, ditambah:',
      proCta: 'Naik taraf ke Pro',
      popular: 'POPULAR',
      freeFeatures: [
        { lead: 'Profil penyedia', detail: 'paparkan kemahiran, kawasan servis, dan waktu kerja' },
        { lead: 'Pakej servis', detail: 'letak harga tetap supaya pelanggan mudah tempah' },
        { lead: 'Mesej dalam aplikasi', detail: 'berbual dengan pelanggan dan balas permintaan kerja' },
        { lead: 'Senarai kerja', detail: 'lihat permintaan kerja di seluruh Malaysia & Singapura' },
        { lead: 'Iklan tambahan', detail: 'promosikan servis anda bila-bila masa di Urus Iklan' },
      ],
      proFeatures: [
        { lead: 'WhatsApp Terus', detail: 'paparkan butang WhatsApp dan nombor telefon di profil anda' },
        { lead: 'Galeri kerja', detail: 'tunjukkan sehingga 6 gambar kerja diluluskan dan 5 pautan video' },
        { lead: 'Pautan web & sosial', detail: 'letak pautan laman web, Facebook, Instagram, dan TikTok' },
        { lead: 'Lencana lesen disahkan', detail: 'hantar dokumen SSM, ACRA, atau CIDB untuk semakan' },
        { lead: 'Lencana Pro', detail: 'lebih mudah dilihat dalam carian dan ruangan pilihan' },
      ],
    },
    proSectionTitle: 'Penyedia Servis Pro',
    proSectionHint: 'Tekan kad untuk profil penuh & WhatsApp',
    footer: {
      forClients: 'Untuk Pelanggan',
      forProviders: 'Untuk Penyedia',
      resources: 'Sumber',
      company: 'Syarikat',
      links: {
        howToHire: 'Cara upah pekerja',
        talentMarketplace: 'Pasaran Penyedia',
        projectCatalog: 'Katalog Pakej',
        howToFindWork: 'Cara cari kerja',
        promoteServices: 'Promosi servis anda',
        proBenefits: 'Kelebihan Pelan Pro',
        helpAndSupport: 'Bantuan & sokongan',
        aboutUs: 'Tentang kami',
        contactUs: 'Hubungi kami',
        trustSafety: 'Kepercayaan & keselamatan',
        termsOfService: 'Terma Perkhidmatan',
        privacyPolicy: 'Dasar Privasi',
      },
    },
  },
};