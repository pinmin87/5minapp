// lib/i18n.ts (Shared Lightweight Language Store & Home Translations: EN / BM / ZH)
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

export type AppLanguage = 'en' | 'ms' | 'zh';

export const LANGUAGE_OPTIONS: { key: AppLanguage; code: string; label: string }[] = [
  { key: 'en', code: 'EN', label: 'English' },
  { key: 'ms', code: 'BM', label: 'Bahasa Melayu' },
  { key: 'zh', code: '中文', label: '中文' },
];

const STORAGE_KEY_LANG = '5min_app_lang_v1';
const VALID_LANGS: AppLanguage[] = ['en', 'ms', 'zh'];

const langListeners = new Set<(lang: AppLanguage) => void>();

const getInitialLanguage = (): AppLanguage => {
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

export const getAppLanguage = (): AppLanguage => currentLang;

export const setAppLanguage = (next: AppLanguage) => {
  if (!VALID_LANGS.includes(next)) return;
  currentLang = next;
  const g = global as any;
  if (g?.CatDoesStore && typeof g.CatDoesStore === 'object') {
    g.CatDoesStore.lang = next;
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY_LANG, next);
      if (typeof document !== 'undefined' && document.documentElement) {
        document.documentElement.lang = next === 'zh' ? 'zh-Hans' : next;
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
  const [lang, setLang] = useState<AppLanguage>(currentLang);

  useEffect(() => {
    const sync = (next: AppLanguage) => setLang(next);
    langListeners.add(sync);
    // Sync on mount in case storage was hydrated after module load
    const latest = getInitialLanguage();
    if (latest !== currentLang) {
      currentLang = latest;
      setLang(latest);
    }
    return () => {
      langListeners.delete(sync);
    };
  }, []);

  return { lang, setLang: setAppLanguage };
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
    slogan: 'Cari Pekerja Mahir Tempatan Dipercayai Berdekatan Anda',
    login: 'Log masuk',
    signup: 'Daftar',
    myAccount: 'Akaun Saya',
    categoriesHeading: 'Perkhidmatan tempatan, semuanya di satu tempat',
    categories: {
      'Home Services & Cleaning': 'Perkhidmatan Rumah & Pembersihan',
      'Construction & Renovation': 'Pembinaan & Pengubahsuaian',
      'Automotive Services': 'Perkhidmatan Automotif',
      'Moving & Logistics': 'Pemindahan & Logistik',
      'Business & Professional Services': 'Perkhidmatan Perniagaan & Profesional',
      'IT & Digital Technology': 'IT & Teknologi Digital',
      'Design, Marketing & Creative': 'Reka Bentuk, Pemasaran & Kreatif',
      'Events & Entertainment': 'Acara & Hiburan',
      'Education & Coaching': 'Pendidikan & Bimbingan',
      'Beauty & Personal Wellness': 'Kecantikan & Kesejahteraan Diri',
      'Healthcare & Caregiving': 'Penjagaan Kesihatan & Kebajikan',
      'Pet Services': 'Perkhidmatan Haiwan Peliharaan',
      'Gardening & Outdoor Services': 'Berkebun & Perkhidmatan Luar',
      'Laundry & Garment Care': 'Dobi & Penjagaan Pakaian',
      'Rental & Equipment Services': 'Sewaan & Peralatan',
    },
    howItWorksHeading: 'Cara ia berfungsi',
    forBuyers: 'Untuk pembeli',
    forProviders: 'Untuk penyedia',
    steps: {
      buyers: {
        buyer_1: {
          title: 'Siar kerja sentiasa percuma',
          description:
            'Terangkan keperluan anda dalam beberapa langkah, atau layari servis tempatan berdekatan tanpa bayaran.',
          ctaLabel: 'Siar kerja',
        },
        buyer_2: {
          title: 'Banding profil dan sebut harga',
          description:
            'Semak lesen disahkan, gambar kerja terdahulu, dan harga pakej tetap secara sebelah-menyebelah.',
          ctaLabel: 'Layari servis',
        },
        buyer_3: {
          title: 'Tempah dan bayar dengan selamat',
          description:
            'Sembang dalam aplikasi atau WhatsApp terus penyedia Pro, dengan tahanan bayaran 7 hari untuk pakej.',
          ctaLabel: 'Terokai pakej',
        },
      },
      providers: {
        provider_1: {
          title: 'Cipta profil percuma anda',
          description:
            'Senaraikan kemahiran, kawasan liputan, dan waktu operasi supaya pelanggan mudah mencari anda.',
          ctaLabel: 'Cipta profil',
        },
        provider_2: {
          title: 'Terima pertanyaan kerja terus',
          description:
            'Balas kerja yang disiarkan dan mesej pembeli, atau naik taraf ke Pro untuk butang WhatsApp terus.',
          ctaLabel: 'Lihat pelan Pro',
        },
        provider_3: {
          title: 'Tampil menonjol & berkembang pantas',
          description:
            'Pamerkan foto kerja diluluskan, dapatkan lencana disahkan, atau naikkan sepanduk anda di halaman Utama.',
          ctaLabel: 'Buka Pengurus Iklan',
        },
      },
    },
    visuals: {
      getStarted: 'Mula sekarang',
      forProvidersBadge: 'UNTUK PENYEDIA',
      freeToList: 'Percuma disenaraikan',
      verifiedPro: '★ 4.9 · ✓ Pro Disahkan',
      bookingConfirmed: 'Tempahan disahkan',
      paymentProtection: 'Perlindungan bayaran 7 hari',
      whatsappDirect: 'WhatsApp Terus',
      inAppChat: 'Sembang aplikasi',
      newJobLead: 'TUGAS BAHARU',
      justNow: 'Baru sahaja',
      sampleJobMeta: '📍 Johor Bahru · Bajet tetap',
      replyWhatsApp: 'Balas di WhatsApp',
      topBanner: 'SEPANDUK UTAMA',
      verified: '✓ Disahkan',
      fiveBannerSlots: '5 slot sepanduk utama',
    },
    plans: {
      heading: 'Pilih pelan penyedia anda',
      subtitle: 'Percuma untuk pembeli. Pelan fleksibel dibina untuk penyedia tempatan.',
      freeName: 'Percuma',
      freeTagline: 'Untuk bermula dan menyenaraikan servis anda',
      forever: 'selamanya',
      freeDesc:
        'Cipta profil kemas dan berhubung dengan pelanggan tempatan — tiada komitmen diperlukan.',
      freeIncludes: 'Percuma termasuk:',
      freeCta: 'Mula secara percuma',
      proName: 'Pelan Pro',
      proTagline: 'Untuk penyedia aktif yang mahu pelanggan terus & keyakinan',
      perMonth: '/ bulan',
      yearlyNote: 'Atau MYR 468 / tahun — jimat 20%',
      proIncludes: 'Semua dalam Percuma, ditambah:',
      proCta: 'Naik taraf ke Pro',
      popular: 'POPULAR',
      freeFeatures: [
        { lead: 'Profil penyedia', detail: 'senaraikan kemahiran, kawasan servis, dan waktu operasi' },
        { lead: 'Pakej servis', detail: 'terbitkan tawaran harga tetap untuk ditempah pembeli' },
        { lead: 'Mesej dalam aplikasi', detail: 'berbual dengan pelanggan dan balas permintaan kerja' },
        { lead: 'Akses papan kerja', detail: 'layari kerja masuk di seluruh Malaysia & Singapura' },
        { lead: 'Pilihan iklan tambahan', detail: 'promosikan penyenaraian anda bila-bila masa' },
      ],
      proFeatures: [
        { lead: 'WhatsApp Terus', detail: 'paparkan butang WhatsApp dan nombor telefon di halaman anda' },
        { lead: 'Galeri portfolio', detail: 'pamerkan hingga 6 foto kerja diluluskan dan 5 pautan video' },
        { lead: 'Pautan sosial & web', detail: 'sambungkan Laman Web, Facebook, Instagram, dan TikTok' },
        { lead: 'Lencana lesen disahkan', detail: 'hantar dokumen SSM, ACRA, atau CIDB untuk semakan' },
        { lead: 'Lencana Pro & keterlihatan', detail: 'lebih menonjol dalam carian dan bahagian pilihan' },
      ],
    },
    proSectionTitle: 'Penyedia Perkhidmatan Pro',
    proSectionHint: 'Ketik kad untuk profil penuh & WhatsApp',
    footer: {
      forClients: 'Untuk Pelanggan',
      forProviders: 'Untuk Penyedia',
      resources: 'Sumber',
      company: 'Syarikat',
      links: {
        howToHire: 'Cara mengupah',
        talentMarketplace: 'Pasaran Bakat',
        projectCatalog: 'Katalog Projek',
        howToFindWork: 'Cara mencari kerja',
        promoteServices: 'Promosikan servis anda',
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

  zh: {
    slogan: '寻找您身边值得信赖的本地专业技工',
    login: '登录',
    signup: '注册',
    myAccount: '我的账号',
    categoriesHeading: '本地服务，一站式搞定',
    categories: {
      'Home Services & Cleaning': '家居服务与清洁',
      'Construction & Renovation': '建筑与装修',
      'Automotive Services': '汽车维修与服务',
      'Moving & Logistics': '搬家与物流',
      'Business & Professional Services': '商业与专业服务',
      'IT & Digital Technology': 'IT 与数字科技',
      'Design, Marketing & Creative': '设计、行销与创意',
      'Events & Entertainment': '活动与娱乐',
      'Education & Coaching': '教育与辅导',
      'Beauty & Personal Wellness': '美容与个人护理',
      'Healthcare & Caregiving': '医疗与看护',
      'Pet Services': '宠物服务',
      'Gardening & Outdoor Services': '园艺与户外服务',
      'Laundry & Garment Care': '洗衣与衣物护理',
      'Rental & Equipment Services': '租赁与设备服务',
    },
    howItWorksHeading: '如何使用',
    forBuyers: '给买家',
    forProviders: '给服务商',
    steps: {
      buyers: {
        buyer_1: {
          title: '发布需求永远免费',
          description: '只需几步说明您的需求，或免费浏览附近值得信赖的本地服务商。',
          ctaLabel: '发布需求',
        },
        buyer_2: {
          title: '对比资料与报价',
          description: '一站式查看认证执照、过往作品实拍，以及透明的固定套餐价格。',
          ctaLabel: '浏览服务',
        },
        buyer_3: {
          title: '安心预约与付款',
          description: '可在 App 内沟通或通过 WhatsApp 直连 Pro 服务商，固定套餐享 7 天资金托管保障。',
          ctaLabel: '查看套餐',
        },
      },
      providers: {
        provider_1: {
          title: '免费创建您的档案',
          description: '填写您的专业技能、服务地区与营业时间，让附近客户轻松找到您。',
          ctaLabel: '创建档案',
        },
        provider_2: {
          title: '直接获取客户询单',
          description: '回复买家发布的需求与消息，或升级 Pro 解锁 WhatsApp 一键直连按钮。',
          ctaLabel: '查看 Pro 方案',
        },
        provider_3: {
          title: '脱颖而出，加速成长',
          description: '展示审核通过的作品照片、获取认证徽章，或在首页投放黄金横幅广告。',
          ctaLabel: '打开广告管理',
        },
      },
    },
    visuals: {
      getStarted: '立即开始',
      forProvidersBadge: '服务商专区',
      freeToList: '免费入驻',
      verifiedPro: '★ 4.9 · ✓ 认证 Pro',
      bookingConfirmed: '预约已确认',
      paymentProtection: '7 天资金托管保障',
      whatsappDirect: 'WhatsApp 直连',
      inAppChat: 'App 内聊天',
      newJobLead: '新工作需求',
      justNow: '刚刚',
      sampleJobMeta: '📍 新山 · 固定预算',
      replyWhatsApp: 'WhatsApp 回复',
      topBanner: '首页顶栏',
      verified: '✓ 已认证',
      fiveBannerSlots: '首页 5 个黄金横幅位',
    },
    plans: {
      heading: '选择您的服务商方案',
      subtitle: '买家全程免费。为本地服务商打造的灵活方案。',
      freeName: '免费版',
      freeTagline: '适合刚起步并上线展示您的服务',
      forever: '永久免费',
      freeDesc: '创建简洁专业的档案并与本地客户建立联系 — 无需任何绑定承诺。',
      freeIncludes: '免费版包含：',
      freeCta: '免费开始',
      proName: 'Pro 方案',
      proTagline: '适合希望获得直接客源与更高信任度的活跃服务商',
      perMonth: '/ 月',
      yearlyNote: '或年付 MYR 468 — 立省 20%',
      proIncludes: '包含免费版全部功能，另加：',
      proCta: '升级到 Pro',
      popular: '热门',
      freeFeatures: [
        { lead: '服务商档案', detail: '展示您的技能、服务地区与营业时间' },
        { lead: '服务套餐', detail: '发布固定价格套餐，方便本地买家直接下单' },
        { lead: 'App 内消息', detail: '与客户沟通并回复工作需求' },
        { lead: '需求大厅', detail: '浏览来自马来西亚与新加坡的本地工作需求' },
        { lead: '可选广告推广', detail: '随时在广告管理中购买额外曝光位' },
      ],
      proFeatures: [
        { lead: 'WhatsApp 直连', detail: '在主页显示您的 WhatsApp 按钮与联系电话' },
        { lead: '作品集展示', detail: '展示最多 6 张审核通过的作品图与 5 个视频链接' },
        { lead: '官网与社媒链接', detail: '绑定您的网站、Facebook、Instagram 与 TikTok' },
        { lead: '认证执照徽章', detail: '提交 SSM、ACRA 或 CIDB 文件供审核认证' },
        { lead: 'Pro 标识与曝光', detail: '在搜索结果与推荐专区中更加醒目' },
      ],
    },
    proSectionTitle: 'Pro 认证服务商',
    proSectionHint: '点击卡片查看完整资料与 WhatsApp',
    footer: {
      forClients: '买家专区',
      forProviders: '服务商专区',
      resources: '资源中心',
      company: '关于公司',
      links: {
        howToHire: '如何雇佣',
        talentMarketplace: '人才市场',
        projectCatalog: '服务套餐库',
        howToFindWork: '如何接单',
        promoteServices: '推广您的服务',
        proBenefits: 'Pro 方案权益',
        helpAndSupport: '帮助与支持',
        aboutUs: '关于我们',
        contactUs: '联系我们',
        trustSafety: '信任与安全',
        termsOfService: '服务条款',
        privacyPolicy: '隐私政策',
      },
    },
  },
};