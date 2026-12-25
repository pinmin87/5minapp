// app/(for-clients)/talent-marketplace.tsx (Upwork Desktop UI/UX — EN/BM Support, Standalone Page)
import { router } from 'expo-router';
import { createElement, useState } from 'react';
import {
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { AppLanguage, HOME_TRANSLATIONS, useAppLanguage } from '../../lib/i18n';
import { useTheme } from '../../theme';

const FONT_SANS = Platform.select({
  web: '"Neue Montreal", "Inter", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif',
  default: undefined,
});

const webStyle = (obj: Record<string, any>) => (Platform.OS === 'web' ? (obj as any) : null);

type CatIconKey =
  | 'home'
  | 'renovation'
  | 'car'
  | 'truck'
  | 'briefcase'
  | 'code'
  | 'palette'
  | 'sparkles'
  | 'book'
  | 'scissors'
  | 'heartPulse'
  | 'paw'
  | 'leaf'
  | 'shirt'
  | 'key';

// Keep `name` in English so `/service-list?categoryName=...` stays exact
const CATEGORIES: { name: string; iconKey: CatIconKey }[] = [
  { name: 'Home Services & Cleaning', iconKey: 'home' },
  { name: 'Construction & Renovation', iconKey: 'renovation' },
  { name: 'Automotive Services', iconKey: 'car' },
  { name: 'Moving & Logistics', iconKey: 'truck' },
  { name: 'Business & Professional Services', iconKey: 'briefcase' },
  { name: 'IT & Digital Technology', iconKey: 'code' },
  { name: 'Design, Marketing & Creative', iconKey: 'palette' },
  { name: 'Events & Entertainment', iconKey: 'sparkles' },
  { name: 'Education & Coaching', iconKey: 'book' },
  { name: 'Beauty & Personal Wellness', iconKey: 'scissors' },
  { name: 'Healthcare & Caregiving', iconKey: 'heartPulse' },
  { name: 'Pet Services', iconKey: 'paw' },
  { name: 'Gardening & Outdoor Services', iconKey: 'leaf' },
  { name: 'Laundry & Garment Care', iconKey: 'shirt' },
  { name: 'Rental & Equipment Services', iconKey: 'key' },
];

const COPY: Record<
  AppLanguage,
  {
    back: string;
    myJobs: string;
    postJob: string;
    heroLabel: string;
    heroH1: string;
    heroLead: string;
    findPros: string;
    openJobTag: string;
    budgetLabel: string;
    sampleJobTitle: string;
    verifiedTag: string;
    stats: { num: string; label: string }[];
    howHeading: string;
    steps: { num: string; title: string; desc: string }[];
    browseCategory: string;
    tiersHeading: string;
    tiersSub: string;
    standardTitle: string;
    standardSub: string;
    standardItems: string[];
    proTitle: string;
    proSub: string;
    proItems: string[];
    ctaTitle: string;
    ctaSub: string;
  }
> = {
  en: {
    back: '← Back',
    myJobs: 'My jobs',
    postJob: 'Post a job',
    heroLabel: 'Talent Marketplace',
    heroH1: 'Post a job today, hire a local pro',
    heroLead:
      'Reach skilled workers across Malaysia & Singapore. Compare quotes and choose the best fit.',
    findPros: 'Find pros',
    openJobTag: 'OPEN JOB · SKUDAI, JB',
    budgetLabel: 'Budget MYR 600',
    sampleJobTitle: '3-Ton Lorry House Moving',
    verifiedTag: 'Verified',
    stats: [
      { num: '15', label: 'Local service categories' },
      { num: 'RM 0', label: 'To post a job brief' },
      { num: 'MY & SG', label: 'Nearby pros ready to quote' },
    ],
    howHeading: 'How Talent Marketplace works',
    steps: [
      { num: '1', title: 'Post a job', desc: 'Pick your area, date, and fixed or hourly budget.' },
      { num: '2', title: 'Compare offers', desc: 'Invite pros you like and review incoming quotes.' },
      { num: '3', title: 'Chat & hire', desc: 'Confirm via in-app chat or WhatsApp Direct.' },
    ],
    browseCategory: 'Browse by category',
    tiersHeading: 'Two provider tiers',
    tiersSub: 'Spot verified Pro profiles at a glance.',
    standardTitle: 'Standard',
    standardSub: 'Free provider profile',
    standardItems: [
      'Profile & skills',
      'Service areas & hours',
      'Fixed-price packages',
      'In-app messaging',
    ],
    proTitle: 'Pro Provider',
    proSub: 'Everything in Standard, plus:',
    proItems: [
      'WhatsApp Direct & phone button',
      'Verified SSM / ACRA / CIDB badge',
      'Up to 6 approved work photos',
      'Up to 5 video links & social links',
    ],
    ctaTitle: 'Have a job in mind?',
    ctaSub: 'Post for free and hear from local pros.',
  },
  ms: {
    back: '← Kembali',
    myJobs: 'Permintaan saya',
    postJob: 'Hantar permintaan',
    heroLabel: 'Pasaran Penyedia',
    heroH1: 'Hantar permintaan hari ini, upah penyedia tempatan',
    heroLead:
      'Dapatkan pekerja mahir di seluruh Malaysia & Singapura. Banding harga dan pilih yang paling sesuai.',
    findPros: 'Cari penyedia',
    openJobTag: 'KERJA DIBUKA · SKUDAI, JB',
    budgetLabel: 'Bajet MYR 600',
    sampleJobTitle: 'Lori 3 Tan Pindah Rumah',
    verifiedTag: 'Disahkan',
    stats: [
      { num: '15', label: 'Kategori servis tempatan' },
      { num: 'RM 0', label: 'Untuk hantar permintaan kerja' },
      { num: 'MY & SG', label: 'Penyedia berdekatan sedia beri harga' },
    ],
    howHeading: 'Cara guna Pasaran Penyedia',
    steps: [
      {
        num: '1',
        title: 'Hantar permintaan',
        desc: 'Pilih kawasan, tarikh, dan bajet tetap atau ikut jam.',
      },
      {
        num: '2',
        title: 'Banding tawaran',
        desc: 'Jemput penyedia pilihan anda dan semak sebut harga yang masuk.',
      },
      {
        num: '3',
        title: 'Mesej & upah',
        desc: 'Sahkan kerja melalui mesej aplikasi atau WhatsApp Terus.',
      },
    ],
    browseCategory: 'Cari ikut kategori',
    tiersHeading: 'Dua jenis profil penyedia',
    tiersSub: 'Kenal pasti profil Pro yang disahkan dengan mudah.',
    standardTitle: 'Standard',
    standardSub: 'Profil penyedia percuma',
    standardItems: [
      'Profil & kemahiran',
      'Kawasan servis & waktu kerja',
      'Pakej harga tetap',
      'Mesej dalam aplikasi',
    ],
    proTitle: 'Penyedia Pro',
    proSub: 'Semua dalam Standard, ditambah:',
    proItems: [
      'Butang WhatsApp Terus & telefon',
      'Lencana SSM / ACRA / CIDB disahkan',
      'Sehingga 6 gambar kerja diluluskan',
      'Sehingga 5 pautan video & media sosial',
    ],
    ctaTitle: 'Ada kerja perlu disiapkan?',
    ctaSub: 'Hantar secara percuma dan terima jawapan daripada penyedia tempatan.',
  },
};

function ThinCheck({ color, size = 15 }: { color: string; size?: number }) {
  if (Platform.OS !== 'web') {
    return <Text style={{ color, fontSize: size - 1, fontWeight: '600' }}>✓</Text>;
  }
  return createElement(
    'svg' as any,
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: color,
      strokeWidth: 2,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      style: { display: 'block', flexShrink: 0, marginTop: 2 },
    },
    createElement('path' as any, { d: 'M20 6L9 17l-5-5' })
  );
}

function CategoryOutlineIcon({
  iconKey,
  color,
  size = 24,
}: {
  iconKey: CatIconKey;
  color: string;
  size?: number;
}) {
  if (Platform.OS !== 'web') {
    return <Text style={{ color, fontSize: 16 }}>•</Text>;
  }
  const p = (d: string, key: string) => createElement('path' as any, { key, d });
  const c = (cx: number, cy: number, r: number, key: string, fill = 'none') =>
    createElement('circle' as any, { key, cx, cy, r, fill });
  const rect = (x: number, y: number, w: number, h: number, rx: number, key: string) =>
    createElement('rect' as any, { key, x, y, width: w, height: h, rx });

  const map: Record<CatIconKey, any[]> = {
    home: [p('M3 10.5L12 3l9 7.5', '1'), p('M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5', '2'), p('M9 21v-6h6v6', '3')],
    renovation: [p('M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.1-3.1a5.5 5.5 0 0 1-7.4 7.4l-6.6 6.6a2 2 0 1 1-2.8-2.8l6.6-6.6a5.5 5.5 0 0 1 7.4-7.4l-3.3 2.9z', '1')],
    car: [p('M5 12l2-5h10l2 5', '1'), p('M3 12h18v5a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-1H6v1a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-5z', '2'), c(7, 14.5, 0.9, '3', color), c(17, 14.5, 0.9, '4', color)],
    truck: [p('M1 5h14v11H1z', '1'), p('M15 9h4l4 4v3h-8V9z', '2'), c(5.5, 18.5, 2, '3'), c(18.5, 18.5, 2, '4')],
    briefcase: [rect(2, 7, 20, 14, 2, '1'), p('M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2', '2'), p('M2 12h20', '3')],
    code: [p('M16 18l6-6-6-6', '1'), p('M8 6l-6 6 6 6', '2'), p('M14.5 4l-5 16', '3')],
    palette: [p('M12 22C6.5 22 2 17.5 2 12S6.5 2 12 2s10 4 10 9c0 2.2-1.8 4-4 4h-1.8c-.9 0-1.6.7-1.6 1.6 0 .4.2.8.4 1.1.3.3.5.7.5 1.2 0 .6-.5 1.1-1.1 1.1H12z', '1'), c(8.5, 10.5, 0.9, '2', color), c(11.5, 7.5, 0.9, '3', color), c(15.5, 8.5, 0.9, '4', color)],
    sparkles: [p('M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z', '1'), p('M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z', '2')],
    book: [p('M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2V4z', '1'), p('M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7V4z', '2')],
    scissors: [c(6, 6, 3, '1'), c(6, 18, 3, '2'), p('M20 4L8.1 15.9', '3'), p('M14.5 14.5L20 20', '4'), p('M8.1 8.1L12 12', '5')],
    heartPulse: [p('M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z', '1'), p('M3.5 12h4l1.8-3 2.7 6 1.8-3H18', '2')],
    paw: [c(6.5, 9, 1.6, '1'), c(10.2, 5.5, 1.6, '2'), c(13.8, 5.5, 1.6, '3'), c(17.5, 9, 1.6, '4'), p('M12 11.5c-2.8 0-5 2.2-5 4.8 0 1.6 1.2 2.7 2.8 2.7 1 0 1.6-.4 2.2-.4s1.2.4 2.2.4c1.6 0 2.8-1.1 2.8-2.7 0-2.6-2.2-4.8-5-4.8z', '5')],
    leaf: [p('M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10z', '1'), p('M2 21c0-3 1.9-5.4 5.1-6C9.5 14.5 12 13 13 12', '2')],
    shirt: [p('M20.4 3.5L16 2a4 4 0 0 1-8 0L3.6 3.5a1 1 0 0 0-.6 1.2l1.3 4.1a1 1 0 0 0 1.2.6L7 9v12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V9l1.5.4a1 1 0 0 0 1.2-.6L21 4.7a1 1 0 0 0-.6-1.2z', '1')],
    key: [c(7.5, 15.5, 4.5, '1'), p('M10.7 12.3L20 3', '2'), p('M16 7l2.5 2.5', '3'), p('M18.5 4.5L21 7', '4')],
  };

  return createElement(
    'svg' as any,
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: color,
      strokeWidth: 1.5,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      style: { display: 'block', flexShrink: 0 },
    },
    map[iconKey]
  );
}

export default function TalentMarketplaceScreen() {
  const { colors, isDark } = useTheme();
  const { lang } = useAppLanguage();
  const t = COPY[lang];
  const catLabels = HOME_TRANSLATIONS[lang].categories;

  const { width: rawWidth } = useWindowDimensions();
  const width = rawWidth > 0 ? rawWidth : 1200;
  const isDesktop = width >= 960;
  const isTablet = width >= 680;
  const padH = isDesktop ? 40 : 20;

  const [hoveredCat, setHoveredCat] = useState<string | null>(null);
  const [selectedQuote, setSelectedQuote] = useState(0);

  const pageBg = isDark ? colors.bg : '#FFFFFF';
  const surfaceBg = isDark ? colors.surface : '#FFFFFF';
  const softBg = isDark ? '#18181B' : '#F7F7F7';
  const hairline = isDark ? colors.border : '#E5E7EB';
  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#5E5E5E';
  const accentText = isDark ? '#FDCB02' : '#CA8A04';

  const catCols = isDesktop ? 5 : isTablet ? 3 : 2;

  const quotes = [
    { init: 'AM', name: 'Apex Movers', rating: '4.9', price: 'MYR 580', tag: 'Pro' },
    { init: 'SL', name: 'Swift Lorry JB', rating: '4.8', price: 'MYR 620', tag: t.verifiedTag },
    { init: 'HM', name: 'HomeMove SG/MY', rating: '4.7', price: 'MYR 650', tag: 'Pro' },
  ];

  const renderGrid = (nodes: React.ReactNode[], cols: number, gap: number) => {
    if (Platform.OS === 'web' && cols > 1) {
      return createElement(
        'div' as any,
        {
          style: {
            display: 'grid',
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gap: `${gap}px`,
            width: '100%',
            boxSizing: 'border-box',
            alignItems: 'stretch',
          },
        },
        nodes
      );
    }
    return (
      <View style={{ flexDirection: cols > 1 ? 'row' : 'column', flexWrap: 'wrap', gap }}>
        {nodes}
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: pageBg }]}>
      {/* Top Bar */}
      <View
        style={[
          styles.topBar,
          { backgroundColor: pageBg, borderBottomColor: hairline, paddingHorizontal: padH },
        ]}
      >
        <View style={styles.maxWrapRow}>
          <View style={styles.topLeftGroup}>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => router.replace('/(tabs)')}
              style={webStyle({ cursor: 'pointer' })}
            >
              <Text style={[styles.brandMark, { color: primaryText }]}>
                5minute<Text style={{ color: '#FDCB02' }}>.</Text>
              </Text>
            </TouchableOpacity>
            <View style={[styles.topDivider, { backgroundColor: hairline }]} />
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
              style={webStyle({ cursor: 'pointer' })}
            >
              <Text style={[styles.backLink, { color: secondaryText }]}>{t.back}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.topRightGroup}>
            {isTablet && (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() =>
                  router.push({ pathname: '/(tabs)/two', params: { openView: 'all_jobs' } })
                }
                style={[styles.topTextBtn, webStyle({ cursor: 'pointer' })]}
              >
                <Text style={[styles.topTextBtnTxt, { color: primaryText }]}>{t.myJobs}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.pillPrimarySm, webStyle({ cursor: 'pointer' })]}
              onPress={() => router.push('/post-brief')}
            >
              <Text style={styles.pillPrimarySmTxt}>{t.postJob}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollBody, { paddingHorizontal: padH }]}
      >
        <View style={styles.maxWrap}>
          {/* 1. Hero — Soft neutral rounded canvas, 50/50 split */}
          <View
            style={[
              styles.heroSurface,
              isDesktop && styles.heroSurfaceDesktop,
              { backgroundColor: softBg, borderColor: hairline },
            ]}
          >
            <View style={styles.heroLeft}>
              <Text style={[styles.heroLabel, { color: isDark ? '#FDCB02' : '#A16207' }]}>
                {t.heroLabel}
              </Text>
              <Text
                style={[
                  styles.heroH1,
                  isDesktop && styles.heroH1Desktop,
                  { color: primaryText },
                ]}
              >
                {t.heroH1}
              </Text>
              <Text style={[styles.heroLead, { color: secondaryText }]}>{t.heroLead}</Text>
              <View style={styles.heroBtnRow}>
                <TouchableOpacity
                  activeOpacity={0.88}
                  style={[styles.pillPrimary, webStyle({ cursor: 'pointer' })]}
                  onPress={() => router.push('/post-brief')}
                >
                  <Text style={styles.pillPrimaryTxt}>{t.postJob}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={[
                    styles.pillOutline,
                    { borderColor: primaryText },
                    webStyle({ cursor: 'pointer' }),
                  ]}
                  onPress={() => router.push('/(tabs)/search')}
                >
                  <Text style={[styles.pillOutlineTxt, { color: primaryText }]}>{t.findPros}</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Right Interactive Proposal Card */}
            <View style={styles.heroRight}>
              <View
                style={[
                  styles.proposalShell,
                  { backgroundColor: surfaceBg, borderColor: hairline },
                  !isDark && styles.softShadow,
                ]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.metaMuted, { color: secondaryText }]}>{t.openJobTag}</Text>
                  <Text style={[styles.budgetTxt, { color: primaryText }]}>{t.budgetLabel}</Text>
                </View>
                <Text style={[styles.proposalTitle, { color: primaryText }]}>
                  {t.sampleJobTitle}
                </Text>

                <View style={[styles.hairlineDivider, { backgroundColor: hairline }]} />

                <View style={{ gap: 8 }}>
                  {quotes.map((q, idx) => {
                    const active = idx === selectedQuote;
                    return (
                      <TouchableOpacity
                        key={q.init}
                        activeOpacity={0.8}
                        onPress={() => setSelectedQuote(idx)}
                        style={[
                          styles.quoteRow,
                          {
                            backgroundColor: active
                              ? isDark
                                ? '#232014'
                                : '#FFFDF2'
                              : 'transparent',
                            borderColor: active ? '#FDCB02' : hairline,
                          },
                          webStyle({ cursor: 'pointer' }),
                        ]}
                      >
                        <View
                          style={[
                            styles.avatarSm,
                            { backgroundColor: active ? '#FDCB02' : isDark ? '#27272A' : '#F1F5F9' },
                          ]}
                        >
                          <Text
                            style={[
                              styles.avatarSmTxt,
                              { color: active ? '#18181B' : primaryText },
                            ]}
                          >
                            {q.init}
                          </Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.quoteName, { color: primaryText }]}>{q.name}</Text>
                          <Text style={[styles.metaMuted, { color: secondaryText }]}>
                            ★ {q.rating} · {q.tag}
                          </Text>
                        </View>
                        <Text style={[styles.quotePrice, { color: primaryText }]}>{q.price}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </View>
          </View>

          {/* 2. Quick Stat Strip */}
          <View
            style={[
              styles.statsStrip,
              isTablet && styles.statsStripRow,
              { borderBottomColor: hairline },
            ]}
          >
            {t.stats.map((s) => (
              <View key={s.num} style={styles.statItem}>
                <Text style={[styles.statNum, { color: primaryText }]}>{s.num}</Text>
                <Text style={[styles.statLabel, { color: secondaryText }]}>{s.label}</Text>
              </View>
            ))}
          </View>

          {/* 3. 3 Simple Steps */}
          <View style={[styles.section, isDesktop && styles.sectionDesktop]}>
            <Text style={[styles.h2, isDesktop && styles.h2Desktop, { color: primaryText }]}>
              {t.howHeading}
            </Text>
            {renderGrid(
              t.steps.map((s) => (
                <View
                  key={s.num}
                  style={[styles.stepCard, { backgroundColor: softBg, borderColor: hairline }]}
                >
                  <View style={styles.stepCircle}>
                    <Text style={styles.stepCircleTxt}>{s.num}</Text>
                  </View>
                  <Text style={[styles.h3, { color: primaryText }]}>{s.title}</Text>
                  <Text style={[styles.bodyMuted, { color: secondaryText }]}>{s.desc}</Text>
                </View>
              )),
              isTablet ? 3 : 1,
              20
            )}
          </View>

          {/* 4. 5x3 Category Grid */}
          <View style={[styles.section, isDesktop && styles.sectionDesktop]}>
            <Text style={[styles.h2, isDesktop && styles.h2Desktop, { color: primaryText }]}>
              {t.browseCategory}
            </Text>
            {renderGrid(
              CATEGORIES.map((cat) => {
                const isHovered = Platform.OS === 'web' && hoveredCat === cat.name;
                return (
                  <TouchableOpacity
                    key={cat.name}
                    activeOpacity={0.85}
                    onPress={() =>
                      router.push({
                        pathname: '/service-list',
                        params: { categoryName: encodeURIComponent(cat.name) },
                      })
                    }
                    style={[
                      styles.catCard,
                      Platform.OS !== 'web' && {
                        width: catCols === 5 ? '18.4%' : catCols === 3 ? '31.4%' : '48%',
                      },
                      {
                        backgroundColor: surfaceBg,
                        borderColor: isHovered ? '#FDCB02' : hairline,
                      },
                      !isDark && styles.catShadow,
                      webStyle({
                        cursor: 'pointer',
                        transition: 'transform 160ms ease, border-color 160ms ease, box-shadow 160ms ease',
                        transform: isHovered ? [{ translateY: -2 }] : [{ translateY: 0 }],
                      }),
                    ]}
                    {...(webStyle({
                      onMouseEnter: () => setHoveredCat(cat.name),
                      onMouseLeave: () => setHoveredCat((prev) => (prev === cat.name ? null : prev)),
                    }) || {})}
                  >
                    <View style={{ marginBottom: 16 }}>
                      <CategoryOutlineIcon iconKey={cat.iconKey} color={accentText} size={24} />
                    </View>
                    <Text style={[styles.catName, { color: primaryText }]} numberOfLines={3}>
                      {catLabels[cat.name] || cat.name}
                    </Text>
                  </TouchableOpacity>
                );
              }),
              catCols,
              16
            )}
          </View>

          {/* 5. Standard vs Pro Provider */}
          <View style={[styles.section, isDesktop && styles.sectionDesktop]}>
            <View style={styles.centerHead}>
              <Text
                style={[
                  styles.h2,
                  isDesktop && styles.h2Desktop,
                  { color: primaryText, textAlign: 'center' },
                ]}
              >
                {t.tiersHeading}
              </Text>
              <Text style={[styles.bodyLead, { color: secondaryText, textAlign: 'center' }]}>
                {t.tiersSub}
              </Text>
            </View>

            <View style={[styles.compareGrid, isTablet && styles.compareGridRow]}>
              <View
                style={[
                  styles.compareCard,
                  { backgroundColor: surfaceBg, borderColor: hairline },
                  !isDark && styles.softShadow,
                ]}
              >
                <Text style={[styles.compareTitle, { color: primaryText }]}>{t.standardTitle}</Text>
                <Text style={[styles.bodyMuted, { color: secondaryText }]}>{t.standardSub}</Text>
                <View style={[styles.hairlineDivider, { backgroundColor: hairline }]} />
                <View style={styles.checkList}>
                  {t.standardItems.map((item) => (
                    <View key={item} style={styles.checkRow}>
                      <ThinCheck color={secondaryText} />
                      <Text style={[styles.checkTxt, { color: secondaryText }]}>{item}</Text>
                    </View>
                  ))}
                </View>
              </View>

              <View
                style={[
                  styles.compareCard,
                  { backgroundColor: surfaceBg, borderColor: '#FDCB02', borderWidth: 1.5 },
                  !isDark && styles.softShadow,
                ]}
              >
                <View style={styles.cornerBadge}>
                  <Text style={styles.cornerBadgeTxt}>PRO</Text>
                </View>
                <Text style={[styles.compareTitle, { color: primaryText }]}>{t.proTitle}</Text>
                <Text style={[styles.bodyMuted, { color: secondaryText }]}>{t.proSub}</Text>
                <View style={[styles.hairlineDivider, { backgroundColor: hairline }]} />
                <View style={styles.checkList}>
                  {t.proItems.map((item) => (
                    <View key={item} style={styles.checkRow}>
                      <ThinCheck color={primaryText} />
                      <Text style={[styles.checkTxt, { color: primaryText }]}>{item}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>
          </View>

          {/* 6. Bottom CTA */}
          <View style={[styles.bottomCta, isTablet && styles.bottomCtaRow]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.bottomCtaTitle}>{t.ctaTitle}</Text>
              <Text style={styles.bottomCtaSub}>{t.ctaSub}</Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.88}
              style={[styles.pillPrimary, webStyle({ cursor: 'pointer' })]}
              onPress={() => router.push('/post-brief')}
            >
              <Text style={styles.pillPrimaryTxt}>{t.postJob}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: { height: 64, borderBottomWidth: 1, justifyContent: 'center' },
  maxWrap: { width: '100%', maxWidth: 1200, alignSelf: 'center' },
  maxWrapRow: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topLeftGroup: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  topRightGroup: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  brandMark: { fontFamily: FONT_SANS, fontSize: 23, fontWeight: '700', letterSpacing: -0.9 },
  topDivider: { width: 1, height: 18 },
  backLink: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '500' },
  topTextBtn: { paddingVertical: 6, paddingHorizontal: 4 },
  topTextBtnTxt: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '500' },

  scrollBody: { paddingTop: 28, paddingBottom: 96 },

  heroSurface: { borderRadius: 20, borderWidth: 1, padding: 28, gap: 32 },
  heroSurfaceDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 52,
    gap: 52,
  },
  heroLeft: { flex: 1, minWidth: 0 },
  heroRight: { flex: 0.95, minWidth: 0 },
  heroLabel: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '500', marginBottom: 14 },
  heroH1: {
    fontFamily: FONT_SANS,
    fontSize: 38,
    fontWeight: '500',
    lineHeight: 42,
    letterSpacing: -1.2,
    marginBottom: 18,
  },
  heroH1Desktop: { fontSize: 54, lineHeight: 58, letterSpacing: -1.9, marginBottom: 20 },
  heroLead: { fontFamily: FONT_SANS, fontSize: 17, lineHeight: 25, maxWidth: 460, marginBottom: 28 },
  heroBtnRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },

  pillPrimary: {
    backgroundColor: '#FDCB02',
    height: 46,
    paddingHorizontal: 26,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pillPrimaryTxt: { fontFamily: FONT_SANS, fontSize: 15, fontWeight: '600', color: '#18181B' },
  pillPrimarySm: {
    backgroundColor: '#FDCB02',
    height: 38,
    paddingHorizontal: 18,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pillPrimarySmTxt: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600', color: '#18181B' },
  pillOutline: {
    height: 46,
    paddingHorizontal: 24,
    borderRadius: 999,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pillOutlineTxt: { fontFamily: FONT_SANS, fontSize: 15, fontWeight: '600' },

  proposalShell: { borderRadius: 16, borderWidth: 1, padding: 22 },
  softShadow: {
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    elevation: 3,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  metaMuted: { fontFamily: FONT_SANS, fontSize: 11.5, fontWeight: '500', letterSpacing: 0.2 },
  budgetTxt: { fontFamily: FONT_SANS, fontSize: 12.5, fontWeight: '600' },
  proposalTitle: { fontFamily: FONT_SANS, fontSize: 19, fontWeight: '500', letterSpacing: -0.3, marginTop: 8 },
  hairlineDivider: { height: 1, width: '100%', marginVertical: 16 },
  quoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  avatarSm: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  avatarSmTxt: { fontFamily: FONT_SANS, fontSize: 11, fontWeight: '700' },
  quoteName: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '500' },
  quotePrice: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600' },

  statsStrip: { paddingVertical: 32, borderBottomWidth: 1, gap: 20 },
  statsStripRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statItem: { flex: 1 },
  statNum: { fontFamily: FONT_SANS, fontSize: 34, fontWeight: '500', letterSpacing: -1 },
  statLabel: { fontFamily: FONT_SANS, fontSize: 14.5, marginTop: 4 },

  section: { marginTop: 56 },
  sectionDesktop: { marginTop: 80 },
  h2: { fontFamily: FONT_SANS, fontSize: 28, fontWeight: '500', lineHeight: 34, letterSpacing: -0.8, marginBottom: 24 },
  h2Desktop: { fontSize: 40, lineHeight: 46, letterSpacing: -1.3, marginBottom: 30 },
  h3: { fontFamily: FONT_SANS, fontSize: 20, fontWeight: '500', letterSpacing: -0.3 },
  bodyLead: { fontFamily: FONT_SANS, fontSize: 16, lineHeight: 24, marginTop: -18, marginBottom: 28 },
  bodyMuted: { fontFamily: FONT_SANS, fontSize: 14.5, lineHeight: 21, marginTop: 4 },

  stepCard: { borderRadius: 16, borderWidth: 1, padding: 26, gap: 8 },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FDCB02',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  stepCircleTxt: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '700', color: '#18181B' },

  catCard: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 22,
    minHeight: 142,
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
  },
  catShadow: {
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  catName: { fontFamily: FONT_SANS, fontSize: 16, fontWeight: '500', lineHeight: 22, letterSpacing: -0.2 },

  centerHead: { alignItems: 'center', marginBottom: 8 },
  compareGrid: { width: '100%', maxWidth: 860, alignSelf: 'center', gap: 20 },
  compareGridRow: { flexDirection: 'row', alignItems: 'stretch', gap: 24 },
  compareCard: { flex: 1, borderRadius: 16, borderWidth: 1, padding: 28, position: 'relative' },
  cornerBadge: {
    position: 'absolute',
    top: -1,
    right: -1,
    backgroundColor: '#18181B',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderTopRightRadius: 15,
    borderBottomLeftRadius: 10,
  },
  cornerBadgeTxt: { fontFamily: FONT_SANS, fontSize: 10, fontWeight: '800', color: '#FDCB02', letterSpacing: 0.6 },
  compareTitle: { fontFamily: FONT_SANS, fontSize: 22, fontWeight: '500', letterSpacing: -0.3 },
  checkList: { gap: 13 },
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  checkTxt: { fontFamily: FONT_SANS, fontSize: 14, lineHeight: 20, flex: 1 },

  bottomCta: {
    marginTop: 72,
    backgroundColor: '#18181B',
    borderRadius: 20,
    padding: 32,
    gap: 20,
    alignItems: 'flex-start',
  },
  bottomCtaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 48,
    paddingVertical: 40,
  },
  bottomCtaTitle: { fontFamily: FONT_SANS, fontSize: 30, fontWeight: '500', color: '#FFFFFF', letterSpacing: -0.8 },
  bottomCtaSub: { fontFamily: FONT_SANS, fontSize: 15.5, color: '#A1A1AA', marginTop: 6 },
});